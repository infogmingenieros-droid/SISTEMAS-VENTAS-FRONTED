import {
  ActionIcon,
  Anchor,
  Badge,
  Group,
  Modal,
  SegmentedControl,
  SimpleGrid,
  Switch,
  Tabs,
  Text,
  Tooltip,
} from "@mantine/core";
import {
  IconAlarm,
  IconCalendarDue,
  IconEye,
  IconFileCertificate,
  IconFileCheck,
  IconFileInvoice,
  IconListDetails,
  IconRotateClockwise2,
  IconSearchOff,
} from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useNavigate } from "react-router";
import type { DetraccionSalida } from "@/api/esquema";
import { CampoFecha, SelectorCliente } from "@/diseno/campos";
import { useFiltrosUrl } from "@/diseno/filtros";
import { IndicadorFiltro } from "@/diseno/IndicadorFiltro";
import { Pagina } from "@/diseno/Pagina";
import { PestanasEstado } from "@/diseno/PestanasEstado";
import { type ColumnaTabla, TablaDatos } from "@/diseno/TablaDatos";
import { TextoRecortado } from "@/diseno/TextoRecortado";
import {
  consultasDetracciones,
  ESTADOS_DETRACCION,
  type EstadoDetraccion,
} from "@/modulos/detracciones/consultas";
import {
  FichaDetraccion,
  FormularioConstancia,
  FormularioNoUbicada,
} from "@/modulos/detracciones/DialogosDetraccion";
import { usePermisos } from "@/sesion/permisos";
import { formatearEntero, formatearFecha, formatearMoneda } from "@/utilidades/formato";

type Dialogo = { tipo: "ver" | "constancia" | "no-ubicada"; detraccion: DetraccionSalida };

/** Motivo por el que una detracción no aplica: el registrado o, si no hay, el de la emisión. */
export function motivoNoAplica(d: DetraccionSalida): string {
  return (
    d.observacion ??
    "No sujeta al emitirse: monto menor al mínimo de detracción o servicio no sujeto."
  );
}

/** Acción rápida de una fila: icono con globo que dice qué hace. */
function AccionFila({
  etiqueta,
  icono,
  color,
  ...enlace
}: {
  etiqueta: string;
  icono: React.ReactNode;
  color?: string;
} & ({ alHacer: () => void } | { a: string; externo?: boolean })) {
  const comun = {
    variant: "subtle" as const,
    color: color ?? "gray",
    "aria-label": etiqueta,
  };
  return (
    <Tooltip label={etiqueta} withArrow openDelay={150}>
      {"alHacer" in enlace ? (
        <ActionIcon {...comun} onClick={enlace.alHacer}>
          {icono}
        </ActionIcon>
      ) : enlace.externo ? (
        <ActionIcon
          {...comun}
          component="a"
          href={enlace.a}
          target="_blank"
          rel="noopener noreferrer"
        >
          {icono}
        </ActionIcon>
      ) : (
        <ActionIcon {...comun} component={Link} to={enlace.a}>
          {icono}
        </ActionIcon>
      )}
    </Tooltip>
  );
}

function columnas(
  gestiona: boolean,
  abrir: (d: Dialogo) => void,
  vencimientos: boolean,
): ColumnaTabla<DetraccionSalida>[] {
  const lista: ColumnaTabla<DetraccionSalida>[] = [
    {
      clave: "factura",
      titulo: "Factura",
      ancho: 136,
      celda: (d) => (
        <div>
          <Anchor
            component={Link}
            to={`/comprobantes/${d.id_comprobante}`}
            size="sm"
            fw={600}
            className="gm-numero"
          >
            {d.numero_comprobante}
          </Anchor>
          <Text size="xs" c="dimmed" className="gm-numero">
            {formatearFecha(d.fecha_emision)}
          </Text>
        </div>
      ),
    },
    {
      clave: "cliente",
      titulo: "Cliente",
      celda: (d) => <TextoRecortado texto={d.cliente_razon_social} lineas={2} />,
    },
    {
      clave: "monto",
      titulo: "Detracción",
      numerica: true,
      ancho: 120,
      celda: (d) => (d.monto_detraccion ? formatearMoneda(d.monto_detraccion, "PEN") : "—"),
    },
    {
      clave: "plazo",
      titulo: "Plazo",
      ancho: 160,
      visibleDesde: "lg",
      celda: (d) =>
        d.plazo ? (
          <div>
            <Text size="sm" c={d.plazo.vencida ? "red" : undefined} className="gm-numero">
              {formatearFecha(d.plazo.vencimiento)}
            </Text>
            <Text size="xs" c="dimmed">
              {d.plazo.vencida ? `${d.plazo.dias_atraso} días de atraso` : "En plazo"}
            </Text>
          </div>
        ) : (
          "—"
        ),
    },
    {
      clave: "constancia",
      titulo: "Constancia / Fecha",
      ancho: 132,
      visibleDesde: "md",
      celda: (d) =>
        d.numero_constancia ? (
          <div>
            <Text size="sm" className="gm-numero">
              {d.numero_constancia}
            </Text>
            <Text size="xs" c="dimmed" className="gm-numero">
              {formatearFecha(d.fecha_deposito)}
            </Text>
          </div>
        ) : (
          <Text size="sm" c="dimmed">
            —
          </Text>
        ),
    },
    {
      clave: "depositante",
      titulo: "Depositante",
      ancho: 104,
      visibleDesde: "md",
      celda: (d) => {
        // Registrada: quién depositó. Por depositar: quién debe hacerlo (según el plazo legal).
        const porDepositar = d.estado === "PENDIENTE" || d.estado === "NO_UBICADA";
        const quien = d.depositado_por ?? (porDepositar ? d.plazo?.obligado : null);
        if (!quien) {
          return (
            <Text size="sm" c="dimmed">
              —
            </Text>
          );
        }
        return (
          <div>
            <Text size="sm">{quien === "PROVEEDOR" ? "GM" : "Cliente"}</Text>
            {!d.depositado_por && (
              <Text size="xs" c="dimmed">
                por depositar
              </Text>
            )}
          </div>
        );
      },
    },
    {
      clave: "estado",
      titulo: "Estado",
      ancho: 156,
      celda: (d) => {
        const estado = ESTADOS_DETRACCION[d.estado];
        return (
          <div>
            <Group gap={4}>
              <Badge color={estado.color} variant="light" radius="sm">
                {estado.etiqueta}
              </Badge>
              {d.conciliada && (
                <Tooltip label="La constancia figura en el extracto del BN" withArrow>
                  <Badge color="teal" variant="dot" radius="sm">
                    En extracto
                  </Badge>
                </Tooltip>
              )}
            </Group>
            {d.estado === "NO_APLICA" && (
              <TextoRecortado texto={motivoNoAplica(d)} lineas={1} size="xs" c="dimmed" mt={2} />
            )}
          </div>
        );
      },
    },
    {
      clave: "acciones",
      titulo: "Acciones",
      ancho: 128,
      celda: (d) => (
        <Group gap={2} wrap="nowrap">
          <AccionFila
            etiqueta="Ver detalle"
            icono={<IconEye size={18} />}
            alHacer={() => abrir({ tipo: "ver", detraccion: d })}
          />
          {d.hipervinculo && (
            <AccionFila
              etiqueta="Ver constancia"
              icono={<IconFileCertificate size={18} />}
              a={d.hipervinculo}
              externo
            />
          )}
          {gestiona && d.estado !== "NO_APLICA" && !(d.estado === "REGISTRADA" && d.conciliada) && (
            <AccionFila
              etiqueta={d.numero_constancia ? "Editar constancia" : "Registrar constancia"}
              icono={<IconFileCheck size={18} />}
              color="verde"
              alHacer={() => abrir({ tipo: "constancia", detraccion: d })}
            />
          )}
          {gestiona && d.estado === "PENDIENTE" && (
            <AccionFila
              etiqueta="Marcar no ubicada"
              icono={<IconSearchOff size={18} />}
              color="red"
              alHacer={() => abrir({ tipo: "no-ubicada", detraccion: d })}
            />
          )}
          <AccionFila
            etiqueta="Ver factura"
            icono={<IconFileInvoice size={18} />}
            a={`/comprobantes/${d.id_comprobante}`}
          />
        </Group>
      ),
    },
  ];
  // En vencimientos todo está por depositar: no hay constancia que mostrar.
  return vencimientos ? lista.filter((c) => c.clave !== "constancia") : lista;
}

/** Filtro que representa cada indicador (los tres primeros filtran esta misma tabla). */
type Filtro = "vencidas" | "por-depositar" | "autodetracciones";

function Resumen({
  activo,
  alElegir,
}: {
  activo: Filtro | null;
  alElegir: (filtro: Filtro) => void;
}) {
  const navegar = useNavigate();
  const consulta = useQuery(consultasDetracciones.resumen());
  const d = consulta.data;
  if (!d) {
    return null;
  }
  const pendientes = d.por_estado.find((e) => e.estado === "PENDIENTE");
  return (
    <SimpleGrid cols={{ base: 1, xs: 2, lg: 4 }}>
      <IndicadorFiltro
        titulo="Vencidas"
        valor={formatearEntero(d.vencidas)}
        detalle={`${formatearMoneda(d.monto_vencido, "PEN")} fuera de plazo`}
        icono={IconAlarm}
        color="red"
        activo={activo === "vencidas"}
        alElegir={() => alElegir("vencidas")}
        ayuda="Mostrar solo las detracciones vencidas"
      />
      <IndicadorFiltro
        titulo="Por depositar"
        valor={formatearEntero(pendientes?.cantidad ?? 0)}
        detalle={formatearMoneda(pendientes?.monto ?? 0, "PEN")}
        icono={IconCalendarDue}
        color="blue"
        activo={activo === "por-depositar"}
        alElegir={() => alElegir("por-depositar")}
        ayuda="Mostrar solo las detracciones por depositar"
      />
      <IndicadorFiltro
        titulo="Autodetracciones"
        valor={formatearEntero(d.autodetracciones_requeridas)}
        detalle="El cliente pagó el 100 %: GM debe depositar."
        icono={IconRotateClockwise2}
        color="yellow"
        activo={activo === "autodetracciones"}
        alElegir={() => alElegir("autodetracciones")}
        ayuda="Mostrar las autodetracciones que GM debe depositar"
      />
      <IndicadorFiltro
        titulo="Sin extracto del BN"
        valor={formatearEntero(d.registradas_sin_extracto)}
        detalle="Constancias registradas aún no vistas en el extracto."
        icono={IconListDetails}
        color="gray"
        alElegir={() => navegar("/detracciones/extracto")}
        ayuda="Abrir el extracto del BN para importarlo y conciliar"
      />
    </SimpleGrid>
  );
}

/** Detracciones de las facturas: estado, plazo legal (días hábiles), constancias y alertas. */
export function PaginaDetracciones() {
  const { tiene } = usePermisos();
  const gestiona = tiene("detracciones:gestionar");
  const [dialogo, setDialogo] = useState<Dialogo | null>(null);
  const { filtros, desplazamiento, limite, cambiar, cambiarLimite, irADesplazamiento } =
    useFiltrosUrl(["vista", "estado", "cliente", "desde", "hasta", "obligado", "todas"] as const);
  const vista = filtros.vista || "todas";
  const resumen = useQuery(consultasDetracciones.resumen());
  const lista = useQuery({
    ...consultasDetracciones.lista({
      estado: (filtros.estado || undefined) as EstadoDetraccion | undefined,
      idCliente: filtros.cliente ? Number(filtros.cliente) : undefined,
      desde: filtros.desde,
      hasta: filtros.hasta,
      desplazamiento,
      limite,
    }),
    enabled: vista === "todas",
  });
  const vencimientos = useQuery({
    ...consultasDetracciones.vencimientos({
      soloVencidas: filtros.todas !== "si",
      obligado: filtros.obligado,
      desplazamiento,
      limite,
    }),
    enabled: vista === "vencimientos",
  });
  const consulta = vista === "todas" ? lista : vencimientos;
  const cerrar = () => setDialogo(null);

  // Indicador activo según los filtros de la dirección.
  const activo: Filtro | null =
    vista === "vencimientos"
      ? filtros.obligado === "PROVEEDOR" && filtros.todas === "si"
        ? "autodetracciones"
        : !filtros.obligado && filtros.todas !== "si"
          ? "vencidas"
          : null
      : filtros.estado === "PENDIENTE" && !filtros.cliente && !filtros.desde && !filtros.hasta
        ? "por-depositar"
        : null;
  const limpio = {
    vista: null,
    estado: null,
    obligado: null,
    todas: null,
    cliente: null,
    desde: null,
    hasta: null,
  };
  const elegir = (filtro: Filtro) => {
    if (filtro === activo) {
      cambiar(limpio);
    } else if (filtro === "vencidas") {
      cambiar({ ...limpio, vista: "vencimientos" });
    } else if (filtro === "autodetracciones") {
      cambiar({ ...limpio, vista: "vencimientos", obligado: "PROVEEDOR", todas: "si" });
    } else {
      cambiar({ ...limpio, estado: "PENDIENTE" });
    }
  };

  const cantidades = new Map(
    (resumen.data?.por_estado ?? []).map((e) => [e.estado, e.cantidad] as const),
  );
  const conteo = (estado: EstadoDetraccion) =>
    resumen.data ? (cantidades.get(estado) ?? 0) : undefined;
  const total = resumen.data
    ? resumen.data.por_estado.reduce((suma, e) => suma + e.cantidad, 0)
    : undefined;

  return (
    <Pagina
      titulo="Detracciones"
      descripcion="Sistema de pago de obligaciones tributarias (SPOT): plazos en días hábiles, constancias y autodetracciones."
    >
      <Resumen activo={activo} alElegir={elegir} />
      <Tabs
        value={vista}
        onChange={(nueva) =>
          cambiar({
            vista: nueva === "todas" ? null : nueva,
            estado: null,
            obligado: null,
            todas: null,
          })
        }
      >
        <Tabs.List>
          <Tabs.Tab value="todas">Todas</Tabs.Tab>
          <Tabs.Tab value="vencimientos">Vencimientos</Tabs.Tab>
        </Tabs.List>
      </Tabs>
      {vista === "todas" ? (
        <Group gap="sm" align="flex-end" wrap="wrap" justify="space-between">
          <PestanasEstado
            etiqueta="Estado"
            valor={(filtros.estado || "") as EstadoDetraccion | ""}
            alCambiar={(estado) => cambiar({ estado: estado || null })}
            opciones={[
              { valor: "", etiqueta: "Todos", cantidad: total },
              { valor: "PENDIENTE", etiqueta: "Por depositar", cantidad: conteo("PENDIENTE") },
              { valor: "REGISTRADA", etiqueta: "Registradas", cantidad: conteo("REGISTRADA") },
              { valor: "NO_UBICADA", etiqueta: "No ubicadas", cantidad: conteo("NO_UBICADA") },
              { valor: "NO_APLICA", etiqueta: "No aplica", cantidad: conteo("NO_APLICA") },
            ]}
          />
          <Group gap="sm" wrap="wrap">
            <SelectorCliente
              aria-label="Cliente"
              placeholder="Todos los clientes"
              soloActivos={false}
              value={filtros.cliente || null}
              onChange={(cliente) => cambiar({ cliente })}
              w={{ base: "100%", sm: 280 }}
            />
            <CampoFecha
              aria-label="Emitidas desde"
              placeholder="Emitidas desde"
              value={filtros.desde || null}
              onChange={(desde) => cambiar({ desde })}
              w={150}
            />
            <CampoFecha
              aria-label="Emitidas hasta"
              placeholder="Hasta"
              value={filtros.hasta || null}
              onChange={(hasta) => cambiar({ hasta })}
              w={130}
            />
          </Group>
        </Group>
      ) : (
        <Group gap="sm" align="center">
          <SegmentedControl
            value={filtros.obligado}
            onChange={(obligado) => cambiar({ obligado })}
            data={[
              { value: "", label: "Todos" },
              { value: "CLIENTE", label: "Deposita el cliente" },
              { value: "PROVEEDOR", label: "Deposita GM" },
            ]}
            aria-label="Obligado"
          />
          <Switch
            label="Incluir las que aún están en plazo"
            checked={filtros.todas === "si"}
            onChange={(e) => cambiar({ todas: e.currentTarget.checked ? "si" : null })}
          />
        </Group>
      )}
      <TablaDatos
        etiqueta="Detracciones"
        columnas={columnas(gestiona, setDialogo, vista === "vencimientos")}
        filas={consulta.data?.items}
        claveFila={(d) => d.id_detraccion}
        cargando={consulta.isPending}
        error={consulta.error}
        alReintentar={() => void consulta.refetch()}
        vacio={
          vista === "vencimientos"
            ? filtros.todas === "si"
              ? "No hay detracciones por depositar con estos filtros."
              : "No hay detracciones vencidas."
            : "No hay detracciones con estos filtros."
        }
        paginacion={
          consulta.data && {
            total: consulta.data.total,
            limite,
            desplazamiento,
            alCambiar: irADesplazamiento,
            alCambiarLimite: cambiarLimite,
          }
        }
      />
      <Modal
        opened={dialogo !== null}
        onClose={cerrar}
        size="lg"
        title={
          dialogo
            ? `${dialogo.tipo === "ver" ? "Detracción de" : dialogo.tipo === "constancia" ? "Constancia de" : "No ubicada:"} ${dialogo.detraccion.numero_comprobante}`
            : ""
        }
      >
        {dialogo?.tipo === "ver" && <FichaDetraccion detraccion={dialogo.detraccion} />}
        {dialogo?.tipo === "constancia" && (
          <FormularioConstancia detraccion={dialogo.detraccion} alTerminar={cerrar} />
        )}
        {dialogo?.tipo === "no-ubicada" && (
          <FormularioNoUbicada detraccion={dialogo.detraccion} alTerminar={cerrar} />
        )}
      </Modal>
    </Pagina>
  );
}
