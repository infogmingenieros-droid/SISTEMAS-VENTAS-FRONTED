import { Badge, Group, Paper, Text, Title } from "@mantine/core";
import fotoBanner from "@/assets/fotos/puente-piura.webp";
import { usePerfil } from "@/sesion/ProveedorSesion";
import { fechaLarga, saludo } from "@/utilidades/formato";
import { nombreDeRol } from "@/utilidades/roles";

/** Saludo con una foto de obra de GM, la fecha de Lima y los roles del usuario. */
export function BannerBienvenida({ ahora = new Date() }: { ahora?: Date }) {
  const perfil = usePerfil();
  const nombre = perfil.nombre_completo.split(/\s+/)[0] ?? perfil.usuario;
  const fecha = fechaLarga(ahora);
  return (
    <Paper
      radius="lg"
      p={{ base: "lg", sm: "xl" }}
      c="white"
      style={{
        backgroundImage: `linear-gradient(100deg, rgba(23, 33, 45, 0.95) 0%, rgba(28, 40, 55, 0.82) 45%, rgba(28, 40, 55, 0.25) 100%), url(${fotoBanner})`,
        backgroundSize: "cover",
        backgroundPosition: "center 60%",
      }}
    >
      <Text size="sm" c="gray.3">
        {fecha.charAt(0).toUpperCase() + fecha.slice(1)}
      </Text>
      <Title order={2} mt={4}>
        {saludo(ahora)}, {nombre}
      </Title>
      <Text c="gray.3" mt={4} maw={560}>
        Sistema de Ventas de GM Ingenieros y Consultores: facturación, detracciones y cobranzas en
        un solo lugar.
      </Text>
      <Group gap="xs" mt="md">
        {perfil.roles.map((rol) => (
          <Badge key={rol} color="hoja" variant="light" radius="sm">
            {nombreDeRol(rol)}
          </Badge>
        ))}
      </Group>
    </Paper>
  );
}
