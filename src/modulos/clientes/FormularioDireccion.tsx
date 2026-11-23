import { Alert, Button, Checkbox, Group, Stack, Textarea } from "@mantine/core";
import { schemaResolver, useForm } from "@mantine/form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { z } from "zod/v4";
import { api, resultado } from "@/api/cliente";
import { mensajeDeError } from "@/api/errores";
import type { DireccionResumen } from "@/api/esquema";
import { erroresPorCampo } from "@/diseno/formularios";
import { consultasClientes } from "@/modulos/clientes/consultas";

const esquema = z.object({
  direccion: z
    .string()
    .trim()
    .min(5, { error: "La dirección debe tener al menos 5 caracteres." })
    .max(300, { error: "Máximo 300 caracteres." }),
  es_principal: z.boolean(),
});

/** Alta o corrección del texto de una dirección del cliente. */
export function FormularioDireccion({
  idCliente,
  direccion,
  alGuardar,
  alCancelar,
}: {
  idCliente: number;
  direccion?: DireccionResumen;
  alGuardar: () => void;
  alCancelar: () => void;
}) {
  const clienteConsultas = useQueryClient();
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const formulario = useForm({
    mode: "uncontrolled",
    initialValues: { direccion: direccion?.direccion ?? "", es_principal: false },
    validate: schemaResolver(esquema, { sync: true }),
  });

  const guardar = useMutation({
    mutationFn: (valores: { direccion: string; es_principal: boolean }) =>
      direccion
        ? resultado(
            api.PATCH("/api/v1/clientes/{id_contratante}/direcciones/{id_direccion}", {
              params: { path: { id_contratante: idCliente, id_direccion: direccion.id_direccion } },
              body: { direccion: valores.direccion.trim() },
            }),
          )
        : resultado(
            api.POST("/api/v1/clientes/{id_contratante}/direcciones", {
              params: { path: { id_contratante: idCliente } },
              body: { direccion: valores.direccion.trim(), es_principal: valores.es_principal },
            }),
          ),
    onSuccess: async () => {
      await clienteConsultas.invalidateQueries({ queryKey: consultasClientes.todas });
      alGuardar();
    },
    onError: (error) => {
      const porCampo = erroresPorCampo(error, ["direccion"], { DIRECCION_DUPLICADA: "direccion" });
      if (porCampo) {
        formulario.setErrors(porCampo);
      } else {
        setErrorGeneral(mensajeDeError(error));
      }
    },
  });

  return (
    <form onSubmit={formulario.onSubmit((valores) => guardar.mutate(valores))} noValidate>
      <Stack gap="md">
        {errorGeneral && (
          <Alert color="red" role="alert">
            {errorGeneral}
          </Alert>
        )}
        <Textarea
          label="Dirección"
          withAsterisk
          autosize
          minRows={2}
          key={formulario.key("direccion")}
          {...formulario.getInputProps("direccion")}
        />
        {!direccion && (
          <Checkbox
            label="Usar como dirección principal (la que se copia en los comprobantes)"
            key={formulario.key("es_principal")}
            {...formulario.getInputProps("es_principal", { type: "checkbox" })}
          />
        )}
        <Group justify="flex-end">
          <Button variant="default" onClick={alCancelar}>
            Cancelar
          </Button>
          <Button type="submit" loading={guardar.isPending}>
            {direccion ? "Guardar" : "Agregar dirección"}
          </Button>
        </Group>
      </Stack>
    </form>
  );
}
