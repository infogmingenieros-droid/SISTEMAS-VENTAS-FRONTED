import {
  Alert,
  Button,
  Checkbox,
  Group,
  Select,
  SimpleGrid,
  Stack,
  Textarea,
  TextInput,
} from "@mantine/core";
import { schemaResolver, useForm } from "@mantine/form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { z } from "zod/v4";
import { api, resultado } from "@/api/cliente";
import { mensajeDeError } from "@/api/errores";
import type { DocumentoContratoSalida } from "@/api/esquema";
import { CampoFecha } from "@/diseno/campos";
import { cambiosDe, erroresPorCampo, textoOpcional } from "@/diseno/formularios";
import { consultasProyectos, TIPOS_DOCUMENTO_CONTRATO } from "@/modulos/proyectos/consultas";

type TipoDocumentoContrato = (typeof TIPOS_DOCUMENTO_CONTRATO)[number]["value"];

interface ValoresDocumento {
  tipo_documento: TipoDocumentoContrato;
  numero_documento: string;
  fecha_documento: string | null;
  hipervinculo: string;
  observacion: string;
  activo: boolean;
}

const esquema = z
  .object({
    tipo_documento: z.enum(["INSTRUMENTO", "CONSTANCIA", "EXPEDIENTE", "OTRO"]),
    numero_documento: z.string().max(150, { error: "Máximo 150 caracteres." }),
    fecha_documento: z.string().nullable(),
    hipervinculo: z
      .string()
      .trim()
      .max(1000, { error: "Máximo 1000 caracteres." })
      .refine((enlace) => enlace === "" || /^https:\/\/\S+$/.test(enlace), {
        error: "El enlace debe empezar con https:// (por ejemplo, el de Google Drive).",
      }),
    observacion: z.string().max(500, { error: "Máximo 500 caracteres." }),
    activo: z.boolean(),
  })
  .refine(
    (v) =>
      v.numero_documento.trim() !== "" ||
      v.fecha_documento !== null ||
      v.hipervinculo.trim() !== "" ||
      v.observacion.trim() !== "",
    {
      error: "Indique al menos el número, la fecha, el enlace o una observación.",
      path: ["numero_documento"],
    },
  );

/** Documento de un contrato: el contrato firmado, constancias, expedientes, con su enlace. */
export function FormularioDocumento({
  idContrato,
  documento,
  alGuardar,
  alCancelar,
}: {
  idContrato: number;
  documento?: DocumentoContratoSalida;
  alGuardar: () => void;
  alCancelar: () => void;
}) {
  const clienteConsultas = useQueryClient();
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const iniciales: ValoresDocumento = {
    tipo_documento:
      (documento?.tipo_documento as TipoDocumentoContrato | undefined) ?? "INSTRUMENTO",
    numero_documento: documento?.numero_documento ?? "",
    fecha_documento: documento?.fecha_documento ?? null,
    hipervinculo: documento?.hipervinculo ?? "",
    observacion: documento?.observacion ?? "",
    activo: documento?.activo ?? true,
  };
  const formulario = useForm<ValoresDocumento>({
    mode: "uncontrolled",
    initialValues: iniciales,
    validate: schemaResolver(esquema, { sync: true }),
  });

  const guardar = useMutation({
    mutationFn: (v: ValoresDocumento) => {
      const datos = {
        numero_documento: textoOpcional(v.numero_documento),
        fecha_documento: v.fecha_documento,
        hipervinculo: textoOpcional(v.hipervinculo),
        observacion: textoOpcional(v.observacion),
      };
      if (documento === undefined) {
        return resultado(
          api.POST("/api/v1/contratos/{id_contrato}/documentos", {
            params: { path: { id_contrato: idContrato } },
            body: { ...datos, tipo_documento: v.tipo_documento },
          }),
        );
      }
      return resultado(
        api.PATCH("/api/v1/contratos/{id_contrato}/documentos/{id_documento}", {
          params: { path: { id_contrato: idContrato, id_documento: documento.id_documento } },
          body: {
            ...cambiosDe(
              {
                numero_documento: documento.numero_documento,
                fecha_documento: documento.fecha_documento,
                hipervinculo: documento.hipervinculo,
                observacion: documento.observacion,
              },
              datos,
            ),
            ...(v.activo !== documento.activo ? { activo: v.activo } : {}),
          },
        }),
      );
    },
    onSuccess: async () => {
      await clienteConsultas.invalidateQueries({ queryKey: consultasProyectos.todas });
      alGuardar();
    },
    onError: (error) => {
      const porCampo = erroresPorCampo(error, Object.keys(iniciales), {
        DOCUMENTO_VACIO: "numero_documento",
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
        <Select
          label="Tipo de documento"
          data={TIPOS_DOCUMENTO_CONTRATO.map((t) => ({ value: t.value, label: t.label }))}
          allowDeselect={false}
          disabled={documento !== undefined}
          key={formulario.key("tipo_documento")}
          {...formulario.getInputProps("tipo_documento")}
        />
        <SimpleGrid cols={{ base: 1, sm: 2 }}>
          <TextInput
            label="Número"
            key={formulario.key("numero_documento")}
            {...formulario.getInputProps("numero_documento")}
          />
          <CampoFecha
            label="Fecha"
            key={formulario.key("fecha_documento")}
            {...formulario.getInputProps("fecha_documento")}
          />
        </SimpleGrid>
        <TextInput
          label="Enlace al documento"
          placeholder="https://drive.google.com/…"
          key={formulario.key("hipervinculo")}
          {...formulario.getInputProps("hipervinculo")}
        />
        <Textarea
          label="Observación"
          autosize
          minRows={1}
          key={formulario.key("observacion")}
          {...formulario.getInputProps("observacion")}
        />
        {documento && (
          <Checkbox
            label="Documento vigente"
            key={formulario.key("activo")}
            {...formulario.getInputProps("activo", { type: "checkbox" })}
          />
        )}
        <Group justify="flex-end" mt="sm">
          <Button variant="default" onClick={alCancelar}>
            Cancelar
          </Button>
          <Button type="submit" loading={guardar.isPending}>
            {documento ? "Guardar cambios" : "Agregar documento"}
          </Button>
        </Group>
      </Stack>
    </form>
  );
}
