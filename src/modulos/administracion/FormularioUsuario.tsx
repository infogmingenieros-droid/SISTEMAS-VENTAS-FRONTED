import {
  Alert,
  Box,
  Button,
  Card,
  Checkbox,
  Collapse,
  Group,
  Paper,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { schemaResolver, useForm } from "@mantine/form";
import { IconChevronDown } from "@tabler/icons-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { type ReactNode, useState } from "react";
import { z } from "zod/v4";
import { api, resultado } from "@/api/cliente";
import { mensajeDeError } from "@/api/errores";
import type { Permiso, UsuarioDetalle } from "@/api/esquema";
import { cambiosDe, erroresPorCampo } from "@/diseno/formularios";
import { PieDialogo } from "@/diseno/PieDialogo";
import {
  CampoClaveTemporal,
  CasillasPermisos,
  CasillasRoles,
} from "@/modulos/administracion/campos";
import { generarClaveTemporal } from "@/modulos/administracion/consultas";

const ROL_PRACTICANTE = "PRACTICANTE";

const correo = z
  .string()
  .trim()
  .max(254, { error: "Máximo 254 caracteres." })
  .regex(/^[^@\s]+@[^@\s]+\.[^@\s]+$/, { error: "Ingrese un correo válido." });
const nombre = z
  .string()
  .trim()
  .min(3, { error: "Ingrese el nombre completo." })
  .max(150, { error: "Máximo 150 caracteres." });

/**
 * Permisos individuales de lectura, plegados: se despliegan solos al elegir el rol Practicante
 * (que no tiene permisos propios) o si ya hay alguno marcado; para los demás roles quedan como
 * ajuste avanzado, a un clic.
 */
export function PermisosIndividuales({
  roles,
  value,
  onChange,
  enTarjeta = false,
  pie,
}: {
  roles: readonly string[];
  value: string[];
  onChange: (permisos: string[]) => void;
  /** En la ficha del usuario: tarjeta con título de sección (en el alta, un recuadro). */
  enTarjeta?: boolean;
  /** Acciones bajo las casillas (guardar), visibles solo con la sección desplegada. */
  pie?: ReactNode;
}) {
  const [abierto, setAbierto] = useState(false);
  const necesarios = roles.includes(ROL_PRACTICANTE);
  const visible = necesarios || abierto || value.length > 0;
  const Contenedor = enTarjeta ? Card : Paper;
  return (
    <Contenedor withBorder radius="md" p={enTarjeta ? "lg" : "md"}>
      <Group justify="space-between" align="flex-start" wrap="nowrap" gap="sm">
        <div style={{ minWidth: 0 }}>
          {enTarjeta ? (
            <Title order={4} fz="md">
              Permisos individuales de lectura
            </Title>
          ) : (
            <Text size="sm" fw={600}>
              Permisos individuales de lectura
            </Text>
          )}
          <Text size="xs" c="dimmed">
            {necesarios
              ? "El rol Practicante no tiene permisos propios: marque los módulos que podrá consultar."
              : "Opcional: para consultar un módulo sin tener el rol completo."}
          </Text>
        </div>
        {!necesarios && value.length === 0 && (
          <Button
            variant="subtle"
            size="compact-sm"
            rightSection={
              <IconChevronDown
                size={14}
                style={{ transform: abierto ? "rotate(180deg)" : undefined }}
              />
            }
            aria-expanded={abierto}
            onClick={() => setAbierto((v) => !v)}
            style={{ flexShrink: 0 }}
          >
            {abierto ? "Ocultar" : "Agregar permisos"}
          </Button>
        )}
      </Group>
      <Collapse expanded={visible}>
        <Box pt="md">
          <CasillasPermisos soloLecturaOperativa value={value} onChange={onChange} />
          {pie}
        </Box>
      </Collapse>
    </Contenedor>
  );
}

/** Alta de usuario: rol, contraseña temporal y, si corresponde, permisos de lectura individuales. */
export function FormularioNuevoUsuario({
  alGuardar,
  alCancelar,
}: {
  alGuardar: (usuario: UsuarioDetalle) => void;
  alCancelar: () => void;
}) {
  const clienteConsultas = useQueryClient();
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const iniciales = {
    usuario: "",
    nombre_completo: "",
    correo: "",
    clave_temporal: generarClaveTemporal(),
    roles: [] as string[],
    permisos: [] as string[],
  };
  const formulario = useForm({
    mode: "controlled",
    initialValues: iniciales,
    validate: schemaResolver(
      z.object({
        usuario: z
          .string()
          .trim()
          .regex(/^[A-Za-z0-9][A-Za-z0-9._-]{2,59}$/, {
            error: "De 3 a 60 caracteres: letras, números, punto, guion o guion bajo.",
          }),
        nombre_completo: nombre,
        correo,
        clave_temporal: z.string().min(12, { error: "Al menos 12 caracteres." }).max(128),
        roles: z.array(z.string()).min(1, { error: "Asigne al menos un rol." }),
        permisos: z.array(z.string()),
      }),
      { sync: true },
    ),
  });
  const guardar = useMutation({
    mutationFn: (v: typeof iniciales) =>
      resultado(
        api.POST("/api/v1/usuarios", {
          body: {
            usuario: v.usuario.trim(),
            nombre_completo: v.nombre_completo.trim(),
            correo: v.correo.trim(),
            clave_temporal: v.clave_temporal,
            roles: v.roles,
            permisos: v.permisos as Permiso[],
          },
        }),
      ),
    onSuccess: async (usuario) => {
      await clienteConsultas.invalidateQueries({ queryKey: ["usuarios"] });
      alGuardar(usuario);
    },
    onError: (error) => {
      const porCampo = erroresPorCampo(error, Object.keys(iniciales), {
        USUARIO_DUPLICADO: "usuario",
        CORREO_DUPLICADO: "correo",
        CLAVE_DEBIL: "clave_temporal",
        SIN_ROLES: "roles",
      });
      if (porCampo) {
        formulario.setErrors(porCampo);
      } else {
        setErrorGeneral(mensajeDeError(error));
      }
    },
  });
  return (
    <form onSubmit={formulario.onSubmit((v) => guardar.mutate(v))} noValidate>
      <Stack gap="md">
        {errorGeneral && <Alert color="red">{errorGeneral}</Alert>}
        <SimpleGrid cols={{ base: 1, sm: 2 }}>
          <TextInput
            label="Usuario"
            withAsterisk
            key={formulario.key("usuario")}
            {...formulario.getInputProps("usuario")}
          />
          <TextInput
            label="Correo"
            withAsterisk
            key={formulario.key("correo")}
            {...formulario.getInputProps("correo")}
          />
        </SimpleGrid>
        <TextInput
          label="Nombre completo"
          withAsterisk
          key={formulario.key("nombre_completo")}
          {...formulario.getInputProps("nombre_completo")}
        />
        <CampoClaveTemporal
          key={formulario.key("clave_temporal")}
          {...formulario.getInputProps("clave_temporal")}
        />
        <CasillasRoles key={formulario.key("roles")} {...formulario.getInputProps("roles")} />
        <PermisosIndividuales
          roles={formulario.getValues().roles}
          value={formulario.getValues().permisos}
          onChange={(permisos) => formulario.setFieldValue("permisos", permisos)}
        />
        <PieDialogo>
          <Button variant="default" onClick={alCancelar}>
            Cancelar
          </Button>
          <Button type="submit" loading={guardar.isPending}>
            Crear usuario
          </Button>
        </PieDialogo>
      </Stack>
    </form>
  );
}

/** Corrección del nombre, el correo y el estado de un usuario existente. */
export function FormularioDatosUsuario({
  usuario,
  alGuardar,
  alCancelar,
}: {
  usuario: UsuarioDetalle;
  alGuardar: () => void;
  alCancelar: () => void;
}) {
  const clienteConsultas = useQueryClient();
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const iniciales = {
    nombre_completo: usuario.nombre_completo,
    correo: usuario.correo,
    activo: usuario.activo,
  };
  const formulario = useForm({
    mode: "uncontrolled",
    initialValues: iniciales,
    validate: schemaResolver(z.object({ nombre_completo: nombre, correo, activo: z.boolean() }), {
      sync: true,
    }),
  });
  const guardar = useMutation({
    mutationFn: (v: typeof iniciales) =>
      resultado(
        api.PATCH("/api/v1/usuarios/{id_usuario}", {
          params: { path: { id_usuario: usuario.id_usuario } },
          body: cambiosDe(iniciales, {
            ...v,
            nombre_completo: v.nombre_completo.trim(),
            correo: v.correo.trim(),
          }),
        }),
      ),
    onSuccess: async () => {
      await clienteConsultas.invalidateQueries({ queryKey: ["usuarios"] });
      alGuardar();
    },
    onError: (error) => {
      const porCampo = erroresPorCampo(error, Object.keys(iniciales), {
        CORREO_DUPLICADO: "correo",
      });
      if (porCampo) {
        formulario.setErrors(porCampo);
      } else {
        setErrorGeneral(mensajeDeError(error));
      }
    },
  });
  return (
    <form onSubmit={formulario.onSubmit((v) => guardar.mutate(v))} noValidate>
      <Stack gap="md">
        {errorGeneral && <Alert color="red">{errorGeneral}</Alert>}
        <TextInput
          label="Nombre completo"
          withAsterisk
          key={formulario.key("nombre_completo")}
          {...formulario.getInputProps("nombre_completo")}
        />
        <TextInput
          label="Correo"
          withAsterisk
          key={formulario.key("correo")}
          {...formulario.getInputProps("correo")}
        />
        <Checkbox
          label="Usuario activo"
          description="Un usuario inactivo no puede ingresar al sistema."
          key={formulario.key("activo")}
          {...formulario.getInputProps("activo", { type: "checkbox" })}
        />
        <PieDialogo>
          <Button variant="default" onClick={alCancelar}>
            Cancelar
          </Button>
          <Button type="submit" loading={guardar.isPending}>
            Guardar cambios
          </Button>
        </PieDialogo>
      </Stack>
    </form>
  );
}
