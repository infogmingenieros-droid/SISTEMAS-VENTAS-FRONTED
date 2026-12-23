import { Alert, Anchor, Badge, Button, Modal, Skeleton } from "@mantine/core";
import { IconFileCheck, IconInfoCircle, IconTrash } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router";
import { esErrorApi } from "@/api/errores";
import type { BorradorSalida } from "@/api/esquema";
import { ErrorDeCarga } from "@/diseno/ErrorDeCarga";
import { notificarExito } from "@/diseno/notificaciones";
import { Pagina } from "@/diseno/Pagina";
import {
  consultasFacturacion,
  ESTADOS_BORRADOR,
  nombreTipoNota,
} from "@/modulos/facturacion/consultas";
import { DialogoDescarte, DialogoEmision } from "@/modulos/facturacion/DialogosBorrador";
import { FormularioFactura } from "@/modulos/facturacion/FormularioFactura";
import { FormularioNotaCredito } from "@/modulos/facturacion/FormularioNotaCredito";
import { NoEncontrada } from "@/modulos/sistema/NoEncontrada";
import { SinPermiso } from "@/modulos/sistema/SinPermiso";
import { usePermisos } from "@/sesion/permisos";
import { formatearFechaHora } from "@/utilidades/formato";

/** Borrador nuevo (/borradores/nuevo?tipo=…&factura=…) o existente (/borradores/:id). */
export function PaginaBorrador() {
  const { idBorrador } = useParams();
  const [parametros] = useSearchParams();
  const navegar = useNavigate();
  const { tiene } = usePermisos();
  const [dialogo, setDialogo] = useState<"emitir" | "descartar" | null>(null);
  const nuevo = idBorrador === undefined;
  const id = Number(idBorrador);
  const consulta = useQuery({ ...consultasFacturacion.borrador(id), enabled: !nuevo });
  const idFactura = Number(parametros.get("factura"));
  const factura = useQuery({
    ...consultasFacturacion.comprobante(idFactura),
    enabled: nuevo && idFactura > 0,
  });

  if (nuevo && !tiene("comprobantes:borrador")) {
    return <SinPermiso />;
  }
  if (!nuevo && consulta.isPending) {
    return <Skeleton h={420} radius="md" />;
  }
  if (!nuevo && consulta.isError) {
    return esErrorApi(consulta.error) && consulta.error.estado === 404 ? (
      <NoEncontrada />
    ) : (
      <ErrorDeCarga error={consulta.error} alReintentar={() => void consulta.refetch()} />
    );
  }
  if (nuevo && idFactura > 0 && factura.isPending) {
    return <Skeleton h={420} radius="md" />;
  }
  const borrador = consulta.data;
  const tipo =
    borrador?.tipo ?? (parametros.get("tipo") === "NOTA_CREDITO" ? "NOTA_CREDITO" : "FACTURA");
  const editable =
    tiene("comprobantes:borrador") && (borrador === undefined || borrador.estado === "BORRADOR");
  const guardado = (b: BorradorSalida) => {
    notificarExito("El borrador quedó guardado; revise el cálculo antes de emitir.");
    if (nuevo) {
      navegar(`/borradores/${b.id_borrador}`, { replace: true });
    }
  };
  const estado = borrador ? ESTADOS_BORRADOR[borrador.estado] : null;
  const titulo = tipo === "FACTURA" ? "factura" : "nota de crédito";

  return (
    <Pagina
      titulo={
        nuevo
          ? `Nueva ${titulo}`
          : `Borrador N.° ${borrador?.id_borrador} · ${tipo === "FACTURA" ? "Factura" : "Nota de crédito"}`
      }
      volver="/borradores"
      insignias={
        estado && (
          <Badge color={estado.color} variant="light" radius="sm" size="lg">
            {estado.etiqueta}
          </Badge>
        )
      }
      descripcion={
        borrador
          ? `${borrador.cliente.nombre_empresa} · creado ${formatearFechaHora(borrador.creado_en)}${borrador.codigo_tipo_nota ? ` · ${nombreTipoNota(borrador.codigo_tipo_nota)}` : ""}`
          : "Guarda el borrador para revisar, editar o descartar libremente; al emitirlo pasa al registro oficial de Comprobantes."
      }
      acciones={
        borrador?.estado === "BORRADOR" && (
          <>
            {tiene("comprobantes:borrador") && (
              <Button
                variant="default"
                color="red"
                leftSection={<IconTrash size={18} />}
                onClick={() => setDialogo("descartar")}
              >
                Descartar
              </Button>
            )}
            {tiene("comprobantes:emitir") && (
              <Button
                leftSection={<IconFileCheck size={18} />}
                disabled={borrador.calculo === null}
                onClick={() => setDialogo("emitir")}
              >
                Emitir
              </Button>
            )}
          </>
        )
      }
    >
      {borrador?.estado === "EMITIDO" && borrador.id_comprobante && (
        <Alert color="verde" title="Borrador emitido">
          Ya es el comprobante{" "}
          <Anchor component={Link} to={`/comprobantes/${borrador.id_comprobante}`}>
            emitido
          </Anchor>
          ; este borrador solo se consulta.
        </Alert>
      )}
      {borrador?.estado === "BORRADOR" && borrador.correccion?.id_comprobante && (
        <Alert color="yellow" title={`Corrección de ${borrador.correccion.numero_comprobante}`}>
          Al emitirse, este borrador reemplazará al{" "}
          <Anchor component={Link} to={`/comprobantes/${borrador.correccion.id_comprobante}`}>
            registro {borrador.correccion.numero_comprobante}
          </Anchor>{" "}
          con el mismo número. Motivo: {borrador.correccion.motivo}
        </Alert>
      )}
      {borrador?.estado === "DESCARTADO" && (
        <Alert color="gray" title="Borrador descartado">
          Motivo: {borrador.motivo_descarte}
        </Alert>
      )}
      {borrador?.estado === "BORRADOR" && !tiene("comprobantes:emitir") && (
        <Alert color="blue" icon={<IconInfoCircle />}>
          Cuando esté listo, Contabilidad lo revisará y lo emitirá.
        </Alert>
      )}
      {tipo === "FACTURA" ? (
        <FormularioFactura
          key={borrador?.actualizado_en ?? "nuevo"}
          borrador={borrador}
          soloLectura={!editable}
          alGuardar={guardado}
        />
      ) : (
        <FormularioNotaCredito
          key={borrador?.actualizado_en ?? "nuevo"}
          borrador={borrador}
          facturaInicial={factura.data}
          soloLectura={!editable}
          alGuardar={guardado}
        />
      )}
      <Modal
        opened={dialogo !== null && borrador !== undefined}
        onClose={() => setDialogo(null)}
        title={dialogo === "emitir" ? "Emitir comprobante" : "Descartar borrador"}
        size={dialogo === "emitir" ? "lg" : "md"}
      >
        {dialogo === "emitir" && borrador && (
          <DialogoEmision borrador={borrador} alCerrar={() => setDialogo(null)} />
        )}
        {dialogo === "descartar" && borrador && (
          <DialogoDescarte idBorrador={borrador.id_borrador} alCerrar={() => setDialogo(null)} />
        )}
      </Modal>
    </Pagina>
  );
}
