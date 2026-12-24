import {
  ActionIcon,
  Anchor,
  Badge,
  Button,
  Group,
  Select,
  Stack,
  Text,
  Tooltip,
} from "@mantine/core";
import { IconArrowRight, IconBan, IconCheck, IconX } from "@tabler/icons-react";
import { useMutation, useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "react-router";
import { api, resultado } from "@/api/cliente";
import type { AjusteSalida } from "@/api/esquema";
import { SelectorCliente } from "@/diseno/campos";
import { DialogoMotivo } from "@/diseno/DialogoMotivo";
import { useFiltrosUrl } from "@/diseno/filtros";
import { notificarError, notificarExito } from "@/diseno/notificaciones";
import { Pagina } from "@/diseno/Pagina";
import { PestanasEstado } from "@/diseno/PestanasEstado";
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

const ESTADOS: readonly { valor: EstadoAjuste | "TODOS"; etiqueta: string }[] = [
  { valor: "PENDIENTE", etiqueta: "Por aprobar" },
  { valor: "APROBADA", etiqueta: "Aprobados" },
  { valor: "RECHAZADA", etiqueta: "Rechazados" },
  { valor: "ANULADA", etiqueta: "Anulados" },
  { valor: "TODOS", etiqueta: "Todos" },
];

/** Ajustes de saldo pendientes de aprobación y su historial. */
export function PaginaAjustes() {
  const permisos = usePermisos();
  const clienteConsultas = useQueryClient();
  const [accion, setAccion] = useState<Accion | null>(null);
  const { filtros, desplazamiento, limite, cambiar, cambiarLimite, irADesplazamiento } =
    useFiltrosUrl(["estado", "tipo", "cliente"] as const);
  const estado = (filtros.estado || "PENDIENTE") as EstadoAjuste | "TODOS";
  const base = {
    tipo: filtros.tipo,
    idCliente: filtros.cliente ? Number(filtros.cliente) : undefined,
  };
  const consulta = useQuery(
    consultasCobranzas.ajustes({
      ...base,
      estado: estado === "TODOS" ? undefined : estado,
      desplazamiento,
      limite,
    }),
  );
  // Contadores de las pestañas: una consulta mínima por estado, con los mismos filtros.
  const conteos = useQueries({
    queries: ESTADOS.map((e) =>
      consultasCobranzas.ajustes({
        ...base,
        estado: e.valor === "TODOS" ? undefined : e.valor,
        desplazamiento: 0,
        limite: 1,
      }),
    ),
  });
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
        <Anchor
          component={Link}
          to={`/cobranzas/facturas/${a.id_comprobante}`}
          fw={600}
          className="gm-numero"
        >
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
          {(a.estado === "PENDIENTE" || a.motivo_rechazo || a.motivo_anulacion || a.fecha) && (
            <Text size="xs" c="dimmed" mt={2}>
              {a.estado === "PENDIENTE"
                ? [a.solicitado_por, formatearFechaHora(a.solicitado_en)]
                    .filter(Boolean)
                    .join(" · ")
                : (a.motivo_rechazo ?? a.motivo_anulacion ?? formatearFecha(a.fecha))}
            </Text>
          )}
        </div>
      ),
    },
    {
      clave: "acciones",
      titulo: "Acciones",
      ancho: 104,
      celda: (a) => {
        const aprueba = a.estado === "PENDIENTE" && puedeAprobar(a, permisos);
        const anula = a.estado === "APROBADA" && puedeAprobar(a, permisos);
        if (!aprueba && !anula) {
          return null;
        }
        return (
          <Group gap={4} justify="flex-end" wrap="nowrap">
            {aprueba && (
              <>
                <Tooltip label="Aprobar: el saldo de la factura se actualiza">
                  <ActionIcon
                    variant="light"
                    color="verde"
                    aria-label={`Aprobar el ajuste de ${a.numero_comprobante}`}
                    loading={aprobar.isPending && aprobar.variables?.id_ajuste === a.id_ajuste}
                    onClick={() => aprobar.mutate(a)}
                  >
                    <IconCheck size={16} />
                  </ActionIcon>
                </Tooltip>
                <Tooltip label="Rechazar con un motivo">
                  <ActionIcon
                    variant="subtle"
                    color="red"
                    aria-label={`Rechazar el ajuste de ${a.numero_comprobante}`}
                    onClick={() => setAccion({ tipo: "rechazar", ajuste: a })}
                  >
                    <IconX size={16} />
                  </ActionIcon>
                </Tooltip>
              </>
            )}
            {anula && (
              <Tooltip label="Anular: el saldo vuelve a calcularse sin el ajuste">
                <ActionIcon
                  variant="subtle"
                  color="red"
                  aria-label={`Anular el ajuste de ${a.numero_comprobante}`}
                  onClick={() => setAccion({ tipo: "anular", ajuste: a })}
                >
                  <IconBan size={16} />
                </ActionIcon>
              </Tooltip>
            )}
          </Group>
        );
      },
    },
  ];

  return (
    <Pagina
      titulo="Ajustes de saldo"
      descripcion="Redondeos y diferencias: Contabilidad aprueba hasta S/ 5.00 o USD 2.00 acumulados por factura; montos mayores, Gerencia."
    >
      <Group gap="sm" align="flex-end" wrap="wrap">
        <PestanasEstado
          etiqueta="Estado del ajuste"
          valor={estado}
          alCambiar={(valor) => cambiar({ estado: valor === "PENDIENTE" ? null : valor })}
          opciones={ESTADOS.map((e, i) => ({ ...e, cantidad: conteos[i]?.data?.total }))}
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
          w={{ base: "100%", sm: 320 }}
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
          <Stack gap={6} align="center" py="md" maw={520} mx="auto">
            <Text fw={600}>
              {estado === "PENDIENTE"
                ? "No hay ajustes por aprobar."
                : "No hay ajustes con estos filtros."}
            </Text>
            <Text size="sm" c="dimmed" ta="center">
              Un ajuste cierra una diferencia mínima del saldo de una factura (redondeo, comisión
              bancaria o diferencia de cambio). Se solicita desde la cobranza de la factura y lo
              aprueba Contabilidad o Gerencia, según el monto.
            </Text>
            <Button
              component={Link}
              to="/cobranzas/facturas?tolerancia=solo"
              variant="light"
              size="xs"
              rightSection={<IconArrowRight size={14} />}
              mt={4}
            >
              Ver facturas en tolerancia
            </Button>
          </Stack>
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
