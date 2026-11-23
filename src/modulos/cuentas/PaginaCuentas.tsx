import {
  ActionIcon,
  Alert,
  Button,
  Checkbox,
  Group,
  Modal,
  Select,
  SimpleGrid,
  Stack,
  Switch,
  Text,
  TextInput,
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
import { MONEDAS } from "@/diseno/campos";
import { cambiosDe, erroresPorCampo, textoOpcional } from "@/diseno/formularios";
import { InsigniaActivo, InsigniaMoneda } from "@/diseno/Insignias";
import { notificarExito } from "@/diseno/notificaciones";
import { Pagina } from "@/diseno/Pagina";
import { type ColumnaTabla, TablaDatos } from "@/diseno/TablaDatos";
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

const TIPOS_CUENTA = [
  { value: "CORRIENTE", label: "Cuenta corriente" },
  { value: "AHORROS", label: "Cuenta de ahorros" },
  { value: "DETRACCIONES", label: "Cuenta de detracciones (Banco de la Nación)" },
];

function nombreTipoCuenta(tipo: string): string {
  return TIPOS_CUENTA.find((t) => t.value === tipo)?.label ?? tipo;
}

interface ValoresCuenta {
  id_banco: string | null;
  moneda: string;
  tipo_cuenta: string;
  numero_cuenta: string;
  cci: string;
  descripcion: string;
  activa: boolean;
}

const esquema = z
  .object({
    id_banco: z.string().nullable(),
    moneda: z.string(),
    tipo_cuenta: z.string(),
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
  const bancos = useQuery(consultasReferencia.bancos());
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
    mode: "uncontrolled",
    initialValues: iniciales,
    validate: schemaResolver(esquema, { sync: true }),
  });
  const guardar = useMutation({
    mutationFn: (v: ValoresCuenta) =>
      cuenta
        ? resultado(
            api.PATCH("/api/v1/cuentas-empresa/{id_cuenta_empresa}", {
              params: { path: { id_cuenta_empresa: cuenta.id_cuenta_empresa } },
              body: cambiosDe(
                { cci: cuenta.cci, descripcion: cuenta.descripcion, activa: cuenta.activa },
                {
                  cci: textoOpcional(v.cci),
                  descripcion: textoOpcional(v.descripcion),
                  activa: v.activa,
                },
              ),
            }),
          )
        : resultado(
            api.POST("/api/v1/cuentas-empresa", {
              body: {
                id_banco: Number(v.id_banco),
                moneda: v.moneda as "PEN" | "USD",
                tipo_cuenta: v.tipo_cuenta as "CORRIENTE" | "AHORROS" | "DETRACCIONES",
                numero_cuenta: v.numero_cuenta.trim(),
                cci: textoOpcional(v.cci),
                descripcion: textoOpcional(v.descripcion),
              },
            }),
          ),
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
  return (
    <form onSubmit={formulario.onSubmit((v) => guardar.mutate(v))} noValidate>
      <Stack gap="md">
        {errorGeneral && <Alert color="red">{errorGeneral}</Alert>}
        <SimpleGrid cols={{ base: 1, sm: 2 }}>
          <Select
            label="Banco"
            withAsterisk
            searchable
            disabled={cuenta !== undefined}
            data={(bancos.data ?? []).map((b) => ({
              value: String(b.id_banco),
              label: b.descripcion,
            }))}
            key={formulario.key("id_banco")}
            {...formulario.getInputProps("id_banco")}
          />
          <Select
            label="Tipo de cuenta"
            data={TIPOS_CUENTA}
            allowDeselect={false}
            disabled={cuenta !== undefined}
            key={formulario.key("tipo_cuenta")}
            {...formulario.getInputProps("tipo_cuenta")}
          />
          <Select
            label="Moneda"
            data={MONEDAS}
            allowDeselect={false}
            disabled={cuenta !== undefined}
            key={formulario.key("moneda")}
            {...formulario.getInputProps("moneda")}
          />
          <TextInput
            label="Número de cuenta"
            withAsterisk
            disabled={cuenta !== undefined}
            key={formulario.key("numero_cuenta")}
            {...formulario.getInputProps("numero_cuenta")}
          />
        </SimpleGrid>
        <TextInput
          label="CCI"
          description="Código de cuenta interbancario (20 dígitos)."
          key={formulario.key("cci")}
          {...formulario.getInputProps("cci")}
        />
        <TextInput
          label="Descripción"
          placeholder="Por ejemplo: Recaudación principal BCP"
          key={formulario.key("descripcion")}
          {...formulario.getInputProps("descripcion")}
        />
        {cuenta && (
          <Checkbox
            label="Cuenta activa"
            key={formulario.key("activa")}
            {...formulario.getInputProps("activa", { type: "checkbox" })}
          />
        )}
        <Group justify="flex-end" mt="sm">
          <Button variant="default" onClick={alCancelar}>
            Cancelar
          </Button>
          <Button type="submit" loading={guardar.isPending}>
            {cuenta ? "Guardar cambios" : "Registrar cuenta"}
          </Button>
        </Group>
      </Stack>
    </form>
  );
}

/** Cuentas bancarias de GM: destino de los depósitos y base de la conciliación bancaria. */
export function PaginaCuentas() {
  const { tiene } = usePermisos();
  const editable = tiene("conciliacion:gestionar");
  const [incluirInactivas, setIncluirInactivas] = useState(false);
  const [dialogo, setDialogo] = useState<{ cuenta?: CuentaEmpresaSalida } | null>(null);
  const consulta = useQuery(consultasCuentas.lista(incluirInactivas));

  const columnas: ColumnaTabla<CuentaEmpresaSalida>[] = [
    {
      clave: "banco",
      titulo: "Banco",
      celda: (c) => (
        <Text fw={600} size="sm">
          {c.banco}
        </Text>
      ),
    },
    { clave: "tipo", titulo: "Tipo", celda: (c) => nombreTipoCuenta(c.tipo_cuenta) },
    {
      clave: "moneda",
      titulo: "Moneda",
      ancho: 90,
      celda: (c) => <InsigniaMoneda moneda={c.moneda} />,
    },
    {
      clave: "numero",
      titulo: "Número",
      celda: (c) => (
        <Text ff="monospace" size="sm">
          {c.numero_cuenta}
        </Text>
      ),
    },
    {
      clave: "cci",
      titulo: "CCI",
      visibleDesde: "md",
      celda: (c) => (
        <Text ff="monospace" size="sm">
          {c.cci ?? "—"}
        </Text>
      ),
    },
    {
      clave: "descripcion",
      titulo: "Descripción",
      visibleDesde: "lg",
      celda: (c) => c.descripcion ?? "—",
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
              <ActionIcon
                variant="subtle"
                aria-label={`Editar cuenta ${c.numero_cuenta}`}
                onClick={() => setDialogo({ cuenta: c })}
              >
                <IconEdit size={16} />
              </ActionIcon>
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
      {consulta.data?.length === 0 && !incluirInactivas && (
        <Alert color="blue" icon={<IconInfoCircle />} title="Aún no hay cuentas registradas">
          Contabilidad debe registrar las cuentas del BCP, del BBVA y la de detracciones del Banco
          de la Nación. Con ellas se importan los estados de cuenta y se concilian los depósitos.
        </Alert>
      )}
      <Switch
        label="Mostrar cuentas inactivas"
        checked={incluirInactivas}
        onChange={(evento) => setIncluirInactivas(evento.currentTarget.checked)}
      />
      <TablaDatos
        etiqueta="Cuentas de la empresa"
        columnas={columnas}
        filas={consulta.data}
        claveFila={(c) => c.id_cuenta_empresa}
        cargando={consulta.isPending}
        error={consulta.error}
        alReintentar={() => void consulta.refetch()}
        vacio="No hay cuentas registradas."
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
