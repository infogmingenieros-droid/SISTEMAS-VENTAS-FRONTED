import {
  Badge,
  Button,
  Card,
  Group,
  Image,
  Modal,
  SimpleGrid,
  Skeleton,
  Stack,
  Switch,
  Text,
  Title,
  UnstyledButton,
} from "@mantine/core";
import { IconEdit, IconPlus } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import type { LineaServicioSalida, TipoEntregableSalida } from "@/api/esquema";
import { consultasReferencia } from "@/api/referencias";
import { ErrorDeCarga } from "@/diseno/ErrorDeCarga";
import { InsigniaActivo } from "@/diseno/Insignias";
import { notificarExito } from "@/diseno/notificaciones";
import { Pagina } from "@/diseno/Pagina";
import { FormularioEntregable, FormularioLinea } from "@/modulos/catalogo/Formularios";
import { imagenDeLinea } from "@/modulos/catalogo/imagenes";
import { usePermisos } from "@/sesion/permisos";

type Dialogo =
  | { tipo: "linea"; linea?: LineaServicioSalida }
  | { tipo: "entregable"; linea: LineaServicioSalida; entregable?: TipoEntregableSalida };

function TarjetaLinea({
  linea,
  editable,
  alEditar,
  alAgregarEntregable,
  alEditarEntregable,
}: {
  linea: LineaServicioSalida;
  editable: boolean;
  alEditar: () => void;
  alAgregarEntregable: () => void;
  alEditarEntregable: (entregable: TipoEntregableSalida) => void;
}) {
  return (
    <Card padding={0} style={{ opacity: linea.activo ? 1 : 0.65 }}>
      <Card.Section>
        <Image src={imagenDeLinea(linea.codigo)} alt="" h={140} loading="lazy" />
      </Card.Section>
      <Stack p="lg" gap="sm" style={{ flex: 1 }}>
        <Group justify="space-between" align="flex-start" wrap="nowrap">
          <div>
            <Title order={4} fz="md">
              {linea.nombre}
            </Title>
            <Group gap={6} mt={4}>
              <Badge variant="light" radius="sm">
                {linea.codigo}
              </Badge>
              {!linea.activo && <InsigniaActivo activo={false} textos={["Activa", "Inactiva"]} />}
            </Group>
          </div>
          {editable && (
            <Button
              size="xs"
              variant="subtle"
              leftSection={<IconEdit size={14} />}
              onClick={alEditar}
            >
              Editar
            </Button>
          )}
        </Group>
        {linea.descripcion && (
          <Text size="sm" c="dimmed">
            {linea.descripcion}
          </Text>
        )}
        <Text size="xs" c="dimmed" fw={600} tt="uppercase" lts="0.04em">
          Tipos de entregable
        </Text>
        <Group gap={6}>
          {linea.entregables.length === 0 && (
            <Text size="sm" c="dimmed">
              Sin entregables.
            </Text>
          )}
          {linea.entregables.map((entregable) =>
            editable ? (
              <UnstyledButton
                key={entregable.id_tipo_entregable}
                onClick={() => alEditarEntregable(entregable)}
                aria-label={`Editar ${entregable.nombre}`}
              >
                <Badge
                  variant={entregable.activo ? "outline" : "dot"}
                  color={entregable.activo ? "verde" : "gray"}
                  radius="sm"
                  style={{ cursor: "pointer", textTransform: "none" }}
                >
                  {entregable.nombre}
                </Badge>
              </UnstyledButton>
            ) : (
              <Badge
                key={entregable.id_tipo_entregable}
                variant="outline"
                color={entregable.activo ? "verde" : "gray"}
                radius="sm"
                style={{ textTransform: "none" }}
              >
                {entregable.nombre}
              </Badge>
            ),
          )}
        </Group>
        {editable && (
          <Button
            size="xs"
            variant="light"
            leftSection={<IconPlus size={14} />}
            onClick={alAgregarEntregable}
            mt="auto"
            w="fit-content"
          >
            Agregar entregable
          </Button>
        )}
      </Stack>
    </Card>
  );
}

/**
 * Catálogo de servicios en dos niveles: línea de servicio (la especialidad que se acredita en
 * las licitaciones) y tipo de entregable.
 */
export function PaginaCatalogo() {
  const { tiene } = usePermisos();
  const editable = tiene("parametros:gestionar");
  const [incluirInactivos, setIncluirInactivos] = useState(false);
  const [dialogo, setDialogo] = useState<Dialogo | null>(null);
  const consulta = useQuery(consultasReferencia.lineasServicio(incluirInactivos));
  const cerrar = () => setDialogo(null);
  const guardado = (mensaje: string) => () => {
    cerrar();
    notificarExito(mensaje);
  };

  return (
    <Pagina
      titulo="Catálogo de servicios"
      descripcion="Líneas de servicio de GM y sus tipos de entregable: clasifican cada concepto facturado y el reporte de experiencia."
      acciones={
        editable && (
          <Button
            leftSection={<IconPlus size={18} />}
            onClick={() => setDialogo({ tipo: "linea" })}
          >
            Nueva línea
          </Button>
        )
      }
    >
      {editable && (
        <Switch
          label="Mostrar líneas y entregables inactivos"
          checked={incluirInactivos}
          onChange={(evento) => setIncluirInactivos(evento.currentTarget.checked)}
        />
      )}
      {consulta.isPending && (
        <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }}>
          {["a", "b", "c"].map((clave) => (
            <Skeleton key={clave} h={320} radius="md" />
          ))}
        </SimpleGrid>
      )}
      {consulta.isError && (
        <ErrorDeCarga error={consulta.error} alReintentar={() => void consulta.refetch()} />
      )}
      {consulta.data && (
        <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="lg">
          {consulta.data.map((linea) => (
            <TarjetaLinea
              key={linea.id_linea_servicio}
              linea={linea}
              editable={editable}
              alEditar={() => setDialogo({ tipo: "linea", linea })}
              alAgregarEntregable={() => setDialogo({ tipo: "entregable", linea })}
              alEditarEntregable={(entregable) =>
                setDialogo({ tipo: "entregable", linea, entregable })
              }
            />
          ))}
        </SimpleGrid>
      )}
      <Modal
        opened={dialogo !== null}
        onClose={cerrar}
        title={
          dialogo?.tipo === "linea"
            ? dialogo.linea
              ? "Editar línea de servicio"
              : "Nueva línea de servicio"
            : dialogo?.entregable
              ? "Editar tipo de entregable"
              : `Nuevo entregable de ${dialogo?.linea.nombre ?? ""}`
        }
      >
        {dialogo?.tipo === "linea" && (
          <FormularioLinea
            linea={dialogo.linea}
            alCancelar={cerrar}
            alGuardar={guardado("La línea de servicio quedó guardada.")}
          />
        )}
        {dialogo?.tipo === "entregable" && (
          <FormularioEntregable
            linea={dialogo.linea}
            entregable={dialogo.entregable}
            alCancelar={cerrar}
            alGuardar={guardado("El tipo de entregable quedó guardado.")}
          />
        )}
      </Modal>
    </Pagina>
  );
}
