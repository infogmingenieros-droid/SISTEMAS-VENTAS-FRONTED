import {
  Alert,
  Badge,
  Button,
  Card,
  Group,
  Modal,
  SimpleGrid,
  Skeleton,
  Stack,
  Text,
  Textarea,
  TextInput,
  Tooltip,
} from "@mantine/core";
import { schemaResolver, useForm } from "@mantine/form";
import { IconLock, IconPlus, IconShieldCog } from "@tabler/icons-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { z } from "zod/v4";
import { api, resultado } from "@/api/cliente";
import { mensajeDeError } from "@/api/errores";
import type { Permiso, PermisoSalida, RolSalida } from "@/api/esquema";
import { consultasReferencia } from "@/api/referencias";
import { ErrorDeCarga } from "@/diseno/ErrorDeCarga";
import { erroresPorCampo } from "@/diseno/formularios";
import { notificarExito } from "@/diseno/notificaciones";
import { PieDialogo } from "@/diseno/PieDialogo";
import { CasillasPermisos, nombreCortoPermiso } from "@/modulos/administracion/campos";
import { agruparPorModulo } from "@/modulos/administracion/consultas";
import { plural } from "@/utilidades/formato";

const ROL_PROTEGIDO = "ADMINISTRADOR";

/**
 * Código interno de un rol nuevo a partir de su nombre («Jefe de proyecto» → «JEFE_DE_PROYECTO»):
 * la persona solo escribe el nombre; el código no se muestra en la interfaz.
 */
export function codigoDeRol(nombre: string): string {
  const base = nombre
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .replace(/^[^A-Z]+/, "");
  return base.slice(0, 30).replace(/_+$/, "");
}

function FormularioRol({
  rol,
  alGuardar,
  alCancelar,
}: {
  rol?: RolSalida;
  alGuardar: () => void;
  alCancelar: () => void;
}) {
  const clienteConsultas = useQueryClient();
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const iniciales = {
    codigo: rol?.codigo ?? "",
    nombre: rol?.nombre ?? "",
    descripcion: rol?.descripcion ?? "",
    permisos: rol?.permisos ?? [],
  };
  const formulario = useForm({
    mode: "controlled",
    initialValues: iniciales,
    validate: schemaResolver(
      z.object({
        codigo: z.string(),
        nombre: rol
          ? z.string()
          : z
              .string()
              .trim()
              .min(3, { error: "Ingrese el nombre." })
              .max(60)
              .refine((v) => /^[A-Z][A-Z0-9_]{1,29}$/.test(codigoDeRol(v)), {
                error: "El nombre debe empezar con una letra.",
              }),
        descripcion: rol
          ? z.string()
          : z.string().trim().min(3, { error: "Ingrese la descripción." }).max(255),
        permisos: z.array(z.string()),
      }),
      { sync: true },
    ),
  });
  const guardar = useMutation({
    mutationFn: (v: typeof iniciales) =>
      rol
        ? resultado(
            api.PUT("/api/v1/roles/{codigo}/permisos", {
              params: { path: { codigo: rol.codigo } },
              body: { permisos: v.permisos as Permiso[] },
            }),
          )
        : resultado(
            api.POST("/api/v1/roles", {
              body: {
                codigo: codigoDeRol(v.nombre),
                nombre: v.nombre.trim(),
                descripcion: v.descripcion.trim(),
                permisos: v.permisos as Permiso[],
              },
            }),
          ),
    onSuccess: async () => {
      await clienteConsultas.invalidateQueries({ queryKey: ["roles"] });
      alGuardar();
    },
    onError: (error) => {
      const porCampo = erroresPorCampo(error, Object.keys(iniciales), {
        ROL_DUPLICADO: "nombre",
      });
      if (porCampo) {
        formulario.setErrors(porCampo);
      } else {
        setErrorGeneral(mensajeDeError(error));
      }
    },
  });
  return (
    <form onSubmit={formulario.onSubmit((v) => guardar.mutate(v))} noValidate>
      <Stack gap="md">
        {errorGeneral && <Alert color="red">{errorGeneral}</Alert>}
        {!rol && (
          <>
            <TextInput
              label="Nombre del rol"
              placeholder="Ej. Jefe de proyecto"
              withAsterisk
              key={formulario.key("nombre")}
              {...formulario.getInputProps("nombre")}
            />
            <Textarea
              label="Descripción"
              withAsterisk
              autosize
              minRows={2}
              key={formulario.key("descripcion")}
              {...formulario.getInputProps("descripcion")}
            />
          </>
        )}
        <div>
          <Text size="sm" fw={500} mb="xs">
            Permisos
          </Text>
          <CasillasPermisos {...formulario.getInputProps("permisos")} />
        </div>
        <PieDialogo>
          <Button variant="default" onClick={alCancelar}>
            Cancelar
          </Button>
          <Button type="submit" loading={guardar.isPending}>
            {rol ? "Guardar permisos" : "Crear rol"}
          </Button>
        </PieDialogo>
      </Stack>
    </form>
  );
}

/** Permisos de un rol agrupados por módulo, con nombres cortos y el detalle en un globo. */
function PermisosDelRol({
  permisos,
  catalogo,
}: {
  permisos: readonly string[];
  catalogo: readonly PermisoSalida[];
}) {
  if (permisos.length === 0) {
    return (
      <Text size="xs" c="dimmed" mt="sm">
        Sin permisos propios: cada usuario recibe los de lectura que se le asignen.
      </Text>
    );
  }
  const porCodigo = new Map(catalogo.map((p) => [p.codigo, p]));
  // En el orden del catálogo (por módulo); los que el catálogo aún no trae, al final.
  const ordenados = [
    ...catalogo.filter((p) => permisos.includes(p.codigo)),
    ...permisos
      .filter((codigo) => !porCodigo.has(codigo))
      .map((codigo) => ({
        codigo,
        modulo: "Otros",
        descripcion: codigo,
        es_lectura_operativa: false,
      })),
  ];
  return (
    <>
      <Text size="xs" c="dimmed" mt="sm">
        {plural(permisos.length, "permiso")}
      </Text>
      <Stack gap={6} mt={6}>
        {agruparPorModulo(ordenados).map(([modulo, lista]) => (
          <Group key={modulo} gap={6} align="flex-start" wrap="nowrap">
            <Text size="xs" fw={600} c="dimmed" w={104} style={{ flexShrink: 0 }} pt={2}>
              {modulo}
            </Text>
            <Group gap={4}>
              {lista.map((p) => (
                <Tooltip key={p.codigo} label={p.descripcion} multiline maw={280}>
                  <Badge size="sm" variant="default" radius="sm" tt="none" fw={500}>
                    {nombreCortoPermiso(p.codigo, p.descripcion)}
                  </Badge>
                </Tooltip>
              ))}
            </Group>
          </Group>
        ))}
      </Stack>
    </>
  );
}

/** Roles del sistema y sus permisos (matriz aprobada el 2026-11-20; el Administrador los tiene todos). */
export function Roles() {
  const consulta = useQuery(consultasReferencia.roles());
  const catalogo = useQuery(consultasReferencia.permisos());
  const [dialogo, setDialogo] = useState<{ rol?: RolSalida } | null>(null);
  if (consulta.isPending) {
    return <Skeleton h={240} radius="md" />;
  }
  if (consulta.isError) {
    return <ErrorDeCarga error={consulta.error} alReintentar={() => void consulta.refetch()} />;
  }
  return (
    <Stack>
      <Group justify="flex-end">
        <Button leftSection={<IconPlus size={18} />} onClick={() => setDialogo({})}>
          Nuevo rol
        </Button>
      </Group>
      <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
        {consulta.data.map((rol) => {
          const protegido = rol.codigo === ROL_PROTEGIDO;
          return (
            <Card key={rol.codigo}>
              <Group justify="space-between" align="flex-start" wrap="nowrap" gap="sm">
                <div style={{ minWidth: 0 }}>
                  <Group gap="xs">
                    <Text fw={600}>{rol.nombre}</Text>
                    {rol.es_sistema && (
                      <Badge variant="light" color="gray" radius="sm" size="sm" tt="none">
                        Del sistema
                      </Badge>
                    )}
                  </Group>
                  <Text size="sm" c="dimmed" mt={4}>
                    {rol.descripcion}
                  </Text>
                </div>
                <Button
                  size="xs"
                  variant="light"
                  leftSection={protegido ? <IconLock size={14} /> : <IconShieldCog size={14} />}
                  disabled={protegido}
                  onClick={() => setDialogo({ rol })}
                  style={{ flexShrink: 0 }}
                  aria-label={
                    protegido ? "Todos los permisos" : `Editar los permisos de ${rol.nombre}`
                  }
                >
                  {protegido ? "Todos los permisos" : "Editar permisos"}
                </Button>
              </Group>
              <PermisosDelRol permisos={rol.permisos} catalogo={catalogo.data ?? []} />
            </Card>
          );
        })}
      </SimpleGrid>
      <Modal
        opened={dialogo !== null}
        onClose={() => setDialogo(null)}
        title={dialogo?.rol ? `Permisos de ${dialogo.rol.nombre}` : "Nuevo rol"}
        size="xl"
      >
        {dialogo && (
          <FormularioRol
            rol={dialogo.rol}
            alCancelar={() => setDialogo(null)}
            alGuardar={() => {
              setDialogo(null);
              notificarExito(
                "Los permisos del rol quedaron guardados. Rigen desde la próxima petición de cada usuario.",
              );
            }}
          />
        )}
      </Modal>
    </Stack>
  );
}
