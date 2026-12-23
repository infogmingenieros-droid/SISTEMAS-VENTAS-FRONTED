import { Alert, Button, Select, SimpleGrid, Stack, Text, Textarea, TextInput } from "@mantine/core";
import { schemaResolver, useForm } from "@mantine/form";
import { IconAlertTriangle } from "@tabler/icons-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { z } from "zod/v4";
import { api, resultado } from "@/api/cliente";
import { mensajeDeError } from "@/api/errores";
import type { ClienteDetalle } from "@/api/esquema";
import { Etiqueta } from "@/diseno/Etiqueta";
import { cambiosDe, erroresPorCampo, textoOpcional } from "@/diseno/formularios";
import { PieDialogo } from "@/diseno/PieDialogo";
import { consultasClientes } from "@/modulos/clientes/consultas";
import { errorDocumento, TIPOS_DOCUMENTO, type TipoDocumento } from "@/utilidades/documentos";
import { formatearEntero } from "@/utilidades/formato";

/** Largo exacto del número para los documentos que lo tienen fijo (RUC 11, DNI 8). */
const LARGO_DOCUMENTO: Partial<Record<TipoDocumento, number>> = { "6": 11, "1": 8 };

interface ValoresCliente {
  nombre_empresa: string;
  tipo_documento: TipoDocumento;
  nro_documento: string;
  direccion: string;
}

function crearEsquema(esNuevo: boolean) {
  return z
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
      if (esNuevo && tipo_documento === "6" && direccion === "") {
        contexto.issues.push({
          code: "custom",
          message: "Ingrese la dirección fiscal: es obligatoria para un RUC.",
          input: direccion,
          path: ["direccion"],
        });
      } else if (direccion !== "" && direccion.length < 5) {
        contexto.issues.push({
          code: "custom",
          message: "La dirección debe tener al menos 5 caracteres.",
          input: direccion,
          path: ["direccion"],
        });
      }
    });
}

const CODIGOS_POR_CAMPO = {
  DOCUMENTO_INVALIDO: "nro_documento",
  CLIENTE_DUPLICADO: "nro_documento",
};

/**
 * Alta o edición de un cliente. La dirección fiscal solo se pide al crearlo (obligatoria con
 * RUC). Si el cliente ya tiene comprobantes, se advierte antes de cambiar su documento.
 */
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
    mode: "controlled",
    initialValues: iniciales,
    validate: schemaResolver(crearEsquema(cliente === undefined), { sync: true }),
  });
  const valores = formulario.getValues();
  const largo = LARGO_DOCUMENTO[valores.tipo_documento];
  const digitado = valores.nro_documento.trim().length;
  const documentoCambiado =
    cliente !== undefined &&
    (valores.nro_documento.trim().toUpperCase() !== cliente.nro_documento ||
      valores.tipo_documento !== cliente.tipo_documento);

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
          placeholder="Como figura en la consulta RUC de SUNAT"
          data-autofocus
          {...formulario.getInputProps("nombre_empresa")}
        />
        <SimpleGrid cols={{ base: 1, sm: 2 }} verticalSpacing="md">
          <Select
            label="Tipo de documento"
            data={TIPOS_DOCUMENTO.map((t) => ({ value: t.value, label: t.label }))}
            allowDeselect={false}
            {...formulario.getInputProps("tipo_documento")}
          />
          <TextInput
            label="Número"
            withAsterisk
            inputMode={largo ? "numeric" : undefined}
            maxLength={largo ?? 15}
            placeholder={largo ? `${largo} dígitos` : "De 4 a 15 caracteres"}
            rightSectionWidth={56}
            rightSection={
              largo ? (
                <Text
                  size="xs"
                  c={digitado === largo ? "verde" : "dimmed"}
                  className="gm-numero"
                  aria-hidden
                >
                  {digitado}/{largo}
                </Text>
              ) : null
            }
            {...formulario.getInputProps("nro_documento")}
          />
        </SimpleGrid>
        {documentoCambiado && cliente.total_comprobantes > 0 && (
          <Alert
            color="yellow"
            icon={<IconAlertTriangle size={18} />}
            title="Cliente con comprobantes"
          >
            Tiene {formatearEntero(cliente.total_comprobantes)}{" "}
            {cliente.total_comprobantes === 1
              ? "comprobante registrado"
              : "comprobantes registrados"}
            . Cambie el documento solo para corregir un error de digitación: lo emitido en SUNAT no
            cambia.
          </Alert>
        )}
        {cliente === undefined && (
          <Textarea
            label={
              <Etiqueta
                texto="Dirección fiscal"
                ayuda="Se registra como la dirección principal del cliente y se copia en sus comprobantes."
              />
            }
            aria-label="Dirección fiscal"
            withAsterisk={valores.tipo_documento === "6"}
            placeholder="Av. Javier Prado Este 123, San Isidro, Lima"
            autosize
            minRows={2}
            maxLength={300}
            {...formulario.getInputProps("direccion")}
          />
        )}
        <PieDialogo>
          <Button variant="default" onClick={alCancelar}>
            Cancelar
          </Button>
          <Button type="submit" loading={guardar.isPending}>
            {cliente ? "Guardar cambios" : "Registrar cliente"}
          </Button>
        </PieDialogo>
      </Stack>
    </form>
  );
}
