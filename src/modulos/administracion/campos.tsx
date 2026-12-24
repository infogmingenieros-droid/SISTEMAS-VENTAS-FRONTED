import {
  ActionIcon,
  Checkbox,
  CopyButton,
  Group,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  type TextInputProps,
  Tooltip,
} from "@mantine/core";
import { IconCheck, IconCopy, IconRefresh } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { consultasReferencia } from "@/api/referencias";
import { agruparPorModulo, generarClaveTemporal } from "@/modulos/administracion/consultas";

/** Nombre corto de cada permiso, para las insignias de los roles (el detalle va en el globo). */
const NOMBRES_PERMISO: Record<string, string> = {
  "usuarios:gestionar": "Usuarios y roles",
  "parametros:gestionar": "Parámetros",
  "auditoria:leer": "Consultar",
  "clientes:leer": "Consultar",
  "clientes:escribir": "Crear y editar",
  "proyectos:leer": "Consultar",
  "proyectos:escribir": "Crear y editar",
  "comprobantes:leer": "Consultar",
  "comprobantes:borrador": "Preparar borradores",
  "comprobantes:emitir": "Emitir",
  "comprobantes:anular": "Anular",
  "detracciones:leer": "Consultar",
  "detracciones:gestionar": "Registrar y actualizar",
  "cobranzas:leer": "Consultar",
  "cobranzas:registrar": "Registrar depósitos",
  "conciliacion:gestionar": "Conciliar bancos",
  "ajustes:aprobar_menor": "Aprobar ajustes menores",
  "ajustes:aprobar_mayor": "Aprobar ajustes mayores",
  "reportes:leer": "Operativos",
  "reportes:gerenciales": "Gerenciales",
};

/** Nombre corto de un permiso; uno nuevo sin nombre propio usa su descripción. */
export function nombreCortoPermiso(codigo: string, descripcion?: string): string {
  return NOMBRES_PERMISO[codigo] ?? descripcion ?? codigo;
}

/**
 * Contraseña temporal visible, con botones para generarla y copiarla. Solo la clave va en
 * monoespaciada (se distinguen mejor sus caracteres); la etiqueta y la ayuda, en la letra normal.
 */
export function CampoClaveTemporal({
  value = "",
  onChange,
  ...props
}: { value?: string; onChange: (valor: string) => void } & Omit<
  TextInputProps,
  "value" | "onChange"
>) {
  return (
    <TextInput
      label="Contraseña temporal"
      description="Entréguela al usuario por un medio seguro: deberá cambiarla al ingresar."
      styles={{ input: { fontFamily: "var(--mantine-font-family-monospace)" } }}
      value={value}
      onChange={(evento) => onChange(evento.currentTarget.value)}
      rightSectionWidth={68}
      rightSection={
        <Group gap={2} wrap="nowrap">
          <Tooltip label="Generar otra">
            <ActionIcon
              variant="subtle"
              aria-label="Generar contraseña"
              onClick={() => onChange(generarClaveTemporal())}
            >
              <IconRefresh size={16} />
            </ActionIcon>
          </Tooltip>
          <CopyButton value={value}>
            {({ copied, copy }) => (
              <Tooltip label={copied ? "Copiada" : "Copiar"}>
                <ActionIcon
                  variant="subtle"
                  aria-label="Copiar contraseña"
                  onClick={copy}
                  disabled={!value}
                >
                  {copied ? <IconCheck size={16} /> : <IconCopy size={16} />}
                </ActionIcon>
              </Tooltip>
            )}
          </CopyButton>
        </Group>
      }
      {...props}
    />
  );
}

/**
 * Casillas de los roles del sistema (value = códigos de rol). Sin `etiqueta` (cuando la tarjeta
 * ya lleva el título «Roles»), el grupo se nombra solo para los lectores de pantalla.
 */
export function CasillasRoles({
  value = [],
  onChange,
  error,
  etiqueta = "Roles",
}: {
  value?: string[];
  onChange: (roles: string[]) => void;
  error?: string;
  etiqueta?: string | null;
}) {
  const roles = useQuery(consultasReferencia.roles());
  return (
    <Checkbox.Group
      label={etiqueta ?? undefined}
      aria-label={etiqueta ? undefined : "Roles"}
      value={value}
      onChange={onChange}
      error={error}
    >
      <SimpleGrid cols={{ base: 1, sm: 2 }} mt={etiqueta ? "xs" : 0}>
        {(roles.data ?? []).map((rol) => (
          <Checkbox
            key={rol.codigo}
            value={rol.codigo}
            label={rol.nombre}
            description={rol.descripcion}
          />
        ))}
      </SimpleGrid>
    </Checkbox.Group>
  );
}

/**
 * Casillas de permisos agrupadas por módulo. Con `soloLecturaOperativa` se ofrecen solo los
 * de lectura de módulos operativos, los únicos que el backend permite asignar a una persona.
 */
export function CasillasPermisos({
  value = [],
  onChange,
  soloLecturaOperativa = false,
  deshabilitado = false,
}: {
  value?: string[];
  onChange: (permisos: string[]) => void;
  soloLecturaOperativa?: boolean;
  deshabilitado?: boolean;
}) {
  const permisos = useQuery(consultasReferencia.permisos());
  const disponibles = (permisos.data ?? []).filter(
    (p) => !soloLecturaOperativa || p.es_lectura_operativa,
  );
  return (
    <Checkbox.Group value={value} onChange={onChange}>
      <Stack gap="md">
        {agruparPorModulo(disponibles).map(([modulo, lista]) => (
          <div key={modulo}>
            <Text size="xs" c="dimmed" fw={600} tt="uppercase" lts="0.04em" mb={6}>
              {modulo}
            </Text>
            <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="xs">
              {lista.map((p) => (
                <Checkbox
                  key={p.codigo}
                  value={p.codigo}
                  label={p.descripcion}
                  disabled={deshabilitado}
                />
              ))}
            </SimpleGrid>
          </div>
        ))}
      </Stack>
    </Checkbox.Group>
  );
}
