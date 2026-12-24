import {
  ActionIcon,
  Alert,
  Badge,
  Button,
  Group,
  Modal,
  NumberInput,
  Select,
  SimpleGrid,
  Stack,
  Switch,
  Tabs,
  Text,
  TextInput,
  Tooltip,
} from "@mantine/core";
import { schemaResolver, useForm } from "@mantine/form";
import {
  IconAdjustments,
  IconCalendarOff,
  IconEdit,
  IconFileInvoice,
  IconPercentage,
  IconPlus,
  IconTrash,
} from "@tabler/icons-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { type ReactNode, useState } from "react";
import { z } from "zod/v4";
import { api, resultado } from "@/api/cliente";
import { mensajeDeError } from "@/api/errores";
import type { FeriadoSalida, ParametroSalida, SerieSalida, TasaSalida } from "@/api/esquema";
import { CampoFecha } from "@/diseno/campos";
import { confirmar } from "@/diseno/confirmar";
import { useFiltrosUrl } from "@/diseno/filtros";
import { erroresPorCampo, textoOpcional } from "@/diseno/formularios";
import { notificarError, notificarExito } from "@/diseno/notificaciones";
import { Pagina } from "@/diseno/Pagina";
import { PieDialogo } from "@/diseno/PieDialogo";
import { type ColumnaTabla, TablaDatos } from "@/diseno/TablaDatos";
import { consultasAdministracion } from "@/modulos/administracion/consultas";
import {
  formatearDecimal,
  formatearFecha,
  formatearFechaHora,
  formatearMoneda,
  hoyEnLima,
  plural,
  simboloMoneda,
  textoLegible,
} from "@/utilidades/formato";
import { montoParaApi } from "@/utilidades/montos";

/** Formulario simple en un modal: título, contenido y estado de apertura. */
function Dialogo({
  abierto,
  titulo,
  alCerrar,
  children,
}: {
  abierto: boolean;
  titulo: string;
  alCerrar: () => void;
  children: ReactNode;
}) {
  return (
    <Modal opened={abierto} onClose={alCerrar} title={titulo}>
      {children}
    </Modal>
  );
}

function BotonesFormulario({
  cargando,
  alCancelar,
  texto,
}: {
  cargando: boolean;
  alCancelar: () => void;
  texto: string;
}) {
  return (
    <PieDialogo>
      <Button variant="default" onClick={alCancelar}>
        Cancelar
      </Button>
      <Button type="submit" loading={cargando}>
        {texto}
      </Button>
    </PieDialogo>
  );
}

// ---------------------------------------------------------------- parámetros

/** Nombre de cada parámetro en la interfaz; la clave interna solo viaja a la API. */
const NOMBRES_PARAMETRO: Record<string, string> = {
  DETRACCION_MONTO_MINIMO: "Monto mínimo de detracción (SPOT)",
  TOLERANCIA_CONTABILIDAD_PEN: "Tolerancia de ajuste en soles (Contabilidad)",
  TOLERANCIA_CONTABILIDAD_USD: "Tolerancia de ajuste en dólares (Contabilidad)",
};

/** Nombre legible de un parámetro; uno futuro sin nombre propio se forma desde su clave. */
export function nombreDeParametro(codigo: string): string {
  return NOMBRES_PARAMETRO[codigo] ?? textoLegible(codigo);
}

function valorDeParametro(p: ParametroSalida): string {
  return p.moneda ? formatearMoneda(p.valor, p.moneda) : formatearDecimal(p.valor);
}

function EditarParametro({
  parametro,
  alTerminar,
}: {
  parametro: ParametroSalida;
  alTerminar: () => void;
}) {
  const clienteConsultas = useQueryClient();
  const [valor, setValor] = useState<number | string>(Number(parametro.valor));
  const guardar = useMutation({
    mutationFn: () =>
      resultado(
        api.PUT("/api/v1/parametros/{codigo}", {
          params: { path: { codigo: parametro.codigo } },
          body: { valor: montoParaApi(valor) ?? "0" },
        }),
      ),
    onSuccess: async () => {
      await clienteConsultas.invalidateQueries({ queryKey: ["parametros"] });
      notificarExito(`${nombreDeParametro(parametro.codigo)} quedó actualizado.`);
      alTerminar();
    },
    onError: (error) => notificarError(error),
  });
  return (
    <form
      onSubmit={(evento) => {
        evento.preventDefault();
        guardar.mutate();
      }}
    >
      <Stack>
        <Text size="sm" c="dimmed">
          {parametro.descripcion}
        </Text>
        <NumberInput
          label="Nuevo valor"
          description={`Valor actual: ${valorDeParametro(parametro)}. El cambio rige desde la próxima operación y queda en la auditoría.`}
          min={0}
          decimalScale={2}
          fixedDecimalScale
          thousandSeparator=","
          prefix={parametro.moneda ? `${simboloMoneda(parametro.moneda)} ` : undefined}
          value={valor}
          onChange={setValor}
          data-autofocus
        />
        <BotonesFormulario
          cargando={guardar.isPending}
          alCancelar={alTerminar}
          texto="Guardar valor"
        />
      </Stack>
    </form>
  );
}

function Parametros() {
  const consulta = useQuery(consultasAdministracion.parametros());
  const [enEdicion, setEnEdicion] = useState<ParametroSalida | null>(null);
  const columnas: ColumnaTabla<ParametroSalida>[] = [
    {
      clave: "codigo",
      titulo: "Parámetro",
      ancho: 300,
      celda: (p) => (
        <Text size="sm" fw={600}>
          {nombreDeParametro(p.codigo)}
        </Text>
      ),
    },
    {
      clave: "descripcion",
      titulo: "Descripción",
      visibleDesde: "md",
      celda: (p) => (
        <Text size="sm" c="dimmed">
          {p.descripcion}
        </Text>
      ),
    },
    {
      clave: "valor",
      titulo: "Valor",
      numerica: true,
      ancho: 130,
      celda: (p) => <span className="gm-numero">{valorDeParametro(p)}</span>,
    },
    {
      clave: "actualizado",
      titulo: "Actualizado",
      visibleDesde: "lg",
      ancho: 160,
      celda: (p) => <span className="gm-numero">{formatearFechaHora(p.actualizado_en)}</span>,
    },
    {
      clave: "acciones",
      titulo: "Acciones",
      ancho: 90,
      celda: (p) => (
        <Tooltip label="Editar valor">
          <ActionIcon
            variant="subtle"
            aria-label={`Editar el valor de ${nombreDeParametro(p.codigo)}`}
            onClick={() => setEnEdicion(p)}
          >
            <IconEdit size={16} />
          </ActionIcon>
        </Tooltip>
      ),
    },
  ];
  return (
    <>
      <TablaDatos
        etiqueta="Parámetros"
        columnas={columnas}
        filas={consulta.data}
        claveFila={(p) => p.codigo}
        cargando={consulta.isPending}
        error={consulta.error}
        alReintentar={() => void consulta.refetch()}
      />
      <Dialogo
        abierto={enEdicion !== null}
        titulo={enEdicion ? nombreDeParametro(enEdicion.codigo) : ""}
        alCerrar={() => setEnEdicion(null)}
      >
        {enEdicion && (
          <EditarParametro parametro={enEdicion} alTerminar={() => setEnEdicion(null)} />
        )}
      </Dialogo>
    </>
  );
}

// ---------------------------------------------------------------- tasas

function NuevaTasa({ alTerminar }: { alTerminar: () => void }) {
  const clienteConsultas = useQueryClient();
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const iniciales = {
    tributo: "DETRACCION",
    codigo: "",
    descripcion: "",
    porcentaje: "" as number | string,
    vigente_desde: hoyEnLima() as string | null,
    base_legal: "",
  };
  const formulario = useForm({
    mode: "uncontrolled",
    initialValues: iniciales,
    validate: schemaResolver(
      z.object({
        tributo: z.enum(["IGV", "DETRACCION"]),
        codigo: z
          .string()
          .trim()
          .regex(/^\d{3,4}$/, { error: "Código SUNAT de 3 o 4 dígitos (ej. 022 o 1000)." }),
        descripcion: z.string().trim().min(3, { error: "Ingrese la descripción." }).max(150),
        porcentaje: z
          .union([z.number(), z.string()])
          .refine((v) => Number(v) > 0 && Number(v) <= 100, {
            error: "Mayor que 0 y hasta 100.",
          }),
        vigente_desde: z.string({ error: "Indique desde cuándo rige." }),
        base_legal: z.string().max(150),
      }),
      { sync: true },
    ),
  });
  const guardar = useMutation({
    mutationFn: (v: typeof iniciales) =>
      resultado(
        api.POST("/api/v1/tasas", {
          body: {
            tributo: v.tributo as "IGV" | "DETRACCION",
            codigo: v.codigo.trim(),
            descripcion: v.descripcion.trim(),
            porcentaje: montoParaApi(v.porcentaje) ?? "0",
            vigente_desde: v.vigente_desde ?? hoyEnLima(),
            base_legal: textoOpcional(v.base_legal),
          },
        }),
      ),
    onSuccess: async () => {
      await clienteConsultas.invalidateQueries({ queryKey: ["tasas"] });
      notificarExito(
        "La nueva tasa quedó registrada; la vigencia anterior se cerró el día previo.",
      );
      alTerminar();
    },
    onError: (error) => {
      const porCampo = erroresPorCampo(error, Object.keys(iniciales), {
        VIGENCIA_INVALIDA: "vigente_desde",
      });
      if (porCampo) {
        formulario.setErrors(porCampo);
      } else {
        setErrorGeneral(mensajeDeError(error));
      }
    },
  });
  return (
    <form onSubmit={formulario.onSubmit((v) => guardar.mutate(v))} noValidate>
      <Stack>
        {errorGeneral && <Alert color="red">{errorGeneral}</Alert>}
        <SimpleGrid cols={2}>
          <Select
            label="Tributo"
            data={[
              { value: "IGV", label: "IGV" },
              { value: "DETRACCION", label: "Detracción" },
            ]}
            allowDeselect={false}
            key={formulario.key("tributo")}
            {...formulario.getInputProps("tributo")}
          />
          <TextInput
            label="Código SUNAT"
            placeholder="Ej. 022"
            withAsterisk
            inputMode="numeric"
            key={formulario.key("codigo")}
            {...formulario.getInputProps("codigo")}
          />
        </SimpleGrid>
        <TextInput
          label="Descripción"
          placeholder="Ej. Otros servicios empresariales"
          withAsterisk
          key={formulario.key("descripcion")}
          {...formulario.getInputProps("descripcion")}
        />
        <SimpleGrid cols={2}>
          <NumberInput
            label="Porcentaje"
            suffix=" %"
            decimalScale={2}
            min={0}
            max={100}
            withAsterisk
            key={formulario.key("porcentaje")}
            {...formulario.getInputProps("porcentaje")}
          />
          <CampoFecha
            label="Vigente desde"
            withAsterisk
            clearable={false}
            key={formulario.key("vigente_desde")}
            {...formulario.getInputProps("vigente_desde")}
          />
        </SimpleGrid>
        <TextInput
          label="Base legal"
          description="Norma que fija la tasa; la vigencia anterior se cierra el día previo."
          placeholder="Ej. R.S. 071-2018/SUNAT"
          key={formulario.key("base_legal")}
          {...formulario.getInputProps("base_legal")}
        />
        <BotonesFormulario
          cargando={guardar.isPending}
          alCancelar={alTerminar}
          texto="Registrar tasa"
        />
      </Stack>
    </form>
  );
}

/** Una tasa rige hoy si ya empezó y no tiene fin o termina hoy o después. */
function vigente(t: TasaSalida, hoy = hoyEnLima()): boolean {
  return t.vigente_desde <= hoy && (t.vigente_hasta === null || t.vigente_hasta >= hoy);
}

/** IGV primero; luego por código y, dentro de cada código, la vigencia más reciente arriba. */
function ordenarTasas(tasas: readonly TasaSalida[]): TasaSalida[] {
  return [...tasas].sort(
    (a, b) =>
      (a.tributo === "IGV" ? 0 : 1) - (b.tributo === "IGV" ? 0 : 1) ||
      a.codigo.localeCompare(b.codigo) ||
      b.vigente_desde.localeCompare(a.vigente_desde),
  );
}

function Tasas() {
  const consulta = useQuery(consultasAdministracion.tasas());
  const [nueva, setNueva] = useState(false);
  const columnas: ColumnaTabla<TasaSalida>[] = [
    {
      clave: "tributo",
      titulo: "Tributo",
      ancho: 120,
      celda: (t) => (
        <Badge
          variant="light"
          color={t.tributo === "IGV" ? "indigo" : "verde"}
          radius="sm"
          tt="none"
        >
          {t.tributo === "IGV" ? "IGV" : "Detracción"}
        </Badge>
      ),
    },
    {
      clave: "codigo",
      titulo: "Código SUNAT",
      ancho: 120,
      celda: (t) => <span className="gm-numero">{t.codigo}</span>,
    },
    { clave: "descripcion", titulo: "Descripción", celda: (t) => t.descripcion },
    {
      clave: "porcentaje",
      titulo: "Tasa",
      numerica: true,
      ancho: 80,
      celda: (t) => <span className="gm-numero">{`${formatearDecimal(t.porcentaje)}\u00a0%`}</span>,
    },
    {
      clave: "vigencia",
      titulo: "Vigencia",
      ancho: 230,
      celda: (t) => (
        <span className="gm-numero">
          {t.vigente_hasta
            ? `${formatearFecha(t.vigente_desde)} al ${formatearFecha(t.vigente_hasta)}`
            : `Desde ${formatearFecha(t.vigente_desde)}`}
        </span>
      ),
    },
    {
      clave: "estado",
      titulo: "Estado",
      ancho: 110,
      celda: (t) =>
        vigente(t) ? (
          <Badge variant="light" color="verde" radius="sm" tt="none">
            Vigente
          </Badge>
        ) : (
          <Badge variant="light" color="gray" radius="sm" tt="none">
            Histórica
          </Badge>
        ),
    },
    {
      clave: "base",
      titulo: "Base legal",
      visibleDesde: "lg",
      ancho: 190,
      celda: (t) => t.base_legal ?? "—",
    },
  ];
  return (
    <Stack>
      <Group justify="space-between">
        <Text size="sm" c="dimmed">
          Cada comprobante aplica automáticamente la tasa vigente a su fecha de emisión.
        </Text>
        <Button leftSection={<IconPlus size={18} />} onClick={() => setNueva(true)}>
          Nueva tasa
        </Button>
      </Group>
      <TablaDatos
        etiqueta="Tasas"
        columnas={columnas}
        filas={consulta.data && ordenarTasas(consulta.data)}
        claveFila={(t) => t.id_tasa}
        cargando={consulta.isPending}
        error={consulta.error}
        alReintentar={() => void consulta.refetch()}
      />
      <Dialogo abierto={nueva} titulo="Nueva tasa" alCerrar={() => setNueva(false)}>
        <NuevaTasa alTerminar={() => setNueva(false)} />
      </Dialogo>
    </Stack>
  );
}

// ---------------------------------------------------------------- series

const COMPROBANTES: Record<string, string> = { "01": "Factura", "07": "Nota de crédito" };

/** Nombre del tipo de comprobante de una serie (la API lo trae en mayúsculas y sin tildes). */
function nombreDeComprobante(serie: SerieSalida): string {
  return COMPROBANTES[serie.codigo_sunat] ?? textoLegible(serie.tipo_comprobante);
}

function NuevaSerie({ alTerminar }: { alTerminar: () => void }) {
  const clienteConsultas = useQueryClient();
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const formulario = useForm({
    mode: "uncontrolled",
    initialValues: { codigo_sunat: "01", serie: "" },
    validate: schemaResolver(
      z.object({
        codigo_sunat: z.enum(["01", "07"]),
        serie: z
          .string()
          .trim()
          .toUpperCase()
          .regex(/^[A-Z0-9]{4}$/, { error: "Cuatro caracteres, por ejemplo E001." }),
      }),
      { sync: true },
    ),
  });
  const guardar = useMutation({
    mutationFn: (v: { codigo_sunat: string; serie: string }) =>
      resultado(
        api.POST("/api/v1/series", {
          body: {
            codigo_sunat: v.codigo_sunat as "01" | "07",
            serie: v.serie.trim().toUpperCase(),
          },
        }),
      ),
    onSuccess: async () => {
      await clienteConsultas.invalidateQueries({ queryKey: ["series"] });
      notificarExito("La serie quedó registrada.");
      alTerminar();
    },
    onError: (error) => {
      const porCampo = erroresPorCampo(error, ["serie"], { SERIE_DUPLICADA: "serie" });
      if (porCampo) {
        formulario.setErrors(porCampo);
      } else {
        setErrorGeneral(mensajeDeError(error));
      }
    },
  });
  return (
    <form onSubmit={formulario.onSubmit((v) => guardar.mutate(v))} noValidate>
      <Stack>
        {errorGeneral && <Alert color="red">{errorGeneral}</Alert>}
        <Select
          label="Tipo de comprobante"
          data={[
            { value: "01", label: "Factura" },
            { value: "07", label: "Nota de crédito" },
          ]}
          allowDeselect={false}
          key={formulario.key("codigo_sunat")}
          {...formulario.getInputProps("codigo_sunat")}
        />
        <TextInput
          label="Serie"
          description="Cuatro letras o números; en las series electrónicas, la E y tres dígitos."
          placeholder="Ej. E002"
          withAsterisk
          maxLength={4}
          key={formulario.key("serie")}
          {...formulario.getInputProps("serie")}
        />
        <BotonesFormulario
          cargando={guardar.isPending}
          alCancelar={alTerminar}
          texto="Registrar serie"
        />
      </Stack>
    </form>
  );
}

function Series() {
  const clienteConsultas = useQueryClient();
  const consulta = useQuery(consultasAdministracion.series());
  const [nueva, setNueva] = useState(false);
  const alternar = async (serie: SerieSalida) => {
    if (
      serie.activa &&
      !(await confirmar({
        titulo: "Desactivar serie",
        mensaje: `Los comprobantes nuevos no podrán emitirse con la serie ${serie.serie} de ${nombreDeComprobante(serie).toLowerCase()} hasta que se reactive. Los ya emitidos no cambian.`,
        etiquetaConfirmar: "Desactivar",
        peligrosa: true,
      }))
    ) {
      return;
    }
    cambiar.mutate(serie);
  };
  const cambiar = useMutation({
    mutationFn: (serie: SerieSalida) =>
      resultado(
        api.PATCH("/api/v1/series/{id_serie}", {
          params: { path: { id_serie: serie.id_serie } },
          body: { activa: !serie.activa },
        }),
      ),
    onSuccess: async () => {
      await clienteConsultas.invalidateQueries({ queryKey: ["series"] });
      notificarExito("La serie se actualizó.");
    },
    onError: (error) => notificarError(error),
  });
  const columnas: ColumnaTabla<SerieSalida>[] = [
    {
      clave: "tipo",
      titulo: "Comprobante",
      celda: (s) => (
        <div>
          <Text size="sm" fw={500}>
            {nombreDeComprobante(s)}
          </Text>
          <Text size="xs" c="dimmed">
            Tipo SUNAT {s.codigo_sunat}
          </Text>
        </div>
      ),
    },
    {
      clave: "serie",
      titulo: "Serie",
      ancho: 110,
      celda: (s) => (
        <Text fw={600} size="sm" className="gm-numero">
          {s.serie}
        </Text>
      ),
    },
    {
      clave: "ultimo",
      titulo: "Último emitido",
      numerica: true,
      ancho: 150,
      celda: (s) =>
        s.ultimo_correlativo > 0 ? (
          <span className="gm-numero">{`${s.serie}-${s.ultimo_correlativo}`}</span>
        ) : (
          <Text size="sm" c="dimmed" fs="italic">
            Sin emitir
          </Text>
        ),
    },
    {
      clave: "siguiente",
      titulo: "Próximo número",
      numerica: true,
      ancho: 150,
      celda: (s) => (
        <Text size="sm" fw={600} className="gm-numero">
          {`${s.serie}-${s.siguiente_correlativo}`}
        </Text>
      ),
    },
    {
      clave: "activa",
      titulo: "Estado",
      ancho: 140,
      celda: (s) => (
        <Switch
          checked={s.activa}
          onChange={() => void alternar(s)}
          label={s.activa ? "Activa" : "Inactiva"}
          aria-label={`Serie ${s.serie} de ${nombreDeComprobante(s).toLowerCase()} activa`}
        />
      ),
    },
  ];
  return (
    <Stack>
      <Group justify="space-between">
        <Text size="sm" c="dimmed">
          La numeración es correlativa y sin saltos por tipo y serie; el sistema propone el
          siguiente número.
        </Text>
        <Button leftSection={<IconPlus size={18} />} onClick={() => setNueva(true)}>
          Nueva serie
        </Button>
      </Group>
      <TablaDatos
        etiqueta="Series"
        columnas={columnas}
        filas={consulta.data}
        claveFila={(s) => s.id_serie}
        cargando={consulta.isPending}
        error={consulta.error}
        alReintentar={() => void consulta.refetch()}
      />
      <Dialogo abierto={nueva} titulo="Nueva serie" alCerrar={() => setNueva(false)}>
        <NuevaSerie alTerminar={() => setNueva(false)} />
      </Dialogo>
    </Stack>
  );
}

// ---------------------------------------------------------------- feriados

function NuevoFeriado({ anio, alTerminar }: { anio: number; alTerminar: () => void }) {
  const clienteConsultas = useQueryClient();
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const formulario = useForm({
    mode: "uncontrolled",
    initialValues: { fecha: null as string | null, descripcion: "", tipo: "FERIADO" },
    validate: schemaResolver(
      z.object({
        fecha: z.string({ error: "Indique la fecha." }),
        descripcion: z.string().trim().min(3, { error: "Ingrese la descripción." }).max(100),
        tipo: z.enum(["FERIADO", "NO_LABORABLE"]),
      }),
      { sync: true },
    ),
  });
  const guardar = useMutation({
    mutationFn: (v: { fecha: string | null; descripcion: string; tipo: string }) =>
      resultado(
        api.POST("/api/v1/feriados", {
          body: {
            fecha: v.fecha ?? "",
            descripcion: v.descripcion.trim(),
            tipo: v.tipo as "FERIADO" | "NO_LABORABLE",
          },
        }),
      ),
    onSuccess: async () => {
      await clienteConsultas.invalidateQueries({ queryKey: ["feriados"] });
      notificarExito("El día inhábil quedó registrado.");
      alTerminar();
    },
    onError: (error) => {
      const porCampo = erroresPorCampo(error, ["fecha", "descripcion"], {
        FERIADO_DUPLICADO: "fecha",
      });
      if (porCampo) {
        formulario.setErrors(porCampo);
      } else {
        setErrorGeneral(mensajeDeError(error));
      }
    },
  });
  return (
    <form onSubmit={formulario.onSubmit((v) => guardar.mutate(v))} noValidate>
      <Stack>
        {errorGeneral && <Alert color="red">{errorGeneral}</Alert>}
        <CampoFecha
          label="Fecha"
          placeholder="Elija el día"
          withAsterisk
          defaultDate={`${anio}-01-01`}
          key={formulario.key("fecha")}
          {...formulario.getInputProps("fecha")}
        />
        <TextInput
          label="Descripción"
          withAsterisk
          placeholder="Ej. Fiestas Patrias"
          key={formulario.key("descripcion")}
          {...formulario.getInputProps("descripcion")}
        />
        <Select
          label="Tipo"
          data={[
            { value: "FERIADO", label: "Feriado nacional" },
            { value: "NO_LABORABLE", label: "Día no laborable" },
          ]}
          allowDeselect={false}
          key={formulario.key("tipo")}
          {...formulario.getInputProps("tipo")}
        />
        <BotonesFormulario cargando={guardar.isPending} alCancelar={alTerminar} texto="Registrar" />
      </Stack>
    </form>
  );
}

const DIA_SEMANA = new Intl.DateTimeFormat("es-PE", { weekday: "long", timeZone: "UTC" });

/** Día de la semana de una fecha AAAA-MM-DD (en UTC para no desfasarla un día). */
function diaDeSemana(fecha: string): string {
  return DIA_SEMANA.format(new Date(`${fecha}T12:00:00Z`));
}

function Feriados() {
  const clienteConsultas = useQueryClient();
  const anioActual = Number(hoyEnLima().slice(0, 4));
  const [anio, setAnio] = useState(anioActual);
  const [nuevo, setNuevo] = useState(false);
  const consulta = useQuery(consultasAdministracion.feriados(anio));
  const eliminar = useMutation({
    mutationFn: (fecha: string) =>
      resultado(api.DELETE("/api/v1/feriados/{fecha}", { params: { path: { fecha } } })),
    onSuccess: async () => {
      await clienteConsultas.invalidateQueries({ queryKey: ["feriados"] });
      notificarExito("El día inhábil se eliminó.");
    },
    onError: (error) => notificarError(error),
  });
  const quitar = async (feriado: FeriadoSalida) => {
    if (
      await confirmar({
        titulo: "Eliminar día inhábil",
        mensaje: `¿Eliminar ${feriado.descripcion} (${formatearFecha(feriado.fecha)})? Cambia el cálculo de los plazos de detracción.`,
        etiquetaConfirmar: "Eliminar",
        peligrosa: true,
      })
    ) {
      eliminar.mutate(feriado.fecha);
    }
  };
  const columnas: ColumnaTabla<FeriadoSalida>[] = [
    {
      clave: "fecha",
      titulo: "Fecha",
      ancho: 120,
      celda: (f) => <span className="gm-numero">{formatearFecha(f.fecha)}</span>,
    },
    {
      clave: "dia",
      titulo: "Día",
      ancho: 120,
      visibleDesde: "sm",
      celda: (f) => <span style={{ textTransform: "capitalize" }}>{diaDeSemana(f.fecha)}</span>,
    },
    { clave: "descripcion", titulo: "Descripción", celda: (f) => f.descripcion },
    {
      clave: "tipo",
      titulo: "Tipo",
      ancho: 160,
      celda: (f) =>
        f.tipo === "FERIADO" ? (
          <Badge variant="light" color="verde" radius="sm" tt="none">
            Feriado nacional
          </Badge>
        ) : (
          <Badge variant="light" color="gray" radius="sm" tt="none">
            Día no laborable
          </Badge>
        ),
    },
    {
      clave: "acciones",
      titulo: "Acciones",
      ancho: 90,
      celda: (f) => (
        <Tooltip label="Eliminar el día inhábil">
          <ActionIcon
            variant="subtle"
            color="red"
            aria-label={`Eliminar ${f.descripcion}`}
            onClick={() => void quitar(f)}
          >
            <IconTrash size={16} />
          </ActionIcon>
        </Tooltip>
      ),
    },
  ];
  const anios = Array.from({ length: 6 }, (_, i) => String(anioActual + 1 - i));
  return (
    <Stack>
      <Group justify="space-between">
        <Group gap="sm">
          <Select
            aria-label="Año"
            data={anios}
            value={String(anio)}
            onChange={(v) => v && setAnio(Number(v))}
            allowDeselect={false}
            w={110}
          />
          <Text size="sm" c="dimmed">
            {consulta.data
              ? `${plural(consulta.data.length, "día inhábil", "días inhábiles")} en ${anio}: se descuentan de los plazos en días hábiles de las detracciones.`
              : "Días inhábiles que se descuentan de los plazos en días hábiles de las detracciones."}
          </Text>
        </Group>
        <Button leftSection={<IconPlus size={18} />} onClick={() => setNuevo(true)}>
          Agregar día
        </Button>
      </Group>
      <TablaDatos
        etiqueta="Feriados"
        columnas={columnas}
        filas={consulta.data}
        claveFila={(f) => f.fecha}
        cargando={consulta.isPending}
        error={consulta.error}
        alReintentar={() => void consulta.refetch()}
        vacio={`No hay días inhábiles registrados en ${anio}.`}
      />
      <Dialogo abierto={nuevo} titulo="Agregar día inhábil" alCerrar={() => setNuevo(false)}>
        <NuevoFeriado anio={anio} alTerminar={() => setNuevo(false)} />
      </Dialogo>
    </Stack>
  );
}

/** Configuración del negocio: tolerancias, tasas por vigencia, series y días inhábiles. */
export function PaginaParametros() {
  const { filtros, cambiar } = useFiltrosUrl(["vista"] as const);
  return (
    <Pagina
      titulo="Parámetros"
      descripcion="Valores del negocio que el sistema aplica en cada cálculo. Todo cambio queda en la auditoría."
    >
      <Tabs
        value={filtros.vista || "parametros"}
        onChange={(vista) => cambiar({ vista: vista === "parametros" ? null : vista })}
      >
        <Tabs.List mb="md">
          <Tabs.Tab value="parametros" leftSection={<IconAdjustments size={16} />}>
            Parámetros
          </Tabs.Tab>
          <Tabs.Tab value="tasas" leftSection={<IconPercentage size={16} />}>
            Tasas
          </Tabs.Tab>
          <Tabs.Tab value="series" leftSection={<IconFileInvoice size={16} />}>
            Series
          </Tabs.Tab>
          <Tabs.Tab value="feriados" leftSection={<IconCalendarOff size={16} />}>
            Feriados
          </Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="parametros">
          <Parametros />
        </Tabs.Panel>
        <Tabs.Panel value="tasas">
          <Tasas />
        </Tabs.Panel>
        <Tabs.Panel value="series">
          <Series />
        </Tabs.Panel>
        <Tabs.Panel value="feriados">
          <Feriados />
        </Tabs.Panel>
      </Tabs>
    </Pagina>
  );
}
