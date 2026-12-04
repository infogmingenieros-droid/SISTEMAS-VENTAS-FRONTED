import {
  ActionIcon,
  Anchor,
  Badge,
  Group,
  Menu,
  SegmentedControl,
  Select,
  Text,
} from "@mantine/core";
import { IconBan, IconCheck, IconDots, IconX } from "@tabler/icons-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "react-router";
import { api, resultado } from "@/api/cliente";
import type { AjusteSalida } from "@/api/esquema";
import { SelectorCliente } from "@/diseno/campos";
import { DialogoMotivo } from "@/diseno/DialogoMotivo";
import { TAMANO_PAGINA, useFiltrosUrl } from "@/diseno/filtros";
import { notificarError, notificarExito } from "@/diseno/notificaciones";
import { Pagina } from "@/diseno/Pagina";
import { type ColumnaTabla, TablaDatos } from "@/diseno/TablaDatos";
import { TextoRecortado } from "@/diseno/TextoRecortado";
import {
  consultasCobranzas,
  ESTADOS_AJUSTE,
  type EstadoAjuste,
  etiqueta,
  TIPOS_AJUSTE,
} from "@/modulos/cobranzas/consultas";
import { type Permisos, usePermisos } from "@/sesion/permisos";
import { formatearFecha, formatearFechaHora, formatearMoneda } from "@/utilidades/formato";

/** Contabilidad aprueba hasta el límite de tolerancia acumulada; lo que lo supera, Gerencia. */
export function puedeAprobar(
  ajuste: Pick<AjusteSalida, "nivel_aprobacion">,
  permisos: Permisos,
): boolean {
  return ajuste.nivel_aprobacion === "GERENCIA"
    ? permisos.tiene("ajustes:aprobar_mayor")
    : permisos.tieneAlguno(["ajustes:aprobar_menor", "ajustes:aprobar_mayor"]);
}

type Accion = { tipo: "rechazar" | "anular"; ajuste: AjusteSalida };

/** Ajustes de saldo pendientes de aprobación y su historial. */
export function PaginaAjustes() {
  const permisos = usePermisos();
  const clienteConsultas = useQueryClient();
  const [accion, setAccion] = useState<Accion | null>(null);
  const { filtros, desplazamiento, cambiar, irADesplazamiento } = useFiltrosUrl([
    "estado",
    "tipo",
    "cliente",
  ] as const);
  const estado = (filtros.estado || "PENDIENTE") as EstadoAjuste | "TODOS";
  const consulta = useQuery(
    consultasCobranzas.ajustes({
      estado: estado === "TODOS" ? undefined : estado,
      tipo: filtros.tipo,
      idCliente: filtros.cliente ? Number(filtros.cliente) : undefined,
      desplazamiento,
    }),
  );
  const aprobar = useMutation({
    mutationFn: (ajuste: AjusteSalida) =>
      resultado(
        api.POST("/api/v1/cobranzas/ajustes/{id_ajuste}/aprobar", {
          params: { path: { id_ajuste: ajuste.id_ajuste } },
        }),
      ),
    onSuccess: async (ajuste) => {
      await clienteConsultas.invalidateQueries({ queryKey: ["cobranzas"] });
      notificarExito(
        `El ajuste de ${ajuste.numero_comprobante} quedó aprobado y el saldo se actualizó.`,
      );
    },
    onError: (error) => notificarError(error),
  });

  const columnas: ColumnaTabla<AjusteSalida>[] = [
    {
      clave: "factura",
      titulo: "Factura",
      ancho: 150,
      celda: (a) => (
        <Anchor component={Link} to={`/cobranzas/facturas/${a.id_comprobante}`} fw={600}>
          {a.numero_comprobante}
        </Anchor>
      ),
    },
    {
      clave: "cliente",
      titulo: "Cliente",
      celda: (a) => <TextoRecortado texto={a.cliente_razon_social} lineas={1} />,
    },
    {
      clave: "tipo",
      titulo: "Tipo",
      ancho: 170,
      celda: (a) => (
        <div>
          <Text size="sm">{etiqueta(TIPOS_AJUSTE, a.tipo)}</Text>
          <Text size="xs" c="dimmed">
            {a.naturaleza === "FALTANTE" ? "Reduce el saldo" : "Aumenta el saldo"}
          </Text>
        </div>
      ),
    },
    {
      clave: "monto",
      titulo: "Monto",
      numerica: true,
      ancho: 120,
      celda: (a) => formatearMoneda(a.monto, a.moneda),
    },
    {
      clave: "nivel",
      titulo: "Aprueba",
      ancho: 120,
      visibleDesde: "md",
      celda: (a) => (a.nivel_aprobacion === "GERENCIA" ? "Gerencia" : "Contabilidad"),
    },
    {
      clave: "estado",
      titulo: "Estado",
      ancho: 190,
      celda: (a) => (
        <div>
          <Badge color={ESTADOS_AJUSTE[a.estado].color} variant="light" radius="sm">
            {ESTADOS_AJUSTE[a.estado].etiqueta}
          </Badge>
          <Text size="xs" c="dimmed" mt={2}>
            {a.estado === "PENDIENTE"
              ? `${a.solicitado_por ?? ""} · ${formatearFechaHora(a.solicitado_en)}`
              : (a.motivo_rechazo ?? a.motivo_anulacion ?? formatearFecha(a.fecha))}
          </Text>
        </div>
      ),
    },
    {
      clave: "acciones",
      titulo: "",
      ancho: 56,
      celda: (a) => {
        const aprueba = a.estado === "PENDIENTE" && puedeAprobar(a, permisos);
        const anula = a.estado === "APROBADA" && puedeAprobar(a, permisos);
        if (!aprueba && !anula) {
          return null;
        }
        return (
          <Menu position="bottom-end">
            <Menu.Target>
              <ActionIcon
                variant="subtle"
                aria-label={`Acciones del ajuste de ${a.numero_comprobante}`}
              >
                <IconDots size={18} />
              </ActionIcon>
            </Menu.Target>
            <Menu.Dropdown>
              {aprueba && (
                <>
                  <Menu.Item
                    leftSection={<IconCheck size={16} />}
                    onClick={() => aprobar.mutate(a)}
                  >
                    Aprobar
                  </Menu.Item>
                  <Menu.Item
                    color="red"
                    leftSection={<IconX size={16} />}
                    onClick={() => setAccion({ tipo: "rechazar", ajuste: a })}
                  >
                    Rechazar
                  </Menu.Item>
                </>
              )}
              {anula && (
                <Menu.Item
                  color="red"
                  leftSection={<IconBan size={16} />}
                  onClick={() => setAccion({ tipo: "anular", ajuste: a })}
                >
                  Anular
                </Menu.Item>
              )}
            </Menu.Dropdown>
          </Menu>
        );
      },
    },
  ];

  return (
    <Pagina
      titulo="Ajustes de saldo"
      descripcion="Redondeos y diferencias: Contabilidad aprueba hasta S/ 5.00 o US$ 2.00 acumulados por factura; montos mayores, Gerencia."
    >
      <Group gap="sm" align="flex-end" wrap="wrap">
        <SegmentedControl
          value={estado}
          onChange={(valor) => cambiar({ estado: valor === "PENDIENTE" ? null : valor })}
          data={[
            { value: "PENDIENTE", label: "Por aprobar" },
            { value: "APROBADA", label: "Aprobados" },
            { value: "RECHAZADA", label: "Rechazados" },
            { value: "ANULADA", label: "Anulados" },
            { value: "TODOS", label: "Todos" },
          ]}
          aria-label="Estado del ajuste"
        />
        <Select
          aria-label="Tipo"
          placeholder="Todos los tipos"
          clearable
          data={TIPOS_AJUSTE}
          value={filtros.tipo || null}
          onChange={(tipo) => cambiar({ tipo })}
          w={200}
        />
        <SelectorCliente
          aria-label="Cliente"
          placeholder="Todos los clientes"
          soloActivos={false}
          value={filtros.cliente || null}
          onChange={(cliente) => cambiar({ cliente })}
          w={{ base: "100%", sm: 280 }}
        />
      </Group>
      <TablaDatos
        etiqueta="Ajustes"
        columnas={columnas}
        filas={consulta.data?.items}
        claveFila={(a) => a.id_ajuste}
        cargando={consulta.isPending}
        error={consulta.error}
        alReintentar={() => void consulta.refetch()}
        vacio={
          estado === "PENDIENTE"
            ? "No hay ajustes por aprobar."
            : "No hay ajustes con estos filtros."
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
      <DialogoMotivo
        abierto={accion !== null}
        titulo={accion?.tipo === "rechazar" ? "Rechazar ajuste" : "Anular ajuste"}
        descripcion={
          accion?.tipo === "anular"
            ? "El saldo de la factura vuelve a calcularse sin este ajuste."
            : undefined
        }
        etiquetaBoton={accion?.tipo === "rechazar" ? "Rechazar" : "Anular"}
        alCerrar={() => setAccion(null)}
        alConfirmar={async (motivo) => {
          if (accion) {
            const ruta =
              accion.tipo === "rechazar"
                ? "/api/v1/cobranzas/ajustes/{id_ajuste}/rechazar"
                : "/api/v1/cobranzas/ajustes/{id_ajuste}/anular";
            await resultado(
              api.POST(ruta, {
                params: { path: { id_ajuste: accion.ajuste.id_ajuste } },
                body: { motivo },
              }),
            );
            await clienteConsultas.invalidateQueries({ queryKey: ["cobranzas"] });
            notificarExito(
              accion.tipo === "rechazar"
                ? "El ajuste quedó rechazado."
                : "El ajuste quedó anulado.",
            );
          }
        }}
      />
    </Pagina>
  );
}
