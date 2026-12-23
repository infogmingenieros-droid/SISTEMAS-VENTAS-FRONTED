import {
  Alert,
  Button,
  Group,
  NumberInput,
  SegmentedControl,
  Select,
  SimpleGrid,
  Stack,
  Switch,
  Text,
  Textarea,
  TextInput,
} from "@mantine/core";
import { schemaResolver, useForm } from "@mantine/form";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { z } from "zod/v4";
import { api, resultado } from "@/api/cliente";
import { mensajeDeError } from "@/api/errores";
import type { ContratoSalida, ProyectoDetalle } from "@/api/esquema";
import { consultasReferencia } from "@/api/referencias";
import { CampoFecha, CampoMonto, MONEDAS } from "@/diseno/campos";
import { Etiqueta } from "@/diseno/Etiqueta";
import { cambiosDe, erroresPorCampo, textoOpcional } from "@/diseno/formularios";
import { InsigniaMoneda } from "@/diseno/Insignias";
import { PieDialogo } from "@/diseno/PieDialogo";
import { TarjetaResumen } from "@/diseno/TarjetaResumen";
import { consultasProyectos, nombreContrato, TIPOS_CONTRATO } from "@/modulos/proyectos/consultas";
import { conIgv } from "@/utilidades/decimal";
import { formatearMoneda, hoyEnLima } from "@/utilidades/formato";
import { montoParaApi, montoParaCampo, type ValorNumerico } from "@/utilidades/montos";

type TipoContrato = keyof typeof TIPOS_CONTRATO;

interface ValoresContrato {
  id_contratante: string | null;
  tipo_contrato: TipoContrato;
  numero_documento: string;
  objeto: string;
  fecha_suscripcion: string | null;
  fecha_inicio: string | null;
  fecha_fin: string | null;
  moneda: string;
  importe_total: ValorNumerico;
  variacion_importe: ValorNumerico;
  nombre_consorcio: string;
  porcentaje_participacion: ValorNumerico;
  observacion: string;
  activo: boolean;
}

const esquema = z
  .object({
    id_contratante: z.string({ error: "Seleccione el cliente." }).nullable(),
    tipo_contrato: z.enum(["PRINCIPAL", "ADENDA", "MODIFICATORIA"]),
    numero_documento: z.string().trim().max(150, { error: "Máximo 150 caracteres." }),
    objeto: z.string().max(2000, { error: "Máximo 2000 caracteres." }),
    fecha_suscripcion: z.string().nullable(),
    fecha_inicio: z.string().nullable(),
    fecha_fin: z.string().nullable(),
    moneda: z.string(),
    importe_total: z.union([z.number(), z.string()]),
    variacion_importe: z.union([z.number(), z.string()]),
    nombre_consorcio: z.string().max(150, { error: "Máximo 150 caracteres." }),
    porcentaje_participacion: z.union([z.number(), z.string()]),
    observacion: z.string().max(500, { error: "Máximo 500 caracteres." }),
    activo: z.boolean(),
  })
  .check((contexto) => {
    const v = contexto.value;
    const error = (path: string, message: string) =>
      contexto.issues.push({ code: "custom", message, input: v, path: [path] });
    if (v.id_contratante === null) {
      error("id_contratante", "Seleccione el cliente.");
    }
    if (v.fecha_inicio && v.fecha_fin && v.fecha_fin < v.fecha_inicio) {
      error("fecha_fin", "La fecha de fin no puede ser anterior a la de inicio.");
    }
    if (v.fecha_suscripcion && v.fecha_fin && v.fecha_suscripcion > v.fecha_fin) {
      error("fecha_suscripcion", "La suscripción no puede ser posterior a la fecha de fin.");
    }
    const conConsorcio = v.nombre_consorcio.trim() !== "";
    const conPorcentaje = v.porcentaje_participacion !== "";
    if (conConsorcio !== conPorcentaje) {
      error(
        conConsorcio ? "porcentaje_participacion" : "nombre_consorcio",
        "Indique el consorcio y el porcentaje de participación, o ninguno.",
      );
    }
    const porcentaje = Number(v.porcentaje_participacion);
    if (conPorcentaje && (porcentaje <= 0 || porcentaje > 100)) {
      error("porcentaje_participacion", "El porcentaje debe ser mayor que 0 y hasta 100.");
    }
  });

const CODIGOS_POR_CAMPO = {
  CONTRATO_DUPLICADO: "numero_documento",
  FECHAS_INVALIDAS: "fecha_fin",
  MONTO_VIGENTE_NEGATIVO: "variacion_importe",
  CONSORCIO_INCOMPLETO: "nombre_consorcio",
  MONEDA_DISTINTA: "moneda",
};

type ModoIgv = "INCLUYE" | "MAS";

/**
 * Indica si el monto escrito ya incluye el IGV o si el contrato lo pactó «más IGV»: en ese caso
 * muestra el total con la tasa vigente a la fecha del contrato (aritmética decimal exacta) y
 * ese total es el que se guarda.
 */
function SelectorIgv({
  modo,
  alCambiar,
  porcentaje,
  total,
  moneda,
  error,
}: {
  modo: ModoIgv;
  alCambiar: (modo: ModoIgv) => void;
  porcentaje: string | undefined;
  total: string | null;
  moneda: string;
  error: boolean;
}) {
  return (
    <Group gap="md" align="center" wrap="wrap">
      <SegmentedControl
        size="xs"
        value={modo}
        onChange={(valor) => alCambiar(valor as ModoIgv)}
        aria-label="IGV del monto"
        data={[
          { value: "INCLUYE", label: "Incluye IGV" },
          {
            value: "MAS",
            label: porcentaje ? `Más IGV (+${Number(porcentaje)} %)` : "Más IGV",
          },
        ]}
      />
      {modo === "MAS" && (
        <Text size="sm" aria-live="polite">
          {error ? (
            <Text span c="red">
              No se pudo obtener la tasa del IGV.
            </Text>
          ) : (
            <>
              Total con IGV:{" "}
              <Text span fw={700} className="gm-numero">
                {total ? formatearMoneda(total, moneda) : "—"}
              </Text>
            </>
          )}
        </Text>
      )}
    </Group>
  );
}

/**
 * Contrato principal, adenda o modificatoria de un proyecto. El principal registra el
 * importe total (y el consorcio, si lo hay); las adendas registran la variación del monto,
 * con signo, y heredan la moneda y el consorcio del principal.
 */
export function FormularioContrato({
  proyecto,
  contrato,
  principal,
  alGuardar,
  alCancelar,
}: {
  proyecto: ProyectoDetalle;
  /** Contrato a editar. */
  contrato?: ContratoSalida;
  /** Contrato principal al que se agrega una adenda o modificatoria. */
  principal?: ContratoSalida;
  alGuardar: () => void;
  alCancelar: () => void;
}) {
  const clienteConsultas = useQueryClient();
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const base = contrato ?? principal;
  const iniciales: ValoresContrato = {
    id_contratante: base ? String(base.id_contratante) : null,
    tipo_contrato: contrato?.tipo_contrato ?? (principal ? "ADENDA" : "PRINCIPAL"),
    numero_documento: contrato?.numero_documento ?? "",
    objeto: contrato?.objeto ?? "",
    fecha_suscripcion: contrato?.fecha_suscripcion ?? null,
    fecha_inicio: contrato?.fecha_inicio ?? null,
    fecha_fin: contrato?.fecha_fin ?? null,
    moneda: base?.moneda ?? "PEN",
    importe_total: montoParaCampo(contrato?.importe_total),
    variacion_importe: montoParaCampo(contrato?.variacion_importe),
    nombre_consorcio: contrato?.nombre_consorcio ?? "",
    porcentaje_participacion: montoParaCampo(contrato?.porcentaje_participacion),
    observacion: contrato?.observacion ?? "",
    activo: contrato?.activo ?? true,
  };
  const formulario = useForm<ValoresContrato>({
    mode: "controlled",
    initialValues: iniciales,
    validate: schemaResolver(esquema, { sync: true }),
  });
  const valores = formulario.getValues();
  const esPrincipal = valores.tipo_contrato === "PRINCIPAL";
  const [enConsorcio, setEnConsorcio] = useState(Boolean(contrato?.nombre_consorcio));
  const [modoIgv, setModoIgv] = useState<ModoIgv>("INCLUYE");
  const fechaTasa = valores.fecha_suscripcion || valores.fecha_inicio || hoyEnLima();
  const tasa = useQuery({ ...consultasReferencia.tasaIgv(fechaTasa), enabled: modoIgv === "MAS" });
  const campoMonto = esPrincipal ? "importe_total" : "variacion_importe";
  const montoEscrito = montoParaApi(valores[campoMonto]);
  const totalConIgv =
    modoIgv === "MAS" && montoEscrito && tasa.data
      ? conIgv(montoEscrito, tasa.data.porcentaje)
      : null;
  const cambiarConsorcio = (activo: boolean) => {
    setEnConsorcio(activo);
    if (!activo) {
      formulario.setFieldValue("nombre_consorcio", "");
      formulario.setFieldValue("porcentaje_participacion", "");
    }
  };

  const guardar = useMutation({
    mutationFn: (v: ValoresContrato) => {
      const comunes = {
        numero_documento: textoOpcional(v.numero_documento),
        objeto: textoOpcional(v.objeto),
        fecha_suscripcion: v.fecha_suscripcion,
        fecha_inicio: v.fecha_inicio,
        fecha_fin: v.fecha_fin,
        observacion: textoOpcional(v.observacion),
        ...(esPrincipal
          ? {
              importe_total: montoParaApi(v.importe_total),
              nombre_consorcio: textoOpcional(v.nombre_consorcio),
              porcentaje_participacion: montoParaApi(v.porcentaje_participacion),
            }
          : { variacion_importe: montoParaApi(v.variacion_importe) }),
      };
      if (contrato === undefined) {
        return resultado(
          api.POST("/api/v1/proyectos/{id_proyecto}/contratos", {
            params: { path: { id_proyecto: proyecto.id_proyecto } },
            body: {
              ...comunes,
              id_contratante: Number(v.id_contratante),
              tipo_contrato: v.tipo_contrato,
              id_contrato_padre: principal?.id_contrato ?? null,
              moneda: v.moneda as "PEN" | "USD",
            },
          }),
        );
      }
      const antes = {
        numero_documento: contrato.numero_documento,
        objeto: contrato.objeto,
        fecha_suscripcion: contrato.fecha_suscripcion,
        fecha_inicio: contrato.fecha_inicio,
        fecha_fin: contrato.fecha_fin,
        observacion: contrato.observacion,
        ...(esPrincipal
          ? {
              importe_total: contrato.importe_total,
              nombre_consorcio: contrato.nombre_consorcio,
              porcentaje_participacion: contrato.porcentaje_participacion,
            }
          : { variacion_importe: contrato.variacion_importe }),
      };
      return resultado(
        api.PATCH("/api/v1/contratos/{id_contrato}", {
          params: { path: { id_contrato: contrato.id_contrato } },
          body: {
            ...cambiosDe(antes, comunes),
            ...(esPrincipal && v.moneda !== contrato.moneda
              ? { moneda: v.moneda as "PEN" | "USD" }
              : {}),
            ...(v.activo !== contrato.activo ? { activo: v.activo } : {}),
          },
        }),
      );
    },
    onSuccess: async () => {
      await clienteConsultas.invalidateQueries({ queryKey: consultasProyectos.todas });
      alGuardar();
    },
    onError: (error) => {
      const porCampo = erroresPorCampo(error, Object.keys(iniciales), CODIGOS_POR_CAMPO);
      if (porCampo) {
        formulario.setErrors(porCampo);
      } else {
        setErrorGeneral(mensajeDeError(error));
      }
    },
  });

  const clientes = proyecto.clientes.map((c) => ({
    value: String(c.id_contratante),
    label: `${c.nro_documento} · ${c.nombre_empresa}`,
  }));

  return (
    <form
      onSubmit={formulario.onSubmit((v) => {
        setErrorGeneral(null);
        if (esPrincipal && enConsorcio && v.nombre_consorcio.trim() === "") {
          formulario.setFieldError("nombre_consorcio", "Indique el nombre del consorcio.");
          return;
        }
        if (modoIgv === "MAS" && montoParaApi(v[campoMonto]) !== null) {
          if (totalConIgv === null) {
            formulario.setFieldError(campoMonto, "Espere la tasa del IGV para calcular el total.");
            return;
          }
          guardar.mutate({ ...v, [campoMonto]: montoParaCampo(totalConIgv) });
          return;
        }
        guardar.mutate(v);
      })}
      noValidate
    >
      <Stack gap="md">
        {errorGeneral && (
          <Alert color="red" role="alert">
            {errorGeneral}
          </Alert>
        )}
        {base !== undefined && (
          <TarjetaResumen
            columnas={principal ? 4 : 2}
            datos={[
              {
                etiqueta: "Cliente",
                valor:
                  proyecto.clientes.find((c) => c.id_contratante === base.id_contratante)
                    ?.nombre_empresa ?? `Cliente ${base.id_contratante}`,
              },
              ...(principal
                ? [
                    { etiqueta: "Contrato principal", valor: nombreContrato(principal) },
                    {
                      etiqueta: "Monto vigente",
                      valor: (
                        <span className="gm-numero">
                          {formatearMoneda(principal.importe_vigente, principal.moneda)}
                        </span>
                      ),
                    },
                  ]
                : []),
              ...(esPrincipal && contrato
                ? []
                : [{ etiqueta: "Moneda", valor: <InsigniaMoneda moneda={valores.moneda} /> }]),
            ]}
          />
        )}
        {base === undefined && (
          <Select
            label="Cliente"
            withAsterisk
            placeholder="Seleccione el cliente del proyecto"
            data={clientes}
            {...formulario.getInputProps("id_contratante")}
          />
        )}
        {principal && (
          <Select
            label="Tipo"
            data={[
              { value: "ADENDA", label: TIPOS_CONTRATO.ADENDA },
              { value: "MODIFICATORIA", label: TIPOS_CONTRATO.MODIFICATORIA },
            ]}
            allowDeselect={false}
            {...formulario.getInputProps("tipo_contrato")}
          />
        )}
        <TextInput
          label="Número del contrato u orden de servicio"
          placeholder="Vacío si no tiene número (contratos históricos)"
          maxLength={150}
          {...formulario.getInputProps("numero_documento")}
        />
        <Textarea
          label="Objeto"
          placeholder="Servicio contratado, como figura en el contrato"
          autosize
          minRows={2}
          maxRows={6}
          {...formulario.getInputProps("objeto")}
        />
        <SimpleGrid cols={{ base: 1, sm: 3 }}>
          <CampoFecha label="Suscripción" {...formulario.getInputProps("fecha_suscripcion")} />
          <CampoFecha label="Inicio" {...formulario.getInputProps("fecha_inicio")} />
          <CampoFecha label="Fin" {...formulario.getInputProps("fecha_fin")} />
        </SimpleGrid>
        <Stack gap="xs">
          <SimpleGrid cols={{ base: 1, sm: esPrincipal ? 2 : 1 }}>
            {esPrincipal && (
              <Select
                label="Moneda"
                data={MONEDAS}
                allowDeselect={false}
                {...formulario.getInputProps("moneda")}
              />
            )}
            {esPrincipal ? (
              <CampoMonto
                label={
                  modoIgv === "MAS" ? "Importe total (sin IGV)" : "Importe total (incluye IGV)"
                }
                moneda={valores.moneda}
                allowNegative={false}
                {...formulario.getInputProps("importe_total")}
              />
            ) : (
              <CampoMonto
                label={
                  modoIgv === "MAS"
                    ? "Variación del monto (sin IGV)"
                    : "Variación del monto (incluye IGV)"
                }
                description="Positiva si es un adicional, negativa si reduce el monto; vacía si no lo cambia."
                inputWrapperOrder={["label", "input", "description", "error"]}
                moneda={valores.moneda}
                {...formulario.getInputProps("variacion_importe")}
              />
            )}
          </SimpleGrid>
          <SelectorIgv
            modo={modoIgv}
            alCambiar={setModoIgv}
            porcentaje={tasa.data?.porcentaje}
            total={totalConIgv}
            moneda={valores.moneda}
            error={tasa.isError}
          />
        </Stack>
        {esPrincipal && (
          <Stack gap="sm">
            <Switch
              label="¿GM participa en consorcio?"
              checked={enConsorcio}
              onChange={(evento) => cambiarConsorcio(evento.currentTarget.checked)}
            />
            {enConsorcio && (
              <SimpleGrid cols={{ base: 1, sm: 2 }}>
                <TextInput
                  label="Consorcio"
                  withAsterisk
                  placeholder="Consorcio GM-Andes"
                  maxLength={150}
                  {...formulario.getInputProps("nombre_consorcio")}
                />
                <NumberInput
                  label="Participación de GM (%)"
                  withAsterisk
                  placeholder="50"
                  decimalScale={2}
                  min={0}
                  max={100}
                  hideControls
                  rightSection={
                    <Text size="sm" c="dimmed">
                      %
                    </Text>
                  }
                  {...formulario.getInputProps("porcentaje_participacion")}
                />
              </SimpleGrid>
            )}
          </Stack>
        )}
        <Textarea
          label="Observación"
          autosize
          minRows={1}
          maxRows={5}
          {...formulario.getInputProps("observacion")}
        />
        {contrato && (
          <Switch
            label={
              <Etiqueta
                texto="Contrato vigente"
                ayuda="Desactívelo para darlo de baja sin borrarlo: se conserva su historial."
              />
            }
            {...formulario.getInputProps("activo", { type: "checkbox" })}
          />
        )}
        <PieDialogo>
          <Button variant="default" onClick={alCancelar}>
            Cancelar
          </Button>
          <Button type="submit" loading={guardar.isPending}>
            {contrato ? "Guardar cambios" : "Registrar"}
          </Button>
        </PieDialogo>
      </Stack>
    </form>
  );
}
