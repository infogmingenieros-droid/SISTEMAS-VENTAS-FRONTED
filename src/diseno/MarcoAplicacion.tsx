import {
  ActionIcon,
  AppShell,
  Box,
  Burger,
  Group,
  ScrollArea,
  Text,
  Tooltip,
  UnstyledButton,
  useComputedColorScheme,
  useMantineColorScheme,
} from "@mantine/core";
import { useDisclosure, useLocalStorage, useMediaQuery } from "@mantine/hooks";
import {
  IconLayoutSidebarLeftCollapse,
  IconLayoutSidebarLeftExpand,
  IconMoon,
  IconSun,
} from "@tabler/icons-react";
import { Fragment, type ReactNode } from "react";
import { NavLink, useLocation } from "react-router";
import { type ItemMenu, itemDeRuta, menuPara } from "@/app/navegacion";
import isotipo from "@/assets/marca/isotipo-gm-blanco.png";
import logoBlanco from "@/assets/marca/logo-gm-blanco.png";
import clases from "@/diseno/MarcoAplicacion.module.css";
import { MenuUsuario } from "@/diseno/MenuUsuario";
import { usePermisos } from "@/sesion/permisos";

const ANCHO_MENU = 272;
const ANCHO_MENU_COLAPSADO = 76;

function EnlaceMenu({
  item,
  colapsado,
  alNavegar,
}: {
  item: ItemMenu;
  colapsado: boolean;
  alNavegar: () => void;
}) {
  const Icono = item.icono;
  return (
    <Tooltip label={item.etiqueta} position="right" disabled={!colapsado}>
      <NavLink
        to={item.ruta}
        end={item.ruta === "/"}
        className={clases.enlace}
        onClick={alNavegar}
        aria-label={colapsado ? item.etiqueta : undefined}
      >
        <Icono size={20} stroke={1.7} className={clases.icono} />
        {!colapsado && <span>{item.etiqueta}</span>}
      </NavLink>
    </Tooltip>
  );
}

function BotonTema() {
  const { setColorScheme } = useMantineColorScheme();
  const actual = useComputedColorScheme("light", { getInitialValueInEffect: true });
  const siguiente = actual === "dark" ? "light" : "dark";
  const etiqueta = siguiente === "dark" ? "Usar tema oscuro" : "Usar tema claro";
  return (
    <Tooltip label={etiqueta}>
      <ActionIcon
        variant="default"
        size="lg"
        aria-label={etiqueta}
        onClick={() => setColorScheme(siguiente)}
      >
        {actual === "dark" ? <IconSun size={18} /> : <IconMoon size={18} />}
      </ActionIcon>
    </Tooltip>
  );
}

/**
 * Marco de la aplicación: menú lateral colapsable (solo con las opciones que permite el rol),
 * encabezado con el usuario y área de contenido.
 */
export function MarcoAplicacion({ children }: { children: ReactNode }) {
  const [movilAbierto, { toggle: alternarMovil, close: cerrarMovil }] = useDisclosure(false);
  const [preferenciaColapsado, setPreferenciaColapsado] = useLocalStorage({
    key: "gm-ventas:menu-colapsado",
    defaultValue: false,
  });
  const esEscritorio = useMediaQuery("(min-width: 48em)") ?? false;
  const colapsado = esEscritorio && preferenciaColapsado;
  const permisos = usePermisos();
  const secciones = menuPara(permisos);
  const { pathname } = useLocation();
  const actual = itemDeRuta(pathname);
  const seccionActual = secciones.find((s) => s.items.includes(actual as ItemMenu))?.titulo;

  return (
    <AppShell
      layout="alt"
      header={{ height: 64 }}
      navbar={{
        width: colapsado ? ANCHO_MENU_COLAPSADO : ANCHO_MENU,
        breakpoint: "sm",
        collapsed: { mobile: !movilAbierto },
      }}
      padding="lg"
    >
      <AppShell.Header className={clases.encabezado}>
        <Burger
          opened={movilAbierto}
          onClick={alternarMovil}
          hiddenFrom="sm"
          size="sm"
          aria-label="Abrir menú"
        />
        <Box style={{ flex: 1, minWidth: 0 }}>
          {actual && (
            <Text size="sm" c="dimmed" truncate>
              {seccionActual ? `${seccionActual} › ` : ""}
              <Text span fw={600} c="var(--mantine-color-text)">
                {actual.etiqueta}
              </Text>
            </Text>
          )}
        </Box>
        <Group gap="sm" wrap="nowrap">
          <BotonTema />
          <MenuUsuario />
        </Group>
      </AppShell.Header>

      <AppShell.Navbar
        className={`${clases.lateral} ${colapsado ? clases.colapsado : ""}`}
        aria-label="Menú principal"
      >
        <AppShell.Section className={`${clases.marca} ${colapsado ? clases.marcaColapsada : ""}`}>
          <img
            src={colapsado ? isotipo : logoBlanco}
            alt="GM Ingenieros y Consultores"
            height={colapsado ? 32 : 38}
          />
        </AppShell.Section>
        <AppShell.Section grow component={ScrollArea} px="sm" pb="sm">
          {secciones.map((seccion, indice) => (
            <Fragment key={seccion.titulo ?? "principal"}>
              {seccion.titulo &&
                (colapsado ? (
                  indice > 0 && <div className={clases.separador} />
                ) : (
                  <div className={clases.seccion}>{seccion.titulo}</div>
                ))}
              {seccion.items.map((item) => (
                <EnlaceMenu
                  key={item.ruta}
                  item={item}
                  colapsado={colapsado}
                  alNavegar={cerrarMovil}
                />
              ))}
            </Fragment>
          ))}
        </AppShell.Section>
        <AppShell.Section className={clases.pie} visibleFrom="sm">
          <UnstyledButton
            className={clases.botonColapsar}
            onClick={() => setPreferenciaColapsado(!preferenciaColapsado)}
            aria-label={colapsado ? "Expandir menú" : "Colapsar menú"}
          >
            {colapsado ? (
              <IconLayoutSidebarLeftExpand size={20} stroke={1.7} />
            ) : (
              <>
                <IconLayoutSidebarLeftCollapse size={20} stroke={1.7} />
                <span>Colapsar menú</span>
              </>
            )}
          </UnstyledButton>
        </AppShell.Section>
      </AppShell.Navbar>

      <AppShell.Main className={clases.contenido}>
        <div className={clases.contenedor}>{children}</div>
      </AppShell.Main>
    </AppShell>
  );
}
