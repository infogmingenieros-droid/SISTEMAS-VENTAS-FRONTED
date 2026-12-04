import type {
  ClienteDetalle,
  ComprobanteDetalle,
  ContratoSalida,
  CuentaEmpresaSalida,
  LineaServicioSalida,
  ProyectoDetalle,
  UsuarioDetalle,
} from "@/api/esquema";

/** Datos de prueba con forma real de la API (cada prueba sobrescribe lo que necesita). */
export function cliente(cambios: Partial<ClienteDetalle> = {}): ClienteDetalle {
  return {
    id_contratante: 15,
    nombre_empresa: "Consorcio Vial Andino S.A.C.",
    tipo_documento: "6",
    nro_documento: "20555841095",
    activo: true,
    direcciones: [
      {
        id_direccion: 1,
        direccion: "Av. Aviación 170, San Miguel, Lima",
        es_principal: true,
        activa: true,
      },
      { id_direccion: 2, direccion: "Jr. Puno 455, Cusco", es_principal: false, activa: true },
    ],
    total_proyectos: 3,
    total_comprobantes: 12,
    ...cambios,
  };
}

export function contrato(cambios: Partial<ContratoSalida> = {}): ContratoSalida {
  return {
    id_contrato: 30,
    id_proyecto: 8,
    id_contratante: 15,
    tipo_contrato: "PRINCIPAL",
    id_contrato_padre: null,
    numero_documento: "CONTRATO N° 012-2026-MTC",
    objeto: "Elaboración del Plan de Afectaciones y Compensaciones",
    fecha_suscripcion: "2026-03-02",
    fecha_inicio: "2026-03-05",
    fecha_fin: "2026-09-30",
    importe_total: "120000.00",
    variacion_importe: null,
    importe_vigente: "120000.00",
    facturas: 0,
    facturado_neto: "0.00",
    facturado_acumulado: "0.00",
    saldo_por_facturar: "120000.00",
    moneda: "PEN",
    nombre_consorcio: null,
    porcentaje_participacion: null,
    observacion: null,
    activo: true,
    documentos: [],
    modificaciones: [],
    ...cambios,
  };
}

export function proyecto(cambios: Partial<ProyectoDetalle> = {}): ProyectoDetalle {
  return {
    id_proyecto: 8,
    nombre: "PAC del Corredor Vial Interoceánico Sur",
    linea_servicio: {
      id_linea_servicio: 1,
      codigo: "PAC",
      nombre: "Plan de Afectaciones y Compensaciones",
    },
    clientes: [
      {
        id_contratante: 15,
        nombre_empresa: "Consorcio Vial Andino S.A.C.",
        nro_documento: "20555841095",
      },
    ],
    ubicaciones: [
      {
        codigo_ubigeo: "08",
        nivel: "DEPARTAMENTO",
        departamento: "CUSCO",
        provincia: null,
        distrito: null,
      },
    ],
    contratos: [],
    ...cambios,
  };
}

export function linea(cambios: Partial<LineaServicioSalida> = {}): LineaServicioSalida {
  return {
    id_linea_servicio: 3,
    codigo: "AMBIENTAL",
    nombre: "Gestión Ambiental",
    descripcion: "Instrumentos de gestión ambiental",
    activo: true,
    entregables: [
      { id_tipo_entregable: 31, codigo: "EIA_SD", nombre: "EIA semidetallado", activo: true },
    ],
    ...cambios,
  };
}

export function cuenta(cambios: Partial<CuentaEmpresaSalida> = {}): CuentaEmpresaSalida {
  return {
    id_cuenta_empresa: 1,
    id_banco: 2,
    banco: "BANCO DE CREDITO DEL PERU",
    moneda: "PEN",
    tipo_cuenta: "CORRIENTE",
    numero_cuenta: "193-1234567-0-12",
    cci: null,
    descripcion: "Recaudación",
    activa: true,
    ...cambios,
  };
}

export function usuario(cambios: Partial<UsuarioDetalle> = {}): UsuarioDetalle {
  return {
    id_usuario: 21,
    usuario: "jperez",
    correo: "jperez@gm.test",
    nombre_completo: "Juan Pérez Soto",
    activo: true,
    debe_cambiar_clave: false,
    bloqueado: false,
    bloqueado_hasta: null,
    ultimo_acceso_en: "2026-11-20T15:00:00Z",
    clave_cambiada_en: "2026-11-01T15:00:00Z",
    creado_en: "2026-10-01T15:00:00Z",
    roles: ["VENTAS"],
    permisos_directos: [],
    permisos_efectivos: ["clientes:leer"],
    sesiones_activas: 2,
    ...cambios,
  };
}

/** Página del backend ({ items, total, limite, desplazamiento }). */
export function pagina<T>(items: T[], total = items.length) {
  return { items, total, limite: 20, desplazamiento: 0 };
}

/** Factura E001-325 emitida, con su detracción y una cuota. */
export function comprobante(cambios: Partial<ComprobanteDetalle> = {}): ComprobanteDetalle {
  return {
    serie: "E001",
    correlativo: 325,
    id_comprobante: 900,
    codigo_sunat: "01",
    tipo_comprobante: "FACTURA",
    fecha_emision: "2026-11-23",
    cliente_razon_social: "Consorcio Vial Andino S.A.C.",
    cliente_numero_documento: "20555841095",
    valor_venta: "10000.00",
    tasa_igv: "18.00",
    igv: "1800.00",
    total: "11800.00",
    moneda: "PEN",
    tipo_operacion: "1001",
    tipo_cambio: null,
    condicion_pago: "CREDITO",
    observacion: null,
    emitido_en: "2026-11-23T15:30:00Z",
    cliente: {
      id_contratante: 15,
      nombre_empresa: "Consorcio Vial Andino S.A.C.",
      tipo_documento: "6",
      nro_documento: "20555841095",
      fuente: "EMISION",
    },
    direccion: { id_direccion: 1, direccion: "Av. Aviación 170, San Miguel, Lima" },
    proyecto: { id_proyecto: 8, nombre: "PAC del Corredor Vial", id_linea_servicio: 1 },
    id_contrato: null,
    conceptos: [
      {
        id_comprobante_concepto: 1,
        orden_detalle: 1,
        clasificacion_servicio: null,
        id_tipo_entregable: 11,
        descripcion: "Elaboración del PAC",
        cantidad: "1.000000",
        unidad_medida: "ZZ",
        valor_unitario: "10000.000000",
        importe: "10000.00",
      },
    ],
    cuotas: [{ numero: 1, vencimiento: "2026-12-31", monto: "10384.00" }],
    cronograma_vigente: null,
    detraccion: {
      estado: "PENDIENTE",
      codigo_bien_servicio: "022",
      porcentaje: "12.00",
      monto: "1416.00",
      numero_constancia: null,
      fecha: null,
    },
    enlaces: { pdf: null, xml: null, cdr: null },
    nota_credito: null,
    notas_credito: [],
    numero_comprobante: "E001-325",
    ...cambios,
  };
}
