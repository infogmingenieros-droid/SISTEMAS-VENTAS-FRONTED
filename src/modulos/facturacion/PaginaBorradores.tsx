import {
  Anchor,
  Badge,
  Button,
  Group,
  SegmentedControl,
  Stack,
  Text,
  ThemeIcon,
  Tooltip,
  VisuallyHidden,
} from "@mantine/core";
import {
  IconArrowRight,
  IconEdit,
  IconFileCheck,
  IconFilePlus,
  IconFileText,
  IconReceiptRefund,
  IconTrash,
} from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "react-router";
import type { BorradorResumen } from "@/api/esquema";
import { SelectorCliente } from "@/diseno/campos";
import { useFiltrosUrl } from "@/diseno/filtros";
import { Pagina } from "@/diseno/Pagina";
import { PestanasEstado } from "@/diseno/PestanasEstado";
import { type ColumnaTabla, TablaDatos } from "@/diseno/TablaDatos";
import {
  consultasFacturacion,
  ESTADOS_BORRADOR,
  type EstadoBorrador,
  type TipoBorrador,
} from "@/modulos/facturacion/consultas";
import { DialogoBorrador } from "@/modulos/facturacion/DialogosBorrador";
import { usePermisos } from "@/sesion/permisos";
import { formatearFechaHora, formatearMoneda } from "@/utilidades/formato";

type Pestana = EstadoBorrador | "TODOS";

const PESTANAS: readonly { valor: Pestana; etiqueta: string }[] = [
  { valor: "BORRADOR", etiqueta: "Por emitir" },
  { valor: "EMITIDO", etiqueta: "Emitidos" },
  { valor: "DESCARTADO", etiqueta: "Descartados" },
  { valor: "TODOS", etiqueta: "Todos" },
];

const VACIOS: Record<Pestana, string> = {
  BORRADOR: "No hay comprobantes por emitir",
  EMITIDO: "Aún no hay borradores emitidos con estos filtros",
  DESCARTADO: "No hay borradores descartados con estos filtros",
  TODOS: "No hay borradores con estos filtros",
};

/** Botones para empezar un comprobante (cabecera y estado vacío). */
function BotonesNuevo({ tamano = "sm" }: { tamano?: "sm" | "md" }) {
  return (
    <>
      <Button
        variant="default"
        size={tamano}
        leftSection={<IconReceiptRefund size={18} />}
        component={Link}
        to="/borradores/nuevo?tipo=NOTA_CREDITO"
      >
        Nota de crédito
      </Button>
      <Button
        size={tamano}
        leftSection={<IconFilePlus size={18} />}
        component={Link}
        to="/borradores/nuevo?tipo=FACTURA"
      >
        Nueva factura
      </Button>
    </>
  );
}

function EstadoVacio({ pestana, puedeCrear }: { pestana: Pestana; puedeCrear: boolean }) {
  return (
    <Stack align="center" gap="xs" py="xl">
      <ThemeIcon size={52} radius="xl" variant="light" color="gray">
        <IconFileText size={26} stroke={1.5} />
      </ThemeIcon>
      <Text fw={600}>{VACIOS[pestana]}</Text>
      <Text size="sm" c="dimmed" ta="center" maw={440}>
        Prepare una factura o una nota de crédito: queda como borrador para revisarla y, al
        emitirla, pasa al registro oficial de Comprobantes.
      </Text>
      {puedeCrear && pestana !== "DESCARTADO" && (
        <Group gap="sm" mt="xs">
          <BotonesNuevo />
        </Group>
      )}
    </Stack>
  );
}

/** Comprobantes en preparación: Ventas los arma y Contabilidad los emite. */
export function PaginaBorradores() {
  const { tiene } = usePermisos();
  const [dialogo, setDialogo] = useState<{
    accion: "emitir" | "descartar";
    id: number;
  } | null>(null);
  const { filtros, desplazamiento, limite, cambiar, cambiarLimite, irADesplazamiento } =
    useFiltrosUrl(["estado", "tipo", "cliente"] as const);
  const pestana = (filtros.estado || "BORRADOR") as Pestana;
  const comunes = {
    tipo: (filtros.tipo || undefined) as TipoBorrador | undefined,
    idCliente: filtros.cliente ? Number(filtros.cliente) : undefined,
  };
  const consulta = useQuery(
    consultasFacturacion.borradores({
      ...comunes,
      estado: pestana === "TODOS" ? undefined : pestana,
      desplazamiento,
      limite,
    }),
  );
  const porEmitir = useQuery(
    consultasFacturacion.conteoBorradores({ ...comunes, estado: "BORRADOR" }),
  );
  const emitidos = useQuery(
    consultasFacturacion.conteoBorradores({ ...comunes, estado: "EMITIDO" }),
  );
  const descartados = useQuery(
    consultasFacturacion.conteoBorradores({ ...comunes, estado: "DESCARTADO" }),
  );
  const todos = useQuery(consultasFacturacion.conteoBorradores(comunes));
  const conteos: Record<Pestana, number | undefined> = {
    BORRADOR: porEmitir.data,
    EMITIDO: emitidos.data,
    DESCARTADO: descartados.data,
    TODOS: todos.data,
  };
  const puedeCrear = tiene("comprobantes:borrador");
  const puedeEmitir = tiene("comprobantes:emitir");

  const columnas: ColumnaTabla<BorradorResumen>[] = [
    {
      clave: "borrador",
      titulo: "Borrador",
      ancho: 110,
      orden: (b) => b.id_borrador,
      celda: (b) => (
        <Anchor component={Link} to={`/borradores/${b.id_borrador}`} fw={600} className="gm-numero">
          N.° {b.id_borrador}
        </Anchor>
      ),
    },
    {
      clave: "tipo",
      titulo: "Tipo",
      ancho: 160,
      celda: (b) => (
        <Stack gap={4} align="flex-start">
          <Text size="sm">{b.tipo === "FACTURA" ? "Factura" : "Nota de crédito"}</Text>
          {b.correccion_de && (
            <Badge variant="light" radius="sm" color="yellow" size="sm">
              Corrige {b.correccion_de}
            </Badge>
          )}
        </Stack>
      ),
    },
    {
      clave: "cliente",
      titulo: "Cliente",
      orden: (b) => b.cliente.nombre_empresa,
      celda: (b) => (
        <div>
          <Text size="sm">{b.cliente.nombre_empresa}</Text>
          <Text size="xs" c="dimmed" className="gm-numero">
            RUC {b.cliente.nro_documento}
          </Text>
        </div>
      ),
    },
    {
      clave: "total",
      titulo: "Total estimado",
      numerica: true,
      ancho: 150,
      orden: (b) => Number(b.total_estimado),
      celda: (b) => formatearMoneda(b.total_estimado, b.moneda),
    },
    {
      clave: "estado",
      titulo: "Estado",
      ancho: 120,
      celda: (b) => (
        <Badge color={ESTADOS_BORRADOR[b.estado].color} variant="light" radius="sm">
          {ESTADOS_BORRADOR[b.estado].etiqueta}
        </Badge>
      ),
    },
    {
      clave: "creado",
      titulo: "Creado",
      visibleDesde: "lg",
      ancho: 160,
      orden: (b) => b.creado_en,
      celda: (b) => formatearFechaHora(b.creado_en),
    },
    {
      clave: "acciones",
      titulo: <VisuallyHidden>Acciones</VisuallyHidden>,
      ancho: 250,
      celda: (b) =>
        b.estado === "BORRADOR" ? (
          <Group gap={4} wrap="nowrap" justify="flex-end">
            <Button
              variant="subtle"
              size="compact-sm"
              leftSection={<IconEdit size={14} />}
              component={Link}
              to={`/borradores/${b.id_borrador}`}
              aria-label={`${puedeCrear ? "Editar" : "Ver"} el borrador ${b.id_borrador}`}
            >
              {puedeCrear ? "Editar" : "Ver"}
            </Button>
            {puedeEmitir && (
              <Button
                variant="light"
                size="compact-sm"
                leftSection={<IconFileCheck size={14} />}
                onClick={() => setDialogo({ accion: "emitir", id: b.id_borrador })}
                aria-label={`Emitir el borrador ${b.id_borrador}`}
              >
                Emitir
              </Button>
            )}
            {puedeCrear && (
              <Tooltip label="Descartar">
                <Button
                  variant="subtle"
                  color="red"
                  size="compact-sm"
                  px={6}
                  onClick={() => setDialogo({ accion: "descartar", id: b.id_borrador })}
                  aria-label={`Descartar el borrador ${b.id_borrador}`}
                >
                  <IconTrash size={16} />
                </Button>
              </Tooltip>
            )}
          </Group>
        ) : b.estado === "EMITIDO" && b.id_comprobante ? (
          <Group justify="flex-end">
            <Anchor
              component={Link}
              to={`/comprobantes/${b.id_comprobante}`}
              size="sm"
              fw={600}
              style={{ display: "inline-flex", alignItems: "center", gap: 4 }}
            >
              Ver comprobante <IconArrowRight size={14} aria-hidden />
            </Anchor>
          </Group>
        ) : null,
    },
  ];

  return (
    <Pagina
      titulo="Emisión"
      descripcion="Preparación y emisión de facturas y notas de crédito."
      acciones={puedeCrear && <BotonesNuevo />}
    >
      <Group gap="sm" align="flex-end" wrap="wrap">
        <PestanasEstado
          etiqueta="Estado"
          valor={pestana}
          alCambiar={(valor) => cambiar({ estado: valor === "BORRADOR" ? null : valor })}
          opciones={PESTANAS.map((p) => ({ ...p, cantidad: conteos[p.valor] }))}
        />
        <SegmentedControl
          value={filtros.tipo}
          onChange={(tipo) => cambiar({ tipo })}
          data={[
            { value: "", label: "Ambos tipos" },
            { value: "FACTURA", label: "Facturas" },
            { value: "NOTA_CREDITO", label: "Notas de crédito" },
          ]}
          aria-label="Tipo"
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
        etiqueta="Borradores"
        columnas={columnas}
        filas={consulta.data?.items}
        claveFila={(b) => b.id_borrador}
        cargando={consulta.isPending}
        error={consulta.error}
        alReintentar={() => void consulta.refetch()}
        vacio={<EstadoVacio pestana={pestana} puedeCrear={puedeCrear} />}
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
      <DialogoBorrador
        accion={dialogo?.accion ?? null}
        idBorrador={dialogo?.id ?? null}
        alCerrar={() => setDialogo(null)}
      />
    </Pagina>
  );
}
