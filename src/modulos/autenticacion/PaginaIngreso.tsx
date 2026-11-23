import { Alert, Button, Paper, PasswordInput, Stack, Text, TextInput, Title } from "@mantine/core";
import { schemaResolver, useForm } from "@mantine/form";
import { useDocumentTitle } from "@mantine/hooks";
import { IconAlertTriangle, IconInfoCircle, IconLogin2 } from "@tabler/icons-react";
import { useState } from "react";
import { Navigate, useNavigate, useSearchParams } from "react-router";
import { z } from "zod/v4";
import { mensajeDeError } from "@/api/errores";
import logoColor from "@/assets/marca/logo-gm.png";
import logoBlanco from "@/assets/marca/logo-gm-blanco.png";
import { FOTOS_GM } from "@/modulos/autenticacion/fotos";
import clases from "@/modulos/autenticacion/PaginaIngreso.module.css";
import { PantallaCarga } from "@/modulos/sistema/PantallaCarga";
import type { MotivoCierre } from "@/sesion/canal";
import { destinoSeguro } from "@/sesion/guardas";
import { useSesion } from "@/sesion/ProveedorSesion";

const esquema = z.object({
  usuario: z.string().trim().min(1, { error: "Ingrese su usuario." }),
  clave: z.string().min(1, { error: "Ingrese su contraseña." }),
});

const MENSAJES_CIERRE: Record<MotivoCierre, { color: string; texto: string }> = {
  cerrada: { color: "verde", texto: "Cerró su sesión correctamente." },
  expirada: { color: "blue", texto: "Su sesión llegó a su duración máxima. Vuelva a ingresar." },
  revocada: {
    color: "orange",
    texto:
      "Su sesión se cerró por seguridad: un administrador la cerró o se detectó un uso indebido. Vuelva a ingresar.",
  },
  inactivo: {
    color: "red",
    texto: "Su usuario fue desactivado. Comuníquese con el administrador del sistema.",
  },
  invalida: { color: "blue", texto: "Su sesión ya no es válida. Vuelva a ingresar." },
};

export function PaginaIngreso() {
  useDocumentTitle("Ingresar · GM Ventas");
  const { sesion, iniciar } = useSesion();
  const navegar = useNavigate();
  const [parametros] = useSearchParams();
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const formulario = useForm({
    mode: "uncontrolled",
    initialValues: { usuario: "", clave: "" },
    validate: schemaResolver(esquema, { sync: true }),
  });
  const destino = destinoSeguro(parametros.get("siguiente"));

  if (sesion.estado === "verificando") {
    return <PantallaCarga />;
  }
  if (sesion.estado === "activa" && !enviando) {
    return <Navigate to={sesion.perfil.debe_cambiar_clave ? "/cambiar-clave" : destino} replace />;
  }
  const motivo = sesion.estado === "anonima" ? sesion.motivo : null;

  const enviar = async (valores: { usuario: string; clave: string }) => {
    setError(null);
    setEnviando(true);
    try {
      const perfil = await iniciar(valores.usuario.trim(), valores.clave);
      navegar(perfil.debe_cambiar_clave ? "/cambiar-clave" : destino, { replace: true });
    } catch (fallo) {
      setError(mensajeDeError(fallo));
      formulario.setFieldValue("clave", "");
      setEnviando(false);
    }
  };

  return (
    <div className={clases.pagina}>
      <section className={clases.galeria} aria-hidden="true">
        {FOTOS_GM.map((foto, indice) => (
          <img
            key={foto.src}
            src={foto.src}
            alt=""
            className={clases.foto}
            style={{ animationDelay: `${indice * 8 - 1.6}s` }}
            loading={indice === 0 ? "eager" : "lazy"}
            decoding="async"
          />
        ))}
        <div className={clases.velo} />
        <div className={clases.mensaje}>
          <img src={logoBlanco} alt="" height={56} />
          <Title order={1} c="white" className={clases.lema}>
            Comprometidos con la calidad y las necesidades de nuestros clientes
          </Title>
          <span className={clases.acento} />
          <Text c="gray.3" mt="md" maw={560}>
            Ingeniería, seguridad y medio ambiente bajo estándares nacionales e internacionales de
            calidad.
          </Text>
        </div>
      </section>

      <main className={clases.panel}>
        <Paper className={clases.tarjeta} withBorder shadow="sm" p="xl">
          <Stack gap="lg">
            <img src={logoColor} alt="GM Ingenieros y Consultores" height={46} width={243} />
            <div>
              <Title order={2} fz="h3">
                Sistema de Ventas
              </Title>
              <Text c="dimmed" size="sm">
                Ingrese con su usuario corporativo.
              </Text>
            </div>

            {motivo && !error && (
              <Alert color={MENSAJES_CIERRE[motivo].color} icon={<IconInfoCircle />}>
                {MENSAJES_CIERRE[motivo].texto}
              </Alert>
            )}
            {error && (
              <Alert color="red" icon={<IconAlertTriangle />} role="alert">
                {error}
              </Alert>
            )}

            <form onSubmit={formulario.onSubmit(enviar)} noValidate>
              <Stack gap="md">
                <TextInput
                  label="Usuario"
                  autoComplete="username"
                  autoFocus
                  key={formulario.key("usuario")}
                  {...formulario.getInputProps("usuario")}
                />
                <PasswordInput
                  label="Contraseña"
                  autoComplete="current-password"
                  key={formulario.key("clave")}
                  {...formulario.getInputProps("clave")}
                />
                <Button
                  type="submit"
                  size="md"
                  fullWidth
                  loading={enviando}
                  leftSection={<IconLogin2 size={18} />}
                >
                  Ingresar
                </Button>
              </Stack>
            </form>

            <Text size="xs" c="dimmed">
              ¿Olvidó su contraseña? Pida el restablecimiento al administrador del sistema.
            </Text>
          </Stack>
        </Paper>
        <Text size="xs" c="dimmed" ta="center">
          © {new Date().getFullYear()} GM Ingenieros y Consultores S.A.C. · RUC 20555841095
        </Text>
      </main>
    </div>
  );
}
