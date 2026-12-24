import { Anchor, Badge, Button, Group, Modal, Text } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { IconPlus } from "@tabler/icons-react";
import { useQueries, useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router";
import type { DepositoSalida } from "@/api/esquema";
import { CampoFecha, SelectorCliente } from "@/diseno/campos";
import { CampoBusqueda, useFiltrosUrl } from "@/diseno/filtros";
import { notificarExito } from "@/diseno/notificaciones";
import { Pagina } from "@/diseno/Pagina";
import { PestanasEstado } from "@/diseno/PestanasEstado";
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
          {d.numero_operacion ? (
            <span className="gm-numero">Op. {d.numero_operacion}</span>
          ) : (
            <Text span size="xs" c="dimmed" fs="italic">
              Sin n.º de operación
            </Text>
          )}
          {d.canal && ` · ${etiqueta(CANALES, d.canal)}`}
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

type Aplicacion = "SIN_APLICAR" | "PARCIAL" | "APLICADO";

const APLICACIONES: readonly { valor: Aplicacion | ""; etiqueta: string }[] = [
  { valor: "", etiqueta: "Todos" },
  { valor: "SIN_APLICAR", etiqueta: "Sin aplicar" },
  { valor: "PARCIAL", etiqueta: "En parte" },
  { valor: "APLICADO", etiqueta: "Aplicados" },
];

/** Depósitos bancarios recibidos y su aplicación a facturas. */
export function PaginaDepositos() {
  const { tiene } = usePermisos();
  const navegar = useNavigate();
  const [nuevoAbierto, nuevo] = useDisclosure(false);
  const { filtros, desplazamiento, limite, cambiar, cambiarLimite, irADesplazamiento } =
    useFiltrosUrl(["aplicacion", "cliente", "operacion", "desde", "hasta", "anulados"] as const);
  const anulados = filtros.anulados === "si";
  // Filtros comunes a la lista y a los contadores de las pestañas.
  const base = {
    idCliente: filtros.cliente ? Number(filtros.cliente) : undefined,
    numeroOperacion: filtros.operacion,
    desde: filtros.desde,
    hasta: filtros.hasta,
  };
  const aplicacion = (anulados ? "" : filtros.aplicacion) as Aplicacion | "";
  const consulta = useQuery(
    consultasCobranzas.depositos({
      ...base,
      aplicacion: aplicacion || undefined,
      estado: anulados ? "ANULADO" : "VIGENTE",
      desplazamiento,
      limite,
    }),
  );
  // Contadores: una consulta mínima (limite 1) por pestaña, con los mismos filtros.
  const conteos = useQueries({
    queries: [...APLICACIONES.map((a) => a.valor), "ANULADO" as const].map((clave) =>
      consultasCobranzas.depositos({
        ...base,
        aplicacion: clave === "" || clave === "ANULADO" ? undefined : clave,
        estado: clave === "ANULADO" ? "ANULADO" : "VIGENTE",
        desplazamiento: 0,
        limite: 1,
      }),
    ),
  });
  const cantidad = (indice: number) => conteos[indice]?.data?.total;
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
      <Group gap="sm" wrap="wrap">
        <PestanasEstado
          etiqueta="Aplicación"
          valor={aplicacion}
          alCambiar={(valor) => cambiar({ aplicacion: valor })}
          disabled={anulados}
          opciones={APLICACIONES.map((a, i) => ({ ...a, cantidad: cantidad(i) }))}
        />
        <PestanasEstado
          etiqueta="Vigencia"
          valor={anulados ? "si" : "no"}
          alCambiar={(valor) =>
            cambiar({ anulados: valor === "si" ? "si" : null, aplicacion: null })
          }
          opciones={[
            { valor: "no", etiqueta: "Vigentes", cantidad: cantidad(0) },
            { valor: "si", etiqueta: "Anulados", cantidad: cantidad(APLICACIONES.length) },
          ]}
        />
      </Group>
      <Group gap="sm" wrap="wrap">
        <CampoBusqueda
          valor={filtros.operacion}
          alCambiar={(operacion) => cambiar({ operacion })}
          placeholder="N.° de operación"
          aria-label="Número de operación"
          w={190}
        />
        <SelectorCliente
          aria-label="Cliente"
          placeholder="Todos los clientes"
          soloActivos={false}
          value={filtros.cliente || null}
          onChange={(cliente) => cambiar({ cliente })}
          w={{ base: "100%", sm: 320 }}
        />
        <CampoFecha
          aria-label="Abonados desde"
          placeholder="Abonados desde"
          value={filtros.desde || null}
          onChange={(desde) => cambiar({ desde })}
          w={160}
        />
        <CampoFecha
          aria-label="Abonados hasta"
          placeholder="Abonados hasta"
          value={filtros.hasta || null}
          onChange={(hasta) => cambiar({ hasta })}
          w={160}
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
        alSeleccionar={(d) => navegar(`/cobranzas/depositos/${d.id_deposito}`)}
        vacio={
          anulados
            ? "No hay depósitos anulados con estos filtros."
            : "No hay depósitos que coincidan con los filtros."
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
