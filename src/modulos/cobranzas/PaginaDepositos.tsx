import { Anchor, Badge, Button, Group, Modal, SegmentedControl, Text } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { IconPlus } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router";
import type { DepositoSalida } from "@/api/esquema";
import { CampoFecha, SelectorCliente } from "@/diseno/campos";
import { CampoBusqueda, TAMANO_PAGINA, useFiltrosUrl } from "@/diseno/filtros";
import { notificarExito } from "@/diseno/notificaciones";
import { Pagina } from "@/diseno/Pagina";
import { type ColumnaTabla, TablaDatos } from "@/diseno/TablaDatos";
import {
  CANALES,
  consultasCobranzas,
  ESTADOS_APLICACION,
  etiqueta,
} from "@/modulos/cobranzas/consultas";
import { FormularioDeposito } from "@/modulos/cobranzas/FormularioDeposito";
import { usePermisos } from "@/sesion/permisos";
import { formatearFecha, formatearMoneda } from "@/utilidades/formato";

const COLUMNAS: ColumnaTabla<DepositoSalida>[] = [
  {
    clave: "fecha",
    titulo: "Abono",
    ancho: 120,
    celda: (d) => (
      <Anchor component={Link} to={`/cobranzas/depositos/${d.id_deposito}`} fw={600}>
        {formatearFecha(d.fecha_abono)}
      </Anchor>
    ),
  },
  {
    clave: "banco",
    titulo: "Banco y operación",
    celda: (d) => (
      <div>
        <Text size="sm">{d.banco}</Text>
        <Text size="xs" c="dimmed">
          Op. {d.numero_operacion ?? "—"} · {etiqueta(CANALES, d.canal)}
        </Text>
      </div>
    ),
  },
  {
    clave: "monto",
    titulo: "Monto",
    numerica: true,
    ancho: 140,
    celda: (d) => formatearMoneda(d.monto, d.moneda),
  },
  {
    clave: "disponible",
    titulo: "Sin aplicar",
    numerica: true,
    ancho: 140,
    visibleDesde: "md",
    celda: (d) => formatearMoneda(d.disponible, d.moneda),
  },
  {
    clave: "estado",
    titulo: "Estado",
    ancho: 210,
    celda: (d) =>
      d.estado === "ANULADO" ? (
        <Badge color="gray" variant="light" radius="sm">
          Anulado
        </Badge>
      ) : (
        <Group gap={4}>
          <Badge color={ESTADOS_APLICACION[d.estado_aplicacion]?.color} variant="light" radius="sm">
            {ESTADOS_APLICACION[d.estado_aplicacion]?.etiqueta}
          </Badge>
          {d.conciliado && (
            <Badge color="teal" variant="dot" radius="sm">
              Conciliado
            </Badge>
          )}
        </Group>
      ),
  },
];

/** Depósitos bancarios recibidos y su aplicación a facturas. */
export function PaginaDepositos() {
  const { tiene } = usePermisos();
  const navegar = useNavigate();
  const [nuevoAbierto, nuevo] = useDisclosure(false);
  const { filtros, desplazamiento, cambiar, irADesplazamiento } = useFiltrosUrl([
    "aplicacion",
    "cliente",
    "operacion",
    "desde",
    "hasta",
    "anulados",
  ] as const);
  const consulta = useQuery(
    consultasCobranzas.depositos({
      aplicacion: (filtros.aplicacion || undefined) as
        | "SIN_APLICAR"
        | "PARCIAL"
        | "APLICADO"
        | undefined,
      idCliente: filtros.cliente ? Number(filtros.cliente) : undefined,
      numeroOperacion: filtros.operacion,
      desde: filtros.desde,
      hasta: filtros.hasta,
      estado: filtros.anulados === "si" ? "ANULADO" : "VIGENTE",
      desplazamiento,
    }),
  );
  return (
    <Pagina
      titulo="Depósitos"
      descripcion="Abonos en las cuentas de GM y su aplicación a las facturas de cada cliente."
      acciones={
        tiene("cobranzas:registrar") && (
          <Button leftSection={<IconPlus size={18} />} onClick={nuevo.open}>
            Registrar depósito
          </Button>
        )
      }
    >
      <Group gap="sm" align="flex-end" wrap="wrap">
        <SegmentedControl
          value={filtros.aplicacion}
          onChange={(aplicacion) => cambiar({ aplicacion })}
          data={[
            { value: "", label: "Todos" },
            { value: "SIN_APLICAR", label: "Sin aplicar" },
            { value: "PARCIAL", label: "En parte" },
            { value: "APLICADO", label: "Aplicados" },
          ]}
          aria-label="Aplicación"
        />
        <CampoBusqueda
          valor={filtros.operacion}
          alCambiar={(operacion) => cambiar({ operacion })}
          placeholder="N.° de operación"
          aria-label="Número de operación"
          w={180}
        />
        <SelectorCliente
          aria-label="Cliente"
          placeholder="Todos los clientes"
          soloActivos={false}
          value={filtros.cliente || null}
          onChange={(cliente) => cambiar({ cliente })}
          w={{ base: "100%", sm: 280 }}
        />
        <CampoFecha
          aria-label="Desde"
          placeholder="Desde"
          value={filtros.desde || null}
          onChange={(desde) => cambiar({ desde })}
          w={140}
        />
        <CampoFecha
          aria-label="Hasta"
          placeholder="Hasta"
          value={filtros.hasta || null}
          onChange={(hasta) => cambiar({ hasta })}
          w={140}
        />
        <SegmentedControl
          value={filtros.anulados || "no"}
          onChange={(valor) => cambiar({ anulados: valor === "si" ? "si" : null })}
          data={[
            { value: "no", label: "Vigentes" },
            { value: "si", label: "Anulados" },
          ]}
          aria-label="Vigencia"
        />
      </Group>
      <TablaDatos
        etiqueta="Depósitos"
        columnas={COLUMNAS}
        filas={consulta.data?.items}
        claveFila={(d) => d.id_deposito}
        cargando={consulta.isPending}
        error={consulta.error}
        alReintentar={() => void consulta.refetch()}
        paginacion={
          consulta.data && {
            total: consulta.data.total,
            limite: TAMANO_PAGINA,
            desplazamiento,
            alCambiar: irADesplazamiento,
          }
        }
      />
      <Modal opened={nuevoAbierto} onClose={nuevo.close} title="Registrar depósito" size="xl">
        <FormularioDeposito
          alCancelar={nuevo.close}
          alGuardar={(deposito) => {
            nuevo.close();
            notificarExito("El depósito quedó registrado.", "Depósito registrado");
            navegar(`/cobranzas/depositos/${deposito.id_deposito}`);
          }}
        />
      </Modal>
    </Pagina>
  );
}
