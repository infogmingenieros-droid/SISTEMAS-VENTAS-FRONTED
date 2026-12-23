import {
  Alert,
  Button,
  Card,
  Divider,
  Grid,
  Modal,
  Select,
  SimpleGrid,
  Stack,
  Text,
  Textarea,
  TextInput,
  Title,
} from "@mantine/core";
import { schemaResolver, type UseFormReturnType, useForm } from "@mantine/form";
import { IconAlertTriangle, IconPlus } from "@tabler/icons-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { type ReactNode, type RefObject, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { z } from "zod/v4";
import { api, resultado } from "@/api/cliente";
import { mensajeDeError } from "@/api/errores";
import type { BorradorSalida, Calculo, ContratoSalida } from "@/api/esquema";
import { consultasReferencia } from "@/api/referencias";
import { CampoVacio } from "@/diseno/CampoVacio";
import { CampoMonto, MONEDAS, SelectorCliente } from "@/diseno/campos";
import { Etiqueta } from "@/diseno/Etiqueta";
import { erroresPorCampo, textoOpcional } from "@/diseno/formularios";
import { notificarExito } from "@/diseno/notificaciones";
import { consultasClientes } from "@/modulos/clientes/consultas";
import { FormularioDireccion } from "@/modulos/clientes/FormularioDireccion";
import { estimarDetraccion, estimarTotales, tipoOperacion } from "@/modulos/facturacion/calculos";
import { nuevaClave } from "@/modulos/facturacion/consultas";
import {
  type CuotaEditable,
  EditorCuotas,
  EditorLineas,
  type LineaEditable,
  lineaVacia,
  valorVentaEstimado,
} from "@/modulos/facturacion/EditorLineas";
import {
  FilaResumen,
  RecuadroDetraccion,
  ResumenComprobante,
} from "@/modulos/facturacion/ResumenComprobante";
import { consultasProyectos, nombreContrato } from "@/modulos/proyectos/consultas";
import { FormularioContrato } from "@/modulos/proyectos/FormularioContrato";
import { usePermisos } from "@/sesion/permisos";
import { comparar, conIgv, decimalParaApi, restar } from "@/utilidades/decimal";
import { formatearFecha, formatearMoneda, hoyEnLima } from "@/utilidades/formato";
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

/** Dirección fiscal: lectura limpia si hay una, selector si hay varias, aviso si no hay. */
function CampoDireccion({
  formulario,
  idCliente,
  soloLectura,
  alAgregar,
}: {
  formulario: UseFormReturnType<ValoresFactura>;
  idCliente: number | null;
  soloLectura: boolean;
  alAgregar: (() => void) | null;
}) {
  const cliente = useQuery({
    ...consultasClientes.detalle(idCliente ?? 0),
    enabled: idCliente !== null,
  });
  const etiqueta = (
    <Etiqueta
      texto="Dirección fiscal"
      ayuda="Domicilio fiscal del cliente que se imprime en el comprobante. Si no elige una, se usa la principal."
    />
  );
  const activas = (cliente.data?.direcciones ?? []).filter((d) => d.activa);
  const principal = activas.find((d) => d.es_principal) ?? activas[0];
  const props = formulario.getInputProps("id_direccion");
  if (idCliente === null || cliente.isPending) {
    return (
      <Select
        label={etiqueta}
        data={[]}
        disabled
        placeholder={idCliente === null ? "Elija primero el cliente" : "Cargando direcciones…"}
      />
    );
  }
  if (activas.length === 0) {
    return (
      <CampoVacio
        etiqueta={etiqueta}
        mensaje="Sin dirección fiscal registrada."
        error={props.error}
        accion={
          alAgregar &&
          !soloLectura && (
            <Button
              size="compact-sm"
              variant="light"
              leftSection={<IconPlus size={14} />}
              onClick={alAgregar}
            >
              Agregar dirección
            </Button>
          )
        }
      />
    );
  }
  if (activas.length === 1 && principal) {
    return (
      <TextInput
        label={etiqueta}
        value={principal.direccion}
        readOnly
        title={principal.direccion}
        classNames={{ input: "gm-campo-lectura" }}
        error={props.error}
      />
    );
  }
  return (
    <Select
      label={etiqueta}
      searchable
      clearable
      disabled={soloLectura}
      placeholder={principal ? `Principal: ${principal.direccion}` : undefined}
      data={activas.map((d) => ({
        value: String(d.id_direccion),
        label: `${d.direccion}${d.es_principal ? " (principal)" : ""}`,
      }))}
      key={formulario.key("id_direccion")}
      {...props}
    />
  );
}

/** Datos del cliente, proyecto y contrato: cada selección acota la siguiente. */
function DatosComerciales({
  formulario,
  tasaIgv,
  esCorreccion,
  soloLectura,
  preseleccionar,
  setDialogo,
}: {
  formulario: UseFormReturnType<ValoresFactura>;
  tasaIgv: string | undefined;
  esCorreccion: boolean;
  soloLectura: boolean;
  /** Al elegir otro cliente (o registrar su primera dirección) se propone su dirección principal. */
  preseleccionar: RefObject<boolean>;
  setDialogo: (dialogo: DialogoAlta) => void;
}) {
  const { tiene } = usePermisos();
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
  const principal = (cliente.data?.direcciones ?? []).find((d) => d.activa && d.es_principal);
  const idPrincipal = principal ? String(principal.id_direccion) : null;

  useEffect(() => {
    if (preseleccionar.current && idPrincipal !== null) {
      preseleccionar.current = false;
      formulario.setFieldValue("id_direccion", idPrincipal);
    }
  }, [idPrincipal, formulario, preseleccionar]);

  const etiquetaContrato = (
    <Etiqueta
      texto="Contrato u orden de servicio"
      ayuda="Opcional. Vincula la factura al contrato que la respalda: controla su saldo por facturar y acredita la experiencia."
    />
  );
  const proyectoProps = formulario.getInputProps("id_proyecto");
  const sinProyectos = proyectos.isSuccess && proyectos.data.items.length === 0;

  return (
    <Stack gap="sm">
      <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md" verticalSpacing="md">
        <SelectorCliente
          label="Cliente"
          withAsterisk
          disabled={soloLectura}
          key={formulario.key("id_contratante")}
          {...formulario.getInputProps("id_contratante")}
          onChange={(valor) => {
            preseleccionar.current = valor !== null;
            formulario.setFieldValue("id_contratante", valor);
            formulario.setFieldValue("id_direccion", null);
            formulario.setFieldValue("id_proyecto", null);
            formulario.setFieldValue("id_contrato", null);
          }}
        />
        <CampoDireccion
          formulario={formulario}
          idCliente={idCliente}
          soloLectura={soloLectura}
          alAgregar={tiene("clientes:escribir") ? () => setDialogo("direccion") : null}
        />
        {sinProyectos ? (
          <CampoVacio
            etiqueta="Proyecto"
            obligatorio
            mensaje="Sin proyectos registrados."
            error={proyectoProps.error}
            accion={
              <Button
                size="compact-sm"
                variant="light"
                component="a"
                href="/proyectos"
                target="_blank"
                rel="noopener"
              >
                Abrir Proyectos
              </Button>
            }
          />
        ) : (
          <Select
            label="Proyecto"
            withAsterisk
            searchable
            disabled={soloLectura || idCliente === null}
            placeholder={
              idCliente === null
                ? "Elija primero el cliente"
                : proyectos.isPending
                  ? "Cargando proyectos…"
                  : "Busque el proyecto"
            }
            nothingFoundMessage="Sin coincidencias"
            data={(proyectos.data?.items ?? []).map((p) => ({
              value: String(p.id_proyecto),
              label: p.nombre,
            }))}
            key={formulario.key("id_proyecto")}
            {...proyectoProps}
            onChange={(valor) => {
              formulario.setFieldValue("id_proyecto", valor);
              formulario.setFieldValue("id_contrato", null);
            }}
          />
        )}
        {idProyecto !== null && proyecto.isSuccess && contratos.length === 0 ? (
          <CampoVacio
            etiqueta={etiquetaContrato}
            mensaje="Sin contratos registrados."
            accion={
              tiene("proyectos:escribir") &&
              !soloLectura && (
                <Button
                  size="compact-sm"
                  variant="light"
                  leftSection={<IconPlus size={14} />}
                  onClick={() => setDialogo("contrato")}
                >
                  Registrar contrato
                </Button>
              )
            }
          />
        ) : (
          <Select
            label={etiquetaContrato}
            clearable
            searchable
            disabled={soloLectura || idProyecto === null || proyecto.isPending}
            placeholder={
              idProyecto === null
                ? "Elija primero el proyecto"
                : proyecto.isPending
                  ? "Cargando contratos…"
                  : "Opcional"
            }
            nothingFoundMessage="Sin coincidencias"
            data={contratos.map((c) => ({
              value: String(c.id_contrato),
              label: nombreContrato(c),
            }))}
            key={formulario.key("id_contrato")}
            {...formulario.getInputProps("id_contrato")}
          />
        )}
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

type DialogoAlta = "direccion" | "contrato" | null;

/**
 * Altas rápidas sin salir de la factura: la dirección fiscal del cliente o el contrato del
 * proyecto. Van fuera del <form> de la factura (cada una tiene su propio formulario).
 */
function DialogosAlta({
  dialogo,
  idCliente,
  idProyecto,
  alCerrar,
  alRegistrarDireccion,
}: {
  dialogo: DialogoAlta;
  idCliente: number | null;
  idProyecto: number | null;
  alCerrar: () => void;
  alRegistrarDireccion: () => void;
}) {
  const cliente = useQuery({
    ...consultasClientes.detalle(idCliente ?? 0),
    enabled: idCliente !== null,
  });
  const proyecto = useQuery({
    ...consultasProyectos.detalle(idProyecto ?? 0),
    enabled: idProyecto !== null,
  });
  return (
    <>
      <Modal
        opened={dialogo === "direccion" && idCliente !== null}
        onClose={alCerrar}
        title="Agregar dirección fiscal"
        size="lg"
      >
        {idCliente !== null && (
          <FormularioDireccion
            idCliente={idCliente}
            esPrimera={!(cliente.data?.direcciones ?? []).some((d) => d.activa)}
            alCancelar={alCerrar}
            alGuardar={() => {
              alRegistrarDireccion();
              alCerrar();
              notificarExito("La dirección quedó registrada en la ficha del cliente.");
            }}
          />
        )}
      </Modal>
      <Modal
        opened={dialogo === "contrato" && proyecto.data !== undefined}
        onClose={alCerrar}
        title="Registrar contrato u orden de servicio"
        size="xl"
      >
        {proyecto.data && (
          <FormularioContrato
            proyecto={proyecto.data}
            alCancelar={alCerrar}
            alGuardar={() => {
              alCerrar();
              notificarExito("El contrato quedó registrado en el proyecto; ya puede elegirlo.");
            }}
          />
        )}
      </Modal>
    </>
  );
}

/** Resumen en vivo de la factura: el cálculo del sistema si está guardado; si no, una estimación. */
function ResumenFactura({
  valores,
  calculo,
  modificado,
  soloLectura,
  guardando,
  esNuevo,
  alCancelar,
}: {
  valores: ValoresFactura;
  calculo: Calculo | null | undefined;
  modificado: boolean;
  soloLectura: boolean;
  guardando: boolean;
  esNuevo: boolean;
  alCancelar: () => void;
}) {
  const hoy = hoyEnLima();
  const usarCalculo = calculo !== null && calculo !== undefined && !modificado;
  const codigo = valores.codigo_detraccion.trim();
  const codigoValido = /^\d{3}$/.test(codigo);
  const tasaIgv = useQuery({ ...consultasReferencia.tasaIgv(hoy), enabled: !usarCalculo });
  const tasaDetraccion = useQuery({
    ...consultasReferencia.tasaDetraccion(codigo, hoy),
    enabled: !usarCalculo && codigoValido,
  });
  const parametros = useQuery({
    ...consultasReferencia.parametros(),
    enabled: !usarCalculo && codigoValido,
  });
  const moneda = valores.moneda;
  const totales = usarCalculo
    ? { valorVenta: calculo.valor_venta, igv: calculo.igv, total: calculo.total }
    : estimarTotales(valorVentaEstimado(valores.conceptos), tasaIgv.data?.porcentaje);
  const porcentajeIgv = usarCalculo ? calculo.tasa_igv : tasaIgv.data?.porcentaje;
  const detraccion = usarCalculo
    ? {
        aplica: calculo.detraccion?.aplica ?? false,
        codigo: calculo.detraccion?.codigo_bien_servicio ?? null,
        porcentaje: calculo.detraccion?.porcentaje ?? null,
        montoSoles: calculo.detraccion?.monto_soles ?? null,
        neto: calculo.neto_pendiente,
      }
    : (() => {
        const estimada = estimarDetraccion({
          total: totales.total,
          moneda,
          tipoCambio: moneda === "USD" ? String(valores.tipo_cambio) : null,
          sujeta: codigoValido,
          porcentaje: tasaDetraccion.data?.porcentaje,
          minimoSoles: parametros.data?.find((p) => p.codigo === "DETRACCION_MONTO_MINIMO")?.valor,
        });
        return estimada
          ? {
              aplica: estimada.aplica,
              codigo: codigoValido ? codigo : null,
              porcentaje: tasaDetraccion.data?.porcentaje ?? null,
              montoSoles: estimada.montoSoles,
              neto: estimada.neto,
            }
          : null;
      })();
  const cuotas = valores.cuotas.length;
  const minimo = parametros.data?.find((p) => p.codigo === "DETRACCION_MONTO_MINIMO")?.valor;

  return (
    <ResumenComprobante
      calculado={usarCalculo}
      fechaCalculo={usarCalculo ? formatearFecha(calculo.fecha_referencia) : undefined}
      soloLectura={soloLectura}
      guardando={guardando}
      textoGuardar={esNuevo ? "Guardar borrador" : "Guardar cambios"}
      alCancelar={alCancelar}
    >
      <FilaResumen
        etiqueta="Tipo de operación"
        valor={tipoOperacion(detraccion ? detraccion.aplica : null)}
      />
      <FilaResumen
        etiqueta="Moneda"
        valor={
          moneda === "USD"
            ? `USD${Number(valores.tipo_cambio) > 0 ? ` · TC ${valores.tipo_cambio}` : ""}`
            : "PEN"
        }
      />
      <FilaResumen
        etiqueta="Condición de pago"
        valor={
          valores.condicion_pago === "CREDITO"
            ? `Crédito · ${cuotas} ${cuotas === 1 ? "cuota" : "cuotas"}`
            : "Contado"
        }
      />
      <Divider />
      <FilaResumen
        etiqueta="Op. gravadas (valor de venta)"
        valor={formatearMoneda(totales.valorVenta, moneda)}
      />
      <FilaResumen
        etiqueta={`IGV${porcentajeIgv ? ` (${Number(porcentajeIgv)} %)` : ""}`}
        valor={formatearMoneda(totales.igv, moneda)}
      />
      <FilaResumen
        etiqueta="Importe total"
        valor={formatearMoneda(totales.total, moneda)}
        destacado
      />
      {(codigoValido || detraccion?.aplica) && (
        <RecuadroDetraccion>
          {detraccion === null ? (
            <Text size="xs" c="dimmed">
              Se calcula al completar las líneas
              {moneda === "USD" ? " y el tipo de cambio" : ""}.
            </Text>
          ) : detraccion.aplica ? (
            <>
              <FilaResumen
                etiqueta="Código · tasa"
                valor={`${detraccion.codigo ?? "—"} · ${detraccion.porcentaje ? `${Number(detraccion.porcentaje)} %` : "—"}`}
              />
              <FilaResumen
                etiqueta="Monto (en soles)"
                valor={formatearMoneda(detraccion.montoSoles, "PEN")}
              />
              <FilaResumen
                etiqueta="Neto a cobrar"
                valor={formatearMoneda(detraccion.neto, moneda)}
                destacado
              />
            </>
          ) : (
            <Text size="xs" c="dimmed">
              No aplica: el importe total no supera{" "}
              {minimo ? formatearMoneda(minimo, "PEN") : "el monto mínimo"}.
            </Text>
          )}
        </RecuadroDetraccion>
      )}
    </ResumenComprobante>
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
  const navegar = useNavigate();
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const [dialogo, setDialogo] = useState<DialogoAlta>(null);
  const preseleccionar = useRef(false);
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
    <>
      <form
        onSubmit={formulario.onSubmit((valores) => {
          setErrorGeneral(null);
          guardar.mutate(valores);
        })}
        noValidate
      >
        <Grid gap="lg">
          <Grid.Col span={{ base: 12, lg: 8 }}>
            <Stack gap="md">
              {errorGeneral && (
                <Alert color="red" role="alert">
                  {errorGeneral}
                </Alert>
              )}
              <Seccion titulo="Cliente y proyecto">
                <DatosComerciales
                  formulario={formulario}
                  tasaIgv={borrador?.calculo?.tasa_igv}
                  esCorreccion={Boolean(borrador?.correccion)}
                  soloLectura={soloLectura}
                  preseleccionar={preseleccionar}
                  setDialogo={setDialogo}
                />
              </Seccion>
              <Seccion titulo="Condiciones">
                <SimpleGrid
                  cols={{ base: 1, sm: 2, md: v.moneda === "USD" ? 4 : 3 }}
                  spacing="md"
                  verticalSpacing="md"
                >
                  <Select
                    label="Moneda"
                    data={MONEDAS}
                    allowDeselect={false}
                    disabled={soloLectura}
                    key={formulario.key("moneda")}
                    {...formulario.getInputProps("moneda")}
                  />
                  {v.moneda === "USD" && (
                    <CampoMonto
                      label={
                        <Etiqueta
                          texto="Tipo de cambio (SBS)"
                          ayuda="Tipo de cambio venta publicado por la SBS para la fecha de emisión."
                        />
                      }
                      withAsterisk
                      placeholder="0.0000"
                      decimalScale={4}
                      fixedDecimalScale={false}
                      allowNegative={false}
                      disabled={soloLectura}
                      key={formulario.key("tipo_cambio")}
                      {...formulario.getInputProps("tipo_cambio")}
                    />
                  )}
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
                    label={
                      <Etiqueta
                        texto="Código de detracción"
                        ayuda="Bien o servicio sujeto al SPOT (anexo 3). 022: otros servicios empresariales. Déjelo vacío si no está sujeta."
                      />
                    }
                    placeholder="022"
                    maxLength={3}
                    inputMode="numeric"
                    classNames={{ input: "gm-numero" }}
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
                      Una factura al crédito debe llevar su cronograma de cuotas (SUNAT). Las cuotas
                      suman el total menos la detracción.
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
              <Seccion titulo="Observación">
                <Textarea
                  aria-label="Observación"
                  placeholder="Texto adicional que se imprime en el comprobante (opcional)"
                  autosize
                  minRows={2}
                  disabled={soloLectura}
                  key={formulario.key("observacion")}
                  {...formulario.getInputProps("observacion")}
                />
              </Seccion>
            </Stack>
          </Grid.Col>
          <Grid.Col span={{ base: 12, lg: 4 }} className="gm-columna-resumen">
            <ResumenFactura
              valores={v}
              calculo={borrador?.calculo}
              modificado={formulario.isDirty()}
              soloLectura={soloLectura}
              guardando={guardar.isPending}
              esNuevo={borrador === undefined}
              alCancelar={() => navegar("/borradores")}
            />
          </Grid.Col>
        </Grid>
      </form>
      <DialogosAlta
        dialogo={dialogo}
        idCliente={v.id_contratante ? Number(v.id_contratante) : null}
        idProyecto={v.id_proyecto ? Number(v.id_proyecto) : null}
        alCerrar={() => setDialogo(null)}
        alRegistrarDireccion={() => {
          preseleccionar.current = true;
        }}
      />
    </>
  );
}
