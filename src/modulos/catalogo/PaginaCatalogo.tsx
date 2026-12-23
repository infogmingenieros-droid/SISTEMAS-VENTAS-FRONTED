import {
  ActionIcon,
  Badge,
  Button,
  Card,
  Group,
  Modal,
  SimpleGrid,
  Skeleton,
  Text,
  ThemeIcon,
  Title,
  Tooltip,
  UnstyledButton,
} from "@mantine/core";
import { IconEdit, IconPencil, IconPlus } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { type CSSProperties, useState } from "react";
import type { LineaServicioSalida, TipoEntregableSalida } from "@/api/esquema";
import { consultasReferencia } from "@/api/referencias";
import { ErrorDeCarga } from "@/diseno/ErrorDeCarga";
import { estiloDeLinea } from "@/diseno/lineas";
import { notificarExito } from "@/diseno/notificaciones";
import { Pagina } from "@/diseno/Pagina";
import { PestanasEstado } from "@/diseno/PestanasEstado";
import clases from "@/modulos/catalogo/Catalogo.module.css";
import { FormularioEntregable, FormularioLinea } from "@/modulos/catalogo/Formularios";
import { usePermisos } from "@/sesion/permisos";

type Dialogo =
  | { tipo: "linea"; linea?: LineaServicioSalida }
  | { tipo: "entregable"; linea: LineaServicioSalida; entregable?: TipoEntregableSalida };

function Entregable({
  entregable,
  alEditar,
}: {
  entregable: TipoEntregableSalida;
  alEditar?: () => void;
}) {
  const texto = entregable.activo ? entregable.nombre : `${entregable.nombre} (inactivo)`;
  if (!alEditar) {
    return <span className={clases.entregable}>{texto}</span>;
  }
  return (
    <Tooltip label={entregable.activo ? "Editar o desactivar" : "Editar o reactivar"}>
      <UnstyledButton
        className={clases.entregable}
        data-inactivo={!entregable.activo || undefined}
        onClick={alEditar}
        aria-label={`Editar ${entregable.nombre}`}
      >
        {texto}
        <IconPencil size={12} className={clases.lapiz} aria-hidden />
      </UnstyledButton>
    </Tooltip>
  );
}

/** Título de un diálogo de edición con el código del registro en una insignia. */
function TituloConCodigo({ titulo, codigo }: { titulo: string; codigo: string }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
      {titulo}
      <Badge component="span" variant="light" color="gray" radius="sm" ff="monospace">
        {codigo}
      </Badge>
    </span>
  );
}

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
  const { color, icono: Icono } = estiloDeLinea(linea.codigo);
  const entregables = editable ? linea.entregables : linea.entregables.filter((e) => e.activo);
  return (
    <Card
      className={`${clases.tarjeta} ${linea.activo ? "" : clases.inactiva}`}
      style={{ "--franja": `var(--mantine-color-${color}-6)` } as CSSProperties}
    >
      <Group align="flex-start" gap="sm" wrap="nowrap">
        <ThemeIcon variant="light" color={color} size={40} radius="md" aria-hidden>
          <Icono size={22} stroke={1.6} />
        </ThemeIcon>
        <div style={{ minWidth: 0, flex: 1 }}>
          <Title order={4} fz="md" lineClamp={2} title={linea.nombre}>
            {linea.nombre}
          </Title>
          <Text size="xs" c="dimmed">
            {entregables.length === 1 ? "1 entregable" : `${entregables.length} entregables`}
            {!linea.activo && " · Inactiva"}
          </Text>
        </div>
        {editable && (
          <Tooltip label="Editar línea">
            <ActionIcon
              variant="subtle"
              color="gray"
              aria-label={`Editar línea ${linea.nombre}`}
              onClick={alEditar}
              style={{ flexShrink: 0 }}
            >
              <IconEdit size={18} />
            </ActionIcon>
          </Tooltip>
        )}
      </Group>
      {linea.descripcion && (
        <Text size="sm" c="dimmed" mt="sm" lineClamp={3}>
          {linea.descripcion}
        </Text>
      )}
      <Group gap={6} mt="md" mb={editable ? "md" : 0}>
        {entregables.length === 0 && (
          <Text size="sm" c="dimmed">
            Sin entregables.
          </Text>
        )}
        {entregables.map((entregable) => (
          <Entregable
            key={entregable.id_tipo_entregable}
            entregable={entregable}
            alEditar={editable ? () => alEditarEntregable(entregable) : undefined}
          />
        ))}
      </Group>
      {editable && (
        <Button
          size="compact-sm"
          variant="subtle"
          leftSection={<IconPlus size={14} />}
          onClick={alAgregarEntregable}
          mt="auto"
          w="fit-content"
        >
          Agregar entregable
        </Button>
      )}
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
  const [estado, setEstado] = useState<"activas" | "inactivas">("activas");
  const [dialogo, setDialogo] = useState<Dialogo | null>(null);
  const consulta = useQuery(consultasReferencia.lineasServicio(editable));
  const cerrar = () => setDialogo(null);
  const guardado = (mensaje: string) => () => {
    cerrar();
    notificarExito(mensaje);
  };
  const lineas = consulta.data ?? [];
  const activas = lineas.filter((l) => l.activo);
  const inactivas = lineas.filter((l) => !l.activo);
  const visibles = estado === "activas" ? activas : inactivas;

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
        <PestanasEstado
          etiqueta="Estado de las líneas"
          valor={estado}
          alCambiar={setEstado}
          opciones={[
            { valor: "activas", etiqueta: "Activas", cantidad: consulta.data && activas.length },
            {
              valor: "inactivas",
              etiqueta: "Inactivas",
              cantidad: consulta.data && inactivas.length,
            },
          ]}
          style={{ alignSelf: "flex-start" }}
        />
      )}
      {consulta.isPending && (
        <SimpleGrid cols={{ base: 1, sm: 2, xl: 3 }}>
          {["a", "b", "c"].map((clave) => (
            <Skeleton key={clave} h={200} radius="md" />
          ))}
        </SimpleGrid>
      )}
      {consulta.isError && (
        <ErrorDeCarga error={consulta.error} alReintentar={() => void consulta.refetch()} />
      )}
      {consulta.data && visibles.length === 0 && (
        <Card>
          <Text size="sm" c="dimmed">
            {estado === "activas"
              ? "No hay líneas de servicio activas."
              : "No hay líneas inactivas."}
          </Text>
        </Card>
      )}
      {consulta.data && visibles.length > 0 && (
        <SimpleGrid cols={{ base: 1, sm: 2, xl: 3 }} spacing="lg">
          {visibles.map((linea) => (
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
          dialogo?.tipo === "linea" ? (
            dialogo.linea ? (
              <TituloConCodigo titulo="Editar línea de servicio" codigo={dialogo.linea.codigo} />
            ) : (
              "Nueva línea de servicio"
            )
          ) : dialogo?.entregable ? (
            <TituloConCodigo
              titulo="Editar tipo de entregable"
              codigo={dialogo.entregable.codigo}
            />
          ) : (
            `Nuevo entregable de ${dialogo?.linea.nombre ?? ""}`
          )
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
