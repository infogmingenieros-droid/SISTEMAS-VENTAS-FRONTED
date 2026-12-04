import {
  Alert,
  Anchor,
  Button,
  Card,
  Checkbox,
  Group,
  NumberInput,
  Select,
  SimpleGrid,
  Stack,
  Text,
  Textarea,
  TextInput,
} from "@mantine/core";
import { schemaResolver, useForm } from "@mantine/form";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { z } from "zod/v4";
import { api, resultado } from "@/api/cliente";
import { mensajeDeError } from "@/api/errores";
import type { ContratoSalida, ProyectoDetalle } from "@/api/esquema";
import { consultasReferencia } from "@/api/referencias";
import { CampoFecha, CampoMonto, MONEDAS } from "@/diseno/campos";
import { cambiosDe, erroresPorCampo, textoOpcional } from "@/diseno/formularios";
import { consultasProyectos, nombreContrato, TIPOS_CONTRATO } from "@/modulos/proyectos/consultas";
import { conIgv } from "@/utilidades/decimal";
import { formatearFecha, formatearMoneda, hoyEnLima } from "@/utilidades/formato";
import { montoParaApi, montoParaCampo, type ValorNumerico } from "@/utilidades/montos";

type TipoContrato = keyof typeof TIPOS_CONTRATO;

interface ValoresContrato {
  id_contratante: string | null;
  tipo_contrato: TipoContrato;
  numero_documento: string;
  objeto: string;
  fecha_suscripcion: string | null;
  fecha_inicio: string | null;
  fecha_fin: string | null;
  moneda: string;
  importe_total: ValorNumerico;
  variacion_importe: ValorNumerico;
  nombre_consorcio: string;
  porcentaje_participacion: ValorNumerico;
  observacion: string;
  activo: boolean;
}

const esquema = z
  .object({
    id_contratante: z.string({ error: "Seleccione el cliente." }).nullable(),
    tipo_contrato: z.enum(["PRINCIPAL", "ADENDA", "MODIFICATORIA"]),
    numero_documento: z.string().trim().max(150, { error: "Máximo 150 caracteres." }),
    objeto: z.string().max(2000, { error: "Máximo 2000 caracteres." }),
    fecha_suscripcion: z.string().nullable(),
    fecha_inicio: z.string().nullable(),
    fecha_fin: z.string().nullable(),
    moneda: z.string(),
    importe_total: z.union([z.number(), z.string()]),
    variacion_importe: z.union([z.number(), z.string()]),
    nombre_consorcio: z.string().max(150, { error: "Máximo 150 caracteres." }),
    porcentaje_participacion: z.union([z.number(), z.string()]),
    observacion: z.string().max(500, { error: "Máximo 500 caracteres." }),
    activo: z.boolean(),
  })
  .check((contexto) => {
    const v = contexto.value;
    const error = (path: string, message: string) =>
      contexto.issues.push({ code: "custom", message, input: v, path: [path] });
    if (v.id_contratante === null) {
      error("id_contratante", "Seleccione el cliente.");
    }
    if (v.fecha_inicio && v.fecha_fin && v.fecha_fin < v.fecha_inicio) {
      error("fecha_fin", "La fecha de fin no puede ser anterior a la de inicio.");
    }
    if (v.fecha_suscripcion && v.fecha_fin && v.fecha_suscripcion > v.fecha_fin) {
      error("fecha_suscripcion", "La suscripción no puede ser posterior a la fecha de fin.");
    }
    const conConsorcio = v.nombre_consorcio.trim() !== "";
    const conPorcentaje = v.porcentaje_participacion !== "";
    if (conConsorcio !== conPorcentaje) {
      error(
        conConsorcio ? "porcentaje_participacion" : "nombre_consorcio",
        "Indique el consorcio y el porcentaje de participación, o ninguno.",
      );
    }
    const porcentaje = Number(v.porcentaje_participacion);
    if (conPorcentaje && (porcentaje <= 0 || porcentaje > 100)) {
      error("porcentaje_participacion", "El porcentaje debe ser mayor que 0 y hasta 100.");
    }
  });

const CODIGOS_POR_CAMPO = {
  CONTRATO_DUPLICADO: "numero_documento",
  FECHAS_INVALIDAS: "fecha_fin",
  MONTO_VIGENTE_NEGATIVO: "variacion_importe",
  CONSORCIO_INCOMPLETO: "nombre_consorcio",
  MONEDA_DISTINTA: "moneda",
};

/**
 * Calcula el importe con IGV a partir del monto pactado «más IGV» (frecuente en los contratos
 * históricos), con la tasa vigente en la fecha del contrato y aritmética decimal exacta.
 */
function CalculadoraIgv({
  fecha,
  moneda,
  conSigno,
  alAplicar,
}: {
  fecha: string;
  moneda: string;
  conSigno: boolean;
  alAplicar: (importe: string) => void;
}) {
  const [abierta, setAbierta] = useState(false);
  const [base, setBase] = useState<ValorNumerico>("");
  const tasa = useQuery({ ...consultasReferencia.tasaIgv(fecha), enabled: abierta });
  if (!abierta) {
    return (
      <Anchor component="button" type="button" size="sm" onClick={() => setAbierta(true)}>
        ¿El contrato indica el monto «más IGV»? Calcular el importe con IGV
      </Anchor>
    );
  }
  const porcentaje = tasa.data?.porcentaje;
  const baseApi = montoParaApi(base);
  const total = porcentaje && baseApi ? conIgv(baseApi, porcentaje) : null;
  return (
    <Card withBorder padding="sm" bg="var(--mantine-color-default-hover)">
      <Group align="flex-end" gap="sm">
        <CampoMonto
          label="Monto sin IGV"
          moneda={moneda}
          allowNegative={conSigno}
          value={base}
          onChange={setBase}
          w={200}
          data-autofocus
        />
        <Stack gap={2} style={{ flex: 1, minWidth: 180 }}>
          <Text size="xs" c="dimmed">
            {tasa.isError
              ? "No se pudo obtener la tasa del IGV."
              : porcentaje
                ? `Con IGV (${Number(porcentaje)} % vigente al ${formatearFecha(fecha)})`
                : "Consultando la tasa del IGV…"}
          </Text>
          <Text fw={700} className="gm-numero">
            {total ? formatearMoneda(total, moneda) : "—"}
          </Text>
        </Stack>
        <Group gap="xs">
          <Button variant="default" size="xs" onClick={() => setAbierta(false)}>
            Cerrar
          </Button>
          <Button
            size="xs"
            disabled={total === null}
            onClick={() => {
              if (total) {
                alAplicar(total);
                setAbierta(false);
                setBase("");
              }
            }}
          >
            Usar este importe
          </Button>
        </Group>
      </Group>
    </Card>
  );
}

/**
 * Contrato principal, adenda o modificatoria de un proyecto. El principal registra el
 * importe total (y el consorcio, si lo hay); las adendas registran la variación del monto,
 * con signo, y heredan la moneda y el consorcio del principal.
 */
export function FormularioContrato({
  proyecto,
  contrato,
  principal,
  alGuardar,
  alCancelar,
}: {
  proyecto: ProyectoDetalle;
  /** Contrato a editar. */
  contrato?: ContratoSalida;
  /** Contrato principal al que se agrega una adenda o modificatoria. */
  principal?: ContratoSalida;
  alGuardar: () => void;
  alCancelar: () => void;
}) {
  const clienteConsultas = useQueryClient();
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const base = contrato ?? principal;
  const iniciales: ValoresContrato = {
    id_contratante: base ? String(base.id_contratante) : null,
    tipo_contrato: contrato?.tipo_contrato ?? (principal ? "ADENDA" : "PRINCIPAL"),
    numero_documento: contrato?.numero_documento ?? "",
    objeto: contrato?.objeto ?? "",
    fecha_suscripcion: contrato?.fecha_suscripcion ?? null,
    fecha_inicio: contrato?.fecha_inicio ?? null,
    fecha_fin: contrato?.fecha_fin ?? null,
    moneda: base?.moneda ?? "PEN",
    importe_total: montoParaCampo(contrato?.importe_total),
    variacion_importe: montoParaCampo(contrato?.variacion_importe),
    nombre_consorcio: contrato?.nombre_consorcio ?? "",
    porcentaje_participacion: montoParaCampo(contrato?.porcentaje_participacion),
    observacion: contrato?.observacion ?? "",
    activo: contrato?.activo ?? true,
  };
  const formulario = useForm<ValoresContrato>({
    mode: "controlled",
    initialValues: iniciales,
    validate: schemaResolver(esquema, { sync: true }),
  });
  const valores = formulario.getValues();
  const esPrincipal = valores.tipo_contrato === "PRINCIPAL";

  const guardar = useMutation({
    mutationFn: (v: ValoresContrato) => {
      const comunes = {
        numero_documento: textoOpcional(v.numero_documento),
        objeto: textoOpcional(v.objeto),
        fecha_suscripcion: v.fecha_suscripcion,
        fecha_inicio: v.fecha_inicio,
        fecha_fin: v.fecha_fin,
        observacion: textoOpcional(v.observacion),
        ...(esPrincipal
          ? {
              importe_total: montoParaApi(v.importe_total),
              nombre_consorcio: textoOpcional(v.nombre_consorcio),
              porcentaje_participacion: montoParaApi(v.porcentaje_participacion),
            }
          : { variacion_importe: montoParaApi(v.variacion_importe) }),
      };
      if (contrato === undefined) {
        return resultado(
          api.POST("/api/v1/proyectos/{id_proyecto}/contratos", {
            params: { path: { id_proyecto: proyecto.id_proyecto } },
            body: {
              ...comunes,
              id_contratante: Number(v.id_contratante),
              tipo_contrato: v.tipo_contrato,
              id_contrato_padre: principal?.id_contrato ?? null,
              moneda: v.moneda as "PEN" | "USD",
            },
          }),
        );
      }
      const antes = {
        numero_documento: contrato.numero_documento,
        objeto: contrato.objeto,
        fecha_suscripcion: contrato.fecha_suscripcion,
        fecha_inicio: contrato.fecha_inicio,
        fecha_fin: contrato.fecha_fin,
        observacion: contrato.observacion,
        ...(esPrincipal
          ? {
              importe_total: contrato.importe_total,
              nombre_consorcio: contrato.nombre_consorcio,
              porcentaje_participacion: contrato.porcentaje_participacion,
            }
          : { variacion_importe: contrato.variacion_importe }),
      };
      return resultado(
        api.PATCH("/api/v1/contratos/{id_contrato}", {
          params: { path: { id_contrato: contrato.id_contrato } },
          body: {
            ...cambiosDe(antes, comunes),
            ...(esPrincipal && v.moneda !== contrato.moneda
              ? { moneda: v.moneda as "PEN" | "USD" }
              : {}),
            ...(v.activo !== contrato.activo ? { activo: v.activo } : {}),
          },
        }),
      );
    },
    onSuccess: async () => {
      await clienteConsultas.invalidateQueries({ queryKey: consultasProyectos.todas });
      alGuardar();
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

  const clientes = proyecto.clientes.map((c) => ({
    value: String(c.id_contratante),
    label: `${c.nro_documento} · ${c.nombre_empresa}`,
  }));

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
        {principal && (
          <Alert color="blue" variant="light">
            {TIPOS_CONTRATO[valores.tipo_contrato]} de {nombreContrato(principal)}.
            {principal.importe_vigente &&
              ` Monto vigente: ${formatearMoneda(principal.importe_vigente, principal.moneda)}.`}{" "}
            La moneda y el consorcio se heredan del principal.
          </Alert>
        )}
        <SimpleGrid cols={{ base: 1, sm: 2 }}>
          <Select
            label="Cliente"
            withAsterisk
            data={clientes}
            disabled={base !== undefined}
            key={formulario.key("id_contratante")}
            {...formulario.getInputProps("id_contratante")}
          />
          {!esPrincipal ? (
            <Select
              label="Tipo"
              data={[
                { value: "ADENDA", label: TIPOS_CONTRATO.ADENDA },
                { value: "MODIFICATORIA", label: TIPOS_CONTRATO.MODIFICATORIA },
              ]}
              allowDeselect={false}
              disabled={contrato !== undefined}
              key={formulario.key("tipo_contrato")}
              {...formulario.getInputProps("tipo_contrato")}
            />
          ) : (
            <TextInput label="Tipo" value={TIPOS_CONTRATO.PRINCIPAL} disabled readOnly />
          )}
        </SimpleGrid>
        <TextInput
          label="Número del contrato u orden de servicio"
          description="Déjelo vacío si el contrato (por ejemplo, uno histórico) no tiene número."
          key={formulario.key("numero_documento")}
          {...formulario.getInputProps("numero_documento")}
        />
        <Textarea
          label="Objeto"
          autosize
          minRows={2}
          key={formulario.key("objeto")}
          {...formulario.getInputProps("objeto")}
        />
        <SimpleGrid cols={{ base: 1, sm: 3 }}>
          <CampoFecha
            label="Suscripción"
            key={formulario.key("fecha_suscripcion")}
            {...formulario.getInputProps("fecha_suscripcion")}
          />
          <CampoFecha
            label="Inicio"
            key={formulario.key("fecha_inicio")}
            {...formulario.getInputProps("fecha_inicio")}
          />
          <CampoFecha
            label="Fin"
            key={formulario.key("fecha_fin")}
            {...formulario.getInputProps("fecha_fin")}
          />
        </SimpleGrid>
        <SimpleGrid cols={{ base: 1, sm: 2 }}>
          <Select
            label="Moneda"
            data={MONEDAS}
            allowDeselect={false}
            disabled={!esPrincipal}
            key={formulario.key("moneda")}
            {...formulario.getInputProps("moneda")}
          />
          {esPrincipal ? (
            <CampoMonto
              label="Importe total (incluye IGV)"
              moneda={valores.moneda}
              allowNegative={false}
              key={formulario.key("importe_total")}
              {...formulario.getInputProps("importe_total")}
            />
          ) : (
            <CampoMonto
              label="Variación del monto (incluye IGV)"
              description="Positiva si es un adicional, negativa si es una reducción; vacía si no cambia el monto."
              moneda={valores.moneda}
              key={formulario.key("variacion_importe")}
              {...formulario.getInputProps("variacion_importe")}
            />
          )}
        </SimpleGrid>
        <CalculadoraIgv
          fecha={valores.fecha_suscripcion || valores.fecha_inicio || hoyEnLima()}
          moneda={valores.moneda}
          conSigno={!esPrincipal}
          alAplicar={(importe) =>
            formulario.setFieldValue(
              esPrincipal ? "importe_total" : "variacion_importe",
              montoParaCampo(importe),
            )
          }
        />
        {esPrincipal && (
          <SimpleGrid cols={{ base: 1, sm: 2 }}>
            <TextInput
              label="Consorcio"
              description="Solo si GM participa en consorcio."
              key={formulario.key("nombre_consorcio")}
              {...formulario.getInputProps("nombre_consorcio")}
            />
            <NumberInput
              label="Participación de GM (%)"
              decimalScale={2}
              min={0}
              max={100}
              hideControls
              key={formulario.key("porcentaje_participacion")}
              {...formulario.getInputProps("porcentaje_participacion")}
            />
          </SimpleGrid>
        )}
        <Textarea
          label="Observación"
          autosize
          minRows={1}
          key={formulario.key("observacion")}
          {...formulario.getInputProps("observacion")}
        />
        {contrato && (
          <Checkbox
            label="Contrato vigente (desmárquelo para darlo de baja sin borrarlo)"
            key={formulario.key("activo")}
            {...formulario.getInputProps("activo", { type: "checkbox" })}
          />
        )}
        <Group justify="flex-end" mt="sm">
          <Button variant="default" onClick={alCancelar}>
            Cancelar
          </Button>
          <Button type="submit" loading={guardar.isPending}>
            {contrato ? "Guardar cambios" : "Registrar"}
          </Button>
        </Group>
      </Stack>
    </form>
  );
}
