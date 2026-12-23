import {
  Alert,
  Button,
  Group,
  List,
  Modal,
  Paper,
  Select,
  Stack,
  Text,
  Textarea,
} from "@mantine/core";
import { IconAlertTriangle, IconExternalLink, IconLock } from "@tabler/icons-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { api, resultado } from "@/api/cliente";
import { mensajeDeError } from "@/api/errores";
import type { ComprobanteDetalle } from "@/api/esquema";
import { CampoVacio } from "@/diseno/CampoVacio";
import { cambiosDe, textoOpcional } from "@/diseno/formularios";
import { notificarExito } from "@/diseno/notificaciones";
import { PieDialogo } from "@/diseno/PieDialogo";
import { aplanarContratos } from "@/modulos/facturacion/FormularioFactura";
import { consultasProyectos, nombreContrato } from "@/modulos/proyectos/consultas";

/** Por qué no se puede corregir ni eliminar el registro (pagos, notas, ajustes…). */
export function Bloqueos({ bloqueos }: { bloqueos: readonly string[] }) {
  return (
    <Alert
      color="orange"
      icon={<IconLock />}
      title="El registro tiene operaciones que dependen de él"
    >
      <List size="sm" spacing={4}>
        {bloqueos.map((motivo) => (
          <List.Item key={motivo}>{motivo}</List.Item>
        ))}
      </List>
    </Alert>
  );
}

/** Diálogo informativo cuando la corrección o la eliminación no son posibles. */
export function DialogoBloqueado({
  abierto,
  titulo,
  bloqueos,
  alCerrar,
}: {
  abierto: boolean;
  titulo: string;
  bloqueos: readonly string[];
  alCerrar: () => void;
}) {
  return (
    <Modal opened={abierto} onClose={alCerrar} title={titulo}>
      <Stack>
        <Bloqueos bloqueos={bloqueos} />
        <Text size="sm" c="dimmed">
          Resuelva primero lo indicado. Si el comprobante ya fue emitido en SUNAT con esos datos, la
          corrección se hace con una nota de crédito.
        </Text>
        <Group justify="flex-end">
          <Button variant="default" onClick={alCerrar}>
            Entendido
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}

/** Abre otra vista en una pestaña nueva, para resolver un dato sin perder el diálogo. */
function AbrirEnPestana({ a, children }: { a: string; children: string }) {
  return (
    <Button
      size="compact-sm"
      variant="light"
      component="a"
      href={a}
      target="_blank"
      rel="noopener"
      rightSection={<IconExternalLink size={14} />}
    >
      {children}
    </Button>
  );
}

interface DatosInternos {
  id_proyecto: string | null;
  id_contrato: string | null;
  observacion: string;
}

/**
 * Edita los datos internos del registro (proyecto, contrato y observación), que no cambian lo
 * declarado a SUNAT. Desde aquí también se llega a la corrección de importes, cliente o fecha.
 */
export function DialogoDatosInternos({
  comprobante,
  puedeCorregir,
  alCorregir,
  alCerrar,
}: {
  comprobante: ComprobanteDetalle;
  puedeCorregir: boolean;
  alCorregir: () => void;
  alCerrar: () => void;
}) {
  const clienteConsultas = useQueryClient();
  const idCliente = comprobante.cliente.id_contratante;
  const esFactura = comprobante.codigo_sunat === "01";
  const iniciales: DatosInternos = {
    id_proyecto: comprobante.proyecto ? String(comprobante.proyecto.id_proyecto) : null,
    id_contrato: comprobante.id_contrato ? String(comprobante.id_contrato) : null,
    observacion: comprobante.observacion ?? "",
  };
  const [valores, setValores] = useState(iniciales);
  const idProyecto = valores.id_proyecto ? Number(valores.id_proyecto) : null;
  const proyectos = useQuery({
    queryKey: ["proyectos", "de-cliente", idCliente],
    queryFn: ({ signal }) =>
      resultado(
        api.GET("/api/v1/proyectos", {
          params: { query: { id_contratante: idCliente, limite: 100 } },
          signal,
        }),
      ),
  });
  const proyecto = useQuery({
    ...consultasProyectos.detalle(idProyecto ?? 0),
    enabled: idProyecto !== null,
  });
  const contratos = aplanarContratos(proyecto.data?.contratos ?? []).filter(
    (c) =>
      c.id_contratante === idCliente &&
      (c.activo || String(c.id_contrato) === iniciales.id_contrato),
  );
  const normalizar = (v: DatosInternos) => ({
    id_proyecto: v.id_proyecto ? Number(v.id_proyecto) : null,
    id_contrato: v.id_contrato ? Number(v.id_contrato) : null,
    observacion: textoOpcional(v.observacion),
  });
  const cambios = cambiosDe(normalizar(iniciales), normalizar(valores));
  const guardar = useMutation({
    mutationFn: () =>
      resultado(
        api.PATCH("/api/v1/comprobantes/{id_comprobante}", {
          params: { path: { id_comprobante: comprobante.id_comprobante } },
          body: cambios,
        }),
      ),
    onSuccess: async () => {
      // El contrato vinculado cambia lo facturado de los contratos del proyecto.
      await Promise.all([
        clienteConsultas.invalidateQueries({ queryKey: ["comprobantes"] }),
        clienteConsultas.invalidateQueries({ queryKey: consultasProyectos.todas }),
      ]);
      notificarExito("Los datos del registro quedaron guardados.");
      alCerrar();
    },
  });
  return (
    <Stack>
      <Text size="sm" c="dimmed">
        Estos datos son de control interno: no cambian lo emitido en SUNAT.
      </Text>
      {guardar.isError && (
        <Alert color="red" role="alert">
          {mensajeDeError(guardar.error)}
        </Alert>
      )}
      {proyectos.isSuccess && proyectos.data.items.length === 0 ? (
        <CampoVacio
          etiqueta="Proyecto"
          obligatorio={esFactura}
          mensaje="Sin proyectos registrados."
          accion={<AbrirEnPestana a="/proyectos">Abrir Proyectos</AbrirEnPestana>}
        />
      ) : (
        <Select
          label="Proyecto"
          withAsterisk={esFactura}
          clearable={!esFactura}
          searchable
          nothingFoundMessage="Ningún proyecto coincide"
          data={(proyectos.data?.items ?? []).map((p) => ({
            value: String(p.id_proyecto),
            label: p.nombre,
          }))}
          value={valores.id_proyecto}
          onChange={(id_proyecto) => setValores({ ...valores, id_proyecto, id_contrato: null })}
        />
      )}
      {idProyecto !== null && proyecto.isSuccess && contratos.length === 0 ? (
        <CampoVacio
          etiqueta="Contrato u orden de servicio"
          mensaje="Sin contratos registrados."
          accion={<AbrirEnPestana a={`/proyectos/${idProyecto}`}>Abrir el proyecto</AbrirEnPestana>}
        />
      ) : (
        <Select
          label="Contrato u orden de servicio"
          clearable
          disabled={idProyecto === null}
          placeholder={idProyecto === null ? "Elija primero el proyecto" : "Sin contrato"}
          data={contratos.map((c) => ({
            value: String(c.id_contrato),
            label: nombreContrato(c),
          }))}
          value={valores.id_contrato}
          onChange={(id_contrato) => setValores({ ...valores, id_contrato })}
        />
      )}
      <Textarea
        label="Observación"
        autosize
        minRows={2}
        maxLength={1000}
        value={valores.observacion}
        onChange={(e) => setValores({ ...valores, observacion: e.currentTarget.value })}
      />
      <Paper
        withBorder
        p="sm"
        radius="md"
        bg="var(--mantine-color-yellow-light)"
        style={{ borderColor: "var(--mantine-color-yellow-light-hover)" }}
      >
        <Group justify="space-between" gap="sm" wrap="wrap">
          <Group gap="xs" wrap="nowrap" align="flex-start" style={{ flex: 1, minWidth: 220 }}>
            <IconAlertTriangle
              size={18}
              color="var(--mantine-color-yellow-light-color)"
              style={{ flexShrink: 0, marginTop: 2 }}
              aria-hidden
            />
            <Text size="sm">
              ¿El importe, el cliente, la fecha o las líneas no coinciden con lo emitido en SUNAT?
            </Text>
          </Group>
          {puedeCorregir ? (
            <Button variant="default" size="xs" onClick={alCorregir}>
              Corregir el registro
            </Button>
          ) : (
            <Text size="sm" fw={600}>
              Pida a Contabilidad que corrija el registro.
            </Text>
          )}
        </Group>
      </Paper>
      <PieDialogo>
        <Button variant="default" onClick={alCerrar}>
          Cancelar
        </Button>
        <Button
          disabled={Object.keys(cambios).length === 0 || (esFactura && idProyecto === null)}
          loading={guardar.isPending}
          onClick={() => guardar.mutate()}
        >
          Guardar cambios
        </Button>
      </PieDialogo>
    </Stack>
  );
}
