import { Anchor, Button, Group, Modal, SegmentedControl, Text } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { IconPlus } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router";
import type { ClienteResumen } from "@/api/esquema";
import { CampoBusqueda, TAMANO_PAGINA, useFiltrosUrl } from "@/diseno/filtros";
import { InsigniaActivo } from "@/diseno/Insignias";
import { notificarExito } from "@/diseno/notificaciones";
import { Pagina } from "@/diseno/Pagina";
import { type ColumnaTabla, TablaDatos } from "@/diseno/TablaDatos";
import { consultasClientes } from "@/modulos/clientes/consultas";
import { FormularioCliente } from "@/modulos/clientes/FormularioCliente";
import { usePermisos } from "@/sesion/permisos";
import { nombreTipoDocumento } from "@/utilidades/documentos";

const COLUMNAS: ColumnaTabla<ClienteResumen>[] = [
  {
    clave: "documento",
    titulo: "Documento",
    ancho: 190,
    celda: (c) => (
      <div>
        <Anchor component={Link} to={`/clientes/${c.id_contratante}`} fw={600}>
          {c.nro_documento}
        </Anchor>
        <Text size="xs" c="dimmed">
          {nombreTipoDocumento(c.tipo_documento)}
        </Text>
      </div>
    ),
  },
  { clave: "nombre", titulo: "Razón social", celda: (c) => c.nombre_empresa },
  {
    clave: "estado",
    titulo: "Estado",
    ancho: 110,
    celda: (c) => <InsigniaActivo activo={c.activo} />,
  },
];

const ESTADOS = [
  { value: "", label: "Todos" },
  { value: "true", label: "Activos" },
  { value: "false", label: "Inactivos" },
];

export function PaginaClientes() {
  const { tiene } = usePermisos();
  const navegar = useNavigate();
  const [nuevoAbierto, nuevo] = useDisclosure(false);
  const { filtros, desplazamiento, cambiar, irADesplazamiento } = useFiltrosUrl([
    "texto",
    "activo",
  ] as const);
  const consulta = useQuery(
    consultasClientes.lista({
      texto: filtros.texto,
      activo: filtros.activo === "" ? undefined : filtros.activo === "true",
      desplazamiento,
    }),
  );

  return (
    <Pagina
      titulo="Clientes"
      descripcion="Contratantes de GM: documento de identidad, razón social y direcciones fiscales."
      acciones={
        tiene("clientes:escribir") && (
          <Button leftSection={<IconPlus size={18} />} onClick={nuevo.open}>
            Nuevo cliente
          </Button>
        )
      }
    >
      <Group gap="sm" wrap="wrap">
        <CampoBusqueda
          valor={filtros.texto}
          alCambiar={(texto) => cambiar({ texto })}
          placeholder="Buscar por RUC o razón social"
          aria-label="Buscar clientes"
          w={{ base: "100%", sm: 360 }}
        />
        <SegmentedControl
          value={filtros.activo}
          onChange={(activo) => cambiar({ activo })}
          data={ESTADOS}
          aria-label="Estado"
        />
      </Group>
      <TablaDatos
        etiqueta="Clientes"
        columnas={COLUMNAS}
        filas={consulta.data?.items}
        claveFila={(c) => c.id_contratante}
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
      <Modal opened={nuevoAbierto} onClose={nuevo.close} title="Nuevo cliente" size="lg">
        <FormularioCliente
          alCancelar={nuevo.close}
          alGuardar={(cliente) => {
            nuevo.close();
            notificarExito(`${cliente.nombre_empresa} quedó registrado.`, "Cliente registrado");
            navegar(`/clientes/${cliente.id_contratante}`);
          }}
        />
      </Modal>
    </Pagina>
  );
}
