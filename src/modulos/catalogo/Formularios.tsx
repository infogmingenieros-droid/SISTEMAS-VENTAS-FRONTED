import { Alert, Button, Checkbox, Group, Stack, Textarea, TextInput } from "@mantine/core";
import { schemaResolver, useForm } from "@mantine/form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { z } from "zod/v4";
import { api, resultado } from "@/api/cliente";
import { mensajeDeError } from "@/api/errores";
import type { LineaServicioSalida, TipoEntregableSalida } from "@/api/esquema";
import { cambiosDe, erroresPorCampo, textoOpcional } from "@/diseno/formularios";

const codigo = z
  .string()
  .trim()
  .regex(/^[A-Za-z][A-Za-z0-9_]{1,29}$/, {
    error: "De 2 a 30 caracteres: letras, números o «_», empezando por una letra.",
  });

function useGuardado(alGuardar: () => void) {
  const clienteConsultas = useQueryClient();
  return async () => {
    await clienteConsultas.invalidateQueries({ queryKey: ["catalogo"] });
    alGuardar();
  };
}

function Acciones({
  cargando,
  alCancelar,
  texto,
}: {
  cargando: boolean;
  alCancelar: () => void;
  texto: string;
}) {
  return (
    <Group justify="flex-end" mt="sm">
      <Button variant="default" onClick={alCancelar}>
        Cancelar
      </Button>
      <Button type="submit" loading={cargando}>
        {texto}
      </Button>
    </Group>
  );
}

/** Alta o edición de una línea de servicio (el código no cambia una vez creado). */
export function FormularioLinea({
  linea,
  alGuardar,
  alCancelar,
}: {
  linea?: LineaServicioSalida;
  alGuardar: () => void;
  alCancelar: () => void;
}) {
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const terminar = useGuardado(alGuardar);
  const iniciales = {
    codigo: linea?.codigo ?? "",
    nombre: linea?.nombre ?? "",
    descripcion: linea?.descripcion ?? "",
    activo: linea?.activo ?? true,
  };
  const formulario = useForm({
    mode: "uncontrolled",
    initialValues: iniciales,
    validate: schemaResolver(
      z.object({
        codigo: linea ? z.string() : codigo,
        nombre: z
          .string()
          .trim()
          .min(2, { error: "Ingrese el nombre." })
          .max(100, { error: "Máximo 100 caracteres." }),
        descripcion: z.string().max(255, { error: "Máximo 255 caracteres." }),
        activo: z.boolean(),
      }),
      { sync: true },
    ),
  });
  const guardar = useMutation({
    mutationFn: (v: typeof iniciales) =>
      linea
        ? resultado(
            api.PATCH("/api/v1/catalogo/lineas-servicio/{id_linea_servicio}", {
              params: { path: { id_linea_servicio: linea.id_linea_servicio } },
              body: cambiosDe(
                { nombre: linea.nombre, descripcion: linea.descripcion, activo: linea.activo },
                {
                  nombre: v.nombre.trim(),
                  descripcion: textoOpcional(v.descripcion),
                  activo: v.activo,
                },
              ),
            }),
          )
        : resultado(
            api.POST("/api/v1/catalogo/lineas-servicio", {
              body: {
                codigo: v.codigo.trim().toUpperCase(),
                nombre: v.nombre.trim(),
                descripcion: textoOpcional(v.descripcion),
              },
            }),
          ),
    onSuccess: terminar,
    onError: (error) => {
      const porCampo = erroresPorCampo(error, Object.keys(iniciales), {
        CODIGO_DUPLICADO: "codigo",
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
          label="Código"
          description="Corto y en mayúsculas, por ejemplo AMBIENTAL. No se puede cambiar después."
          disabled={linea !== undefined}
          withAsterisk={!linea}
          key={formulario.key("codigo")}
          {...formulario.getInputProps("codigo")}
        />
        <TextInput
          label="Nombre"
          withAsterisk
          key={formulario.key("nombre")}
          {...formulario.getInputProps("nombre")}
        />
        <Textarea
          label="Descripción"
          autosize
          minRows={2}
          key={formulario.key("descripcion")}
          {...formulario.getInputProps("descripcion")}
        />
        {linea && (
          <Checkbox
            label="Línea activa (las inactivas no se ofrecen en proyectos ni comprobantes nuevos)"
            key={formulario.key("activo")}
            {...formulario.getInputProps("activo", { type: "checkbox" })}
          />
        )}
        <Acciones
          cargando={guardar.isPending}
          alCancelar={alCancelar}
          texto={linea ? "Guardar cambios" : "Crear línea"}
        />
      </Stack>
    </form>
  );
}

/** Alta o edición de un tipo de entregable dentro de una línea de servicio. */
export function FormularioEntregable({
  linea,
  entregable,
  alGuardar,
  alCancelar,
}: {
  linea: LineaServicioSalida;
  entregable?: TipoEntregableSalida;
  alGuardar: () => void;
  alCancelar: () => void;
}) {
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const terminar = useGuardado(alGuardar);
  const iniciales = {
    codigo: entregable?.codigo ?? "",
    nombre: entregable?.nombre ?? "",
    activo: entregable?.activo ?? true,
  };
  const formulario = useForm({
    mode: "uncontrolled",
    initialValues: iniciales,
    validate: schemaResolver(
      z.object({
        codigo: entregable ? z.string() : codigo,
        nombre: z
          .string()
          .trim()
          .min(2, { error: "Ingrese el nombre." })
          .max(150, { error: "Máximo 150 caracteres." }),
        activo: z.boolean(),
      }),
      { sync: true },
    ),
  });
  const guardar = useMutation({
    mutationFn: (v: typeof iniciales) =>
      entregable
        ? resultado(
            api.PATCH("/api/v1/catalogo/entregables/{id_tipo_entregable}", {
              params: { path: { id_tipo_entregable: entregable.id_tipo_entregable } },
              body: cambiosDe(
                { nombre: entregable.nombre, activo: entregable.activo },
                { nombre: v.nombre.trim(), activo: v.activo },
              ),
            }),
          )
        : resultado(
            api.POST("/api/v1/catalogo/lineas-servicio/{id_linea_servicio}/entregables", {
              params: { path: { id_linea_servicio: linea.id_linea_servicio } },
              body: { codigo: v.codigo.trim().toUpperCase(), nombre: v.nombre.trim() },
            }),
          ),
    onSuccess: terminar,
    onError: (error) => {
      const porCampo = erroresPorCampo(error, Object.keys(iniciales), {
        CODIGO_DUPLICADO: "codigo",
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
          label="Código"
          description="Por ejemplo, LINEA_BASE. No se puede cambiar después."
          disabled={entregable !== undefined}
          withAsterisk={!entregable}
          key={formulario.key("codigo")}
          {...formulario.getInputProps("codigo")}
        />
        <TextInput
          label="Nombre"
          withAsterisk
          key={formulario.key("nombre")}
          {...formulario.getInputProps("nombre")}
        />
        {entregable && (
          <Checkbox
            label="Entregable activo"
            key={formulario.key("activo")}
            {...formulario.getInputProps("activo", { type: "checkbox" })}
          />
        )}
        <Acciones
          cargando={guardar.isPending}
          alCancelar={alCancelar}
          texto={entregable ? "Guardar cambios" : "Agregar entregable"}
        />
      </Stack>
    </form>
  );
}
