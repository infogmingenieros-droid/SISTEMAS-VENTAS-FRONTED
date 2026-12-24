import {
  Anchor,
  Badge,
  Checkbox,
  Group,
  SegmentedControl,
  SimpleGrid,
  Text,
  Tooltip,
} from "@mantine/core";
import { IconCoin, IconCurrencyDollar, IconReceiptRefund, IconScale } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router";
import type { CobranzaSalida } from "@/api/esquema";
import { CampoFecha, SelectorCliente } from "@/diseno/campos";
import { useFiltrosUrl } from "@/diseno/filtros";
import { IndicadorFiltro } from "@/diseno/IndicadorFiltro";
import { Pagina } from "@/diseno/Pagina";
import { PestanasEstado } from "@/diseno/PestanasEstado";
import { type ColumnaTabla, TablaDatos } from "@/diseno/TablaDatos";
import { TextoRecortado } from "@/diseno/TextoRecortado";
import {
  consultasCobranzas,
  ESTADOS_COBRANZA,
  type EstadoCobranza,
} from "@/modulos/cobranzas/consultas";
import { comparar, sumar } from "@/utilidades/decimal";
import { formatearEntero, formatearFecha, formatearMoneda, plural } from "@/utilidades/formato";

export function InsigniaCobranza({
  cobranza,
}: {
  cobranza: Pick<CobranzaSalida, "estado" | "diferencia_en_tolerancia">;
}) {
  const estado = ESTADOS_COBRANZA[cobranza.estado];
  return (
    <Group gap={4}>
      <Badge color={estado.color} variant="light" radius="sm">
        {estado.etiqueta}
      </Badge>
      {cobranza.diferencia_en_tolerancia && (
        <Tooltip label="La diferencia está dentro de la tolerancia: se cierra con un ajuste de redondeo.">
          <Badge color="blue" variant="dot" radius="sm">
            En tolerancia
          </Badge>
        </Tooltip>
      )}
    </Group>
  );
}

const COLUMNAS: ColumnaTabla<CobranzaSalida>[] = [
  {
    clave: "factura",
    titulo: "Factura",
    ancho: 150,
    celda: (c) => (
      <div>
        <Anchor
          component={Link}
          to={`/cobranzas/facturas/${c.id_comprobante}`}
          fw={600}
          className="gm-numero"
        >
          {c.numero_comprobante}
        </Anchor>
        <Text size="xs" c="dimmed">
          {formatearFecha(c.fecha_emision)}
        </Text>
      </div>
    ),
  },
  {
    clave: "cliente",
    titulo: "Cliente",
    celda: (c) => <TextoRecortado texto={c.cliente_razon_social} lineas={2} />,
  },
  {
    clave: "neto",
    titulo: "Neto por cobrar",
    numerica: true,
    visibleDesde: "lg",
    ancho: 150,
    celda: (c) => formatearMoneda(c.importe_neto, c.moneda),
  },
  {
    clave: "pagado",
    titulo: "Pagado",
    numerica: true,
    visibleDesde: "md",
    ancho: 140,
    celda: (c) => formatearMoneda(c.pagado, c.moneda),
  },
  {
    clave: "saldo",
    titulo: "Saldo",
    numerica: true,
    ancho: 140,
    celda: (c) => (
      <Text size="sm" fw={700} className="gm-numero">
        {formatearMoneda(c.saldo, c.moneda)}
      </Text>
    ),
  },
  {
    clave: "estado",
    titulo: "Estado",
    ancho: 200,
    celda: (c) => <InsigniaCobranza cobranza={c} />,
  },
];

type Vista = "" | "todas";
type Tolerancia = "" | "mostrar" | "solo";

const ESTADOS_CON_SALDO: readonly { valor: EstadoCobranza | ""; etiqueta: string }[] = [
  { valor: "", etiqueta: "Todas" },
  { valor: "SIN_PAGO", etiqueta: "Sin pago" },
  { valor: "PARCIAL", etiqueta: "Parcial" },
  { valor: "SOBREPAGADA", etiqueta: "Sobrepagadas" },
];
const ESTADOS_TODAS: readonly { valor: EstadoCobranza | ""; etiqueta: string }[] = [
  ...ESTADOS_CON_SALDO.slice(0, 3),
  { valor: "PAGADA", etiqueta: "Pagadas" },
  ESTADOS_CON_SALDO[3] as { valor: EstadoCobranza; etiqueta: string },
];

/** Saldo pendiente real (positivo y fuera de la tolerancia). */
function porCobrar(c: CobranzaSalida): boolean {
  return !c.diferencia_en_tolerancia && comparar(c.saldo, 0) === 1;
}

/** Suma de saldos por moneda, para los indicadores. */
function totalDe(filas: readonly CobranzaSalida[]): string {
  return sumar(filas.map((c) => c.saldo));
}

/**
 * Saldo único de cada factura: total − notas − detracción del cliente − pagos ∓ ajustes.
 *
 * La vista «Con saldo» trae toda la cartera viva y la filtra aquí (moneda, estado y tolerancia):
 * los indicadores y contadores cuadran siempre con la tabla. «Todas» (incluye las pagadas) se
 * pagina en el servidor.
 */
export function PaginaFacturasCobro() {
  const navegar = useNavigate();
  const { filtros, desplazamiento, limite, cambiar, cambiarLimite, irADesplazamiento } =
    useFiltrosUrl([
      "vista",
      "estado",
      "cliente",
      "moneda",
      "tolerancia",
      "desde",
      "hasta",
    ] as const);
  const vista = (filtros.vista === "todas" ? "todas" : "") as Vista;
  const tolerancia = (
    ["mostrar", "solo"].includes(filtros.tolerancia) ? filtros.tolerancia : ""
  ) as Tolerancia;
  const estado = filtros.estado as EstadoCobranza | "";
  const base = {
    idCliente: filtros.cliente ? Number(filtros.cliente) : undefined,
    desde: filtros.desde,
    hasta: filtros.hasta,
  };

  const conSaldo = useQuery(consultasCobranzas.facturasConSaldo(base));
  const todas = useQuery({
    ...consultasCobranzas.facturas({
      ...base,
      estado: estado || undefined,
      moneda: filtros.moneda,
      desplazamiento,
      limite,
    }),
    enabled: vista === "todas",
  });
  const cantidadTodas = useQuery(
    consultasCobranzas.facturas({ ...base, desplazamiento: 0, limite: 1 }),
  );

  const cartera = conSaldo.data ?? [];
  // Filtros locales de la vista «Con saldo»: moneda y tolerancia primero (rigen los contadores
  // de estado), luego el estado.
  const previas = cartera.filter(
    (c) =>
      (!filtros.moneda || c.moneda === filtros.moneda) &&
      (tolerancia === "solo"
        ? c.diferencia_en_tolerancia
        : tolerancia === "mostrar" || !c.diferencia_en_tolerancia),
  );
  const filtradas = previas.filter((c) => !estado || c.estado === estado);
  const pagina = filtradas.slice(desplazamiento, desplazamiento + limite);

  const pen = cartera.filter((c) => c.moneda === "PEN" && porCobrar(c));
  const usd = cartera.filter((c) => c.moneda === "USD" && porCobrar(c));
  const enTolerancia = cartera.filter((c) => c.diferencia_en_tolerancia);
  const sobrepagadas = cartera.filter(
    (c) => c.estado === "SOBREPAGADA" && !c.diferencia_en_tolerancia,
  );

  type Indicador = "pen" | "usd" | "tolerancia" | "sobrepagadas";
  const activo: Indicador | null =
    vista === "todas"
      ? null
      : tolerancia === "solo" && !estado && !filtros.moneda
        ? "tolerancia"
        : estado === "SOBREPAGADA" && !filtros.moneda && !tolerancia
          ? "sobrepagadas"
          : !estado && !tolerancia && filtros.moneda === "PEN"
            ? "pen"
            : !estado && !tolerancia && filtros.moneda === "USD"
              ? "usd"
              : null;
  const limpio = { vista: null, estado: null, moneda: null, tolerancia: null };
  const elegir = (indicador: Indicador) => {
    if (indicador === activo) {
      cambiar(limpio);
    } else if (indicador === "pen" || indicador === "usd") {
      cambiar({ ...limpio, moneda: indicador.toUpperCase() });
    } else if (indicador === "tolerancia") {
      cambiar({ ...limpio, tolerancia: "solo" });
    } else {
      cambiar({ ...limpio, estado: "SOBREPAGADA" });
    }
  };
  const cargado = conSaldo.data !== undefined;
  const conteoEstado = (valor: EstadoCobranza | "") =>
    vista === "todas" || !cargado
      ? undefined
      : previas.filter((c) => !valor || c.estado === valor).length;

  return (
    <Pagina
      titulo="Facturas por cobrar"
      descripcion="Saldo único de cada factura, con la detracción que corresponde al cliente y los ajustes aprobados."
    >
      <SimpleGrid cols={{ base: 1, xs: 2, lg: 4 }} spacing="md">
        <IndicadorFiltro
          titulo="Por cobrar en soles"
          valor={cargado ? formatearMoneda(totalDe(pen), "PEN") : "…"}
          detalle={`${plural(pen.length, "factura")} con saldo pendiente`}
          icono={IconCoin}
          color="verde"
          activo={activo === "pen"}
          alElegir={() => elegir("pen")}
          ayuda="Mostrar solo las facturas en soles"
        />
        <IndicadorFiltro
          titulo="Por cobrar en dólares"
          valor={cargado ? formatearMoneda(totalDe(usd), "USD") : "…"}
          detalle={`${plural(usd.length, "factura")} con saldo pendiente`}
          icono={IconCurrencyDollar}
          color="blue"
          activo={activo === "usd"}
          alElegir={() => elegir("usd")}
          ayuda="Mostrar solo las facturas en dólares"
        />
        <IndicadorFiltro
          titulo="En tolerancia"
          valor={cargado ? formatearEntero(enTolerancia.length) : "…"}
          detalle="Diferencias mínimas: se cierran con un ajuste de redondeo."
          icono={IconScale}
          color="cyan"
          activo={activo === "tolerancia"}
          alElegir={() => elegir("tolerancia")}
          ayuda="Mostrar solo las facturas con diferencia dentro de la tolerancia"
        />
        <IndicadorFiltro
          titulo="Sobrepagadas"
          valor={cargado ? formatearEntero(sobrepagadas.length) : "…"}
          detalle={
            sobrepagadas.length === 0
              ? "Ningún pago en exceso fuera de la tolerancia."
              : "Pagos en exceso: devolver o aplicar a otra factura."
          }
          icono={IconReceiptRefund}
          color="grape"
          activo={activo === "sobrepagadas"}
          alElegir={() => elegir("sobrepagadas")}
          ayuda="Mostrar solo las facturas sobrepagadas"
        />
      </SimpleGrid>
      <Group gap="sm" align="center" wrap="wrap">
        <PestanasEstado
          etiqueta="Vista"
          valor={vista}
          alCambiar={(valor) => cambiar({ vista: valor || null, estado: null })}
          opciones={[
            { valor: "", etiqueta: "Con saldo", cantidad: cargado ? cartera.length : undefined },
            { valor: "todas", etiqueta: "Todas las facturas", cantidad: cantidadTodas.data?.total },
          ]}
        />
        <PestanasEstado
          etiqueta="Estado de cobranza"
          valor={estado}
          alCambiar={(valor) => cambiar({ estado: valor || null })}
          opciones={(vista === "todas" ? ESTADOS_TODAS : ESTADOS_CON_SALDO).map((e) => ({
            ...e,
            cantidad: conteoEstado(e.valor),
          }))}
        />
        <SegmentedControl
          value={filtros.moneda}
          onChange={(moneda) => cambiar({ moneda })}
          data={[
            { value: "", label: "Ambas monedas" },
            { value: "PEN", label: "Soles" },
            { value: "USD", label: "Dólares" },
          ]}
          aria-label="Moneda"
        />
      </Group>
      <Group gap="sm" align="center" wrap="wrap">
        <SelectorCliente
          aria-label="Cliente"
          placeholder="Todos los clientes"
          soloActivos={false}
          value={filtros.cliente || null}
          onChange={(cliente) => cambiar({ cliente })}
          w={{ base: "100%", sm: 320 }}
        />
        <CampoFecha
          aria-label="Emitidas desde"
          placeholder="Emitidas desde"
          value={filtros.desde || null}
          onChange={(desde) => cambiar({ desde })}
          w={160}
        />
        <CampoFecha
          aria-label="Emitidas hasta"
          placeholder="Emitidas hasta"
          value={filtros.hasta || null}
          onChange={(hasta) => cambiar({ hasta })}
          w={160}
        />
        {vista === "" && (
          <Tooltip
            label="Las diferencias de céntimos dentro de la tolerancia de Contabilidad no son deuda real."
            multiline
            w={280}
            withArrow
          >
            <Checkbox
              label={`Ocultar en tolerancia${cargado ? ` (${formatearEntero(enTolerancia.length)})` : ""}`}
              checked={tolerancia === ""}
              disabled={tolerancia === "solo"}
              onChange={(e) => cambiar({ tolerancia: e.currentTarget.checked ? null : "mostrar" })}
            />
          </Tooltip>
        )}
      </Group>
      {vista === "" ? (
        <TablaDatos
          etiqueta="Facturas por cobrar"
          columnas={COLUMNAS}
          filas={cargado ? pagina : undefined}
          claveFila={(c) => c.id_comprobante}
          cargando={conSaldo.isPending}
          error={conSaldo.error}
          alReintentar={() => void conSaldo.refetch()}
          alSeleccionar={(c) => navegar(`/cobranzas/facturas/${c.id_comprobante}`)}
          vacio={
            tolerancia === "solo"
              ? "No hay facturas con diferencias dentro de la tolerancia."
              : "No hay facturas con saldo con estos filtros."
          }
          paginacion={
            cargado
              ? {
                  total: filtradas.length,
                  limite,
                  desplazamiento,
                  alCambiar: irADesplazamiento,
                  alCambiarLimite: cambiarLimite,
                }
              : undefined
          }
        />
      ) : (
        <TablaDatos
          etiqueta="Facturas por cobrar"
          columnas={COLUMNAS}
          filas={todas.data?.items}
          claveFila={(c) => c.id_comprobante}
          cargando={todas.isPending}
          error={todas.error}
          alReintentar={() => void todas.refetch()}
          alSeleccionar={(c) => navegar(`/cobranzas/facturas/${c.id_comprobante}`)}
          vacio="No hay facturas con estos filtros."
          paginacion={
            todas.data && {
              total: todas.data.total,
              limite,
              desplazamiento,
              alCambiar: irADesplazamiento,
              alCambiarLimite: cambiarLimite,
            }
          }
        />
      )}
    </Pagina>
  );
}
