import {
  Alert,
  Anchor,
  Badge,
  Button,
  Card,
  Group,
  Modal,
  Select,
  SimpleGrid,
  Skeleton,
  Stack,
  Text,
  Textarea,
  TextInput,
} from "@mantine/core";
import { IconFileCheck, IconInfoCircle, IconTrash } from "@tabler/icons-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router";
import { api, resultado } from "@/api/cliente";
import { esErrorApi, mensajeDeError } from "@/api/errores";
import type { BorradorSalida, Calculo } from "@/api/esquema";
import { CampoFecha } from "@/diseno/campos";
import { DatosDetalle } from "@/diseno/DatosDetalle";
import { ErrorDeCarga } from "@/diseno/ErrorDeCarga";
import { notificarExito } from "@/diseno/notificaciones";
import { Pagina } from "@/diseno/Pagina";
import {
  consultasFacturacion,
  ESTADOS_BORRADOR,
  nombreTipoNota,
} from "@/modulos/facturacion/consultas";
import { FormularioFactura } from "@/modulos/facturacion/FormularioFactura";
import { FormularioNotaCredito } from "@/modulos/facturacion/FormularioNotaCredito";
import { NoEncontrada } from "@/modulos/sistema/NoEncontrada";
import { SinPermiso } from "@/modulos/sistema/SinPermiso";
import { usePermisos } from "@/sesion/permisos";
import {
  formatearFecha,
  formatearFechaHora,
  formatearMoneda,
  hoyEnLima,
} from "@/utilidades/formato";

/** Cálculo del backend al guardar: lo que se emitirá con las tasas vigentes a la fecha. */
function ResumenCalculo({ calculo, moneda }: { calculo: Calculo; moneda: string }) {
  return (
    <Card bg="var(--mantine-color-default-hover)">
      <Text size="xs" c="dimmed" mb="sm">
        Cálculo del sistema con las tasas vigentes al {formatearFecha(calculo.fecha_referencia)}
      </Text>
      <DatosDetalle
        columnas={5}
        datos={[
          { etiqueta: "Valor de venta", valor: formatearMoneda(calculo.valor_venta, moneda) },
          {
            etiqueta: `IGV (${Number(calculo.tasa_igv)} %)`,
            valor: formatearMoneda(calculo.igv, moneda),
          },
          {
            etiqueta: "Total",
            valor: <Text fw={700}>{formatearMoneda(calculo.total, moneda)}</Text>,
          },
          {
            etiqueta: "Detracción",
            valor: calculo.detraccion?.aplica
              ? `${formatearMoneda(calculo.detraccion.monto_soles, "PEN")} (${Number(calculo.detraccion.porcentaje)} %, código ${calculo.detraccion.codigo_bien_servicio})`
              : "No aplica",
          },
          {
            etiqueta: "Neto por cobrar",
            valor: calculo.neto_pendiente ? formatearMoneda(calculo.neto_pendiente, moneda) : "—",
          },
        ]}
      />
    </Card>
  );
}

function DialogoEmision({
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
  const [fecha, setFecha] = useState<string | null>(correccion?.fecha_emision ?? hoyEnLima());
  const elegida = disponibles.find((s) => s.serie === serie) ?? disponibles[0];
  const emitir = useMutation({
    mutationFn: () =>
      resultado(
        api.POST("/api/v1/borradores/{id_borrador}/emitir", {
          params: { path: { id_borrador: borrador.id_borrador } },
          body: correccion
            ? { fecha_emision: fecha }
            : { fecha_emision: fecha, serie: elegida?.serie ?? null },
        }),
      ),
    onSuccess: async (comprobante) => {
      await clienteConsultas.invalidateQueries({ queryKey: ["borradores"] });
      await clienteConsultas.invalidateQueries({ queryKey: ["comprobantes"] });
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
      {correccion ? (
        <Alert color="yellow" icon={<IconInfoCircle />}>
          Esta emisión reemplaza al registro {correccion.numero_comprobante} con el mismo número.
          Motivo: {correccion.motivo}
        </Alert>
      ) : (
        <Alert color="blue" icon={<IconInfoCircle />}>
          La emisión asigna el número correlativo, copia los datos del cliente y genera la
          detracción. Lo emitido en SUNAT se corrige con una nota de crédito.
        </Alert>
      )}
      {emitir.isError && (
        <Alert color="red" role="alert">
          {mensajeDeError(emitir.error)}
        </Alert>
      )}
      <SimpleGrid cols={2}>
        {correccion ? (
          <TextInput label="Número" value={correccion.numero_comprobante ?? ""} readOnly />
        ) : (
          <Select
            label="Serie"
            data={disponibles.map((s) => ({
              value: s.serie,
              label: `${s.serie} (siguiente ${s.serie}-${s.siguiente_correlativo})`,
            }))}
            value={elegida?.serie ?? null}
            onChange={setSerie}
            allowDeselect={false}
          />
        )}
        <CampoFecha
          label="Fecha de emisión"
          value={fecha}
          onChange={setFecha}
          clearable={false}
          maxDate={hoyEnLima()}
        />
      </SimpleGrid>
      <Group justify="flex-end">
        <Button variant="default" onClick={alCerrar}>
          Cancelar
        </Button>
        <Button
          leftSection={<IconFileCheck size={18} />}
          loading={emitir.isPending}
          disabled={!fecha || (!correccion && !elegida)}
          onClick={() => emitir.mutate()}
        >
          {correccion
            ? `Emitir la corrección de ${correccion.numero_comprobante}`
            : `Emitir ${elegida ? `${elegida.serie}-${elegida.siguiente_correlativo}` : ""}`}
        </Button>
      </Group>
    </Stack>
  );
}

function DialogoDescarte({
  borrador,
  alCerrar,
}: {
  borrador: BorradorSalida;
  alCerrar: () => void;
}) {
  const clienteConsultas = useQueryClient();
  const [motivo, setMotivo] = useState("");
  const descartar = useMutation({
    mutationFn: () =>
      resultado(
        api.POST("/api/v1/borradores/{id_borrador}/descartar", {
          params: { path: { id_borrador: borrador.id_borrador } },
          body: { motivo: motivo.trim() },
        }),
      ),
    onSuccess: async () => {
      await clienteConsultas.invalidateQueries({ queryKey: ["borradores"] });
      notificarExito("El borrador quedó descartado.");
      alCerrar();
    },
  });
  return (
    <Stack>
      {descartar.isError && <Alert color="red">{mensajeDeError(descartar.error)}</Alert>}
      <Textarea
        label="Motivo"
        withAsterisk
        autosize
        minRows={2}
        value={motivo}
        onChange={(e) => setMotivo(e.currentTarget.value)}
      />
      <Group justify="flex-end">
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
      </Group>
    </Stack>
  );
}

/** Borrador nuevo (/borradores/nuevo?tipo=…&factura=…) o existente (/borradores/:id). */
export function PaginaBorrador() {
  const { idBorrador } = useParams();
  const [parametros] = useSearchParams();
  const navegar = useNavigate();
  const { tiene } = usePermisos();
  const [dialogo, setDialogo] = useState<"emitir" | "descartar" | null>(null);
  const nuevo = idBorrador === undefined;
  const id = Number(idBorrador);
  const consulta = useQuery({ ...consultasFacturacion.borrador(id), enabled: !nuevo });
  const idFactura = Number(parametros.get("factura"));
  const factura = useQuery({
    ...consultasFacturacion.comprobante(idFactura),
    enabled: nuevo && idFactura > 0,
  });

  if (nuevo && !tiene("comprobantes:borrador")) {
    return <SinPermiso />;
  }
  if (!nuevo && consulta.isPending) {
    return <Skeleton h={420} radius="md" />;
  }
  if (!nuevo && consulta.isError) {
    return esErrorApi(consulta.error) && consulta.error.estado === 404 ? (
      <NoEncontrada />
    ) : (
      <ErrorDeCarga error={consulta.error} alReintentar={() => void consulta.refetch()} />
    );
  }
  if (nuevo && idFactura > 0 && factura.isPending) {
    return <Skeleton h={420} radius="md" />;
  }
  const borrador = consulta.data;
  const tipo =
    borrador?.tipo ?? (parametros.get("tipo") === "NOTA_CREDITO" ? "NOTA_CREDITO" : "FACTURA");
  const editable =
    tiene("comprobantes:borrador") && (borrador === undefined || borrador.estado === "BORRADOR");
  const guardado = (b: BorradorSalida) => {
    notificarExito("El borrador quedó guardado; revise el cálculo antes de emitir.");
    if (nuevo) {
      navegar(`/borradores/${b.id_borrador}`, { replace: true });
    }
  };
  const estado = borrador ? ESTADOS_BORRADOR[borrador.estado] : null;
  const titulo = tipo === "FACTURA" ? "factura" : "nota de crédito";

  return (
    <Pagina
      titulo={
        nuevo
          ? `Nueva ${titulo}`
          : `Borrador ${borrador?.id_borrador} · ${tipo === "FACTURA" ? "Factura" : "Nota de crédito"}`
      }
      descripcion={
        borrador ? (
          <Group gap="xs" component="span">
            {estado && (
              <Badge color={estado.color} variant="light" radius="sm">
                {estado.etiqueta}
              </Badge>
            )}
            <span>
              {borrador.cliente.nombre_empresa} · creado {formatearFechaHora(borrador.creado_en)}
              {borrador.codigo_tipo_nota ? ` · ${nombreTipoNota(borrador.codigo_tipo_nota)}` : ""}
            </span>
          </Group>
        ) : (
          "Prepare el comprobante; se numera y queda firme al emitirlo."
        )
      }
      acciones={
        borrador?.estado === "BORRADOR" && (
          <>
            {tiene("comprobantes:borrador") && (
              <Button
                variant="default"
                color="red"
                leftSection={<IconTrash size={18} />}
                onClick={() => setDialogo("descartar")}
              >
                Descartar
              </Button>
            )}
            {tiene("comprobantes:emitir") && (
              <Button
                leftSection={<IconFileCheck size={18} />}
                disabled={borrador.calculo === null}
                onClick={() => setDialogo("emitir")}
              >
                Emitir
              </Button>
            )}
          </>
        )
      }
    >
      {borrador?.estado === "EMITIDO" && borrador.id_comprobante && (
        <Alert color="verde" title="Borrador emitido">
          Ya es el comprobante{" "}
          <Anchor component={Link} to={`/comprobantes/${borrador.id_comprobante}`}>
            emitido
          </Anchor>
          ; este borrador solo se consulta.
        </Alert>
      )}
      {borrador?.estado === "BORRADOR" && borrador.correccion?.id_comprobante && (
        <Alert color="yellow" title={`Corrección de ${borrador.correccion.numero_comprobante}`}>
          Al emitirse, este borrador reemplazará al{" "}
          <Anchor component={Link} to={`/comprobantes/${borrador.correccion.id_comprobante}`}>
            registro {borrador.correccion.numero_comprobante}
          </Anchor>{" "}
          con el mismo número. Motivo: {borrador.correccion.motivo}
        </Alert>
      )}
      {borrador?.estado === "DESCARTADO" && (
        <Alert color="gray" title="Borrador descartado">
          Motivo: {borrador.motivo_descarte}
        </Alert>
      )}
      {borrador?.estado === "BORRADOR" && !tiene("comprobantes:emitir") && (
        <Alert color="blue" icon={<IconInfoCircle />}>
          Cuando esté listo, Contabilidad lo revisará y lo emitirá.
        </Alert>
      )}
      {borrador?.calculo && <ResumenCalculo calculo={borrador.calculo} moneda={borrador.moneda} />}
      {tipo === "FACTURA" ? (
        <FormularioFactura
          key={borrador?.actualizado_en ?? "nuevo"}
          borrador={borrador}
          soloLectura={!editable}
          alGuardar={guardado}
        />
      ) : (
        <FormularioNotaCredito
          key={borrador?.actualizado_en ?? "nuevo"}
          borrador={borrador}
          facturaInicial={factura.data}
          soloLectura={!editable}
          alGuardar={guardado}
        />
      )}
      <Modal
        opened={dialogo !== null && borrador !== undefined}
        onClose={() => setDialogo(null)}
        title={dialogo === "emitir" ? "Emitir comprobante" : "Descartar borrador"}
        size="lg"
      >
        {dialogo === "emitir" && borrador && (
          <DialogoEmision borrador={borrador} alCerrar={() => setDialogo(null)} />
        )}
        {dialogo === "descartar" && borrador && (
          <DialogoDescarte borrador={borrador} alCerrar={() => setDialogo(null)} />
        )}
      </Modal>
    </Pagina>
  );
}
