import { Card, Group, SimpleGrid, Text, ThemeIcon, Title, UnstyledButton } from "@mantine/core";
import { IconArrowRight } from "@tabler/icons-react";
import { Link } from "react-router";
import { ITEMS_MENU } from "@/app/navegacion";
import { usePermisos } from "@/sesion/permisos";

/** Tareas frecuentes, en orden de uso; cada usuario ve solo las que su rol permite. */
const RUTAS_FRECUENTES = [
  "/borradores",
  "/cobranzas/depositos",
  "/detracciones",
  "/comprobantes",
  "/cobranzas/conciliacion",
  "/reportes/cuentas-por-cobrar",
  "/reportes/experiencia",
  "/clientes",
  "/proyectos",
  "/auditoria",
];

export function AccesosRapidos() {
  const { tieneAlguno } = usePermisos();
  const items = RUTAS_FRECUENTES.flatMap((ruta) => {
    const item = ITEMS_MENU.find((candidato) => candidato.ruta === ruta);
    return item && tieneAlguno(item.permisos) ? [item] : [];
  }).slice(0, 6);
  if (items.length === 0) {
    return null;
  }
  return (
    <section aria-labelledby="titulo-accesos">
      <Title order={3} fz="lg" mb="sm" id="titulo-accesos">
        Accesos rápidos
      </Title>
      <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="md">
        {items.map((item) => {
          const Icono = item.icono;
          return (
            <UnstyledButton key={item.ruta} component={Link} to={item.ruta}>
              <Card padding="md" h="100%" className="gm-tarjeta-enlace">
                <Group wrap="nowrap" align="flex-start" gap="md">
                  <ThemeIcon variant="light" size={40} radius="md">
                    <Icono size={22} stroke={1.7} />
                  </ThemeIcon>
                  <div style={{ flex: 1 }}>
                    <Text fw={600}>{item.etiqueta}</Text>
                    <Text size="sm" c="dimmed" mt={2}>
                      {item.descripcion}
                    </Text>
                  </div>
                  <IconArrowRight size={18} color="var(--mantine-color-dimmed)" />
                </Group>
              </Card>
            </UnstyledButton>
          );
        })}
      </SimpleGrid>
    </section>
  );
}
