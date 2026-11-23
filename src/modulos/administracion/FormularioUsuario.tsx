import { Alert, Button, Checkbox, Group, SimpleGrid, Stack, Text, TextInput } from "@mantine/core";
import { schemaResolver, useForm } from "@mantine/form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { z } from "zod/v4";
import { api, resultado } from "@/api/cliente";
import { mensajeDeError } from "@/api/errores";
import type { Permiso, UsuarioDetalle } from "@/api/esquema";
import { cambiosDe, erroresPorCampo } from "@/diseno/formularios";
import {
  CampoClaveTemporal,
  CasillasPermisos,
  CasillasRoles,
} from "@/modulos/administracion/campos";
import { generarClaveTemporal } from "@/modulos/administracion/consultas";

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
        <div>
          <Text size="sm" fw={500}>
            Permisos individuales de lectura
          </Text>
          <Text size="xs" c="dimmed" mb="xs">
            Solo para quien necesite consultar un módulo sin tener el rol completo (por ejemplo, un
            Practicante).
          </Text>
          <CasillasPermisos soloLecturaOperativa {...formulario.getInputProps("permisos")} />
        </div>
        <Group justify="flex-end" mt="sm">
          <Button variant="default" onClick={alCancelar}>
            Cancelar
          </Button>
          <Button type="submit" loading={guardar.isPending}>
            Crear usuario
          </Button>
        </Group>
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
          label="Usuario activo (un usuario inactivo no puede ingresar)"
          key={formulario.key("activo")}
          {...formulario.getInputProps("activo", { type: "checkbox" })}
        />
        <Group justify="flex-end" mt="sm">
          <Button variant="default" onClick={alCancelar}>
            Cancelar
          </Button>
          <Button type="submit" loading={guardar.isPending}>
            Guardar cambios
          </Button>
        </Group>
      </Stack>
    </form>
  );
}
