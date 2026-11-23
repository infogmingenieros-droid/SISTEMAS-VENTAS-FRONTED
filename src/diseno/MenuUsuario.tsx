import { Avatar, Group, Menu, Text, UnstyledButton } from "@mantine/core";
import { IconChevronDown, IconKey, IconLogout } from "@tabler/icons-react";
import { useNavigate } from "react-router";
import { usePerfil, useSesion } from "@/sesion/ProveedorSesion";
import { iniciales, nombreDeRol } from "@/utilidades/roles";

export function MenuUsuario() {
  const perfil = usePerfil();
  const { cerrar } = useSesion();
  const navegar = useNavigate();
  const roles = perfil.roles.map(nombreDeRol).join(" · ");

  return (
    <Menu position="bottom-end" width={260} shadow="md">
      <Menu.Target>
        <UnstyledButton aria-label={`Menú de ${perfil.nombre_completo}`}>
          <Group gap="xs" wrap="nowrap">
            <Avatar color="verde" radius="xl" size={36}>
              {iniciales(perfil.nombre_completo)}
            </Avatar>
            <div style={{ lineHeight: 1.2 }}>
              <Text size="sm" fw={600} visibleFrom="sm" lineClamp={1}>
                {perfil.nombre_completo}
              </Text>
              <Text size="xs" c="dimmed" visibleFrom="sm" lineClamp={1}>
                {roles}
              </Text>
            </div>
            <IconChevronDown size={16} />
          </Group>
        </UnstyledButton>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.Label>
          {perfil.usuario} · {perfil.correo}
        </Menu.Label>
        <Menu.Item leftSection={<IconKey size={16} />} onClick={() => navegar("/cambiar-clave")}>
          Cambiar contraseña
        </Menu.Item>
        <Menu.Divider />
        <Menu.Item color="red" leftSection={<IconLogout size={16} />} onClick={() => void cerrar()}>
          Cerrar sesión
        </Menu.Item>
      </Menu.Dropdown>
    </Menu>
  );
}
