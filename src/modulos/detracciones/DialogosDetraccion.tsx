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
import type { DetraccionSalida } from "@/api/esquema";
import { CampoFecha, CampoMonto } from "@/diseno/campos";
import { DatosDetalle } from "@/diseno/DatosDetalle";
import { erroresPorCampo, textoOpcional } from "@/diseno/formularios";
import { notificarExito } from "@/diseno/notificaciones";
import { formatearFecha, formatearMoneda, hoyEnLima } from "@/utilidades/formato";
import { montoParaApi } from "@/utilidades/montos";

export const DEPOSITANTES = [
  { value: "CLIENTE", label: "El cliente (detracción a su cargo)" },
  { value: "PROVEEDOR", label: "GM (autodetracción)" },
];

/** Datos de la detracción con su plazo legal calculado por el backend. */
export function FichaDetraccion({ detraccion: d }: { detraccion: DetraccionSalida }) {
  return (
    <DatosDetalle
      columnas={2}
      datos={[
        {
          etiqueta: "Factura",
          valor: `${d.numero_comprobante} · ${formatearFecha(d.fecha_emision)}`,
        },
        { etiqueta: "Cliente", valor: `${d.cliente_numero_documento} · ${d.cliente_razon_social}` },
        { etiqueta: "Total de la factura", valor: formatearMoneda(d.total_factura, d.moneda) },
        { etiqueta: "Pagado por el cliente", valor: formatearMoneda(d.pagado, d.moneda) },
        {
          etiqueta: "Detracción",
          valor: d.monto_detraccion
            ? `${formatearMoneda(d.monto_detraccion, "PEN")} (${Number(d.porcentaje)} %, código ${d.codigo_bien_servicio ?? "—"})`
            : null,
        },
        {
          etiqueta: "Plazo",
          valor: d.plazo
            ? `${d.plazo.obligado === "CLIENTE" ? "Cliente" : "GM"} hasta el ${formatearFecha(d.plazo.vencimiento)}${d.plazo.vencida ? ` · vencida hace ${d.plazo.dias_atraso} días` : ""}`
            : null,
        },
        ...(d.plazo ? [{ etiqueta: "Fundamento", valor: d.plazo.fundamento }] : []),
        ...(d.numero_constancia
          ? [
              {
                etiqueta: "Constancia",
                valor: `${d.numero_constancia} · ${formatearFecha(d.fecha_deposito)}`,
              },
              {
                etiqueta: "Depositado",
                valor: `${formatearMoneda(d.monto_depositado, "PEN")} por ${d.depositado_por === "PROVEEDOR" ? "GM" : "el cliente"}`,
              },
            ]
          : []),
        ...(d.observacion ? [{ etiqueta: "Observación", valor: d.observacion }] : []),
      ]}
    />
  );
}

/** Registro manual de la constancia de depósito (cuando no llega por el extracto del BN). */
export function FormularioConstancia({
  detraccion,
  alTerminar,
}: {
  detraccion: DetraccionSalida;
  alTerminar: () => void;
}) {
  const clienteConsultas = useQueryClient();
  // Al editar una constancia ya registrada, el formulario parte de lo registrado.
  const monto = detraccion.monto_depositado ?? detraccion.monto_detraccion;
  const iniciales = {
    numero_constancia: detraccion.numero_constancia ?? "",
    fecha_deposito: detraccion.fecha_deposito as string | null,
    monto_depositado: monto ? Number(monto) : ("" as number | string),
    depositado_por: detraccion.depositado_por ?? detraccion.plazo?.obligado ?? "CLIENTE",
    hipervinculo: detraccion.hipervinculo ?? "",
    observacion: detraccion.observacion ?? "",
  };
  const formulario = useForm({
    mode: "uncontrolled",
    initialValues: iniciales,
    validate: schemaResolver(
      z.object({
        numero_constancia: z.string().trim().min(4, { error: "Mínimo 4 caracteres." }).max(100),
        fecha_deposito: z.string({ error: "Indique la fecha del depósito." }),
        monto_depositado: z
          .union([z.number(), z.string()])
          .refine((v) => Number(v) > 0, { error: "Mayor que 0." }),
        depositado_por: z.string(),
        hipervinculo: z
          .string()
          .trim()
          .refine((e) => e === "" || /^https:\/\/\S+$/.test(e), {
            error: "Debe empezar con https://",
          }),
        observacion: z.string().max(500),
      }),
      { sync: true },
    ),
  });
  const guardar = useMutation({
    mutationFn: (v: typeof iniciales) =>
      resultado(
        api.POST("/api/v1/detracciones/{id_comprobante}/constancia", {
          params: { path: { id_comprobante: detraccion.id_comprobante } },
          body: {
            numero_constancia: v.numero_constancia.trim(),
            fecha_deposito: v.fecha_deposito ?? "",
            monto_depositado: montoParaApi(v.monto_depositado) ?? "0",
            depositado_por: v.depositado_por as "CLIENTE" | "PROVEEDOR",
            hipervinculo: textoOpcional(v.hipervinculo),
            observacion: textoOpcional(v.observacion),
          },
        }),
      ),
    onSuccess: async () => {
      await clienteConsultas.invalidateQueries({ queryKey: ["detracciones"] });
      notificarExito(`La constancia de ${detraccion.numero_comprobante} quedó registrada.`);
      alTerminar();
    },
    onError: (error) => {
      const porCampo = erroresPorCampo(error, Object.keys(iniciales));
      if (porCampo) {
        formulario.setErrors(porCampo);
      }
    },
  });
  return (
    <form onSubmit={formulario.onSubmit((v) => guardar.mutate(v))} noValidate>
      <Stack>
        {guardar.isError && <Alert color="red">{mensajeDeError(guardar.error)}</Alert>}
        <Text size="sm" c="dimmed">
          {detraccion.numero_comprobante} · detracción{" "}
          {formatearMoneda(detraccion.monto_detraccion, "PEN")}
        </Text>
        <SimpleGrid cols={2}>
          <TextInput
            label="N.° de constancia"
            withAsterisk
            key={formulario.key("numero_constancia")}
            {...formulario.getInputProps("numero_constancia")}
          />
          <CampoFecha
            label="Fecha del depósito"
            withAsterisk
            maxDate={hoyEnLima()}
            key={formulario.key("fecha_deposito")}
            {...formulario.getInputProps("fecha_deposito")}
          />
          <CampoMonto
            label="Monto depositado"
            moneda="PEN"
            withAsterisk
            allowNegative={false}
            decimalScale={2}
            key={formulario.key("monto_depositado")}
            {...formulario.getInputProps("monto_depositado")}
          />
          <Select
            label="Depositó"
            data={DEPOSITANTES}
            allowDeselect={false}
            key={formulario.key("depositado_por")}
            {...formulario.getInputProps("depositado_por")}
          />
        </SimpleGrid>
        <TextInput
          label="Enlace a la constancia"
          placeholder="https://…"
          key={formulario.key("hipervinculo")}
          {...formulario.getInputProps("hipervinculo")}
        />
        <Textarea
          label="Observación"
          autosize
          key={formulario.key("observacion")}
          {...formulario.getInputProps("observacion")}
        />
        <Group justify="flex-end">
          <Button variant="default" onClick={alTerminar}>
            Cancelar
          </Button>
          <Button type="submit" loading={guardar.isPending}>
            Registrar constancia
          </Button>
        </Group>
      </Stack>
    </form>
  );
}

/** Marca la detracción como no ubicada (se buscó y no aparece el depósito). */
export function FormularioNoUbicada({
  detraccion,
  alTerminar,
}: {
  detraccion: DetraccionSalida;
  alTerminar: () => void;
}) {
  const clienteConsultas = useQueryClient();
  const formulario = useForm({
    mode: "uncontrolled",
    initialValues: { observacion: "" },
    validate: schemaResolver(
      z.object({
        observacion: z.string().trim().min(1, { error: "Explique qué se revisó." }).max(500),
      }),
      { sync: true },
    ),
  });
  const guardar = useMutation({
    mutationFn: (v: { observacion: string }) =>
      resultado(
        api.POST("/api/v1/detracciones/{id_comprobante}/no-ubicada", {
          params: { path: { id_comprobante: detraccion.id_comprobante } },
          body: { observacion: v.observacion.trim() },
        }),
      ),
    onSuccess: async () => {
      await clienteConsultas.invalidateQueries({ queryKey: ["detracciones"] });
      notificarExito(`${detraccion.numero_comprobante} quedó como detracción no ubicada.`);
      alTerminar();
    },
  });
  return (
    <form onSubmit={formulario.onSubmit((v) => guardar.mutate(v))} noValidate>
      <Stack>
        {guardar.isError && <Alert color="red">{mensajeDeError(guardar.error)}</Alert>}
        <Textarea
          label="Observación"
          description="Qué se revisó (extracto, consulta en SUNAT, contacto con el cliente…)."
          withAsterisk
          autosize
          minRows={2}
          key={formulario.key("observacion")}
          {...formulario.getInputProps("observacion")}
        />
        <Group justify="flex-end">
          <Button variant="default" onClick={alTerminar}>
            Cancelar
          </Button>
          <Button type="submit" color="red" loading={guardar.isPending}>
            Marcar no ubicada
          </Button>
        </Group>
      </Stack>
    </form>
  );
}
