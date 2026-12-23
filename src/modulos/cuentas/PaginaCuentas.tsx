import {
  ActionIcon,
  Alert,
  Button,
  Group,
  Modal,
  Select,
  SimpleGrid,
  Stack,
  Switch,
  Text,
  TextInput,
  type TextInputProps,
  Tooltip,
} from "@mantine/core";
import { schemaResolver, useForm } from "@mantine/form";
import { IconEdit, IconInfoCircle, IconPlus } from "@tabler/icons-react";
import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { z } from "zod/v4";
import { api, resultado } from "@/api/cliente";
import { mensajeDeError } from "@/api/errores";
import type { CuentaEmpresaSalida } from "@/api/esquema";
import { consultasReferencia } from "@/api/referencias";
import { BotonCopiar } from "@/diseno/BotonCopiar";
import { MONEDAS } from "@/diseno/campos";
import { Etiqueta } from "@/diseno/Etiqueta";
import { cambiosDe, erroresPorCampo, textoOpcional } from "@/diseno/formularios";
import { InsigniaActivo, InsigniaMoneda } from "@/diseno/Insignias";
import { notificarExito } from "@/diseno/notificaciones";
import { Pagina } from "@/diseno/Pagina";
import { PestanasEstado } from "@/diseno/PestanasEstado";
import { PieDialogo } from "@/diseno/PieDialogo";
import { type ColumnaTabla, TablaDatos } from "@/diseno/TablaDatos";
import { TarjetaResumen } from "@/diseno/TarjetaResumen";
import { usePermisos } from "@/sesion/permisos";

export const consultasCuentas = {
  lista: (incluirInactivas = false) =>
    queryOptions({
      queryKey: ["cuentas-empresa", { incluirInactivas }],
      queryFn: ({ signal }) =>
        resultado(
          api.GET("/api/v1/cuentas-empresa", {
            params: { query: { incluir_inactivas: incluirInactivas } },
            signal,
          }),
        ),
    }),
};

type TipoCuenta = "CORRIENTE" | "AHORROS" | "DETRACCIONES";

const TIPOS_CUENTA: { value: TipoCuenta; label: string }[] = [
  { value: "CORRIENTE", label: "Cuenta corriente" },
  { value: "AHORROS", label: "Cuenta de ahorros" },
  { value: "DETRACCIONES", label: "Detracciones (SPOT)" },
];

export function nombreTipoCuenta(tipo: string): string {
  return TIPOS_CUENTA.find((t) => t.value === tipo)?.label ?? tipo;
}

/** CCI en bloques legibles: banco (3) - oficina (3) - cuenta (12) - control (2). */
export function formatearCci(cci: string): string {
  const digitos = cci.replace(/\D/g, "");
  if (digitos.length !== 20) {
    return cci;
  }
  return `${digitos.slice(0, 3)}-${digitos.slice(3, 6)}-${digitos.slice(6, 18)}-${digitos.slice(18)}`;
}

interface ValoresCuenta {
  id_banco: string | null;
  moneda: string;
  tipo_cuenta: TipoCuenta;
  numero_cuenta: string;
  cci: string;
  descripcion: string;
  activa: boolean;
}

const esquema = z
  .object({
    id_banco: z.string().nullable(),
    moneda: z.string(),
    tipo_cuenta: z.enum(["CORRIENTE", "AHORROS", "DETRACCIONES"]),
    numero_cuenta: z
      .string()
      .trim()
      .regex(/^[0-9-]{6,30}$/, { error: "De 6 a 30 dígitos (puede incluir guiones)." }),
    cci: z
      .string()
      .trim()
      .refine((cci) => cci === "" || /^\d{20}$/.test(cci), { error: "El CCI tiene 20 dígitos." }),
    descripcion: z.string().max(150, { error: "Máximo 150 caracteres." }),
    activa: z.boolean(),
  })
  .refine((v) => v.id_banco !== null, { error: "Seleccione el banco.", path: ["id_banco"] })
  .refine((v) => v.tipo_cuenta !== "DETRACCIONES" || v.moneda === "PEN", {
    error: "La cuenta de detracciones siempre es en soles.",
    path: ["moneda"],
  });

function CampoCci(props: TextInputProps) {
  const largo = String(props.value ?? "").replace(/\D/g, "").length;
  return (
    <TextInput
      label={<Etiqueta texto="CCI" ayuda="Código de cuenta interbancario: 20 dígitos." />}
      aria-label="CCI"
      placeholder="20 dígitos"
      inputMode="numeric"
      maxLength={20}
      rightSectionWidth={56}
      rightSection={
        <Text size="xs" c={largo === 20 ? "verde" : "dimmed"} className="gm-numero" aria-hidden>
          {largo}/20
        </Text>
      }
      {...props}
    />
  );
}

function FormularioCuenta({
  cuenta,
  alGuardar,
  alCancelar,
}: {
  cuenta?: CuentaEmpresaSalida;
  alGuardar: () => void;
  alCancelar: () => void;
}) {
  const clienteConsultas = useQueryClient();
  const bancos = useQuery({ ...consultasReferencia.bancos(), enabled: cuenta === undefined });
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const iniciales: ValoresCuenta = {
    id_banco: cuenta ? String(cuenta.id_banco) : null,
    moneda: cuenta?.moneda ?? "PEN",
    tipo_cuenta: cuenta?.tipo_cuenta ?? "CORRIENTE",
    numero_cuenta: cuenta?.numero_cuenta ?? "",
    cci: cuenta?.cci ?? "",
    descripcion: cuenta?.descripcion ?? "",
    activa: cuenta?.activa ?? true,
  };
  const formulario = useForm<ValoresCuenta>({
    mode: "controlled",
    initialValues: iniciales,
    validate: schemaResolver(esquema, { sync: true }),
  });
  const valores = formulario.getValues();
  const esDetraccion = valores.tipo_cuenta === "DETRACCIONES";
  const guardar = useMutation({
    mutationFn: (v: ValoresCuenta) => {
      const cci = v.tipo_cuenta === "DETRACCIONES" && !cuenta?.cci ? null : textoOpcional(v.cci);
      return cuenta
        ? resultado(
            api.PATCH("/api/v1/cuentas-empresa/{id_cuenta_empresa}", {
              params: { path: { id_cuenta_empresa: cuenta.id_cuenta_empresa } },
              body: cambiosDe(
                { cci: cuenta.cci, descripcion: cuenta.descripcion, activa: cuenta.activa },
                { cci, descripcion: textoOpcional(v.descripcion), activa: v.activa },
              ),
            }),
          )
        : resultado(
            api.POST("/api/v1/cuentas-empresa", {
              body: {
                id_banco: Number(v.id_banco),
                moneda: v.moneda as "PEN" | "USD",
                tipo_cuenta: v.tipo_cuenta,
                numero_cuenta: v.numero_cuenta.trim(),
                cci,
                descripcion: textoOpcional(v.descripcion),
              },
            }),
          );
    },
    onSuccess: async () => {
      await clienteConsultas.invalidateQueries({ queryKey: ["cuentas-empresa"] });
      alGuardar();
    },
    onError: (error) => {
      const porCampo = erroresPorCampo(error, Object.keys(iniciales), {
        CUENTA_DUPLICADA: "numero_cuenta",
        BANCO_INEXISTENTE: "id_banco",
        DETRACCION_EN_SOLES: "moneda",
      });
      if (porCampo) {
        formulario.setErrors(porCampo);
      } else {
        setErrorGeneral(mensajeDeError(error));
      }
    },
  });
  // La cuenta de detracciones del Banco de la Nación es en soles y no tiene CCI.
  const cambiarTipo = (tipo: string | null) => {
    const nuevo = (tipo ?? "CORRIENTE") as TipoCuenta;
    formulario.setFieldValue("tipo_cuenta", nuevo);
    if (nuevo === "DETRACCIONES") {
      formulario.setFieldValue("moneda", "PEN");
      formulario.setFieldValue("cci", "");
    }
  };
  const mostrarCci = !esDetraccion || Boolean(cuenta?.cci);

  return (
    <form
      onSubmit={formulario.onSubmit((v) => {
        setErrorGeneral(null);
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
        {cuenta ? (
          <TarjetaResumen
            datos={[
              { etiqueta: "Banco", valor: cuenta.banco },
              { etiqueta: "Tipo", valor: nombreTipoCuenta(cuenta.tipo_cuenta) },
              { etiqueta: "Moneda", valor: <InsigniaMoneda moneda={cuenta.moneda} /> },
              {
                etiqueta: "Número de cuenta",
                valor: <span className="gm-numero">{cuenta.numero_cuenta}</span>,
              },
            ]}
          />
        ) : (
          <SimpleGrid cols={{ base: 1, sm: 2 }}>
            <Select
              label="Banco"
              withAsterisk
              searchable
              placeholder="Seleccione el banco"
              nothingFoundMessage="Sin coincidencias"
              data={(bancos.data ?? []).map((b) => ({
                value: String(b.id_banco),
                label: b.descripcion,
              }))}
              {...formulario.getInputProps("id_banco")}
            />
            <Select
              label="Tipo de cuenta"
              data={TIPOS_CUENTA}
              allowDeselect={false}
              {...formulario.getInputProps("tipo_cuenta")}
              onChange={cambiarTipo}
            />
            <Select
              label="Moneda"
              data={MONEDAS}
              allowDeselect={false}
              disabled={esDetraccion}
              {...formulario.getInputProps("moneda")}
            />
            <TextInput
              label="Número de cuenta"
              withAsterisk
              placeholder="193-1234567-0-12"
              inputMode="numeric"
              {...formulario.getInputProps("numero_cuenta")}
            />
          </SimpleGrid>
        )}
        {mostrarCci && <CampoCci {...formulario.getInputProps("cci")} />}
        <TextInput
          label="Alias / Uso"
          placeholder="Recaudación principal"
          maxLength={150}
          {...formulario.getInputProps("descripcion")}
        />
        {cuenta && (
          <Switch
            label="Cuenta activa"
            description={valores.activa ? undefined : "No se ofrecerá en depósitos nuevos."}
            {...formulario.getInputProps("activa", { type: "checkbox" })}
          />
        )}
        <PieDialogo>
          <Button variant="default" onClick={alCancelar}>
            Cancelar
          </Button>
          <Button type="submit" loading={guardar.isPending}>
            {cuenta ? "Guardar cambios" : "Registrar cuenta"}
          </Button>
        </PieDialogo>
      </Stack>
    </form>
  );
}

/** Valor con su botón de copiar, sin cortes de línea. */
function ValorCopiable({
  texto,
  valor,
  etiqueta,
}: {
  texto: string;
  valor: string;
  etiqueta: string;
}) {
  return (
    <Group gap={4} wrap="nowrap" justify="flex-end">
      <Text size="sm" className="gm-numero">
        {texto}
      </Text>
      <BotonCopiar valor={valor} etiqueta={etiqueta} />
    </Group>
  );
}

/** Cuentas bancarias de GM: destino de los depósitos y base de la conciliación bancaria. */
export function PaginaCuentas() {
  const { tiene } = usePermisos();
  const editable = tiene("conciliacion:gestionar");
  const [estado, setEstado] = useState<"activas" | "inactivas">("activas");
  const [dialogo, setDialogo] = useState<{ cuenta?: CuentaEmpresaSalida } | null>(null);
  const consulta = useQuery(consultasCuentas.lista(true));
  const todas = consulta.data ?? [];
  const activas = todas.filter((c) => c.activa);
  const inactivas = todas.filter((c) => !c.activa);

  const columnas: ColumnaTabla<CuentaEmpresaSalida>[] = [
    {
      clave: "banco",
      titulo: "Banco",
      orden: (c) => c.banco,
      celda: (c) => (
        <Text fw={600} size="sm">
          {c.banco}
        </Text>
      ),
    },
    {
      clave: "tipo",
      titulo: "Tipo",
      orden: (c) => nombreTipoCuenta(c.tipo_cuenta),
      celda: (c) => (
        <Text size="sm" style={{ whiteSpace: "nowrap" }}>
          {nombreTipoCuenta(c.tipo_cuenta)}
        </Text>
      ),
    },
    {
      clave: "moneda",
      titulo: "Moneda",
      ancho: 90,
      celda: (c) => <InsigniaMoneda moneda={c.moneda} />,
    },
    {
      clave: "numero",
      titulo: "Número",
      numerica: true,
      celda: (c) => (
        <ValorCopiable
          texto={c.numero_cuenta}
          valor={c.numero_cuenta}
          etiqueta={`Copiar número ${c.numero_cuenta}`}
        />
      ),
    },
    {
      clave: "cci",
      titulo: "CCI",
      numerica: true,
      visibleDesde: "md",
      celda: (c) =>
        c.cci ? (
          <ValorCopiable
            texto={formatearCci(c.cci)}
            valor={c.cci}
            etiqueta={`Copiar CCI ${c.cci}`}
          />
        ) : (
          <Text size="sm" c="dimmed">
            —
          </Text>
        ),
    },
    {
      clave: "descripcion",
      titulo: "Alias / Uso",
      visibleDesde: "lg",
      orden: (c) => c.descripcion,
      celda: (c) =>
        c.descripcion ?? (
          <Text size="sm" c="dimmed">
            —
          </Text>
        ),
    },
    {
      clave: "estado",
      titulo: "Estado",
      ancho: 100,
      celda: (c) => <InsigniaActivo activo={c.activa} textos={["Activa", "Inactiva"]} />,
    },
    ...(editable
      ? [
          {
            clave: "acciones",
            titulo: "",
            ancho: 56,
            celda: (c: CuentaEmpresaSalida) => (
              <Tooltip label="Editar cuenta">
                <ActionIcon
                  variant="subtle"
                  aria-label={`Editar cuenta ${c.numero_cuenta}`}
                  onClick={() => setDialogo({ cuenta: c })}
                >
                  <IconEdit size={16} />
                </ActionIcon>
              </Tooltip>
            ),
          },
        ]
      : []),
  ];

  return (
    <Pagina
      titulo="Cuentas de GM"
      descripcion="Cuentas bancarias de la empresa donde se reciben los depósitos y las detracciones."
      acciones={
        editable && (
          <Button leftSection={<IconPlus size={18} />} onClick={() => setDialogo({})}>
            Registrar cuenta
          </Button>
        )
      }
    >
      {consulta.data?.length === 0 && (
        <Alert color="blue" icon={<IconInfoCircle />} title="Aún no hay cuentas registradas">
          Contabilidad debe registrar las cuentas del BCP, del BBVA y la de detracciones del Banco
          de la Nación. Con ellas se importan los estados de cuenta y se concilian los depósitos.
        </Alert>
      )}
      <PestanasEstado
        etiqueta="Estado de las cuentas"
        valor={estado}
        alCambiar={setEstado}
        opciones={[
          { valor: "activas", etiqueta: "Activas", cantidad: consulta.data && activas.length },
          {
            valor: "inactivas",
            etiqueta: "Inactivas",
            cantidad: consulta.data && inactivas.length,
          },
        ]}
        style={{ alignSelf: "flex-start" }}
      />
      <TablaDatos
        etiqueta="Cuentas de la empresa"
        columnas={columnas}
        filas={consulta.data && (estado === "activas" ? activas : inactivas)}
        claveFila={(c) => c.id_cuenta_empresa}
        cargando={consulta.isPending}
        error={consulta.error}
        alReintentar={() => void consulta.refetch()}
        vacio={estado === "activas" ? "No hay cuentas activas." : "No hay cuentas inactivas."}
      />
      <Modal
        opened={dialogo !== null}
        onClose={() => setDialogo(null)}
        title={dialogo?.cuenta ? "Editar cuenta" : "Registrar cuenta"}
        size="lg"
      >
        {dialogo && (
          <FormularioCuenta
            cuenta={dialogo.cuenta}
            alCancelar={() => setDialogo(null)}
            alGuardar={() => {
              setDialogo(null);
              notificarExito("La cuenta quedó guardada.");
            }}
          />
        )}
      </Modal>
    </Pagina>
  );
}
