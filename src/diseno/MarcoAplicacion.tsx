import {
  ActionIcon,
  Anchor,
  AppShell,
  Box,
  Breadcrumbs,
  Burger,
  Button,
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
  IconArrowLeft,
  IconLayoutSidebarLeftCollapse,
  IconLayoutSidebarLeftExpand,
  IconMoon,
  IconSun,
} from "@tabler/icons-react";
import { Fragment, type ReactNode } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router";
import { type ItemMenu, itemDeRuta, menuPara } from "@/app/navegacion";
import isotipo from "@/assets/marca/isotipo-gm-blanco.png";
import logoBlanco from "@/assets/marca/logo-gm-blanco.png";
import { BotonAlertas } from "@/diseno/BotonAlertas";
import { BuscadorGlobal } from "@/diseno/BuscadorGlobal";
import clases from "@/diseno/MarcoAplicacion.module.css";
import { MenuUsuario } from "@/diseno/MenuUsuario";
import { ProveedorMigas, useRegistroAbierto } from "@/diseno/migas";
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
 * Migas de la vista actual (sección › opción › registro) y, en las vistas de detalle, el botón
 * «Volver»: regresa a la vista anterior o, si se entró directo, al listado.
 */
function Migas({ seccion, actual }: { seccion?: string | null; actual?: ItemMenu }) {
  const registro = useRegistroAbierto();
  const navegar = useNavigate();
  const { key } = useLocation();
  if (!actual) {
    return null;
  }
  return (
    <Group gap="sm" wrap="nowrap" style={{ minWidth: 0 }}>
      {registro && (
        <Button
          variant="subtle"
          color="gray"
          size="compact-sm"
          leftSection={<IconArrowLeft size={16} />}
          onClick={() => (key === "default" ? navegar(registro.volver) : navegar(-1))}
          style={{ flexShrink: 0 }}
        >
          Volver
        </Button>
      )}
      <Breadcrumbs
        component="nav"
        aria-label="Ruta de navegación"
        separator="›"
        separatorMargin={6}
        className={clases.migas}
      >
        {seccion && (
          <Text size="sm" c="dimmed" visibleFrom="md">
            {seccion}
          </Text>
        )}
        {registro ? (
          <Anchor component={Link} to={registro.volver} size="sm" c="dimmed">
            {actual.etiqueta}
          </Anchor>
        ) : (
          <Text size="sm" fw={600} aria-current="page">
            {actual.etiqueta}
          </Text>
        )}
        {registro && (
          <Text size="sm" fw={600} truncate aria-current="page" title={registro.nombre}>
            {registro.nombre}
          </Text>
        )}
      </Breadcrumbs>
    </Group>
  );
}

/**
 * Marco de la aplicación: menú lateral colapsable (solo con las opciones que permite el rol),
 * barra superior fija translúcida (migas, búsqueda rápida, alertas, tema y usuario) y área de
 * contenido.
 */
export function MarcoAplicacion({ children }: { children: ReactNode }) {
  return (
    <ProveedorMigas>
      <Marco>{children}</Marco>
    </ProveedorMigas>
  );
}

function Marco({ children }: { children: ReactNode }) {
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
          <Migas seccion={seccionActual} actual={actual} />
        </Box>
        <Group gap="sm" wrap="nowrap">
          <BuscadorGlobal />
          <BotonAlertas />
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
