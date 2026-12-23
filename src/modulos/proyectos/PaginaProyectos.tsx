import { Anchor, Button, Group, Modal, Text } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { IconPlus, IconSearch } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router";
import type { ProyectoResumen } from "@/api/esquema";
import { SelectorCliente, SelectorLineaServicio } from "@/diseno/campos";
import { CampoBusqueda, useFiltrosUrl } from "@/diseno/filtros";
import { InsigniaLinea } from "@/diseno/lineas";
import { notificarExito } from "@/diseno/notificaciones";
import { Pagina } from "@/diseno/Pagina";
import { type ColumnaTabla, TablaDatos } from "@/diseno/TablaDatos";
import { TextoRecortado } from "@/diseno/TextoRecortado";
import { consultasProyectos } from "@/modulos/proyectos/consultas";
import { FormularioProyecto } from "@/modulos/proyectos/FormularioProyecto";
import { usePermisos } from "@/sesion/permisos";

const COLUMNAS: ColumnaTabla<ProyectoResumen>[] = [
  {
    clave: "proyecto",
    titulo: "Proyecto",
    orden: (p) => p.nombre,
    celda: (p) => (
      <Anchor component={Link} to={`/proyectos/${p.id_proyecto}`} fw={600} lineClamp={2}>
        {p.nombre}
      </Anchor>
    ),
  },
  {
    clave: "linea",
    titulo: "Línea de servicio",
    ancho: 240,
    visibleDesde: "md",
    orden: (p) => p.linea_servicio?.nombre,
    celda: (p) =>
      p.linea_servicio ? (
        <InsigniaLinea linea={p.linea_servicio} />
      ) : (
        <Text size="sm" c="dimmed">
          Sin clasificar
        </Text>
      ),
  },
  {
    clave: "clientes",
    titulo: "Clientes",
    ancho: 280,
    celda: (p) => (
      <TextoRecortado texto={p.clientes.map((c) => c.nombre_empresa).join(" · ")} lineas={2} />
    ),
  },
];

export function PaginaProyectos() {
  const { tiene } = usePermisos();
  const navegar = useNavigate();
  const [nuevoAbierto, nuevo] = useDisclosure(false);
  const { filtros, desplazamiento, limite, cambiar, irADesplazamiento, cambiarLimite } =
    useFiltrosUrl(["texto", "cliente", "linea"] as const);
  const consulta = useQuery(
    consultasProyectos.lista({
      texto: filtros.texto,
      idCliente: filtros.cliente ? Number(filtros.cliente) : undefined,
      idLinea: filtros.linea ? Number(filtros.linea) : undefined,
      desplazamiento,
      limite,
    }),
  );

  return (
    <Pagina
      titulo="Proyectos y contratos"
      descripcion="Cada proyecto con sus clientes, ámbito, contratos, adendas y documentos de respaldo."
      acciones={
        tiene("proyectos:escribir") && (
          <Button leftSection={<IconPlus size={18} />} onClick={nuevo.open}>
            Nuevo proyecto
          </Button>
        )
      }
    >
      <Group gap="sm" align="flex-end" wrap="wrap">
        <CampoBusqueda
          valor={filtros.texto}
          alCambiar={(texto) => cambiar({ texto })}
          placeholder="Buscar por nombre"
          aria-label="Buscar proyectos"
          w={{ base: "100%", sm: 300 }}
        />
        <SelectorCliente
          aria-label="Cliente"
          placeholder="Todos los clientes"
          leftSection={<IconSearch size={16} />}
          soloActivos={false}
          value={filtros.cliente || null}
          onChange={(cliente) => cambiar({ cliente })}
          w={{ base: "100%", sm: 320 }}
        />
        <SelectorLineaServicio
          aria-label="Línea de servicio"
          placeholder="Todas las líneas"
          clearable
          value={filtros.linea || null}
          onChange={(linea) => cambiar({ linea })}
          w={{ base: "100%", sm: 260 }}
        />
      </Group>
      <TablaDatos
        etiqueta="Proyectos"
        columnas={COLUMNAS}
        filas={consulta.data?.items}
        claveFila={(p) => p.id_proyecto}
        alSeleccionar={(p) => navegar(`/proyectos/${p.id_proyecto}`)}
        cargando={consulta.isPending}
        error={consulta.error}
        alReintentar={() => void consulta.refetch()}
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
      <Modal opened={nuevoAbierto} onClose={nuevo.close} title="Nuevo proyecto" size="lg">
        <FormularioProyecto
          alCancelar={nuevo.close}
          alGuardar={(proyecto) => {
            nuevo.close();
            notificarExito("El proyecto quedó registrado.", "Proyecto registrado");
            navegar(`/proyectos/${proyecto.id_proyecto}`);
          }}
        />
      </Modal>
    </Pagina>
  );
}
