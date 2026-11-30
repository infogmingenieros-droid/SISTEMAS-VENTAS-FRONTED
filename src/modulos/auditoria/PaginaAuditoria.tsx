import {
  ActionIcon,
  Badge,
  Code,
  Group,
  Modal,
  ScrollArea,
  Select,
  Table,
  Text,
  TextInput,
  Tooltip,
} from "@mantine/core";
import { IconEye } from "@tabler/icons-react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { api, resultado } from "@/api/cliente";
import type { EventoAuditoria } from "@/api/esquema";
import { CampoFecha } from "@/diseno/campos";
import { DatosDetalle } from "@/diseno/DatosDetalle";
import { useFiltrosUrl } from "@/diseno/filtros";
import { Pagina } from "@/diseno/Pagina";
import { type ColumnaTabla, TablaDatos } from "@/diseno/TablaDatos";
import { formatearFechaHora } from "@/utilidades/formato";

const TAMANO = 50;

export const ENTIDADES = [
  ["usuario", "Usuario"],
  ["rol", "Rol"],
  ["cliente", "Cliente"],
  ["direccion", "Dirección"],
  ["proyecto", "Proyecto"],
  ["contrato", "Contrato"],
  ["documento_contrato", "Documento de contrato"],
  ["linea_servicio", "Línea de servicio"],
  ["tipo_entregable", "Tipo de entregable"],
  ["parametro", "Parámetro"],
  ["tasa", "Tasa"],
  ["serie", "Serie"],
  ["feriado", "Feriado"],
  ["cuenta_empresa", "Cuenta de GM"],
  ["borrador", "Borrador"],
  ["comprobante", "Comprobante"],
  ["detraccion", "Detracción"],
  ["movimiento_detraccion", "Movimiento del BN"],
  ["deposito", "Depósito"],
  ["aplicacion_pago", "Aplicación de pago"],
  ["ajuste_saldo", "Ajuste de saldo"],
  ["movimiento_bancario", "Abono bancario"],
].map(([value, label]) => ({ value: value as string, label: label as string }));

export const ACCIONES = [
  "CREAR",
  "ACTUALIZAR",
  "ANULAR",
  "EMITIR",
  "CORREGIR",
  "DESCARTAR",
  "APLICAR",
  "REVERTIR",
  "APROBAR",
  "RECHAZAR",
  "IMPORTAR",
  "CONCILIAR",
  "DESCONCILIAR",
  "EXCLUIR",
  "ASOCIAR",
  "DESASOCIAR",
  "ELIMINAR",
  "INICIO_SESION",
  "INICIO_SESION_FALLIDO",
  "USUARIO_BLOQUEADO",
  "CIERRE_SESION",
  "REUTILIZACION_TOKEN",
  "CAMBIO_CLAVE",
  "RESTABLECER_CLAVE",
  "DESBLOQUEAR",
  "REVOCAR_SESIONES",
  "ASIGNAR_ROLES",
  "ASIGNAR_PERMISOS",
].map((value) => ({
  value,
  label: value
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/^./, (c) => c.toUpperCase()),
}));

const ALERTAS = new Set([
  "INICIO_SESION_FALLIDO",
  "USUARIO_BLOQUEADO",
  "REUTILIZACION_TOKEN",
  "ANULAR",
  "ELIMINAR",
]);

function texto(valor: unknown): string {
  if (valor === null || valor === undefined) {
    return "—";
  }
  return typeof valor === "object" ? JSON.stringify(valor) : String(valor);
}

/** Cambios de un evento: cada campo con su valor antes y después. */
export function Cambios({ evento }: { evento: EventoAuditoria }) {
  const antes = (evento.antes ?? {}) as Record<string, unknown>;
  const despues = (evento.despues ?? {}) as Record<string, unknown>;
  const campos = [...new Set([...Object.keys(antes), ...Object.keys(despues)])];
  if (campos.length === 0) {
    return (
      <Text size="sm" c="dimmed">
        El evento no registra cambios de datos.
      </Text>
    );
  }
  return (
    <Table verticalSpacing={6} aria-label="Cambios del evento">
      <Table.Thead>
        <Table.Tr>
          <Table.Th>Campo</Table.Th>
          <Table.Th>Antes</Table.Th>
          <Table.Th>Después</Table.Th>
        </Table.Tr>
      </Table.Thead>
      <Table.Tbody>
        {campos.map((campo) => (
          <Table.Tr key={campo}>
            <Table.Td>
              <Code>{campo}</Code>
            </Table.Td>
            <Table.Td c="red.7" style={{ wordBreak: "break-word" }}>
              {texto(antes[campo])}
            </Table.Td>
            <Table.Td c="verde.7" style={{ wordBreak: "break-word" }}>
              {texto(despues[campo])}
            </Table.Td>
          </Table.Tr>
        ))}
      </Table.Tbody>
    </Table>
  );
}

/** Bitácora inmutable: quién hizo qué, cuándo, desde dónde y con qué valores. */
export function PaginaAuditoria() {
  const [elegido, setElegido] = useState<EventoAuditoria | null>(null);
  const { filtros, pagina, cambiar } = useFiltrosUrl([
    "entidad",
    "id",
    "accion",
    "usuario",
    "desde",
    "hasta",
  ] as const);
  const desplazamiento = (pagina - 1) * TAMANO;
  const parametros = {
    entidad: filtros.entidad || undefined,
    id_entidad: filtros.id || undefined,
    accion: filtros.accion || undefined,
    id_usuario: filtros.usuario ? Number(filtros.usuario) : undefined,
    desde: filtros.desde || undefined,
    hasta: filtros.hasta || undefined,
  };
  const consulta = useQuery({
    queryKey: ["auditoria", parametros, desplazamiento],
    queryFn: ({ signal }) =>
      resultado(
        api.GET("/api/v1/auditoria", {
          params: { query: { ...parametros, limite: TAMANO, desplazamiento } },
          signal,
        }),
      ),
    placeholderData: keepPreviousData,
  });
  const columnas: ColumnaTabla<EventoAuditoria>[] = [
    {
      clave: "fecha",
      titulo: "Fecha y hora",
      ancho: 170,
      celda: (e) => formatearFechaHora(e.ocurrido_en),
    },
    {
      clave: "usuario",
      titulo: "Usuario",
      ancho: 140,
      celda: (e) =>
        e.usuario ?? (
          <Text size="sm" c="dimmed">
            Sistema
          </Text>
        ),
    },
    {
      clave: "accion",
      titulo: "Acción",
      ancho: 190,
      celda: (e) => (
        <Badge variant="light" radius="sm" color={ALERTAS.has(e.accion) ? "red" : "verde"}>
          {ACCIONES.find((a) => a.value === e.accion)?.label ?? e.accion}
        </Badge>
      ),
    },
    {
      clave: "entidad",
      titulo: "Registro",
      celda: (e) =>
        `${ENTIDADES.find((x) => x.value === e.entidad)?.label ?? e.entidad}${e.id_entidad ? ` ${e.id_entidad}` : ""}`,
    },
    {
      clave: "origen",
      titulo: "Origen",
      visibleDesde: "lg",
      ancho: 140,
      celda: (e) => (
        <Text size="xs" c="dimmed">
          {e.ip ?? "—"}
        </Text>
      ),
    },
    {
      clave: "ver",
      titulo: "",
      ancho: 56,
      celda: (e) => (
        <Tooltip label="Ver cambios">
          <ActionIcon
            variant="subtle"
            aria-label={`Ver evento ${e.id_evento}`}
            onClick={() => setElegido(e)}
          >
            <IconEye size={16} />
          </ActionIcon>
        </Tooltip>
      ),
    },
  ];
  return (
    <Pagina
      titulo="Auditoría"
      descripcion="Registro inmutable de cada operación: no se puede editar ni borrar. Las contraseñas nunca se registran."
    >
      <Group gap="sm" align="flex-end" wrap="wrap">
        <Select
          label="Registro"
          placeholder="Todos"
          clearable
          searchable
          data={ENTIDADES}
          value={filtros.entidad || null}
          onChange={(entidad) => cambiar({ entidad })}
          w={220}
        />
        <TextInput
          label="ID del registro"
          placeholder="p. ej. 325"
          value={filtros.id}
          onChange={(e) => cambiar({ id: e.currentTarget.value })}
          w={140}
        />
        <Select
          label="Acción"
          placeholder="Todas"
          clearable
          searchable
          data={ACCIONES}
          value={filtros.accion || null}
          onChange={(accion) => cambiar({ accion })}
          w={220}
        />
        <TextInput
          label="ID de usuario"
          value={filtros.usuario}
          onChange={(e) => cambiar({ usuario: e.currentTarget.value.replace(/\D/g, "") })}
          w={130}
        />
        <CampoFecha
          label="Desde"
          value={filtros.desde || null}
          onChange={(desde) => cambiar({ desde })}
          w={150}
        />
        <CampoFecha
          label="Hasta"
          value={filtros.hasta || null}
          onChange={(hasta) => cambiar({ hasta })}
          w={150}
        />
      </Group>
      <TablaDatos
        etiqueta="Eventos de auditoría"
        columnas={columnas}
        filas={consulta.data?.items}
        claveFila={(e) => e.id_evento}
        cargando={consulta.isPending}
        error={consulta.error}
        alReintentar={() => void consulta.refetch()}
        vacio="No hay eventos con estos filtros."
        paginacion={
          consulta.data && {
            total: consulta.data.total,
            limite: TAMANO,
            desplazamiento,
            alCambiar: (nuevo) => cambiar({ pagina: Math.floor(nuevo / TAMANO) + 1 }),
          }
        }
      />
      <Modal
        opened={elegido !== null}
        onClose={() => setElegido(null)}
        title={elegido ? `Evento ${elegido.id_evento}` : ""}
        size="xl"
      >
        {elegido && (
          <ScrollArea.Autosize mah="70vh">
            <DatosDetalle
              columnas={2}
              datos={[
                { etiqueta: "Fecha y hora", valor: formatearFechaHora(elegido.ocurrido_en) },
                {
                  etiqueta: "Usuario",
                  valor: elegido.usuario
                    ? `${elegido.usuario} (ID ${elegido.id_usuario})`
                    : "Sistema",
                },
                { etiqueta: "Acción", valor: elegido.accion },
                { etiqueta: "Registro", valor: `${elegido.entidad} ${elegido.id_entidad ?? ""}` },
                { etiqueta: "IP", valor: elegido.ip },
                { etiqueta: "Código de seguimiento", valor: elegido.request_id },
                { etiqueta: "Navegador", valor: elegido.agente_usuario },
              ]}
            />
            <Text fw={600} mt="lg" mb="xs">
              Cambios
            </Text>
            <Cambios evento={elegido} />
          </ScrollArea.Autosize>
        )}
      </Modal>
    </Pagina>
  );
}
