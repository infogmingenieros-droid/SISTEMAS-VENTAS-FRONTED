import { Alert, Badge, Button, Card, Group, Modal, Skeleton, Stack, Title } from "@mantine/core";
import { IconEdit, IconKey, IconLockOpen, IconLogout } from "@tabler/icons-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useParams } from "react-router";
import { api, resultado } from "@/api/cliente";
import { esErrorApi } from "@/api/errores";
import type { Permiso, UsuarioDetalle } from "@/api/esquema";
import { confirmar } from "@/diseno/confirmar";
import { DatosDetalle } from "@/diseno/DatosDetalle";
import { ErrorDeCarga } from "@/diseno/ErrorDeCarga";
import { InsigniaActivo } from "@/diseno/Insignias";
import { notificarError, notificarExito } from "@/diseno/notificaciones";
import { Pagina } from "@/diseno/Pagina";
import { PieDialogo } from "@/diseno/PieDialogo";
import { CampoClaveTemporal, CasillasRoles } from "@/modulos/administracion/campos";
import { consultasAdministracion, generarClaveTemporal } from "@/modulos/administracion/consultas";
import {
  FormularioDatosUsuario,
  PermisosIndividuales,
} from "@/modulos/administracion/FormularioUsuario";
import { NoEncontrada } from "@/modulos/sistema/NoEncontrada";
import { formatearEntero, formatearFechaHora } from "@/utilidades/formato";

function iguales(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && [...a].sort().join() === [...b].sort().join();
}

/** Roles y permisos directos con su propio botón de guardar (son dos PUT distintos). */
function AccesosUsuario({ usuario }: { usuario: UsuarioDetalle }) {
  const clienteConsultas = useQueryClient();
  const [roles, setRoles] = useState(usuario.roles);
  const [permisos, setPermisos] = useState(usuario.permisos_directos);
  useEffect(() => {
    setRoles(usuario.roles);
    setPermisos(usuario.permisos_directos);
  }, [usuario.roles, usuario.permisos_directos]);
  const actualizado = async () => {
    await clienteConsultas.invalidateQueries({ queryKey: ["usuarios"] });
    notificarExito("Los accesos del usuario quedaron actualizados.");
  };
  const guardarRoles = useMutation({
    mutationFn: () =>
      resultado(
        api.PUT("/api/v1/usuarios/{id_usuario}/roles", {
          params: { path: { id_usuario: usuario.id_usuario } },
          body: { roles },
        }),
      ),
    onSuccess: actualizado,
    onError: (error) => notificarError(error),
  });
  const guardarPermisos = useMutation({
    mutationFn: () =>
      resultado(
        api.PUT("/api/v1/usuarios/{id_usuario}/permisos", {
          params: { path: { id_usuario: usuario.id_usuario } },
          body: { permisos: permisos as Permiso[] },
        }),
      ),
    onSuccess: actualizado,
    onError: (error) => notificarError(error),
  });
  return (
    <>
      <Card>
        <Title order={4} fz="md" mb="sm">
          Roles
        </Title>
        <CasillasRoles
          etiqueta={null}
          value={roles}
          onChange={setRoles}
          error={roles.length === 0 ? "Asigne al menos un rol." : undefined}
        />
        <Group justify="flex-end" mt="md">
          <Button
            disabled={iguales(roles, usuario.roles) || roles.length === 0}
            loading={guardarRoles.isPending}
            onClick={() => guardarRoles.mutate()}
          >
            Guardar roles
          </Button>
        </Group>
      </Card>
      <PermisosIndividuales
        enTarjeta
        roles={roles}
        value={permisos}
        onChange={setPermisos}
        pie={
          <Group justify="flex-end" mt="md">
            <Button
              disabled={iguales(permisos, usuario.permisos_directos)}
              loading={guardarPermisos.isPending}
              onClick={() => guardarPermisos.mutate()}
            >
              Guardar permisos
            </Button>
          </Group>
        }
      />
    </>
  );
}

function RestablecerClave({
  usuario,
  alTerminar,
}: {
  usuario: UsuarioDetalle;
  alTerminar: () => void;
}) {
  const clienteConsultas = useQueryClient();
  const [clave, setClave] = useState(generarClaveTemporal);
  const restablecer = useMutation({
    mutationFn: () =>
      resultado(
        api.POST("/api/v1/usuarios/{id_usuario}/restablecer-clave", {
          params: { path: { id_usuario: usuario.id_usuario } },
          body: { clave_temporal: clave },
        }),
      ),
    onSuccess: async () => {
      await clienteConsultas.invalidateQueries({ queryKey: ["usuarios"] });
      notificarExito(
        `Entregue la contraseña temporal a ${usuario.nombre_completo}. Sus sesiones abiertas se cerraron.`,
        "Contraseña restablecida",
      );
      alTerminar();
    },
    onError: (error) => notificarError(error),
  });
  return (
    <Stack>
      <Alert color="orange" variant="light">
        El usuario deberá cambiar esta contraseña en su próximo ingreso.
      </Alert>
      <CampoClaveTemporal value={clave} onChange={setClave} />
      <PieDialogo>
        <Button variant="default" onClick={alTerminar}>
          Cancelar
        </Button>
        <Button
          disabled={clave.length < 12}
          loading={restablecer.isPending}
          onClick={() => restablecer.mutate()}
        >
          Restablecer contraseña
        </Button>
      </PieDialogo>
    </Stack>
  );
}

export function PaginaUsuario() {
  const id = Number(useParams().idUsuario);
  const clienteConsultas = useQueryClient();
  const [dialogo, setDialogo] = useState<"datos" | "clave" | null>(null);
  const consulta = useQuery(consultasAdministracion.usuario(id));
  const accion = useMutation({
    mutationFn: async (tipo: "desbloquear" | "cerrar-sesiones") => {
      const ruta =
        tipo === "desbloquear"
          ? "/api/v1/usuarios/{id_usuario}/desbloquear"
          : "/api/v1/usuarios/{id_usuario}/cerrar-sesiones";
      await resultado(api.POST(ruta, { params: { path: { id_usuario: id } } }));
      return tipo;
    },
    onSuccess: async (tipo) => {
      await clienteConsultas.invalidateQueries({ queryKey: ["usuarios"] });
      notificarExito(
        tipo === "desbloquear"
          ? "El usuario ya puede ingresar."
          : "Se cerraron todas las sesiones del usuario.",
      );
    },
    onError: (error) => notificarError(error),
  });

  if (consulta.isPending) {
    return <Skeleton h={360} radius="md" />;
  }
  if (consulta.isError) {
    return esErrorApi(consulta.error) && consulta.error.estado === 404 ? (
      <NoEncontrada />
    ) : (
      <ErrorDeCarga error={consulta.error} alReintentar={() => void consulta.refetch()} />
    );
  }
  const usuario = consulta.data;
  const cerrarSesiones = async () => {
    if (
      await confirmar({
        titulo: "Cerrar sesiones",
        mensaje: `Se cerrarán las ${usuario.sesiones_activas} sesiones abiertas de ${usuario.nombre_completo} en todos sus dispositivos.`,
        etiquetaConfirmar: "Cerrar sesiones",
        peligrosa: true,
      })
    ) {
      accion.mutate("cerrar-sesiones");
    }
  };

  return (
    <Pagina
      titulo={usuario.nombre_completo}
      descripcion={`@${usuario.usuario} · ${usuario.correo}`}
      miga={usuario.nombre_completo}
      volver="/administracion/usuarios"
      acciones={
        <>
          {usuario.bloqueado && (
            <Button
              variant="default"
              leftSection={<IconLockOpen size={18} />}
              onClick={() => accion.mutate("desbloquear")}
            >
              Desbloquear
            </Button>
          )}
          {usuario.sesiones_activas > 0 && (
            <Button
              variant="default"
              leftSection={<IconLogout size={18} />}
              onClick={() => void cerrarSesiones()}
            >
              Cerrar sesiones
            </Button>
          )}
          <Button
            variant="default"
            leftSection={<IconKey size={18} />}
            onClick={() => setDialogo("clave")}
          >
            Restablecer contraseña
          </Button>
          <Button leftSection={<IconEdit size={18} />} onClick={() => setDialogo("datos")}>
            Editar
          </Button>
        </>
      }
    >
      <Card>
        <DatosDetalle
          datos={[
            {
              etiqueta: "Estado",
              valor: (
                <Group gap={4}>
                  <InsigniaActivo activo={usuario.activo} />
                  {usuario.bloqueado && (
                    <Badge color="orange" variant="light" radius="sm">
                      Bloqueado hasta {formatearFechaHora(usuario.bloqueado_hasta)}
                    </Badge>
                  )}
                  {usuario.debe_cambiar_clave && (
                    <Badge color="blue" variant="light" radius="sm">
                      Debe cambiar su contraseña
                    </Badge>
                  )}
                </Group>
              ),
            },
            { etiqueta: "Sesiones abiertas", valor: formatearEntero(usuario.sesiones_activas) },
            {
              etiqueta: "Último acceso",
              valor: usuario.ultimo_acceso_en
                ? formatearFechaHora(usuario.ultimo_acceso_en)
                : "Nunca ingresó",
            },
            {
              etiqueta: "Contraseña cambiada",
              valor: formatearFechaHora(usuario.clave_cambiada_en),
            },
            { etiqueta: "Creado", valor: formatearFechaHora(usuario.creado_en) },
            {
              etiqueta: "Permisos efectivos",
              valor: `${formatearEntero(usuario.permisos_efectivos.length)} (de sus roles y los individuales)`,
            },
          ]}
        />
      </Card>
      <AccesosUsuario usuario={usuario} />
      <Modal
        opened={dialogo !== null}
        onClose={() => setDialogo(null)}
        title={dialogo === "clave" ? "Restablecer contraseña" : "Editar usuario"}
        size="lg"
      >
        {dialogo === "datos" && (
          <FormularioDatosUsuario
            usuario={usuario}
            alCancelar={() => setDialogo(null)}
            alGuardar={() => {
              setDialogo(null);
              notificarExito("Los datos del usuario se actualizaron.");
            }}
          />
        )}
        {dialogo === "clave" && (
          <RestablecerClave usuario={usuario} alTerminar={() => setDialogo(null)} />
        )}
      </Modal>
    </Pagina>
  );
}
