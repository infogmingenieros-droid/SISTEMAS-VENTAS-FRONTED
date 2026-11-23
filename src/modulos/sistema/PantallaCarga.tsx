import { Center, Loader, Stack, Text } from "@mantine/core";
import { COLORES_MARCA } from "@/app/tema";
import logoBlanco from "@/assets/marca/logo-gm-blanco.png";

/** Pantalla completa mientras se recupera la sesión al abrir la aplicación. */
export function PantallaCarga() {
  return (
    <Center h="100dvh" bg={COLORES_MARCA.marino}>
      <Stack align="center" gap="lg">
        <img src={logoBlanco} alt="GM Ingenieros y Consultores" width={260} height={49} />
        <Loader color="hoja" type="dots" aria-label="Cargando" />
        <Text c="gray.4" size="sm">
          Verificando su sesión…
        </Text>
      </Stack>
    </Center>
  );
}
