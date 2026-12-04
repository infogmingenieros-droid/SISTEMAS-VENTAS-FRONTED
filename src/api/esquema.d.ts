// Archivo generado por scripts/generar-tipos-api.mjs a partir del OpenAPI del backend.
// No editar a mano: ejecutar `npm run api:tipos`.

export interface paths {
  "/salud": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** El proceso está vivo */
    get: operations["vivo_salud_get"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/salud/listo": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** La API está lista (base de datos disponible) */
    get: operations["listo_salud_listo_get"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/auth/login": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * Iniciar sesión
     * @description Devuelve el token de acceso y fija la cookie del token de refresco.
     *
     *     Tras varios intentos fallidos consecutivos el usuario se bloquea temporalmente.
     */
    post: operations["iniciar_sesion_api_v1_auth_login_post"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/auth/refrescar": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * Renovar el token de acceso
     * @description Canjea la cookie de refresco por un token de acceso nuevo y rota la cookie.
     *
     *     El frontend debe serializar las renovaciones: reutilizar una cookie ya canjeada se
     *     interpreta como robo y cierra la sesión.
     */
    post: operations["refrescar_api_v1_auth_refrescar_post"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/auth/logout": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * Cerrar sesión
     * @description Revoca la sesión actual y borra la cookie. Es idempotente.
     */
    post: operations["cerrar_sesion_api_v1_auth_logout_post"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/auth/yo": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * Perfil y permisos del usuario actual
     * @description El frontend usa los `permisos` para mostrar u ocultar opciones del menú.
     */
    get: operations["perfil_api_v1_auth_yo_get"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/auth/cambiar-clave": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * Cambiar la contraseña propia
     * @description Mantiene la sesión actual y cierra todas las demás sesiones del usuario.
     */
    post: operations["cambiar_clave_api_v1_auth_cambiar_clave_post"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/usuarios": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Listar usuarios */
    get: operations["listar_api_v1_usuarios_get"];
    put?: never;
    /**
     * Crear un usuario
     * @description Crea el usuario con una clave temporal que deberá cambiar en su primer ingreso.
     */
    post: operations["crear_api_v1_usuarios_post"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/usuarios/{id_usuario}": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Obtener un usuario */
    get: operations["obtener_api_v1_usuarios__id_usuario__get"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    /**
     * Actualizar datos o activar/desactivar
     * @description Desactivar a un usuario cierra todas sus sesiones de inmediato.
     */
    patch: operations["actualizar_api_v1_usuarios__id_usuario__patch"];
    trace?: never;
  };
  "/api/v1/usuarios/{id_usuario}/roles": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    /** Reemplazar los roles */
    put: operations["asignar_roles_api_v1_usuarios__id_usuario__roles_put"];
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/usuarios/{id_usuario}/permisos": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    /**
     * Reemplazar los permisos individuales
     * @description Solo permisos de lectura de módulos operativos (p. ej. los de un practicante).
     */
    put: operations["asignar_permisos_api_v1_usuarios__id_usuario__permisos_put"];
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/usuarios/{id_usuario}/restablecer-clave": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * Asignar una clave temporal
     * @description Cierra las sesiones del usuario y lo obliga a cambiar la clave al ingresar.
     */
    post: operations["restablecer_clave_api_v1_usuarios__id_usuario__restablecer_clave_post"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/usuarios/{id_usuario}/desbloquear": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Desbloquear tras intentos fallidos */
    post: operations["desbloquear_api_v1_usuarios__id_usuario__desbloquear_post"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/usuarios/{id_usuario}/cerrar-sesiones": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Cerrar todas las sesiones del usuario */
    post: operations["cerrar_sesiones_api_v1_usuarios__id_usuario__cerrar_sesiones_post"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/permisos": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Catálogo de permisos */
    get: operations["listar_permisos_api_v1_permisos_get"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/roles": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Listar roles y sus permisos */
    get: operations["listar_roles_api_v1_roles_get"];
    put?: never;
    /** Crear un rol */
    post: operations["crear_rol_api_v1_roles_post"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/roles/{codigo}": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Obtener un rol */
    get: operations["obtener_rol_api_v1_roles__codigo__get"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/roles/{codigo}/permisos": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    /**
     * Reemplazar los permisos de un rol
     * @description El rol Administrador no se modifica; el rol Practicante solo admite lectura operativa.
     */
    put: operations["asignar_permisos_rol_api_v1_roles__codigo__permisos_put"];
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/auditoria": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * Consultar eventos
     * @description Eventos más recientes primero.
     */
    get: operations["consultar_api_v1_auditoria_get"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/clientes": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Listar clientes */
    get: operations["listar_api_v1_clientes_get"];
    put?: never;
    /**
     * Registrar un cliente
     * @description Valida el documento (RUC con dígito verificador) y no admite duplicados.
     */
    post: operations["crear_api_v1_clientes_post"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/clientes/{id_contratante}": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Obtener un cliente */
    get: operations["obtener_api_v1_clientes__id_contratante__get"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    /**
     * Actualizar un cliente
     * @description El documento no se modifica si el cliente ya tiene comprobantes.
     */
    patch: operations["actualizar_api_v1_clientes__id_contratante__patch"];
    trace?: never;
  };
  "/api/v1/clientes/{id_contratante}/direcciones": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Listar las direcciones de un cliente */
    get: operations["listar_direcciones_api_v1_clientes__id_contratante__direcciones_get"];
    put?: never;
    /**
     * Registrar una dirección
     * @description Si se marca como principal, la anterior deja de serlo.
     */
    post: operations["agregar_direccion_api_v1_clientes__id_contratante__direcciones_post"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/clientes/{id_contratante}/direcciones/{id_direccion}": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    /** Actualizar, activar o marcar como principal una dirección */
    patch: operations["actualizar_direccion_api_v1_clientes__id_contratante__direcciones__id_direccion__patch"];
    trace?: never;
  };
  "/api/v1/proyectos": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Listar proyectos */
    get: operations["listar_api_v1_proyectos_get"];
    put?: never;
    /** Registrar un proyecto */
    post: operations["crear_api_v1_proyectos_post"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/proyectos/{id_proyecto}": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Obtener un proyecto con su ámbito y contratos */
    get: operations["obtener_api_v1_proyectos__id_proyecto__get"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    /** Actualizar un proyecto */
    patch: operations["actualizar_api_v1_proyectos__id_proyecto__patch"];
    trace?: never;
  };
  "/api/v1/proyectos/{id_proyecto}/clientes": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Asociar un cliente al proyecto */
    post: operations["asociar_cliente_api_v1_proyectos__id_proyecto__clientes_post"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/proyectos/{id_proyecto}/clientes/{id_contratante}": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    post?: never;
    /**
     * Desvincular un cliente del proyecto
     * @description Solo si el cliente no tiene comprobantes ni contratos en el proyecto.
     */
    delete: operations["desasociar_cliente_api_v1_proyectos__id_proyecto__clientes__id_contratante__delete"];
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/proyectos/{id_proyecto}/contratos": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Registrar un contrato, adenda o modificatoria */
    post: operations["crear_contrato_api_v1_proyectos__id_proyecto__contratos_post"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/contratos/{id_contrato}": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Obtener un contrato */
    get: operations["obtener_contrato_api_v1_contratos__id_contrato__get"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    /** Actualizar o desactivar un contrato */
    patch: operations["actualizar_contrato_api_v1_contratos__id_contrato__patch"];
    trace?: never;
  };
  "/api/v1/contratos/{id_contrato}/documentos": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * Registrar un documento del contrato
     * @description Contrato firmado, constancia de conformidad, expediente u otro, con su enlace.
     */
    post: operations["agregar_documento_api_v1_contratos__id_contrato__documentos_post"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/contratos/{id_contrato}/documentos/{id_documento}": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    /** Actualizar o desactivar un documento del contrato */
    patch: operations["actualizar_documento_api_v1_contratos__id_contrato__documentos__id_documento__patch"];
    trace?: never;
  };
  "/api/v1/catalogo/lineas-servicio": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Líneas de servicio con sus tipos de entregable */
    get: operations["listar_api_v1_catalogo_lineas_servicio_get"];
    put?: never;
    /** Crear una línea de servicio */
    post: operations["crear_linea_api_v1_catalogo_lineas_servicio_post"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/catalogo/lineas-servicio/{id_linea_servicio}": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    /** Actualizar o desactivar una línea de servicio */
    patch: operations["actualizar_linea_api_v1_catalogo_lineas_servicio__id_linea_servicio__patch"];
    trace?: never;
  };
  "/api/v1/catalogo/lineas-servicio/{id_linea_servicio}/entregables": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Crear un tipo de entregable en la línea */
    post: operations["crear_entregable_api_v1_catalogo_lineas_servicio__id_linea_servicio__entregables_post"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/catalogo/entregables/{id_tipo_entregable}": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    /** Actualizar o desactivar un tipo de entregable */
    patch: operations["actualizar_entregable_api_v1_catalogo_entregables__id_tipo_entregable__patch"];
    trace?: never;
  };
  "/api/v1/parametros": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Parámetros del negocio */
    get: operations["listar_parametros_api_v1_parametros_get"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/parametros/{codigo}": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    /** Cambiar el valor de un parámetro */
    put: operations["actualizar_parametro_api_v1_parametros__codigo__put"];
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/tasas": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Historial de tasas */
    get: operations["listar_tasas_api_v1_tasas_get"];
    put?: never;
    /**
     * Programar una tasa nueva
     * @description Cierra la tasa vigente el día anterior al inicio de la nueva.
     */
    post: operations["programar_tasa_api_v1_tasas_post"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/tasas/vigente": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * Tasa aplicable en una fecha
     * @description Por ejemplo, detracción 022 al 15/12/2017 → 10 %; al 01/04/2018 → 12 %.
     */
    get: operations["tasa_vigente_api_v1_tasas_vigente_get"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/series": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Series de comprobantes */
    get: operations["listar_series_api_v1_series_get"];
    put?: never;
    /** Registrar una serie */
    post: operations["crear_serie_api_v1_series_post"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/series/{id_serie}": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    /** Activar o desactivar una serie */
    patch: operations["actualizar_serie_api_v1_series__id_serie__patch"];
    trace?: never;
  };
  "/api/v1/feriados": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * Feriados y días no laborables
     * @description Días inhábiles que se descuentan al calcular plazos (p. ej. de la detracción).
     */
    get: operations["listar_feriados_api_v1_feriados_get"];
    put?: never;
    /** Registrar un feriado o día no laborable */
    post: operations["crear_feriado_api_v1_feriados_post"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/feriados/{fecha}": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    post?: never;
    /** Eliminar un feriado */
    delete: operations["eliminar_feriado_api_v1_feriados__fecha__delete"];
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/cuentas-empresa": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Cuentas de la empresa */
    get: operations["listar_api_v1_cuentas_empresa_get"];
    put?: never;
    /** Registrar una cuenta */
    post: operations["crear_api_v1_cuentas_empresa_post"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/cuentas-empresa/{id_cuenta_empresa}": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    /** Actualizar CCI o descripción, o desactivar una cuenta */
    patch: operations["actualizar_api_v1_cuentas_empresa__id_cuenta_empresa__patch"];
    trace?: never;
  };
  "/api/v1/bancos": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Bancos */
    get: operations["listar_bancos_api_v1_bancos_get"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/monedas": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Monedas activas */
    get: operations["listar_monedas_api_v1_monedas_get"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/ubigeos": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Buscar distritos (INEI) */
    get: operations["buscar_ubigeos_api_v1_ubigeos_get"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/borradores": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Listar borradores */
    get: operations["listar_api_v1_borradores_get"];
    put?: never;
    /**
     * Preparar una factura o nota de crédito
     * @description Indique `tipo`: FACTURA o NOTA_CREDITO. Incluye una vista previa de totales.
     */
    post: operations["crear_api_v1_borradores_post"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/borradores/correcciones": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * Corregir el registro de un comprobante
     * @description Abre un borrador con los datos del comprobante. Al emitirse, lo reemplaza con la misma
     *     serie y número (y su fecha, salvo que se indique otra). Solo si nada depende del registro:
     *     pagos, notas de crédito, ajustes, detracción registrada u otros borradores en curso. Lo
     *     emitido en SUNAT se corrige con una nota de crédito; esto corrige el registro interno.
     */
    post: operations["corregir_api_v1_borradores_correcciones_post"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/borradores/{id_borrador}": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Obtener un borrador con su vista previa */
    get: operations["obtener_api_v1_borradores__id_borrador__get"];
    /** Reemplazar el contenido de un borrador */
    put: operations["reemplazar_api_v1_borradores__id_borrador__put"];
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/borradores/{id_borrador}/descartar": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Descartar un borrador */
    post: operations["descartar_api_v1_borradores__id_borrador__descartar_post"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/borradores/{id_borrador}/emitir": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * Emitir: asigna serie y correlativo y registra el comprobante
     * @description Usa las tasas vigentes en la fecha de emisión, copia los datos del cliente y, en una
     *     factura, registra sus cuotas y la detracción (PENDIENTE o NO_APLICA).
     */
    post: operations["emitir_api_v1_borradores__id_borrador__emitir_post"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/comprobantes": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Listar comprobantes */
    get: operations["listar_api_v1_comprobantes_get"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/comprobantes/tipos": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Tipos de comprobante */
    get: operations["tipos_api_v1_comprobantes_tipos_get"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/comprobantes/{id_comprobante}": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Detalle de un comprobante */
    get: operations["obtener_api_v1_comprobantes__id_comprobante__get"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    /**
     * Editar los datos internos del registro (proyecto, contrato, observación)
     * @description No altera lo declarado a SUNAT. Sirve, por ejemplo, para reasignar facturas cuando un
     *     proyecto se divide en dos.
     */
    patch: operations["actualizar_api_v1_comprobantes__id_comprobante__patch"];
    trace?: never;
  };
  "/api/v1/comprobantes/{id_comprobante}/enlaces": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    /**
     * Registrar los enlaces al PDF, XML y CDR
     * @description El comprobante emitido no se modifica; solo se enlazan sus archivos (https).
     */
    patch: operations["registrar_enlaces_api_v1_comprobantes__id_comprobante__enlaces_patch"];
    trace?: never;
  };
  "/api/v1/comprobantes/{id_comprobante}/eliminar": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * Eliminar un registro hecho por error
     * @description Solo si nada depende del registro (pagos, notas de crédito, ajustes, detracción
     *     registrada, borradores en curso). Su número queda libre para registrarlo de nuevo. Lo
     *     emitido en SUNAT se corrige con una nota de crédito.
     */
    post: operations["eliminar_api_v1_comprobantes__id_comprobante__eliminar_post"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/detracciones": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Listar detracciones */
    get: operations["listar_api_v1_detracciones_get"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/detracciones/resumen": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Resumen y alertas */
    get: operations["resumen_api_v1_detracciones_resumen_get"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/detracciones/vencimientos": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * Control de vencimientos de las detracciones por depositar
     * @description Ordenadas por vencimiento. Obligado PROVEEDOR = autodetracción que GM debe depositar.
     */
    get: operations["vencimientos_api_v1_detracciones_vencimientos_get"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/detracciones/movimientos": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Depósitos del extracto de la cuenta de detracciones */
    get: operations["listar_movimientos_api_v1_detracciones_movimientos_get"];
    put?: never;
    /**
     * Importar el extracto y conciliar automáticamente
     * @description Las constancias ya importadas se informan como DUPLICADO y no se repiten.
     *
     *     Concilia automáticamente por número de constancia, por el comprobante informado en el
     *     depósito o por un único candidato del cliente con el mismo monto; registra la constancia
     *     en la detracción cuando aún no lo estaba.
     */
    post: operations["importar_movimientos_api_v1_detracciones_movimientos_post"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/detracciones/movimientos/{id_movimiento}/conciliar": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Conciliar manualmente un depósito con una factura */
    post: operations["conciliar_api_v1_detracciones_movimientos__id_movimiento__conciliar_post"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/detracciones/movimientos/{id_movimiento}/desconciliar": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * Deshacer una conciliación
     * @description La constancia registrada en la detracción se conserva; solo se quita el enlace.
     */
    post: operations["desconciliar_api_v1_detracciones_movimientos__id_movimiento__desconciliar_post"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/detracciones/{id_comprobante}": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Detracción de una factura */
    get: operations["obtener_api_v1_detracciones__id_comprobante__get"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/detracciones/{id_comprobante}/constancia": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * Registrar o corregir la constancia de depósito
     * @description `depositado_por` = PROVEEDOR registra una autodetracción (GM depositó).
     */
    post: operations["registrar_constancia_api_v1_detracciones__id_comprobante__constancia_post"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/detracciones/{id_comprobante}/no-ubicada": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Marcar la constancia como no ubicada */
    post: operations["marcar_no_ubicada_api_v1_detracciones__id_comprobante__no_ubicada_post"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/cobranzas/depositos": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Listar depósitos */
    get: operations["listar_depositos_api_v1_cobranzas_depositos_get"];
    put?: never;
    /**
     * Registrar un depósito (y aplicarlo a facturas)
     * @description El banco y la moneda son los de la cuenta. Los pagos indicados se aplican en la misma
     *     transacción: si alguno no procede, no se registra nada.
     */
    post: operations["registrar_deposito_api_v1_cobranzas_depositos_post"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/cobranzas/depositos/{id_deposito}": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Depósito con sus pagos aplicados */
    get: operations["obtener_deposito_api_v1_cobranzas_depositos__id_deposito__get"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    /**
     * Corregir un depósito
     * @description Un depósito conciliado no cambia su cuenta, fecha, monto ni número de operación sin
     *     antes reabrir su abono; el monto no baja de lo ya aplicado.
     */
    patch: operations["actualizar_deposito_api_v1_cobranzas_depositos__id_deposito__patch"];
    trace?: never;
  };
  "/api/v1/cobranzas/depositos/{id_deposito}/anular": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * Anular un depósito registrado por error
     * @description Solo sin pagos aplicados ni conciliación. El depósito anulado se conserva.
     */
    post: operations["anular_deposito_api_v1_cobranzas_depositos__id_deposito__anular_post"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/cobranzas/depositos/{id_deposito}/aplicaciones": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * Aplicar el depósito a una o varias facturas
     * @description Facturas de un mismo cliente. Cada pago, en la moneda de la factura, no supera su
     *     tope (`tope_pago` del estado de cobranza) ni lo disponible en el depósito.
     */
    post: operations["aplicar_api_v1_cobranzas_depositos__id_deposito__aplicaciones_post"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/cobranzas/aplicaciones/{id_aplicacion}/revertir": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * Revertir un pago aplicado por error
     * @description Devuelve el estado de cobranza de la factura. La auditoría conserva el pago revertido.
     */
    post: operations["revertir_aplicacion_api_v1_cobranzas_aplicaciones__id_aplicacion__revertir_post"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/cobranzas/facturas": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * Estado de cobranza de las facturas
     * @description De la más reciente a la más antigua. Con `id_contratante` y `con_saldo=true` lista las
     *     facturas a las que se puede aplicar un depósito del cliente.
     */
    get: operations["listar_facturas_api_v1_cobranzas_facturas_get"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/cobranzas/facturas/{id_comprobante}": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Estado de cobranza de una factura, con sus pagos y ajustes */
    get: operations["obtener_factura_api_v1_cobranzas_facturas__id_comprobante__get"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/cobranzas/ajustes": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Listar ajustes de saldo */
    get: operations["listar_api_v1_cobranzas_ajustes_get"];
    put?: never;
    /**
     * Registrar un ajuste de saldo
     * @description Queda APROBADO si quien lo registra tiene el nivel requerido; si no, PENDIENTE hasta
     *     que lo apruebe Contabilidad (dentro de la tolerancia) o Gerencia (por encima).
     */
    post: operations["solicitar_api_v1_cobranzas_ajustes_post"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/cobranzas/ajustes/{id_ajuste}": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Ajuste de saldo */
    get: operations["obtener_api_v1_cobranzas_ajustes__id_ajuste__get"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/cobranzas/ajustes/{id_ajuste}/aprobar": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Aprobar un ajuste pendiente */
    post: operations["aprobar_api_v1_cobranzas_ajustes__id_ajuste__aprobar_post"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/cobranzas/ajustes/{id_ajuste}/rechazar": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * Rechazar (o retirar) un ajuste pendiente
     * @description Lo rechaza quien tiene el nivel para aprobarlo, o lo retira quien lo solicitó.
     */
    post: operations["rechazar_api_v1_cobranzas_ajustes__id_ajuste__rechazar_post"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/cobranzas/ajustes/{id_ajuste}/anular": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Anular un ajuste aprobado */
    post: operations["anular_api_v1_cobranzas_ajustes__id_ajuste__anular_post"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/cobranzas/movimientos": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Abonos de los estados de cuenta */
    get: operations["listar_api_v1_cobranzas_movimientos_get"];
    put?: never;
    /**
     * Importar los abonos de un estado de cuenta y conciliar automáticamente
     * @description Los abonos ya importados se informan como DUPLICADO. Concilia automáticamente por
     *     número de operación y monto, o por una única coincidencia de fecha y monto.
     */
    post: operations["importar_api_v1_cobranzas_movimientos_post"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/cobranzas/movimientos/reprocesar": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * Reintentar la conciliación automática de los abonos por identificar
     * @description Útil después de registrar depósitos que faltaban.
     */
    post: operations["reprocesar_api_v1_cobranzas_movimientos_reprocesar_post"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/cobranzas/movimientos/{id_movimiento}/conciliar": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * Conciliar un abono con un depósito registrado
     * @description Mismo monto y misma cuenta (o un depósito histórico sin cuenta del mismo banco).
     */
    post: operations["conciliar_api_v1_cobranzas_movimientos__id_movimiento__conciliar_post"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/cobranzas/movimientos/{id_movimiento}/registrar-deposito": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * Registrar el depósito de un abono no registrado
     * @description Toma la cuenta, la fecha, el monto y el número de operación del abono; puede aplicarlo
     *     a facturas en la misma operación.
     */
    post: operations["registrar_deposito_api_v1_cobranzas_movimientos__id_movimiento__registrar_deposito_post"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/cobranzas/movimientos/{id_movimiento}/excluir": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Marcar un abono que no es una cobranza */
    post: operations["excluir_api_v1_cobranzas_movimientos__id_movimiento__excluir_post"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/cobranzas/movimientos/{id_movimiento}/reabrir": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /** Deshacer la conciliación o la exclusión de un abono */
    post: operations["reabrir_api_v1_cobranzas_movimientos__id_movimiento__reabrir_post"];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/cobranzas/conciliacion": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Resumen de la conciliación de una cuenta en un periodo */
    get: operations["resumen_api_v1_cobranzas_conciliacion_get"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/reportes/cuentas-por-cobrar": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * Cuentas por cobrar: antigüedad de saldos a una fecha de corte
     * @description Saldo único de cada factura a la fecha de corte, repartido por días de atraso desde
     *     cada vencimiento (cronograma vigente; al contado, desde la emisión).
     */
    get: operations["cuentas_por_cobrar_api_v1_reportes_cuentas_por_cobrar_get"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/reportes/estado-de-cuenta": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * Estado de cuenta de un cliente
     * @description Cargos (facturas) y abonos (notas de crédito, detracción depositada por el cliente,
     *     pagos y ajustes) con el saldo acumulado; el saldo inicial resume lo anterior a `desde`.
     */
    get: operations["estado_de_cuenta_api_v1_reportes_estado_de_cuenta_get"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/reportes/experiencia": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * Experiencia del postor en la especialidad (licitaciones)
     * @description Comprobantes de pago que acreditan experiencia: monto neto de notas de crédito (solo la
     *     parte de la especialidad pedida), cancelación con sus depósitos, contrato, consorcio y
     *     conformidad, y el monto facturado acumulado en soles.
     */
    get: operations["reporte_de_experiencia_api_v1_reportes_experiencia_get"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  "/api/v1/reportes/resumen-gerencial": {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** Resumen gerencial del año */
    get: operations["resumen_gerencial_api_v1_reportes_resumen_gerencial_get"];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
}
export type webhooks = Record<string, never>;
export interface components {
  schemas: {
    /** AjusteCrear */
    AjusteCrear: {
      /**
       * Id Comprobante
       * @description Factura cuyo saldo se ajusta.
       */
      id_comprobante: number;
      /**
       * Tipo
       * @enum {string}
       */
      tipo: "REDONDEO" | "COMISION_BANCARIA" | "DIFERENCIA_CAMBIO" | "PENALIDAD" | "COMPENSACION" | "LIQUIDACION" | "OTRO";
      /**
       * Monto
       * @description En la moneda de la factura. Si se omite, se ajusta toda la diferencia.
       */
      monto?: number | string | null;
      /**
       * Fecha
       * @description Por defecto, hoy.
       */
      fecha?: string | null;
      /**
       * Observacion
       * @description Sustento del ajuste.
       */
      observacion: string;
      /**
       * Hipervinculo Documento
       * @description Documento de sustento (resolución de penalidad, etc.).
       */
      hipervinculo_documento?: string | null;
    };
    /** AjusteResumen */
    AjusteResumen: {
      /** Id Ajuste */
      id_ajuste: number;
      /** Tipo */
      tipo: string;
      /** Naturaleza */
      naturaleza: string;
      /** Monto */
      monto: string;
      /** Fecha */
      fecha: string | null;
      /** Estado */
      estado: string;
    };
    /** AjusteSalida */
    AjusteSalida: {
      /** Id Ajuste */
      id_ajuste: number;
      /** Id Comprobante */
      id_comprobante: number;
      /** Numero Comprobante */
      numero_comprobante: string;
      /** Cliente Razon Social */
      cliente_razon_social: string;
      /** Moneda */
      moneda: string;
      /**
       * Tipo
       * @enum {string}
       */
      tipo: "REDONDEO" | "COMISION_BANCARIA" | "DIFERENCIA_CAMBIO" | "PENALIDAD" | "COMPENSACION" | "LIQUIDACION" | "OTRO";
      /**
       * Naturaleza
       * @description FALTANTE reduce el saldo; EXCEDENTE reconoce un pago de más.
       * @enum {string}
       */
      naturaleza: "FALTANTE" | "EXCEDENTE";
      /** Monto */
      monto: string;
      /** Fecha */
      fecha: string | null;
      /** Observacion */
      observacion: string | null;
      /** Hipervinculo Documento */
      hipervinculo_documento: string | null;
      /**
       * Estado
       * @enum {string}
       */
      estado: "PENDIENTE" | "APROBADA" | "RECHAZADA" | "ANULADA";
      /**
       * Nivel Aprobacion
       * @description Quién debe aprobarlo según la tolerancia de Contabilidad.
       * @enum {string}
       */
      nivel_aprobacion: "CONTABILIDAD" | "GERENCIA";
      /** Solicitado Por */
      solicitado_por: string | null;
      /** Solicitado En */
      solicitado_en: string | null;
      /** Resuelto Por */
      resuelto_por: string | null;
      /** Resuelto En */
      resuelto_en: string | null;
      /** Motivo Rechazo */
      motivo_rechazo: string | null;
      /** Anulado Por */
      anulado_por: string | null;
      /** Anulado En */
      anulado_en: string | null;
      /** Motivo Anulacion */
      motivo_anulacion: string | null;
    };
    /** AlertasDetraccion */
    AlertasDetraccion: {
      /** Vencidas */
      vencidas: number;
      /** Monto Vencido */
      monto_vencido: string;
      /** Autodetracciones Requeridas */
      autodetracciones_requeridas: number;
    };
    /** AplicacionEntrada */
    AplicacionEntrada: {
      /**
       * Id Comprobante
       * @description Factura a la que se aplica el pago.
       */
      id_comprobante: number;
      /**
       * Monto Aplicado
       * @description En la moneda de la factura.
       */
      monto_aplicado: number | string;
      /**
       * Tipo Cambio
       * @description Soles por dólar; solo si el depósito y la factura tienen monedas distintas.
       */
      tipo_cambio?: number | string | null;
    };
    /** AplicacionSalida */
    AplicacionSalida: {
      /** Id Aplicacion */
      id_aplicacion: number;
      /** Id Deposito */
      id_deposito: number;
      /** Id Comprobante */
      id_comprobante: number;
      /** Numero Comprobante */
      numero_comprobante: string;
      /** Cliente Razon Social */
      cliente_razon_social: string;
      /** Moneda Factura */
      moneda_factura: string;
      /**
       * Monto Aplicado
       * @description En la moneda de la factura.
       */
      monto_aplicado: string;
      /**
       * Monto Consumido
       * @description En la moneda del depósito.
       */
      monto_consumido: string;
      /** Tipo Cambio */
      tipo_cambio: string | null;
      /**
       * Fecha Abono
       * Format: date
       */
      fecha_abono: string;
      /** Numero Operacion */
      numero_operacion: string | null;
      /** Banco */
      banco: string;
      /** Aplicado Por */
      aplicado_por: string | null;
      /** Aplicado En */
      aplicado_en: string | null;
    };
    /** Aplicaciones */
    Aplicaciones: {
      /** Aplicaciones */
      aplicaciones: components["schemas"]["AplicacionEntrada"][];
    };
    /** AsignacionPermisos */
    AsignacionPermisos: {
      /** Permisos */
      permisos: components["schemas"]["Permiso"][];
    };
    /** AsignacionRoles */
    AsignacionRoles: {
      /** Roles */
      roles: string[];
    };
    /** AsociacionCliente */
    AsociacionCliente: {
      /** Id Contratante */
      id_contratante: number;
    };
    /** BancoSalida */
    BancoSalida: {
      /** Id Banco */
      id_banco: number;
      /** Descripcion */
      descripcion: string;
    };
    /** BorradorResumen */
    BorradorResumen: {
      /** Id Borrador */
      id_borrador: number;
      /**
       * Tipo
       * @enum {string}
       */
      tipo: "FACTURA" | "NOTA_CREDITO";
      /**
       * Estado
       * @enum {string}
       */
      estado: "BORRADOR" | "EMITIDO" | "DESCARTADO";
      cliente: components["schemas"]["ClienteDelBorrador"];
      /** Moneda */
      moneda: string;
      /** Total Estimado */
      total_estimado: string;
      /** Id Comprobante */
      id_comprobante: number | null;
      /**
       * Creado En
       * Format: date-time
       */
      creado_en: string;
      /**
       * Correccion De
       * @description Número del comprobante que corrige, si es una corrección.
       */
      correccion_de?: string | null;
    };
    /** BorradorSalida */
    BorradorSalida: {
      /** Id Borrador */
      id_borrador: number;
      /**
       * Tipo
       * @enum {string}
       */
      tipo: "FACTURA" | "NOTA_CREDITO";
      /**
       * Estado
       * @enum {string}
       */
      estado: "BORRADOR" | "EMITIDO" | "DESCARTADO";
      cliente: components["schemas"]["ClienteDelBorrador"];
      /** Id Direccion */
      id_direccion: number | null;
      /** Id Proyecto */
      id_proyecto: number | null;
      /** Id Contrato */
      id_contrato: number | null;
      /** Moneda */
      moneda: string;
      /** Tipo Cambio */
      tipo_cambio: string | null;
      /** Condicion Pago */
      condicion_pago: string | null;
      /** Codigo Detraccion */
      codigo_detraccion: string | null;
      /** Observacion */
      observacion: string | null;
      /** Codigo Tipo Nota */
      codigo_tipo_nota: string | null;
      /** Motivo */
      motivo: string | null;
      /** Sustento Multiple */
      sustento_multiple: string | null;
      /** Conceptos */
      conceptos: components["schemas"]["ConceptoSalida"][];
      /** Cuotas */
      cuotas: components["schemas"]["CuotaSalida"][];
      /** Facturas */
      facturas: components["schemas"]["FacturaModificadaSalida"][];
      /** @description Vista previa con las tasas de hoy; null si falta una tasa vigente. */
      calculo: components["schemas"]["Calculo"] | null;
      /** Id Comprobante */
      id_comprobante: number | null;
      /** Creado Por */
      creado_por: number;
      /**
       * Creado En
       * Format: date-time
       */
      creado_en: string;
      /** Actualizado En */
      actualizado_en: string | null;
      /** Cerrado En */
      cerrado_en: string | null;
      /** Motivo Descarte */
      motivo_descarte: string | null;
      /** @description Solo si el borrador corrige un comprobante registrado. */
      correccion?: components["schemas"]["CorreccionDelBorrador"] | null;
    };
    /** Calculo */
    Calculo: {
      /**
       * Fecha Referencia
       * Format: date
       * @description Fecha con cuyas tasas se calculó (hoy).
       */
      fecha_referencia: string;
      /** Valor Venta */
      valor_venta: string;
      /** Tasa Igv */
      tasa_igv: string;
      /** Igv */
      igv: string;
      /** Total */
      total: string;
      detraccion: components["schemas"]["DetraccionCalculada"] | null;
      /**
       * Neto Pendiente
       * @description Facturas: total menos detracción; es lo que deben sumar las cuotas.
       */
      neto_pendiente: string | null;
    };
    /** CambioClave */
    CambioClave: {
      /** Clave Actual */
      clave_actual: string;
      /** Clave Nueva */
      clave_nueva: string;
    };
    /** Cartera */
    Cartera: {
      /**
       * Corte
       * Format: date
       */
      corte: string;
      /** Clientes */
      clientes: components["schemas"]["ClienteCartera"][];
      /** Facturas */
      facturas: components["schemas"]["FacturaCartera"][];
      /** Totales */
      totales: components["schemas"]["TotalCartera"][];
    };
    /** ClienteActualizar */
    ClienteActualizar: {
      /** Nombre Empresa */
      nombre_empresa?: string | null;
      tipo_documento?: components["schemas"]["TipoDocumento"] | null;
      /** Nro Documento */
      nro_documento?: string | null;
      /**
       * Activo
       * @description Un cliente inactivo no recibe comprobantes nuevos.
       */
      activo?: boolean | null;
    };
    /** ClienteCartera */
    ClienteCartera: {
      /** Id Contratante */
      id_contratante: number;
      /** Cliente Razon Social */
      cliente_razon_social: string;
      /** Cliente Numero Documento */
      cliente_numero_documento: string;
      /** Moneda */
      moneda: string;
      /** Facturas */
      facturas: number;
      /** Saldo */
      saldo: string;
      /** Vencido */
      vencido: string;
      /** Dias De Atraso */
      dias_de_atraso: number;
      tramos: components["schemas"]["Tramos"];
    };
    /** ClienteCrear */
    ClienteCrear: {
      /** Nombre Empresa */
      nombre_empresa: string;
      /** @default 6 */
      tipo_documento: components["schemas"]["TipoDocumento"];
      /** Nro Documento */
      nro_documento: string;
      /**
       * Direccion
       * @description Dirección fiscal; se registra como principal.
       */
      direccion?: string | null;
    };
    /** ClienteDelBorrador */
    ClienteDelBorrador: {
      /** Id Contratante */
      id_contratante: number;
      /** Nombre Empresa */
      nombre_empresa: string;
      /** Nro Documento */
      nro_documento: string;
    };
    /** ClienteDelProyecto */
    ClienteDelProyecto: {
      /** Id Contratante */
      id_contratante: number;
      /** Nombre Empresa */
      nombre_empresa: string;
      /** Nro Documento */
      nro_documento: string;
    };
    /** ClienteDetalle */
    ClienteDetalle: {
      /** Id Contratante */
      id_contratante: number;
      /**
       * Nombre Empresa
       * @description Razón social o nombre completo.
       */
      nombre_empresa: string;
      /** @description Catálogo SUNAT 06 (6 = RUC, 1 = DNI). */
      tipo_documento: components["schemas"]["TipoDocumento"];
      /** Nro Documento */
      nro_documento: string;
      /** Activo */
      activo: boolean;
      /** Direcciones */
      direcciones: components["schemas"]["DireccionResumen"][];
      /** Total Proyectos */
      total_proyectos: number;
      /**
       * Total Comprobantes
       * @description Si es mayor que cero, el tipo y número de documento ya no se modifican.
       */
      total_comprobantes: number;
    };
    /** ClienteEnComprobante */
    ClienteEnComprobante: {
      /** Id Contratante */
      id_contratante: number;
      /** Nombre Empresa */
      nombre_empresa: string;
      /**
       * Tipo Documento
       * @description Catálogo SUNAT 06 (6 = RUC, 1 = DNI, ...).
       */
      tipo_documento: string;
      /** Nro Documento */
      nro_documento: string;
      /**
       * Fuente
       * @description EMISION: datos copiados al emitir. MAESTRO: comprobante histórico, se muestran los datos actuales del cliente.
       * @enum {string}
       */
      fuente: "EMISION" | "MAESTRO";
    };
    /** ClienteResumen */
    ClienteResumen: {
      /** Id Contratante */
      id_contratante: number;
      /**
       * Nombre Empresa
       * @description Razón social o nombre completo.
       */
      nombre_empresa: string;
      /** @description Catálogo SUNAT 06 (6 = RUC, 1 = DNI). */
      tipo_documento: components["schemas"]["TipoDocumento"];
      /** Nro Documento */
      nro_documento: string;
      /** Activo */
      activo: boolean;
    };
    /** CobranzaDetalle */
    CobranzaDetalle: {
      /** Id Comprobante */
      id_comprobante: number;
      /** Numero Comprobante */
      numero_comprobante: string;
      /**
       * Fecha Emision
       * Format: date
       */
      fecha_emision: string;
      /** Id Contratante */
      id_contratante: number;
      /** Cliente Razon Social */
      cliente_razon_social: string;
      /** Cliente Numero Documento */
      cliente_numero_documento: string;
      /** Moneda */
      moneda: string;
      /** Condicion Pago */
      condicion_pago: string | null;
      /** Total */
      total: string;
      /**
       * Notas Credito
       * @description Importe afectado por notas de crédito.
       */
      notas_credito: string;
      /** Estado Detraccion */
      estado_detraccion: string | null;
      /**
       * Detraccion
       * @description En la moneda de la factura; 0 si no aplica.
       */
      detraccion: string;
      /**
       * Detraccion Estimada
       * @description Detracción histórica sin cálculo: estimada con la tasa de la emisión.
       */
      detraccion_estimada: boolean;
      /**
       * Detraccion A Cargo
       * @description CLIENTE: la deposita el cliente y se descuenta. PROVEEDOR: el cliente paga el total y GM la deposita (autodetracción).
       */
      detraccion_a_cargo: ("CLIENTE" | "PROVEEDOR") | null;
      /**
       * Importe Neto
       * @description Lo que el cliente debe pagar a las cuentas de GM.
       */
      importe_neto: string;
      /** Pagado */
      pagado: string;
      /** Ajustes Faltante */
      ajustes_faltante: string;
      /** Ajustes Excedente */
      ajustes_excedente: string;
      /**
       * Saldo
       * @description Positivo: por cobrar. Negativo: pagado de más.
       */
      saldo: string;
      /**
       * Estado
       * @enum {string}
       */
      estado: "SIN_PAGO" | "PARCIAL" | "PAGADA" | "SOBREPAGADA" | "ANULADA";
      /**
       * Tolerancia
       * @description Diferencia que aprueba Contabilidad.
       */
      tolerancia: string;
      /**
       * Diferencia En Tolerancia
       * @description El saldo no es cero pero Contabilidad puede cerrarlo con un ajuste.
       */
      diferencia_en_tolerancia: boolean;
      /**
       * Tope Pago
       * @description Máximo que admite un pago nuevo.
       */
      tope_pago: string;
      /** Pagos */
      pagos: components["schemas"]["AplicacionSalida"][];
      /** Ajustes */
      ajustes: components["schemas"]["AjusteResumen"][];
    };
    /**
     * CobranzaSalida
     * @description Estado de cobranza de una factura.
     */
    CobranzaSalida: {
      /** Id Comprobante */
      id_comprobante: number;
      /** Numero Comprobante */
      numero_comprobante: string;
      /**
       * Fecha Emision
       * Format: date
       */
      fecha_emision: string;
      /** Id Contratante */
      id_contratante: number;
      /** Cliente Razon Social */
      cliente_razon_social: string;
      /** Cliente Numero Documento */
      cliente_numero_documento: string;
      /** Moneda */
      moneda: string;
      /** Condicion Pago */
      condicion_pago: string | null;
      /** Total */
      total: string;
      /**
       * Notas Credito
       * @description Importe afectado por notas de crédito.
       */
      notas_credito: string;
      /** Estado Detraccion */
      estado_detraccion: string | null;
      /**
       * Detraccion
       * @description En la moneda de la factura; 0 si no aplica.
       */
      detraccion: string;
      /**
       * Detraccion Estimada
       * @description Detracción histórica sin cálculo: estimada con la tasa de la emisión.
       */
      detraccion_estimada: boolean;
      /**
       * Detraccion A Cargo
       * @description CLIENTE: la deposita el cliente y se descuenta. PROVEEDOR: el cliente paga el total y GM la deposita (autodetracción).
       */
      detraccion_a_cargo: ("CLIENTE" | "PROVEEDOR") | null;
      /**
       * Importe Neto
       * @description Lo que el cliente debe pagar a las cuentas de GM.
       */
      importe_neto: string;
      /** Pagado */
      pagado: string;
      /** Ajustes Faltante */
      ajustes_faltante: string;
      /** Ajustes Excedente */
      ajustes_excedente: string;
      /**
       * Saldo
       * @description Positivo: por cobrar. Negativo: pagado de más.
       */
      saldo: string;
      /**
       * Estado
       * @enum {string}
       */
      estado: "SIN_PAGO" | "PARCIAL" | "PAGADA" | "SOBREPAGADA" | "ANULADA";
      /**
       * Tolerancia
       * @description Diferencia que aprueba Contabilidad.
       */
      tolerancia: string;
      /**
       * Diferencia En Tolerancia
       * @description El saldo no es cero pero Contabilidad puede cerrarlo con un ajuste.
       */
      diferencia_en_tolerancia: boolean;
      /**
       * Tope Pago
       * @description Máximo que admite un pago nuevo.
       */
      tope_pago: string;
    };
    /**
     * ComprobanteCambios
     * @description Datos internos del registro: no alteran lo declarado a SUNAT.
     */
    ComprobanteCambios: {
      /** Id Proyecto */
      id_proyecto?: number | null;
      /**
       * Id Contrato
       * @description Si cambia el proyecto y no se indica, el contrato del proyecto anterior se quita.
       */
      id_contrato?: number | null;
      /** Observacion */
      observacion?: string | null;
    };
    /** ComprobanteDetalle */
    ComprobanteDetalle: {
      /** Serie */
      serie: string;
      /** Correlativo */
      correlativo: number;
      /** Id Comprobante */
      id_comprobante: number;
      /**
       * Codigo Sunat
       * @enum {string}
       */
      codigo_sunat: "01" | "07";
      /**
       * Tipo Comprobante
       * @enum {string}
       */
      tipo_comprobante: "FACTURA" | "NC";
      /**
       * Fecha Emision
       * Format: date
       */
      fecha_emision: string;
      /** Cliente Razon Social */
      cliente_razon_social: string;
      /** Cliente Numero Documento */
      cliente_numero_documento: string;
      /** Valor Venta */
      valor_venta: string;
      /** Tasa Igv */
      tasa_igv: string;
      /** Igv */
      igv: string | null;
      /** Total */
      total: string | null;
      /** Moneda */
      moneda: string;
      /** Id Proyecto */
      id_proyecto?: number | null;
      /** Id Contrato */
      id_contrato: number | null;
      /**
       * Descripcion
       * @description Primera línea del comprobante; «(+N)» si tiene más.
       */
      descripcion?: string | null;
      /**
       * Estado Cobranza
       * @description Solo facturas: estado según su saldo único (Cobranzas).
       */
      estado_cobranza?: ("SIN_PAGO" | "PARCIAL" | "PAGADA" | "SOBREPAGADA" | "ANULADA") | null;
      /**
       * Tipo Operacion
       * @description Catálogo SUNAT 51 (1001 sujeta a detracción).
       */
      tipo_operacion: string | null;
      /** Tipo Cambio */
      tipo_cambio: string | null;
      /** Condicion Pago */
      condicion_pago: string | null;
      /** Observacion */
      observacion: string | null;
      /** Emitido En */
      emitido_en: string | null;
      cliente: components["schemas"]["ClienteEnComprobante"];
      direccion: components["schemas"]["DireccionEnComprobante"] | null;
      proyecto: components["schemas"]["ProyectoEnComprobante"] | null;
      /** Conceptos */
      conceptos: components["schemas"]["ConceptoEnComprobante"][];
      /**
       * Cuotas
       * @description Cuotas del comprobante (en una nota tipo 13, el nuevo cronograma).
       */
      cuotas: components["schemas"]["CuotaEnComprobante"][];
      /** @description Facturas al crédito: cronograma de pago vigente. */
      cronograma_vigente?: components["schemas"]["CronogramaVigente"] | null;
      detraccion: components["schemas"]["DetraccionEnComprobante"] | null;
      enlaces: components["schemas"]["Enlaces"];
      nota_credito?: components["schemas"]["NotaCreditoEnComprobante"] | null;
      /**
       * Notas Credito
       * @description En una factura: las notas de crédito que la modifican.
       */
      notas_credito?: components["schemas"]["ComprobanteVinculado"][];
      /**
       * Bloqueos
       * @description Lo que impide corregir o eliminar el registro (pagos, notas, ajustes, detracción registrada, borradores en curso). Vacío: se puede corregir o eliminar.
       */
      bloqueos?: string[];
      /**
       * Id Borrador Correccion
       * @description Borrador de corrección en curso, si lo hay.
       */
      id_borrador_correccion?: number | null;
      /** Numero Comprobante */
      readonly numero_comprobante: string;
    };
    /** ComprobanteResumen */
    ComprobanteResumen: {
      /** Serie */
      serie: string;
      /** Correlativo */
      correlativo: number;
      /** Id Comprobante */
      id_comprobante: number;
      /**
       * Codigo Sunat
       * @enum {string}
       */
      codigo_sunat: "01" | "07";
      /**
       * Tipo Comprobante
       * @enum {string}
       */
      tipo_comprobante: "FACTURA" | "NC";
      /**
       * Fecha Emision
       * Format: date
       */
      fecha_emision: string;
      /** Cliente Razon Social */
      cliente_razon_social: string;
      /** Cliente Numero Documento */
      cliente_numero_documento: string;
      /** Valor Venta */
      valor_venta: string;
      /** Tasa Igv */
      tasa_igv: string;
      /** Igv */
      igv: string | null;
      /** Total */
      total: string | null;
      /** Moneda */
      moneda: string;
      /** Id Proyecto */
      id_proyecto?: number | null;
      /**
       * Id Contrato
       * @description Solo facturas: contrato o adenda al que se vincula.
       */
      id_contrato?: number | null;
      /**
       * Descripcion
       * @description Primera línea del comprobante; «(+N)» si tiene más.
       */
      descripcion?: string | null;
      /**
       * Estado Cobranza
       * @description Solo facturas: estado según su saldo único (Cobranzas).
       */
      estado_cobranza?: ("SIN_PAGO" | "PARCIAL" | "PAGADA" | "SOBREPAGADA" | "ANULADA") | null;
      /** Numero Comprobante */
      readonly numero_comprobante: string;
    };
    /**
     * ComprobanteVinculado
     * @description Factura que modifica una NC, o NC que modifica una factura.
     */
    ComprobanteVinculado: {
      /** Serie */
      serie: string;
      /** Correlativo */
      correlativo: number;
      /** Id Comprobante */
      id_comprobante: number;
      /**
       * Fecha Emision
       * Format: date
       */
      fecha_emision: string;
      /** Monto Afectado */
      monto_afectado: string;
      /** Numero Comprobante */
      readonly numero_comprobante: string;
    };
    /** ConceptoEnComprobante */
    ConceptoEnComprobante: {
      /** Id Comprobante Concepto */
      id_comprobante_concepto: number;
      /** Orden Detalle */
      orden_detalle: number;
      /**
       * Clasificacion Servicio
       * @description Texto libre histórico (obsoleto).
       */
      clasificacion_servicio: string | null;
      /** Id Tipo Entregable */
      id_tipo_entregable: number | null;
      /** Descripcion */
      descripcion: string;
      /** Cantidad */
      cantidad: string | null;
      /** Unidad Medida */
      unidad_medida: string | null;
      /** Valor Unitario */
      valor_unitario: string | null;
      /** Importe */
      importe: string | null;
    };
    /** ConceptoEntrada */
    ConceptoEntrada: {
      /**
       * Id Tipo Entregable
       * @description Obligatorio en facturas: servicio del catálogo.
       */
      id_tipo_entregable?: number | null;
      /** Descripcion */
      descripcion: string;
      /**
       * Cantidad
       * @default 1
       */
      cantidad: number | string;
      /**
       * Unidad Medida
       * @description Catálogo SUNAT 03: ZZ servicio, NIU bien.
       * @default ZZ
       * @enum {string}
       */
      unidad_medida: "ZZ" | "NIU";
      /**
       * Valor Unitario
       * @description Sin IGV.
       */
      valor_unitario: number | string;
    };
    /** ConceptoSalida */
    ConceptoSalida: {
      /** Orden */
      orden: number;
      /** Id Tipo Entregable */
      id_tipo_entregable: number | null;
      /** Descripcion */
      descripcion: string;
      /** Cantidad */
      cantidad: string;
      /** Unidad Medida */
      unidad_medida: string;
      /** Valor Unitario */
      valor_unitario: string;
      /** Importe */
      importe: string;
    };
    /** Conciliacion */
    Conciliacion: {
      /**
       * Id Comprobante
       * @description Factura cuya detracción se concilia.
       */
      id_comprobante: number;
      /**
       * Depositado Por
       * @description Si se omite, se deduce del RUC depositante.
       */
      depositado_por?: ("CLIENTE" | "PROVEEDOR") | null;
    };
    /** ConciliacionManual */
    ConciliacionManual: {
      /**
       * Id Deposito
       * @description Depósito registrado que corresponde al abono.
       */
      id_deposito: number;
    };
    /** Constancia */
    Constancia: {
      /** Numero Constancia */
      numero_constancia: string;
      /**
       * Fecha Deposito
       * Format: date
       */
      fecha_deposito: string;
      /**
       * Monto Depositado
       * @description En soles, según la constancia.
       */
      monto_depositado: number | string;
      /**
       * Depositado Por
       * @enum {string}
       */
      depositado_por: "CLIENTE" | "PROVEEDOR";
      /** Hipervinculo */
      hipervinculo?: string | null;
      /**
       * Observacion
       * @description Obligatoria si el monto difiere del calculado.
       */
      observacion?: string | null;
    };
    /** ContratoActualizar */
    ContratoActualizar: {
      /** Numero Documento */
      numero_documento?: string | null;
      /** Objeto */
      objeto?: string | null;
      /** Fecha Suscripcion */
      fecha_suscripcion?: string | null;
      /** Fecha Inicio */
      fecha_inicio?: string | null;
      /** Fecha Fin */
      fecha_fin?: string | null;
      /** Importe Total */
      importe_total?: number | string | null;
      /** Variacion Importe */
      variacion_importe?: number | string | null;
      /** Moneda */
      moneda?: ("PEN" | "USD") | null;
      /** Nombre Consorcio */
      nombre_consorcio?: string | null;
      /** Porcentaje Participacion */
      porcentaje_participacion?: number | string | null;
      /** Observacion */
      observacion?: string | null;
      /** Activo */
      activo?: boolean | null;
    };
    /** ContratoCrear */
    ContratoCrear: {
      /**
       * Id Contratante
       * @description Cliente del proyecto que suscribe.
       */
      id_contratante: number;
      /**
       * Tipo Contrato
       * @default PRINCIPAL
       * @enum {string}
       */
      tipo_contrato: "PRINCIPAL" | "ADENDA" | "MODIFICATORIA";
      /**
       * Id Contrato Padre
       * @description Obligatorio en adendas y modificatorias.
       */
      id_contrato_padre?: number | null;
      /**
       * Numero Documento
       * @description Número del contrato, adenda u orden de servicio; vacío si el documento no tiene número.
       */
      numero_documento?: string | null;
      /** Objeto */
      objeto?: string | null;
      /** Fecha Suscripcion */
      fecha_suscripcion?: string | null;
      /** Fecha Inicio */
      fecha_inicio?: string | null;
      /** Fecha Fin */
      fecha_fin?: string | null;
      /**
       * Importe Total
       * @description Solo el contrato principal.
       */
      importe_total?: number | string | null;
      /**
       * Variacion Importe
       * @description Solo adendas y modificatorias: aumento (+) o reducción (-); null si la adenda no cambia el monto.
       */
      variacion_importe?: number | string | null;
      /**
       * Moneda
       * @default PEN
       * @enum {string}
       */
      moneda: "PEN" | "USD";
      /**
       * Nombre Consorcio
       * @description Solo en el contrato principal, si GM contrató en consorcio.
       */
      nombre_consorcio?: string | null;
      /** Porcentaje Participacion */
      porcentaje_participacion?: number | string | null;
      /** Observacion */
      observacion?: string | null;
    };
    /** ContratoSalida */
    ContratoSalida: {
      /** Id Contrato */
      id_contrato: number;
      /** Id Proyecto */
      id_proyecto: number;
      /** Id Contratante */
      id_contratante: number;
      /**
       * Tipo Contrato
       * @enum {string}
       */
      tipo_contrato: "PRINCIPAL" | "ADENDA" | "MODIFICATORIA";
      /** Id Contrato Padre */
      id_contrato_padre: number | null;
      /** Numero Documento */
      numero_documento: string | null;
      /** Objeto */
      objeto: string | null;
      /** Fecha Suscripcion */
      fecha_suscripcion: string | null;
      /** Fecha Inicio */
      fecha_inicio: string | null;
      /** Fecha Fin */
      fecha_fin: string | null;
      /**
       * Importe Total
       * @description Monto original (solo el principal).
       */
      importe_total: string | null;
      /**
       * Variacion Importe
       * @description Adendas: aumento (+) o reducción (-) del monto; null si no lo cambia.
       */
      variacion_importe: string | null;
      /**
       * Importe Vigente
       * @description Principal: monto original más las variaciones de sus adendas activas.
       */
      importe_vigente: string | null;
      /**
       * Facturas
       * @description Facturas vinculadas a este contrato (o adenda).
       */
      facturas: number;
      /**
       * Facturado Neto
       * @description Total de esas facturas (en la moneda del contrato) menos lo que les acreditan las notas de crédito.
       */
      facturado_neto: string;
      /**
       * Facturado Acumulado
       * @description Principal: lo facturado neto en el contrato y en sus adendas y modificatorias.
       */
      facturado_acumulado: string | null;
      /**
       * Saldo Por Facturar
       * @description Principal: monto vigente menos lo facturado acumulado; negativo si se facturó más que el monto vigente.
       */
      saldo_por_facturar: string | null;
      /**
       * Moneda
       * @enum {string}
       */
      moneda: "PEN" | "USD";
      /** Nombre Consorcio */
      nombre_consorcio: string | null;
      /** Porcentaje Participacion */
      porcentaje_participacion: string | null;
      /** Observacion */
      observacion: string | null;
      /** Activo */
      activo: boolean;
      /** Documentos */
      documentos: components["schemas"]["DocumentoContratoSalida"][];
      /**
       * Modificaciones
       * @description Adendas y modificatorias de un contrato principal.
       */
      modificaciones?: components["schemas"]["ContratoSalida"][];
    };
    /**
     * CorreccionDelBorrador
     * @description El borrador corrige un comprobante registrado: al emitirse lo reemplaza.
     */
    CorreccionDelBorrador: {
      /**
       * Id Comprobante
       * @description Registro que se reemplazará (null cuando la corrección ya se emitió).
       */
      id_comprobante: number | null;
      /**
       * Numero Comprobante
       * @description Número que conserva la corrección.
       */
      numero_comprobante: string | null;
      /**
       * Fecha Emision
       * @description Fecha del registro original: la de la corrección, salvo que se cambie.
       */
      fecha_emision: string | null;
      /** Motivo */
      motivo: string;
    };
    /** CorreccionEntrada */
    CorreccionEntrada: {
      /** Id Comprobante */
      id_comprobante: number;
      /** Motivo */
      motivo: string;
    };
    /** Credenciales */
    Credenciales: {
      /**
       * Usuario
       * @description Nombre de usuario o correo.
       */
      usuario: string;
      /** Clave */
      clave: string;
    };
    /** CronogramaVigente */
    CronogramaVigente: {
      /**
       * Origen Id Comprobante
       * @description La factura o la última nota tipo 13 que reprogramó sus cuotas.
       */
      origen_id_comprobante: number;
      /** Origen Numero */
      origen_numero: string;
      /** Cuotas */
      cuotas: components["schemas"]["CuotaEnComprobante"][];
    };
    /** CuentaEmpresaActualizar */
    CuentaEmpresaActualizar: {
      /** Cci */
      cci?: string | null;
      /** Descripcion */
      descripcion?: string | null;
      /** Activa */
      activa?: boolean | null;
    };
    /** CuentaEmpresaCrear */
    CuentaEmpresaCrear: {
      /** Id Banco */
      id_banco: number;
      /**
       * Moneda
       * @enum {string}
       */
      moneda: "PEN" | "USD";
      /**
       * Tipo Cuenta
       * @enum {string}
       */
      tipo_cuenta: "CORRIENTE" | "AHORROS" | "DETRACCIONES";
      /** Numero Cuenta */
      numero_cuenta: string;
      /** Cci */
      cci?: string | null;
      /** Descripcion */
      descripcion?: string | null;
    };
    /** CuentaEmpresaSalida */
    CuentaEmpresaSalida: {
      /** Id Cuenta Empresa */
      id_cuenta_empresa: number;
      /** Id Banco */
      id_banco: number;
      /** Banco */
      banco: string;
      /** Moneda */
      moneda: string;
      /**
       * Tipo Cuenta
       * @enum {string}
       */
      tipo_cuenta: "CORRIENTE" | "AHORROS" | "DETRACCIONES";
      /** Numero Cuenta */
      numero_cuenta: string;
      /** Cci */
      cci: string | null;
      /** Descripcion */
      descripcion: string | null;
      /** Activa */
      activa: boolean;
    };
    /** CuotaEnComprobante */
    CuotaEnComprobante: {
      /** Numero */
      numero: number;
      /**
       * Vencimiento
       * Format: date
       */
      vencimiento: string;
      /** Monto */
      monto: string;
    };
    /** CuotaEntrada */
    CuotaEntrada: {
      /** Numero */
      numero: number;
      /**
       * Vencimiento
       * Format: date
       */
      vencimiento: string;
      /** Monto */
      monto: number | string;
    };
    /** CuotaSalida */
    CuotaSalida: {
      /** Numero */
      numero: number;
      /**
       * Vencimiento
       * Format: date
       */
      vencimiento: string;
      /** Monto */
      monto: string;
    };
    /** DepositoActualizar */
    DepositoActualizar: {
      /** Id Cuenta Empresa */
      id_cuenta_empresa?: number | null;
      /** Fecha Abono */
      fecha_abono?: string | null;
      /** Monto */
      monto?: number | string | null;
      /** Numero Operacion */
      numero_operacion?: string | null;
      /** Canal */
      canal?: ("TRANSFERENCIA" | "DEPOSITO_VENTANILLA" | "EFECTIVO" | "CHEQUE") | null;
      /** Depositado Por */
      depositado_por?: string | null;
      /** Hipervinculo Voucher */
      hipervinculo_voucher?: string | null;
      /** Tipo Cambio */
      tipo_cambio?: number | string | null;
      /** Observacion */
      observacion?: string | null;
    };
    /**
     * DepositoCrear
     * @description Depósito recibido en una cuenta de GM; opcionalmente, ya aplicado a facturas.
     */
    DepositoCrear: {
      /**
       * Id Cuenta Empresa
       * @description Cuenta de GM que recibió el abono.
       */
      id_cuenta_empresa: number;
      /**
       * Fecha Abono
       * Format: date
       */
      fecha_abono: string;
      /**
       * Monto
       * @description Importe depositado, en la moneda de la cuenta.
       */
      monto: number | string;
      /** Numero Operacion */
      numero_operacion: string;
      /**
       * Canal
       * @enum {string}
       */
      canal: "TRANSFERENCIA" | "DEPOSITO_VENTANILLA" | "EFECTIVO" | "CHEQUE";
      /**
       * Depositado Por
       * @description Quién realizó el depósito (obligatorio en efectivo).
       */
      depositado_por?: string | null;
      /** Hipervinculo Voucher */
      hipervinculo_voucher?: string | null;
      /**
       * Tipo Cambio
       * @description Informativo.
       */
      tipo_cambio?: number | string | null;
      /** Observacion */
      observacion?: string | null;
      /** Aplicaciones */
      aplicaciones?: components["schemas"]["AplicacionEntrada"][];
    };
    /**
     * DepositoDesdeMovimiento
     * @description Registra el depósito de un abono que no estaba registrado y lo deja conciliado.
     */
    DepositoDesdeMovimiento: {
      /**
       * Canal
       * @enum {string}
       */
      canal: "TRANSFERENCIA" | "DEPOSITO_VENTANILLA" | "EFECTIVO" | "CHEQUE";
      /** Depositado Por */
      depositado_por?: string | null;
      /** Hipervinculo Voucher */
      hipervinculo_voucher?: string | null;
      /** Observacion */
      observacion?: string | null;
      /** Aplicaciones */
      aplicaciones?: components["schemas"]["AplicacionEntrada"][];
    };
    /** DepositoDetalle */
    DepositoDetalle: {
      /** Id Deposito */
      id_deposito: number;
      /** Id Cuenta Empresa */
      id_cuenta_empresa: number | null;
      /** Id Banco */
      id_banco: number;
      /** Banco */
      banco: string;
      /** Numero Cuenta */
      numero_cuenta: string | null;
      /** Moneda */
      moneda: string;
      /**
       * Fecha Abono
       * Format: date
       */
      fecha_abono: string;
      /** Monto */
      monto: string;
      /**
       * Aplicado
       * @description Consumido por los pagos aplicados.
       */
      aplicado: string;
      /**
       * Disponible
       * @description Por aplicar.
       */
      disponible: string;
      /**
       * Estado Aplicacion
       * @enum {string}
       */
      estado_aplicacion: "SIN_APLICAR" | "PARCIAL" | "APLICADO";
      /** Numero Operacion */
      numero_operacion: string | null;
      /** Canal */
      canal: ("TRANSFERENCIA" | "DEPOSITO_VENTANILLA" | "EFECTIVO" | "CHEQUE") | null;
      /** Depositado Por */
      depositado_por: string | null;
      /** Hipervinculo Voucher */
      hipervinculo_voucher: string | null;
      /** Tipo Cambio */
      tipo_cambio: string | null;
      /** Observacion */
      observacion: string | null;
      /**
       * Estado
       * @enum {string}
       */
      estado: "VIGENTE" | "ANULADO";
      /** Motivo Anulacion */
      motivo_anulacion: string | null;
      /**
       * Conciliado
       * @description Figura en un estado de cuenta conciliado.
       */
      conciliado: boolean;
      /**
       * Id Movimiento
       * @description Abono del estado de cuenta conciliado.
       */
      id_movimiento: number | null;
      /** Registrado Por */
      registrado_por: string | null;
      /** Registrado En */
      registrado_en: string | null;
      /** Aplicaciones */
      aplicaciones: components["schemas"]["AplicacionSalida"][];
    };
    /** DepositoSalida */
    DepositoSalida: {
      /** Id Deposito */
      id_deposito: number;
      /** Id Cuenta Empresa */
      id_cuenta_empresa: number | null;
      /** Id Banco */
      id_banco: number;
      /** Banco */
      banco: string;
      /** Numero Cuenta */
      numero_cuenta: string | null;
      /** Moneda */
      moneda: string;
      /**
       * Fecha Abono
       * Format: date
       */
      fecha_abono: string;
      /** Monto */
      monto: string;
      /**
       * Aplicado
       * @description Consumido por los pagos aplicados.
       */
      aplicado: string;
      /**
       * Disponible
       * @description Por aplicar.
       */
      disponible: string;
      /**
       * Estado Aplicacion
       * @enum {string}
       */
      estado_aplicacion: "SIN_APLICAR" | "PARCIAL" | "APLICADO";
      /** Numero Operacion */
      numero_operacion: string | null;
      /** Canal */
      canal: ("TRANSFERENCIA" | "DEPOSITO_VENTANILLA" | "EFECTIVO" | "CHEQUE") | null;
      /** Depositado Por */
      depositado_por: string | null;
      /** Hipervinculo Voucher */
      hipervinculo_voucher: string | null;
      /** Tipo Cambio */
      tipo_cambio: string | null;
      /** Observacion */
      observacion: string | null;
      /**
       * Estado
       * @enum {string}
       */
      estado: "VIGENTE" | "ANULADO";
      /** Motivo Anulacion */
      motivo_anulacion: string | null;
      /**
       * Conciliado
       * @description Figura en un estado de cuenta conciliado.
       */
      conciliado: boolean;
      /**
       * Id Movimiento
       * @description Abono del estado de cuenta conciliado.
       */
      id_movimiento: number | null;
      /** Registrado Por */
      registrado_por: string | null;
      /** Registrado En */
      registrado_en: string | null;
    };
    /** Descarte */
    Descarte: {
      /** Motivo */
      motivo: string;
    };
    /** Desconciliacion */
    Desconciliacion: {
      /** Motivo */
      motivo: string;
    };
    /** DetalleValidacion */
    DetalleValidacion: {
      /**
       * Campo
       * @description Ubicación del dato inválido, p. ej. 'query.limite'.
       */
      campo: string;
      /** Mensaje */
      mensaje: string;
      /** Tipo */
      tipo: string;
    };
    /** DetraccionCalculada */
    DetraccionCalculada: {
      /** Aplica */
      aplica: boolean;
      /** Codigo Bien Servicio */
      codigo_bien_servicio: string | null;
      /** Porcentaje */
      porcentaje: string | null;
      /** Monto Soles */
      monto_soles: string | null;
    };
    /** DetraccionEnComprobante */
    DetraccionEnComprobante: {
      /** Estado */
      estado: string;
      /** Codigo Bien Servicio */
      codigo_bien_servicio: string | null;
      /** Porcentaje */
      porcentaje: string | null;
      /**
       * Monto
       * @description En soles, redondeado a soles enteros.
       */
      monto: string | null;
      /** Numero Constancia */
      numero_constancia: string | null;
      /** Fecha */
      fecha: string | null;
    };
    /** DetraccionSalida */
    DetraccionSalida: {
      /** Id Detraccion */
      id_detraccion: number;
      /** Id Comprobante */
      id_comprobante: number;
      /** Numero Comprobante */
      numero_comprobante: string;
      /**
       * Fecha Emision
       * Format: date
       */
      fecha_emision: string;
      /** Cliente Razon Social */
      cliente_razon_social: string;
      /** Cliente Numero Documento */
      cliente_numero_documento: string;
      /** Moneda */
      moneda: string;
      /** Total Factura */
      total_factura: string;
      /**
       * Pagado
       * @description Pagos aplicados a la factura, en su moneda.
       */
      pagado: string;
      /**
       * Estado
       * @enum {string}
       */
      estado: "PENDIENTE" | "REGISTRADA" | "NO_UBICADA" | "NO_APLICA";
      /** Codigo Bien Servicio */
      codigo_bien_servicio: string | null;
      /** Porcentaje */
      porcentaje: string | null;
      /**
       * Monto Detraccion
       * @description Calculado, en soles enteros.
       */
      monto_detraccion: string | null;
      /** Monto Depositado */
      monto_depositado: string | null;
      /** Numero Constancia */
      numero_constancia: string | null;
      /** Fecha Deposito */
      fecha_deposito: string | null;
      /** Depositado Por */
      depositado_por: ("CLIENTE" | "PROVEEDOR") | null;
      /** Hipervinculo */
      hipervinculo: string | null;
      /** Observacion */
      observacion: string | null;
      /**
       * Conciliada
       * @description La constancia figura en el extracto conciliado.
       */
      conciliada: boolean;
      /** @description Solo si el depósito está pendiente. */
      plazo: components["schemas"]["Plazo"] | null;
    };
    /** DireccionActualizar */
    DireccionActualizar: {
      /**
       * Direccion
       * @description Solo si la dirección no figura en comprobantes; si figura, registre otra.
       */
      direccion?: string | null;
      /** Es Principal */
      es_principal?: boolean | null;
      /** Activa */
      activa?: boolean | null;
    };
    /** DireccionCrear */
    DireccionCrear: {
      /** Direccion */
      direccion: string;
      /**
       * Es Principal
       * @default false
       */
      es_principal: boolean;
    };
    /** DireccionEnComprobante */
    DireccionEnComprobante: {
      /** Id Direccion */
      id_direccion: number | null;
      /** Direccion */
      direccion: string;
    };
    /** DireccionResumen */
    DireccionResumen: {
      /** Id Direccion */
      id_direccion: number;
      /** Direccion */
      direccion: string;
      /** Es Principal */
      es_principal: boolean;
      /** Activa */
      activa: boolean;
    };
    /** DocumentoContratoActualizar */
    DocumentoContratoActualizar: {
      /** Numero Documento */
      numero_documento?: string | null;
      /** Fecha Documento */
      fecha_documento?: string | null;
      /** Hipervinculo */
      hipervinculo?: string | null;
      /** Observacion */
      observacion?: string | null;
      /** Activo */
      activo?: boolean | null;
    };
    /** DocumentoContratoCrear */
    DocumentoContratoCrear: {
      /**
       * Tipo Documento
       * @enum {string}
       */
      tipo_documento: "INSTRUMENTO" | "CONSTANCIA" | "EXPEDIENTE" | "OTRO";
      /** Numero Documento */
      numero_documento?: string | null;
      /** Fecha Documento */
      fecha_documento?: string | null;
      /**
       * Hipervinculo
       * @description Enlace https al documento (p. ej. Google Drive).
       */
      hipervinculo?: string | null;
      /** Observacion */
      observacion?: string | null;
    };
    /** DocumentoContratoSalida */
    DocumentoContratoSalida: {
      /** Id Documento */
      id_documento: number;
      /**
       * Tipo Documento
       * @enum {string}
       */
      tipo_documento: "INSTRUMENTO" | "CONSTANCIA" | "EXPEDIENTE" | "OTRO";
      /** Numero Documento */
      numero_documento: string | null;
      /** Fecha Documento */
      fecha_documento: string | null;
      /** Hipervinculo */
      hipervinculo: string | null;
      /** Observacion */
      observacion: string | null;
      /** Activo */
      activo: boolean;
    };
    /** Emision */
    Emision: {
      /**
       * Fecha Emision
       * @description Por defecto, la fecha de hoy en Perú. No puede ser futura.
       */
      fecha_emision?: string | null;
      /**
       * Serie
       * @description Obligatoria solo si hay más de una serie activa para el tipo.
       */
      serie?: string | null;
      /**
       * Correlativo
       * @description Por defecto, el siguiente. Un número menor solo para registrar uno faltante.
       */
      correlativo?: number | null;
    };
    /** Enlaces */
    Enlaces: {
      /** Pdf */
      pdf: string | null;
      /** Xml */
      xml: string | null;
      /** Cdr */
      cdr: string | null;
    };
    /** EnlacesActualizar */
    EnlacesActualizar: {
      /** Pdf */
      pdf?: string | null;
      /** Xml */
      xml?: string | null;
      /** Cdr */
      cdr?: string | null;
    };
    /** EstadoDeCuenta */
    EstadoDeCuenta: {
      /** Id Contratante */
      id_contratante: number;
      /** Cliente Razon Social */
      cliente_razon_social: string;
      /** Cliente Numero Documento */
      cliente_numero_documento: string;
      /** Moneda */
      moneda: string;
      /**
       * Desde
       * Format: date
       */
      desde: string;
      /**
       * Hasta
       * Format: date
       */
      hasta: string;
      /** Saldo Inicial */
      saldo_inicial: string;
      /** Movimientos */
      movimientos: components["schemas"]["MovimientoCuenta"][];
      /** Total Cargos */
      total_cargos: string;
      /** Total Abonos */
      total_abonos: string;
      /**
       * Saldo Final
       * @description Lo que el cliente debe en total al cierre.
       */
      saldo_final: string;
      /**
       * Detraccion Por Depositar
       * @description Parte del saldo final que es detracción.
       */
      detraccion_por_depositar: string;
      /** Pendientes */
      pendientes: components["schemas"]["FacturaPendiente"][];
    };
    /** EstadoListo */
    EstadoListo: {
      /** Estado */
      estado: string;
      /** Version */
      version: string;
      /** Entorno */
      entorno: string;
      /** Base Datos */
      base_datos: string;
    };
    /** EstadoSalud */
    EstadoSalud: {
      /** Estado */
      estado: string;
      /** Version */
      version: string;
      /** Entorno */
      entorno: string;
    };
    /** EventoAuditoria */
    EventoAuditoria: {
      /** Id Evento */
      id_evento: number;
      /**
       * Ocurrido En
       * Format: date-time
       */
      ocurrido_en: string;
      /** Id Usuario */
      id_usuario: number | null;
      /** Usuario */
      usuario: string | null;
      /** Accion */
      accion: string;
      /** Entidad */
      entidad: string;
      /** Id Entidad */
      id_entidad: string | null;
      /** Antes */
      antes: {
        [key: string]: unknown;
      } | null;
      /** Despues */
      despues: {
        [key: string]: unknown;
      } | null;
      /** Request Id */
      request_id: string | null;
      /** Ip */
      ip: string | null;
      /** Agente Usuario */
      agente_usuario: string | null;
    };
    /** EvidenciaCancelacion */
    EvidenciaCancelacion: {
      /**
       * Fecha
       * Format: date
       */
      fecha: string;
      /** Banco */
      banco: string;
      /** Numero Operacion */
      numero_operacion: string | null;
      /** Monto */
      monto: string;
      /** Voucher */
      voucher: string | null;
    };
    /** Exclusion */
    Exclusion: {
      /**
       * Motivo
       * @description Por qué el abono no es una cobranza (p. ej., transferencia entre cuentas).
       */
      motivo: string;
    };
    /** Experiencia */
    Experiencia: {
      /**
       * Desde
       * Format: date
       */
      desde: string;
      /**
       * Hasta
       * Format: date
       */
      hasta: string;
      /** Cantidad */
      cantidad: number;
      /** Total Soles */
      total_soles: string;
      /** Filas */
      filas: components["schemas"]["FilaExperiencia"][];
    };
    /** FacturaBorrador */
    FacturaBorrador: {
      /**
       * @description discriminator enum property added by openapi-typescript
       * @enum {string}
       */
      tipo: "FACTURA";
      /** Id Contratante */
      id_contratante: number;
      /** Id Direccion */
      id_direccion?: number | null;
      /** Id Proyecto */
      id_proyecto: number;
      /** Id Contrato */
      id_contrato?: number | null;
      /**
       * Moneda
       * @default PEN
       * @enum {string}
       */
      moneda: "PEN" | "USD";
      /**
       * Tipo Cambio
       * @description Obligatorio en dólares (tipo de cambio venta SBS del día).
       */
      tipo_cambio?: number | string | null;
      /**
       * Condicion Pago
       * @default CREDITO
       * @enum {string}
       */
      condicion_pago: "CONTADO" | "CREDITO";
      /**
       * Codigo Detraccion
       * @description Bien o servicio sujeto a detracción (022 otros servicios empresariales); null si la operación no está sujeta (p. ej. venta de un activo).
       * @default 022
       */
      codigo_detraccion: string | null;
      /** Observacion */
      observacion?: string | null;
      /** Conceptos */
      conceptos: components["schemas"]["ConceptoEntrada"][];
      /** Cuotas */
      cuotas?: components["schemas"]["CuotaEntrada"][];
    };
    /** FacturaCartera */
    FacturaCartera: {
      /** Id Comprobante */
      id_comprobante: number;
      /** Numero Comprobante */
      numero_comprobante: string;
      /**
       * Fecha Emision
       * Format: date
       */
      fecha_emision: string;
      /** Id Contratante */
      id_contratante: number;
      /** Cliente Razon Social */
      cliente_razon_social: string;
      /** Cliente Numero Documento */
      cliente_numero_documento: string;
      /** Moneda */
      moneda: string;
      /**
       * Condicion Pago
       * @description CONTADO, CREDITO o vacío (histórico).
       */
      condicion_pago: string | null;
      /** Total */
      total: string;
      /** Importe Neto */
      importe_neto: string;
      /** Saldo */
      saldo: string;
      /** Vencido */
      vencido: string;
      /**
       * Proximo Vencimiento
       * @description Vencimiento pendiente más antiguo.
       */
      proximo_vencimiento: string | null;
      /** Dias De Atraso */
      dias_de_atraso: number;
      tramos: components["schemas"]["Tramos"];
    };
    /** FacturaModificada */
    FacturaModificada: {
      /** Id Factura */
      id_factura: number;
      /**
       * Monto Afectado
       * @description Obligatorio con varias facturas; con una sola se usa el total de la nota.
       */
      monto_afectado?: number | string | null;
    };
    /** FacturaModificadaSalida */
    FacturaModificadaSalida: {
      /** Id Factura */
      id_factura: number;
      /** Numero Comprobante */
      numero_comprobante: string;
      /** Total Factura */
      total_factura: string;
      /** Monto Afectado */
      monto_afectado: string | null;
    };
    /** FacturaPendiente */
    FacturaPendiente: {
      /** Numero Comprobante */
      numero_comprobante: string;
      /**
       * Fecha Emision
       * Format: date
       */
      fecha_emision: string;
      /**
       * Saldo
       * @description Por cobrar en las cuentas de GM.
       */
      saldo: string;
      /**
       * Detraccion Por Depositar
       * @description A depositar por el cliente en la cuenta de detracciones de GM.
       */
      detraccion_por_depositar: string;
    };
    /** FeriadoCrear */
    FeriadoCrear: {
      /**
       * Fecha
       * Format: date
       */
      fecha: string;
      /** Descripcion */
      descripcion: string;
      /**
       * Tipo
       * @default FERIADO
       * @enum {string}
       */
      tipo: "FERIADO" | "NO_LABORABLE";
    };
    /** FeriadoSalida */
    FeriadoSalida: {
      /**
       * Fecha
       * Format: date
       */
      fecha: string;
      /** Descripcion */
      descripcion: string;
      /**
       * Tipo
       * @enum {string}
       */
      tipo: "FERIADO" | "NO_LABORABLE";
    };
    /** FilaExperiencia */
    FilaExperiencia: {
      /** Numero */
      numero: number;
      /** Id Comprobante */
      id_comprobante: number;
      /** Cliente */
      cliente: string;
      /** Ruc */
      ruc: string;
      /** Objeto */
      objeto: string;
      /**
       * Contrato
       * @description Contrato u orden de servicio, si está registrado.
       */
      contrato: string | null;
      /** Comprobante */
      comprobante: string;
      /**
       * Fecha Emision
       * Format: date
       */
      fecha_emision: string;
      /** Fecha Cancelacion */
      fecha_cancelacion: string | null;
      /** Fecha Conformidad */
      fecha_conformidad: string | null;
      /**
       * Experiencia Proveniente De
       * @description Consorcio, si corresponde.
       */
      experiencia_proveniente_de: string | null;
      /** Porcentaje Participacion */
      porcentaje_participacion: string | null;
      /** Moneda */
      moneda: string;
      /**
       * Importe
       * @description Facturado neto de notas de crédito en la especialidad.
       */
      importe: string;
      /**
       * Tipo Cambio
       * @description Del comprobante; verificar el tipo de cambio venta SBS al declararlo.
       */
      tipo_cambio: string | null;
      /** Monto Soles */
      monto_soles: string;
      /**
       * Acumulado Soles
       * @description Monto facturado acumulado.
       */
      acumulado_soles: string;
      /** Cancelada */
      cancelada: boolean;
      /** Saldo */
      saldo: string;
      /** Evidencia */
      evidencia: components["schemas"]["EvidenciaCancelacion"][];
      /** Constancia Detraccion */
      constancia_detraccion: string | null;
      /** Enlace Comprobante */
      enlace_comprobante: string | null;
      /** Enlace Conformidad */
      enlace_conformidad: string | null;
    };
    /** ImportacionExtracto */
    ImportacionExtracto: {
      /**
       * Id Cuenta Empresa
       * @description Cuenta corriente o de ahorros de GM.
       */
      id_cuenta_empresa: number;
      /** Movimientos */
      movimientos: components["schemas"]["app__schemas__conciliacion__MovimientoEntrada"][];
    };
    /** ImportacionMovimientos */
    ImportacionMovimientos: {
      /**
       * Id Cuenta Empresa
       * @description Cuenta de detracciones de GM (Banco de la Nación).
       */
      id_cuenta_empresa?: number | null;
      /** Movimientos */
      movimientos: components["schemas"]["app__schemas__detraccion__MovimientoEntrada"][];
    };
    /** LineaDelProyecto */
    LineaDelProyecto: {
      /** Id Linea Servicio */
      id_linea_servicio: number;
      /** Codigo */
      codigo: string;
      /** Nombre */
      nombre: string;
    };
    /** LineaServicioActualizar */
    LineaServicioActualizar: {
      /** Nombre */
      nombre?: string | null;
      /** Descripcion */
      descripcion?: string | null;
      /** Activo */
      activo?: boolean | null;
    };
    /** LineaServicioCrear */
    LineaServicioCrear: {
      /** Codigo */
      codigo: string;
      /** Nombre */
      nombre: string;
      /** Descripcion */
      descripcion?: string | null;
    };
    /** LineaServicioSalida */
    LineaServicioSalida: {
      /** Id Linea Servicio */
      id_linea_servicio: number;
      /** Codigo */
      codigo: string;
      /** Nombre */
      nombre: string;
      /** Descripcion */
      descripcion: string | null;
      /** Activo */
      activo: boolean;
      /** Entregables */
      entregables: components["schemas"]["TipoEntregableSalida"][];
    };
    /** MesGerencial */
    MesGerencial: {
      /** Mes */
      mes: number;
      /** Facturas */
      facturas: number;
      /** Valor Venta */
      valor_venta: string;
      /** Total */
      total: string;
      /** Notas Credito */
      notas_credito: string;
      /** Neto */
      neto: string;
      /** Cobrado */
      cobrado: string;
    };
    /** MonedaSalida */
    MonedaSalida: {
      /** Codigo */
      codigo: string;
      /** Nombre */
      nombre: string;
      /** Simbolo */
      simbolo: string | null;
    };
    /** MontoNombrado */
    MontoNombrado: {
      /** Nombre */
      nombre: string;
      /** Monto */
      monto: string;
    };
    /** Motivo */
    Motivo: {
      /** Motivo */
      motivo: string;
    };
    /** MovimientoCuenta */
    MovimientoCuenta: {
      /**
       * Fecha
       * Format: date
       */
      fecha: string;
      /**
       * Tipo
       * @enum {string}
       */
      tipo: "FACTURA" | "NOTA_CREDITO" | "DETRACCION" | "PAGO" | "AJUSTE";
      /** Documento */
      documento: string;
      /**
       * Referencia
       * @description Factura a la que corresponde.
       */
      referencia: string | null;
      /** Detalle */
      detalle: string;
      /** Cargo */
      cargo: string;
      /** Abono */
      abono: string;
      /**
       * Saldo
       * @description Saldo acumulado.
       */
      saldo: string;
    };
    /** NoUbicada */
    NoUbicada: {
      /** Observacion */
      observacion: string;
    };
    /** NotaCreditoBorrador */
    NotaCreditoBorrador: {
      /**
       * @description discriminator enum property added by openapi-typescript
       * @enum {string}
       */
      tipo: "NOTA_CREDITO";
      /** @description Catálogo SUNAT 09. */
      codigo_tipo_nota: components["schemas"]["TipoNotaCredito"];
      /**
       * Motivo
       * @description Sustento de la nota (obligatorio para SUNAT).
       */
      motivo: string;
      /** Facturas */
      facturas: components["schemas"]["FacturaModificada"][];
      /**
       * Sustento Multiple
       * @description Obligatorio si la nota modifica más de una factura.
       */
      sustento_multiple?: string | null;
      /** Observacion */
      observacion?: string | null;
      /**
       * Conceptos
       * @description En anulaciones y devoluciones totales, si se omiten se copian de la factura.
       */
      conceptos?: components["schemas"]["ConceptoEntrada"][];
      /**
       * Cuotas
       * @description Solo en el tipo 13: nuevo cronograma de las cuotas pendientes.
       */
      cuotas?: components["schemas"]["CuotaEntrada"][];
    };
    /** NotaCreditoEnComprobante */
    NotaCreditoEnComprobante: {
      /**
       * Codigo Tipo Nota
       * @description Catálogo SUNAT 09 (null en histórico).
       */
      codigo_tipo_nota: string | null;
      /** Tipo Afectacion */
      tipo_afectacion: string;
      /** Afecta Saldo */
      afecta_saldo: boolean;
      /** Motivo */
      motivo: string | null;
      /** Sustento Multiple */
      sustento_multiple: string | null;
      /** Facturas */
      facturas: components["schemas"]["ComprobanteVinculado"][];
    };
    /** Pagina[AjusteSalida] */
    Pagina_AjusteSalida_: {
      /** Items */
      items: components["schemas"]["AjusteSalida"][];
      /**
       * Total
       * @description Total de registros que cumplen el filtro.
       */
      total: number;
      /** Limite */
      limite: number;
      /** Desplazamiento */
      desplazamiento: number;
    };
    /** Pagina[BorradorResumen] */
    Pagina_BorradorResumen_: {
      /** Items */
      items: components["schemas"]["BorradorResumen"][];
      /**
       * Total
       * @description Total de registros que cumplen el filtro.
       */
      total: number;
      /** Limite */
      limite: number;
      /** Desplazamiento */
      desplazamiento: number;
    };
    /** Pagina[ClienteResumen] */
    Pagina_ClienteResumen_: {
      /** Items */
      items: components["schemas"]["ClienteResumen"][];
      /**
       * Total
       * @description Total de registros que cumplen el filtro.
       */
      total: number;
      /** Limite */
      limite: number;
      /** Desplazamiento */
      desplazamiento: number;
    };
    /** Pagina[CobranzaSalida] */
    Pagina_CobranzaSalida_: {
      /** Items */
      items: components["schemas"]["CobranzaSalida"][];
      /**
       * Total
       * @description Total de registros que cumplen el filtro.
       */
      total: number;
      /** Limite */
      limite: number;
      /** Desplazamiento */
      desplazamiento: number;
    };
    /** Pagina[ComprobanteResumen] */
    Pagina_ComprobanteResumen_: {
      /** Items */
      items: components["schemas"]["ComprobanteResumen"][];
      /**
       * Total
       * @description Total de registros que cumplen el filtro.
       */
      total: number;
      /** Limite */
      limite: number;
      /** Desplazamiento */
      desplazamiento: number;
    };
    /** Pagina[DepositoSalida] */
    Pagina_DepositoSalida_: {
      /** Items */
      items: components["schemas"]["DepositoSalida"][];
      /**
       * Total
       * @description Total de registros que cumplen el filtro.
       */
      total: number;
      /** Limite */
      limite: number;
      /** Desplazamiento */
      desplazamiento: number;
    };
    /** Pagina[DetraccionSalida] */
    Pagina_DetraccionSalida_: {
      /** Items */
      items: components["schemas"]["DetraccionSalida"][];
      /**
       * Total
       * @description Total de registros que cumplen el filtro.
       */
      total: number;
      /** Limite */
      limite: number;
      /** Desplazamiento */
      desplazamiento: number;
    };
    /** Pagina[EventoAuditoria] */
    Pagina_EventoAuditoria_: {
      /** Items */
      items: components["schemas"]["EventoAuditoria"][];
      /**
       * Total
       * @description Total de registros que cumplen el filtro.
       */
      total: number;
      /** Limite */
      limite: number;
      /** Desplazamiento */
      desplazamiento: number;
    };
    /** Pagina[ProyectoResumen] */
    Pagina_ProyectoResumen_: {
      /** Items */
      items: components["schemas"]["ProyectoResumen"][];
      /**
       * Total
       * @description Total de registros que cumplen el filtro.
       */
      total: number;
      /** Limite */
      limite: number;
      /** Desplazamiento */
      desplazamiento: number;
    };
    /** Pagina[UsuarioDetalle] */
    Pagina_UsuarioDetalle_: {
      /** Items */
      items: components["schemas"]["UsuarioDetalle"][];
      /**
       * Total
       * @description Total de registros que cumplen el filtro.
       */
      total: number;
      /** Limite */
      limite: number;
      /** Desplazamiento */
      desplazamiento: number;
    };
    /** ParametroActualizar */
    ParametroActualizar: {
      /** Valor */
      valor: number | string;
    };
    /** ParametroSalida */
    ParametroSalida: {
      /** Codigo */
      codigo: string;
      /** Valor */
      valor: string;
      /** Moneda */
      moneda: string | null;
      /** Descripcion */
      descripcion: string;
      /**
       * Actualizado En
       * Format: date-time
       */
      actualizado_en: string;
    };
    /** PerfilUsuario */
    PerfilUsuario: {
      /** Id Usuario */
      id_usuario: number;
      /** Usuario */
      usuario: string;
      /** Nombre Completo */
      nombre_completo: string;
      /** Correo */
      correo: string;
      /**
       * Debe Cambiar Clave
       * @description Si es verdadero, solo puede cambiar su clave antes de usar el sistema.
       */
      debe_cambiar_clave: boolean;
      /** Roles */
      roles: string[];
      /** Permisos */
      permisos: string[];
    };
    /**
     * Permiso
     * @enum {string}
     */
    Permiso: "usuarios:gestionar" | "parametros:gestionar" | "auditoria:leer" | "clientes:leer" | "clientes:escribir" | "proyectos:leer" | "proyectos:escribir" | "comprobantes:leer" | "comprobantes:borrador" | "comprobantes:emitir" | "comprobantes:anular" | "detracciones:leer" | "detracciones:gestionar" | "cobranzas:leer" | "cobranzas:registrar" | "conciliacion:gestionar" | "ajustes:aprobar_menor" | "ajustes:aprobar_mayor" | "reportes:leer" | "reportes:gerenciales";
    /** PermisoSalida */
    PermisoSalida: {
      /** Codigo */
      codigo: string;
      /** Modulo */
      modulo: string;
      /** Descripcion */
      descripcion: string;
      /** Es Lectura Operativa */
      es_lectura_operativa: boolean;
    };
    /** PermisosRol */
    PermisosRol: {
      /** Permisos */
      permisos: components["schemas"]["Permiso"][];
    };
    /** Plazo */
    Plazo: {
      /**
       * Obligado
       * @description CLIENTE (usuario del servicio) o PROVEEDOR (GM, autodetracción).
       * @enum {string}
       */
      obligado: "CLIENTE" | "PROVEEDOR";
      /**
       * Vencimiento
       * Format: date
       */
      vencimiento: string;
      /**
       * Dias Atraso
       * @description 0 si aún está en plazo.
       */
      dias_atraso: number;
      /** Vencida */
      vencida: boolean;
      /** Fundamento */
      fundamento: string;
    };
    /**
     * Problema
     * @description Cuerpo de error estándar (RFC 9457) con extensiones del sistema.
     */
    Problema: {
      /**
       * Type
       * @example urn:gm-ventas:error:no-encontrado
       */
      type: string;
      /**
       * Title
       * @example Recurso no encontrado
       */
      title: string;
      /**
       * Status
       * @example 404
       */
      status: number;
      /**
       * Detail
       * @example Comprobante no encontrado.
       */
      detail?: string | null;
      /**
       * Instance
       * @example /api/v1/comprobante/99
       */
      instance?: string | null;
      /**
       * Codigo
       * @example NO_ENCONTRADO
       */
      codigo: string;
      /** Request Id */
      request_id?: string | null;
      /** Errores */
      errores?: components["schemas"]["DetalleValidacion"][] | null;
    };
    /** ProyectoActualizar */
    ProyectoActualizar: {
      /** Nombre */
      nombre?: string | null;
      /** Id Linea Servicio */
      id_linea_servicio?: number | null;
      /**
       * Ubicaciones
       * @description Reemplaza el ámbito completo del proyecto.
       */
      ubicaciones?: string[] | null;
    };
    /** ProyectoCrear */
    ProyectoCrear: {
      /** Nombre */
      nombre: string;
      /** Id Linea Servicio */
      id_linea_servicio?: number | null;
      /** Clientes */
      clientes: number[];
      /**
       * Ubicaciones
       * @description Departamento (2 dígitos), provincia (4) o distrito (6) del ubigeo INEI.
       */
      ubicaciones?: string[];
    };
    /** ProyectoDetalle */
    ProyectoDetalle: {
      /** Id Proyecto */
      id_proyecto: number;
      /** Nombre */
      nombre: string;
      linea_servicio: components["schemas"]["LineaDelProyecto"] | null;
      /** Clientes */
      clientes: components["schemas"]["ClienteDelProyecto"][];
      /** Ubicaciones */
      ubicaciones: components["schemas"]["UbicacionSalida"][];
      /**
       * Contratos
       * @description Contratos principales, cada uno con sus adendas y modificatorias.
       */
      contratos: components["schemas"]["ContratoSalida"][];
    };
    /** ProyectoEnComprobante */
    ProyectoEnComprobante: {
      /** Id Proyecto */
      id_proyecto: number;
      /** Nombre */
      nombre: string;
      /** Id Linea Servicio */
      id_linea_servicio: number | null;
    };
    /** ProyectoResumen */
    ProyectoResumen: {
      /** Id Proyecto */
      id_proyecto: number;
      /** Nombre */
      nombre: string;
      linea_servicio: components["schemas"]["LineaDelProyecto"] | null;
      /** Clientes */
      clientes: components["schemas"]["ClienteDelProyecto"][];
    };
    /** Reapertura */
    Reapertura: {
      /** Motivo */
      motivo: string;
    };
    /** Rechazo */
    Rechazo: {
      /** Motivo */
      motivo: string;
    };
    /** Reproceso */
    Reproceso: {
      /** Id Cuenta Empresa */
      id_cuenta_empresa: number;
    };
    /** RestablecimientoClave */
    RestablecimientoClave: {
      /** Clave Temporal */
      clave_temporal: string;
    };
    /** ResultadoExtracto */
    ResultadoExtracto: {
      /** Importados */
      importados: number;
      /** Duplicados */
      duplicados: number;
      /** Conciliados */
      conciliados: number;
      /** Observados */
      observados: number;
      /** Pendientes */
      pendientes: number;
      /** Detalle */
      detalle: components["schemas"]["app__schemas__conciliacion__ResultadoMovimiento"][];
    };
    /** ResultadoImportacion */
    ResultadoImportacion: {
      /** Importados */
      importados: number;
      /** Duplicados */
      duplicados: number;
      /** Conciliados */
      conciliados: number;
      /** Observados */
      observados: number;
      /** Pendientes */
      pendientes: number;
      /** Detalle */
      detalle: components["schemas"]["app__schemas__detraccion__ResultadoMovimiento"][];
    };
    /** ResultadoReproceso */
    ResultadoReproceso: {
      /** Revisados */
      revisados: number;
      /** Conciliados */
      conciliados: number;
      /** Observados */
      observados: number;
      /** Pendientes */
      pendientes: number;
      /** Detalle */
      detalle: components["schemas"]["app__schemas__conciliacion__ResultadoMovimiento"][];
    };
    /** ResumenConciliacion */
    ResumenConciliacion: {
      /** Id Cuenta Empresa */
      id_cuenta_empresa: number;
      /** Banco */
      banco: string;
      /** Numero Cuenta */
      numero_cuenta: string;
      /** Moneda */
      moneda: string;
      /**
       * Desde
       * Format: date
       */
      desde: string;
      /**
       * Hasta
       * Format: date
       */
      hasta: string;
      /**
       * Abonos Por Estado
       * @description Abonos del estado de cuenta en el periodo, por estado.
       */
      abonos_por_estado: {
        [key: string]: components["schemas"]["Totales"];
      };
      /** @description Depósitos vigentes de la cuenta. */
      depositos_registrados: components["schemas"]["Totales"];
      depositos_conciliados: components["schemas"]["Totales"];
      /** @description Registrados pero sin abono conciliado en el estado de cuenta. */
      depositos_sin_estado_de_cuenta: components["schemas"]["Totales"];
      /** @description Abonos pendientes u observados: cobranzas sin depósito registrado. */
      abonos_por_identificar: components["schemas"]["Totales"];
      /** @description Depósitos del mismo banco y moneda sin cuenta asignada (histórico). */
      depositos_historicos_sin_cuenta: components["schemas"]["Totales"];
      /**
       * Conciliado
       * @description Sin abonos por identificar ni depósitos sin respaldo.
       */
      conciliado: boolean;
    };
    /** ResumenDetracciones */
    ResumenDetracciones: {
      /** Por Estado */
      por_estado: components["schemas"]["ResumenEstado"][];
      /** Vencidas */
      vencidas: number;
      /** Monto Vencido */
      monto_vencido: string;
      /**
       * Autodetracciones Requeridas
       * @description Pendientes en que el cliente pagó el total: GM debe depositar.
       */
      autodetracciones_requeridas: number;
      /** Movimientos Por Estado */
      movimientos_por_estado: {
        [key: string]: number;
      };
      /**
       * Registradas Sin Extracto
       * @description Constancias registradas que aún no figuran en un extracto conciliado.
       */
      registradas_sin_extracto: number;
    };
    /** ResumenEstado */
    ResumenEstado: {
      /**
       * Estado
       * @enum {string}
       */
      estado: "PENDIENTE" | "REGISTRADA" | "NO_UBICADA" | "NO_APLICA";
      /** Cantidad */
      cantidad: number;
      /** Monto */
      monto: string;
    };
    /** ResumenGerencial */
    ResumenGerencial: {
      /** Anio */
      anio: number;
      /** Total Facturado */
      total_facturado: string;
      /**
       * Total Neto
       * @description Facturado menos notas de crédito.
       */
      total_neto: string;
      /** Total Cobrado */
      total_cobrado: string;
      /** Meses */
      meses: components["schemas"]["MesGerencial"][];
      /**
       * Por Linea Servicio
       * @description Valor de venta en soles.
       */
      por_linea_servicio: components["schemas"]["MontoNombrado"][];
      /** Por Banco */
      por_banco: components["schemas"]["MontoNombrado"][];
      /** Por Cobrar */
      por_cobrar: components["schemas"]["TotalCartera"][];
      detracciones: components["schemas"]["AlertasDetraccion"];
    };
    /** RolCrear */
    RolCrear: {
      /** Codigo */
      codigo: string;
      /** Nombre */
      nombre: string;
      /** Descripcion */
      descripcion: string;
      /** Permisos */
      permisos?: components["schemas"]["Permiso"][];
    };
    /** RolSalida */
    RolSalida: {
      /** Codigo */
      codigo: string;
      /** Nombre */
      nombre: string;
      /** Descripcion */
      descripcion: string;
      /** Es Sistema */
      es_sistema: boolean;
      /** Permisos */
      permisos: string[];
    };
    /** SerieActualizar */
    SerieActualizar: {
      /** Activa */
      activa: boolean;
    };
    /** SerieCrear */
    SerieCrear: {
      /**
       * Codigo Sunat
       * @enum {string}
       */
      codigo_sunat: "01" | "07";
      /** Serie */
      serie: string;
    };
    /** SerieSalida */
    SerieSalida: {
      /** Id Serie */
      id_serie: number;
      /** Codigo Sunat */
      codigo_sunat: string;
      /** Tipo Comprobante */
      tipo_comprobante: string;
      /** Serie */
      serie: string;
      /** Ultimo Correlativo */
      ultimo_correlativo: number;
      /** Activa */
      activa: boolean;
      /** Siguiente Correlativo */
      readonly siguiente_correlativo: number;
    };
    /** SesionIniciada */
    SesionIniciada: {
      /** Access Token */
      access_token: string;
      /**
       * Token Type
       * @default bearer
       * @constant
       */
      token_type: "bearer";
      /**
       * Expires In
       * @description Vigencia del token de acceso, en segundos.
       */
      expires_in: number;
      usuario: components["schemas"]["PerfilUsuario"];
    };
    /** SesionesCerradas */
    SesionesCerradas: {
      /** Sesiones Cerradas */
      sesiones_cerradas: number;
    };
    /** TasaCrear */
    TasaCrear: {
      /**
       * Tributo
       * @enum {string}
       */
      tributo: "IGV" | "DETRACCION";
      /**
       * Codigo
       * @description IGV: 1000 (código de tributo). Detracción: código del bien o servicio.
       */
      codigo: string;
      /** Descripcion */
      descripcion: string;
      /** Porcentaje */
      porcentaje: number | string;
      /**
       * Vigente Desde
       * Format: date
       */
      vigente_desde: string;
      /** Base Legal */
      base_legal?: string | null;
    };
    /** TasaSalida */
    TasaSalida: {
      /** Id Tasa */
      id_tasa: number;
      /**
       * Tributo
       * @enum {string}
       */
      tributo: "IGV" | "DETRACCION";
      /** Codigo */
      codigo: string;
      /** Descripcion */
      descripcion: string;
      /** Porcentaje */
      porcentaje: string;
      /**
       * Vigente Desde
       * Format: date
       */
      vigente_desde: string;
      /**
       * Vigente Hasta
       * @description null = vigente sin fecha de término.
       */
      vigente_hasta: string | null;
      /** Base Legal */
      base_legal: string | null;
    };
    /** TipoComprobanteResumen */
    TipoComprobanteResumen: {
      /** Id Tipo Comprobante */
      id_tipo_comprobante: number;
      /** Codigo Sunat */
      codigo_sunat: string;
      /** Descripcion */
      descripcion: string;
    };
    /**
     * TipoDocumento
     * @description Códigos del catálogo SUNAT 06 admitidos para clientes.
     * @enum {string}
     */
    TipoDocumento: "0" | "1" | "4" | "6" | "7";
    /** TipoEntregableActualizar */
    TipoEntregableActualizar: {
      /** Nombre */
      nombre?: string | null;
      /** Activo */
      activo?: boolean | null;
    };
    /** TipoEntregableCrear */
    TipoEntregableCrear: {
      /** Codigo */
      codigo: string;
      /** Nombre */
      nombre: string;
    };
    /** TipoEntregableSalida */
    TipoEntregableSalida: {
      /** Id Tipo Entregable */
      id_tipo_entregable: number;
      /** Codigo */
      codigo: string;
      /** Nombre */
      nombre: string;
      /** Activo */
      activo: boolean;
    };
    /**
     * TipoNotaCredito
     * @description Catálogo SUNAT 09 (tipos de nota de crédito electrónica) admitidos.
     * @enum {string}
     */
    TipoNotaCredito: "01" | "02" | "03" | "04" | "05" | "06" | "07" | "08" | "09" | "10" | "13";
    /** TokenEmitido */
    TokenEmitido: {
      /** Access Token */
      access_token: string;
      /**
       * Token Type
       * @default bearer
       * @constant
       */
      token_type: "bearer";
      /**
       * Expires In
       * @description Vigencia del token de acceso, en segundos.
       */
      expires_in: number;
    };
    /** TotalCartera */
    TotalCartera: {
      /** Moneda */
      moneda: string;
      /** Facturas */
      facturas: number;
      /** Saldo */
      saldo: string;
      /** Vencido */
      vencido: string;
      tramos: components["schemas"]["Tramos"];
      /**
       * A Favor
       * @description Pagos de más (saldo negativo) por devolver o aplicar.
       */
      a_favor: string;
      /** Facturas A Favor */
      facturas_a_favor: number;
    };
    /** Totales */
    Totales: {
      /** Cantidad */
      cantidad: number;
      /** Monto */
      monto: string;
    };
    /**
     * Tramos
     * @description Saldo por días de atraso respecto de cada vencimiento.
     */
    Tramos: {
      /** Por Vencer */
      por_vencer: string;
      /** De 1 A 30 */
      de_1_a_30: string;
      /** De 31 A 60 */
      de_31_a_60: string;
      /** De 61 A 90 */
      de_61_a_90: string;
      /** De 91 A 180 */
      de_91_a_180: string;
      /** De 181 A 360 */
      de_181_a_360: string;
      /** Mas De 360 */
      mas_de_360: string;
    };
    /** UbicacionSalida */
    UbicacionSalida: {
      /** Codigo Ubigeo */
      codigo_ubigeo: string;
      /**
       * Nivel
       * @enum {string}
       */
      nivel: "DEPARTAMENTO" | "PROVINCIA" | "DISTRITO";
      /** Departamento */
      departamento: string;
      /** Provincia */
      provincia: string | null;
      /** Distrito */
      distrito: string | null;
    };
    /** UbigeoSalida */
    UbigeoSalida: {
      /** Codigo */
      codigo: string;
      /** Departamento */
      departamento: string | null;
      /** Provincia */
      provincia: string | null;
      /** Distrito */
      distrito: string | null;
    };
    /** UsuarioActualizar */
    UsuarioActualizar: {
      /** Correo */
      correo?: string | null;
      /** Nombre Completo */
      nombre_completo?: string | null;
      /** Activo */
      activo?: boolean | null;
    };
    /** UsuarioCrear */
    UsuarioCrear: {
      /** Usuario */
      usuario: string;
      /** Correo */
      correo: string;
      /** Nombre Completo */
      nombre_completo: string;
      /**
       * Clave Temporal
       * @description Clave inicial. El usuario deberá cambiarla en su primer ingreso.
       */
      clave_temporal: string;
      /** Roles */
      roles: string[];
      /**
       * Permisos
       * @description Permisos individuales: solo de lectura de módulos operativos.
       */
      permisos?: components["schemas"]["Permiso"][];
    };
    /** UsuarioDetalle */
    UsuarioDetalle: {
      /** Id Usuario */
      id_usuario: number;
      /** Usuario */
      usuario: string;
      /** Correo */
      correo: string;
      /** Nombre Completo */
      nombre_completo: string;
      /** Activo */
      activo: boolean;
      /** Debe Cambiar Clave */
      debe_cambiar_clave: boolean;
      /** Bloqueado */
      bloqueado: boolean;
      /** Bloqueado Hasta */
      bloqueado_hasta: string | null;
      /** Ultimo Acceso En */
      ultimo_acceso_en: string | null;
      /**
       * Clave Cambiada En
       * Format: date-time
       */
      clave_cambiada_en: string;
      /**
       * Creado En
       * Format: date-time
       */
      creado_en: string;
      /** Roles */
      roles: string[];
      /** Permisos Directos */
      permisos_directos: string[];
      /** Permisos Efectivos */
      permisos_efectivos: string[];
      /** Sesiones Activas */
      sesiones_activas: number;
    };
    /** Pagina[MovimientoSalida] */
    app__schemas__comun__Pagina_MovimientoSalida___1: {
      /** Items */
      items: components["schemas"]["app__schemas__detraccion__MovimientoSalida"][];
      /**
       * Total
       * @description Total de registros que cumplen el filtro.
       */
      total: number;
      /** Limite */
      limite: number;
      /** Desplazamiento */
      desplazamiento: number;
    };
    /** Pagina[MovimientoSalida] */
    app__schemas__comun__Pagina_MovimientoSalida___2: {
      /** Items */
      items: components["schemas"]["app__schemas__conciliacion__MovimientoSalida"][];
      /**
       * Total
       * @description Total de registros que cumplen el filtro.
       */
      total: number;
      /** Limite */
      limite: number;
      /** Desplazamiento */
      desplazamiento: number;
    };
    /**
     * MovimientoEntrada
     * @description Un abono del estado de cuenta (los cargos no se importan).
     */
    app__schemas__conciliacion__MovimientoEntrada: {
      /**
       * Fecha Operacion
       * Format: date
       */
      fecha_operacion: string;
      /** Numero Operacion */
      numero_operacion: string;
      /** Descripcion */
      descripcion: string;
      /**
       * Referencia
       * @description Ordenante u otra referencia.
       */
      referencia?: string | null;
      /**
       * Monto
       * @description Abono, en la moneda de la cuenta.
       */
      monto: number | string;
    };
    /** MovimientoSalida */
    app__schemas__conciliacion__MovimientoSalida: {
      /** Id Movimiento */
      id_movimiento: number;
      /** Id Cuenta Empresa */
      id_cuenta_empresa: number;
      /**
       * Fecha Operacion
       * Format: date
       */
      fecha_operacion: string;
      /** Numero Operacion */
      numero_operacion: string;
      /** Descripcion */
      descripcion: string;
      /** Referencia */
      referencia: string | null;
      /** Monto */
      monto: string;
      /** Id Deposito */
      id_deposito: number | null;
      /**
       * Estado
       * @enum {string}
       */
      estado: "PENDIENTE" | "CONCILIADO" | "OBSERVADO" | "NO_COBRANZA";
      /** Observacion */
      observacion: string | null;
      /**
       * Importado En
       * Format: date-time
       */
      importado_en: string;
      /** Conciliado En */
      conciliado_en: string | null;
    };
    /** ResultadoMovimiento */
    app__schemas__conciliacion__ResultadoMovimiento: {
      /**
       * Fecha Operacion
       * Format: date
       */
      fecha_operacion: string;
      /** Numero Operacion */
      numero_operacion: string;
      /** Monto */
      monto: string;
      /**
       * Resultado
       * @enum {string}
       */
      resultado: "DUPLICADO" | "PENDIENTE" | "CONCILIADO" | "OBSERVADO";
      /** Id Movimiento */
      id_movimiento: number | null;
      /** Id Deposito */
      id_deposito: number | null;
      /** Observacion */
      observacion: string | null;
    };
    /** MovimientoEntrada */
    app__schemas__detraccion__MovimientoEntrada: {
      /** Numero Constancia */
      numero_constancia: string;
      /**
       * Fecha Deposito
       * Format: date
       */
      fecha_deposito: string;
      /** Monto */
      monto: number | string;
      /** Ruc Depositante */
      ruc_depositante?: string | null;
      /** Codigo Bien Servicio */
      codigo_bien_servicio?: string | null;
      /** Periodo Tributario */
      periodo_tributario?: string | null;
      /** Serie Comprobante */
      serie_comprobante?: string | null;
      /** Numero Comprobante */
      numero_comprobante?: number | null;
    };
    /** MovimientoSalida */
    app__schemas__detraccion__MovimientoSalida: {
      /** Id Movimiento */
      id_movimiento: number;
      /** Numero Constancia */
      numero_constancia: string;
      /**
       * Fecha Deposito
       * Format: date
       */
      fecha_deposito: string;
      /** Monto */
      monto: string;
      /** Ruc Depositante */
      ruc_depositante: string | null;
      /** Codigo Bien Servicio */
      codigo_bien_servicio: string | null;
      /** Periodo Tributario */
      periodo_tributario: string | null;
      /** Serie Comprobante */
      serie_comprobante: string | null;
      /** Numero Comprobante */
      numero_comprobante: number | null;
      /** Id Detraccion */
      id_detraccion: number | null;
      /**
       * Estado
       * @enum {string}
       */
      estado: "PENDIENTE" | "CONCILIADO" | "OBSERVADO";
      /** Observacion */
      observacion: string | null;
      /**
       * Importado En
       * Format: date-time
       */
      importado_en: string;
      /** Conciliado En */
      conciliado_en: string | null;
    };
    /** ResultadoMovimiento */
    app__schemas__detraccion__ResultadoMovimiento: {
      /** Numero Constancia */
      numero_constancia: string;
      /**
       * Resultado
       * @enum {string}
       */
      resultado: "DUPLICADO" | "PENDIENTE" | "CONCILIADO" | "OBSERVADO";
      /** Id Movimiento */
      id_movimiento: number | null;
      /** Id Comprobante */
      id_comprobante: number | null;
      /** Observacion */
      observacion: string | null;
    };
  };
  responses: never;
  parameters: never;
  requestBodies: never;
  headers: never;
  pathItems: never;
}
export type AjusteCrear = components['schemas']['AjusteCrear'];
export type AjusteResumen = components['schemas']['AjusteResumen'];
export type AjusteSalida = components['schemas']['AjusteSalida'];
export type AlertasDetraccion = components['schemas']['AlertasDetraccion'];
export type AplicacionEntrada = components['schemas']['AplicacionEntrada'];
export type AplicacionSalida = components['schemas']['AplicacionSalida'];
export type Aplicaciones = components['schemas']['Aplicaciones'];
export type AsignacionPermisos = components['schemas']['AsignacionPermisos'];
export type AsignacionRoles = components['schemas']['AsignacionRoles'];
export type AsociacionCliente = components['schemas']['AsociacionCliente'];
export type BancoSalida = components['schemas']['BancoSalida'];
export type BorradorResumen = components['schemas']['BorradorResumen'];
export type BorradorSalida = components['schemas']['BorradorSalida'];
export type Calculo = components['schemas']['Calculo'];
export type CambioClave = components['schemas']['CambioClave'];
export type Cartera = components['schemas']['Cartera'];
export type ClienteActualizar = components['schemas']['ClienteActualizar'];
export type ClienteCartera = components['schemas']['ClienteCartera'];
export type ClienteCrear = components['schemas']['ClienteCrear'];
export type ClienteDelBorrador = components['schemas']['ClienteDelBorrador'];
export type ClienteDelProyecto = components['schemas']['ClienteDelProyecto'];
export type ClienteDetalle = components['schemas']['ClienteDetalle'];
export type ClienteEnComprobante = components['schemas']['ClienteEnComprobante'];
export type ClienteResumen = components['schemas']['ClienteResumen'];
export type CobranzaDetalle = components['schemas']['CobranzaDetalle'];
export type CobranzaSalida = components['schemas']['CobranzaSalida'];
export type ComprobanteCambios = components['schemas']['ComprobanteCambios'];
export type ComprobanteDetalle = components['schemas']['ComprobanteDetalle'];
export type ComprobanteResumen = components['schemas']['ComprobanteResumen'];
export type ComprobanteVinculado = components['schemas']['ComprobanteVinculado'];
export type ConceptoEnComprobante = components['schemas']['ConceptoEnComprobante'];
export type ConceptoEntrada = components['schemas']['ConceptoEntrada'];
export type ConceptoSalida = components['schemas']['ConceptoSalida'];
export type Conciliacion = components['schemas']['Conciliacion'];
export type ConciliacionManual = components['schemas']['ConciliacionManual'];
export type Constancia = components['schemas']['Constancia'];
export type ContratoActualizar = components['schemas']['ContratoActualizar'];
export type ContratoCrear = components['schemas']['ContratoCrear'];
export type ContratoSalida = components['schemas']['ContratoSalida'];
export type CorreccionDelBorrador = components['schemas']['CorreccionDelBorrador'];
export type CorreccionEntrada = components['schemas']['CorreccionEntrada'];
export type Credenciales = components['schemas']['Credenciales'];
export type CronogramaVigente = components['schemas']['CronogramaVigente'];
export type CuentaEmpresaActualizar = components['schemas']['CuentaEmpresaActualizar'];
export type CuentaEmpresaCrear = components['schemas']['CuentaEmpresaCrear'];
export type CuentaEmpresaSalida = components['schemas']['CuentaEmpresaSalida'];
export type CuotaEnComprobante = components['schemas']['CuotaEnComprobante'];
export type CuotaEntrada = components['schemas']['CuotaEntrada'];
export type CuotaSalida = components['schemas']['CuotaSalida'];
export type DepositoActualizar = components['schemas']['DepositoActualizar'];
export type DepositoCrear = components['schemas']['DepositoCrear'];
export type DepositoDesdeMovimiento = components['schemas']['DepositoDesdeMovimiento'];
export type DepositoDetalle = components['schemas']['DepositoDetalle'];
export type DepositoSalida = components['schemas']['DepositoSalida'];
export type Descarte = components['schemas']['Descarte'];
export type Desconciliacion = components['schemas']['Desconciliacion'];
export type DetalleValidacion = components['schemas']['DetalleValidacion'];
export type DetraccionCalculada = components['schemas']['DetraccionCalculada'];
export type DetraccionEnComprobante = components['schemas']['DetraccionEnComprobante'];
export type DetraccionSalida = components['schemas']['DetraccionSalida'];
export type DireccionActualizar = components['schemas']['DireccionActualizar'];
export type DireccionCrear = components['schemas']['DireccionCrear'];
export type DireccionEnComprobante = components['schemas']['DireccionEnComprobante'];
export type DireccionResumen = components['schemas']['DireccionResumen'];
export type DocumentoContratoActualizar = components['schemas']['DocumentoContratoActualizar'];
export type DocumentoContratoCrear = components['schemas']['DocumentoContratoCrear'];
export type DocumentoContratoSalida = components['schemas']['DocumentoContratoSalida'];
export type Emision = components['schemas']['Emision'];
export type Enlaces = components['schemas']['Enlaces'];
export type EnlacesActualizar = components['schemas']['EnlacesActualizar'];
export type EstadoDeCuenta = components['schemas']['EstadoDeCuenta'];
export type EstadoListo = components['schemas']['EstadoListo'];
export type EstadoSalud = components['schemas']['EstadoSalud'];
export type EventoAuditoria = components['schemas']['EventoAuditoria'];
export type EvidenciaCancelacion = components['schemas']['EvidenciaCancelacion'];
export type Exclusion = components['schemas']['Exclusion'];
export type Experiencia = components['schemas']['Experiencia'];
export type FacturaBorrador = components['schemas']['FacturaBorrador'];
export type FacturaCartera = components['schemas']['FacturaCartera'];
export type FacturaModificada = components['schemas']['FacturaModificada'];
export type FacturaModificadaSalida = components['schemas']['FacturaModificadaSalida'];
export type FacturaPendiente = components['schemas']['FacturaPendiente'];
export type FeriadoCrear = components['schemas']['FeriadoCrear'];
export type FeriadoSalida = components['schemas']['FeriadoSalida'];
export type FilaExperiencia = components['schemas']['FilaExperiencia'];
export type ImportacionExtracto = components['schemas']['ImportacionExtracto'];
export type ImportacionMovimientos = components['schemas']['ImportacionMovimientos'];
export type LineaDelProyecto = components['schemas']['LineaDelProyecto'];
export type LineaServicioActualizar = components['schemas']['LineaServicioActualizar'];
export type LineaServicioCrear = components['schemas']['LineaServicioCrear'];
export type LineaServicioSalida = components['schemas']['LineaServicioSalida'];
export type MesGerencial = components['schemas']['MesGerencial'];
export type MonedaSalida = components['schemas']['MonedaSalida'];
export type MontoNombrado = components['schemas']['MontoNombrado'];
export type Motivo = components['schemas']['Motivo'];
export type MovimientoCuenta = components['schemas']['MovimientoCuenta'];
export type NoUbicada = components['schemas']['NoUbicada'];
export type NotaCreditoBorrador = components['schemas']['NotaCreditoBorrador'];
export type NotaCreditoEnComprobante = components['schemas']['NotaCreditoEnComprobante'];
export type Pagina_AjusteSalida_ = components['schemas']['Pagina_AjusteSalida_'];
export type Pagina_BorradorResumen_ = components['schemas']['Pagina_BorradorResumen_'];
export type Pagina_ClienteResumen_ = components['schemas']['Pagina_ClienteResumen_'];
export type Pagina_CobranzaSalida_ = components['schemas']['Pagina_CobranzaSalida_'];
export type Pagina_ComprobanteResumen_ = components['schemas']['Pagina_ComprobanteResumen_'];
export type Pagina_DepositoSalida_ = components['schemas']['Pagina_DepositoSalida_'];
export type Pagina_DetraccionSalida_ = components['schemas']['Pagina_DetraccionSalida_'];
export type Pagina_EventoAuditoria_ = components['schemas']['Pagina_EventoAuditoria_'];
export type Pagina_ProyectoResumen_ = components['schemas']['Pagina_ProyectoResumen_'];
export type Pagina_UsuarioDetalle_ = components['schemas']['Pagina_UsuarioDetalle_'];
export type ParametroActualizar = components['schemas']['ParametroActualizar'];
export type ParametroSalida = components['schemas']['ParametroSalida'];
export type PerfilUsuario = components['schemas']['PerfilUsuario'];
export type Permiso = components['schemas']['Permiso'];
export type PermisoSalida = components['schemas']['PermisoSalida'];
export type PermisosRol = components['schemas']['PermisosRol'];
export type Plazo = components['schemas']['Plazo'];
export type Problema = components['schemas']['Problema'];
export type ProyectoActualizar = components['schemas']['ProyectoActualizar'];
export type ProyectoCrear = components['schemas']['ProyectoCrear'];
export type ProyectoDetalle = components['schemas']['ProyectoDetalle'];
export type ProyectoEnComprobante = components['schemas']['ProyectoEnComprobante'];
export type ProyectoResumen = components['schemas']['ProyectoResumen'];
export type Reapertura = components['schemas']['Reapertura'];
export type Rechazo = components['schemas']['Rechazo'];
export type Reproceso = components['schemas']['Reproceso'];
export type RestablecimientoClave = components['schemas']['RestablecimientoClave'];
export type ResultadoExtracto = components['schemas']['ResultadoExtracto'];
export type ResultadoImportacion = components['schemas']['ResultadoImportacion'];
export type ResultadoReproceso = components['schemas']['ResultadoReproceso'];
export type ResumenConciliacion = components['schemas']['ResumenConciliacion'];
export type ResumenDetracciones = components['schemas']['ResumenDetracciones'];
export type ResumenEstado = components['schemas']['ResumenEstado'];
export type ResumenGerencial = components['schemas']['ResumenGerencial'];
export type RolCrear = components['schemas']['RolCrear'];
export type RolSalida = components['schemas']['RolSalida'];
export type SerieActualizar = components['schemas']['SerieActualizar'];
export type SerieCrear = components['schemas']['SerieCrear'];
export type SerieSalida = components['schemas']['SerieSalida'];
export type SesionIniciada = components['schemas']['SesionIniciada'];
export type SesionesCerradas = components['schemas']['SesionesCerradas'];
export type TasaCrear = components['schemas']['TasaCrear'];
export type TasaSalida = components['schemas']['TasaSalida'];
export type TipoComprobanteResumen = components['schemas']['TipoComprobanteResumen'];
export type TipoDocumento = components['schemas']['TipoDocumento'];
export type TipoEntregableActualizar = components['schemas']['TipoEntregableActualizar'];
export type TipoEntregableCrear = components['schemas']['TipoEntregableCrear'];
export type TipoEntregableSalida = components['schemas']['TipoEntregableSalida'];
export type TipoNotaCredito = components['schemas']['TipoNotaCredito'];
export type TokenEmitido = components['schemas']['TokenEmitido'];
export type TotalCartera = components['schemas']['TotalCartera'];
export type Totales = components['schemas']['Totales'];
export type Tramos = components['schemas']['Tramos'];
export type UbicacionSalida = components['schemas']['UbicacionSalida'];
export type UbigeoSalida = components['schemas']['UbigeoSalida'];
export type UsuarioActualizar = components['schemas']['UsuarioActualizar'];
export type UsuarioCrear = components['schemas']['UsuarioCrear'];
export type UsuarioDetalle = components['schemas']['UsuarioDetalle'];
export type app__schemas__comun__Pagina_MovimientoSalida___1 = components['schemas']['app__schemas__comun__Pagina_MovimientoSalida___1'];
export type app__schemas__comun__Pagina_MovimientoSalida___2 = components['schemas']['app__schemas__comun__Pagina_MovimientoSalida___2'];
export type app__schemas__conciliacion__MovimientoEntrada = components['schemas']['app__schemas__conciliacion__MovimientoEntrada'];
export type app__schemas__conciliacion__MovimientoSalida = components['schemas']['app__schemas__conciliacion__MovimientoSalida'];
export type app__schemas__conciliacion__ResultadoMovimiento = components['schemas']['app__schemas__conciliacion__ResultadoMovimiento'];
export type app__schemas__detraccion__MovimientoEntrada = components['schemas']['app__schemas__detraccion__MovimientoEntrada'];
export type app__schemas__detraccion__MovimientoSalida = components['schemas']['app__schemas__detraccion__MovimientoSalida'];
export type app__schemas__detraccion__ResultadoMovimiento = components['schemas']['app__schemas__detraccion__ResultadoMovimiento'];
export type $defs = Record<string, never>;
export interface operations {
  vivo_salud_get: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["EstadoSalud"];
        };
      };
    };
  };
  listo_salud_listo_get: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["EstadoListo"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  iniciar_sesion_api_v1_auth_login_post: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["Credenciales"];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["SesionIniciada"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  refrescar_api_v1_auth_refrescar_post: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["TokenEmitido"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  cerrar_sesion_api_v1_auth_logout_post: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      204: {
        headers: {
          [name: string]: unknown;
        };
        content?: never;
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  perfil_api_v1_auth_yo_get: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["PerfilUsuario"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  cambiar_clave_api_v1_auth_cambiar_clave_post: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["CambioClave"];
      };
    };
    responses: {
      /** @description Successful Response */
      204: {
        headers: {
          [name: string]: unknown;
        };
        content?: never;
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  listar_api_v1_usuarios_get: {
    parameters: {
      query?: {
        /** @description Busca en usuario, correo o nombre. */
        texto?: string | null;
        activo?: boolean | null;
        rol?: string | null;
        limite?: number;
        desplazamiento?: number;
      };
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Pagina_UsuarioDetalle_"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  crear_api_v1_usuarios_post: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["UsuarioCrear"];
      };
    };
    responses: {
      /** @description Successful Response */
      201: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["UsuarioDetalle"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  obtener_api_v1_usuarios__id_usuario__get: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id_usuario: number;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["UsuarioDetalle"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  actualizar_api_v1_usuarios__id_usuario__patch: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id_usuario: number;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["UsuarioActualizar"];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["UsuarioDetalle"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  asignar_roles_api_v1_usuarios__id_usuario__roles_put: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id_usuario: number;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["AsignacionRoles"];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["UsuarioDetalle"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  asignar_permisos_api_v1_usuarios__id_usuario__permisos_put: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id_usuario: number;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["AsignacionPermisos"];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["UsuarioDetalle"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  restablecer_clave_api_v1_usuarios__id_usuario__restablecer_clave_post: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id_usuario: number;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["RestablecimientoClave"];
      };
    };
    responses: {
      /** @description Successful Response */
      204: {
        headers: {
          [name: string]: unknown;
        };
        content?: never;
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  desbloquear_api_v1_usuarios__id_usuario__desbloquear_post: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id_usuario: number;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      204: {
        headers: {
          [name: string]: unknown;
        };
        content?: never;
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  cerrar_sesiones_api_v1_usuarios__id_usuario__cerrar_sesiones_post: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id_usuario: number;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["SesionesCerradas"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  listar_permisos_api_v1_permisos_get: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["PermisoSalida"][];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  listar_roles_api_v1_roles_get: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["RolSalida"][];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  crear_rol_api_v1_roles_post: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["RolCrear"];
      };
    };
    responses: {
      /** @description Successful Response */
      201: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["RolSalida"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  obtener_rol_api_v1_roles__codigo__get: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        codigo: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["RolSalida"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  asignar_permisos_rol_api_v1_roles__codigo__permisos_put: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        codigo: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["PermisosRol"];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["RolSalida"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  consultar_api_v1_auditoria_get: {
    parameters: {
      query?: {
        entidad?: string | null;
        id_entidad?: string | null;
        id_usuario?: number | null;
        accion?: string | null;
        /** @description Inclusive (UTC si no tiene zona). */
        desde?: string | null;
        /** @description Exclusive (UTC si no tiene zona). */
        hasta?: string | null;
        limite?: number;
        desplazamiento?: number;
      };
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Pagina_EventoAuditoria_"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  listar_api_v1_clientes_get: {
    parameters: {
      query?: {
        /** @description Busca en razón social y documento. */
        texto?: string | null;
        numero_documento?: string | null;
        activo?: boolean | null;
        limite?: number;
        desplazamiento?: number;
      };
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Pagina_ClienteResumen_"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  crear_api_v1_clientes_post: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["ClienteCrear"];
      };
    };
    responses: {
      /** @description Successful Response */
      201: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ClienteDetalle"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  obtener_api_v1_clientes__id_contratante__get: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id_contratante: number;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ClienteDetalle"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  actualizar_api_v1_clientes__id_contratante__patch: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id_contratante: number;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["ClienteActualizar"];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ClienteDetalle"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  listar_direcciones_api_v1_clientes__id_contratante__direcciones_get: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id_contratante: number;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["DireccionResumen"][];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  agregar_direccion_api_v1_clientes__id_contratante__direcciones_post: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id_contratante: number;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["DireccionCrear"];
      };
    };
    responses: {
      /** @description Successful Response */
      201: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["DireccionResumen"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  actualizar_direccion_api_v1_clientes__id_contratante__direcciones__id_direccion__patch: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id_contratante: number;
        id_direccion: number;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["DireccionActualizar"];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["DireccionResumen"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  listar_api_v1_proyectos_get: {
    parameters: {
      query?: {
        texto?: string | null;
        id_contratante?: number | null;
        id_linea_servicio?: number | null;
        limite?: number;
        desplazamiento?: number;
      };
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Pagina_ProyectoResumen_"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  crear_api_v1_proyectos_post: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["ProyectoCrear"];
      };
    };
    responses: {
      /** @description Successful Response */
      201: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ProyectoDetalle"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  obtener_api_v1_proyectos__id_proyecto__get: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id_proyecto: number;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ProyectoDetalle"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  actualizar_api_v1_proyectos__id_proyecto__patch: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id_proyecto: number;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["ProyectoActualizar"];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ProyectoDetalle"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  asociar_cliente_api_v1_proyectos__id_proyecto__clientes_post: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id_proyecto: number;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["AsociacionCliente"];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ProyectoDetalle"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  desasociar_cliente_api_v1_proyectos__id_proyecto__clientes__id_contratante__delete: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id_proyecto: number;
        id_contratante: number;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ProyectoDetalle"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  crear_contrato_api_v1_proyectos__id_proyecto__contratos_post: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id_proyecto: number;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["ContratoCrear"];
      };
    };
    responses: {
      /** @description Successful Response */
      201: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ContratoSalida"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  obtener_contrato_api_v1_contratos__id_contrato__get: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id_contrato: number;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ContratoSalida"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  actualizar_contrato_api_v1_contratos__id_contrato__patch: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id_contrato: number;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["ContratoActualizar"];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ContratoSalida"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  agregar_documento_api_v1_contratos__id_contrato__documentos_post: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id_contrato: number;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["DocumentoContratoCrear"];
      };
    };
    responses: {
      /** @description Successful Response */
      201: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["DocumentoContratoSalida"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  actualizar_documento_api_v1_contratos__id_contrato__documentos__id_documento__patch: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id_contrato: number;
        id_documento: number;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["DocumentoContratoActualizar"];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["DocumentoContratoSalida"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  listar_api_v1_catalogo_lineas_servicio_get: {
    parameters: {
      query?: {
        incluir_inactivos?: boolean;
      };
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["LineaServicioSalida"][];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  crear_linea_api_v1_catalogo_lineas_servicio_post: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["LineaServicioCrear"];
      };
    };
    responses: {
      /** @description Successful Response */
      201: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["LineaServicioSalida"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  actualizar_linea_api_v1_catalogo_lineas_servicio__id_linea_servicio__patch: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id_linea_servicio: number;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["LineaServicioActualizar"];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["LineaServicioSalida"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  crear_entregable_api_v1_catalogo_lineas_servicio__id_linea_servicio__entregables_post: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id_linea_servicio: number;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["TipoEntregableCrear"];
      };
    };
    responses: {
      /** @description Successful Response */
      201: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["TipoEntregableSalida"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  actualizar_entregable_api_v1_catalogo_entregables__id_tipo_entregable__patch: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id_tipo_entregable: number;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["TipoEntregableActualizar"];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["TipoEntregableSalida"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  listar_parametros_api_v1_parametros_get: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ParametroSalida"][];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  actualizar_parametro_api_v1_parametros__codigo__put: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        codigo: string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["ParametroActualizar"];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ParametroSalida"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  listar_tasas_api_v1_tasas_get: {
    parameters: {
      query?: {
        tributo?: ("IGV" | "DETRACCION") | null;
        codigo?: string | null;
      };
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["TasaSalida"][];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  programar_tasa_api_v1_tasas_post: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["TasaCrear"];
      };
    };
    responses: {
      /** @description Successful Response */
      201: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["TasaSalida"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  tasa_vigente_api_v1_tasas_vigente_get: {
    parameters: {
      query: {
        tributo: "IGV" | "DETRACCION";
        codigo: string;
        /** @description Fecha de emisión del comprobante. */
        fecha: string;
      };
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["TasaSalida"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  listar_series_api_v1_series_get: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["SerieSalida"][];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  crear_serie_api_v1_series_post: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["SerieCrear"];
      };
    };
    responses: {
      /** @description Successful Response */
      201: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["SerieSalida"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  actualizar_serie_api_v1_series__id_serie__patch: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id_serie: number;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["SerieActualizar"];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["SerieSalida"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  listar_feriados_api_v1_feriados_get: {
    parameters: {
      query?: {
        anio?: number | null;
      };
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["FeriadoSalida"][];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  crear_feriado_api_v1_feriados_post: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["FeriadoCrear"];
      };
    };
    responses: {
      /** @description Successful Response */
      201: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["FeriadoSalida"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  eliminar_feriado_api_v1_feriados__fecha__delete: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        fecha: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      204: {
        headers: {
          [name: string]: unknown;
        };
        content?: never;
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  listar_api_v1_cuentas_empresa_get: {
    parameters: {
      query?: {
        incluir_inactivas?: boolean;
      };
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["CuentaEmpresaSalida"][];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  crear_api_v1_cuentas_empresa_post: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["CuentaEmpresaCrear"];
      };
    };
    responses: {
      /** @description Successful Response */
      201: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["CuentaEmpresaSalida"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  actualizar_api_v1_cuentas_empresa__id_cuenta_empresa__patch: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id_cuenta_empresa: number;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["CuentaEmpresaActualizar"];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["CuentaEmpresaSalida"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  listar_bancos_api_v1_bancos_get: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["BancoSalida"][];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  listar_monedas_api_v1_monedas_get: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["MonedaSalida"][];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  buscar_ubigeos_api_v1_ubigeos_get: {
    parameters: {
      query?: {
        /** @description Departamento, provincia o distrito. */
        texto?: string | null;
        /** @description Prefijo de código (2, 4 o 6 dígitos). */
        codigo?: string | null;
        limite?: number;
      };
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["UbigeoSalida"][];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  listar_api_v1_borradores_get: {
    parameters: {
      query?: {
        estado?: ("BORRADOR" | "EMITIDO" | "DESCARTADO") | null;
        tipo?: ("FACTURA" | "NOTA_CREDITO") | null;
        id_contratante?: number | null;
        limite?: number;
        desplazamiento?: number;
      };
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Pagina_BorradorResumen_"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  crear_api_v1_borradores_post: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["FacturaBorrador"] | components["schemas"]["NotaCreditoBorrador"];
      };
    };
    responses: {
      /** @description Successful Response */
      201: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["BorradorSalida"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  corregir_api_v1_borradores_correcciones_post: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["CorreccionEntrada"];
      };
    };
    responses: {
      /** @description Successful Response */
      201: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["BorradorSalida"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  obtener_api_v1_borradores__id_borrador__get: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id_borrador: number;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["BorradorSalida"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  reemplazar_api_v1_borradores__id_borrador__put: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id_borrador: number;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["FacturaBorrador"] | components["schemas"]["NotaCreditoBorrador"];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["BorradorSalida"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  descartar_api_v1_borradores__id_borrador__descartar_post: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id_borrador: number;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["Descarte"];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["BorradorSalida"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  emitir_api_v1_borradores__id_borrador__emitir_post: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id_borrador: number;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["Emision"];
      };
    };
    responses: {
      /** @description Successful Response */
      201: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ComprobanteDetalle"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  listar_api_v1_comprobantes_get: {
    parameters: {
      query?: {
        tipo?: ("01" | "07") | null;
        id_contratante?: number | null;
        id_proyecto?: number | null;
        /** @description Facturas vinculadas a este contrato o adenda. */
        id_contrato?: number | null;
        /** @description Fecha de emisión inicial. */
        desde?: string | null;
        /** @description Fecha de emisión final (inclusive). */
        hasta?: string | null;
        correlativo?: number | null;
        limite?: number;
        desplazamiento?: number;
      };
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Pagina_ComprobanteResumen_"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  tipos_api_v1_comprobantes_tipos_get: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["TipoComprobanteResumen"][];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  obtener_api_v1_comprobantes__id_comprobante__get: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id_comprobante: number;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ComprobanteDetalle"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  actualizar_api_v1_comprobantes__id_comprobante__patch: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id_comprobante: number;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["ComprobanteCambios"];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ComprobanteDetalle"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  registrar_enlaces_api_v1_comprobantes__id_comprobante__enlaces_patch: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id_comprobante: number;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["EnlacesActualizar"];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ComprobanteDetalle"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  eliminar_api_v1_comprobantes__id_comprobante__eliminar_post: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id_comprobante: number;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["Motivo"];
      };
    };
    responses: {
      /** @description Successful Response */
      204: {
        headers: {
          [name: string]: unknown;
        };
        content?: never;
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  listar_api_v1_detracciones_get: {
    parameters: {
      query?: {
        estado?: ("PENDIENTE" | "REGISTRADA" | "NO_UBICADA" | "NO_APLICA") | null;
        id_contratante?: number | null;
        /** @description Emisión de la factura desde. */
        desde?: string | null;
        /** @description Emisión de la factura hasta. */
        hasta?: string | null;
        limite?: number;
        desplazamiento?: number;
      };
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Pagina_DetraccionSalida_"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  resumen_api_v1_detracciones_resumen_get: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ResumenDetracciones"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  vencimientos_api_v1_detracciones_vencimientos_get: {
    parameters: {
      query?: {
        solo_vencidas?: boolean;
        /** @description Vencen hasta esta fecha. */
        vencen_hasta?: string | null;
        obligado?: string | null;
        limite?: number;
        desplazamiento?: number;
      };
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Pagina_DetraccionSalida_"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  listar_movimientos_api_v1_detracciones_movimientos_get: {
    parameters: {
      query?: {
        estado?: ("PENDIENTE" | "CONCILIADO" | "OBSERVADO") | null;
        limite?: number;
        desplazamiento?: number;
      };
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["app__schemas__comun__Pagina_MovimientoSalida___1"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  importar_movimientos_api_v1_detracciones_movimientos_post: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["ImportacionMovimientos"];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ResultadoImportacion"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  conciliar_api_v1_detracciones_movimientos__id_movimiento__conciliar_post: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id_movimiento: number;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["Conciliacion"];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["app__schemas__detraccion__MovimientoSalida"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  desconciliar_api_v1_detracciones_movimientos__id_movimiento__desconciliar_post: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id_movimiento: number;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["Desconciliacion"];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["app__schemas__detraccion__MovimientoSalida"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  obtener_api_v1_detracciones__id_comprobante__get: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        /** @description Factura a la que corresponde. */
        id_comprobante: number;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["DetraccionSalida"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  registrar_constancia_api_v1_detracciones__id_comprobante__constancia_post: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        /** @description Factura a la que corresponde. */
        id_comprobante: number;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["Constancia"];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["DetraccionSalida"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  marcar_no_ubicada_api_v1_detracciones__id_comprobante__no_ubicada_post: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        /** @description Factura a la que corresponde. */
        id_comprobante: number;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["NoUbicada"];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["DetraccionSalida"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  listar_depositos_api_v1_cobranzas_depositos_get: {
    parameters: {
      query?: {
        id_cuenta_empresa?: number | null;
        id_banco?: number | null;
        /** @description Con pagos aplicados a facturas del cliente. */
        id_contratante?: number | null;
        /** @description Fecha de abono desde. */
        desde?: string | null;
        /** @description Fecha de abono hasta. */
        hasta?: string | null;
        estado?: ("VIGENTE" | "ANULADO") | null;
        aplicacion?: ("SIN_APLICAR" | "PARCIAL" | "APLICADO") | null;
        conciliado?: boolean | null;
        numero_operacion?: string | null;
        limite?: number;
        desplazamiento?: number;
      };
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Pagina_DepositoSalida_"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  registrar_deposito_api_v1_cobranzas_depositos_post: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["DepositoCrear"];
      };
    };
    responses: {
      /** @description Successful Response */
      201: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["DepositoDetalle"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  obtener_deposito_api_v1_cobranzas_depositos__id_deposito__get: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id_deposito: number;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["DepositoDetalle"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  actualizar_deposito_api_v1_cobranzas_depositos__id_deposito__patch: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id_deposito: number;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["DepositoActualizar"];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["DepositoDetalle"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  anular_deposito_api_v1_cobranzas_depositos__id_deposito__anular_post: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id_deposito: number;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["Motivo"];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["DepositoDetalle"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  aplicar_api_v1_cobranzas_depositos__id_deposito__aplicaciones_post: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id_deposito: number;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["Aplicaciones"];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["DepositoDetalle"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  revertir_aplicacion_api_v1_cobranzas_aplicaciones__id_aplicacion__revertir_post: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id_aplicacion: number;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["Motivo"];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["CobranzaDetalle"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  listar_facturas_api_v1_cobranzas_facturas_get: {
    parameters: {
      query?: {
        id_contratante?: number | null;
        moneda?: string | null;
        estado?: ("SIN_PAGO" | "PARCIAL" | "PAGADA" | "SOBREPAGADA" | "ANULADA") | null;
        /** @description true: saldo distinto de cero (por cobrar o de más). */
        con_saldo?: boolean | null;
        /** @description Emisión desde. */
        desde?: string | null;
        /** @description Emisión hasta. */
        hasta?: string | null;
        limite?: number;
        desplazamiento?: number;
      };
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Pagina_CobranzaSalida_"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  obtener_factura_api_v1_cobranzas_facturas__id_comprobante__get: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id_comprobante: number;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["CobranzaDetalle"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  listar_api_v1_cobranzas_ajustes_get: {
    parameters: {
      query?: {
        /** @description PENDIENTE: bandeja de aprobación. */
        estado?: ("PENDIENTE" | "APROBADA" | "RECHAZADA" | "ANULADA") | null;
        tipo?: ("REDONDEO" | "COMISION_BANCARIA" | "DIFERENCIA_CAMBIO" | "PENALIDAD" | "COMPENSACION" | "LIQUIDACION" | "OTRO") | null;
        id_comprobante?: number | null;
        id_contratante?: number | null;
        desde?: string | null;
        hasta?: string | null;
        limite?: number;
        desplazamiento?: number;
      };
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Pagina_AjusteSalida_"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  solicitar_api_v1_cobranzas_ajustes_post: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["AjusteCrear"];
      };
    };
    responses: {
      /** @description Successful Response */
      201: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["AjusteSalida"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  obtener_api_v1_cobranzas_ajustes__id_ajuste__get: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id_ajuste: number;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["AjusteSalida"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  aprobar_api_v1_cobranzas_ajustes__id_ajuste__aprobar_post: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id_ajuste: number;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["AjusteSalida"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  rechazar_api_v1_cobranzas_ajustes__id_ajuste__rechazar_post: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id_ajuste: number;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["Rechazo"];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["AjusteSalida"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  anular_api_v1_cobranzas_ajustes__id_ajuste__anular_post: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id_ajuste: number;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["Rechazo"];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["AjusteSalida"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  listar_api_v1_cobranzas_movimientos_get: {
    parameters: {
      query?: {
        id_cuenta_empresa?: number | null;
        estado?: ("PENDIENTE" | "CONCILIADO" | "OBSERVADO" | "NO_COBRANZA") | null;
        desde?: string | null;
        hasta?: string | null;
        limite?: number;
        desplazamiento?: number;
      };
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["app__schemas__comun__Pagina_MovimientoSalida___2"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  importar_api_v1_cobranzas_movimientos_post: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["ImportacionExtracto"];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ResultadoExtracto"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  reprocesar_api_v1_cobranzas_movimientos_reprocesar_post: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["Reproceso"];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ResultadoReproceso"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  conciliar_api_v1_cobranzas_movimientos__id_movimiento__conciliar_post: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id_movimiento: number;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["ConciliacionManual"];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["app__schemas__conciliacion__MovimientoSalida"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  registrar_deposito_api_v1_cobranzas_movimientos__id_movimiento__registrar_deposito_post: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id_movimiento: number;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["DepositoDesdeMovimiento"];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["app__schemas__conciliacion__MovimientoSalida"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Conflict */
      409: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  excluir_api_v1_cobranzas_movimientos__id_movimiento__excluir_post: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id_movimiento: number;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["Exclusion"];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["app__schemas__conciliacion__MovimientoSalida"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  reabrir_api_v1_cobranzas_movimientos__id_movimiento__reabrir_post: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        id_movimiento: number;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["Reapertura"];
      };
    };
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["app__schemas__conciliacion__MovimientoSalida"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  resumen_api_v1_cobranzas_conciliacion_get: {
    parameters: {
      query: {
        id_cuenta_empresa: number;
        desde: string;
        hasta: string;
      };
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description Successful Response */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ResumenConciliacion"];
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  cuentas_por_cobrar_api_v1_reportes_cuentas_por_cobrar_get: {
    parameters: {
      query?: {
        /** @description Por defecto, hoy. */
        corte?: string | null;
        id_contratante?: number | null;
        moneda?: string | null;
        /** @description Solo para Excel y PDF. */
        agrupar?: "CLIENTE" | "FACTURA";
        /** @description json, xlsx (Excel) o pdf. */
        formato?: "json" | "xlsx" | "pdf";
      };
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description JSON, o el archivo si se pidió formato xlsx o pdf. */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Cartera"];
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": unknown;
          "application/pdf": unknown;
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  estado_de_cuenta_api_v1_reportes_estado_de_cuenta_get: {
    parameters: {
      query: {
        id_contratante: number;
        moneda?: string;
        /** @description Por defecto, el 1 de enero. */
        desde?: string | null;
        /** @description Por defecto, hoy. */
        hasta?: string | null;
        /** @description json, xlsx (Excel) o pdf. */
        formato?: "json" | "xlsx" | "pdf";
      };
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description JSON, o el archivo si se pidió formato xlsx o pdf. */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["EstadoDeCuenta"];
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": unknown;
          "application/pdf": unknown;
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Not Found */
      404: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  reporte_de_experiencia_api_v1_reportes_experiencia_get: {
    parameters: {
      query?: {
        /** @description Emisión desde. Por defecto, quince años atrás. */
        desde?: string | null;
        /** @description Emisión hasta. Por defecto, hoy. */
        hasta?: string | null;
        id_linea_servicio?: number | null;
        id_tipo_entregable?: number | null;
        id_contratante?: number | null;
        solo_canceladas?: boolean;
        orden?: "FECHA" | "MONTO";
        /** @description Por ejemplo, 20 (máximo que evalúan las bases). */
        limite?: number | null;
        /** @description json, xlsx (Excel) o pdf. */
        formato?: "json" | "xlsx" | "pdf";
      };
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description JSON, o el archivo si se pidió formato xlsx o pdf. */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["Experiencia"];
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": unknown;
          "application/pdf": unknown;
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
  resumen_gerencial_api_v1_reportes_resumen_gerencial_get: {
    parameters: {
      query?: {
        /** @description Por defecto, el actual. */
        anio?: number | null;
        /** @description json, xlsx (Excel) o pdf. */
        formato?: "json" | "xlsx" | "pdf";
      };
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description JSON, o el archivo si se pidió formato xlsx o pdf. */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/json": components["schemas"]["ResumenGerencial"];
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": unknown;
          "application/pdf": unknown;
        };
      };
      /** @description Unauthorized */
      401: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Forbidden */
      403: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Unprocessable Content */
      422: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
      /** @description Service Unavailable */
      503: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          "application/problem+json": unknown;
          "application/json": components["schemas"]["Problema"];
        };
      };
    };
  };
}
