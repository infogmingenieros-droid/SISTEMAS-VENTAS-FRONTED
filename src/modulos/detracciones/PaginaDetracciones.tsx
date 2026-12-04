import {
  ActionIcon,
  Badge,
  Group,
  Menu,
  Modal,
  SegmentedControl,
  SimpleGrid,
  Switch,
  Tabs,
  Text,
} from "@mantine/core";
import {
  IconCalendarDue,
  IconDots,
  IconEye,
  IconFileCheck,
  IconListDetails,
  IconReceiptTax,
  IconSearchOff,
} from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import type { DetraccionSalida } from "@/api/esquema";
import { CampoFecha, SelectorCliente } from "@/diseno/campos";
import { TAMANO_PAGINA, useFiltrosUrl } from "@/diseno/filtros";
import { Pagina } from "@/diseno/Pagina";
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
import { Indicador } from "@/modulos/inicio/Indicador";
import { usePermisos } from "@/sesion/permisos";
import { formatearEntero, formatearFecha, formatearMoneda } from "@/utilidades/formato";

type Dialogo = { tipo: "ver" | "constancia" | "no-ubicada"; detraccion: DetraccionSalida };

function columnas(
  gestiona: boolean,
  abrir: (d: Dialogo) => void,
): ColumnaTabla<DetraccionSalida>[] {
  return [
    {
      clave: "factura",
      titulo: "Factura",
      ancho: 150,
      celda: (d) => (
        <div>
          <Text size="sm" fw={600}>
            {d.numero_comprobante}
          </Text>
          <Text size="xs" c="dimmed">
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
      ancho: 130,
      celda: (d) => formatearMoneda(d.monto_detraccion, "PEN"),
    },
    {
      clave: "plazo",
      titulo: "Plazo",
      ancho: 170,
      visibleDesde: "md",
      celda: (d) =>
        d.plazo ? (
          <div>
            <Text size="sm" c={d.plazo.vencida ? "red" : undefined}>
              {formatearFecha(d.plazo.vencimiento)}
            </Text>
            <Text size="xs" c="dimmed">
              {d.plazo.obligado === "CLIENTE" ? "Deposita el cliente" : "Deposita GM"}
              {d.plazo.vencida ? ` · ${d.plazo.dias_atraso} días de atraso` : ""}
            </Text>
          </div>
        ) : (
          "—"
        ),
    },
    {
      clave: "estado",
      titulo: "Estado",
      ancho: 130,
      celda: (d) => {
        const estado = ESTADOS_DETRACCION[d.estado];
        return (
          <Group gap={4}>
            <Badge color={estado.color} variant="light" radius="sm">
              {estado.etiqueta}
            </Badge>
            {d.conciliada && (
              <Badge color="teal" variant="dot" radius="sm">
                En extracto
              </Badge>
            )}
          </Group>
        );
      },
    },
    {
      clave: "acciones",
      titulo: "",
      ancho: 56,
      celda: (d) => (
        <Menu position="bottom-end">
          <Menu.Target>
            <ActionIcon variant="subtle" aria-label={`Acciones de ${d.numero_comprobante}`}>
              <IconDots size={18} />
            </ActionIcon>
          </Menu.Target>
          <Menu.Dropdown>
            <Menu.Item
              leftSection={<IconEye size={16} />}
              onClick={() => abrir({ tipo: "ver", detraccion: d })}
            >
              Ver detalle
            </Menu.Item>
            {gestiona && d.estado !== "REGISTRADA" && d.estado !== "NO_APLICA" && (
              <Menu.Item
                leftSection={<IconFileCheck size={16} />}
                onClick={() => abrir({ tipo: "constancia", detraccion: d })}
              >
                Registrar constancia
              </Menu.Item>
            )}
            {gestiona && d.estado === "PENDIENTE" && (
              <Menu.Item
                leftSection={<IconSearchOff size={16} />}
                color="red"
                onClick={() => abrir({ tipo: "no-ubicada", detraccion: d })}
              >
                Marcar no ubicada
              </Menu.Item>
            )}
          </Menu.Dropdown>
        </Menu>
      ),
    },
  ];
}

function Resumen() {
  const consulta = useQuery(consultasDetracciones.resumen());
  const d = consulta.data;
  if (!d) {
    return null;
  }
  const pendientes = d.por_estado.find((e) => e.estado === "PENDIENTE");
  return (
    <SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }}>
      <Indicador
        titulo="Vencidas"
        valor={formatearEntero(d.vencidas)}
        detalle={`${formatearMoneda(d.monto_vencido, "PEN")} fuera de plazo`}
        icono={IconReceiptTax}
        color={d.vencidas > 0 ? "red" : "verde"}
      />
      <Indicador
        titulo="Por depositar"
        valor={formatearEntero(pendientes?.cantidad ?? 0)}
        detalle={formatearMoneda(pendientes?.monto ?? 0, "PEN")}
        icono={IconCalendarDue}
        color="orange"
      />
      <Indicador
        titulo="Autodetracciones"
        valor={formatearEntero(d.autodetracciones_requeridas)}
        detalle="El cliente pagó el 100 %: GM debe depositar."
        icono={IconFileCheck}
        color={d.autodetracciones_requeridas > 0 ? "orange" : "verde"}
      />
      <Indicador
        titulo="Sin extracto del BN"
        valor={formatearEntero(d.registradas_sin_extracto)}
        detalle="Constancias registradas aún no vistas en el extracto."
        icono={IconListDetails}
      />
    </SimpleGrid>
  );
}

/** Detracciones de las facturas: estado, plazo legal (días hábiles), constancias y alertas. */
export function PaginaDetracciones() {
  const { tiene } = usePermisos();
  const gestiona = tiene("detracciones:gestionar");
  const [dialogo, setDialogo] = useState<Dialogo | null>(null);
  const { filtros, desplazamiento, cambiar, irADesplazamiento } = useFiltrosUrl([
    "vista",
    "estado",
    "cliente",
    "desde",
    "hasta",
    "obligado",
    "todas",
  ] as const);
  const vista = filtros.vista || "todas";
  const lista = useQuery({
    ...consultasDetracciones.lista({
      estado: (filtros.estado || undefined) as EstadoDetraccion | undefined,
      idCliente: filtros.cliente ? Number(filtros.cliente) : undefined,
      desde: filtros.desde,
      hasta: filtros.hasta,
      desplazamiento,
    }),
    enabled: vista === "todas",
  });
  const vencimientos = useQuery({
    ...consultasDetracciones.vencimientos({
      soloVencidas: filtros.todas !== "si",
      obligado: filtros.obligado,
      desplazamiento,
    }),
    enabled: vista === "vencimientos",
  });
  const consulta = vista === "todas" ? lista : vencimientos;
  const cerrar = () => setDialogo(null);

  return (
    <Pagina
      titulo="Detracciones"
      descripcion="Sistema de pago de obligaciones tributarias (SPOT): plazos en días hábiles, constancias y autodetracciones."
    >
      <Resumen />
      <Tabs
        value={vista}
        onChange={(nueva) => cambiar({ vista: nueva === "todas" ? null : nueva })}
      >
        <Tabs.List>
          <Tabs.Tab value="todas">Todas</Tabs.Tab>
          <Tabs.Tab value="vencimientos">Vencimientos</Tabs.Tab>
        </Tabs.List>
      </Tabs>
      {vista === "todas" ? (
        <Group gap="sm" align="flex-end" wrap="wrap">
          <SegmentedControl
            value={filtros.estado}
            onChange={(estado) => cambiar({ estado })}
            data={[
              { value: "", label: "Todos" },
              { value: "PENDIENTE", label: "Por depositar" },
              { value: "REGISTRADA", label: "Registradas" },
              { value: "NO_UBICADA", label: "No ubicadas" },
              { value: "NO_APLICA", label: "No aplica" },
            ]}
            aria-label="Estado"
          />
          <SelectorCliente
            aria-label="Cliente"
            placeholder="Todos los clientes"
            soloActivos={false}
            value={filtros.cliente || null}
            onChange={(cliente) => cambiar({ cliente })}
            w={{ base: "100%", sm: 300 }}
          />
          <CampoFecha
            aria-label="Emitidas desde"
            placeholder="Desde"
            value={filtros.desde || null}
            onChange={(desde) => cambiar({ desde })}
            w={150}
          />
          <CampoFecha
            aria-label="Emitidas hasta"
            placeholder="Hasta"
            value={filtros.hasta || null}
            onChange={(hasta) => cambiar({ hasta })}
            w={150}
          />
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
        columnas={columnas(gestiona, setDialogo)}
        filas={consulta.data?.items}
        claveFila={(d) => d.id_detraccion}
        cargando={consulta.isPending}
        error={consulta.error}
        alReintentar={() => void consulta.refetch()}
        vacio={
          vista === "vencimientos"
            ? "No hay detracciones vencidas."
            : "No hay detracciones con estos filtros."
        }
        paginacion={
          consulta.data && {
            total: consulta.data.total,
            limite: TAMANO_PAGINA,
            desplazamiento,
            alCambiar: irADesplazamiento,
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
