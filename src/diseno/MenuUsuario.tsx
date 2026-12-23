import { Avatar, Badge, Group, Menu, Text, UnstyledButton } from "@mantine/core";
import { IconChevronDown, IconKey, IconLogout, IconShieldCheck } from "@tabler/icons-react";
import { useNavigate } from "react-router";
import clases from "@/diseno/MarcoAplicacion.module.css";
import { usePerfil, useSesion } from "@/sesion/ProveedorSesion";
import { iniciales, nombreDeRol } from "@/utilidades/roles";

/**
 * Menú de la cuenta: cabecera con avatar, nombre y correo; el rol como insignia sobria con
 * escudo; cambio de contraseña y cierre de sesión (en rojo suave, separado).
 */
export function MenuUsuario() {
  const perfil = usePerfil();
  const { cerrar } = useSesion();
  const navegar = useNavigate();
  const roles = perfil.roles.map(nombreDeRol);

  return (
    <Menu position="bottom-end" width={300} shadow="lg" radius="lg" offset={8}>
      <Menu.Target>
        <UnstyledButton className={clases.usuario} aria-label={`Menú de ${perfil.nombre_completo}`}>
          <Group gap="xs" wrap="nowrap">
            <Avatar color="verde" radius="xl" size={34}>
              {iniciales(perfil.nombre_completo)}
            </Avatar>
            <div style={{ lineHeight: 1.2, minWidth: 0 }}>
              <Text size="sm" fw={600} visibleFrom="sm" lineClamp={1} maw={180}>
                {perfil.nombre_completo}
              </Text>
              <Text size="xs" c="dimmed" visibleFrom="sm" lineClamp={1} maw={180}>
                {roles.join(" · ")}
              </Text>
            </div>
            <IconChevronDown size={16} color="var(--mantine-color-dimmed)" aria-hidden />
          </Group>
        </UnstyledButton>
      </Menu.Target>
      <Menu.Dropdown p={6}>
        <div className={clases.cabeceraUsuario}>
          <Avatar color="verde" radius="xl" size={44}>
            {iniciales(perfil.nombre_completo)}
          </Avatar>
          <div style={{ minWidth: 0, flex: 1 }}>
            <Text fw={700} size="sm" lineClamp={2}>
              {perfil.nombre_completo}
            </Text>
            <Text size="xs" c="dimmed" truncate="end" title={perfil.correo}>
              {perfil.correo}
            </Text>
            <Group gap={4} mt={8}>
              {roles.map((rol) => (
                <Badge
                  key={rol}
                  variant="default"
                  radius="sm"
                  size="sm"
                  fw={600}
                  leftSection={<IconShieldCheck size={12} stroke={1.8} aria-hidden />}
                >
                  {rol}
                </Badge>
              ))}
            </Group>
          </div>
        </div>
        <Menu.Divider />
        <Menu.Item
          leftSection={<IconKey size={16} stroke={1.7} />}
          onClick={() => navegar("/cambiar-clave")}
        >
          Cambiar contraseña
        </Menu.Item>
        <Menu.Divider />
        <Menu.Item
          color="red"
          leftSection={<IconLogout size={16} stroke={1.7} />}
          onClick={() => void cerrar()}
        >
          Cerrar sesión
        </Menu.Item>
      </Menu.Dropdown>
    </Menu>
  );
}
