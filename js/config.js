/* ===========================================================================
 * PARADISE · Configuración común de las páginas web
 * ===========================================================================
 *
 * QUÉ ES
 * ------
 * Las direcciones de los dos servicios del proyecto. Antes estaban escritas
 * dentro de cada .html, así que cambiar de servicio obligaba a editar cuatro
 * archivos y olvidarse de uno era cuestión de tiempo. Aquí están una vez.
 *
 *     API    api-v03l.onrender.com       el backend (FastAPI, repo `api`)
 *     WEB    paradise-go1a.onrender.com  estas mismas páginas (repo `html-paradise`)
 *
 * CÓMO SE USA
 * -----------
 * En cada página, ANTES del <script> que la hace funcionar:
 *
 *     <script src="js/config.js"></script>
 *
 * y dentro del script:
 *
 *     const API_URL   = PARADISE.API_URL;
 *     const URL_LOGIN = PARADISE.URL_LOGIN;
 *
 * EN LOCAL NO HACE FALTA TOCAR NADA
 * ---------------------------------
 * `URL_LOGIN` se calcula a partir de la página que se está viendo. Si abres
 * turnos.html desde tu PC, «cerrar sesión» te devuelve a TU index.html, no al
 * de producción. Antes esa URL estaba fija y probar en local te echaba al
 * servidor de verdad a mitad de prueba.
 *
 * Para apuntar a una API local mientras desarrollas, basta con añadir
 * `?api=http://localhost:8000` a la dirección de la página: queda guardado
 * para esa pestaña (sessionStorage) y no afecta a nadie más.
 */

(function () {
    'use strict';

    var API_PRODUCCION = "https://api-v03l.onrender.com";

    // La raíz de donde salió esta página: sirve para volver al login sin
    // escribir el dominio a mano.
    function raizDelSitio() {
        var ruta = window.location.pathname.replace(/\/[^\/]*$/, '/');
        return window.location.origin + ruta;
    }

    // Permite probar contra otra API sin tocar el código ni subir nada.
    function apiElegida() {
        try {
            var parametro = new URLSearchParams(window.location.search).get('api');
            if (parametro) {
                sessionStorage.setItem('paradise_api', parametro);
                return parametro;
            }
            return sessionStorage.getItem('paradise_api') || API_PRODUCCION;
        } catch (error) {
            return API_PRODUCCION;      // navegador sin sessionStorage
        }
    }

    var api = apiElegida();

    window.PARADISE = {
        API_URL: api,
        URL_LOGIN: raizDelSitio(),
        ES_PRODUCCION: api === API_PRODUCCION,

        /* Atajo para las llamadas: PARADISE.url('/api/semana', true)
         * El segundo parámetro añade el ?t=… que evita la caché del navegador,
         * que es lo que ya se hacía a mano en cada fetch. */
        url: function (ruta, sinCache) {
            var completa = api + ruta;
            if (!sinCache) return completa;
            return completa + (ruta.indexOf('?') >= 0 ? '&' : '?') + 't=' + Date.now();
        }
    };

    if (!window.PARADISE.ES_PRODUCCION) {
        console.warn('PARADISE: usando API de pruebas →', api);
    }

    /* ------------------------------------------------ LA SESIÓN NO SE PIERDE
     * El token vive en localStorage, pero el teléfono puede vaciarlo sin
     * avisar: el navegador lo borra cuando le falta espacio, Safari limpia lo
     * que guardan las páginas, algunos navegadores borran «datos del sitio»
     * al cerrarse... y la persona vuelve a ver el login aunque la sesión siga
     * viva en la API. Por eso se guarda una copia en una cookie de 400 días
     * (lo máximo que aceptan los navegadores) que se renueva en cada visita,
     * y si localStorage aparece vacío se rellena desde ahí antes de que la
     * página lo lea. Este archivo va el primero en todas las páginas.
     *
     * Para cerrar sesión hay que usar PARADISE.olvidar(...): si solo se borra
     * localStorage, la cookie la devolvería en la página siguiente. */
    var CLAVES_SESION = ['token_sesion', 'modelo_actual', 'jornada_actual', 'token_personal'];
    var PREFIJO_COOKIE = 'pdz_';
    var SEGUNDOS_COOKIE = 400 * 24 * 60 * 60;

    function leerCookie(nombre) {
        var partes = document.cookie ? document.cookie.split('; ') : [];
        for (var i = 0; i < partes.length; i++) {
            var igual = partes[i].indexOf('=');
            if (partes[i].slice(0, igual) === nombre) {
                try { return decodeURIComponent(partes[i].slice(igual + 1)); } catch (e) { return ''; }
            }
        }
        return '';
    }

    function escribirCookie(nombre, valor, segundos) {
        var seguro = window.location.protocol === 'https:' ? '; Secure' : '';
        document.cookie = nombre + '=' + encodeURIComponent(valor) + '; Max-Age=' + segundos +
            '; Path=/; SameSite=Strict' + seguro;
    }

    try {
        CLAVES_SESION.forEach(function (clave) {
            var guardado = localStorage.getItem(clave);
            var copia = leerCookie(PREFIJO_COOKIE + clave);
            if (guardado) escribirCookie(PREFIJO_COOKIE + clave, guardado, SEGUNDOS_COOKIE);
            else if (copia) localStorage.setItem(clave, copia);
        });
    } catch (error) { /* sin almacenamiento: no hay nada que copiar */ }

    // Que el navegador no vacíe este sitio por falta de espacio. En una app
    // instalada Chrome lo concede sin preguntar; si no, no pasa nada.
    try {
        if (navigator.storage && navigator.storage.persist) {
            navigator.storage.persisted().then(function (ya) {
                if (!ya) navigator.storage.persist();
            }).catch(function () { /* da igual */ });
        }
    } catch (error) { /* da igual */ }

    /* ------------------------------------- LO DE CADA MODELO, POR MODELO
     * (2026-12-10) En un teléfono compartido, al cerrar sesión y entrar otra
     * modelo se quedaban la foto, la portada, los colores y las estadísticas
     * de la anterior. Estas claves son de la modelo que entró: al SALIR se
     * guardan aparte con su cédula («pdz_perfil_<cédula>») y se quitan; al
     * ENTRAR se devuelven las suyas, si este teléfono ya las tenía. Así cada
     * una ve su foto, su portada y su tema, y nadie ve los de otra. La portada
     * y el tema además viven en la API (personalizacion.py): esto es la copia. */
    var CLAVES_MODELO = ['pdz_foto_perfil', 'pdz_foto_dia', 'pdz_foto_hd', 'pdz_portada', 'pdz_tema',
        'pdz_stats_usd_2', 'pdz_nohe_activo', 'pdz_aviso_clave_cerrado', 'chat_visto_hasta',
        'avisos_vistos', 'nohe_aviso_visto', 'pdz_pers_sync', 'pdz_bot_nohe_borrador'];
    var CLAVE_DUENA = 'pdz_duena';

    function duenaActual() {
        try {
            var d = localStorage.getItem(CLAVE_DUENA);
            if (d) return d;
            // Sesiones de antes de este cambio: no hay cédula, se usa el nombre.
            var n = (localStorage.getItem('modelo_actual') || '').trim();
            return n ? 'n:' + n : '';
        } catch (e) { return ''; }
    }

    /* true si esa portada (texto JSON) ya está guardada en la API: trae `v`. */
    function enLaCuenta(texto) {
        try { return Number((JSON.parse(texto || 'null') || {}).v || 0) > 0; } catch (e) { return false; }
    }

    /* Guarda la portada en este teléfono. Si no cabe, suelta las portadas que
       otras modelos dejaron apartadas aquí (están en su cuenta) y reintenta.
       Lanza el error si ni así cabe. */
    window.PARADISE.guardarPortada = function (portada) {
        var texto = JSON.stringify(portada || {});
        try { localStorage.setItem('pdz_portada', texto); return; } catch (e) { /* sin espacio */ }
        Object.keys(localStorage).forEach(function (k) {
            if (k.indexOf('pdz_perfil_') !== 0) return;
            try {
                var copia = JSON.parse(localStorage.getItem(k) || '{}');
                if (!enLaCuenta(copia.pdz_portada)) return;
                delete copia.pdz_portada;
                localStorage.setItem(k, JSON.stringify(copia));
            } catch (e) { /* esa se queda como está */ }
        });
        localStorage.setItem('pdz_portada', texto);
    };

    function apartar(duena) {
        var copia = {};
        CLAVES_MODELO.forEach(function (k) {
            try { var v = localStorage.getItem(k); if (v !== null) copia[k] = v; } catch (e) { /* nada */ }
        });
        CLAVES_MODELO.forEach(function (k) { try { localStorage.removeItem(k); } catch (e) { /* nada */ } });
        try { localStorage.removeItem(CLAVE_DUENA); } catch (e) { /* nada */ }
        // La portada en alta resolución pesa: si ya está en su cuenta no se aparta,
        // vuelve sola de la API al entrar (2026-12-26).
        if (enLaCuenta(copia.pdz_portada)) delete copia.pdz_portada;
        if (!duena || !Object.keys(copia).length) return;
        var clave = 'pdz_perfil_' + duena;
        try { localStorage.setItem(clave, JSON.stringify(copia)); return; } catch (e) { /* sin espacio */ }
        // Sin espacio: sin la portada (lo más pesado); la foto vuelve sola de la API.
        delete copia.pdz_portada; delete copia.pdz_foto_perfil; delete copia.pdz_foto_dia;
        try { localStorage.setItem(clave, JSON.stringify(copia)); } catch (e) { /* se pierde, da igual */ }
    }

    /* Al salir: guarda aparte lo de la modelo que estaba y deja el teléfono limpio. */
    window.PARADISE.apartarModelo = function () { apartar(duenaActual()); };

    /* Al entrar: si es otra modelo, aparta lo de la anterior y trae lo suyo. */
    window.PARADISE.entrarModelo = function (cedula, nombre) {
        var id = String(cedula || '').replace(/\D/g, '') || String(cedula || '').trim();
        if (!id) return;
        var porNombre = nombre ? 'n:' + String(nombre).trim() : '';
        var antes = duenaActual();
        if (antes !== id && antes !== porNombre) {
            apartar(antes);
            [id, porNombre].some(function (d) {
                if (!d) return false;
                var guardado = null;
                try { guardado = JSON.parse(localStorage.getItem('pdz_perfil_' + d) || 'null'); } catch (e) { guardado = null; }
                if (!guardado) return false;
                Object.keys(guardado).forEach(function (k) {
                    if (CLAVES_MODELO.indexOf(k) >= 0) { try { localStorage.setItem(k, guardado[k]); } catch (e) { /* nada */ } }
                });
                try { localStorage.removeItem('pdz_perfil_' + d); } catch (e) { /* nada */ }
                return true;
            });
        }
        try { localStorage.setItem(CLAVE_DUENA, id); } catch (e) { /* nada */ }
    };

    /* Borra estas claves de localStorage Y de la copia. Para salir. */
    window.PARADISE.olvidar = function () {
        for (var i = 0; i < arguments.length; i++) {
            var clave = arguments[i];
            try { localStorage.removeItem(clave); } catch (e) { /* da igual */ }
            if (CLAVES_SESION.indexOf(clave) >= 0) escribirCookie(PREFIJO_COOKIE + clave, '', 0);
        }
    };
})();
