import { Alert, Button, Group, Select, Stack, Textarea, TextInput } from "@mantine/core";
import { schemaResolver, useForm } from "@mantine/form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { z } from "zod/v4";
import { api, resultado } from "@/api/cliente";
import { mensajeDeError } from "@/api/errores";
import type { ClienteDetalle } from "@/api/esquema";
import { cambiosDe, erroresPorCampo, textoOpcional } from "@/diseno/formularios";
import { consultasClientes } from "@/modulos/clientes/consultas";
import { errorDocumento, TIPOS_DOCUMENTO, type TipoDocumento } from "@/utilidades/documentos";

interface ValoresCliente {
  nombre_empresa: string;
  tipo_documento: TipoDocumento;
  nro_documento: string;
  direccion: string;
}

const esquema = z
  .object({
    nombre_empresa: z
      .string()
      .trim()
      .min(2, { error: "Ingrese la razón social." })
      .max(200, { error: "Máximo 200 caracteres." }),
    tipo_documento: z.enum(["0", "1", "4", "6", "7"]),
    nro_documento: z.string().trim(),
    direccion: z.string().trim().max(300, { error: "Máximo 300 caracteres." }),
  })
  .check((contexto) => {
    const { tipo_documento, nro_documento, direccion } = contexto.value;
    const error = errorDocumento(tipo_documento, nro_documento);
    if (error) {
      contexto.issues.push({
        code: "custom",
        message: error,
        input: nro_documento,
        path: ["nro_documento"],
      });
    }
    if (direccion !== "" && direccion.length < 5) {
      contexto.issues.push({
        code: "custom",
        message: "La dirección debe tener al menos 5 caracteres.",
        input: direccion,
        path: ["direccion"],
      });
    }
  });

const CODIGOS_POR_CAMPO = {
  DOCUMENTO_INVALIDO: "nro_documento",
  CLIENTE_DUPLICADO: "nro_documento",
};

/** Alta o edición de un cliente. La dirección fiscal solo se pide al crearlo. */
export function FormularioCliente({
  cliente,
  alGuardar,
  alCancelar,
}: {
  cliente?: ClienteDetalle;
  alGuardar: (cliente: ClienteDetalle) => void;
  alCancelar: () => void;
}) {
  const clienteConsultas = useQueryClient();
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const iniciales: ValoresCliente = {
    nombre_empresa: cliente?.nombre_empresa ?? "",
    tipo_documento: (cliente?.tipo_documento as TipoDocumento | undefined) ?? "6",
    nro_documento: cliente?.nro_documento ?? "",
    direccion: "",
  };
  const formulario = useForm<ValoresCliente>({
    mode: "uncontrolled",
    initialValues: iniciales,
    validate: schemaResolver(esquema, { sync: true }),
  });

  const guardar = useMutation({
    mutationFn: async (valores: ValoresCliente) => {
      const datos = {
        nombre_empresa: valores.nombre_empresa.trim(),
        tipo_documento: valores.tipo_documento,
        nro_documento: valores.nro_documento.trim().toUpperCase(),
      };
      if (cliente === undefined) {
        return resultado(
          api.POST("/api/v1/clientes", {
            body: { ...datos, direccion: textoOpcional(valores.direccion) },
          }),
        );
      }
      return resultado(
        api.PATCH("/api/v1/clientes/{id_contratante}", {
          params: { path: { id_contratante: cliente.id_contratante } },
          body: cambiosDe(
            {
              nombre_empresa: cliente.nombre_empresa,
              tipo_documento: cliente.tipo_documento,
              nro_documento: cliente.nro_documento,
            },
            datos,
          ),
        }),
      );
    },
    onSuccess: async (guardado) => {
      await clienteConsultas.invalidateQueries({ queryKey: consultasClientes.todas });
      alGuardar(guardado);
    },
    onError: (error) => {
      const porCampo = erroresPorCampo(error, Object.keys(iniciales), CODIGOS_POR_CAMPO);
      if (porCampo) {
        formulario.setErrors(porCampo);
      } else {
        setErrorGeneral(mensajeDeError(error));
      }
    },
  });

  return (
    <form
      onSubmit={formulario.onSubmit((valores) => {
        setErrorGeneral(null);
        guardar.mutate(valores);
      })}
      noValidate
    >
      <Stack gap="md">
        {errorGeneral && (
          <Alert color="red" role="alert">
            {errorGeneral}
          </Alert>
        )}
        <TextInput
          label="Razón social o nombre"
          withAsterisk
          key={formulario.key("nombre_empresa")}
          {...formulario.getInputProps("nombre_empresa")}
        />
        <Group grow align="flex-start">
          <Select
            label="Tipo de documento"
            data={TIPOS_DOCUMENTO.map((t) => ({ value: t.value, label: t.label }))}
            allowDeselect={false}
            key={formulario.key("tipo_documento")}
            {...formulario.getInputProps("tipo_documento")}
          />
          <TextInput
            label="Número"
            withAsterisk
            key={formulario.key("nro_documento")}
            {...formulario.getInputProps("nro_documento")}
          />
        </Group>
        {cliente === undefined && (
          <Textarea
            label="Dirección fiscal"
            description="Opcional. Se registra como la dirección principal del cliente."
            autosize
            minRows={2}
            key={formulario.key("direccion")}
            {...formulario.getInputProps("direccion")}
          />
        )}
        <Group justify="flex-end" mt="sm">
          <Button variant="default" onClick={alCancelar}>
            Cancelar
          </Button>
          <Button type="submit" loading={guardar.isPending}>
            {cliente ? "Guardar cambios" : "Registrar cliente"}
          </Button>
        </Group>
      </Stack>
    </form>
  );
}
