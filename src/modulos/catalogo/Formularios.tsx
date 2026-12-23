import {
  Alert,
  Anchor,
  Badge,
  Button,
  Group,
  Stack,
  Switch,
  Text,
  Textarea,
  TextInput,
} from "@mantine/core";
import { schemaResolver, useForm } from "@mantine/form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { z } from "zod/v4";
import { api, resultado } from "@/api/cliente";
import { mensajeDeError } from "@/api/errores";
import type { LineaServicioSalida, TipoEntregableSalida } from "@/api/esquema";
import { Etiqueta } from "@/diseno/Etiqueta";
import { cambiosDe, erroresPorCampo, textoOpcional } from "@/diseno/formularios";
import { PieDialogo } from "@/diseno/PieDialogo";

const codigo = z
  .string()
  .trim()
  .regex(/^[A-Za-z][A-Za-z0-9_]{1,29}$/, {
    error: "De 2 a 30 caracteres: letras, números o guion bajo, empezando por una letra.",
  });

/**
 * Código interno a partir del nombre: sin tildes, en mayúsculas, con guion bajo entre palabras
 * y hasta 30 caracteres («Línea base social» → «LINEA_BASE_SOCIAL»).
 */
export function codigoDesdeNombre(nombre: string): string {
  return nombre
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "_")
    .replace(/^[^A-Z]+/, "")
    .slice(0, 30)
    .replace(/_+$/, "");
}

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
    <PieDialogo>
      <Button variant="default" onClick={alCancelar}>
        Cancelar
      </Button>
      <Button type="submit" loading={cargando}>
        {texto}
      </Button>
    </PieDialogo>
  );
}

interface ValoresConCodigo {
  codigo: string;
  nombre: string;
}

/**
 * Código generado desde el nombre, visible como insignia, con la opción discreta de ajustarlo
 * antes de guardar (después ya no se puede cambiar).
 */
function useCodigoAutomatico<V extends ValoresConCodigo>(formulario: {
  getValues: () => V;
  setFieldValue: (campo: "codigo", valor: string) => void;
}) {
  const [manual, setManual] = useState(false);
  return {
    manual,
    ajustar: () => setManual(true),
    alCambiarNombre: (nombre: string) => {
      if (!manual) {
        formulario.setFieldValue("codigo", codigoDesdeNombre(nombre));
      }
    },
  };
}

function CampoCodigo({
  manual,
  ajustar,
  codigoActual,
  error,
  entradas,
}: {
  manual: boolean;
  ajustar: () => void;
  codigoActual: string;
  error: unknown;
  entradas: object;
}) {
  if (manual || error) {
    return (
      <TextInput
        label={
          <Etiqueta
            texto="Código"
            ayuda="Identificador corto en mayúsculas. No se puede cambiar después de guardar."
          />
        }
        aria-label="Código"
        withAsterisk
        maxLength={30}
        styles={{
          input: { textTransform: "uppercase", fontFamily: "var(--mantine-font-family-monospace)" },
        }}
        {...entradas}
      />
    );
  }
  return (
    <Group gap="xs" mt={-6}>
      <Text size="xs" c="dimmed">
        Código:
      </Text>
      {codigoActual ? (
        <Badge variant="light" color="gray" radius="sm" ff="monospace">
          {codigoActual}
        </Badge>
      ) : (
        <Text size="xs" c="dimmed" fs="italic">
          se genera a partir del nombre
        </Text>
      )}
      <Anchor component="button" type="button" size="xs" onClick={ajustar}>
        Ajustar código
      </Anchor>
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
    mode: "controlled",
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
  const automatico = useCodigoAutomatico(formulario);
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
  const entradaNombre = formulario.getInputProps("nombre");
  return (
    <form onSubmit={formulario.onSubmit((v) => guardar.mutate(v))} noValidate>
      <Stack gap="md">
        {errorGeneral && (
          <Alert color="red" role="alert">
            {errorGeneral}
          </Alert>
        )}
        <TextInput
          label="Nombre"
          withAsterisk
          placeholder="Gestión ambiental"
          data-autofocus
          {...entradaNombre}
          onChange={(evento) => {
            entradaNombre.onChange(evento);
            automatico.alCambiarNombre(evento.currentTarget.value);
          }}
        />
        {!linea && (
          <CampoCodigo
            manual={automatico.manual}
            ajustar={automatico.ajustar}
            codigoActual={formulario.getValues().codigo}
            error={formulario.errors.codigo}
            entradas={formulario.getInputProps("codigo")}
          />
        )}
        <Textarea
          label="Descripción"
          placeholder="Especialidad, alcance o normativa que acredita"
          autosize
          minRows={2}
          maxLength={255}
          {...formulario.getInputProps("descripcion")}
        />
        {linea && (
          <Switch
            label={
              <Etiqueta
                texto="Línea activa"
                ayuda="Las líneas inactivas no se ofrecen en proyectos ni comprobantes nuevos."
              />
            }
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
    mode: "controlled",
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
  const automatico = useCodigoAutomatico(formulario);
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
  const entradaNombre = formulario.getInputProps("nombre");
  return (
    <form onSubmit={formulario.onSubmit((v) => guardar.mutate(v))} noValidate>
      <Stack gap="md">
        {errorGeneral && (
          <Alert color="red" role="alert">
            {errorGeneral}
          </Alert>
        )}
        <TextInput
          label="Nombre"
          withAsterisk
          placeholder="Línea base social"
          data-autofocus
          {...entradaNombre}
          onChange={(evento) => {
            entradaNombre.onChange(evento);
            automatico.alCambiarNombre(evento.currentTarget.value);
          }}
        />
        {!entregable && (
          <CampoCodigo
            manual={automatico.manual}
            ajustar={automatico.ajustar}
            codigoActual={formulario.getValues().codigo}
            error={formulario.errors.codigo}
            entradas={formulario.getInputProps("codigo")}
          />
        )}
        {entregable && (
          <Switch
            label={
              <Etiqueta
                texto="Entregable activo"
                ayuda="Los entregables inactivos no se ofrecen en comprobantes nuevos."
              />
            }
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
