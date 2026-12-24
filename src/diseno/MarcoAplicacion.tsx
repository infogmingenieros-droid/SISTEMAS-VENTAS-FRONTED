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
  IconPin,
  IconSun,
} from "@tabler/icons-react";
import { type FocusEvent, Fragment, type ReactNode, useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router";
import {
  ITEMS_MENU,
  type ItemMenu,
  itemDeRuta,
  menuPara,
  type SeccionMenu,
} from "@/app/navegacion";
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
        // Exacto si otra opción cuelga de esta ruta (Detracciones › Extracto del BN): una sola
        // opción queda resaltada.
        end={item.ruta === "/" || ITEMS_MENU.some((o) => o.ruta.startsWith(`${item.ruta}/`))}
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
 * Migas de la vista actual (sección › opción › registro) y, en toda vista distinta de Inicio,
 * el botón «Volver»: regresa a la vista anterior del historial (con sus filtros) o, si se entró
 * directo por la dirección, al listado de la ficha o al Inicio.
 */
function Migas({ seccion, actual }: { seccion?: SeccionMenu; actual?: ItemMenu }) {
  const registro = useRegistroAbierto();
  const navegar = useNavigate();
  const { key, pathname } = useLocation();
  // Sección con una opción homónima (Detracciones › Extracto del BN): el nivel lleva a ella.
  const inicioSeccion = seccion?.items.find(
    (item) => item.etiqueta === seccion.titulo && item !== actual,
  );
  return (
    <Group gap="sm" wrap="nowrap" style={{ minWidth: 0 }}>
      {pathname !== "/" && (
        <Button
          variant="subtle"
          color="gray"
          size="compact-sm"
          leftSection={<IconArrowLeft size={16} />}
          onClick={() => (key === "default" ? navegar(registro?.volver ?? "/") : navegar(-1))}
          style={{ flexShrink: 0 }}
        >
          Volver
        </Button>
      )}
      {actual && (
        <Breadcrumbs
          component="nav"
          aria-label="Ruta de navegación"
          separator="›"
          separatorMargin={6}
          className={clases.migas}
        >
          {seccion?.titulo &&
            seccion.titulo !== actual.etiqueta &&
            (inicioSeccion ? (
              <Anchor
                component={Link}
                to={inicioSeccion.ruta}
                size="sm"
                c="dimmed"
                visibleFrom="md"
              >
                {seccion.titulo}
              </Anchor>
            ) : (
              <Text size="sm" c="dimmed" visibleFrom="md">
                {seccion.titulo}
              </Text>
            ))}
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
      )}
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

/** Retardo para desplegar el riel al pasar el puntero (evita aperturas al cruzarlo de paso). */
const RETARDO_DESPLIEGUE = 150;
const RETARDO_REPLIEGUE = 250;

/**
 * Menú lateral en modo riel: colapsado deja una barra fina de íconos que se despliega sobre el
 * contenido al pasar el puntero o al entrar con el teclado, y se recoge al salir. Devuelve si
 * está desplegado y los manejadores para el contenedor.
 */
function useRielDesplegable(colapsado: boolean) {
  const [desplegado, setDesplegado] = useState(false);
  const temporizador = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  // Tras colapsarlo con el botón, el puntero sigue encima: no se despliega hasta que salga.
  const enPausa = useRef(false);
  useEffect(() => () => clearTimeout(temporizador.current), []);
  useEffect(() => {
    if (!colapsado) {
      clearTimeout(temporizador.current);
      setDesplegado(false);
    }
  }, [colapsado]);
  const programar = (valor: boolean, retardo: number) => {
    clearTimeout(temporizador.current);
    temporizador.current = setTimeout(() => setDesplegado(valor), retardo);
  };
  return {
    desplegado: colapsado && desplegado,
    pausar: () => {
      enPausa.current = true;
      clearTimeout(temporizador.current);
      setDesplegado(false);
    },
    recoger: () => {
      clearTimeout(temporizador.current);
      setDesplegado(false);
    },
    manejadores: colapsado
      ? {
          onMouseEnter: () => {
            if (!enPausa.current) {
              programar(true, RETARDO_DESPLIEGUE);
            }
          },
          onMouseLeave: () => {
            enPausa.current = false;
            programar(false, RETARDO_REPLIEGUE);
          },
          onFocus: () => {
            clearTimeout(temporizador.current);
            setDesplegado(true);
          },
          onBlur: (evento: FocusEvent<HTMLElement>) => {
            if (!evento.currentTarget.contains(evento.relatedTarget as Node | null)) {
              programar(false, 0);
            }
          },
        }
      : {},
  };
}

function Marco({ children }: { children: ReactNode }) {
  const [movilAbierto, { toggle: alternarMovil, close: cerrarMovil }] = useDisclosure(false);
  const [preferenciaColapsado, setPreferenciaColapsado] = useLocalStorage({
    key: "gm-ventas:menu-colapsado",
    defaultValue: false,
  });
  const esEscritorio = useMediaQuery("(min-width: 48em)") ?? false;
  const colapsado = esEscritorio && preferenciaColapsado;
  const riel = useRielDesplegable(colapsado);
  // Compacto: solo íconos. En riel desplegado se ven las etiquetas, sobre el contenido.
  const compacto = colapsado && !riel.desplegado;
  const permisos = usePermisos();
  const secciones = menuPara(permisos);
  const { pathname } = useLocation();
  const actual = itemDeRuta(pathname);
  const seccionActual = secciones.find((s) => s.items.includes(actual as ItemMenu));
  const alNavegar = () => {
    cerrarMovil();
    riel.recoger();
  };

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
        className={[
          clases.lateral,
          compacto ? clases.colapsado : "",
          riel.desplegado ? clases.desplegado : "",
        ].join(" ")}
        aria-label="Menú principal"
        {...riel.manejadores}
      >
        <AppShell.Section className={`${clases.marca} ${compacto ? clases.marcaColapsada : ""}`}>
          <img
            src={compacto ? isotipo : logoBlanco}
            alt="GM Ingenieros y Consultores"
            height={compacto ? 30 : 34}
          />
        </AppShell.Section>
        <AppShell.Section
          grow
          component={ScrollArea}
          type="hover"
          scrollbarSize={6}
          className={clases.desplazable}
        >
          <div className={clases.listaMenu}>
            {secciones.map((seccion, indice) => (
              <Fragment key={seccion.titulo ?? "principal"}>
                {seccion.titulo &&
                  (compacto ? (
                    indice > 0 && <div className={clases.separador} />
                  ) : (
                    <div className={clases.seccion}>{seccion.titulo}</div>
                  ))}
                {seccion.items.map((item) => (
                  <EnlaceMenu
                    key={item.ruta}
                    item={item}
                    colapsado={compacto}
                    alNavegar={alNavegar}
                  />
                ))}
              </Fragment>
            ))}
          </div>
        </AppShell.Section>
        <AppShell.Section className={clases.pie} visibleFrom="sm">
          {colapsado ? (
            <Tooltip label="Fijar el menú abierto" position="right" disabled={!compacto}>
              <UnstyledButton
                className={clases.botonColapsar}
                onClick={() => setPreferenciaColapsado(false)}
                aria-label={compacto ? "Expandir menú" : "Fijar menú"}
              >
                {compacto ? (
                  <IconLayoutSidebarLeftExpand size={20} stroke={1.7} />
                ) : (
                  <>
                    <IconPin size={20} stroke={1.7} />
                    <span>Fijar menú</span>
                  </>
                )}
              </UnstyledButton>
            </Tooltip>
          ) : (
            <UnstyledButton
              className={clases.botonColapsar}
              onClick={() => {
                riel.pausar();
                setPreferenciaColapsado(true);
              }}
              aria-label="Ocultar menú"
            >
              <IconLayoutSidebarLeftCollapse size={20} stroke={1.7} />
              <span>Ocultar menú</span>
            </UnstyledButton>
          )}
        </AppShell.Section>
      </AppShell.Navbar>

      <AppShell.Main className={clases.contenido}>
        <div className={clases.contenedor}>{children}</div>
      </AppShell.Main>
    </AppShell>
  );
}
