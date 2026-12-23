import {
  Alert,
  Button,
  Group,
  Select,
  SimpleGrid,
  Stack,
  Switch,
  Textarea,
  TextInput,
} from "@mantine/core";
import { schemaResolver, useForm } from "@mantine/form";
import { IconExternalLink } from "@tabler/icons-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { z } from "zod/v4";
import { api, resultado } from "@/api/cliente";
import { mensajeDeError } from "@/api/errores";
import type { DocumentoContratoSalida } from "@/api/esquema";
import { CampoFecha } from "@/diseno/campos";
import { cambiosDe, erroresPorCampo, textoOpcional } from "@/diseno/formularios";
import { PieDialogo } from "@/diseno/PieDialogo";
import { TarjetaResumen } from "@/diseno/TarjetaResumen";
import {
  consultasProyectos,
  nombreTipoDocumentoContrato,
  TIPOS_DOCUMENTO_CONTRATO,
} from "@/modulos/proyectos/consultas";

const ENLACE_SEGURO = /^https:\/\/\S+$/;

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
      .refine((enlace) => enlace === "" || ENLACE_SEGURO.test(enlace), {
        error: "El enlace debe empezar con https://.",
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
    mode: "controlled",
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
        {documento ? (
          <TarjetaResumen
            columnas={1}
            datos={[
              {
                etiqueta: "Tipo de documento",
                valor: nombreTipoDocumentoContrato(documento.tipo_documento),
              },
            ]}
          />
        ) : (
          <Select
            label="Tipo de documento"
            data={TIPOS_DOCUMENTO_CONTRATO.map((t) => ({ value: t.value, label: t.label }))}
            allowDeselect={false}
            {...formulario.getInputProps("tipo_documento")}
          />
        )}
        <SimpleGrid cols={{ base: 1, sm: 2 }}>
          <TextInput
            label="Número"
            placeholder="012-2026"
            maxLength={150}
            {...formulario.getInputProps("numero_documento")}
          />
          <CampoFecha label="Fecha" {...formulario.getInputProps("fecha_documento")} />
        </SimpleGrid>
        <Group gap="xs" align="flex-start" wrap="nowrap">
          <TextInput
            label="Enlace al documento"
            placeholder="https://drive.google.com/…"
            inputMode="url"
            style={{ flex: 1, minWidth: 0 }}
            {...formulario.getInputProps("hipervinculo")}
          />
          <Button
            component="a"
            href={
              ENLACE_SEGURO.test(formulario.getValues().hipervinculo.trim())
                ? formulario.getValues().hipervinculo.trim()
                : undefined
            }
            target="_blank"
            rel="noopener noreferrer"
            variant="default"
            mt={25}
            leftSection={<IconExternalLink size={16} />}
            disabled={!ENLACE_SEGURO.test(formulario.getValues().hipervinculo.trim())}
            style={{ flexShrink: 0 }}
          >
            Probar enlace
          </Button>
        </Group>
        <Textarea
          label="Observación"
          autosize
          minRows={1}
          maxRows={4}
          {...formulario.getInputProps("observacion")}
        />
        {documento && (
          <Switch
            label="Documento vigente"
            {...formulario.getInputProps("activo", { type: "checkbox" })}
          />
        )}
        <PieDialogo>
          <Button variant="default" onClick={alCancelar}>
            Cancelar
          </Button>
          <Button type="submit" loading={guardar.isPending}>
            {documento ? "Guardar cambios" : "Adjuntar documento"}
          </Button>
        </PieDialogo>
      </Stack>
    </form>
  );
}
