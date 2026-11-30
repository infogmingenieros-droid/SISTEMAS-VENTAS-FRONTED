import {
  Alert,
  Anchor,
  Box,
  Button,
  Group,
  List,
  Modal,
  PasswordInput,
  Stack,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { schemaResolver, useForm } from "@mantine/form";
import { useDisclosure, useDocumentTitle } from "@mantine/hooks";
import {
  IconAlertTriangle,
  IconInfoCircle,
  IconLock,
  IconLogin2,
  IconUser,
} from "@tabler/icons-react";
import { type KeyboardEvent, useState } from "react";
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

/** Sistema interno: no hay autorregistro ni recuperación por correo; lo gestiona el administrador. */
function DialogoAyuda({ abierto, alCerrar }: { abierto: boolean; alCerrar: () => void }) {
  return (
    <Modal
      opened={abierto}
      onClose={alCerrar}
      title="¿Problemas para ingresar?"
      size="sm"
      radius="md"
      centered
      styles={{ title: { fontWeight: 600 } }}
    >
      <Stack gap="sm">
        <Text size="sm">
          El Sistema de Ventas es de uso interno de GM Ingenieros y Consultores. Las cuentas y las
          contraseñas las gestiona el administrador del sistema.
        </Text>
        <List size="sm" spacing={6}>
          <List.Item>
            <b>¿Olvidó su contraseña?</b> Solicite al administrador que la restablezca.
          </List.Item>
          <List.Item>
            <b>¿No puede acceder?</b> Comuníquese con el administrador.
          </List.Item>
          <List.Item>
            <b>¿Necesita una cuenta?</b> Pídala al administrador indicando su área.
          </List.Item>
        </List>
        <Group justify="flex-end" mt="xs">
          <Button variant="light" onClick={alCerrar}>
            Entendido
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}

export function PaginaIngreso() {
  useDocumentTitle("Ingresar · GM Ventas");
  const { sesion, iniciar } = useSesion();
  const navegar = useNavigate();
  const [parametros] = useSearchParams();
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [mayusculas, setMayusculas] = useState(false);
  const [ayuda, { open: abrirAyuda, close: cerrarAyuda }] = useDisclosure(false);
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
  const revisarMayusculas = (evento: KeyboardEvent<HTMLInputElement>) =>
    setMayusculas(evento.getModifierState("CapsLock"));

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
          <Title order={1} className={clases.lema}>
            Comprometidos con la calidad y las necesidades de nuestros clientes
          </Title>
          <span className={clases.acento} />
          <Text className={clases.subtexto}>
            Ingeniería, seguridad y medio ambiente bajo estándares nacionales e internacionales de
            calidad.
          </Text>
        </div>
      </section>

      <main className={clases.panel}>
        <div className={clases.contenido}>
          {/* Un solo logotipo visible: el de color en tema claro, el blanco en tema oscuro. */}
          <Box
            component="img"
            src={logoColor}
            alt="GM Ingenieros y Consultores"
            className={clases.logo}
            width={243}
            height={46}
            darkHidden
          />
          <Box
            component="img"
            src={logoBlanco}
            alt="GM Ingenieros y Consultores"
            className={clases.logo}
            width={243}
            height={46}
            lightHidden
          />
          <div>
            <Title order={2} className={clases.titulo}>
              Sistema de Ventas
            </Title>
            <Text className={clases.bajada}>Ingrese con su usuario corporativo.</Text>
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
                placeholder="Ingrese su usuario"
                size="md"
                radius="md"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                autoFocus
                leftSection={<IconUser size={18} stroke={1.6} />}
                classNames={{ label: clases.etiqueta, input: clases.campo }}
                key={formulario.key("usuario")}
                {...formulario.getInputProps("usuario")}
              />
              <PasswordInput
                label="Contraseña"
                placeholder="••••••••"
                size="md"
                radius="md"
                autoComplete="current-password"
                leftSection={<IconLock size={18} stroke={1.6} />}
                classNames={{ label: clases.etiqueta, input: clases.campo }}
                onKeyUp={revisarMayusculas}
                onKeyDown={revisarMayusculas}
                description={mayusculas ? "Bloq Mayús está activado." : undefined}
                key={formulario.key("clave")}
                {...formulario.getInputProps("clave")}
              />
              <Button
                type="submit"
                size="md"
                radius="md"
                fullWidth
                mt={4}
                loading={enviando}
                leftSection={<IconLogin2 size={18} />}
                className={clases.boton}
              >
                Ingresar
              </Button>
            </Stack>
          </form>

          <Anchor
            component="button"
            type="button"
            size="sm"
            onClick={abrirAyuda}
            className={clases.ayuda}
          >
            ¿Problemas para ingresar?
          </Anchor>
        </div>
        <Text size="xs" c="dimmed" className={clases.pie}>
          © {new Date().getFullYear()} GM Ingenieros y Consultores S.A.C. · RUC 20555841095
        </Text>
      </main>
      <DialogoAyuda abierto={ayuda} alCerrar={cerrarAyuda} />
    </div>
  );
}
