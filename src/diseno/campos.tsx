import {
  MultiSelect,
  type MultiSelectProps,
  NumberInput,
  type NumberInputProps,
  Select,
  type SelectProps,
} from "@mantine/core";
import { DatePickerInput, type DatePickerInputProps } from "@mantine/dates";
import { useDebouncedValue } from "@mantine/hooks";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { api, resultado } from "@/api/cliente";
import { consultasReferencia } from "@/api/referencias";
import { consultasClientes } from "@/modulos/clientes/consultas";
import { simboloMoneda } from "@/utilidades/formato";

const sinFiltroLocal: SelectProps["filter"] = ({ options }) => options;

/** Cliente por RUC o razón social, buscado en el servidor (value = id_contratante). */
export function SelectorCliente({
  soloActivos = true,
  ...props
}: { soloActivos?: boolean } & Omit<SelectProps, "data" | "searchValue" | "onSearchChange">) {
  const [busqueda, setBusqueda] = useState("");
  const [texto] = useDebouncedValue(busqueda, 300);
  const lista = useQuery({
    ...consultasClientes.lista({ texto, activo: soloActivos ? true : undefined, limite: 20 }),
    placeholderData: keepPreviousData,
  });
  const valor = typeof props.value === "string" ? props.value : null;
  const enLista = lista.data?.items.some((c) => String(c.id_contratante) === valor);
  const seleccionado = useQuery({
    ...consultasClientes.detalle(Number(valor)),
    enabled: valor !== null && !enLista,
  });
  const opciones = new Map<string, string>();
  if (seleccionado.data) {
    const c = seleccionado.data;
    opciones.set(String(c.id_contratante), `${c.nro_documento} · ${c.nombre_empresa}`);
  }
  for (const c of lista.data?.items ?? []) {
    opciones.set(String(c.id_contratante), `${c.nro_documento} · ${c.nombre_empresa}`);
  }
  return (
    <Select
      searchable
      clearable
      placeholder="Busque por RUC o razón social"
      nothingFoundMessage={lista.isFetching ? "Buscando…" : "Sin coincidencias"}
      data={[...opciones].map(([value, label]) => ({ value, label }))}
      searchValue={busqueda}
      onSearchChange={setBusqueda}
      filter={sinFiltroLocal}
      {...props}
    />
  );
}

/** Distritos, provincias o departamentos (ubigeo INEI) buscados en el servidor. */
export function SelectorUbigeos({
  conocidos = [],
  ...props
}: {
  /** Etiquetas de los códigos ya seleccionados (para mostrarlos sin volver a buscarlos). */
  conocidos?: readonly { value: string; label: string }[];
} & Omit<MultiSelectProps, "data" | "searchValue" | "onSearchChange">) {
  const [busqueda, setBusqueda] = useState("");
  const [texto] = useDebouncedValue(busqueda, 300);
  const consulta = useQuery({
    queryKey: ["referencias", "ubigeos", texto],
    queryFn: ({ signal }) =>
      resultado(api.GET("/api/v1/ubigeos", { params: { query: { texto, limite: 20 } }, signal })),
    enabled: texto.length >= 3,
    placeholderData: keepPreviousData,
  });
  const opciones = new Map(conocidos.map((o) => [o.value, o.label]));
  for (const u of consulta.data ?? []) {
    opciones.set(u.codigo, [u.distrito, u.provincia, u.departamento].filter(Boolean).join(", "));
  }
  return (
    <MultiSelect
      searchable
      clearable
      placeholder="Escriba al menos 3 letras"
      nothingFoundMessage={texto.length < 3 ? "Escriba al menos 3 letras" : "Sin coincidencias"}
      data={[...opciones].map(([value, label]) => ({ value, label }))}
      searchValue={busqueda}
      onSearchChange={setBusqueda}
      filter={({ options }) => options}
      {...props}
    />
  );
}

/** Línea de servicio del catálogo (value = id_linea_servicio). */
export function SelectorLineaServicio(props: Omit<SelectProps, "data">) {
  const lineas = useQuery(consultasReferencia.lineasServicio());
  return (
    <Select
      placeholder="Seleccione la línea de servicio"
      data={(lineas.data ?? []).map((l) => ({
        value: String(l.id_linea_servicio),
        label: l.nombre,
      }))}
      {...props}
    />
  );
}

export const MONEDAS = [
  { value: "PEN", label: "Soles (PEN)" },
  { value: "USD", label: "Dólares (USD)" },
];

/** Monto con dos decimales y separador de miles; el valor se convierte con `montoParaApi`. */
export function CampoMonto({ moneda, ...props }: { moneda?: string } & NumberInputProps) {
  return (
    <NumberInput
      decimalScale={2}
      fixedDecimalScale
      thousandSeparator=","
      decimalSeparator="."
      hideControls
      leftSection={moneda ? simboloMoneda(moneda) : undefined}
      leftSectionWidth={moneda ? 48 : undefined}
      leftSectionProps={{ style: { fontSize: "var(--mantine-font-size-xs)", fontWeight: 600 } }}
      classNames={{ input: "gm-numero" }}
      {...props}
    />
  );
}

/** Fecha «dd/mm/aaaa»; el valor es «YYYY-MM-DD», el mismo formato del backend. */
export function CampoFecha(props: DatePickerInputProps) {
  return <DatePickerInput valueFormat="DD/MM/YYYY" clearable placeholder="dd/mm/aaaa" {...props} />;
}
