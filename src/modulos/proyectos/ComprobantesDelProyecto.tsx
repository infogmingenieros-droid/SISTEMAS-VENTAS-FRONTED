import {
  ActionIcon,
  Anchor,
  Badge,
  Group,
  Modal,
  Select,
  Skeleton,
  Text,
  Title,
  Tooltip,
  VisuallyHidden,
} from "@mantine/core";
import { IconEdit } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useNavigate } from "react-router";
import type { ComprobanteResumen, ProyectoDetalle } from "@/api/esquema";
import { ErrorDeCarga } from "@/diseno/ErrorDeCarga";
import { TAMANO_PAGINA } from "@/diseno/filtros";
import { type ColumnaTabla, TablaDatos } from "@/diseno/TablaDatos";
import { TextoRecortado } from "@/diseno/TextoRecortado";
import { DialogoDatosInternos } from "@/modulos/facturacion/AccionesComprobante";
import { consultasFacturacion } from "@/modulos/facturacion/consultas";
import { aplanarContratos } from "@/modulos/facturacion/FormularioFactura";
import { EstadoComprobante } from "@/modulos/facturacion/PaginaComprobantes";
import { nombreContrato } from "@/modulos/proyectos/consultas";
import { usePermisos } from "@/sesion/permisos";
import { formatearFecha, formatearMoneda } from "@/utilidades/formato";

export interface FiltroComprobantes {
  idContrato: number | null;
  desplazamiento: number;
}

/** Carga el comprobante y muestra sus datos internos (proyecto, contrato y observación). */
function Reasignar({ idComprobante, alCerrar }: { idComprobante: number; alCerrar: () => void }) {
  const navegar = useNavigate();
  const { tiene } = usePermisos();
  const consulta = useQuery(consultasFacturacion.comprobante(idComprobante));
  if (consulta.isPending) {
    return <Skeleton h={220} radius="md" />;
  }
  if (consulta.isError) {
    return <ErrorDeCarga error={consulta.error} alReintentar={() => void consulta.refetch()} />;
  }
  return (
    <DialogoDatosInternos
      comprobante={consulta.data}
      puedeCorregir={tiene("comprobantes:emitir")}
      alCorregir={() => navegar(`/comprobantes/${idComprobante}?accion=corregir`)}
      alCerrar={alCerrar}
    />
  );
}

/**
 * Facturas y notas de crédito del proyecto, con el contrato al que respalda cada factura.
 * Desde aquí se reasigna un comprobante a otro proyecto o contrato sin cambiar lo emitido.
 */
export function ComprobantesDelProyecto({
  proyecto,
  filtro,
  alCambiarFiltro,
}: {
  proyecto: ProyectoDetalle;
  filtro: FiltroComprobantes;
  alCambiarFiltro: (filtro: FiltroComprobantes) => void;
}) {
  const navegar = useNavigate();
  const { tiene } = usePermisos();
  const puedeReasignar = tiene("comprobantes:borrador") || tiene("comprobantes:emitir");
  const [reasignando, setReasignando] = useState<ComprobanteResumen | null>(null);
  const consulta = useQuery(
    consultasFacturacion.comprobantes({
      idProyecto: proyecto.id_proyecto,
      idContrato: filtro.idContrato ?? undefined,
      desplazamiento: filtro.desplazamiento,
    }),
  );
  const contratos = aplanarContratos(proyecto.contratos);
  const nombres = new Map(contratos.map((c) => [c.id_contrato, nombreContrato(c)]));
  const filtrado = contratos.find((c) => c.id_contrato === filtro.idContrato);
  const adendaSinFacturas =
    filtrado !== undefined && filtrado.tipo_contrato !== "PRINCIPAL" && filtrado.facturas === 0;

  const columnas: ColumnaTabla<ComprobanteResumen>[] = [
    {
      clave: "numero",
      titulo: "Número",
      ancho: 140,
      orden: (c) => c.correlativo,
      celda: (c) => (
        <Anchor
          component={Link}
          to={`/comprobantes/${c.id_comprobante}`}
          fw={600}
          style={{ whiteSpace: "nowrap" }}
        >
          {c.numero_comprobante}
        </Anchor>
      ),
    },
    {
      clave: "tipo",
      titulo: "Tipo",
      ancho: 90,
      celda: (c) =>
        c.codigo_sunat === "07" ? (
          <Tooltip label="Nota de crédito">
            <Badge variant="outline" color="orange" radius="sm">
              NC
            </Badge>
          </Tooltip>
        ) : (
          <Tooltip label="Factura">
            <Badge variant="outline" color="gray" radius="sm">
              FAC
            </Badge>
          </Tooltip>
        ),
    },
    {
      clave: "fecha",
      titulo: "Fecha",
      ancho: 110,
      numerica: true,
      orden: (c) => c.fecha_emision,
      celda: (c) => formatearFecha(c.fecha_emision),
    },
    {
      clave: "contrato",
      titulo: "Contrato",
      ancho: 220,
      celda: (c) =>
        c.id_contrato ? (
          <TextoRecortado texto={nombres.get(c.id_contrato) ?? `Contrato ${c.id_contrato}`} />
        ) : (
          <Text size="sm" c="dimmed">
            {c.codigo_sunat === "07" ? "—" : "Sin contrato"}
          </Text>
        ),
    },
    {
      clave: "descripcion",
      titulo: "Descripción",
      visibleDesde: "md",
      celda: (c) => <TextoRecortado texto={c.descripcion} vacio="Sin líneas registradas" />,
    },
    {
      clave: "total",
      titulo: "Total",
      numerica: true,
      ancho: 140,
      orden: (c) => (c.total === null ? null : Number(c.total)),
      celda: (c) => formatearMoneda(c.total, c.moneda),
    },
    {
      clave: "estado",
      titulo: "Cobranza",
      ancho: 150,
      celda: (c) =>
        c.codigo_sunat === "07" ? (
          <Text size="sm" c="dimmed">
            —
          </Text>
        ) : (
          <EstadoComprobante c={c} />
        ),
    },
    ...(puedeReasignar
      ? [
          {
            clave: "acciones",
            titulo: <VisuallyHidden>Acciones</VisuallyHidden>,
            ancho: 56,
            celda: (c: ComprobanteResumen) => (
              <Tooltip label="Datos internos / Reasignar">
                <ActionIcon
                  variant="subtle"
                  aria-label={`Datos internos de ${c.numero_comprobante}`}
                  onClick={() => setReasignando(c)}
                >
                  <IconEdit size={16} />
                </ActionIcon>
              </Tooltip>
            ),
          },
        ]
      : []),
  ];

  return (
    <>
      <Group justify="space-between" align="flex-end" gap="sm">
        <div>
          <Title order={3} fz="lg">
            Comprobantes del proyecto
          </Title>
          <Text size="xs" c="dimmed">
            Facturas y notas de crédito registradas; cada factura indica el contrato que respalda.
          </Text>
        </div>
        {contratos.length > 0 && (
          <Select
            aria-label="Contrato"
            placeholder="Todos los contratos"
            clearable
            data={contratos.map((c) => ({
              value: String(c.id_contrato),
              label: nombreContrato(c),
            }))}
            value={filtro.idContrato === null ? null : String(filtro.idContrato)}
            onChange={(valor) =>
              alCambiarFiltro({ idContrato: valor ? Number(valor) : null, desplazamiento: 0 })
            }
            w={{ base: "100%", sm: 340 }}
          />
        )}
      </Group>
      {filtro.idContrato !== null && (
        <Text size="xs" c="dimmed">
          Las notas de crédito no se vinculan a contratos: se descuentan de la factura que
          modifican.
        </Text>
      )}
      <TablaDatos
        etiqueta="Comprobantes del proyecto"
        columnas={columnas}
        filas={consulta.data?.items}
        claveFila={(c) => c.id_comprobante}
        cargando={consulta.isPending}
        error={consulta.error}
        alReintentar={() => void consulta.refetch()}
        alSeleccionar={(c) => navegar(`/comprobantes/${c.id_comprobante}`)}
        vacio={
          filtro.idContrato === null
            ? "El proyecto aún no tiene comprobantes registrados."
            : adendaSinFacturas
              ? "Esta adenda no tiene facturas propias: sus facturas se agrupan en el contrato principal."
              : "No hay facturas vinculadas a este contrato."
        }
        paginacion={
          consulta.data && {
            total: consulta.data.total,
            limite: TAMANO_PAGINA,
            desplazamiento: filtro.desplazamiento,
            alCambiar: (desplazamiento) => alCambiarFiltro({ ...filtro, desplazamiento }),
          }
        }
      />
      <Modal
        opened={reasignando !== null}
        onClose={() => setReasignando(null)}
        title={reasignando ? `Datos internos de ${reasignando.numero_comprobante}` : undefined}
        size="lg"
      >
        {reasignando && (
          <Reasignar
            idComprobante={reasignando.id_comprobante}
            alCerrar={() => setReasignando(null)}
          />
        )}
      </Modal>
    </>
  );
}
