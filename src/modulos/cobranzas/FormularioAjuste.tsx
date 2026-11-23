import {
  Alert,
  Button,
  Group,
  Select,
  SimpleGrid,
  Stack,
  Text,
  Textarea,
  TextInput,
} from "@mantine/core";
import { schemaResolver, useForm } from "@mantine/form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { z } from "zod/v4";
import { api, resultado } from "@/api/cliente";
import { mensajeDeError } from "@/api/errores";
import type { CobranzaDetalle } from "@/api/esquema";
import { CampoFecha, CampoMonto } from "@/diseno/campos";
import { textoOpcional } from "@/diseno/formularios";
import { notificarExito } from "@/diseno/notificaciones";
import { TIPOS_AJUSTE } from "@/modulos/cobranzas/consultas";
import { formatearMoneda, hoyEnLima } from "@/utilidades/formato";
import { montoParaApi } from "@/utilidades/montos";

/**
 * Solicitud de ajuste del saldo de una factura (redondeo, comisión bancaria…). El backend
 * decide si lo aprueba Contabilidad (hasta S/ 5.00 o US$ 2.00 acumulados) o Gerencia.
 */
export function FormularioAjuste({
  cobranza,
  alTerminar,
}: {
  cobranza: CobranzaDetalle;
  alTerminar: () => void;
}) {
  const clienteConsultas = useQueryClient();
  const iniciales = {
    tipo: "REDONDEO",
    monto: "" as number | string,
    fecha: hoyEnLima() as string | null,
    observacion: "",
    hipervinculo_documento: "",
  };
  const formulario = useForm({
    mode: "uncontrolled",
    initialValues: iniciales,
    validate: schemaResolver(
      z.object({
        tipo: z.string(),
        monto: z.union([z.number(), z.string()]),
        fecha: z.string().nullable(),
        observacion: z
          .string()
          .trim()
          .min(1, { error: "Explique el ajuste (queda en la auditoría)." })
          .max(1000),
        hipervinculo_documento: z
          .string()
          .trim()
          .refine((e) => e === "" || /^https:\/\/\S+$/.test(e), {
            error: "Debe empezar con https://",
          }),
      }),
      { sync: true },
    ),
  });
  const solicitar = useMutation({
    mutationFn: (v: typeof iniciales) =>
      resultado(
        api.POST("/api/v1/cobranzas/ajustes", {
          body: {
            id_comprobante: cobranza.id_comprobante,
            tipo: v.tipo as "REDONDEO",
            monto: montoParaApi(v.monto),
            fecha: v.fecha,
            observacion: v.observacion.trim(),
            hipervinculo_documento: textoOpcional(v.hipervinculo_documento),
          },
        }),
      ),
    onSuccess: async (ajuste) => {
      await clienteConsultas.invalidateQueries({ queryKey: ["cobranzas"] });
      notificarExito(
        `Ajuste de ${formatearMoneda(ajuste.monto, ajuste.moneda)} solicitado; lo aprueba ${ajuste.nivel_aprobacion === "GERENCIA" ? "Gerencia" : "Contabilidad"}.`,
        "Ajuste solicitado",
      );
      alTerminar();
    },
  });
  return (
    <form onSubmit={formulario.onSubmit((v) => solicitar.mutate(v))} noValidate>
      <Stack>
        {solicitar.isError && <Alert color="red">{mensajeDeError(solicitar.error)}</Alert>}
        <Text size="sm">
          Saldo de {cobranza.numero_comprobante}:{" "}
          <b>{formatearMoneda(cobranza.saldo, cobranza.moneda)}</b> (tolerancia{" "}
          {formatearMoneda(cobranza.tolerancia, cobranza.moneda)})
        </Text>
        <SimpleGrid cols={{ base: 1, sm: 3 }}>
          <Select
            label="Tipo"
            data={TIPOS_AJUSTE}
            allowDeselect={false}
            key={formulario.key("tipo")}
            {...formulario.getInputProps("tipo")}
          />
          <CampoMonto
            label="Monto"
            description="Vacío: la diferencia pendiente."
            moneda={cobranza.moneda}
            allowNegative={false}
            key={formulario.key("monto")}
            {...formulario.getInputProps("monto")}
          />
          <CampoFecha
            label="Fecha"
            key={formulario.key("fecha")}
            {...formulario.getInputProps("fecha")}
          />
        </SimpleGrid>
        <Textarea
          label="Observación"
          withAsterisk
          autosize
          minRows={2}
          key={formulario.key("observacion")}
          {...formulario.getInputProps("observacion")}
        />
        <TextInput
          label="Documento de respaldo"
          placeholder="https://…"
          key={formulario.key("hipervinculo_documento")}
          {...formulario.getInputProps("hipervinculo_documento")}
        />
        <Group justify="flex-end">
          <Button variant="default" onClick={alTerminar}>
            Cancelar
          </Button>
          <Button type="submit" loading={solicitar.isPending}>
            Solicitar ajuste
          </Button>
        </Group>
      </Stack>
    </form>
  );
}
