import {
  Alert,
  Button,
  Card,
  Group,
  Select,
  SimpleGrid,
  Stack,
  Text,
  Textarea,
  TextInput,
  Title,
} from "@mantine/core";
import { schemaResolver, type UseFormReturnType, useForm } from "@mantine/form";
import { IconAlertTriangle } from "@tabler/icons-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { type ReactNode, useState } from "react";
import { z } from "zod/v4";
import { api, resultado } from "@/api/cliente";
import { mensajeDeError } from "@/api/errores";
import type { BorradorSalida, ContratoSalida } from "@/api/esquema";
import { consultasReferencia } from "@/api/referencias";
import { CampoMonto, MONEDAS, SelectorCliente } from "@/diseno/campos";
import { erroresPorCampo, textoOpcional } from "@/diseno/formularios";
import { consultasClientes } from "@/modulos/clientes/consultas";
import { nuevaClave } from "@/modulos/facturacion/consultas";
import {
  type CuotaEditable,
  EditorCuotas,
  EditorLineas,
  type LineaEditable,
  lineaVacia,
  valorVentaEstimado,
} from "@/modulos/facturacion/EditorLineas";
import { consultasProyectos, nombreContrato } from "@/modulos/proyectos/consultas";
import { comparar, conIgv, decimalParaApi, restar } from "@/utilidades/decimal";
import { formatearMoneda, hoyEnLima } from "@/utilidades/formato";
import { montoParaApi } from "@/utilidades/montos";

export interface ValoresFactura {
  id_contratante: string | null;
  id_direccion: string | null;
  id_proyecto: string | null;
  id_contrato: string | null;
  moneda: string;
  tipo_cambio: number | string;
  condicion_pago: string;
  codigo_detraccion: string;
  observacion: string;
  conceptos: LineaEditable[];
  cuotas: CuotaEditable[];
}

const linea = z.object({
  clave: z.string(),
  id_tipo_entregable: z.string({ error: "Elija el servicio del catálogo." }).nullable(),
  descripcion: z.string().trim().min(1, { error: "Describa el servicio." }).max(2000),
  cantidad: z
    .union([z.number(), z.string()])
    .refine((v) => Number(v) > 0, { error: "Mayor que 0." }),
  unidad_medida: z.string(),
  valor_unitario: z
    .union([z.number(), z.string()])
    .refine((v) => v !== "" && Number(v) >= 0, { error: "Indique el valor." }),
});

const esquema = z
  .object({
    id_contratante: z.string().nullable(),
    id_direccion: z.string().nullable(),
    id_proyecto: z.string().nullable(),
    id_contrato: z.string().nullable(),
    moneda: z.string(),
    tipo_cambio: z.union([z.number(), z.string()]),
    condicion_pago: z.string(),
    codigo_detraccion: z
      .string()
      .trim()
      .refine((c) => c === "" || /^\d{3}$/.test(c), { error: "Código de 3 dígitos (p. ej. 022)." }),
    observacion: z.string().max(1000),
    conceptos: z.array(linea).min(1),
    cuotas: z.array(
      z.object({
        clave: z.string(),
        vencimiento: z.string().nullable(),
        monto: z.union([z.number(), z.string()]),
      }),
    ),
  })
  .check((contexto) => {
    const v = contexto.value;
    const error = (path: (string | number)[], message: string) =>
      contexto.issues.push({ code: "custom", message, input: v, path });
    if (v.id_contratante === null) error(["id_contratante"], "Seleccione el cliente.");
    if (v.id_proyecto === null) error(["id_proyecto"], "Seleccione el proyecto.");
    if (v.moneda === "USD" && !(Number(v.tipo_cambio) > 0))
      error(["tipo_cambio"], "Indique el tipo de cambio.");
    v.conceptos.forEach((c, i) => {
      if (c.id_tipo_entregable === null)
        error(["conceptos", i, "id_tipo_entregable"], "Elija el servicio del catálogo.");
    });
    v.cuotas.forEach((c, i) => {
      if (!c.vencimiento) error(["cuotas", i, "vencimiento"], "Indique el vencimiento.");
      if (!(Number(c.monto) > 0)) error(["cuotas", i, "monto"], "Mayor que 0.");
    });
  });

export function valoresDeBorrador(b?: BorradorSalida): ValoresFactura {
  return {
    id_contratante: b ? String(b.cliente.id_contratante) : null,
    id_direccion: b?.id_direccion ? String(b.id_direccion) : null,
    id_proyecto: b?.id_proyecto ? String(b.id_proyecto) : null,
    id_contrato: b?.id_contrato ? String(b.id_contrato) : null,
    moneda: b?.moneda ?? "PEN",
    tipo_cambio: b?.tipo_cambio ? Number(b.tipo_cambio) : "",
    condicion_pago: b?.condicion_pago ?? "CREDITO",
    codigo_detraccion: b?.codigo_detraccion ?? "022",
    observacion: b?.observacion ?? "",
    conceptos: b?.conceptos.length
      ? b.conceptos.map((c) => ({
          clave: nuevaClave(),
          id_tipo_entregable: c.id_tipo_entregable ? String(c.id_tipo_entregable) : null,
          descripcion: c.descripcion,
          cantidad: Number(c.cantidad),
          unidad_medida: c.unidad_medida,
          valor_unitario: Number(c.valor_unitario),
        }))
      : [lineaVacia()],
    cuotas:
      b?.cuotas.map((c) => ({
        clave: nuevaClave(),
        vencimiento: c.vencimiento,
        monto: Number(c.monto),
      })) ?? [],
  };
}

/** Cuerpo del borrador de factura para la API (decimales con la precisión del backend). */
export function cuerpoFactura(v: ValoresFactura) {
  return {
    tipo: "FACTURA" as const,
    id_contratante: Number(v.id_contratante),
    id_direccion: v.id_direccion ? Number(v.id_direccion) : null,
    id_proyecto: Number(v.id_proyecto),
    id_contrato: v.id_contrato ? Number(v.id_contrato) : null,
    moneda: v.moneda as "PEN" | "USD",
    tipo_cambio: v.moneda === "USD" ? decimalParaApi(v.tipo_cambio, 4) : null,
    condicion_pago: v.condicion_pago as "CONTADO" | "CREDITO",
    codigo_detraccion: textoOpcional(v.codigo_detraccion),
    observacion: textoOpcional(v.observacion),
    conceptos: v.conceptos.map((c) => ({
      id_tipo_entregable: c.id_tipo_entregable ? Number(c.id_tipo_entregable) : null,
      descripcion: c.descripcion.trim(),
      cantidad: decimalParaApi(c.cantidad, 6) ?? "1",
      unidad_medida: c.unidad_medida as "ZZ" | "NIU",
      valor_unitario: decimalParaApi(c.valor_unitario, 6) ?? "0",
    })),
    cuotas:
      v.condicion_pago === "CREDITO"
        ? v.cuotas.map((c, i) => ({
            numero: i + 1,
            vencimiento: c.vencimiento ?? "",
            monto: montoParaApi(c.monto) ?? "0",
          }))
        : [],
  };
}

function Seccion({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <Card>
      <Title order={4} fz="md" mb="md">
        {titulo}
      </Title>
      {children}
    </Card>
  );
}

/** Contratos principales seguidos de sus adendas y modificatorias. */
export function aplanarContratos(contratos: readonly ContratoSalida[]): ContratoSalida[] {
  return contratos.flatMap((c) => [c, ...(c.modificaciones ?? [])]);
}

/**
 * Saldo por facturar del contrato elegido (el del principal, que suma sus adendas) y aviso si
 * el total estimado de la factura lo supera. No bloquea: puede faltar registrar una adenda.
 */
function SaldoDelContrato({
  contrato,
  contratos,
  moneda,
  conceptos,
  tasaIgv,
  esCorreccion,
}: {
  contrato: ContratoSalida;
  /** Contratos principales del proyecto (con sus adendas). */
  contratos: readonly ContratoSalida[];
  moneda: string;
  conceptos: readonly LineaEditable[];
  /** Tasa del cálculo ya guardado del borrador; si no hay, la vigente hoy. */
  tasaIgv: string | undefined;
  esCorreccion: boolean;
}) {
  const principal =
    contrato.tipo_contrato === "PRINCIPAL"
      ? contrato
      : contratos.find((c) => c.id_contrato === contrato.id_contrato_padre);
  const saldo = principal?.saldo_por_facturar ?? null;
  const comparable = principal !== undefined && saldo !== null && !esCorreccion;
  const tasa = useQuery({
    ...consultasReferencia.tasaIgv(hoyEnLima()),
    enabled: comparable && tasaIgv === undefined && moneda === principal?.moneda,
  });
  if (principal === undefined || saldo === null || principal.importe_vigente === null) {
    return (
      <Text size="xs" c="dimmed">
        El contrato no tiene importe registrado: no se controla el saldo por facturar.
      </Text>
    );
  }
  const resumen = (
    <Text size="xs" c="dimmed">
      Saldo por facturar del contrato:{" "}
      <Text span fw={600} c="var(--mantine-color-text)" className="gm-numero">
        {formatearMoneda(saldo, principal.moneda)}
      </Text>{" "}
      de {formatearMoneda(principal.importe_vigente, principal.moneda)} vigente (incluye IGV y
      adendas).
      {esCorreccion &&
        " Esta corrección reemplaza a una factura que ya está contada en lo facturado."}
    </Text>
  );
  if (!comparable) {
    return resumen;
  }
  if (moneda !== principal.moneda) {
    return (
      <>
        {resumen}
        <Text size="xs" c="dimmed">
          La factura está en otra moneda que el contrato: no se compara con el saldo.
        </Text>
      </>
    );
  }
  const porcentaje = tasaIgv ?? tasa.data?.porcentaje;
  const total = porcentaje ? conIgv(valorVentaEstimado(conceptos), porcentaje) : null;
  const excede = total !== null && comparar(total, saldo) === 1;
  return (
    <>
      {resumen}
      {excede && (
        <Alert color="orange" variant="light" icon={<IconAlertTriangle size={18} />} role="status">
          El total estimado de esta factura ({formatearMoneda(total, moneda)} con IGV) supera el
          saldo por facturar del contrato en {formatearMoneda(restar(total, saldo), moneda)}. Revise
          el importe o registre antes la adenda que lo respalde; puede guardar el borrador de todos
          modos.
        </Alert>
      )}
    </>
  );
}

/** Datos del cliente, proyecto y contrato: cada selección acota la siguiente. */
function DatosComerciales({
  formulario,
  tasaIgv,
  esCorreccion,
}: {
  formulario: UseFormReturnType<ValoresFactura>;
  tasaIgv: string | undefined;
  esCorreccion: boolean;
}) {
  const v = formulario.getValues();
  const idCliente = v.id_contratante ? Number(v.id_contratante) : null;
  const idProyecto = v.id_proyecto ? Number(v.id_proyecto) : null;
  const cliente = useQuery({
    ...consultasClientes.detalle(idCliente ?? 0),
    enabled: idCliente !== null,
  });
  const proyectos = useQuery({
    queryKey: ["proyectos", "de-cliente", idCliente],
    queryFn: ({ signal }) =>
      resultado(
        api.GET("/api/v1/proyectos", {
          params: { query: { id_contratante: idCliente ?? undefined, limite: 100 } },
          signal,
        }),
      ),
    enabled: idCliente !== null,
  });
  const proyecto = useQuery({
    ...consultasProyectos.detalle(idProyecto ?? 0),
    enabled: idProyecto !== null,
  });
  const contratos = aplanarContratos(proyecto.data?.contratos ?? []).filter(
    (c) => c.activo && c.id_contratante === idCliente,
  );
  const elegido = contratos.find((c) => String(c.id_contrato) === v.id_contrato);

  return (
    <Stack gap="sm">
      <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
        <SelectorCliente
          label="Cliente"
          withAsterisk
          key={formulario.key("id_contratante")}
          {...formulario.getInputProps("id_contratante")}
          onChange={(valor) => {
            formulario.setFieldValue("id_contratante", valor);
            formulario.setFieldValue("id_direccion", null);
            formulario.setFieldValue("id_proyecto", null);
            formulario.setFieldValue("id_contrato", null);
          }}
        />
        <Select
          label="Dirección fiscal"
          description="Vacía: se usa la principal del cliente."
          clearable
          disabled={idCliente === null}
          data={(cliente.data?.direcciones ?? [])
            .filter((d) => d.activa)
            .map((d) => ({
              value: String(d.id_direccion),
              label: `${d.direccion}${d.es_principal ? " (principal)" : ""}`,
            }))}
          key={formulario.key("id_direccion")}
          {...formulario.getInputProps("id_direccion")}
        />
        <Select
          label="Proyecto"
          withAsterisk
          searchable
          disabled={idCliente === null}
          nothingFoundMessage="El cliente no tiene proyectos"
          data={(proyectos.data?.items ?? []).map((p) => ({
            value: String(p.id_proyecto),
            label: p.nombre,
          }))}
          key={formulario.key("id_proyecto")}
          {...formulario.getInputProps("id_proyecto")}
          onChange={(valor) => {
            formulario.setFieldValue("id_proyecto", valor);
            formulario.setFieldValue("id_contrato", null);
          }}
        />
        <Select
          label="Contrato u orden de servicio"
          description="Opcional; respalda la experiencia acreditada."
          clearable
          disabled={idProyecto === null}
          nothingFoundMessage="Sin contratos vigentes del cliente en el proyecto"
          data={contratos.map((c) => ({
            value: String(c.id_contrato),
            label: nombreContrato(c),
          }))}
          key={formulario.key("id_contrato")}
          {...formulario.getInputProps("id_contrato")}
        />
      </SimpleGrid>
      {elegido && (
        <SaldoDelContrato
          contrato={elegido}
          contratos={proyecto.data?.contratos ?? []}
          moneda={v.moneda}
          conceptos={v.conceptos}
          tasaIgv={tasaIgv}
          esCorreccion={esCorreccion}
        />
      )}
    </Stack>
  );
}

const CODIGOS_POR_CAMPO: Record<string, string> = {
  CLIENTE_INACTIVO: "id_contratante",
  CLIENTE_INEXISTENTE: "id_contratante",
  DIRECCION_AJENA: "id_direccion",
  DIRECCION_INACTIVA: "id_direccion",
  PROYECTO_NO_ASOCIADO: "id_proyecto",
  CONTRATO_INACTIVO: "id_contrato",
  TIPO_CAMBIO_REQUERIDO: "tipo_cambio",
};

/** Editor del borrador de una factura. Guardar devuelve el cálculo del backend (IGV, detracción, neto). */
export function FormularioFactura({
  borrador,
  soloLectura,
  alGuardar,
}: {
  borrador?: BorradorSalida;
  soloLectura: boolean;
  alGuardar: (borrador: BorradorSalida) => void;
}) {
  const clienteConsultas = useQueryClient();
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const formulario = useForm<ValoresFactura>({
    mode: "controlled",
    initialValues: valoresDeBorrador(borrador),
    validate: schemaResolver(esquema, { sync: true }),
  });
  const v = formulario.getValues();

  const guardar = useMutation({
    mutationFn: (valores: ValoresFactura) =>
      borrador
        ? resultado(
            api.PUT("/api/v1/borradores/{id_borrador}", {
              params: { path: { id_borrador: borrador.id_borrador } },
              body: cuerpoFactura(valores),
            }),
          )
        : resultado(api.POST("/api/v1/borradores", { body: cuerpoFactura(valores) })),
    onSuccess: async (guardado) => {
      await clienteConsultas.invalidateQueries({ queryKey: ["borradores"] });
      alGuardar(guardado);
    },
    onError: (error) => {
      const porCampo = erroresPorCampo(error, Object.keys(v), CODIGOS_POR_CAMPO);
      if (porCampo) {
        formulario.setErrors(porCampo);
      }
      setErrorGeneral(mensajeDeError(error));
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
        <Seccion titulo="Cliente y proyecto">
          <fieldset disabled={soloLectura} style={{ border: 0, padding: 0, margin: 0 }}>
            <DatosComerciales
              formulario={formulario}
              tasaIgv={borrador?.calculo?.tasa_igv}
              esCorreccion={Boolean(borrador?.correccion)}
            />
          </fieldset>
        </Seccion>
        <Seccion titulo="Condiciones">
          <SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }} spacing="md">
            <Select
              label="Moneda"
              data={MONEDAS}
              allowDeselect={false}
              disabled={soloLectura}
              key={formulario.key("moneda")}
              {...formulario.getInputProps("moneda")}
            />
            <CampoMonto
              label="Tipo de cambio"
              description="Solo en dólares (SBS del día)."
              decimalScale={4}
              fixedDecimalScale={false}
              allowNegative={false}
              disabled={soloLectura || v.moneda !== "USD"}
              key={formulario.key("tipo_cambio")}
              {...formulario.getInputProps("tipo_cambio")}
            />
            <Select
              label="Condición de pago"
              data={[
                { value: "CREDITO", label: "Al crédito (con cuotas)" },
                { value: "CONTADO", label: "Al contado" },
              ]}
              allowDeselect={false}
              disabled={soloLectura}
              key={formulario.key("condicion_pago")}
              {...formulario.getInputProps("condicion_pago")}
            />
            <TextInput
              label="Código de detracción"
              description="022: otros servicios empresariales."
              disabled={soloLectura}
              key={formulario.key("codigo_detraccion")}
              {...formulario.getInputProps("codigo_detraccion")}
            />
          </SimpleGrid>
        </Seccion>
        <Seccion titulo="Líneas">
          <EditorLineas
            formulario={formulario}
            moneda={v.moneda}
            entregableObligatorio
            soloLectura={soloLectura}
          />
        </Seccion>
        {v.condicion_pago === "CREDITO" && (
          <Seccion titulo="Cuotas">
            {v.cuotas.length === 0 && !soloLectura && (
              <Text size="sm" c="dimmed" mb="sm">
                Una factura al crédito debe llevar su cronograma de cuotas (SUNAT). Las cuotas suman
                el total menos la detracción.
              </Text>
            )}
            <EditorCuotas
              formulario={formulario}
              moneda={v.moneda}
              netoEsperado={borrador?.calculo?.neto_pendiente}
              soloLectura={soloLectura}
            />
          </Seccion>
        )}
        <Textarea
          label="Observación"
          autosize
          minRows={2}
          disabled={soloLectura}
          key={formulario.key("observacion")}
          {...formulario.getInputProps("observacion")}
        />
        {!soloLectura && (
          <Group justify="flex-end">
            <Button type="submit" loading={guardar.isPending}>
              {borrador ? "Guardar cambios" : "Guardar borrador"}
            </Button>
          </Group>
        )}
      </Stack>
    </form>
  );
}
