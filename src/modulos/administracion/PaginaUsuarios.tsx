import { Anchor, Badge, Button, Group, Modal, Select, Stack, Tabs, Text } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { IconPlus, IconShieldLock, IconUsers } from "@tabler/icons-react";
import { useQueries, useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router";
import type { UsuarioDetalle } from "@/api/esquema";
import { consultasReferencia } from "@/api/referencias";
import { CampoBusqueda, useFiltrosUrl } from "@/diseno/filtros";
import { InsigniaActivo } from "@/diseno/Insignias";
import { notificarExito } from "@/diseno/notificaciones";
import { Pagina } from "@/diseno/Pagina";
import { PestanasEstado } from "@/diseno/PestanasEstado";
import { type ColumnaTabla, TablaDatos } from "@/diseno/TablaDatos";
import { consultasAdministracion } from "@/modulos/administracion/consultas";
import { FormularioNuevoUsuario } from "@/modulos/administracion/FormularioUsuario";
import { Roles } from "@/modulos/administracion/Roles";
import { formatearFechaHora } from "@/utilidades/formato";
import { nombreDeRol } from "@/utilidades/roles";

const COLUMNAS: ColumnaTabla<UsuarioDetalle>[] = [
  {
    clave: "usuario",
    titulo: "Usuario",
    celda: (u) => (
      <div>
        <Anchor component={Link} to={`/administracion/usuarios/${u.id_usuario}`} fw={600}>
          {u.nombre_completo}
        </Anchor>
        <Text size="xs" c="dimmed">
          @{u.usuario}
        </Text>
      </div>
    ),
  },
  { clave: "correo", titulo: "Correo", visibleDesde: "md", celda: (u) => u.correo },
  {
    clave: "roles",
    titulo: "Roles",
    celda: (u) => (
      <Group gap={4} wrap="wrap">
        {u.roles.map((rol) => (
          <Badge key={rol} variant="light" radius="sm" size="sm" tt="none">
            {nombreDeRol(rol)}
          </Badge>
        ))}
      </Group>
    ),
  },
  {
    clave: "estado",
    titulo: "Estado",
    ancho: 150,
    celda: (u) => (
      <Group gap={4}>
        <InsigniaActivo activo={u.activo} />
        {u.bloqueado && (
          <Badge color="orange" variant="light" radius="sm">
            Bloqueado
          </Badge>
        )}
      </Group>
    ),
  },
  {
    clave: "acceso",
    titulo: "Último acceso",
    visibleDesde: "lg",
    ancho: 170,
    celda: (u) =>
      u.ultimo_acceso_en ? (
        <span className="gm-numero">{formatearFechaHora(u.ultimo_acceso_en)}</span>
      ) : (
        <Text size="sm" c="dimmed" fs="italic">
          Nunca ingresó
        </Text>
      ),
  },
];

const ESTADOS = [
  { valor: "", etiqueta: "Todos" },
  { valor: "true", etiqueta: "Activos" },
  { valor: "false", etiqueta: "Inactivos" },
] as const;

function ListaUsuarios() {
  const navegar = useNavigate();
  const [nuevoAbierto, nuevo] = useDisclosure(false);
  const roles = useQuery(consultasReferencia.roles());
  const { filtros, limite, desplazamiento, cambiar, cambiarLimite, irADesplazamiento } =
    useFiltrosUrl(["texto", "activo", "rol"] as const);
  const consulta = useQuery(
    consultasAdministracion.usuarios({
      texto: filtros.texto,
      activo: filtros.activo === "" ? undefined : filtros.activo === "true",
      rol: filtros.rol,
      desplazamiento,
      limite,
    }),
  );
  // Contadores de cada pestaña con la búsqueda y el rol elegidos (una fila por consulta).
  const conteos = useQueries({
    queries: ESTADOS.map(({ valor }) =>
      consultasAdministracion.usuarios({
        texto: filtros.texto,
        activo: valor === "" ? undefined : valor === "true",
        rol: filtros.rol,
        desplazamiento: 0,
        limite: 1,
      }),
    ),
  });
  return (
    <Stack>
      <Group justify="space-between" align="flex-end" gap="sm">
        <Group gap="sm" align="flex-end">
          <CampoBusqueda
            valor={filtros.texto}
            alCambiar={(texto) => cambiar({ texto })}
            placeholder="Buscar por usuario, nombre o correo"
            aria-label="Buscar usuarios"
            w={{ base: "100%", sm: 300 }}
          />
          <Select
            aria-label="Rol"
            placeholder="Todos los roles"
            clearable
            data={(roles.data ?? []).map((r) => ({ value: r.codigo, label: r.nombre }))}
            value={filtros.rol || null}
            onChange={(rol) => cambiar({ rol })}
            w={200}
          />
          <PestanasEstado
            etiqueta="Estado"
            valor={filtros.activo as (typeof ESTADOS)[number]["valor"]}
            alCambiar={(activo) => cambiar({ activo })}
            opciones={ESTADOS.map((estado, indice) => ({
              ...estado,
              cantidad: conteos[indice]?.data?.total,
            }))}
          />
        </Group>
        <Button leftSection={<IconPlus size={18} />} onClick={nuevo.open}>
          Nuevo usuario
        </Button>
      </Group>
      <TablaDatos
        etiqueta="Usuarios"
        columnas={COLUMNAS}
        filas={consulta.data?.items}
        claveFila={(u) => u.id_usuario}
        cargando={consulta.isPending}
        error={consulta.error}
        alReintentar={() => void consulta.refetch()}
        alSeleccionar={(u) => navegar(`/administracion/usuarios/${u.id_usuario}`)}
        vacio="No hay usuarios con estos filtros."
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
      <Modal opened={nuevoAbierto} onClose={nuevo.close} title="Nuevo usuario" size="xl">
        <FormularioNuevoUsuario
          alCancelar={nuevo.close}
          alGuardar={(usuario) => {
            nuevo.close();
            notificarExito(
              `${usuario.usuario} deberá cambiar su contraseña temporal al ingresar.`,
              "Usuario creado",
            );
            navegar(`/administracion/usuarios/${usuario.id_usuario}`);
          }}
        />
      </Modal>
    </Stack>
  );
}

/** Usuarios del sistema y roles con sus permisos. */
export function PaginaUsuarios() {
  const { filtros, cambiar } = useFiltrosUrl(["vista"] as const);
  return (
    <Pagina
      titulo="Usuarios y roles"
      descripcion="Accesos al sistema: usuarios, roles, permisos, bloqueos y sesiones."
    >
      <Tabs
        value={filtros.vista || "usuarios"}
        onChange={(vista) => cambiar({ vista: vista === "usuarios" ? null : vista })}
      >
        <Tabs.List mb="md">
          <Tabs.Tab value="usuarios" leftSection={<IconUsers size={16} />}>
            Usuarios
          </Tabs.Tab>
          <Tabs.Tab value="roles" leftSection={<IconShieldLock size={16} />}>
            Roles y permisos
          </Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="usuarios">
          <ListaUsuarios />
        </Tabs.Panel>
        <Tabs.Panel value="roles">
          <Roles />
        </Tabs.Panel>
      </Tabs>
    </Pagina>
  );
}
