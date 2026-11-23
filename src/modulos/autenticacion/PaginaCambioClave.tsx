import {
  Alert,
  Anchor,
  Button,
  Center,
  Group,
  List,
  Paper,
  PasswordInput,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { schemaResolver, useForm } from "@mantine/form";
import { useDocumentTitle } from "@mantine/hooks";
import { notifications } from "@mantine/notifications";
import { IconAlertTriangle, IconShieldLock } from "@tabler/icons-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { z } from "zod/v4";
import { api, resultado } from "@/api/cliente";
import { esErrorApi, mensajeDeError } from "@/api/errores";
import logoColor from "@/assets/marca/logo-gm.png";
import { usePerfil, useSesion } from "@/sesion/ProveedorSesion";

/** Misma política que el backend (`seguridad/claves.py`); el backend la vuelve a validar. */
export const LONGITUD_MINIMA_CLAVE = 12;

function crearEsquema(usuario: string) {
  return z
    .object({
      claveActual: z.string().min(1, { error: "Ingrese su contraseña actual." }),
      claveNueva: z
        .string()
        .min(LONGITUD_MINIMA_CLAVE, {
          error: `Debe tener al menos ${LONGITUD_MINIMA_CLAVE} caracteres.`,
        })
        .max(128, { error: "No debe superar 128 caracteres." })
        .refine((clave) => new Set(clave.toLowerCase()).size >= 4, {
          error: "Debe contener al menos 4 caracteres distintos.",
        })
        .refine((clave) => usuario.length < 3 || !clave.toLowerCase().includes(usuario), {
          error: "No debe contener su usuario.",
        }),
      confirmacion: z.string(),
    })
    .refine((datos) => datos.claveNueva === datos.confirmacion, {
      error: "Las contraseñas no coinciden.",
      path: ["confirmacion"],
    })
    .refine((datos) => datos.claveNueva !== datos.claveActual, {
      error: "La nueva contraseña debe ser distinta de la actual.",
      path: ["claveNueva"],
    });
}

export function PaginaCambioClave() {
  useDocumentTitle("Cambiar contraseña · GM Ventas");
  const perfil = usePerfil();
  const { recargarPerfil, cerrar } = useSesion();
  const navegar = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const formulario = useForm({
    mode: "uncontrolled",
    initialValues: { claveActual: "", claveNueva: "", confirmacion: "" },
    validate: schemaResolver(crearEsquema(perfil.usuario.toLowerCase()), { sync: true }),
  });

  const enviar = async (valores: { claveActual: string; claveNueva: string }) => {
    setError(null);
    setEnviando(true);
    try {
      await resultado(
        api.POST("/api/v1/auth/cambiar-clave", {
          body: { clave_actual: valores.claveActual, clave_nueva: valores.claveNueva },
        }),
      );
      await recargarPerfil();
      notifications.show({
        color: "verde",
        title: "Contraseña actualizada",
        message: "Sus otras sesiones abiertas se cerraron por seguridad.",
      });
      navegar("/", { replace: true });
    } catch (fallo) {
      if (esErrorApi(fallo) && fallo.codigo === "CLAVE_ACTUAL_INCORRECTA") {
        formulario.setFieldError("claveActual", mensajeDeError(fallo));
      } else {
        setError(mensajeDeError(fallo));
      }
      setEnviando(false);
    }
  };

  return (
    <Center mih="100dvh" p="md" bg="var(--gm-pagina-fondo)">
      <Paper withBorder shadow="sm" p="xl" w="100%" maw={460}>
        <Stack gap="lg">
          <img src={logoColor} alt="GM Ingenieros y Consultores" height={40} width={211} />
          <Group gap="sm" wrap="nowrap">
            <IconShieldLock size={28} color="var(--mantine-primary-color-filled)" />
            <Title order={2} fz="h3">
              Cambiar contraseña
            </Title>
          </Group>

          {perfil.debe_cambiar_clave && (
            <Alert color="orange" icon={<IconAlertTriangle />}>
              Por seguridad debe cambiar su contraseña antes de continuar.
            </Alert>
          )}
          {error && (
            <Alert color="red" icon={<IconAlertTriangle />} role="alert">
              {error}
            </Alert>
          )}

          <form onSubmit={formulario.onSubmit(enviar)} noValidate>
            <Stack gap="md">
              <PasswordInput
                label="Contraseña actual"
                autoComplete="current-password"
                key={formulario.key("claveActual")}
                {...formulario.getInputProps("claveActual")}
              />
              <PasswordInput
                label="Nueva contraseña"
                autoComplete="new-password"
                key={formulario.key("claveNueva")}
                {...formulario.getInputProps("claveNueva")}
              />
              <PasswordInput
                label="Repita la nueva contraseña"
                autoComplete="new-password"
                key={formulario.key("confirmacion")}
                {...formulario.getInputProps("confirmacion")}
              />
              <List size="xs" c="dimmed" spacing={2}>
                <List.Item>
                  Al menos {LONGITUD_MINIMA_CLAVE} caracteres; una frase es ideal.
                </List.Item>
                <List.Item>Sin su usuario ni su correo, y no una clave común.</List.Item>
              </List>
              <Button type="submit" fullWidth loading={enviando}>
                Guardar nueva contraseña
              </Button>
            </Stack>
          </form>

          <Group justify="space-between">
            {perfil.debe_cambiar_clave ? (
              <span />
            ) : (
              <Anchor component={Link} to="/" size="sm">
                Volver al inicio
              </Anchor>
            )}
            <Anchor
              component="button"
              type="button"
              size="sm"
              c="dimmed"
              onClick={() => void cerrar()}
            >
              Cerrar sesión
            </Anchor>
          </Group>
          <Text size="xs" c="dimmed">
            Usuario: {perfil.usuario}
          </Text>
        </Stack>
      </Paper>
    </Center>
  );
}
