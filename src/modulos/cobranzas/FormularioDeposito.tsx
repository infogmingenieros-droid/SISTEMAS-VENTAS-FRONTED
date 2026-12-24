import {
  Alert,
  Button,
  Card,
  Group,
  Select,
  SimpleGrid,
  Stack,
  Text,
  Textarea,
  TextInput,
  Title,
} from "@mantine/core";
import { schemaResolver, useForm } from "@mantine/form";
import { IconExternalLink } from "@tabler/icons-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { z } from "zod/v4";
import { api, resultado } from "@/api/cliente";
import { mensajeDeError } from "@/api/errores";
import type { DepositoDetalle } from "@/api/esquema";
import { CampoFecha, CampoMonto, SelectorCliente } from "@/diseno/campos";
import { cambiosDe, erroresPorCampo, textoOpcional } from "@/diseno/formularios";
import { PieDialogo } from "@/diseno/PieDialogo";
import { CANALES } from "@/modulos/cobranzas/consultas";
import {
  type AplicacionEditable,
  aplicacionesParaApi,
  EditorAplicaciones,
} from "@/modulos/cobranzas/EditorAplicaciones";
import { consultasCuentas } from "@/modulos/cuentas/PaginaCuentas";
import { decimalParaApi } from "@/utilidades/decimal";
import { hoyEnLima } from "@/utilidades/formato";
import { montoParaApi } from "@/utilidades/montos";

interface ValoresDeposito {
  id_cuenta_empresa: string | null;
  fecha_abono: string | null;
  monto: number | string;
  numero_operacion: string;
  canal: string;
  depositado_por: string;
  hipervinculo_voucher: string;
  tipo_cambio: number | string;
  observacion: string;
}

const esquema = z
  .object({
    id_cuenta_empresa: z.string().nullable(),
    fecha_abono: z.string().nullable(),
    monto: z
      .union([z.number(), z.string()])
      .refine((v) => Number(v) > 0, { error: "Mayor que 0." }),
    numero_operacion: z
      .string()
      .trim()
      .min(1, { error: "Indique el número de operación del banco." })
      .max(100),
    canal: z.string(),
    depositado_por: z.string().max(150),
    hipervinculo_voucher: z
      .string()
      .trim()
      .refine((e) => e === "" || /^https:\/\/\S+$/.test(e), { error: "Debe empezar con https://" }),
    tipo_cambio: z.union([z.number(), z.string()]),
    observacion: z.string().max(500),
  })
  .check((contexto) => {
    const v = contexto.value;
    const error = (path: string, message: string) =>
      contexto.issues.push({ code: "custom", message, input: v, path: [path] });
    if (v.id_cuenta_empresa === null)
      error("id_cuenta_empresa", "Elija la cuenta de GM donde se abonó.");
    if (v.fecha_abono === null) error("fecha_abono", "Indique la fecha del abono.");
    if (v.canal === "EFECTIVO" && v.depositado_por.trim() === "")
      error("depositado_por", "En efectivo, indique quién hizo el depósito.");
  });

const CODIGOS_POR_CAMPO: Record<string, string> = {
  OPERACION_DUPLICADA: "numero_operacion",
  DEPOSITO_DUPLICADO: "numero_operacion",
  FECHA_FUTURA: "fecha_abono",
};

/**
 * Depósito bancario recibido en una cuenta de GM. Al registrarlo se puede aplicar a las
 * facturas con saldo del cliente (un depósito corresponde a un solo cliente).
 */
export function FormularioDeposito({
  deposito,
  alGuardar,
  alCancelar,
}: {
  deposito?: DepositoDetalle;
  alGuardar: (deposito: DepositoDetalle) => void;
  alCancelar: () => void;
}) {
  const clienteConsultas = useQueryClient();
  const cuentas = useQuery(consultasCuentas.lista());
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const [idCliente, setIdCliente] = useState<string | null>(null);
  const [aplicaciones, setAplicaciones] = useState<AplicacionEditable[]>([]);
  const iniciales: ValoresDeposito = {
    id_cuenta_empresa: deposito?.id_cuenta_empresa ? String(deposito.id_cuenta_empresa) : null,
    fecha_abono: deposito?.fecha_abono ?? hoyEnLima(),
    monto: deposito ? Number(deposito.monto) : "",
    numero_operacion: deposito?.numero_operacion ?? "",
    canal: deposito?.canal ?? "TRANSFERENCIA",
    depositado_por: deposito?.depositado_por ?? "",
    hipervinculo_voucher: deposito?.hipervinculo_voucher ?? "",
    tipo_cambio: deposito?.tipo_cambio ? Number(deposito.tipo_cambio) : "",
    observacion: deposito?.observacion ?? "",
  };
  const formulario = useForm<ValoresDeposito>({
    mode: "controlled",
    initialValues: iniciales,
    validate: schemaResolver(esquema, { sync: true }),
  });
  const v = formulario.getValues();
  const cuenta = cuentas.data?.find((c) => String(c.id_cuenta_empresa) === v.id_cuenta_empresa);
  const moneda = cuenta?.moneda ?? deposito?.moneda ?? "PEN";
  const enlace = v.hipervinculo_voucher.trim();
  const enlaceValido = /^https:\/\/\S+$/.test(enlace);

  const guardar = useMutation({
    mutationFn: (valores: ValoresDeposito) => {
      const datos = {
        id_cuenta_empresa: Number(valores.id_cuenta_empresa),
        fecha_abono: valores.fecha_abono ?? hoyEnLima(),
        monto: montoParaApi(valores.monto) ?? "0",
        numero_operacion: valores.numero_operacion.trim(),
        canal: valores.canal as "TRANSFERENCIA" | "DEPOSITO_VENTANILLA" | "EFECTIVO" | "CHEQUE",
        depositado_por: textoOpcional(valores.depositado_por),
        hipervinculo_voucher: textoOpcional(valores.hipervinculo_voucher),
        tipo_cambio: decimalParaApi(valores.tipo_cambio, 4),
        observacion: textoOpcional(valores.observacion),
      };
      if (deposito) {
        return resultado(
          api.PATCH("/api/v1/cobranzas/depositos/{id_deposito}", {
            params: { path: { id_deposito: deposito.id_deposito } },
            body: cambiosDe(
              {
                id_cuenta_empresa: deposito.id_cuenta_empresa,
                fecha_abono: deposito.fecha_abono,
                monto: deposito.monto,
                numero_operacion: deposito.numero_operacion,
                canal: deposito.canal,
                depositado_por: deposito.depositado_por,
                hipervinculo_voucher: deposito.hipervinculo_voucher,
                tipo_cambio: deposito.tipo_cambio,
                observacion: deposito.observacion,
              } as Record<string, unknown>,
              datos as Record<string, unknown>,
            ),
          }),
        );
      }
      return resultado(
        api.POST("/api/v1/cobranzas/depositos", {
          body: { ...datos, aplicaciones: aplicacionesParaApi(aplicaciones) },
        }),
      );
    },
    onSuccess: async (guardado) => {
      await clienteConsultas.invalidateQueries({ queryKey: ["cobranzas"] });
      alGuardar(guardado);
    },
    onError: (error) => {
      const porCampo = erroresPorCampo(error, Object.keys(iniciales), CODIGOS_POR_CAMPO);
      if (porCampo) {
        formulario.setErrors(porCampo);
      }
      setErrorGeneral(mensajeDeError(error));
    },
  });

  return (
    <form
      onSubmit={formulario.onSubmit((valores) => {
        setErrorGeneral(null);
        guardar.mutate(valores);
      })}
      noValidate
    >
      <Stack gap="md">
        {errorGeneral && (
          <Alert color="red" role="alert">
            {errorGeneral}
          </Alert>
        )}
        {cuentas.data?.length === 0 && (
          <Alert color="orange">
            Registre primero las cuentas bancarias de GM (Organización → Cuentas de GM).
          </Alert>
        )}
        <SimpleGrid cols={{ base: 1, sm: 2 }}>
          <Select
            label="Cuenta de GM"
            withAsterisk
            placeholder="Elija la cuenta donde se abonó"
            nothingFoundMessage="No hay cuentas activas"
            data={(cuentas.data ?? [])
              .filter((c) => c.activa || c.id_cuenta_empresa === deposito?.id_cuenta_empresa)
              .map((c) => ({
                value: String(c.id_cuenta_empresa),
                label: `${c.banco} · ${c.moneda === "USD" ? "Dólares" : "Soles"} · ${c.numero_cuenta}${c.tipo_cuenta === "DETRACCIONES" ? " (detracciones)" : ""}`,
              }))}
            key={formulario.key("id_cuenta_empresa")}
            {...formulario.getInputProps("id_cuenta_empresa")}
          />
          <CampoFecha
            label="Fecha del abono"
            withAsterisk
            clearable={false}
            maxDate={hoyEnLima()}
            key={formulario.key("fecha_abono")}
            {...formulario.getInputProps("fecha_abono")}
          />
          <CampoMonto
            label="Monto"
            withAsterisk
            moneda={moneda}
            allowNegative={false}
            key={formulario.key("monto")}
            {...formulario.getInputProps("monto")}
          />
          <TextInput
            label="N.° de operación"
            withAsterisk
            key={formulario.key("numero_operacion")}
            {...formulario.getInputProps("numero_operacion")}
          />
          <Select
            label="Canal"
            data={CANALES}
            allowDeselect={false}
            key={formulario.key("canal")}
            {...formulario.getInputProps("canal")}
          />
          {/* Sin descripción debajo de la etiqueta: queda alineado con «Canal». */}
          <TextInput
            label="Depositado por"
            withAsterisk={v.canal === "EFECTIVO"}
            placeholder={
              v.canal === "EFECTIVO"
                ? "Persona de GM que llevó el efectivo"
                : "Nombre de quien hizo el depósito"
            }
            key={formulario.key("depositado_por")}
            {...formulario.getInputProps("depositado_por")}
          />
        </SimpleGrid>
        <Group gap="sm" align="flex-start" wrap="nowrap">
          <TextInput
            label="Enlace al voucher"
            placeholder="https://…"
            style={{ flex: 1 }}
            key={formulario.key("hipervinculo_voucher")}
            {...formulario.getInputProps("hipervinculo_voucher")}
          />
          <Button
            component="a"
            href={enlaceValido ? enlace : undefined}
            target="_blank"
            rel="noopener noreferrer"
            variant="default"
            leftSection={<IconExternalLink size={16} />}
            disabled={!enlaceValido}
            mt={25}
          >
            Probar enlace
          </Button>
        </Group>
        <Textarea
          label="Observación"
          autosize
          key={formulario.key("observacion")}
          {...formulario.getInputProps("observacion")}
        />
        {!deposito && (
          <Card withBorder>
            <Title order={5} mb={4}>
              Aplicación a facturas (opcional)
            </Title>
            <Text size="xs" c="dimmed" mb="sm">
              Un depósito corresponde a un solo cliente; también puede aplicarse después.
            </Text>
            <SelectorCliente
              label="Cliente que pagó"
              soloActivos={false}
              value={idCliente}
              onChange={(valor) => {
                setIdCliente(valor);
                setAplicaciones([]);
              }}
              mb="sm"
            />
            <EditorAplicaciones
              idCliente={idCliente ? Number(idCliente) : null}
              monedaDeposito={moneda}
              disponible={montoParaApi(v.monto)}
              aplicaciones={aplicaciones}
              alCambiar={setAplicaciones}
            />
          </Card>
        )}
        <PieDialogo>
          <Button variant="default" onClick={alCancelar}>
            Cancelar
          </Button>
          <Button type="submit" loading={guardar.isPending}>
            {deposito ? "Guardar cambios" : "Registrar depósito"}
          </Button>
        </PieDialogo>
      </Stack>
    </form>
  );
}
