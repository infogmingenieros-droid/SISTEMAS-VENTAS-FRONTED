import {
  ActionIcon,
  Anchor,
  Badge,
  Button,
  Card,
  Group,
  Modal,
  Skeleton,
  Stack,
  Text,
  Title,
  Tooltip,
} from "@mantine/core";
import { IconEdit, IconPlus, IconUnlink } from "@tabler/icons-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { Link, useParams } from "react-router";
import { api, resultado } from "@/api/cliente";
import { esErrorApi } from "@/api/errores";
import type { ContratoSalida, DocumentoContratoSalida, ProyectoDetalle } from "@/api/esquema";
import { SelectorCliente } from "@/diseno/campos";
import { confirmar } from "@/diseno/confirmar";
import { DatosDetalle } from "@/diseno/DatosDetalle";
import { ErrorDeCarga } from "@/diseno/ErrorDeCarga";
import { notificarError, notificarExito } from "@/diseno/notificaciones";
import { Pagina } from "@/diseno/Pagina";
import {
  ComprobantesDelProyecto,
  type FiltroComprobantes,
} from "@/modulos/proyectos/ComprobantesDelProyecto";
import { consultasProyectos, nombreUbicacion } from "@/modulos/proyectos/consultas";
import { FormularioContrato } from "@/modulos/proyectos/FormularioContrato";
import { FormularioDocumento } from "@/modulos/proyectos/FormularioDocumento";
import { FormularioProyecto } from "@/modulos/proyectos/FormularioProyecto";
import { type AccionesContrato, TarjetaContrato } from "@/modulos/proyectos/TarjetaContrato";
import { NoEncontrada } from "@/modulos/sistema/NoEncontrada";
import { usePermisos } from "@/sesion/permisos";

type Dialogo =
  | { tipo: "proyecto" }
  | { tipo: "cliente" }
  | { tipo: "contrato"; contrato?: ContratoSalida; principal?: ContratoSalida }
  | { tipo: "documento"; contrato: ContratoSalida; documento?: DocumentoContratoSalida };

function AsociarCliente({
  proyecto,
  alTerminar,
}: {
  proyecto: ProyectoDetalle;
  alTerminar: () => void;
}) {
  const clienteConsultas = useQueryClient();
  const [cliente, setCliente] = useState<string | null>(null);
  const asociar = useMutation({
    mutationFn: (id: number) =>
      resultado(
        api.POST("/api/v1/proyectos/{id_proyecto}/clientes", {
          params: { path: { id_proyecto: proyecto.id_proyecto } },
          body: { id_contratante: id },
        }),
      ),
    onSuccess: async () => {
      await clienteConsultas.invalidateQueries({ queryKey: consultasProyectos.todas });
      notificarExito("El cliente quedó asociado al proyecto.");
      alTerminar();
    },
    onError: (error) => notificarError(error),
  });
  return (
    <Stack>
      <SelectorCliente label="Cliente" value={cliente} onChange={setCliente} />
      <Group justify="flex-end">
        <Button variant="default" onClick={alTerminar}>
          Cancelar
        </Button>
        <Button
          disabled={cliente === null}
          loading={asociar.isPending}
          onClick={() => cliente && asociar.mutate(Number(cliente))}
        >
          Asociar
        </Button>
      </Group>
    </Stack>
  );
}

export function PaginaProyecto() {
  const id = Number(useParams().idProyecto);
  const { tiene } = usePermisos();
  const puedeEditar = tiene("proyectos:escribir");
  const clienteConsultas = useQueryClient();
  const [dialogo, setDialogo] = useState<Dialogo | null>(null);
  const [filtroComprobantes, setFiltroComprobantes] = useState<FiltroComprobantes>({
    idContrato: null,
    desplazamiento: 0,
  });
  const seccionComprobantes = useRef<HTMLDivElement>(null);
  const consulta = useQuery(consultasProyectos.detalle(id));

  const desasociar = useMutation({
    mutationFn: (idCliente: number) =>
      resultado(
        api.DELETE("/api/v1/proyectos/{id_proyecto}/clientes/{id_contratante}", {
          params: { path: { id_proyecto: id, id_contratante: idCliente } },
        }),
      ),
    onSuccess: async () => {
      await clienteConsultas.invalidateQueries({ queryKey: consultasProyectos.todas });
      notificarExito("El cliente se quitó del proyecto.");
    },
    onError: (error) => notificarError(error),
  });

  if (consulta.isPending) {
    return <Skeleton h={360} radius="md" />;
  }
  if (consulta.isError) {
    return esErrorApi(consulta.error) && consulta.error.estado === 404 ? (
      <NoEncontrada />
    ) : (
      <ErrorDeCarga error={consulta.error} alReintentar={() => void consulta.refetch()} />
    );
  }
  const proyecto = consulta.data;
  const nombresClientes = new Map(
    proyecto.clientes.map((c) => [c.id_contratante, c.nombre_empresa]),
  );
  const cerrar = () => setDialogo(null);
  const acciones: AccionesContrato | null = puedeEditar
    ? {
        editarContrato: (contrato) => setDialogo({ tipo: "contrato", contrato }),
        agregarAdenda: (principal) => setDialogo({ tipo: "contrato", principal }),
        agregarDocumento: (contrato) => setDialogo({ tipo: "documento", contrato }),
        editarDocumento: (contrato, documento) =>
          setDialogo({ tipo: "documento", contrato, documento }),
      }
    : null;

  const verComprobantes = (contrato: ContratoSalida) => {
    setFiltroComprobantes({ idContrato: contrato.id_contrato, desplazamiento: 0 });
    seccionComprobantes.current?.scrollIntoView?.({ behavior: "smooth", block: "start" });
  };

  const quitarCliente = async (idCliente: number, nombre: string) => {
    if (
      await confirmar({
        titulo: "Quitar cliente",
        mensaje: `¿Quitar a ${nombre} del proyecto? No se puede si ya tiene contratos o comprobantes en él.`,
        etiquetaConfirmar: "Quitar",
        peligrosa: true,
      })
    ) {
      desasociar.mutate(idCliente);
    }
  };

  return (
    <Pagina
      titulo={proyecto.nombre}
      descripcion={proyecto.linea_servicio?.nombre ?? "Proyecto sin línea de servicio"}
      acciones={
        puedeEditar && (
          <Button
            leftSection={<IconEdit size={18} />}
            onClick={() => setDialogo({ tipo: "proyecto" })}
          >
            Editar
          </Button>
        )
      }
    >
      <Card>
        <DatosDetalle
          columnas={2}
          datos={[
            {
              etiqueta: "Línea de servicio",
              valor: proyecto.linea_servicio ? (
                <Badge variant="light" radius="sm">
                  {proyecto.linea_servicio.nombre}
                </Badge>
              ) : (
                "Sin clasificar"
              ),
            },
            {
              etiqueta: "Ámbito",
              valor:
                proyecto.ubicaciones.length > 0
                  ? proyecto.ubicaciones.map((u) => nombreUbicacion(u)).join(" · ")
                  : null,
            },
          ]}
        />
      </Card>

      <Card>
        <Group justify="space-between" mb="sm">
          <Title order={4} fz="md">
            Clientes
          </Title>
          {puedeEditar && (
            <Button
              size="xs"
              variant="light"
              leftSection={<IconPlus size={16} />}
              onClick={() => setDialogo({ tipo: "cliente" })}
            >
              Asociar cliente
            </Button>
          )}
        </Group>
        <Stack gap="xs">
          {proyecto.clientes.map((cliente) => (
            <Group key={cliente.id_contratante} justify="space-between">
              <Anchor component={Link} to={`/clientes/${cliente.id_contratante}`} size="sm">
                {cliente.nro_documento} · {cliente.nombre_empresa}
              </Anchor>
              {puedeEditar && proyecto.clientes.length > 1 && (
                <Tooltip label="Quitar del proyecto">
                  <ActionIcon
                    variant="subtle"
                    color="red"
                    aria-label={`Quitar a ${cliente.nombre_empresa}`}
                    onClick={() =>
                      void quitarCliente(cliente.id_contratante, cliente.nombre_empresa)
                    }
                  >
                    <IconUnlink size={16} />
                  </ActionIcon>
                </Tooltip>
              )}
            </Group>
          ))}
        </Stack>
      </Card>

      <Stack gap="sm">
        <Group justify="space-between">
          <div>
            <Title order={3} fz="lg">
              Contratos
            </Title>
            <Text size="xs" c="dimmed">
              Respaldan la experiencia acreditada del proyecto en las licitaciones.
            </Text>
          </div>
          {puedeEditar && (
            <Button
              leftSection={<IconPlus size={18} />}
              onClick={() => setDialogo({ tipo: "contrato" })}
            >
              Registrar contrato
            </Button>
          )}
        </Group>
        {proyecto.contratos.length === 0 ? (
          <Card>
            <Text c="dimmed" size="sm">
              El proyecto aún no tiene contratos registrados.
            </Text>
          </Card>
        ) : (
          proyecto.contratos.map((contrato) => (
            <TarjetaContrato
              key={contrato.id_contrato}
              contrato={contrato}
              cliente={
                nombresClientes.get(contrato.id_contratante) ?? `Cliente ${contrato.id_contratante}`
              }
              acciones={acciones}
              alVerComprobantes={verComprobantes}
            />
          ))
        )}
      </Stack>

      <Stack gap="sm" ref={seccionComprobantes} style={{ scrollMarginTop: 80 }}>
        <ComprobantesDelProyecto
          proyecto={proyecto}
          filtro={filtroComprobantes}
          alCambiarFiltro={setFiltroComprobantes}
        />
      </Stack>

      <Modal
        opened={dialogo !== null}
        onClose={cerrar}
        size="lg"
        title={
          dialogo?.tipo === "proyecto"
            ? "Editar proyecto"
            : dialogo?.tipo === "cliente"
              ? "Asociar cliente"
              : dialogo?.tipo === "documento"
                ? dialogo.documento
                  ? "Editar documento"
                  : "Agregar documento"
                : dialogo?.tipo === "contrato" && dialogo.contrato
                  ? "Editar contrato"
                  : dialogo?.tipo === "contrato" && dialogo.principal
                    ? "Registrar adenda o modificatoria"
                    : "Registrar contrato"
        }
      >
        {dialogo?.tipo === "proyecto" && (
          <FormularioProyecto
            proyecto={proyecto}
            alCancelar={cerrar}
            alGuardar={() => {
              cerrar();
              notificarExito("Los datos del proyecto se actualizaron.");
            }}
          />
        )}
        {dialogo?.tipo === "cliente" && <AsociarCliente proyecto={proyecto} alTerminar={cerrar} />}
        {dialogo?.tipo === "contrato" && (
          <FormularioContrato
            proyecto={proyecto}
            contrato={dialogo.contrato}
            principal={dialogo.principal}
            alCancelar={cerrar}
            alGuardar={() => {
              cerrar();
              notificarExito("El contrato quedó guardado.");
            }}
          />
        )}
        {dialogo?.tipo === "documento" && (
          <FormularioDocumento
            idContrato={dialogo.contrato.id_contrato}
            documento={dialogo.documento}
            alCancelar={cerrar}
            alGuardar={() => {
              cerrar();
              notificarExito("El documento quedó guardado.");
            }}
          />
        )}
      </Modal>
    </Pagina>
  );
}
