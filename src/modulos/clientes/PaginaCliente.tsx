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
  Table,
  Text,
  Title,
  Tooltip,
} from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { IconEdit, IconEye, IconEyeOff, IconPlus, IconStar } from "@tabler/icons-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useParams } from "react-router";
import { api, resultado } from "@/api/cliente";
import { esErrorApi } from "@/api/errores";
import type { DireccionActualizar, DireccionResumen } from "@/api/esquema";
import { confirmar } from "@/diseno/confirmar";
import { DatosDetalle } from "@/diseno/DatosDetalle";
import { ErrorDeCarga } from "@/diseno/ErrorDeCarga";
import { InsigniaActivo } from "@/diseno/Insignias";
import { notificarError, notificarExito } from "@/diseno/notificaciones";
import { Pagina } from "@/diseno/Pagina";
import { consultasClientes } from "@/modulos/clientes/consultas";
import { FormularioCliente } from "@/modulos/clientes/FormularioCliente";
import { FormularioDireccion } from "@/modulos/clientes/FormularioDireccion";
import { NoEncontrada } from "@/modulos/sistema/NoEncontrada";
import { usePermisos } from "@/sesion/permisos";
import { nombreTipoDocumento } from "@/utilidades/documentos";
import { formatearEntero } from "@/utilidades/formato";

/** «1 proyecto», «3 proyectos»: cantidad con el sustantivo en singular o plural. */
export function cantidadDe(cantidad: number, singular: string, plural: string): string {
  return `${formatearEntero(cantidad)} ${cantidad === 1 ? singular : plural}`;
}

export function PaginaCliente() {
  const id = Number(useParams().idCliente);
  const { tiene } = usePermisos();
  const puedeEditar = tiene("clientes:escribir");
  const clienteConsultas = useQueryClient();
  const [edicionAbierta, edicion] = useDisclosure(false);
  const [direccionEnEdicion, setDireccionEnEdicion] = useState<DireccionResumen | "nueva" | null>(
    null,
  );
  const consulta = useQuery(consultasClientes.detalle(id));

  const actualizarCliente = useMutation({
    mutationFn: (activo: boolean) =>
      resultado(
        api.PATCH("/api/v1/clientes/{id_contratante}", {
          params: { path: { id_contratante: id } },
          body: { activo },
        }),
      ),
    onSuccess: async (cliente) => {
      await clienteConsultas.invalidateQueries({ queryKey: consultasClientes.todas });
      notificarExito(cliente.activo ? "El cliente quedó activo." : "El cliente quedó inactivo.");
    },
    onError: (error) => notificarError(error),
  });

  const actualizarDireccion = useMutation({
    mutationFn: ({ idDireccion, cambios }: { idDireccion: number; cambios: DireccionActualizar }) =>
      resultado(
        api.PATCH("/api/v1/clientes/{id_contratante}/direcciones/{id_direccion}", {
          params: { path: { id_contratante: id, id_direccion: idDireccion } },
          body: cambios,
        }),
      ),
    onSuccess: async () => {
      await clienteConsultas.invalidateQueries({ queryKey: consultasClientes.todas });
      notificarExito("La dirección se actualizó.");
    },
    onError: (error) => notificarError(error),
  });

  if (consulta.isPending) {
    return <Skeleton h={320} radius="md" />;
  }
  if (consulta.isError) {
    return esErrorApi(consulta.error) && consulta.error.estado === 404 ? (
      <NoEncontrada />
    ) : (
      <ErrorDeCarga error={consulta.error} alReintentar={() => void consulta.refetch()} />
    );
  }
  const cliente = consulta.data;

  const cambiarEstado = async () => {
    const activar = !cliente.activo;
    const confirmado = await confirmar({
      titulo: activar ? "Activar cliente" : "Desactivar cliente",
      mensaje: activar
        ? "Volverá a estar disponible para proyectos y comprobantes nuevos."
        : "No podrá usarse en proyectos ni comprobantes nuevos. Su historial se conserva.",
      etiquetaConfirmar: activar ? "Activar" : "Desactivar",
      peligrosa: !activar,
    });
    if (confirmado) {
      actualizarCliente.mutate(activar);
    }
  };

  return (
    <Pagina
      titulo={cliente.nombre_empresa}
      volver="/clientes"
      insignias={<InsigniaActivo activo={cliente.activo} />}
      descripcion={`${nombreTipoDocumento(cliente.tipo_documento)} ${cliente.nro_documento}`}
      acciones={
        puedeEditar && (
          <>
            <Button
              variant="default"
              onClick={() => void cambiarEstado()}
              loading={actualizarCliente.isPending}
            >
              {cliente.activo ? "Desactivar" : "Activar"}
            </Button>
            <Button leftSection={<IconEdit size={18} />} onClick={edicion.open}>
              Editar
            </Button>
          </>
        )
      }
    >
      <Card>
        <DatosDetalle
          columnas={3}
          datos={[
            {
              etiqueta: nombreTipoDocumento(cliente.tipo_documento),
              valor: <span className="gm-numero">{cliente.nro_documento}</span>,
            },
            {
              etiqueta: "Proyectos",
              valor: (
                <Anchor component={Link} to={`/proyectos?cliente=${cliente.id_contratante}`}>
                  {cantidadDe(cliente.total_proyectos, "proyecto", "proyectos")}
                </Anchor>
              ),
            },
            {
              etiqueta: "Comprobantes",
              valor: (
                <Anchor component={Link} to={`/comprobantes?cliente=${cliente.id_contratante}`}>
                  {cantidadDe(cliente.total_comprobantes, "comprobante", "comprobantes")}
                </Anchor>
              ),
            },
          ]}
        />
      </Card>

      <Card>
        <Group justify="space-between" mb="md">
          <div>
            <Title order={4} fz="md">
              Direcciones
            </Title>
            <Text size="xs" c="dimmed">
              La principal se copia en cada comprobante que se emite al cliente.
            </Text>
          </div>
          {puedeEditar && (
            <Button
              size="xs"
              variant="light"
              leftSection={<IconPlus size={16} />}
              onClick={() => setDireccionEnEdicion("nueva")}
            >
              Agregar dirección
            </Button>
          )}
        </Group>
        {cliente.direcciones.length === 0 ? (
          <Text c="dimmed" size="sm">
            El cliente no tiene direcciones registradas.
          </Text>
        ) : (
          <Table.ScrollContainer minWidth={520}>
            <Table verticalSpacing="sm" aria-label="Direcciones">
              <Table.Tbody>
                {cliente.direcciones.map((direccion) => (
                  <Table.Tr key={direccion.id_direccion}>
                    <Table.Td>
                      <Stack gap={4}>
                        <Text size="sm">{direccion.direccion}</Text>
                        <Group gap={6}>
                          {direccion.es_principal && (
                            <Badge
                              size="sm"
                              variant="light"
                              color="verde"
                              leftSection={<IconStar size={10} />}
                            >
                              Principal
                            </Badge>
                          )}
                          {!direccion.activa && (
                            <InsigniaActivo
                              size="sm"
                              activo={false}
                              textos={["Activa", "Inactiva"]}
                            />
                          )}
                        </Group>
                      </Stack>
                    </Table.Td>
                    {puedeEditar && (
                      <Table.Td w={132}>
                        <Group gap={4} justify="flex-end" wrap="nowrap">
                          <Tooltip label="Editar texto">
                            <ActionIcon
                              variant="subtle"
                              aria-label={`Editar ${direccion.direccion}`}
                              onClick={() => setDireccionEnEdicion(direccion)}
                            >
                              <IconEdit size={16} />
                            </ActionIcon>
                          </Tooltip>
                          {!direccion.es_principal && direccion.activa && (
                            <Tooltip label="Marcar como principal">
                              <ActionIcon
                                variant="subtle"
                                aria-label={`Marcar como principal ${direccion.direccion}`}
                                onClick={() =>
                                  actualizarDireccion.mutate({
                                    idDireccion: direccion.id_direccion,
                                    cambios: { es_principal: true },
                                  })
                                }
                              >
                                <IconStar size={16} />
                              </ActionIcon>
                            </Tooltip>
                          )}
                          {!direccion.es_principal && (
                            <Tooltip label={direccion.activa ? "Desactivar" : "Activar"}>
                              <ActionIcon
                                variant="subtle"
                                color={direccion.activa ? "red" : "verde"}
                                aria-label={`${direccion.activa ? "Desactivar" : "Activar"} ${direccion.direccion}`}
                                onClick={() =>
                                  actualizarDireccion.mutate({
                                    idDireccion: direccion.id_direccion,
                                    cambios: { activa: !direccion.activa },
                                  })
                                }
                              >
                                {direccion.activa ? (
                                  <IconEyeOff size={16} />
                                ) : (
                                  <IconEye size={16} />
                                )}
                              </ActionIcon>
                            </Tooltip>
                          )}
                        </Group>
                      </Table.Td>
                    )}
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </Table.ScrollContainer>
        )}
      </Card>

      <Modal opened={edicionAbierta} onClose={edicion.close} title="Editar cliente" size="lg">
        <FormularioCliente
          cliente={cliente}
          alCancelar={edicion.close}
          alGuardar={() => {
            edicion.close();
            notificarExito("Los datos del cliente se actualizaron.");
          }}
        />
      </Modal>
      <Modal
        opened={direccionEnEdicion !== null}
        onClose={() => setDireccionEnEdicion(null)}
        title={direccionEnEdicion === "nueva" ? "Agregar dirección" : "Corregir dirección"}
        size="lg"
      >
        {direccionEnEdicion !== null && (
          <FormularioDireccion
            idCliente={cliente.id_contratante}
            direccion={direccionEnEdicion === "nueva" ? undefined : direccionEnEdicion}
            esPrimera={!cliente.direcciones.some((d) => d.activa)}
            alCancelar={() => setDireccionEnEdicion(null)}
            alGuardar={() => {
              setDireccionEnEdicion(null);
              notificarExito("La dirección quedó guardada.");
            }}
          />
        )}
      </Modal>
    </Pagina>
  );
}
