import {
  Alert,
  Button,
  Modal,
  NumberInput,
  Select,
  SimpleGrid,
  Skeleton,
  Stack,
  Text,
  Textarea,
  TextInput,
} from "@mantine/core";
import { IconFileCheck, IconInfoCircle } from "@tabler/icons-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useNavigate } from "react-router";
import { api, resultado } from "@/api/cliente";
import { mensajeDeError } from "@/api/errores";
import type { BorradorSalida } from "@/api/esquema";
import { CampoFecha } from "@/diseno/campos";
import { Etiqueta } from "@/diseno/Etiqueta";
import { notificarExito } from "@/diseno/notificaciones";
import { PieDialogo } from "@/diseno/PieDialogo";
import { TarjetaResumen } from "@/diseno/TarjetaResumen";
import { consultasFacturacion, nombreTipoNota } from "@/modulos/facturacion/consultas";
import { formatearMoneda, hoyEnLima } from "@/utilidades/formato";

/** Datos del comprobante que se va a emitir, tal como quedaron en el último cálculo. */
function ResumenAEmitir({ borrador }: { borrador: BorradorSalida }) {
  const calculo = borrador.calculo;
  const moneda = borrador.moneda;
  const detraccion = calculo?.detraccion;
  return (
    <TarjetaResumen
      columnas={2}
      datos={[
        {
          etiqueta: "Comprobante",
          valor:
            borrador.tipo === "FACTURA"
              ? "Factura (01)"
              : `Nota de crédito (07) · ${nombreTipoNota(borrador.codigo_tipo_nota)}`,
          completo: borrador.tipo !== "FACTURA",
        },
        {
          etiqueta: "Cliente",
          valor: `${borrador.cliente.nombre_empresa} · RUC ${borrador.cliente.nro_documento}`,
          completo: true,
        },
        { etiqueta: "Valor de venta", valor: formatearMoneda(calculo?.valor_venta, moneda) },
        {
          etiqueta: `IGV${calculo ? ` (${Number(calculo.tasa_igv)} %)` : ""}`,
          valor: formatearMoneda(calculo?.igv, moneda),
        },
        {
          etiqueta: "Importe total",
          valor: (
            <Text component="span" fw={700} className="gm-numero">
              {formatearMoneda(calculo?.total, moneda)}
            </Text>
          ),
        },
        ...(borrador.tipo === "FACTURA"
          ? [
              {
                etiqueta: "Detracción",
                valor: detraccion?.aplica
                  ? `${formatearMoneda(detraccion.monto_soles, "PEN")} (${Number(detraccion.porcentaje)} %, código ${detraccion.codigo_bien_servicio})`
                  : "No aplica",
              },
            ]
          : []),
      ]}
    />
  );
}

/**
 * Emisión de un borrador. La serie y la fecha se indican aquí para que coincidan con el
 * comprobante emitido en el portal de SUNAT; el correlativo lo asigna el sistema (el siguiente
 * de la serie, con bloqueo) salvo que se registre un número faltante del pasado. Una corrección
 * conserva la serie y el número del registro que reemplaza.
 */
export function DialogoEmision({
  borrador,
  alCerrar,
}: {
  borrador: BorradorSalida;
  alCerrar: () => void;
}) {
  const navegar = useNavigate();
  const clienteConsultas = useQueryClient();
  const series = useQuery(consultasFacturacion.series());
  const codigo = borrador.tipo === "FACTURA" ? "01" : "07";
  const disponibles = (series.data ?? []).filter((s) => s.codigo_sunat === codigo && s.activa);
  const correccion = borrador.correccion?.numero_comprobante ? borrador.correccion : null;
  const [serie, setSerie] = useState<string | null>(null);
  // null: sin tocar (se propone el siguiente de la serie).
  const [correlativo, setCorrelativo] = useState<number | string | null>(null);
  const [fecha, setFecha] = useState<string | null>(correccion?.fecha_emision ?? hoyEnLima());
  const elegida = disponibles.find((s) => s.serie === serie) ?? disponibles[0];
  const siguiente = elegida?.siguiente_correlativo;
  const numeroPedido =
    correlativo === null ? siguiente : correlativo === "" ? undefined : Number(correlativo);
  const correlativoInvalido =
    siguiente !== undefined &&
    (numeroPedido === undefined ||
      !Number.isInteger(numeroPedido) ||
      numeroPedido < 1 ||
      numeroPedido > siguiente);
  const numero = elegida && numeroPedido ? `${elegida.serie}-${numeroPedido}` : "";
  const emitir = useMutation({
    mutationFn: () =>
      resultado(
        api.POST("/api/v1/borradores/{id_borrador}/emitir", {
          params: { path: { id_borrador: borrador.id_borrador } },
          body: correccion
            ? { fecha_emision: fecha }
            : {
                fecha_emision: fecha,
                serie: elegida?.serie ?? null,
                // El siguiente no se envía: el sistema lo asigna con la serie bloqueada.
                correlativo: numeroPedido !== siguiente ? (numeroPedido ?? null) : null,
              },
        }),
      ),
    onSuccess: async (comprobante) => {
      await clienteConsultas.invalidateQueries({ queryKey: ["borradores"] });
      await clienteConsultas.invalidateQueries({ queryKey: ["comprobantes"] });
      await clienteConsultas.invalidateQueries({ queryKey: ["series"] });
      notificarExito(
        correccion
          ? `Se corrigió el registro de ${comprobante.numero_comprobante}.`
          : `Se emitió ${comprobante.numero_comprobante}. Registre luego sus enlaces PDF, XML y CDR de SUNAT.`,
        correccion ? "Registro corregido" : "Comprobante emitido",
      );
      navegar(`/comprobantes/${comprobante.id_comprobante}`);
    },
  });
  return (
    <Stack>
      <ResumenAEmitir borrador={borrador} />
      {correccion ? (
        <Alert color="yellow" icon={<IconInfoCircle />}>
          Esta emisión reemplaza al registro {correccion.numero_comprobante} con el mismo número.
          Motivo: {correccion.motivo}
        </Alert>
      ) : (
        <Alert color="blue" variant="light" icon={<IconInfoCircle />}>
          Indique la serie y la fecha del comprobante emitido en SUNAT. El correlativo lo asigna el
          sistema (el siguiente de la serie); la emisión copia los datos del cliente y genera la
          detracción. Lo emitido en SUNAT se corrige con una nota de crédito.
        </Alert>
      )}
      {emitir.isError && (
        <Alert color="red" role="alert">
          {mensajeDeError(emitir.error)}
        </Alert>
      )}
      <SimpleGrid cols={{ base: 1, sm: correccion ? 2 : 3 }} spacing="md">
        {correccion ? (
          <TextInput
            label="Número"
            value={correccion.numero_comprobante ?? ""}
            readOnly
            classNames={{ input: "gm-numero gm-campo-lectura" }}
          />
        ) : (
          <>
            <Select
              label="Serie"
              data={disponibles.map((s) => ({ value: s.serie, label: s.serie }))}
              value={elegida?.serie ?? null}
              onChange={(valor) => {
                setSerie(valor);
                setCorrelativo(null);
              }}
              allowDeselect={false}
              placeholder={series.isPending ? "Cargando…" : "Sin series activas"}
            />
            <NumberInput
              label={
                <Etiqueta
                  texto="Correlativo"
                  ayuda="Lo asigna el sistema: el siguiente de la serie. Cámbielo solo para registrar un número faltante del pasado."
                />
              }
              value={correlativo === null ? (siguiente ?? "") : correlativo}
              onChange={setCorrelativo}
              min={1}
              max={siguiente}
              allowDecimal={false}
              allowNegative={false}
              hideControls
              classNames={{ input: "gm-numero" }}
              error={
                correlativoInvalido
                  ? numeroPedido === undefined
                    ? "Indique el correlativo."
                    : `Hasta ${siguiente}: no se saltan números de la serie.`
                  : undefined
              }
            />
          </>
        )}
        <CampoFecha
          label="Fecha de emisión"
          value={fecha}
          onChange={setFecha}
          clearable={false}
          maxDate={hoyEnLima()}
        />
      </SimpleGrid>
      <PieDialogo>
        <Button variant="default" onClick={alCerrar}>
          Cancelar
        </Button>
        <Button
          leftSection={<IconFileCheck size={18} />}
          loading={emitir.isPending}
          disabled={!fecha || (!correccion && (!elegida || correlativoInvalido))}
          onClick={() => emitir.mutate()}
        >
          {correccion
            ? `Emitir la corrección de ${correccion.numero_comprobante}`
            : `Emitir ${numero}`}
        </Button>
      </PieDialogo>
    </Stack>
  );
}

/** Descarte de un borrador con su motivo (queda en la auditoría). */
export function DialogoDescarte({
  idBorrador,
  alCerrar,
  alDescartar,
}: {
  idBorrador: number;
  alCerrar: () => void;
  alDescartar?: () => void;
}) {
  const clienteConsultas = useQueryClient();
  const [motivo, setMotivo] = useState("");
  const descartar = useMutation({
    mutationFn: () =>
      resultado(
        api.POST("/api/v1/borradores/{id_borrador}/descartar", {
          params: { path: { id_borrador: idBorrador } },
          body: { motivo: motivo.trim() },
        }),
      ),
    onSuccess: async () => {
      await clienteConsultas.invalidateQueries({ queryKey: ["borradores"] });
      notificarExito("El borrador quedó descartado.");
      alDescartar?.();
      alCerrar();
    },
  });
  return (
    <Stack>
      <Text size="sm" c="dimmed">
        El borrador no tiene número: descartarlo no afecta la numeración ni a SUNAT.
      </Text>
      {descartar.isError && <Alert color="red">{mensajeDeError(descartar.error)}</Alert>}
      <Textarea
        label="Motivo"
        withAsterisk
        autosize
        minRows={2}
        placeholder="Por ejemplo: duplicado, datos del cliente equivocados"
        value={motivo}
        onChange={(e) => setMotivo(e.currentTarget.value)}
        data-autofocus
      />
      <PieDialogo>
        <Button variant="default" onClick={alCerrar}>
          Cancelar
        </Button>
        <Button
          color="red"
          disabled={motivo.trim() === ""}
          loading={descartar.isPending}
          onClick={() => descartar.mutate()}
        >
          Descartar borrador
        </Button>
      </PieDialogo>
    </Stack>
  );
}

/** Emitir o descartar desde el listado: carga el borrador para mostrar su cálculo. */
export function DialogoBorrador({
  accion,
  idBorrador,
  alCerrar,
}: {
  accion: "emitir" | "descartar" | null;
  idBorrador: number | null;
  alCerrar: () => void;
}) {
  const consulta = useQuery({
    ...consultasFacturacion.borrador(idBorrador ?? 0),
    enabled: accion === "emitir" && idBorrador !== null,
  });
  const abierto = accion !== null && idBorrador !== null;
  return (
    <Modal
      opened={abierto}
      onClose={alCerrar}
      title={
        accion === "emitir"
          ? `Emitir borrador N.° ${idBorrador ?? ""}`
          : `Descartar borrador N.° ${idBorrador ?? ""}`
      }
      size={accion === "emitir" ? "lg" : "md"}
    >
      {abierto && accion === "descartar" && (
        <DialogoDescarte idBorrador={idBorrador} alCerrar={alCerrar} />
      )}
      {abierto &&
        accion === "emitir" &&
        (consulta.isPending ? (
          <Skeleton h={260} radius="md" />
        ) : consulta.isError ? (
          <Alert color="red" role="alert">
            {mensajeDeError(consulta.error)}
          </Alert>
        ) : consulta.data.calculo === null ? (
          <Alert color="yellow" icon={<IconInfoCircle />}>
            El borrador aún no tiene su cálculo. Ábralo y guárdelo antes de emitirlo.
          </Alert>
        ) : (
          <DialogoEmision borrador={consulta.data} alCerrar={alCerrar} />
        ))}
    </Modal>
  );
}
