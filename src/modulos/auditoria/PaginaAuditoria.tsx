import {
  ActionIcon,
  Badge,
  Button,
  Group,
  Modal,
  Select,
  Stack,
  Table,
  Text,
  TextInput,
  Tooltip,
} from "@mantine/core";
import { IconEye } from "@tabler/icons-react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import dayjs from "dayjs";
import { useState } from "react";
import { api, resultado } from "@/api/cliente";
import type { EventoAuditoria, UsuarioDetalle } from "@/api/esquema";
import { AtajosPeriodo } from "@/diseno/AtajosPeriodo";
import { CampoFecha } from "@/diseno/campos";
import { DatosDetalle } from "@/diseno/DatosDetalle";
import { useFiltrosUrl } from "@/diseno/filtros";
import { Pagina } from "@/diseno/Pagina";
import { PieDialogo } from "@/diseno/PieDialogo";
import { type ColumnaTabla, TablaDatos } from "@/diseno/TablaDatos";
import { consultasAdministracion } from "@/modulos/administracion/consultas";
import { usePermisos } from "@/sesion/permisos";
import { formatearFechaHora, textoLegible } from "@/utilidades/formato";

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

/** Catálogo de acciones de la auditoría (backend `Accion`) con su nombre en español. */
const NOMBRES_ACCION: Record<string, string> = {
  INICIO_SESION: "Inicio de sesión",
  INICIO_SESION_FALLIDO: "Inicio de sesión fallido",
  USUARIO_BLOQUEADO: "Usuario bloqueado",
  CIERRE_SESION: "Cierre de sesión",
  REUTILIZACION_TOKEN: "Reutilización de token",
  CAMBIO_CLAVE: "Cambio de contraseña",
  RESTABLECER_CLAVE: "Restablecimiento de contraseña",
  DESBLOQUEAR: "Desbloqueo de usuario",
  REVOCAR_SESIONES: "Cierre de sesiones",
  CREAR: "Creación",
  ACTUALIZAR: "Actualización",
  ASIGNAR_ROLES: "Asignación de roles",
  ASIGNAR_PERMISOS: "Asignación de permisos",
  ASOCIAR: "Asociación",
  DESASOCIAR: "Desasociación",
  EMITIR: "Emisión",
  CORREGIR: "Corrección",
  DESCARTAR: "Descarte",
  IMPORTAR: "Importación",
  CONCILIAR: "Conciliación",
  DESCONCILIAR: "Reversión de conciliación",
  ELIMINAR: "Eliminación",
  ANULAR: "Anulación",
  APLICAR: "Aplicación",
  REVERTIR: "Reversión",
  APROBAR: "Aprobación",
  RECHAZAR: "Rechazo",
  EXCLUIR: "Exclusión",
};

/** Explicación de las acciones de seguridad que no se entienden solo por su nombre. */
const AYUDA_ACCION: Record<string, string> = {
  REUTILIZACION_TOKEN:
    "Se presentó una renovación de sesión ya usada: por seguridad se cerraron las sesiones de ese dispositivo.",
  USUARIO_BLOQUEADO: "Demasiados intentos fallidos: el usuario quedó bloqueado temporalmente.",
  REVOCAR_SESIONES: "Se cerraron todas las sesiones abiertas del usuario.",
};

export const ACCIONES = Object.entries(NOMBRES_ACCION)
  .map(([value, label]) => ({ value, label }))
  .sort((a, b) => a.label.localeCompare(b.label, "es"));

/** Nombre de una acción; las que aún no tienen nombre propio se vuelven legibles. */
export function nombreDeAccion(accion: string): string {
  return NOMBRES_ACCION[accion] ?? textoLegible(accion);
}

function nombreDeEntidad(entidad: string): string {
  return ENTIDADES.find((x) => x.value === entidad)?.label ?? textoLegible(entidad);
}

const ALERTAS = new Set([
  "INICIO_SESION_FALLIDO",
  "USUARIO_BLOQUEADO",
  "REUTILIZACION_TOKEN",
  "ANULAR",
  "ELIMINAR",
]);

/** Inicio del día (inclusive) en Lima, como instante: la API filtra por fecha y hora. */
function inicioDelDia(fecha: string): string {
  return `${fecha}T00:00:00-05:00`;
}

/** Fin del día en Lima: el inicio del día siguiente (la API trata «hasta» como exclusivo). */
function finDelDia(fecha: string): string {
  return inicioDelDia(dayjs(fecha).add(1, "day").format("YYYY-MM-DD"));
}

function texto(valor: unknown): string {
  if (valor === null || valor === undefined) {
    return "—";
  }
  return typeof valor === "object" ? JSON.stringify(valor) : String(valor);
}

/** Quién hizo la operación: persona (nombre y usuario), proceso del sistema o «Sistema». */
interface Autor {
  nombre: string;
  detalle?: string;
}

function autorDe(evento: EventoAuditoria, usuarios: Map<number, UsuarioDetalle>): Autor {
  const cuenta = evento.usuario;
  if (!cuenta) {
    return { nombre: "Sistema" };
  }
  if (cuenta.startsWith("sistema:")) {
    return { nombre: "Sistema", detalle: textoLegible(cuenta.slice("sistema:".length)) };
  }
  const persona = evento.id_usuario === null ? undefined : usuarios.get(evento.id_usuario);
  return persona
    ? { nombre: persona.nombre_completo, detalle: `@${cuenta}` }
    : { nombre: `@${cuenta}` };
}

function CeldaAutor({ autor }: { autor: Autor }) {
  return (
    <div>
      <Text size="sm" fw={autor.nombre === "Sistema" ? undefined : 500} lh={1.3}>
        {autor.nombre}
      </Text>
      {autor.detalle && (
        <Text size="xs" c="dimmed" lh={1.3}>
          {autor.detalle}
        </Text>
      )}
    </div>
  );
}

/** Valor de un campo: en color (rojo el anterior, verde el nuevo) solo si existe. */
function Valor({ valor, color }: { valor: unknown; color: string }) {
  const vacio = valor === null || valor === undefined;
  return (
    <Table.Td c={vacio ? "dimmed" : color} style={{ overflowWrap: "anywhere" }}>
      {texto(valor)}
    </Table.Td>
  );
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
    <Table.ScrollContainer minWidth={480}>
      <Table verticalSpacing={6} aria-label="Cambios del evento" layout="fixed">
        <Table.Thead>
          <Table.Tr>
            <Table.Th w="26%">Campo</Table.Th>
            <Table.Th w="37%">Antes</Table.Th>
            <Table.Th w="37%">Después</Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {campos.map((campo) => (
            <Table.Tr key={campo}>
              <Table.Td fw={500} title={campo}>
                {textoLegible(campo)}
              </Table.Td>
              <Valor valor={antes[campo]} color="var(--mantine-color-red-text)" />
              <Valor valor={despues[campo]} color="var(--mantine-color-verde-text)" />
            </Table.Tr>
          ))}
        </Table.Tbody>
      </Table>
    </Table.ScrollContainer>
  );
}

function DetalleEvento({
  evento,
  autor,
  alCerrar,
}: {
  evento: EventoAuditoria;
  autor: Autor;
  alCerrar: () => void;
}) {
  const ayuda = AYUDA_ACCION[evento.accion];
  return (
    <Stack gap="md">
      <DatosDetalle
        columnas={2}
        datos={[
          { etiqueta: "Fecha y hora", valor: formatearFechaHora(evento.ocurrido_en) },
          {
            etiqueta: "Usuario",
            valor: autor.detalle ? `${autor.nombre} (${autor.detalle})` : autor.nombre,
          },
          {
            etiqueta: "Acción",
            valor: (
              <Stack gap={2}>
                <span>{nombreDeAccion(evento.accion)}</span>
                {ayuda && (
                  <Text size="xs" c="dimmed">
                    {ayuda}
                  </Text>
                )}
              </Stack>
            ),
          },
          {
            etiqueta: "Registro",
            valor: `${nombreDeEntidad(evento.entidad)}${evento.id_entidad ? ` ${evento.id_entidad}` : ""}`,
          },
          { etiqueta: "Dirección IP", valor: evento.ip },
          { etiqueta: "Código de seguimiento", valor: evento.request_id },
          { etiqueta: "Navegador", valor: evento.agente_usuario },
        ]}
      />
      <div>
        <Text fw={600} mb="xs">
          Cambios
        </Text>
        <Cambios evento={evento} />
      </div>
      <PieDialogo>
        <Button variant="default" onClick={alCerrar}>
          Cerrar
        </Button>
      </PieDialogo>
    </Stack>
  );
}

/**
 * Usuarios para nombrar a los autores y elegirlos en el filtro. Quien administra usuarios los
 * ve todos; los demás (Gerencia) eligen entre los que aparecen en los eventos cargados.
 */
function useUsuarios(eventos: readonly EventoAuditoria[] | undefined, elegido: string) {
  const { tiene } = usePermisos();
  const consulta = useQuery({
    ...consultasAdministracion.todosLosUsuarios(),
    enabled: tiene("usuarios:gestionar"),
  });
  const porId = new Map((consulta.data ?? []).map((u) => [u.id_usuario, u]));
  const opciones = new Map<string, string>();
  if (consulta.data) {
    for (const u of [...consulta.data].sort((a, b) =>
      a.nombre_completo.localeCompare(b.nombre_completo, "es"),
    )) {
      opciones.set(String(u.id_usuario), `${u.nombre_completo} (@${u.usuario})`);
    }
  } else {
    for (const e of eventos ?? []) {
      if (e.id_usuario !== null && e.usuario && !e.usuario.startsWith("sistema:")) {
        opciones.set(String(e.id_usuario), `@${e.usuario}`);
      }
    }
  }
  if (elegido && !opciones.has(elegido)) {
    opciones.set(elegido, `Usuario n.º ${elegido}`);
  }
  return {
    porId,
    opciones: [...opciones].map(([value, label]) => ({ value, label })),
  };
}

/** Bitácora inmutable: quién hizo qué, cuándo, desde dónde y con qué valores. */
export function PaginaAuditoria() {
  const [elegido, setElegido] = useState<EventoAuditoria | null>(null);
  const { filtros, limite, desplazamiento, cambiar, cambiarLimite, irADesplazamiento } =
    useFiltrosUrl(["entidad", "id", "accion", "usuario", "desde", "hasta"] as const);
  const parametros = {
    entidad: filtros.entidad || undefined,
    id_entidad: filtros.id || undefined,
    accion: filtros.accion || undefined,
    id_usuario: filtros.usuario ? Number(filtros.usuario) : undefined,
    desde: filtros.desde ? inicioDelDia(filtros.desde) : undefined,
    hasta: filtros.hasta ? finDelDia(filtros.hasta) : undefined,
  };
  const consulta = useQuery({
    queryKey: ["auditoria", parametros, limite, desplazamiento],
    queryFn: ({ signal }) =>
      resultado(
        api.GET("/api/v1/auditoria", {
          params: { query: { ...parametros, limite, desplazamiento } },
          signal,
        }),
      ),
    placeholderData: keepPreviousData,
  });
  const usuarios = useUsuarios(consulta.data?.items, filtros.usuario);
  const columnas: ColumnaTabla<EventoAuditoria>[] = [
    {
      clave: "fecha",
      titulo: "Fecha y hora",
      ancho: 160,
      celda: (e) => <span className="gm-numero">{formatearFechaHora(e.ocurrido_en)}</span>,
    },
    {
      clave: "usuario",
      titulo: "Usuario",
      ancho: 220,
      celda: (e) => <CeldaAutor autor={autorDe(e, usuarios.porId)} />,
    },
    {
      clave: "accion",
      titulo: "Acción",
      ancho: 230,
      celda: (e) => (
        <Badge
          variant="light"
          radius="sm"
          color={ALERTAS.has(e.accion) ? "red" : "verde"}
          style={{ textTransform: "none" }}
        >
          {nombreDeAccion(e.accion)}
        </Badge>
      ),
    },
    {
      clave: "entidad",
      titulo: "Registro",
      celda: (e) => `${nombreDeEntidad(e.entidad)}${e.id_entidad ? ` ${e.id_entidad}` : ""}`,
    },
    {
      clave: "origen",
      titulo: "Origen",
      visibleDesde: "lg",
      ancho: 130,
      celda: (e) => (
        <Text size="xs" c="dimmed" className="gm-numero">
          {e.ip ?? "—"}
        </Text>
      ),
    },
    {
      clave: "ver",
      titulo: "Detalle",
      ancho: 80,
      celda: (e) => (
        <Tooltip label="Ver detalle del evento">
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
      <Stack gap="xs">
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
            label="N.º del registro"
            placeholder="Ej. 325"
            value={filtros.id}
            onChange={(e) => cambiar({ id: e.currentTarget.value.trim() })}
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
            w={240}
          />
          <Select
            label="Usuario"
            placeholder="Todos"
            clearable
            searchable
            nothingFoundMessage="Sin coincidencias"
            data={usuarios.opciones}
            value={filtros.usuario || null}
            onChange={(usuario) => cambiar({ usuario })}
            w={260}
          />
        </Group>
        <Group gap="sm" align="flex-end" wrap="wrap">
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
          <div style={{ paddingBottom: 6 }}>
            <AtajosPeriodo
              atajos={["hoy", "ultimos-7", "ultimos-30"]}
              desde={filtros.desde}
              hasta={filtros.hasta}
              alElegir={(rango) => cambiar(rango)}
            />
          </div>
        </Group>
      </Stack>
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
          consulta.data
            ? {
                total: consulta.data.total,
                limite,
                desplazamiento,
                alCambiar: irADesplazamiento,
                alCambiarLimite: cambiarLimite,
              }
            : undefined
        }
      />
      <Modal
        opened={elegido !== null}
        onClose={() => setElegido(null)}
        title={elegido ? `Evento n.º ${elegido.id_evento}` : ""}
        size="xl"
      >
        {elegido && (
          <DetalleEvento
            evento={elegido}
            autor={autorDe(elegido, usuarios.porId)}
            alCerrar={() => setElegido(null)}
          />
        )}
      </Modal>
    </Pagina>
  );
}
