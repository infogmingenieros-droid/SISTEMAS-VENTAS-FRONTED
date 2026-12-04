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
} from "@mantine/core";
import { schemaResolver, useForm } from "@mantine/form";
import { IconLock, IconPlus, IconShieldCog } from "@tabler/icons-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { z } from "zod/v4";
import { api, resultado } from "@/api/cliente";
import { mensajeDeError } from "@/api/errores";
import type { Permiso, RolSalida } from "@/api/esquema";
import { consultasReferencia } from "@/api/referencias";
import { ErrorDeCarga } from "@/diseno/ErrorDeCarga";
import { erroresPorCampo } from "@/diseno/formularios";
import { notificarExito } from "@/diseno/notificaciones";
import { CasillasPermisos } from "@/modulos/administracion/campos";

const ROL_PROTEGIDO = "ADMINISTRADOR";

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
        codigo: rol
          ? z.string()
          : z
              .string()
              .trim()
              .regex(/^[A-Z][A-Z0-9_]{1,29}$/, {
                error: "Mayúsculas, números o «_»; de 2 a 30 caracteres.",
              }),
        nombre: rol
          ? z.string()
          : z.string().trim().min(3, { error: "Ingrese el nombre." }).max(60),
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
                codigo: v.codigo.trim(),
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
      const porCampo = erroresPorCampo(error, Object.keys(iniciales), { ROL_DUPLICADO: "codigo" });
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
            <SimpleGrid cols={{ base: 1, sm: 2 }}>
              <TextInput
                label="Código"
                placeholder="JEFE_PROYECTO"
                withAsterisk
                key={formulario.key("codigo")}
                {...formulario.getInputProps("codigo")}
              />
              <TextInput
                label="Nombre"
                withAsterisk
                key={formulario.key("nombre")}
                {...formulario.getInputProps("nombre")}
              />
            </SimpleGrid>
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
        <CasillasPermisos {...formulario.getInputProps("permisos")} />
        <Group justify="flex-end" mt="sm">
          <Button variant="default" onClick={alCancelar}>
            Cancelar
          </Button>
          <Button type="submit" loading={guardar.isPending}>
            {rol ? "Guardar permisos" : "Crear rol"}
          </Button>
        </Group>
      </Stack>
    </form>
  );
}

/** Roles del sistema y sus permisos (matriz aprobada el 2026-11-20; el Administrador los tiene todos). */
export function Roles() {
  const consulta = useQuery(consultasReferencia.roles());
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
              <Group justify="space-between" align="flex-start" wrap="nowrap">
                <div>
                  <Group gap="xs">
                    <Text fw={600}>{rol.nombre}</Text>
                    <Badge variant="outline" radius="sm" size="sm">
                      {rol.codigo}
                    </Badge>
                    {rol.es_sistema && (
                      <Badge variant="light" color="gray" radius="sm" size="sm">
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
                >
                  {protegido ? "Todos los permisos" : "Permisos"}
                </Button>
              </Group>
              <Text size="xs" c="dimmed" mt="sm">
                {rol.permisos.length} permisos
              </Text>
              <Group gap={4} mt={6}>
                {rol.permisos.map((permiso) => (
                  <Badge
                    key={permiso}
                    size="xs"
                    variant="default"
                    radius="sm"
                    style={{ textTransform: "none" }}
                  >
                    {permiso}
                  </Badge>
                ))}
              </Group>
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
