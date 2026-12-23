import { Anchor, Button, Group, Modal, Text } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { IconChevronRight, IconPlus } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router";
import type { ClienteResumen } from "@/api/esquema";
import { CampoBusqueda, useFiltrosUrl } from "@/diseno/filtros";
import { InsigniaActivo } from "@/diseno/Insignias";
import { notificarExito } from "@/diseno/notificaciones";
import { Pagina } from "@/diseno/Pagina";
import { PestanasEstado } from "@/diseno/PestanasEstado";
import { type ColumnaTabla, TablaDatos } from "@/diseno/TablaDatos";
import { consultasClientes } from "@/modulos/clientes/consultas";
import { FormularioCliente } from "@/modulos/clientes/FormularioCliente";
import { usePermisos } from "@/sesion/permisos";
import { nombreTipoDocumento } from "@/utilidades/documentos";

const COLUMNAS: ColumnaTabla<ClienteResumen>[] = [
  {
    clave: "nombre",
    titulo: "Razón social",
    orden: (c) => c.nombre_empresa,
    celda: (c) => (
      <Anchor component={Link} to={`/clientes/${c.id_contratante}`} fw={600} size="sm">
        {c.nombre_empresa}
      </Anchor>
    ),
  },
  {
    clave: "tipo",
    titulo: "Tipo",
    ancho: 120,
    visibleDesde: "sm",
    celda: (c) => (
      <Text size="sm" c="dimmed" style={{ whiteSpace: "nowrap" }}>
        {nombreTipoDocumento(c.tipo_documento)}
      </Text>
    ),
  },
  {
    clave: "documento",
    titulo: "Documento",
    ancho: 150,
    numerica: true,
    orden: (c) => c.nro_documento,
    celda: (c) => c.nro_documento,
  },
  {
    clave: "estado",
    titulo: "Estado",
    ancho: 110,
    celda: (c) => <InsigniaActivo activo={c.activo} />,
  },
  {
    clave: "acciones",
    titulo: "",
    ancho: 120,
    celda: (c) => (
      <Button
        component={Link}
        to={`/clientes/${c.id_contratante}`}
        variant="subtle"
        size="compact-sm"
        rightSection={<IconChevronRight size={14} />}
        aria-label={`Ver ficha de ${c.nombre_empresa}`}
      >
        Ver ficha
      </Button>
    ),
  },
];

type Estado = "" | "true" | "false";

export function PaginaClientes() {
  const { tiene } = usePermisos();
  const navegar = useNavigate();
  const [nuevoAbierto, nuevo] = useDisclosure(false);
  const { filtros, desplazamiento, limite, cambiar, irADesplazamiento, cambiarLimite } =
    useFiltrosUrl(["texto", "activo"] as const);
  const estado = (["", "true", "false"].includes(filtros.activo) ? filtros.activo : "") as Estado;
  const consulta = useQuery(
    consultasClientes.lista({
      texto: filtros.texto,
      activo: estado === "" ? undefined : estado === "true",
      desplazamiento,
      limite,
    }),
  );
  // Contadores de las pestañas: solo el total de cada estado (una fila por consulta).
  const activos = useQuery(
    consultasClientes.lista({ texto: filtros.texto, activo: true, limite: 1 }),
  );
  const inactivos = useQuery(
    consultasClientes.lista({ texto: filtros.texto, activo: false, limite: 1 }),
  );
  const totalActivos = activos.data?.total;
  const totalInactivos = inactivos.data?.total;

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
      <Group gap="sm" wrap="wrap" justify="space-between">
        <CampoBusqueda
          valor={filtros.texto}
          alCambiar={(texto) => cambiar({ texto })}
          placeholder="Buscar por RUC o razón social"
          aria-label="Buscar clientes"
          w={{ base: "100%", sm: 360 }}
        />
        <PestanasEstado
          etiqueta="Estado"
          valor={estado}
          alCambiar={(activo) => cambiar({ activo })}
          opciones={[
            {
              valor: "",
              etiqueta: "Todos",
              cantidad:
                totalActivos === undefined || totalInactivos === undefined
                  ? undefined
                  : totalActivos + totalInactivos,
            },
            { valor: "true", etiqueta: "Activos", cantidad: totalActivos },
            { valor: "false", etiqueta: "Inactivos", cantidad: totalInactivos },
          ]}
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
        alSeleccionar={(c) => navegar(`/clientes/${c.id_contratante}`)}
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
