import { Alert, Button, Stack, Textarea } from "@mantine/core";
import { schemaResolver, useForm } from "@mantine/form";
import { IconSearch } from "@tabler/icons-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { z } from "zod/v4";
import { api, resultado } from "@/api/cliente";
import { mensajeDeError } from "@/api/errores";
import type { ProyectoDetalle } from "@/api/esquema";
import { SelectorCliente, SelectorLineaServicio, SelectorUbigeos } from "@/diseno/campos";
import { Etiqueta } from "@/diseno/Etiqueta";
import { cambiosDe, erroresPorCampo } from "@/diseno/formularios";
import { PieDialogo } from "@/diseno/PieDialogo";
import { consultasProyectos, nombreUbicacion } from "@/modulos/proyectos/consultas";

interface ValoresProyecto {
  nombre: string;
  id_linea_servicio: string | null;
  id_contratante: string | null;
  ubicaciones: string[];
}

function crearEsquema(esNuevo: boolean) {
  return z
    .object({
      nombre: z
        .string()
        .trim()
        .min(3, { error: "Ingrese el nombre del proyecto." })
        .max(500, { error: "Máximo 500 caracteres." }),
      id_linea_servicio: z.string().nullable(),
      id_contratante: z.string().nullable(),
      ubicaciones: z.array(z.string()),
    })
    .refine((v) => !esNuevo || v.id_contratante !== null, {
      error: "Seleccione el cliente del proyecto.",
      path: ["id_contratante"],
    });
}

/** Alta o edición de un proyecto (los clientes adicionales se asocian desde su ficha). */
export function FormularioProyecto({
  proyecto,
  alGuardar,
  alCancelar,
}: {
  proyecto?: ProyectoDetalle;
  alGuardar: (proyecto: ProyectoDetalle) => void;
  alCancelar: () => void;
}) {
  const clienteConsultas = useQueryClient();
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const iniciales: ValoresProyecto = {
    nombre: proyecto?.nombre ?? "",
    id_linea_servicio: proyecto?.linea_servicio
      ? String(proyecto.linea_servicio.id_linea_servicio)
      : null,
    id_contratante: null,
    ubicaciones: proyecto?.ubicaciones.map((u) => u.codigo_ubigeo) ?? [],
  };
  const formulario = useForm<ValoresProyecto>({
    mode: "uncontrolled",
    initialValues: iniciales,
    validate: schemaResolver(crearEsquema(proyecto === undefined), { sync: true }),
  });

  const guardar = useMutation({
    mutationFn: (v: ValoresProyecto) => {
      const datos = {
        nombre: v.nombre.trim(),
        id_linea_servicio: v.id_linea_servicio ? Number(v.id_linea_servicio) : null,
        ubicaciones: v.ubicaciones,
      };
      if (proyecto === undefined) {
        return resultado(
          api.POST("/api/v1/proyectos", {
            body: { ...datos, clientes: [Number(v.id_contratante)] },
          }),
        );
      }
      return resultado(
        api.PATCH("/api/v1/proyectos/{id_proyecto}", {
          params: { path: { id_proyecto: proyecto.id_proyecto } },
          body: cambiosDe(
            {
              nombre: proyecto.nombre,
              id_linea_servicio: proyecto.linea_servicio?.id_linea_servicio ?? null,
              ubicaciones: iniciales.ubicaciones,
            },
            datos,
          ),
        }),
      );
    },
    onSuccess: async (guardado) => {
      await clienteConsultas.invalidateQueries({ queryKey: consultasProyectos.todas });
      alGuardar(guardado);
    },
    onError: (error) => {
      const porCampo = erroresPorCampo(error, ["nombre", "id_linea_servicio", "ubicaciones"], {
        CLIENTE_INACTIVO: "id_contratante",
        CLIENTE_INEXISTENTE: "id_contratante",
      });
      if (porCampo) {
        formulario.setErrors(porCampo);
      } else {
        setErrorGeneral(mensajeDeError(error));
      }
    },
  });

  return (
    <form
      onSubmit={formulario.onSubmit((v) => {
        setErrorGeneral(null);
        guardar.mutate(v);
      })}
      noValidate
    >
      <Stack gap="md">
        {errorGeneral && (
          <Alert color="red" role="alert">
            {errorGeneral}
          </Alert>
        )}
        <Textarea
          label="Nombre del proyecto"
          withAsterisk
          autosize
          minRows={2}
          maxRows={5}
          maxLength={500}
          placeholder="Como figura en el contrato o en la orden de servicio"
          data-autofocus
          key={formulario.key("nombre")}
          {...formulario.getInputProps("nombre")}
        />
        <SelectorLineaServicio
          label={
            <Etiqueta
              texto="Línea de servicio"
              ayuda="Especialidad con la que se acredita la experiencia del proyecto."
            />
          }
          aria-label="Línea de servicio"
          clearable
          key={formulario.key("id_linea_servicio")}
          {...formulario.getInputProps("id_linea_servicio")}
        />
        {proyecto === undefined && (
          <SelectorCliente
            label="Cliente"
            withAsterisk
            key={formulario.key("id_contratante")}
            {...formulario.getInputProps("id_contratante")}
          />
        )}
        <SelectorUbigeos
          label="Ámbito del proyecto"
          placeholder="Buscar distrito, provincia o departamento"
          leftSection={<IconSearch size={16} />}
          conocidos={
            proyecto?.ubicaciones.map((u) => ({
              value: u.codigo_ubigeo,
              label: nombreUbicacion(u),
            })) ?? []
          }
          key={formulario.key("ubicaciones")}
          {...formulario.getInputProps("ubicaciones")}
        />
        <PieDialogo>
          <Button variant="default" onClick={alCancelar}>
            Cancelar
          </Button>
          <Button type="submit" loading={guardar.isPending}>
            {proyecto ? "Guardar cambios" : "Registrar proyecto"}
          </Button>
        </PieDialogo>
      </Stack>
    </form>
  );
}
