import {
  ActionIcon,
  Group,
  Loader,
  Modal,
  ScrollArea,
  Stack,
  Text,
  TextInput,
  Tooltip,
  UnstyledButton,
} from "@mantine/core";
import { useDebouncedValue, useDisclosure, useHotkeys } from "@mantine/hooks";
import { IconBriefcase, IconBuilding, IconReceipt, IconSearch } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { type KeyboardEvent, type ReactNode, useState } from "react";
import { useNavigate } from "react-router";
import clases from "@/diseno/MarcoAplicacion.module.css";
import { consultasClientes } from "@/modulos/clientes/consultas";
import { consultasFacturacion } from "@/modulos/facturacion/consultas";
import { consultasProyectos } from "@/modulos/proyectos/consultas";
import { usePermisos } from "@/sesion/permisos";
import { formatearFecha, formatearMoneda } from "@/utilidades/formato";

const POR_GRUPO = 5;

interface Resultado {
  clave: string;
  grupo: "Clientes" | "Proyectos" | "Comprobantes";
  titulo: string;
  detalle?: string;
  ruta: string;
}

const ICONOS: Record<Resultado["grupo"], ReactNode> = {
  Clientes: <IconBuilding size={16} aria-hidden />,
  Proyectos: <IconBriefcase size={16} aria-hidden />,
  Comprobantes: <IconReceipt size={16} aria-hidden />,
};

/** «E001-325», «325» o «e001 325» → 325 (el correlativo del comprobante), o null. */
export function correlativoBuscado(texto: string): number | null {
  const coincidencia = /^(?:[A-Za-z]\d{3}[\s-]*)?0*(\d{1,8})$/.exec(texto.trim());
  return coincidencia ? Number(coincidencia[1]) : null;
}

function PanelBusqueda({ alElegir }: { alElegir: (ruta: string) => void }) {
  const { tiene } = usePermisos();
  const [busqueda, setBusqueda] = useState("");
  const [texto] = useDebouncedValue(busqueda.trim(), 300);
  const [activo, setActivo] = useState(0);
  const buscar = texto.length >= 2;
  const correlativo = correlativoBuscado(texto);
  const clientes = useQuery({
    ...consultasClientes.lista({ texto, limite: POR_GRUPO }),
    enabled: buscar && tiene("clientes:leer"),
  });
  const proyectos = useQuery({
    ...consultasProyectos.lista({ texto, limite: POR_GRUPO }),
    enabled: buscar && tiene("proyectos:leer"),
  });
  const comprobantes = useQuery({
    ...consultasFacturacion.comprobantes({
      correlativo: correlativo ?? undefined,
      desplazamiento: 0,
      limite: POR_GRUPO,
    }),
    enabled: correlativo !== null && tiene("comprobantes:leer"),
  });

  const resultados: Resultado[] = buscar
    ? [
        ...(clientes.data?.items ?? []).map((c) => ({
          clave: `c${c.id_contratante}`,
          grupo: "Clientes" as const,
          titulo: c.nombre_empresa,
          detalle: c.nro_documento,
          ruta: `/clientes/${c.id_contratante}`,
        })),
        ...(proyectos.data?.items ?? []).map((p) => ({
          clave: `p${p.id_proyecto}`,
          grupo: "Proyectos" as const,
          titulo: p.nombre,
          detalle: p.clientes.map((c) => c.nombre_empresa).join(" · "),
          ruta: `/proyectos/${p.id_proyecto}`,
        })),
        ...(correlativo !== null ? (comprobantes.data?.items ?? []) : []).map((c) => ({
          clave: `f${c.id_comprobante}`,
          grupo: "Comprobantes" as const,
          titulo: `${c.tipo_comprobante === "NC" ? "Nota de crédito" : "Factura"} ${c.serie}-${c.correlativo}`,
          detalle: `${c.cliente_razon_social} · ${formatearFecha(c.fecha_emision)} · ${formatearMoneda(c.total, c.moneda)}`,
          ruta: `/comprobantes/${c.id_comprobante}`,
        })),
      ]
    : [];
  const cargando = [clientes, proyectos, comprobantes].some((c) => c.isFetching);
  const indice = Math.min(activo, Math.max(resultados.length - 1, 0));
  const total = Math.max(resultados.length, 1);

  const alTeclear = (evento: KeyboardEvent<HTMLInputElement>) => {
    if (evento.key === "ArrowDown") {
      evento.preventDefault();
      setActivo((indice + 1) % total);
    } else if (evento.key === "ArrowUp") {
      evento.preventDefault();
      setActivo((indice - 1 + total) % total);
    } else if (evento.key === "Enter" && resultados[indice]) {
      evento.preventDefault();
      alElegir(resultados[indice].ruta);
    }
  };

  return (
    <Stack gap="sm">
      <TextInput
        data-autofocus
        size="md"
        leftSection={<IconSearch size={18} />}
        placeholder="Cliente, RUC, proyecto o comprobante (E001-325)"
        aria-label="Texto a buscar"
        value={busqueda}
        onChange={(evento) => {
          setBusqueda(evento.currentTarget.value);
          setActivo(0);
        }}
        onKeyDown={alTeclear}
      />
      {!buscar ? (
        <Text size="sm" c="dimmed" ta="center" py="lg">
          Escriba al menos 2 caracteres: razón social, RUC, proyecto o número de comprobante.
        </Text>
      ) : resultados.length === 0 ? (
        <Group justify="center" py="lg" gap="xs">
          {cargando && <Loader size="xs" />}
          <Text size="sm" c="dimmed">
            {cargando ? "Buscando…" : "Sin resultados."}
          </Text>
        </Group>
      ) : (
        <ScrollArea.Autosize mah="55vh">
          <Stack gap={2} role="listbox" aria-label="Resultados de la búsqueda">
            {resultados.map((r, i) => (
              <div key={r.clave} role="presentation">
                {(i === 0 || resultados[i - 1]?.grupo !== r.grupo) && (
                  <Text size="xs" fw={600} c="dimmed" tt="uppercase" lts="0.04em" px="sm" pt="sm">
                    {r.grupo}
                  </Text>
                )}
                <UnstyledButton
                  role="option"
                  aria-selected={i === indice}
                  data-activo={i === indice || undefined}
                  className={clases.resultado}
                  onMouseEnter={() => setActivo(i)}
                  onClick={() => alElegir(r.ruta)}
                >
                  {ICONOS[r.grupo]}
                  <div style={{ minWidth: 0 }}>
                    <Text size="sm" fw={600} truncate>
                      {r.titulo}
                    </Text>
                    {r.detalle && (
                      <Text size="xs" c="dimmed" truncate>
                        {r.detalle}
                      </Text>
                    )}
                  </div>
                </UnstyledButton>
              </div>
            ))}
          </Stack>
        </ScrollArea.Autosize>
      )}
    </Stack>
  );
}

/**
 * Búsqueda rápida global (Ctrl+K o ⌘K): clientes, proyectos y comprobantes por número, según
 * los permisos del usuario.
 */
export function BuscadorGlobal() {
  const [abierto, { open: abrir, close: cerrar }] = useDisclosure(false);
  const navegar = useNavigate();
  useHotkeys([["mod+K", abrir]], []);

  return (
    <>
      <UnstyledButton
        className={clases.buscador}
        onClick={abrir}
        aria-label="Buscar (Ctrl+K)"
        visibleFrom="sm"
      >
        <IconSearch size={16} aria-hidden />
        <span className={clases.buscadorTexto}>Buscar…</span>
        <kbd className="gm-tecla">Ctrl K</kbd>
      </UnstyledButton>
      <Tooltip label="Buscar (Ctrl+K)">
        <ActionIcon variant="default" size="lg" aria-label="Buscar" onClick={abrir} hiddenFrom="sm">
          <IconSearch size={18} />
        </ActionIcon>
      </Tooltip>
      <Modal opened={abierto} onClose={cerrar} title="Búsqueda rápida" size="lg" yOffset="12vh">
        <PanelBusqueda
          alElegir={(ruta) => {
            cerrar();
            navegar(ruta);
          }}
        />
      </Modal>
    </>
  );
}
