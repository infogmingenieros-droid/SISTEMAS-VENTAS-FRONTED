import { Badge, Group, Paper, Text, Title } from "@mantine/core";
import fotoBanner from "@/assets/fotos/puente-piura.webp";
import { usePerfil } from "@/sesion/ProveedorSesion";
import { fechaLarga, saludo } from "@/utilidades/formato";
import { nombreDeRol } from "@/utilidades/roles";

/**
 * Velo direccional: oscuro solo detrás del texto (contraste AA del blanco y del gris claro) y
 * transparente a la derecha, donde la foto se ve nítida y sin filtros.
 */
const VELO =
  "linear-gradient(90deg, rgba(17, 25, 35, 0.94) 0%, rgba(20, 30, 42, 0.86) 38%, rgba(23, 33, 45, 0.5) 56%, rgba(28, 40, 55, 0) 76%)";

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
        backgroundImage: `${VELO}, url(${fotoBanner})`,
        backgroundSize: "cover",
        backgroundPosition: "center 60%",
        textShadow: "0 1px 2px rgba(0, 0, 0, 0.35)",
      }}
    >
      <Text size="sm" c="gray.2">
        {fecha.charAt(0).toUpperCase() + fecha.slice(1)}
      </Text>
      <Title order={2} mt={4}>
        {saludo(ahora)}, {nombre}
      </Title>
      <Text c="gray.2" mt={4} maw={520}>
        Sistema de Ventas de GM Ingenieros y Consultores: facturación, detracciones y cobranzas en
        un solo lugar.
      </Text>
      <Group gap="xs" mt="md">
        {perfil.roles.map((rol) => (
          <Badge key={rol} variant="transparent" radius="xl" className="gm-insignia-vidrio">
            {nombreDeRol(rol)}
          </Badge>
        ))}
      </Group>
    </Paper>
  );
}
