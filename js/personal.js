/* ===========================================================================
 * PARADISE · Lo común de la web del personal administrativo
 * ===========================================================================
 *
 * Cada página personal_*.html hace:
 *
 *     <script src="js/config.js"></script>
 *     <script src="js/personal.js"></script>
 *     Personal.iniciar('chat').then((yo) => { ...la página... });
 *
 * y esto pone la cabecera fija del diseño negro y dorado (☰ menú, iniciales,
 * logo con nombre y roles, 🔔 campana de tareas y ⚙ ajustes con «Cerrar
 * sesión»), la barra de iconos de abajo (solo con los módulos que su rol y su
 * jornada le permiten), «‹ Inicio» junto al título y la hoja de tareas. Es el
 * mismo aspecto de la web de modelos (js/barra_modelo.js); los estilos `bm-`
 * están al final de css/personal.css.
 *
 * LA SESIÓN
 * ---------
 * `token_personal`, aparte del `token_sesion` de las modelos: en un mismo
 * teléfono pueden convivir las dos sin pisarse. Quién es y qué puede hacer
 * lo decide la API en cada petición; lo que se guarda aquí es solo para
 * pintar la barra sin esperar.
 *
 * LA CAMPANA
 * ----------
 * Cada 30 s, solo con la página a la vista, se pregunta por las tareas
 * abiertas. Si hay alguna nueva suena un pitido corto y se enciende el globo.
 * Solo CEO y Gerencia ven «Asignar»: la API lo vuelve a comprobar.
 *
 * Los TICKET CEO de las modelos llegan aquí como una tarea más (al CEO), con
 * «🎫 Ticket de …», sus videos y PDF, y «💬 Responder» en lugar de «Hecha».
 * El aviso del teléfono abre la campana con personal_panel.html?tareas=1.
 *
 * LA CONVERSACIÓN DE CADA TAREA  (api/tareas_conversacion.py)
 * -----------------------------------------------------------
 * «💬 Conversación» abre, encima de la campana, los mensajes entre quien
 * recibió la tarea y quien la asignó: texto y un archivo por mensaje (foto,
 * video, PDF, Excel…), que van a Drive. Se leen de 20 en 20 («Ver
 * anteriores») y, con la conversación abierta, cada 8 s se piden los nuevos.
 * Quien la asignó tiene «🔒 Cerrar tarea»: cerrada ya no se retoma y queda
 * en solo lectura. Lo que le contestan a quien asigna llega en `respuestas`
 * de /tareas y también enciende el globo de la campana. El aviso del
 * teléfono abre la conversación con ?tareas=1&tarea=ID.
 *
 * ORDEN Y FILTRO  (Leonardo, 2026-10-08)
 * --------------------------------------
 * En «Para mí» y en «Enviadas»: arriba las pendientes, luego las en curso y
 * al fondo las hechas y las cerradas (la API ya las manda en ese orden). Un
 * filtro encima: Todas · Pendientes · En curso · Hechas · Cerradas. Las
 * cerradas de «Para mí» no vienen en la campana: se piden aparte
 * (/tareas/historial) solo al verlas, de 20 en 20 con «Mostrar más».
 *
 * «NO REALIZADA» Y FILTRO POR PERSONA  (Leonardo, 2026-10-08)
 * -----------------------------------------------------------
 * Quien asignó una tarea la puede marcar «⛔ No realizada» (no se hizo en el
 * plazo): es final, como cerrarla, y tiene su propio filtro. En «Enviadas»,
 * a la derecha de los filtros, un desplegable deja ver las de una persona.
 *
 * SIN «TODAS» Y CAMPANA POR PENDIENTES  (Leonardo, 2026-10-11)
 * ------------------------------------------------------------
 * Las pestañas son Pendientes (la de entrada), En curso, Hechas, Cerradas y
 * No realizadas, para quien recibe y para quien asigna. Al pulsar «En curso»
 * o «Hecha» la tarea se va a esa pestaña y la campana se mueve con ella. La
 * campana cuenta las pendientes y las que tienen algo nuevo de quien la
 * asignó (se apaga al abrir la conversación). Cerrada, no realizada o
 * cancelada ya no tiene conversación.
 *
 * «👥 TODO EL PERSONAL» Y RESUMEN  (Leonardo, 2026-10-11; api/tareas_grupales.py)
 * -------------------------------------------------------------------------
 * Al asignar se puede elegir «👥 Todo el personal» (menos CEO, Gerencia y
 * Fotografía). La primera persona que pulsa «En curso» la toma: a las demás
 * les sale en curso con «La está haciendo X», sin botones ni conversación.
 * Quien la toma es el único que la sigue viendo: a los demás les desaparece
 * (2026-11-01). «🗓 Semana» deja tareas programadas para un día (pintarSemana).
 * En «Enviadas», «📊 Por persona» enseña cuántas hizo y cuántas no realizó
 * cada uno (este mes, el pasado o todo); tocar a alguien filtra sus tareas.
 *
 * RECORDATORIO A LAS 24 HORAS  (Leonardo, 2026-10-12; api/tareas_recordatorio.py)
 * ------------------------------------------------------------------------
 * Una tarea pendiente hace más de 24 horas sale con «⏰ +24 h». Al entrar a
 * la web, si la persona está en su turno (nunca en su día de descanso), una
 * ventana le recuerda cuáles tiene, con «Ver tareas». Sale una vez cada vez
 * que abre la web (sessionStorage), no en cada cambio de página.
 *
 * PLAZO LÍMITE DE ENTREGA  (ticket del CEO, 2026-11-29; api/tareas_plazo.py)
 * --------------------------------------------------------------------------
 * Al asignar o programar se elige el plazo (48 h por defecto). La tarjeta
 * enseña «⏳ Entrega …». Si vence sin hacerse, la api la pasa sola a «no
 * realizada» y aquí sale el aviso grande (avisarNoRealizadas) hasta que la
 * persona pulsa «Entendido».
 *
 * EL DESCANSO DE LA SEMANA  (Leonardo, 2026-10-11; api/cronograma.py)
 * -------------------------------------------------------------------
 * De miércoles a viernes 11:59 pm, a Julian, Leonardo, Alexander y Mayra la
 * campana les enseña arriba de «Para mí» los días de la semana siguiente para
 * elegir su descanso. Mientras no elijan suma uno al globo. Viaja en
 * `descanso` de /tareas; la malla está en personal_cronograma.html.
 *
 * LAS ACTIVIDADES DEL CRONOGRAMA  (api/actividades.py)
 * ----------------------------------------------------
 * Capacitaciones de managers, capacitaciones a modelos y reuniones generales
 * llegan a la campana al programarlas y otra vez 15 minutos antes. Una
 * actividad personal solo llega si CEO o Gerencia la corrieron. Abrir la
 * campana las da por vistas. Viajan en `actividades` de /tareas; el INICIO
 * las escucha con el evento `personal:actividades`.
 *
 * ACTUALIZA TUS DATOS  (Leonardo, 2026-10-13; api/datos_personal.py)
 * -----------------------------------------------------------------
 * A quien le falte nombre, apellido, teléfono o un correo @gmail.com, la
 * campana le pone arriba de «Para mí» la tarjeta «📝 Actualiza tus datos»
 * y le suma uno al globo hasta que los guarde. Viaja en `mis_datos` de /tareas.
 */

(function () {
'use strict';

const API = PARADISE.API_URL;
const CLAVE_TOKEN = 'token_personal';
const CLAVE_FICHA = 'ficha_personal';
const CADA_MS_TAREAS = 60000;        // eran 30 s (lecturas de Firestore, 2026-10-29)
const TOPE_IMAGEN = 880000;          // base64; la API acepta 900 000
const MAX_IMAGENES = 6;
const FILTROS_TAREA = [
    { id: 'pendientes', texto: 'Pendientes', estados: ['pendiente'] },
    { id: 'en_curso', texto: 'En curso', estados: ['en curso'] },
    { id: 'hechas', texto: 'Hechas', estados: ['hecha'] },
    { id: 'cerradas', texto: 'Cerradas', estados: ['cerrada', 'cancelada'] },
    { id: 'no_realizadas', texto: 'No realizadas', estados: ['no realizada'] },
];

// `icono`: un PNG blanco de img/ (los mismos de la web de modelos) o, con «svg:», uno
// de ICONOS_SVG. `titulo` es el que sale junto a «‹ Inicio» si la página no trae el suyo.
// `barra`: va en la barra de abajo. `mosaico` (imagen de color de img/) y `pie`: va como
// mosaico en el Inicio (Leonardo, 2026-12-06: la barra queda Inicio · Nohe-IA · Room ·
// Tickets, y Bitácora, Fotografía, Seguimiento y Cronograma pasan a mosaicos).
const MODULOS = [
    { id: 'inicio', texto: 'Inicio', icono: 'svg:inicio', pagina: 'personal_panel.html', barra: true },
    // ✨ Nohe-IA del personal (personal_nohe.html). La API pone 'nohe' en `modulos`
    // cuando está activa para su rol (Configuracion/Nohe).
    { id: 'nohe', texto: 'Nohe-IA', titulo: 'Nohe-IA', icono: 'nohelia', pagina: 'personal_nohe.html', barra: true },
    { id: 'status', texto: 'Room', titulo: 'Status Room', icono: 'room', pagina: 'personal_status.html', barra: true },
    // Solo el CEO: la API se lo añade a sus módulos (personal.es_ceo).
    { id: 'tickets', texto: 'Tickets', titulo: 'Mis tickets', icono: 'ticket-ceo', pagina: 'personal_tickets.html', barra: true },
    // 🏦🧾 Solo el rol Contable (Leonardo, 2026-12-21; api/contabilidad_personal.py).
    { id: 'bancos', texto: 'Bancos', icono: 'svg:bancos', mosaico: 'inicio-bancos',
      pie: 'Inscribe cuentas', pagina: 'personal_bancos.html' },
    { id: 'facturas', texto: 'Facturas', icono: 'svg:facturas', mosaico: 'inicio-facturas',
      pie: 'Descarga las facturas pagadas', pagina: 'personal_facturas.html' },
    // 📝 La Bitácora de cada modelo, la misma de la Admin (personal_bitacora.html).
    { id: 'bitacora', texto: 'Bitácora', icono: 'bitacora', mosaico: 'bloc-de-notas',
      pie: 'Agrega observaciones y Tareas a Modelos', pagina: 'personal_bitacora.html' },
    { id: 'fotografia', texto: 'Fotografía', icono: 'fotografia', mosaico: 'inicio-fotografia',
      pie: 'Revisa y programa sesiones', pagina: 'personal_fotografia.html' },
    { id: 'seguimiento', texto: 'Seguimiento', icono: 'lupa', mosaico: 'inicio-seguimiento',
      pie: 'Revisa los procesos de tus colaboradores', pagina: 'personal_seguimiento.html' },
    { id: 'cronograma', texto: 'Cronograma', icono: 'svg:cronograma', mosaico: 'inicio-cronograma',
      pie: 'Agenda tus entrevistas y compromisos', pagina: 'personal_cronograma.html' },
];
const SVG_ABRE = '<svg viewBox="0 0 44 32" fill="none" stroke="currentColor" stroke-width="2" ' +
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
const ICONOS_SVG = {
    inicio: SVG_ABRE + '<path d="M9 15 22 4l13 11"/><path d="M12.5 13v15h19V13"/><path d="M19 28v-8h6v8"/></svg>',
    cronograma: SVG_ABRE + '<rect x="9" y="6" width="26" height="22" rx="3"/><path d="M9 13h26M16 3v6M28 3v6"/>' +
        '<path d="M15 18h3M21 18h3M27 18h3M15 23h3M21 23h3"/></svg>',
    bancos: SVG_ABRE + '<path d="M8 12 22 4l14 8z"/><path d="M12 12v11M19 12v11M25 12v11M32 12v11M8 28h28M10 23h24"/></svg>',
    facturas: SVG_ABRE + '<path d="M12 3h20v26l-4-3-3 3-3-3-3 3-3-3-4 3z"/><path d="M17 10h10M17 15h10M17 20h6"/></svg>',
};

function icono(nombre) {
    if (nombre.indexOf('svg:') === 0) return ICONOS_SVG[nombre.slice(4)] || '';
    return '<img src="img/' + nombre + '.png" alt="">';
}

function escapar(texto) {
    return String(texto == null ? '' : texto)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function token() { return localStorage.getItem(CLAVE_TOKEN) || ''; }

function aLogin() { window.location.href = PARADISE.URL_LOGIN + 'personal.html'; }

function salirPorSesion() {
    PARADISE.olvidar(CLAVE_TOKEN);
    setTimeout(aLogin, 1500);
}

/* FastAPI manda `detail` como texto, o como lista de objetos cuando un dato no es válido (422).
   Sin esto el aviso decía «[object Object]». */
function textoDetalle(detalle) {
    if (!detalle) return '';
    if (typeof detalle === 'string') return detalle;
    if (Array.isArray(detalle)) return 'Hay un dato no válido: ' + detalle.map((d) => (d && d.msg) || String(d)).join('; ');
    return (detalle && (detalle.mensaje || detalle.msg)) || 'No se pudo completar la acción.';
}

async function pedir(ruta, metodo, cuerpo) {
    const respuesta = await fetch(API + ruta, {
        method: metodo || 'GET',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token() },
        cache: 'no-store',
        body: cuerpo ? JSON.stringify(cuerpo) : undefined,
    });
    let datos = {};
    try { datos = await respuesta.json(); } catch (e) { datos = {}; }
    if (respuesta.status === 401) {
        salirPorSesion();
        throw new Error(textoDetalle(datos.detail) || 'Tu sesión caducó. Entra otra vez.');
    }
    if (!respuesta.ok) {
        const error = new Error(textoDetalle(datos.detail) || 'No se pudo completar la acción.');
        error.codigo = respuesta.status;
        throw error;
    }
    return datos;
}

/* Para subir archivos (multipart): sin Content-Type, lo pone el navegador. */
async function pedirFormulario(ruta, formulario) {
    const respuesta = await fetch(API + ruta, {
        method: 'POST', headers: { 'Authorization': 'Bearer ' + token() }, body: formulario,
    });
    let datos = {};
    try { datos = await respuesta.json(); } catch (e) { datos = {}; }
    if (respuesta.status === 401) {
        salirPorSesion();
        throw new Error(textoDetalle(datos.detail) || 'Tu sesión caducó. Entra otra vez.');
    }
    if (!respuesta.ok) throw new Error(textoDetalle(datos.detail) || 'No se pudo enviar.');
    return datos;
}

async function pedirArchivo(ruta) {
    const respuesta = await fetch(API + ruta, { headers: { 'Authorization': 'Bearer ' + token() } });
    if (!respuesta.ok) throw new Error('No se pudo abrir el archivo.');
    return URL.createObjectURL(await respuesta.blob());
}

let avisoActual = null;
function avisar(mensaje, tipo) {
    if (avisoActual) avisoActual.remove();
    const caja = document.createElement('div');
    caja.className = 'aviso ' + (tipo || '');
    caja.textContent = mensaje;
    document.body.appendChild(caja);
    avisoActual = caja;
    setTimeout(() => { if (caja === avisoActual) { caja.remove(); avisoActual = null; } },
               tipo === 'malo' ? 6000 : 3200);
}

function abrirVisor(src) {
    const visor = document.createElement('div');
    visor.className = 'visor';
    visor.innerHTML = '<img alt="">';
    visor.querySelector('img').src = src;
    visor.onclick = () => visor.remove();
    document.body.appendChild(visor);
}

/* Los archivos de una falta. Se bajan al tocarlos: la lista no le pide nada a Drive. */
function adjuntosDeFalta(falta) {
    const zona = document.createElement('div');
    if ((falta.adjuntos || []).length) zona.className = 'botones-falta';
    (falta.adjuntos || []).forEach((a, indice) => {
        const boton = document.createElement('button');
        boton.className = 'boton-secundario';
        const iconos = { imagen: '🖼️ ', video: '🎬 ', pdf: '📄 ' };
        boton.textContent = (iconos[a.tipo] || '📎 ') + (a.titulo || a.nombre || 'Archivo');
        boton.onclick = async () => {
            // Video y PDF en otra pestaña (se abre en el toque, o el navegador la bloquea);
            // la foto en el visor; Excel y demás se descargan con su nombre.
            const ventana = a.tipo === 'video' || a.tipo === 'pdf' ? window.open('', '_blank') : null;
            boton.disabled = true;
            try {
                const url = await pedirArchivo('/api/personal/seguimiento/faltas/' +
                                               encodeURIComponent(falta.id) + '/adjunto/' + indice);
                if (ventana) ventana.location.href = url;
                else if (a.tipo === 'imagen') abrirVisor(url);
                else {
                    const enlace = document.createElement('a');
                    enlace.href = url;
                    enlace.download = a.titulo || a.nombre || 'archivo';
                    document.body.appendChild(enlace);
                    enlace.click();
                    enlace.remove();
                }
            } catch (error) {
                if (ventana) ventana.close();
                avisar(error.message, 'malo');
            }
            boton.disabled = false;
        };
        zona.appendChild(boton);
    });
    return zona;
}

function aDataUrl(b64) {
    return String(b64 || '').indexOf('data:') === 0 ? b64 : 'data:image/jpeg;base64,' + b64;
}

/* ---------------------------------------------------- fotos comprimidas */
function cargarImagen(archivo) {
    return new Promise((resolver, rechazar) => {
        const url = URL.createObjectURL(archivo);
        const imagen = new Image();
        imagen.onload = () => { URL.revokeObjectURL(url); resolver(imagen); };
        imagen.onerror = () => { URL.revokeObjectURL(url); rechazar(new Error('No se pudo abrir esa imagen.')); };
        imagen.src = url;
    });
}

async function comprimir(archivo, tope) {
    const imagen = await cargarImagen(archivo);
    for (let lado = 1600; lado >= 480; lado = Math.round(lado * 0.8)) {
        for (const calidad of [0.85, 0.72, 0.6, 0.5]) {
            const escala = Math.min(1, lado / Math.max(imagen.naturalWidth, imagen.naturalHeight));
            const lienzo = document.createElement('canvas');
            lienzo.width = Math.max(1, Math.round(imagen.naturalWidth * escala));
            lienzo.height = Math.max(1, Math.round(imagen.naturalHeight * escala));
            const ctx = lienzo.getContext('2d');
            ctx.fillStyle = '#fff';
            ctx.fillRect(0, 0, lienzo.width, lienzo.height);
            ctx.drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
            const jpeg = lienzo.toDataURL('image/jpeg', calidad);
            if (jpeg.length <= (tope || TOPE_IMAGEN)) return jpeg;
        }
    }
    throw new Error('La imagen pesa demasiado aun comprimida.');
}

/* ------------------------------------------------------------- pitido */
function pitar() {
    try {
        const Contexto = window.AudioContext || window.webkitAudioContext;
        const ctx = new Contexto();
        const osc = ctx.createOscillator();
        const vol = ctx.createGain();
        osc.frequency.value = 1400;
        vol.gain.value = 0.08;
        osc.connect(vol); vol.connect(ctx.destination);
        osc.start(); osc.stop(ctx.currentTime + 0.25);
        osc.onended = () => ctx.close();
    } catch (e) { /* sin audio: el globo basta */ }
}

// =======================================================================
// LA CAMPANA DE TAREAS
// =======================================================================
const campana = {
    tareas: [],
    misTickets: [],                  // los que ESTA persona le mandó al CEO (no el CEO)
    tipos: null,                     // {tipos, otra, puede_editar}: los tipos de solicitud
    respuestas: [],                  // las que asignó y le contestaron sin que lo haya visto
    descanso: null,                  // la elección del descanso abierta (cronograma)
    actividades: [],                 // las del cronograma que le tocan (próximas)
    misDatos: null,                  // {pendiente, faltan} si le falta algún dato
    presentaciones: [],              // 🆕 modelos nuevas a las que aún no se presentó
    conocidas: null,                 // ids ya vistos (para pitar solo por las nuevas)
    reloj: null,
    abierta: null,                   // la hoja, si está abierta
    // ⚡ Error Conexión (Leonardo, 2026-11-20): las alertas automáticas de las
    // modelos ya no van al chat. Solo suenan y, mientras haya alguna sin ver,
    // la campana cuenta UNA notificación (no una por alerta).
    alertas: [],
    alertasCursor: '',
    alertasLeidas: false,
};

const CLAVE_ALERTAS_VISTAS = 'paradise_personal_alertas_vistas';

function alertasVistasHasta() {
    try { return localStorage.getItem(CLAVE_ALERTAS_VISTAS) || ''; } catch (e) { return ''; }
}

function hayAlertasSinVer() {
    const hasta = alertasVistasHasta();
    return campana.alertas.some((a) => (a.ts || '') > hasta);
}

function marcarAlertasVistas() {
    const ultima = campana.alertas.reduce((m, a) => ((a.ts || '') > m ? a.ts : m), '');
    if (ultima && ultima > alertasVistasHasta()) {
        try { localStorage.setItem(CLAVE_ALERTAS_VISTAS, ultima); } catch (e) { /* sin almacenamiento */ }
    }
}

/* Lo nuevo de las alertas (GET /api/personal/alertas): solo suena, sin aviso. */
async function revisarAlertas() {
    try {
        const ruta = '/api/personal/alertas' +
            (campana.alertasCursor ? '?desde=' + encodeURIComponent(campana.alertasCursor) : '');
        const datos = await pedir(ruta);
        const conocidas = new Set(campana.alertas.map((a) => a.id));
        const nuevas = (datos.alertas || []).filter((a) => !conocidas.has(a.id));
        campana.alertas = nuevas.concat(campana.alertas)
            .sort((x, y) => ((y.ts || '') > (x.ts || '') ? 1 : -1)).slice(0, 300);
        campana.alertasCursor = datos.cursor || campana.alertasCursor;
        if (nuevas.length && campana.alertasLeidas) pitar();
        campana.alertasLeidas = true;
        if (campana.abierta && campana.abierta.pestana === 'alertas' && nuevas.length) campana.abierta.pintar();
    } catch (e) { /* sin red: la siguiente vuelta */ }
}

/* Lo mismo que personal.cuenta_en_campana de la API. */
function cuentaEnCampana(t) {
    // Un ticket de una modelo, solo mientras no se ha visto (abrir la campana
    // lo da por visto): al CEO le cuenta lo nuevo, no todo lo abierto.
    if (t.ticket) return !t.leida;
    return t.estado === 'pendiente' || !t.leida;
}

function pintarGlobo() {
    const globo = document.getElementById('globo-tareas');
    if (!globo) return;
    const n = campana.tareas.filter(cuentaEnCampana).length + campana.respuestas.length +
        campana.misTickets.filter((t) => t.nuevo).length +
        (campana.descanso && campana.descanso.pendiente && !descansoCerrado(campana.descanso) ? 1 : 0) +
        (campana.misDatos ? 1 : 0) + (campana.faltas || 0) + (campana.productos || 0) +
        (campana.presentaciones || []).length + (campana.facturas || []).length +
        campana.actividades.filter(actividadSuena).length +
        (hayAlertasSinVer() ? 1 : 0);
    globo.textContent = n > 99 ? '99+' : String(n);
    globo.classList.toggle('oculto', !n);
    document.dispatchEvent(new CustomEvent('personal:tareas', { detail: campana.tareas }));
    document.dispatchEvent(new CustomEvent('personal:actividades', { detail: campana.actividades }));
}

/* ⚡ POR APROBAR (Leonardo, 2026-12-10): al CEO, arriba de cada página y debajo de la
 * cabecera, las solicitudes de las modelos que esperan su decisión: productos de la
 * SexShop (o asignados por el personal) y préstamos. Un toque abre el ticket con la
 * tarjeta de APROBAR / RECHAZAR; al decidirla sale de la franja (la API ya no la manda).
 * No sale en el chat ni en Nohe-IA, que ocupan toda la pantalla. */
const PAGINAS_SIN_FRANJA = ['chat', 'nohe'];
const MAX_FILAS_FRANJA = 3;

function pintarPorAprobar() {
    const lista = campana.porAprobar || [];
    let franja = document.getElementById('por-aprobar');
    if (!lista.length || PAGINAS_SIN_FRANJA.indexOf(campana.pagina) >= 0) {
        if (franja) franja.remove();
        return;
    }
    const barra = document.getElementById('barra-personal');
    if (!barra) return;
    if (!franja) {
        franja = document.createElement('section');
        franja.id = 'por-aprobar';
        franja.className = 'por-aprobar';
        barra.insertAdjacentElement('afterend', franja);
    }
    const pesos = (n) => '$ ' + Number(n || 0).toLocaleString('es-CO');
    const nProductos = lista.filter((f) => f.tipo === 'producto').length;
    const nPrestamos = lista.length - nProductos;
    const partes = [];
    if (nProductos) partes.push('🛍 ' + nProductos + (nProductos === 1 ? ' producto' : ' productos'));
    if (nPrestamos) partes.push('💵 ' + nPrestamos + (nPrestamos === 1 ? ' préstamo' : ' préstamos'));
    const abierta = franja.dataset.todas === '1';
    const visibles = abierta ? lista : lista.slice(0, MAX_FILAS_FRANJA);
    franja.innerHTML =
        '<div class="pa-cabeza"><b>⚡ Por aprobar</b><span>' + escapar(partes.join(' · ')) + '</span></div>' +
        visibles.map((f, i) =>
            '<button class="pa-fila" data-i="' + i + '"><span class="pa-icono">' + (f.tipo === 'prestamo' ? '💵' : '🛍') +
            '</span><span class="pa-texto"><b>' + escapar(f.titulo) + '</b><small>' + escapar(f.modelo) +
            (f.tipo === 'producto' ? ' · ' + pesos(f.valor) : '') +
            (f.cuotas ? ' · ' + f.cuotas + ' cuota(s)' : '') + (f.por ? ' · lo asignó ' + escapar(f.por) : '') +
            (f.cuando ? ' · ' + escapar(f.cuando) : '') + '</small></span><span class="pa-ir">›</span></button>').join('') +
        (lista.length > MAX_FILAS_FRANJA
            ? '<button class="pa-mas">' + (abierta ? 'Ver menos' : 'Ver las ' + lista.length) + '</button>' : '');
    franja.querySelectorAll('.pa-fila').forEach((b) => {
        b.onclick = () => {
            const f = visibles[Number(b.dataset.i)];
            abrirConversacion({ id: f.ticket_id, titulo: (f.tipo === 'prestamo' ? '💵 ' : '🛍 ') + f.titulo });
        };
    });
    const mas = franja.querySelector('.pa-mas');
    if (mas) mas.onclick = () => { franja.dataset.todas = abierta ? '' : '1'; pintarPorAprobar(); };
}

/* ¿Esta actividad enciende el globo? Nueva, a 15 min o corrida. */
function actividadSuena(a) { return a.nuevo || a.pronto || !!a.movida; }

/* ¿Es la persona del CEO? Programación tiene sus vistas, pero recibe faltas y manda tickets.
 * Una ficha guardada antes de 2026-11-01 no trae `es_ceo`: ahí vale el módulo de MIS TICKETS. */
function esCeo() {
    const yo = ficha();
    return yo.es_ceo === undefined ? (yo.modulos || []).indexOf('tickets') >= 0 : !!yo.es_ceo;
}

/* Los tickets que esta persona le mandó al CEO: su respuesta enciende el globo. */
async function revisarMisTickets() {
    if (esCeo()) return;
    try {
        const datos = await pedir('/api/personal/tickets/mios');
        const antes = new Set(campana.misTickets.filter((t) => t.nuevo).map((t) => t.id + t.num_respuestas));
        campana.misTickets = datos.tickets || [];
        const nuevos = campana.misTickets.filter((t) => t.nuevo && !antes.has(t.id + t.num_respuestas));
        if (nuevos.length && campana.conocidas) { pitar(); avisar('🎫 El CEO respondió: ' + nuevos[0].asunto); }
    } catch (e) { /* sin red: la siguiente vuelta */ }
}

async function revisarTareas(forzar) {
    if (forzar !== true && document.visibilityState !== 'visible') return;
    await revisarMisTickets();
    await revisarAlertas();
    try {
        const datos = await pedir('/api/personal/tareas');
        campana.tareas = datos.tareas || [];
        campana.respuestas = datos.respuestas || [];
        avisarNoRealizadas(datos.no_realizadas);
        avisarCumpleanos(datos.cumpleanos);
        avisarPsicologia(datos.psicologia);
        avisarInactivas(datos.inactivas);
        avisarApelaciones(datos.apelaciones_inasistencia);
        campana.facturas = datos.facturas_pagadas || [];
        avisarFacturas(campana.facturas);
        const presentacionesAntes = new Set((campana.presentaciones || []).map((p) => p.cedula));
        campana.presentaciones = datos.presentaciones || [];
        const nuevasModelos = campana.presentaciones.filter((p) => !presentacionesAntes.has(p.cedula));
        if (nuevasModelos.length && campana.conocidas) {
            pitar();
            avisar('🆕 ' + nuevasModelos[0].texto);
        }
        const faltasAntes = campana.faltas || 0;
        campana.faltas = datos.faltas_sin_ver || 0;
        const productosAntes = campana.productos || 0;
        campana.productos = datos.productos_pendientes || 0;
        campana.porAprobar = datos.por_aprobar || [];
        pintarPorAprobar();
        if (campana.productos > productosAntes && campana.conocidas) {
            pitar();
            avisar('🛍 Hay un producto por aprobar. Está en la 🔔 campana.');
        }
        if (campana.faltas > faltasAntes && campana.conocidas) {
            pitar();
            avisar('⚠️ Te notificaron una falta. Está en la 🔔 campana.', 'malo');
        }
        const antes = campana.descanso;
        campana.descanso = datos.descanso || null;
        const faltabanDatos = campana.misDatos;
        campana.misDatos = datos.mis_datos || null;
        if (campana.misDatos && !faltabanDatos) {
            avisar('📝 Actualiza tus datos: nombre, apellido, teléfono y Gmail. Están en la 🔔 campana.');
        }
        const sonaban = new Set(campana.actividades.filter(actividadSuena)
            .map((a) => a.id + (a.pronto ? 'p' : '') + (a.movida ? 'm' : '')));
        campana.actividades = datos.actividades || [];
        const suenan = campana.actividades.filter(actividadSuena)
            .filter((a) => !sonaban.has(a.id + (a.pronto ? 'p' : '') + (a.movida ? 'm' : '')));
        if (suenan.length && campana.conocidas) {
            pitar();
            const a = suenan[0];
            avisar(a.movida ? '🗓️ ' + a.movida : (a.pronto ? '⏰ En 15 min: ' : a.icono + ' ') + a.titulo);
        }
        if (campana.descanso && campana.descanso.pendiente && campana.conocidas &&
            !(antes && antes.pendiente)) {
            pitar();
            avisar('🗓️ Ya puedes elegir tu día de descanso de la semana ' + campana.descanso.etiqueta);
        }
        // «Nueva» es una tarea que no estaba o que tiene un mensaje o un
        // estado distinto desde la última vuelta.
        const clave = (t) => t.id + '·' + (t.num_respuestas || 0) + '·' + t.estado;
        const pendientes = campana.tareas.filter(cuentaEnCampana).concat(campana.respuestas);
        const ids = new Set(campana.tareas.concat(campana.respuestas).map(clave));
        if (campana.conocidas) {
            const nuevas = pendientes.filter((t) => !campana.conocidas.has(clave(t)));
            if (nuevas.length) {
                pitar();
                const t = nuevas[0];
                avisar(t.num_respuestas && t.ultima_de && t.ultima_de !== ficha().monitor
                    ? '💬 ' + t.ultima_de + ': ' + t.titulo : '🔔 Tarea nueva: ' + t.titulo);
            }
        }
        campana.conocidas = ids;
        pintarGlobo();
        // No se repinta mientras se escribe la respuesta a un ticket: se perdería.
        if (campana.abierta && campana.abierta.pestana === 'recibidas' &&
            !document.querySelector('.respuesta-ticket')) campana.abierta.pintar();
    } catch (error) { /* sin red un momento: se intenta en la siguiente vuelta */ }
}

function claseEstado(estado) {
    return estado === 'hecha' || estado === 'cerrada' ? 'bien' : estado === 'en curso' ? 'cian' :
        estado === 'no realizada' ? 'urgente' : '';
}

/* «No realizada»: la pone quien asignó la tarea y ya no se retoma. */
async function marcarNoRealizada(t) {
    if (!confirm('¿Marcar «' + (t.titulo || 'la tarea') + '» como NO REALIZADA? ' +
                 'Queda cerrada y ya no se podrá retomar.')) return false;
    const r = await pedir('/api/personal/tareas/' + encodeURIComponent(t.id) + '/no_realizada', 'POST');
    avisar(r.mensaje, 'bueno');
    return true;
}

/* ⏳ La fecha límite de entrega en la tarjeta (api/tareas_plazo.py). */
function pildoraPlazo(t) {
    if (t.vencida_por_plazo) return '<span class="pildora urgente" title="No se hizo en el plazo">⛔ Plazo vencido</span>';
    if (!t.fecha_limite || ['pendiente', 'en curso'].indexOf(t.estado) < 0) return '';
    const quedan = (t.limite_ms - Date.now()) / 3600000;
    const clase = quedan <= 6 ? 'urgente' : quedan <= 24 ? 'alta' : '';
    return '<span class="pildora ' + clase + '" title="Fecha límite de entrega">⏳ Entrega ' +
        escapar(t.fecha_limite) + '</span>';
}

/* El desplegable del plazo: las opciones de la api y, debajo, cuándo vence. */
function campoPlazo(datos, valor) {
    const opciones = datos.plazos && datos.plazos.length ? datos.plazos :
        [{ valor: 48, texto: '2 días (por defecto)' }];
    const elegido = valor || datos.plazo_por_defecto || 48;
    return '<div class="campo"><label>Plazo de entrega</label><select class="t-plazo">' +
        opciones.map((o) => '<option value="' + o.valor + '"' + (Number(o.valor) === Number(elegido) ? ' selected' : '') +
            '>' + escapar(o.texto) + '</option>').join('') + '</select>' +
        '<div class="meta t-plazo-texto"></div></div>';
}

/* «Modelo relacionada (opcional)» al asignar una tarea: se busca por nombre o cédula y se
 * toca una. La tarea queda sola en su Bitácora, que solo ve el área administrativa
 * (api/bitacora_tareas.py). Devuelve {cedula(), pendiente()}: `pendiente` es true si
 * escribió algo y no eligió a ninguna. */
function campoModelo(caja, modelos, inicial) {
    let elegida = null;
    caja.innerHTML = '<label>Modelo relacionada (opcional)</label>' +
        '<div class="modelo-elegida oculto"><span></span><button type="button" title="Quitar" aria-label="Quitar">✕</button></div>' +
        '<div class="modelo-buscador"><input type="search" placeholder="Buscar por nombre o cédula" autocomplete="off" ' +
        'aria-label="Modelo relacionada (opcional)"><div class="opciones oculto"></div></div>' +
        '<div class="meta modelo-nota"></div>';
    const $ = (s) => caja.querySelector(s);
    const entrada = $('input');
    const opciones = $('.opciones');
    const elegir = (m) => {
        elegida = m;
        entrada.value = '';
        opciones.classList.add('oculto');
        $('.modelo-elegida').classList.toggle('oculto', !m);
        $('.modelo-buscador').classList.toggle('oculto', !!m);
        $('.modelo-elegida span').textContent = m ? '📌 ' + m.nombre + (m.jornada ? ' · ' + m.jornada : '') : '';
        $('.modelo-nota').textContent = m ?
            'La tarea, el responsable y lo que responda quedan en su Bitácora. Solo lo ve el área administrativa.' :
            'Elígela si la tarea es una gestión sobre una modelo.';
    };
    const pintar = () => {
        const buscado = textoBusqueda(entrada.value).trim();
        const lista = modelos.filter((m) => !buscado ||
            textoBusqueda(m.nombre + ' ' + m.cedula + ' ' + (m.jornada || '')).indexOf(buscado) >= 0);
        opciones.innerHTML = lista.length ? lista.map((m) => '<button type="button" class="opcion" data-cedula="' +
            escapar(m.cedula) + '"><span>' + escapar(m.nombre) + '</span><small>' + escapar(m.jornada || '') +
            '</small></button>').join('') : '<div class="vacio">Ninguna modelo con ese nombre.</div>';
        opciones.classList.remove('oculto');
        opciones.querySelectorAll('.opcion').forEach((b) => {
            b.onclick = () => elegir(modelos.find((m) => String(m.cedula) === b.dataset.cedula));
        });
    };
    entrada.oninput = pintar;
    entrada.onfocus = pintar;
    // Al salir del campo la lista se cierra (con un respiro para que alcance a llegar el toque).
    caja.addEventListener('focusout', () => setTimeout(() => {
        if (!caja.contains(document.activeElement)) opciones.classList.add('oculto');
    }, 200));
    $('.modelo-elegida button').onclick = () => { elegir(null); entrada.focus(); };
    elegir(inicial || null);
    return {
        cedula: () => (elegida ? String(elegida.cedula) : ''),
        pendiente: () => !elegida && !!entrada.value.trim(),
        enfocar: () => entrada.focus(),
    };
}

function textoVence(horas, desde) {
    const fecha = new Date((desde || Date.now()) + Number(horas) * 3600000);
    return 'Vence el ' + fecha.toLocaleString('es-CO', { weekday: 'long', day: 'numeric', month: 'short',
        hour: 'numeric', minute: '2-digit' }) + '. Si no está hecha para entonces, queda «No realizada».';
}

/* El aviso grande de las tareas que vencieron sin hacerse. Sale cada vez
 * que la campana lo trae, hasta que la persona pulsa «Entendido». */
function avisarNoRealizadas(aviso) {
    const tareas = (aviso && aviso.tareas) || [];
    if (!tareas.length || document.querySelector('.aviso-no-realizada')) return;
    const capa = document.createElement('div');
    capa.className = 'aviso-no-realizada';
    capa.innerHTML = '<div class="caja-no-realizada" role="alertdialog" aria-live="assertive">' +
        '<div class="icono-no-realizada">⛔</div>' +
        '<h2>' + escapar(aviso.titulo || 'TAREA NO REALIZADA') + '</h2>' +
        '<p class="texto-no-realizada">' + escapar(aviso.texto || '') + '</p>' +
        '<ul>' + tareas.map((t) => '<li><b>' + escapar(t.titulo) + '</b><span>De ' + escapar(t.creada_por || '¿?') +
            (t.fecha_limite ? ' · venció ' + escapar(t.fecha_limite) : '') + '</span></li>').join('') + '</ul>' +
        '<button class="boton-principal entendido">Entendido</button></div>';
    document.body.appendChild(capa);
    pitar();
    capa.querySelector('.entendido').onclick = async (e) => {
        e.target.disabled = true;
        try {
            await pedir('/api/personal/tareas/plazo/aviso/visto', 'POST', { ids: tareas.map((t) => t.id) });
            capa.remove();
        } catch (error) { avisar(error.message, 'malo'); e.target.disabled = false; }
    };
}

/* 🎂 El día antes del cumpleaños de una modelo (api/cumpleanos_aviso.py): a su
 * jornada y a CEO, Gerencia y Programación. Sale cada vuelta de la campana hasta
 * que la persona pulsa «Lo entiendo» (se guarda por persona: tampoco sale en la Admin). */
function avisarCumpleanos(lista) {
    lista = lista || [];
    if (!lista.length || document.querySelector('.aviso-cumpleanos')) return;
    const capa = document.createElement('div');
    capa.className = 'aviso-cumpleanos';
    const titulo = lista.every((a) => a.cuando === 'hoy') ? 'HOY ES SU CUMPLEAÑOS' : 'MAÑANA ES SU CUMPLEAÑOS';
    capa.innerHTML = '<div class="caja-cumpleanos" role="alertdialog" aria-live="assertive">' +
        '<div class="icono-cumpleanos">🎂</div>' +
        '<h2>' + titulo + '</h2>' +
        '<ul>' + lista.map((a) => '<li><b>' + escapar(a.nombre) + '</b><span>' +
            (a.cuando === 'hoy' ? 'Hoy' : 'Mañana') + ', ' + escapar(a.fecha_texto) +
            ' · cumple ' + escapar(a.edad) + ' años · ' + escapar(a.jornada || 'sin jornada') +
            '</span></li>').join('') + '</ul>' +
        '<button class="boton-principal entendido">Lo entiendo</button></div>';
    document.body.appendChild(capa);
    pitar();
    capa.querySelector('.entendido').onclick = async (e) => {
        e.target.disabled = true;
        try {
            await pedir('/api/personal/cumpleanos/entendido', 'POST', { ids: lista.map((a) => a.id) });
            capa.remove();
        } catch (error) { avisar(error.message, 'malo'); e.target.disabled = false; }
    };
}

/* 🧠 Lo que Psicología escribió o editó en la Bitácora (api/avisos_psicologia.py): solo
 * al CEO. «Leer observación» la despliega; «Abrir bitácora» lleva a la de esa modelo;
 * «Marcar como leído» lo cierra también en la Admin; «Más tarde», solo por ahora. */
const psicologiaPospuestos = new Set();
function avisarPsicologia(lista) {
    lista = (lista || []).filter((a) => !psicologiaPospuestos.has(a.id));
    if (!lista.length || document.querySelector('.aviso-psicologia')) return;
    const capa = document.createElement('div');
    capa.className = 'aviso-cumpleanos aviso-psicologia';
    const hora = (iso) => {
        const d = new Date(iso);
        return isNaN(d) ? '' : d.toLocaleString('es-CO', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
    };
    capa.innerHTML = '<div class="caja-cumpleanos" role="alertdialog" aria-live="assertive">' +
        '<div class="icono-cumpleanos">🧠</div>' +
        '<h2>PSICOLOGÍA ACTUALIZÓ LA BITÁCORA</h2>' +
        '<ul>' + lista.map((a, i) => '<li><b>' + escapar(a.nombre_modelo) + '</b><span>' +
            escapar(a.por) + ' ' + escapar(a.accion === 'hoja de vida' ? 'editó la hoja de vida' :
                a.accion + ' «' + (a.titulo || 'registro') + '»') +
            (a.fecha ? ' · del ' + escapar(a.fecha) : '') + (a.cuando ? ' · ' + escapar(hora(a.cuando)) : '') +
            '</span><div class="ps-botones"><button class="boton-secundario ps-leer" data-i="' + i +
            '">Leer observación</button><a class="boton-secundario" href="personal_bitacora.html?modelo=' +
            encodeURIComponent(a.cedula) + '">Abrir bitácora ›</a></div>' +
            '<div class="ps-texto oculto">' + escapar(a.texto || 'Sin texto (solo evidencia adjunta).') + '</div></li>').join('') +
        '</ul><button class="boton-principal entendido">Marcar como leído</button>' +
        '<button class="boton-secundario ps-luego">Más tarde</button></div>';
    document.body.appendChild(capa);
    pitar();
    capa.querySelectorAll('.ps-leer').forEach((b) => {
        b.onclick = () => {
            const caja = b.closest('li').querySelector('.ps-texto');
            caja.classList.toggle('oculto');
            b.textContent = caja.classList.contains('oculto') ? 'Leer observación' : 'Ocultar';
        };
    });
    capa.querySelector('.ps-luego').onclick = () => {
        lista.forEach((a) => psicologiaPospuestos.add(a.id));
        capa.remove();
    };
    capa.querySelector('.entendido').onclick = async (e) => {
        e.target.disabled = true;
        try {
            await pedir('/api/personal/psicologia/leidos', 'POST', { ids: lista.map((a) => a.id) });
            capa.remove();
        } catch (error) { avisar(error.message, 'malo'); e.target.disabled = false; }
    };
}

/* 💤 Modelos activas con más de 15 días sin trabajar (api/inactividad_modelos.py): solo
 * al CEO, con sus datos para contactarla. «Ya la revisé» (con nota opcional) la quita aquí
 * y en la Admin hasta que vuelva a trabajar (o 15 días después si sigue igual);
 * «Más tarde», solo por ahora. */
const inactivasPospuestas = new Set();
function avisarInactivas(lista) {
    lista = (lista || []).filter((a) => !inactivasPospuestas.has(a.cedula));
    if (!lista.length || document.querySelector('.aviso-inactivas')) return;
    const capa = document.createElement('div');
    capa.className = 'aviso-cumpleanos aviso-psicologia aviso-inactivas';
    const dia = (iso) => {
        const d = new Date(iso + 'T12:00:00');
        return isNaN(d) ? '' : d.toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' });
    };
    capa.innerHTML = '<div class="caja-cumpleanos" role="alertdialog" aria-live="assertive">' +
        '<div class="icono-cumpleanos">💤</div>' +
        '<h2>MODELOS SIN ACTIVIDAD</h2>' +
        '<p class="in-intro">' + (lista.length === 1 ? 'Esta modelo activa lleva' : 'Estas ' + lista.length +
            ' modelos activas llevan') + ' más de 15 días sin trabajar. ' +
            (lista.length === 1 ? 'Contáctala' : 'Contáctalas') + ' y revisa qué pasó.</p>' +
        '<ul>' + lista.map((a) => '<li data-cedula="' + escapar(a.cedula) + '"><b>' + escapar(a.nombre) +
            ' <em class="in-dias">' + escapar(a.dias) + ' días</em></b><span>' +
            escapar(a.jornada || 'sin jornada') + ' · CC ' + escapar(a.cedula) +
            (a.creada ? ' · en el estudio desde ' + escapar(dia(a.creada)) : '') + '</span><span>' +
            (a.ultima_actividad ? 'Última actividad: ' + escapar(dia(a.ultima_actividad)) + ' · ' : '') +
            escapar(a.detalle) + '</span><span>' +
            (a.celular ? '📱 ' + escapar(a.celular) : '📱 sin celular') +
            (a.correo ? ' · ✉️ ' + escapar(a.correo) : '') + '</span>' +
            '<div class="ps-botones">' +
            (a.whatsapp ? '<a class="boton-secundario" target="_blank" rel="noopener" href="' + escapar(a.whatsapp) +
                '">WhatsApp</a>' : '') +
            (a.celular ? '<a class="boton-secundario" href="tel:' + escapar(a.celular.replace(/[^\d+]/g, '')) +
                '">Llamar</a>' : '') +
            '<button class="boton-secundario in-revisada">Ya la revisé</button></div></li>').join('') + '</ul>' +
        '<textarea class="in-nota" rows="2" maxlength="1000" placeholder="Nota opcional: qué pasó con ella"></textarea>' +
        '<button class="boton-principal entendido">' + (lista.length === 1 ? 'Ya la revisé' : 'Ya las revisé todas') +
        '</button><button class="boton-secundario ps-luego">Más tarde</button></div>';
    document.body.appendChild(capa);
    pitar();
    const nota = capa.querySelector('.in-nota');
    const enviar = async (cedulas, boton) => {
        boton.disabled = true;
        try {
            await pedir('/api/personal/inactividad/revisada', 'POST', { cedulas, nota: nota.value });
            cedulas.forEach((c) => {
                const fila = capa.querySelector('li[data-cedula="' + CSS.escape(c) + '"]');
                if (fila) fila.remove();
            });
            if (!capa.querySelector('li')) capa.remove();
        } catch (error) { avisar(error.message, 'malo'); boton.disabled = false; }
    };
    capa.querySelectorAll('.in-revisada').forEach((b) => {
        b.onclick = () => enviar([b.closest('li').dataset.cedula], b);
    });
    capa.querySelector('.ps-luego').onclick = () => {
        lista.forEach((a) => inactivasPospuestas.add(a.cedula));
        capa.remove();
    };
    capa.querySelector('.entendido').onclick = (e) =>
        enviar([...capa.querySelectorAll('li')].map((li) => li.dataset.cedula), e.target);
}

/* 🧾 Las facturas que se pagaron en la Admin (api/contabilidad_personal.py): solo al rol
 * Contable. Cada una se descarga desde aquí; «Marcar como leído» las quita; «Más tarde»
 * solo cierra el aviso (siguen contando en la 🔔 campana). */
const facturasPospuestas = new Set();
const pesosFactura = (n) => '$' + Number(n || 0).toLocaleString('es-CO');

function avisarFacturas(lista) {
    lista = (lista || []).filter((a) => !facturasPospuestas.has(a.id));
    if (lista.length) abrirAvisoFacturas(lista, true);
}

function abrirAvisoFacturas(lista, sonar) {
    if (document.querySelector('.aviso-facturas')) return;
    const capa = document.createElement('div');
    capa.className = 'aviso-cumpleanos aviso-psicologia aviso-facturas';
    const dia = (iso) => String(iso || '').split('-').reverse().join('/');
    capa.innerHTML = '<div class="caja-cumpleanos" role="alertdialog" aria-live="assertive">' +
        '<div class="icono-cumpleanos">🧾</div>' +
        '<h2>' + (lista.length === 1 ? 'FACTURA PAGADA' : lista.length + ' FACTURAS PAGADAS') + '</h2>' +
        '<ul>' + lista.map((a, i) => '<li><b>' + escapar(a.detalle) + '</b><span>' + pesosFactura(a.valor) +
            ' · pagada el ' + escapar(dia(a.fecha)) + (a.por ? ' · registró ' + escapar(a.por) : '') + '</span>' +
            '<div class="ps-botones" data-i="' + i + '"></div></li>').join('') +
        '</ul><button class="boton-principal entendido">Marcar como leído</button>' +
        '<button class="boton-secundario ps-luego">Más tarde</button></div>';
    document.body.appendChild(capa);
    if (sonar) pitar();
    capa.querySelectorAll('.ps-botones').forEach((zona) => {
        const a = lista[Number(zona.dataset.i)];
        botonesArchivo(zona, a.gasto_id, a.archivos);
        if (!(a.archivos || []).length) zona.innerHTML = '<span>Sin archivo adjunto.</span>';
    });
    capa.querySelector('.ps-luego').onclick = () => {
        lista.forEach((a) => facturasPospuestas.add(a.id));
        capa.remove();
    };
    capa.querySelector('.entendido').onclick = async (e) => {
        e.target.disabled = true;
        try {
            const ids = lista.map((a) => a.id);
            await pedir('/api/personal/contabilidad/avisos/leidos', 'POST', { ids: ids });
            campana.facturas = (campana.facturas || []).filter((a) => ids.indexOf(a.id) < 0);
            pintarGlobo();
            capa.remove();
            if (campana.abierta && campana.abierta.pestana === 'recibidas') campana.abierta.pintar();
        } catch (error) { avisar(error.message, 'malo'); e.target.disabled = false; }
    };
}

/* En la campana: las que dejó para «Más tarde». */
function tarjetaFacturas(lista) {
    const caja = document.createElement('div');
    caja.className = 'tarjeta tarjeta-falta';
    caja.innerHTML = '<div class="cabeza-falta"><b>🧾 ' + (lista.length === 1 ? 'Factura pagada' :
        lista.length + ' facturas pagadas') + '</b></div><div class="detalle-falta">' +
        lista.slice(0, 5).map((a) => escapar(a.detalle) + ' · ' + pesosFactura(a.valor)).join('<br>') +
        (lista.length > 5 ? '<br>…' : '') + '</div><div class="botones-falta">' +
        '<button class="boton-secundario">Ver y descargar</button></div>';
    caja.querySelector('button').onclick = () => abrirAvisoFacturas(lista, false);
    return caja;
}

/* Un botón ⬇ por archivo de un pago: el de Drive se baja por la API; el que solo es un
 * enlace (historial del Excel) se abre. */
function botonesArchivo(zona, gastoId, archivos) {
    (archivos || []).forEach((a) => {
        if (a.enlace) {
            const enlace = document.createElement('a');
            enlace.className = 'boton-secundario';
            enlace.href = a.enlace;
            enlace.target = '_blank';
            enlace.rel = 'noopener';
            enlace.textContent = '🔗 ' + a.texto;
            zona.appendChild(enlace);
            return;
        }
        const boton = document.createElement('button');
        boton.className = 'boton-secundario';
        boton.textContent = '⬇ ' + a.texto;
        boton.onclick = () => descargar(boton, '/api/personal/contabilidad/archivo/' + encodeURIComponent(gastoId) +
            '/' + a.cual, a.nombre);
        zona.appendChild(boton);
    });
}

/* Baja un archivo de la API y lo guarda con su nombre. `cuerpo`: va por POST. Devuelve si pudo. */
async function descargar(boton, ruta, nombre, cuerpo) {
    const texto = boton.textContent;
    boton.disabled = true;
    boton.textContent = 'Descargando…';
    try {
        const respuesta = await fetch(API + ruta, {
            method: cuerpo ? 'POST' : 'GET', cache: 'no-store',
            headers: Object.assign({ 'Authorization': 'Bearer ' + token() },
                                   cuerpo ? { 'Content-Type': 'application/json' } : {}),
            body: cuerpo ? JSON.stringify(cuerpo) : undefined,
        });
        if (!respuesta.ok) {
            let datos = {};
            try { datos = await respuesta.json(); } catch (e) { datos = {}; }
            if (respuesta.status === 401) salirPorSesion();
            throw new Error(textoDetalle(datos.detail) || 'No se pudo descargar.');
        }
        const url = URL.createObjectURL(await respuesta.blob());
        const enlace = document.createElement('a');
        enlace.href = url;
        enlace.download = nombre || 'archivo';
        document.body.appendChild(enlace);
        enlace.click();
        enlace.remove();
        setTimeout(() => URL.revokeObjectURL(url), 60000);
        return true;
    } catch (error) {
        avisar(error.message, 'malo');
        return false;
    } finally {
        boton.disabled = false;
        boton.textContent = texto;
    }
}

/* 📵 Multas por inasistencia que la modelo apeló con un ticket (api/inasistencias.py): solo al
 * CEO, que es el único que las anula. «Anular multa» pide el motivo y la saca de la nómina
 * (la Admin la quita de la liquidación abierta); «Mantener» deja la multa y se lo dice a la
 * modelo; «Más tarde», solo por ahora. */
const apelacionesPospuestas = new Set();
function avisarApelaciones(lista) {
    lista = (lista || []).filter((a) => !apelacionesPospuestas.has(a.id));
    if (!lista.length || document.querySelector('.aviso-apelaciones')) return;
    const capa = document.createElement('div');
    capa.className = 'aviso-cumpleanos aviso-psicologia aviso-inactivas aviso-apelaciones';
    const dia = (iso) => {
        const d = new Date(iso + 'T12:00:00');
        return isNaN(d) ? iso : d.toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'short' });
    };
    capa.innerHTML = '<div class="caja-cumpleanos" role="alertdialog" aria-live="assertive">' +
        '<div class="icono-cumpleanos">⚖️</div>' +
        '<h2>APELACIONES DE MULTAS POR INASISTENCIA</h2>' +
        '<p class="in-intro">Estas modelos apelaron la multa de 15 USD por no asistir estando programadas en el ' +
            'Status Room. Revisa su ticket y decide: solo tú puedes anularla.</p>' +
        '<ul>' + lista.map((a) => '<li data-id="' + escapar(a.id) + '"><b>' + escapar(a.nombre) +
            ' <em class="in-dias">' + escapar(a.usd_multa || 15) + ' USD</em></b><span>' +
            escapar(a.jornada || '') + ' · CC ' + escapar(a.cedula) + ' · programada el ' + escapar(dia(a.fecha)) +
            ' (' + escapar((a.jornadas || []).join(', ')) + ')</span><span>Su caso: ' + escapar(a.apelacion_texto) +
            '</span><span>El ticket con sus soportes está en tu 🔔 (Tickets).</span>' +
            '<textarea class="in-nota ap-motivo" rows="2" maxlength="1000" placeholder="Motivo (obligatorio para anular)"></textarea>' +
            '<div class="ps-botones"><button class="boton-secundario ap-anular">🚫 Anular multa</button>' +
            '<button class="boton-secundario ap-mantener">Mantener multa</button></div></li>').join('') + '</ul>' +
        '<button class="boton-secundario ps-luego">Más tarde</button></div>';
    document.body.appendChild(capa);
    pitar();
    const quitar = (li) => { li.remove(); if (!capa.querySelector('li')) capa.remove(); };
    capa.querySelectorAll('li').forEach((li) => {
        const id = li.dataset.id;
        const motivo = li.querySelector('.ap-motivo');
        li.querySelector('.ap-anular').onclick = async (e) => {
            if (!motivo.value.trim()) { avisar('Escribe el motivo de la anulación.', 'malo'); motivo.focus(); return; }
            e.target.disabled = true;
            try {
                await pedir('/api/personal/inasistencias/' + encodeURIComponent(id) + '/anular', 'POST',
                    { motivo: motivo.value });
                avisar('Multa anulada.');
                quitar(li);
            } catch (error) { avisar(error.message, 'malo'); e.target.disabled = false; }
        };
        li.querySelector('.ap-mantener').onclick = async (e) => {
            e.target.disabled = true;
            try {
                await pedir('/api/personal/inasistencias/' + encodeURIComponent(id) + '/mantener', 'POST',
                    { nota: motivo.value });
                avisar('La multa se mantiene. La modelo lo verá en su Inicio.');
                quitar(li);
            } catch (error) { avisar(error.message, 'malo'); e.target.disabled = false; }
        };
    });
    capa.querySelector('.ps-luego').onclick = () => {
        lista.forEach((a) => apelacionesPospuestas.add(a.id));
        capa.remove();
    };
}

function tarjetaTarea(t, recibida, alCambiar) {
    const caja = document.createElement('div');
    const porVer = recibida ? !t.leida : t.leida_creador === false;
    caja.className = 'tarea' + (porVer ? ' nueva' : '');
    const prioridad = t.prioridad === 'Urgente' ? 'urgente' : t.prioridad === 'Alta' ? 'alta' : '';
    caja.innerHTML =
        '<div class="cabeza"><div class="t">' + escapar(t.titulo) + '</div>' +
        (t.prioridad !== 'Normal' ? '<span class="pildora ' + prioridad + '">' + escapar(t.prioridad) + '</span>' : '') +
        (t.vencida ? '<span class="pildora urgente" title="Pendiente hace más de 24 horas">⏰ +24 h</span>' : '') +
        pildoraPlazo(t) +
        '<span class="pildora ' + claseEstado(t.estado) + '">' + escapar(t.estado) + '</span></div>' +
        '<div class="meta">' + (t.ticket ? '🎫 Ticket de ' + escapar(t.modelo || t.creada_por || '¿?') +
            (t.de_personal ? ' (personal)' : '') +
            (t.enviado_por ? ' · ✍ lo envió ' + escapar(t.enviado_por) : '') +
            (t.tipo_solicitud ? ' · ' + escapar(t.tipo_solicitud) : '') :
            recibida ? 'De ' + escapar(t.creada_por || '¿?') + (!t.para_todos ? '' :
                t.tomada_por === ficha().monitor ? ' · la tomaste tú' : ' · 👥 para todo el personal') :
            t.para_todos ? '👥 Todo el personal (' + (t.n_grupo || '¿?') + ')' +
                (t.tomada_por ? ' · la tomó ' + escapar(t.tomada_por) : ' · sin tomar') :
            'Para ' + escapar(t.asignada_a || '¿?')) +
        (t.creada ? ' · ' + escapar(t.creada) : '') + '</div>' +
        (t.relacionada_nombre ? '<div class="meta tarea-modelo">📌 ' +
            (t.de_modelo ? 'La recibe la modelo en su web' : 'Sobre ' + escapar(t.relacionada_nombre)) + '</div>' : '') +
        (t.descripcion ? '<div class="desc">' + escapar(t.descripcion) + '</div>' : '') +
        (t.reasignada_a ? '<div class="meta">🔁 Reasignada a ' +
            escapar(t.reasignada_a === 'todo_el_personal' ? 'todo el personal' : t.reasignada_a) + '</div>' : '') +
        '<div class="miniaturas"></div><div class="botones"></div>';
    const botones = caja.querySelector('.botones');
    const boton = (texto, alPulsar) => {
        const b = document.createElement('button');
        b.className = 'boton-secundario';
        b.textContent = texto;
        b.onclick = async () => {
            b.disabled = true;
            try { await alPulsar(); } catch (error) { avisar(error.message, 'malo'); b.disabled = false; }
        };
        botones.appendChild(b);
    };
    const cambiar = async (estado) => {
        const r = await pedir('/api/personal/tareas/' + encodeURIComponent(t.id) + '/estado', 'POST', { estado: estado });
        avisar(r.mensaje, 'bueno');
        // Al marcarla «Hecha» la vista se queda en la pestaña actual: la tarjeta sale de ahí y pasa a Hechas.
        const destino = { 'en curso': 'en_curso', 'cancelada': 'cerradas' }[estado];
        if (destino && campana.abierta) campana.abierta.filtro = destino;
        alCambiar();
    };
    if (t.num_imagenes) {
        boton('🖼️ Ver ' + t.num_imagenes + (t.num_imagenes === 1 ? ' imagen' : ' imágenes'), async () => {
            const datos = await pedir('/api/personal/tareas/' + encodeURIComponent(t.id) + '/imagenes');
            const mini = caja.querySelector('.miniaturas');
            mini.innerHTML = '';
            (datos.imagenes || []).forEach((b64) => {
                const img = document.createElement('img');
                img.src = aDataUrl(b64);
                img.onclick = () => abrirVisor(img.src);
                mini.appendChild(img);
            });
        });
    }
    (t.adjuntos || []).forEach((a, i) => {
        boton(a.tipo === 'pdf' ? '📄 ' + (a.titulo || 'Documento') : '🎬 Video', async () => {
            // La ventana se abre en el toque; si no, el navegador la bloquea.
            const ventana = window.open('', '_blank');
            try {
                const url = await pedirArchivo('/api/personal/tareas/' + encodeURIComponent(t.id) + '/adjunto/' + i);
                if (ventana) ventana.location.href = url; else window.location.href = url;
            } catch (error) { if (ventana) ventana.close(); throw error; }
            botones.querySelectorAll('button').forEach((b) => { b.disabled = false; });
        });
    });
    if (t.ticket && t.respuesta) {
        const r = document.createElement('div');
        r.className = 'desc';
        r.textContent = '💬 ' + (t.respondida_por || '') + ': ' + t.respuesta;
        caja.insertBefore(r, caja.querySelector('.miniaturas'));
    }
    if (!t.ticket && t.num_respuestas && t.ultima_de) {
        const r = document.createElement('div');
        r.className = 'desc ultima-respuesta';
        r.textContent = '💬 ' + t.ultima_de + ': ' + (t.ultima_texto || '');
        caja.insertBefore(r, caja.querySelector('.miniaturas'));
    }
    if (!t.ticket && (t.estado === 'cerrada' || t.estado === 'no realizada')) {
        const r = document.createElement('div');
        r.className = 'meta';
        r.textContent = (t.estado === 'cerrada' ? '🔒 Cerrada por ' : '⛔ No realizada · la marcó ') +
            (t.cerrada_por || '¿?') + (t.cerrada ? ' · ' + t.cerrada : '');
        caja.insertBefore(r, caja.querySelector('.miniaturas'));
    }
    // Desde 2026-10-12 el ticket también es una conversación hasta que el CEO lo finaliza.
    // El CEO la relee ya finalizado, en solo lectura: ahí busca lo que respondió.
    if (t.ticket && !t.abierta && recibida && t.num_respuestas) {
        const b = document.createElement('button');
        b.className = 'boton-secundario boton-conversacion';
        b.textContent = '💬 Ver la conversación (' + t.num_respuestas + ')';
        b.onclick = () => abrirConversacion(t, alCambiar);
        botones.appendChild(b);
    }
    if (t.con_conversacion !== false && (!t.ticket || t.abierta)) {
        const b = document.createElement('button');
        b.className = 'boton-principal boton-conversacion';
        b.textContent = '💬 Conversación' + (t.num_respuestas ? ' (' + t.num_respuestas + ')' : '');
        b.onclick = () => abrirConversacion(t, alCambiar);
        botones.appendChild(b);
    }
    // Grupal que tomó otra persona: solo se mira.
    const deOtro = recibida && t.para_todos && t.tomada_por && t.tomada_por !== ficha().monitor;
    if (deOtro) {
        const r = document.createElement('div');
        r.className = 'meta de-otro';
        r.textContent = (t.estado === 'en curso' ? '👥 La está haciendo ' :
                         t.hecha_por ? '👥 La hizo ' : '👥 La tomó ') + t.tomada_por;
        caja.insertBefore(r, caja.querySelector('.miniaturas'));
    }
    if (recibida && t.abierta && t.para_todos && !t.tomada_por) {
        // Para todo el personal: la primera persona que la toma se la queda.
        const nota = document.createElement('div');
        nota.className = 'meta';
        nota.textContent = 'Es para todo el personal: la primera persona que la tome se la queda.';
        caja.insertBefore(nota, caja.querySelector('.miniaturas'));
        boton('🙋 Tomaré esta tarea', async () => {
            if (!confirm('¿La tomas tú? A los demás les desaparece.')) {
                botones.querySelectorAll('button').forEach((b) => { b.disabled = false; });
                return;
            }
            try { await cambiar('en curso'); } catch (error) { alCambiar(); throw error; }
        });
    } else if (recibida && t.abierta && !deOtro && !t.solo_lectura) {
        if (t.estado !== 'en curso') boton('▶ En curso', () => cambiar('en curso'));
        if (!t.ticket && t.estado !== 'hecha') boton('✓ Hecha', () => cambiar('hecha'));
    }
    // ⏳ Pedirle al CEO más plazo para ESTA tarea (2026-12-05; fecha en calendario desde 2026-12-07).
    if (recibida && t.abierta && !t.ticket && !deOtro && t.fecha_limite && !esCeo() && campana.abierta &&
            ['pendiente', 'en curso'].indexOf(t.estado) >= 0) {
        const enlace = document.createElement('button');
        enlace.className = 'enlace-plazo';
        enlace.textContent = 'Solicitar más plazo';
        enlace.onclick = () => { campana.abierta.plazo = { tarea: t.id, titulo: t.titulo }; campana.abierta.pintar(); };
        caja.querySelector('.cabeza').insertAdjacentElement('afterend', enlace);
    }
    if (!recibida && t.abierta && !t.ticket) {
        // Si se arrepiente en la confirmación, el botón vuelve a quedar activo.
        boton('⛔ No realizada', async () => {
            if (await marcarNoRealizada(t)) alCambiar();
            else throw new Error('No se marcó.');
        });
    }
    // 🔁 Una «no realizada» no la hace nadie: quien la asignó la manda otra vez,
    // ya llena, a la misma persona o a otra y con plazo nuevo (2026-11-29).
    if (!recibida && !t.ticket && !t.de_modelo && t.estado === 'no realizada' && campana.abierta) {
        boton(t.reasignada_a ? '🔁 Reasignar otra vez' : '🔁 Reasignar', async () => {
            campana.abierta.reasignar = t;
            campana.abierta.pestana = 'nueva';
            campana.abierta.pintar();
        });
    }
    // En curso o hecha: quien la asignó la devuelve a pendientes (2026-10-12).
    if (!recibida && t.abierta && !t.ticket && (t.estado === 'en curso' || t.estado === 'hecha')) {
        boton('↩ Regresar a pendientes', async () => {
            const quien = t.para_todos ? 'todo el personal' : (t.asignada_a || 'la persona');
            if (!confirm('¿Regresar «' + (t.titulo || '') + '» a pendientes?\n\nLe vuelve a ' +
                         'salir en la campana a ' + quien + '.')) throw new Error('No se regresó.');
            const r = await pedir('/api/personal/tareas/' + encodeURIComponent(t.id) + '/a_pendientes', 'POST');
            avisar(r.mensaje, 'bueno');
            if (campana.abierta) campana.abierta.filtro = 'pendientes';
            alCambiar();
        });
    }
    if (!recibida && t.abierta) boton('✕ Cancelar', () => cambiar('cancelada'));
    // Quien la asignó la puede borrar del todo, esté como esté (2026-10-12).
    if (!recibida && !t.ticket) {
        boton('🗑 Eliminar', async () => {
            if (!confirm('¿Eliminar DEFINITIVAMENTE la tarea «' + (t.titulo || '') + '»?' +
                         (t.para_todos ? '\n\nSe borra para todo el personal.' : '') +
                         '\n\nSe borra también su conversación y no se puede deshacer.')) {
                throw new Error('No se eliminó.');
            }
            const r = await pedir('/api/personal/tareas/' + encodeURIComponent(t.id) + '/eliminar', 'POST');
            avisar(r.mensaje, 'bueno');
            caja.remove();
            alCambiar();
        });
    }
    return caja;
}

/* Debajo del ticket: la respuesta, que cierra el ticket y le avisa a la modelo. */
function responderTicket(caja, t, alCambiar) {
    if (caja.querySelector('.respuesta-ticket')) return;
    const zona = document.createElement('div');
    zona.className = 'respuesta-ticket campo';
    zona.style.marginTop = '10px';
    zona.innerHTML = '<label>Respuesta para ' + escapar(t.modelo || 'la modelo') + '</label>' +
        '<textarea maxlength="4000" placeholder="Le llega en su campana y en el teléfono"></textarea>' +
        '<button class="boton-principal" style="margin-top:8px">Enviar respuesta</button>';
    caja.appendChild(zona);
    const texto = zona.querySelector('textarea');
    const enviar = zona.querySelector('button');
    texto.focus();
    enviar.onclick = async () => {
        if (!texto.value.trim()) { avisar('Escribe la respuesta.', 'malo'); return; }
        enviar.disabled = true;
        try {
            const r = await pedir('/api/personal/tareas/' + encodeURIComponent(t.id) + '/responder', 'POST',
                                  { respuesta: texto.value });
            avisar(r.mensaje, 'bueno');
            alCambiar();
        } catch (error) {
            avisar(error.message, 'malo');
            enviar.disabled = false;
        }
    };
    caja.querySelectorAll('.botones button').forEach((b) => { b.disabled = false; });
}

// =======================================================================
// LA CONVERSACIÓN DE UNA TAREA
// =======================================================================
const CADA_MS_CONVERSACION = 8000;
const ACEPTA_ARCHIVOS = 'image/*,video/*,.pdf,.xlsx,.xls,.xlsm,.csv,.doc,.docx,.txt,.ppt,.pptx,.zip';

function pesoLegible(bytes) {
    const n = Number(bytes || 0);
    return n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
}

function abrirConversacion(t, alSalir) {
    const ruta = '/api/personal/tareas/' + encodeURIComponent(t.id) + '/conversacion';
    const capa = document.createElement('div');
    capa.className = 'capa-conversacion';
    capa.innerHTML =
        '<div class="velo"></div><div class="hoja conversacion-tarea">' +
        '  <div class="hoja-cabecera"><button class="cerrar volver" title="Volver">←</button>' +
        '    <div style="flex:1"><h3></h3><div class="sub"></div></div>' +
        '    <button class="cerrar salir" title="Cerrar">✕</button></div>' +
        '  <div class="hoja-cuerpo mensajes-tarea">' +
        '    <div class="cargando"><span class="girando">◌</span></div></div>' +
        '  <div class="pie-conversacion"></div>' +
        '</div>';
    capa.querySelector('h3').textContent = t.titulo || 'Tarea';
    document.getElementById('capas-personal').appendChild(capa);
    const lista = capa.querySelector('.mensajes-tarea');
    const pie = capa.querySelector('.pie-conversacion');
    const estado = { mensajes: [], hayMas: false, reloj: null, vivo: true, info: null };

    const salir = () => {
        estado.vivo = false;
        clearInterval(estado.reloj);
        capa.remove();
        if (alSalir) alSalir();
        revisarTareas(true);
    };
    capa.querySelector('.velo').onclick = salir;
    capa.querySelector('.volver').onclick = salir;
    capa.querySelector('.salir').onclick = () => {
        salir();
        document.getElementById('capas-personal').innerHTML = '';
        campana.abierta = null;
    };

    function burbuja(m) {
        const b = document.createElement('div');
        b.className = 'burbuja-tarea' + (m.mio ? ' mia' : '');
        b.innerHTML = '<div class="autor">' + escapar(m.mio ? 'Tú' : m.de) + ' · ' + escapar(m.cuando) + '</div>' +
            (m.texto ? '<div class="texto"></div>' : '') + '<div class="archivo"></div>';
        if (m.texto) b.querySelector('.texto').textContent = m.texto;
        const a = m.adjunto;
        if (!a) return b;
        const zona = b.querySelector('.archivo');
        const rutaArchivo = ruta + '/' + encodeURIComponent(m.id) + '/adjunto';
        if (a.tipo === 'imagen') {
            const img = document.createElement('img');
            img.alt = a.titulo || 'Foto';
            zona.appendChild(img);
            pedirArchivo(rutaArchivo).then((url) => {
                img.src = url;
                img.onclick = () => abrirVisor(url);
            }).catch(() => { zona.textContent = '🖼️ La foto no se pudo cargar.'; });
            return b;
        }
        const boton = document.createElement('button');
        boton.className = 'boton-secundario';
        const icono = a.tipo === 'video' ? '🎬 ' : a.tipo === 'pdf' ? '📄 ' : '📎 ';
        boton.textContent = icono + (a.titulo || a.nombre || 'Archivo') + ' · ' + pesoLegible(a.bytes);
        boton.onclick = async () => {
            // Video y PDF en otra pestaña (que se abre en el toque, o el navegador
            // la bloquea); Excel y demás se descargan con su nombre.
            const ventana = a.tipo === 'archivo' ? null : window.open('', '_blank');
            boton.disabled = true;
            try {
                const url = await pedirArchivo(rutaArchivo);
                if (ventana) ventana.location.href = url;
                else {
                    const enlace = document.createElement('a');
                    enlace.href = url;
                    enlace.download = a.titulo || a.nombre || 'archivo';
                    document.body.appendChild(enlace);
                    enlace.click();
                    enlace.remove();
                }
            } catch (error) {
                if (ventana) ventana.close();
                avisar(error.message, 'malo');
            }
            boton.disabled = false;
        };
        zona.appendChild(boton);
        return b;
    }

    function pintar(alFinal) {
        const info = estado.info;
        lista.innerHTML = '';
        if (estado.hayMas) {
            const mas = document.createElement('button');
            mas.className = 'boton-secundario ver-anteriores';
            mas.textContent = '⬆ Ver anteriores';
            mas.onclick = anteriores;
            lista.appendChild(mas);
        } else {
            // El principio de la conversación: la tarea tal como se asignó.
            const cabeza = document.createElement('div');
            cabeza.className = 'tarea';
            cabeza.innerHTML = '<div class="meta"></div>' + (info.tarea.descripcion ? '<div class="desc"></div>' : '');
            cabeza.querySelector('.meta').textContent = (info.tarea.creada_por || '') + ' → ' +
                (info.tarea.asignada_a || '') + (info.tarea.creada ? ' · ' + info.tarea.creada : '');
            if (info.tarea.descripcion) cabeza.querySelector('.desc').textContent = info.tarea.descripcion;
            lista.appendChild(cabeza);
        }
        if (info.producto && info.producto.id) lista.appendChild(cajaProductoTicket(info.producto));
        if (info.prestamo && info.prestamo.id) lista.appendChild(cajaPrestamoTicket(info.prestamo));
        if (info.plazo && info.plazo.id) lista.appendChild(cajaPlazoTicket(info.plazo));
        if (!estado.mensajes.length) {
            const vacio = document.createElement('div');
            vacio.className = 'vacio';
            vacio.textContent = info.puede_escribir ? 'Todavía no hay mensajes. Escribe el primero.' : 'Sin mensajes.';
            lista.appendChild(vacio);
        }
        estado.mensajes.forEach((m) => lista.appendChild(burbuja(m)));
        if (!info.puede_escribir) {
            const fin = document.createElement('div');
            fin.className = 'fin-conversacion';
            fin.textContent = (info.tarea.estado === 'no realizada' ? '⛔ Marcada como NO REALIZADA' : '🔒 Tarea cerrada') +
                (info.tarea.cerrada_por ? ' por ' + info.tarea.cerrada_por : '') +
                (info.tarea.cerrada ? ' · ' + info.tarea.cerrada : '') + '. Ya no se puede retomar.';
            lista.appendChild(fin);
        }
        if (alFinal) lista.scrollTop = lista.scrollHeight;
    }

    /* El ticket de un producto por aprobar (productos_aprobacion.py): como un préstamo
     * (Leonardo, 2026-11-20). El CEO deja el valor y las cuotas y APRUEBA o RECHAZA aquí
     * mismo; la deuda va a la nómina de la modelo y la API cierra el ticket. */
    function cajaProductoTicket(p) {
        const pesos = (n) => '$ ' + Number(n || 0).toLocaleString('es-CO');
        const pildora = { pendiente: ['Por aprobar', 'urgente'], aprobada: ['Aprobado', 'bien'],
                          rechazada: ['Rechazado', 'urgente'] }[p.estado] || [p.estado, ''];
        const cuotas = Number(p.cuotas || 1);
        const caja = document.createElement('div');
        caja.className = 'tarjeta tarjeta-falta producto-ticket';
        caja.innerHTML =
            '<div class="cabeza-falta"><b>🛍 ' + escapar(p.producto) + ' · ' + pesos(p.total) + '</b><span class="pildora ' +
                pildora[1] + '">' + escapar(pildora[0]) + '</span></div>' +
            '<div class="detalle-falta">' + (p.de_modelo ? 'Lo pide <b>' : 'Para <b>') + escapar(p.modelo) + '</b> · ' +
                (p.cuotas ? cuotas + ' cuota(s) de ' + pesos(Math.ceil(p.total / cuotas)) : 'sin cuotas') + '</div>' +
            '<div class="nota-falta">' + p.cantidad + ' × ' + pesos(p.precio_unitario) +
                (p.descontar && p.sede ? ' · Al aprobar baja el stock de ' + escapar(p.sede) : '') +
                (p.de_modelo ? '' : ' · Lo asignó ' + escapar(p.por)) + '</div>' +
            (p.puede_decidir
                ? '<div class="nota-falta" style="display:grid;grid-template-columns:auto 1fr;gap:6px 10px;align-items:center">' +
                  '<label>Valor</label><input class="pd-valor" inputmode="numeric" value="' + Number(p.total || 0) + '">' +
                  '<label>Cuotas</label><input class="pd-cuotas" type="number" min="1" max="' + (p.max_cuotas || 104) + '" value="' + cuotas + '">' +
                  '<span></span><span class="pd-cuota"></span></div>' +
                  '<div class="botones-falta"><button class="boton-principal aprobar">APROBAR</button>' +
                  '<button class="boton-secundario rechazar">RECHAZAR</button></div>'
                : '<div class="nota-falta">' + (p.estado === 'pendiente' ? 'Lo aprueba o lo rechaza el CEO.'
                    : (p.estado === 'aprobada' ? 'Aprobado' : 'Rechazado') +
                      (p.decidida_por ? ' por ' + escapar(p.decidida_por) : '') +
                      (p.motivo ? ': ' + escapar(p.motivo) : '') + '.') + '</div>');
        if (!p.puede_decidir) return caja;
        const valor = () => Number(String(caja.querySelector('.pd-valor').value).replace(/\D/g, '') || 0);
        const nCuotas = () => Math.max(1, Number(caja.querySelector('.pd-cuotas').value || 1));
        const pintarCuota = () => {
            caja.querySelector('.pd-cuota').textContent = valor()
                ? nCuotas() + ' cuota(s) de ' + pesos(Math.ceil(valor() / nCuotas())) + ' en la nómina' : 'Escribe el valor';
        };
        caja.querySelector('.pd-valor').oninput = pintarCuota;
        caja.querySelector('.pd-cuotas').oninput = pintarCuota;
        pintarCuota();
        const decidir = async (accion, cuerpoPedido) => {
            caja.querySelectorAll('button').forEach((b) => { b.disabled = true; });
            try {
                const r = await pedir('/api/personal/productos/' + encodeURIComponent(p.id) + '/' + accion, 'POST', cuerpoPedido);
                avisar(r.mensaje, 'bueno');
                if (typeof campana !== 'undefined' && campana.productos) { campana.productos -= 1; pintarGlobo(); }
                revisarTareas(true);
            } catch (error) {
                avisar(error.message, 'malo');
                caja.querySelectorAll('button').forEach((b) => { b.disabled = false; });
                return;
            }
            cargar(true).catch(() => {});
        };
        caja.querySelector('.aprobar').onclick = () => {
            const cuerpoPedido = { valor: String(valor()), cuotas: nCuotas() };
            if (!valor()) { avisar('Escribe el valor del producto.', 'malo'); return; }
            if (confirm('¿APROBAR «' + p.producto + '» para ' + p.modelo + ' por ' + pesos(valor()) + ' en ' +
                        cuerpoPedido.cuotas + ' cuota(s)? Queda en su nómina' +
                        (p.descontar && p.sede ? ' y baja el stock.' : '.'))) decidir('aprobar', cuerpoPedido);
        };
        caja.querySelector('.rechazar').onclick = () => {
            const motivo = prompt('¿Por qué se rechaza? (opcional; le llega a ' + (p.de_modelo ? p.modelo : p.por) + ')', '');
            if (motivo !== null) decidir('rechazar', { motivo: motivo });
        };
        return caja;
    }

    /* La solicitud de préstamo de una modelo (prestamos_solicitudes.py, 2026-11-17):
     * el CEO la APRUEBA (puede cambiar valor y cuotas) o la RECHAZA aquí mismo. */
    function cajaPrestamoTicket(p) {
        const pesos = (n) => '$ ' + Number(n || 0).toLocaleString('es-CO');
        const pildora = { pendiente: ['Por aprobar', 'urgente'], aprobada: ['Aprobado', 'bien'],
                          rechazada: ['Rechazado', 'urgente'] }[p.estado] || [p.estado, ''];
        const caja = document.createElement('div');
        caja.className = 'tarjeta tarjeta-falta producto-ticket';
        caja.innerHTML =
            '<div class="cabeza-falta"><b>💵 Préstamo de ' + pesos(p.valor) + '</b><span class="pildora ' + pildora[1] + '">' +
                escapar(pildora[0]) + '</span></div>' +
            '<div class="detalle-falta">Lo pide <b>' + escapar(p.modelo) + '</b> · ' + p.cuotas + ' cuota(s) de ' +
                pesos(Math.ceil(p.valor / Math.max(1, p.cuotas))) + '</div>' +
            '<div class="nota-falta">Motivo: ' + escapar(p.motivo) + '</div>' +
            (p.puede_decidir
                ? '<div class="nota-falta" style="display:grid;grid-template-columns:auto 1fr;gap:6px 10px;align-items:center">' +
                  '<label>Valor</label><input class="pr-valor" inputmode="numeric" value="' + Number(p.valor || 0) + '">' +
                  '<label>Cuotas</label><input class="pr-cuotas" type="number" min="1" max="' + (p.max_cuotas || 104) + '" value="' + Number(p.cuotas || 1) + '">' +
                  '<label>Responsable</label><input class="pr-resp" value="' + escapar(p.responsable || '') + '" placeholder="Caja menor o quien entrega">' +
                  '<span></span><label><input type="checkbox" class="pr-nocobrar"> No cobrar en el próximo pago</label></div>' +
                  '<div class="botones-falta"><button class="boton-principal aprobar">APROBAR</button>' +
                  '<button class="boton-secundario rechazar">RECHAZAR</button></div>'
                : '<div class="nota-falta">' + (p.estado === 'pendiente' ? 'Lo aprueba o lo rechaza el CEO.'
                    : (p.estado === 'aprobada' ? 'Aprobado' : 'Rechazado') +
                      (p.decidida_por ? ' por ' + escapar(p.decidida_por) : '') +
                      (p.motivo_rechazo ? ': ' + escapar(p.motivo_rechazo) : '') + '.') + '</div>');
        if (!p.puede_decidir) return caja;
        const decidir = async (accion, cuerpoPedido) => {
            caja.querySelectorAll('button').forEach((b) => { b.disabled = true; });
            try {
                const r = await pedir('/api/personal/prestamos/' + encodeURIComponent(p.id) + '/' + accion, 'POST', cuerpoPedido);
                avisar(r.mensaje, 'bueno');
                revisarTareas(true);
            } catch (error) {
                avisar(error.message, 'malo');
                caja.querySelectorAll('button').forEach((b) => { b.disabled = false; });
                return;
            }
            cargar(true).catch(() => {});
        };
        caja.querySelector('.aprobar').onclick = () => {
            const cuerpoPedido = {
                valor: caja.querySelector('.pr-valor').value, cuotas: Number(caja.querySelector('.pr-cuotas').value || 1),
                responsable: caja.querySelector('.pr-resp').value, no_cobrar_proximo: caja.querySelector('.pr-nocobrar').checked,
            };
            if (confirm('¿APROBAR el préstamo de ' + pesos(String(cuerpoPedido.valor).replace(/\D/g, '')) + ' a ' + p.modelo +
                        ' en ' + cuerpoPedido.cuotas + ' cuota(s)? La nómina descuenta la cuota sola.')) decidir('aprobar', cuerpoPedido);
        };
        caja.querySelector('.rechazar').onclick = () => {
            const motivo = prompt('¿Por qué se rechaza? (opcional; le llega a ' + p.modelo + ')', '');
            if (motivo !== null) decidir('rechazar', { motivo: motivo });
        };
        return caja;
    }

    /* ⏳ La solicitud de más plazo del personal (plazo_solicitudes.py, 2026-12-05):
     * el CEO la APRUEBA, con la fecha y la hora pedidas o las que él ponga (2026-12-07), o la RECHAZA. */
    function cajaPlazoTicket(p) {
        const pildora = { pendiente: ['Por aprobar', 'urgente'], aprobada: ['Aprobada', 'bien'],
                          rechazada: ['Rechazada', 'urgente'] }[p.estado] || [p.estado, ''];
        const caja = document.createElement('div');
        caja.className = 'tarjeta tarjeta-falta producto-ticket';
        caja.innerHTML =
            '<div class="cabeza-falta"><b>⏳ Plazo hasta el ' + escapar(p.fecha_texto || p.fecha) + ' · ' +
                escapar(p.hora_texto) + '</b><span class="pildora ' + pildora[1] + '">' + escapar(pildora[0]) + '</span></div>' +
            '<div class="detalle-falta">Lo pide <b>' + escapar(p.monitor) + '</b>' +
                (p.tarea_titulo ? ' para la tarea <b>«' + escapar(p.tarea_titulo) + '»</b>' : ' para sus tareas pendientes') +
                (p.cambiada_por_ceo ? ' · había pedido ' + escapar(p.fecha_pedida) + ' ' + escapar(p.hora_pedida) : '') + '</div>' +
            '<div class="nota-falta"><b>' + escapar(p.titulo) + '</b> · ' + escapar(p.duracion) + '<br>' +
                escapar(p.descripcion) + '</div>' +
            (p.puede_decidir
                ? '<div class="nota-falta">Puedes cambiar la fecha y la hora antes de aprobar. Al aprobar, ' +
                  (p.tarea_titulo ? 'esa tarea pasa' : 'sus tareas pendientes que vencían antes pasan') +
                  ' a vencer ahí.</div>' +
                  '<div class="nota-falta" style="display:grid;grid-template-columns:auto 1fr;gap:6px 10px;align-items:center">' +
                  '<label>Fecha</label><input type="date" class="pl-fecha" value="' + escapar(p.fecha) + '" min="' +
                      escapar(p.hoy || '') + '" max="' + escapar(p.max_fecha || '') + '">' +
                  '<label>Hora de entrega</label><input type="time" class="pl-hora" value="' + escapar(p.hora) + '"></div>' +
                  '<div class="botones-falta"><button class="boton-principal aprobar">APROBAR</button>' +
                  '<button class="boton-secundario rechazar">RECHAZAR</button></div>'
                : '<div class="nota-falta">' + (p.estado === 'pendiente' ? 'La aprueba o la rechaza el CEO.'
                    : (p.estado === 'aprobada' ? 'Aprobada' : 'Rechazada') +
                      (p.decidida_por ? ' por ' + escapar(p.decidida_por) : '') +
                      (p.estado === 'aprobada' ? ' · ' + p.n_extendidas + ' tarea(s) con plazo corrido' : '') +
                      (p.motivo_rechazo ? ': ' + escapar(p.motivo_rechazo) : '') + '.') + '</div>');
        if (!p.puede_decidir) return caja;
        const decidir = async (accion, cuerpoPedido) => {
            caja.querySelectorAll('button').forEach((b) => { b.disabled = true; });
            try {
                const r = await pedir('/api/personal/plazo/' + encodeURIComponent(p.id) + '/' + accion, 'POST', cuerpoPedido);
                avisar(r.mensaje, 'bueno');
            } catch (error) {
                avisar(error.message, 'malo');
                caja.querySelectorAll('button').forEach((b) => { b.disabled = false; });
                return;
            }
            cargar(true).catch(() => {});
        };
        caja.querySelector('.aprobar').onclick = () => {
            const fecha = caja.querySelector('.pl-fecha').value, hora = caja.querySelector('.pl-hora').value;
            if (!fecha || !hora) { avisar('Elige la fecha y la hora.', 'malo'); return; }
            if (confirm('¿APROBAR el plazo hasta el ' + fecha + ' a las ' + hora + ' para ' + p.monitor + '?')) {
                decidir('aprobar', { fecha: fecha, hora: hora });
            }
        };
        caja.querySelector('.rechazar').onclick = () => {
            const motivo = prompt('¿Por qué se rechaza? (opcional; le llega a ' + p.monitor + ')', '');
            if (motivo !== null) decidir('rechazar', { motivo: motivo });
        };
        return caja;
    }

    function pintarPie() {
        const info = estado.info;
        capa.querySelector('h3').textContent = info.tarea.titulo || t.titulo || 'Tarea';
        capa.querySelector('.sub').textContent = 'Con ' + (info.con || '¿?') + ' · ' + info.tarea.estado;
        if (!info.puede_escribir) { pie.innerHTML = ''; return; }
        if (pie.querySelector('textarea')) {
            pie.querySelector('.cerrar-tarea').classList.toggle('oculto', !info.puede_cerrar);
            pie.querySelector('.no-realizada').classList.toggle('oculto', !info.puede_cerrar || !!info.tarea.ticket);
            return;
        }
        pie.innerHTML =
            '<div class="archivo-elegido oculto"></div>' +
            '<div class="fila-escribir">' +
            '  <button class="boton-secundario adjuntar" title="Adjuntar foto, video, PDF o Excel">📎</button>' +
            '  <textarea maxlength="4000" rows="3" placeholder="Escribe tu respuesta"></textarea>' +
            '  <button class="boton-principal enviar">Enviar</button>' +
            '</div>' +
            '<input type="file" class="oculto" accept="' + ACEPTA_ARCHIVOS + '">' +
            '<button class="boton-secundario cerrar-tarea' + (info.puede_cerrar ? '' : ' oculto') + '">' +
                (info.tarea.ticket ? '🔒 Finalizar ticket' : '🔒 Cerrar tarea') + '</button>' +
            '<button class="boton-secundario no-realizada' + (info.puede_cerrar && !info.tarea.ticket ? '' : ' oculto') +
                '">⛔ No realizada</button>';
        const entrada = pie.querySelector('input[type=file]');
        const elegido = pie.querySelector('.archivo-elegido');
        const texto = pie.querySelector('textarea');
        const enviar = pie.querySelector('.enviar');
        let archivo = null;
        const pintarArchivo = () => {
            elegido.classList.toggle('oculto', !archivo);
            elegido.innerHTML = archivo ? '📎 ' + escapar(archivo.name) + ' · ' + pesoLegible(archivo.size) +
                ' <button class="cerrar" title="Quitar">✕</button>' : '';
            if (archivo) elegido.querySelector('button').onclick = () => { archivo = null; pintarArchivo(); };
        };
        pie.querySelector('.adjuntar').onclick = () => entrada.click();
        entrada.onchange = () => { archivo = entrada.files[0] || null; entrada.value = ''; pintarArchivo(); };
        enviar.onclick = async () => {
            if (!texto.value.trim() && !archivo) { avisar('Escribe un mensaje o adjunta un archivo.', 'malo'); return; }
            enviar.disabled = true;
            enviar.textContent = archivo ? 'Subiendo…' : 'Enviando…';
            try {
                const formulario = new FormData();
                formulario.append('texto', texto.value);
                if (archivo) formulario.append('archivo', archivo, archivo.name);
                const r = await pedirFormulario(ruta, formulario);
                texto.value = '';
                archivo = null;
                pintarArchivo();
                if (!estado.mensajes.some((m) => m.id === r.mensaje.id)) estado.mensajes.push(r.mensaje);
                pintar(true);
            } catch (error) { avisar(error.message, 'malo'); }
            enviar.disabled = false;
            enviar.textContent = 'Enviar';
        };
        pie.querySelector('.no-realizada').onclick = async (e) => {
            e.target.disabled = true;
            // Terminada, la conversación ya no se abre: se vuelve a la lista.
            try { if (await marcarNoRealizada(info.tarea)) { salir(); return; } } catch (error) { avisar(error.message, 'malo'); }
            e.target.disabled = false;
        };
        pie.querySelector('.cerrar-tarea').onclick = async (e) => {
            if (!confirm(info.tarea.ticket ? '¿Finalizar el ticket? Ya no se podrá escribir en él.'
                         : '¿Cerrar la tarea? Ya no se podrá retomar ni escribir en ella.')) return;
            e.target.disabled = true;
            try {
                const r = await pedir('/api/personal/tareas/' + encodeURIComponent(t.id) + '/cerrar', 'POST');
                avisar(r.mensaje, 'bueno');
                salir();
            } catch (error) { avisar(error.message, 'malo'); e.target.disabled = false; }
        };
    }

    /* Los 20 últimos. Lo de «Ver anteriores» que ya estaba se conserva. */
    async function cargar(forzar) {
        const datos = await pedir(ruta);
        if (!estado.vivo) return;
        const primero = datos.mensajes.length ? datos.mensajes[0].ts : '';
        const antiguos = primero ? estado.mensajes.filter((m) => m.ts && m.ts < primero) : [];
        const antes = estado.mensajes.map((m) => m.id).join(',');
        const mensajes = antiguos.concat(datos.mensajes);
        const cambio = forzar === true || !estado.info || antes !== mensajes.map((m) => m.id).join(',') ||
            datos.puede_escribir !== estado.info.puede_escribir;
        const abajo = !estado.info || lista.scrollHeight - lista.scrollTop - lista.clientHeight < 80;
        estado.mensajes = mensajes;
        if (!antiguos.length) estado.hayMas = datos.hay_mas;
        estado.info = datos;
        pintarPie();
        if (cambio) pintar(abajo);
    }

    async function anteriores() {
        const primero = estado.mensajes[0];
        if (!primero) return;
        try {
            const datos = await pedir(ruta + '?antes=' + encodeURIComponent(primero.ts));
            const alto = lista.scrollHeight;
            estado.mensajes = datos.mensajes.concat(estado.mensajes);
            estado.hayMas = datos.hay_mas;
            pintar(false);
            lista.scrollTop = lista.scrollHeight - alto;
        } catch (error) { avisar(error.message, 'malo'); }
    }

    cargar().catch((error) => {
        lista.innerHTML = '<div class="vacio"></div>';
        lista.firstChild.textContent = error.message;
    });
    estado.reloj = setInterval(() => {
        if (document.visibilityState === 'visible' && estado.info && estado.info.puede_escribir) {
            cargar().catch((error) => {
                // La modelo borró su ticket (o alguien la tarea): se cierra.
                if (error.codigo === 404) {
                    const ticket = estado.info.tarea && estado.info.tarea.ticket;
                    avisar((ticket ? 'Este ticket' : 'Esta tarea') + ' ya no existe: se eliminó.', 'malo');
                    salir();
                }
            });
        }
    }, CADA_MS_CONVERSACION);
}

/* «⏰ Tienes tareas pendientes desde hace más de 24 horas». Una vez cada
 * vez que se abre la web; la API devuelve vacío fuera del turno. */
const CLAVE_RECORDATORIO = 'recordatorio_tareas_visto';

async function recordarTareas() {
    try { if (sessionStorage.getItem(CLAVE_RECORDATORIO)) return; } catch (e) { /* sin storage */ }
    let datos;
    try { datos = await pedir('/api/personal/tareas/recordatorio'); } catch (e) { return; }
    if (!datos.tareas || !datos.tareas.length) return;
    try { sessionStorage.setItem(CLAVE_RECORDATORIO, '1'); } catch (e) { /* sin storage */ }
    const capas = document.getElementById('capas-personal');
    if (!capas || capas.innerHTML) return;          // ya hay algo abierto encima
    const n = datos.tareas.length;
    capas.innerHTML =
        '<div class="velo"></div><div class="hoja recordatorio-tareas">' +
        '  <div class="hoja-cabecera"><h3>⏰ ' + (n === 1 ? 'Tienes 1 tarea pendiente' :
            'Tienes ' + n + ' tareas pendientes') + ' desde hace más de 24 horas</h3>' +
        '  <button class="cerrar" title="Cerrar">✕</button></div>' +
        '  <div class="hoja-cuerpo"><ul class="lista-recordatorio">' +
        datos.tareas.map((t) => '<li><b>' + escapar(t.titulo) + '</b><span>' +
            (t.ticket ? '🎫 ' : 'De ') + escapar(t.de || '¿?') + (t.creada ? ' · ' + escapar(t.creada) : '') +
            '</span></li>').join('') +
        '  </ul><div class="meta">Ponla «En curso» para que deje de salir este recordatorio.</div>' +
        '  <button class="boton-principal ver-tareas" style="margin-top:14px">Ver tareas</button></div></div>';
    const cerrar = () => { capas.innerHTML = ''; };
    capas.querySelector('.velo').onclick = cerrar;
    capas.querySelector('.cerrar').onclick = cerrar;
    capas.querySelector('.ver-tareas').onclick = () => { cerrar(); abrirCampana(); };
}

// =======================================================================
// TICKETS AL CEO: TIPOS DE SOLICITUD Y LOS DEL PERSONAL (2026-10-12)
// =======================================================================
async function cargarTipos() {
    campana.tipos = await pedir('/api/personal/tickets/tipos');
    return campana.tipos;
}

/* El CEO agrega, cambia de nombre o borra los tipos (los tickets que ya
 * llegaron se quedan con el tipo con que se mandaron). */
async function abrirTiposSolicitud(alGuardar) {
    let datos;
    try { datos = await cargarTipos(); } catch (error) { avisar(error.message, 'malo'); return; }
    const capa = document.createElement('div');
    capa.className = 'capa-conversacion';
    capa.innerHTML = '<div class="velo"></div><div class="hoja">' +
        '<div class="hoja-cabecera"><h3>⚙ Tipos de solicitud</h3><button class="cerrar" title="Cerrar">✕</button></div>' +
        '<div class="hoja-cuerpo"><div class="meta" style="margin-bottom:10px">Los ven las modelos y el personal al ' +
        'mandarte un ticket. Con «' + escapar(datos.otra || 'OTRA') + '» el asunto es obligatorio.</div>' +
        '<div class="lista-tipos"></div>' +
        '<button class="boton-secundario agregar-tipo" style="margin-top:8px">＋ Agregar tipo</button>' +
        '<button class="boton-principal guardar-tipos" style="margin-top:14px">Guardar</button></div></div>';
    document.getElementById('capas-personal').appendChild(capa);
    const lista = capa.querySelector('.lista-tipos');
    const fila = (valor) => {
        const f = document.createElement('div');
        f.className = 'fila-tipo';
        f.innerHTML = '<input maxlength="80"><button class="cerrar" title="Eliminar">🗑</button>';
        f.querySelector('input').value = valor || '';
        f.querySelector('button').onclick = () => {
            if (confirm('¿Eliminar el tipo «' + (f.querySelector('input').value || '') + '»?')) f.remove();
        };
        lista.appendChild(f);
        return f;
    };
    (datos.tipos || []).forEach(fila);
    const cerrar = () => capa.remove();
    capa.querySelector('.velo').onclick = cerrar;
    capa.querySelector('.cerrar').onclick = cerrar;
    capa.querySelector('.agregar-tipo').onclick = () => fila('').querySelector('input').focus();
    capa.querySelector('.guardar-tipos').onclick = async (e) => {
        const tipos = Array.from(lista.querySelectorAll('input')).map((i) => i.value.trim()).filter(Boolean);
        e.target.disabled = true;
        try {
            const r = await pedir('/api/personal/tickets/tipos', 'POST', { tipos: tipos });
            campana.tipos = Object.assign({}, campana.tipos, { tipos: r.tipos });
            avisar(r.mensaje, 'bueno');
            cerrar();
            if (alGuardar) alGuardar();
        } catch (error) { avisar(error.message, 'malo'); e.target.disabled = false; }
    };
}

/* Sin tildes y en minúsculas, para buscar la modelo. */
function textoBusqueda(texto) {
    return String(texto || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

/* El formulario del ticket del personal: el mismo de las modelos. Con
 * `porModelo`, primero se elige la modelo y el ticket queda como suyo
 * (le aparece en su TICKET CEO; el CEO ve quién lo envió). 2026-10-16. */
async function formularioTicket(contenedor, alEnviar, porModelo) {
    let datos, modelos = [];
    try {
        datos = await cargarTipos();
        if (porModelo) modelos = (await pedir('/api/personal/tickets/modelos')).modelos || [];
    } catch (error) { avisar(error.message, 'malo'); return; }
    if (porModelo && !modelos.length) { avisar('No tienes modelos a las que mandarles un ticket.', 'malo'); return; }
    const otra = datos.otra || 'OTRA';
    const fotos = [];            // {archivo, vista}
    const archivos = [];         // videos y PDF
    contenedor.innerHTML =
        (porModelo ? '<div class="campo"><label>Modelo (queda como si ella lo enviara)</label>' +
            '<input class="k-buscar" placeholder="Buscar por nombre, apellido o cédula…" autocomplete="off">' +
            '<select class="k-modelo" style="margin-top:6px"></select></div>' : '') +
        '<div class="campo"><label>Tipo de solicitud</label><select class="k-tipo"><option value="">Elige el tipo…</option>' +
        (datos.tipos || []).map((x) => '<option>' + escapar(x) + '</option>').join('') + '</select></div>' +
        '<div class="campo"><label class="k-etiqueta">Asunto (opcional)</label><input class="k-asunto" maxlength="200"></div>' +
        '<div class="campo"><label>Cuéntale qué pasa (opcional)</label><textarea class="k-detalle" maxlength="4000"></textarea></div>' +
        '<div class="campo"><label>Adjuntos (opcional): hasta 6 fotos y 4 videos o PDF</label>' +
        '<button class="boton-secundario k-adjuntar">📎 Adjuntar</button>' +
        '<input type="file" class="oculto k-archivo" accept="image/*,video/*,application/pdf,.pdf" multiple>' +
        '<div class="miniaturas k-lista"></div></div>' +
        '<button class="boton-principal k-enviar">Enviar al CEO</button>' +
        '<button class="boton-secundario k-cancelar" style="margin-top:8px;width:100%">Cancelar</button>';
    const $ = (x) => contenedor.querySelector(x);
    if (porModelo) {
        const pintarModelos = () => {
            const buscado = textoBusqueda($('.k-buscar').value).trim();
            const antes = $('.k-modelo').value;
            const lista = modelos.filter((m) => !buscado ||
                textoBusqueda(m.nombre + ' ' + m.cedula + ' ' + (m.jornada || '')).indexOf(buscado) >= 0);
            $('.k-modelo').innerHTML = '<option value="">' + (lista.length ? 'Elige la modelo… (' + lista.length + ')' : 'Ninguna coincide') + '</option>' +
                lista.map((m) => '<option value="' + escapar(m.cedula) + '">' + escapar(m.nombre) +
                    ' · ' + escapar(m.jornada || '') + ' · ' + escapar(m.cedula) + '</option>').join('');
            if (lista.length === 1) $('.k-modelo').value = lista[0].cedula;
            else if (lista.some((m) => m.cedula === antes)) $('.k-modelo').value = antes;
        };
        $('.k-buscar').oninput = pintarModelos;
        pintarModelos();
    }
    $('.k-tipo').onchange = () => {
        $('.k-etiqueta').textContent = $('.k-tipo').value === otra ? 'Asunto (obligatorio con «' + otra + '»)' : 'Asunto (opcional)';
    };
    const pintarLista = () => {
        $('.k-lista').innerHTML = fotos.map((f) => '<img src="' + f.vista + '" alt="">').join('') +
            archivos.map((a) => '<span class="meta">' + (a.type === 'application/pdf' ? '📄 ' : '🎬 ') + escapar(a.name) + '</span>').join('');
    };
    $('.k-adjuntar').onclick = () => $('.k-archivo').click();
    $('.k-archivo').onchange = async (e) => {
        for (const archivo of Array.from(e.target.files || [])) {
            if ((archivo.type || '').indexOf('image/') === 0) {
                if (fotos.length >= 6) { avisar('Como mucho 6 fotos.', 'malo'); continue; }
                try { fotos.push({ archivo: archivo, vista: await comprimir(archivo) }); } catch (error) { avisar(error.message, 'malo'); }
            } else if (archivos.length < 4) archivos.push(archivo);
            else avisar('Como mucho 4 videos o PDF.', 'malo');
        }
        e.target.value = '';
        pintarLista();
    };
    $('.k-cancelar').onclick = () => alEnviar();
    $('.k-enviar').onclick = async () => {
        const tipo = $('.k-tipo').value;
        const asunto = $('.k-asunto').value.trim();
        const cedula = porModelo ? $('.k-modelo').value : '';
        if (porModelo && !cedula) { avisar('Elige la modelo.', 'malo'); return; }
        if (!tipo) { avisar('Elige el tipo de solicitud.', 'malo'); return; }
        if (tipo === otra && !asunto) { avisar('Con «' + otra + '», escribe el asunto.', 'malo'); return; }
        const formulario = new FormData();
        if (cedula) formulario.append('cedula', cedula);
        formulario.append('tipo', tipo);
        formulario.append('asunto', asunto);
        formulario.append('detalle', $('.k-detalle').value);
        formulario.append('vistas', JSON.stringify(fotos.map((f) => f.vista)));
        fotos.forEach((f) => formulario.append('fotos', f.archivo, f.archivo.name || 'foto.jpg'));
        archivos.forEach((a) => formulario.append('archivos', a, a.name || 'archivo'));
        const boton = $('.k-enviar');
        boton.disabled = true;
        boton.textContent = 'Enviando…';
        try {
            const r = await pedirFormulario('/api/personal/tickets/nuevo', formulario);
            avisar(r.mensaje || 'Ticket enviado al CEO.', 'bueno');
            alEnviar();
        } catch (error) {
            avisar(error.message, 'malo');
            boton.disabled = false;
            boton.textContent = 'Enviar al CEO';
        }
    };
}

/* ⏳ «Solicitar más plazo» (api/plazo_solicitudes.py, 2026-12-05): todo obligatorio.
 * Desde 2026-12-07 con FECHA en el calendario (hoy a 30 días) y hora de entrega. No cambia
 * nada aún: le llega al CEO como ticket, que aprueba (y puede cambiar fecha y hora). Con
 * `tarea` ({tarea, titulo}, desde la tarjeta) es solo para esa tarea; si no, para todas
 * sus pendientes que vencían antes. */
async function formularioPlazo(contenedor, alTerminar, tarea) {
    tarea = tarea && tarea.tarea ? tarea : null;
    let opciones, mias;
    try {
        [opciones, mias] = await Promise.all([pedir('/api/personal/plazo/opciones'), pedir('/api/personal/plazo/mias')]);
    } catch (error) { avisar(error.message, 'malo'); alTerminar(); return; }
    const historial = (mias.solicitudes || []).slice(0, 5).map((s) =>
        '<div class="meta">' + ({ pendiente: '⏳', aprobada: '✅', rechazada: '❌' }[s.estado] || '') + ' ' +
        'hasta el ' + escapar(s.fecha_texto || s.fecha) + ' ' + escapar(s.hora_texto) + ' · ' + escapar(s.titulo) + ' · ' +
        escapar(s.estado) + (s.motivo_rechazo ? ': ' + escapar(s.motivo_rechazo) : '') + '</div>').join('');
    const ahora = new Date();
    const sugerida = new Date(ahora.getTime() + 2 * 3600000);
    const dosCifras = (n) => String(n).padStart(2, '0');
    const horaSugerida = sugerida.getDate() === ahora.getDate() ? dosCifras(sugerida.getHours()) + ':' +
        dosCifras(Math.ceil(sugerida.getMinutes() / 15) * 15 % 60) : '23:59';
    const hoy = opciones.hoy || (ahora.getFullYear() + '-' + dosCifras(ahora.getMonth() + 1) + '-' + dosCifras(ahora.getDate()));
    contenedor.innerHTML =
        '<h3 style="margin:4px 0 6px">⏳ Solicitar más plazo</h3>' +
        (tarea ? '<div class="desc" style="margin-bottom:8px">Para la tarea <b>«' + escapar(tarea.titulo || '') + '»</b></div>' : '') +
        '<div class="meta" style="margin-bottom:10px">Cuéntale al CEO en qué estuviste y elige hasta cuándo necesitas. ' +
        'Si lo aprueba (puede cambiar la fecha y la hora), ' + (tarea ? 'esa tarea pasa' :
        'tus tareas pendientes que vencían antes pasan') + ' a vencer ahí.</div>' +
        (mias.pendiente ? '<div class="vacio">Ya tienes una solicitud esperando al CEO. Espera su respuesta.</div>' :
        '<div class="campo"><label>Título de la actividad</label><input class="p-titulo" maxlength="120" ' +
            'placeholder="Ej: Capacitación a modelo nueva"></div>' +
        '<div class="campo"><label>Duración de la actividad</label><select class="p-duracion"><option value="">Elige…</option>' +
            (opciones.duraciones || []).map((d) => '<option value="' + d.valor + '">' + escapar(d.texto) + '</option>').join('') +
            '</select></div>' +
        '<div class="campo"><label>Descripción de lo realizado</label><textarea class="p-descripcion" maxlength="1500"></textarea></div>' +
        '<div class="campo"><label>Fecha de entrega (calendario)</label>' +
            '<input type="date" class="p-fecha" value="' + escapar(hoy) + '" min="' + escapar(hoy) + '" max="' +
            escapar(opciones.max_fecha || '') + '"></div>' +
        '<div class="campo"><label>Hora de entrega</label>' +
            '<input type="time" class="p-hora" value="' + horaSugerida + '"></div>' +
        '<button class="boton-principal p-enviar">Enviar al CEO</button>') +
        '<button class="boton-secundario p-cancelar" style="margin-top:8px;width:100%">Volver</button>' +
        (historial ? '<div class="titulo-seccion" style="margin-top:14px">Tus últimas solicitudes</div>' + historial : '');
    const $ = (x) => contenedor.querySelector(x);
    $('.p-cancelar').onclick = () => alTerminar();
    if (mias.pendiente) return;
    $('.p-enviar').onclick = async () => {
        const pedido = { titulo: $('.p-titulo').value.trim(), duracion_min: Number($('.p-duracion').value || 0),
                         descripcion: $('.p-descripcion').value.trim(), hora: $('.p-hora').value,
                         fecha: $('.p-fecha').value, tarea: tarea ? tarea.tarea : '' };
        if (pedido.titulo.length < 3) { avisar('Escribe el título de la actividad.', 'malo'); return; }
        if (!pedido.duracion_min) { avisar('Elige cuánto duró la actividad.', 'malo'); return; }
        if (pedido.descripcion.length < 5) { avisar('Describe lo que realizaste.', 'malo'); return; }
        if (!pedido.fecha) { avisar('Elige la fecha en el calendario.', 'malo'); return; }
        if (!pedido.hora) { avisar('Elige la hora de entrega.', 'malo'); return; }
        const boton = $('.p-enviar');
        boton.disabled = true;
        boton.textContent = 'Enviando…';
        try {
            const r = await pedir('/api/personal/plazo', 'POST', pedido);
            avisar(r.mensaje || 'Solicitud enviada al CEO.', 'bueno');
            alTerminar(true);
        } catch (error) {
            avisar(error.message, 'malo');
            boton.disabled = false;
            boton.textContent = 'Enviar al CEO';
        }
    };
}

function tarjetaMiTicket(t, alCambiar) {
    const caja = document.createElement('div');
    caja.className = 'tarea' + (t.nuevo ? ' nueva' : '');
    const estado = t.abierto ? (t.respuesta ? 'respondido' : 'pendiente') : (t.estado === 'cerrada' ? 'finalizado' : 'cerrado');
    caja.innerHTML = '<div class="cabeza"><div class="t"></div><span class="pildora ' +
        (t.abierto && !t.respuesta ? '' : 'bien') + '">' + estado + '</span></div>' +
        '<div class="meta">' + escapar(t.tipo_solicitud || '') + ' · enviado ' + escapar(t.creada || 'ahora') + '</div>' +
        (t.respuesta ? '<div class="desc ultima-respuesta"></div>' : '') + '<div class="botones"></div>';
    caja.querySelector('.t').textContent = t.asunto || '';
    if (t.respuesta) caja.querySelector('.ultima-respuesta').textContent = '💬 ' + (t.respondida_por || 'CEO') + ': ' + t.respuesta;
    if (t.con_conversacion || t.num_respuestas) {
        const b = document.createElement('button');
        b.className = 'boton-principal boton-conversacion';
        b.textContent = '💬 Conversación' + (t.num_respuestas ? ' (' + t.num_respuestas + ')' : '');
        b.onclick = () => abrirConversacion({ id: t.id, titulo: t.asunto }, () => revisarTareas(true).then(alCambiar));
        caja.querySelector('.botones').appendChild(b);
    }
    return caja;
}

function abrirCampana(pestanaInicial) {
    const yo = ficha();
    const capas = document.getElementById('capas-personal');
    capas.innerHTML =
        '<div class="velo"></div><div class="hoja">' +
        '  <div class="hoja-cabecera"><h3>🔔 Tareas</h3><button class="cerrar" title="Cerrar">✕</button></div>' +
        '  <div class="hoja-cuerpo">' +
        '    <div class="pestanas">' +
        '      <button class="pestana" data-p="recibidas">Para mí</button>' +
        (yo.puede_asignar || yo.puede_asignar_modelo ? '<button class="pestana" data-p="enviadas">Enviadas</button>' : '') +
        (yo.puede_asignar ? '<button class="pestana" data-p="semana">🗓 Semana</button>' +
                            '<button class="pestana" data-p="nueva">＋ Asignar</button>' : '') +
        (esCeo() ? '' : '<button class="pestana" data-p="tickets">🎫 Mis tickets</button>' +
                        '<button class="pestana" data-p="faltas">⚠️ Faltas</button>') +
        (yo.ve_vistas_ceo ? '<button class="pestana" data-p="productos">🛍 Productos</button>' : '') +
        '<button class="pestana" data-p="alertas">⚡ Error Conexión</button>' +
        '    </div><div class="cuerpo-pestana"></div>' +
        '  </div></div>';
    const cuerpo = capas.querySelector('.cuerpo-pestana');
    const cerrar = () => { capas.innerHTML = ''; campana.abierta = null; };
    capas.querySelector('.velo').onclick = cerrar;
    capas.querySelector('.cerrar').onclick = cerrar;

    const hoja = {
        // Algunos botones la abren como onclick y aquí llega el evento: solo vale un texto.
        pestana: typeof pestanaInicial === 'string' ? pestanaInicial : 'recibidas',
        filtro: 'pendientes',
        persona: '',                 // «Enviadas»: solo las de esta persona
        resumen: false,              // «Enviadas»: viendo «📊 Por persona»
        periodo: 'este_mes',
        personas: [],
        historial: null,             // {filtro, tareas, hay_mas}: las cerradas de «Para mí»
        tipo: '',                    // el CEO: solo los tickets de este tipo de solicitud
        semana: '',                  // «Semana»: el lunes que se está viendo
        plazo: false,                // «Para mí»: el formulario de ⏳ Solicitar más plazo
        pintar() {
            capas.querySelectorAll('.pestana').forEach((b) => b.classList.toggle('activa', b.dataset.p === hoja.pestana));
            if (hoja.pestana === 'recibidas') pintarRecibidas();
            else if (hoja.pestana === 'enviadas') pintarEnviadas();
            else if (hoja.pestana === 'tickets') pintarMisTickets();
            else if (hoja.pestana === 'semana') pintarSemana();
            else if (hoja.pestana === 'faltas') pintarFaltas();
            else if (hoja.pestana === 'productos') pintarProductos();
            else if (hoja.pestana === 'alertas') pintarAlertas();
            else pintarNueva();
        },
    };
    campana.abierta = hoja;
    capas.querySelectorAll('.pestana').forEach((b) => { b.onclick = () => { hoja.pestana = b.dataset.p; hoja.plazo = false; hoja.pintar(); }; });

    /* La fila de filtros, encima de la lista. Cambiar de filtro repinta. */
    function barraFiltros() {
        const barra = document.createElement('div');
        barra.className = 'filtros-tareas';
        FILTROS_TAREA.forEach((f) => {
            const b = document.createElement('button');
            b.className = 'filtro-tarea' + (f.id === hoja.filtro ? ' activo' : '');
            b.textContent = f.texto;
            b.onclick = () => { hoja.filtro = f.id; hoja.pintar(); };
            barra.appendChild(b);
        });
        cuerpo.appendChild(barra);
    }

    /* El CEO: un tipo elegido deja solo los tickets de ese tipo. */
    function pasaTipo(t) {
        return !hoja.tipo || (t.ticket && (t.tipo_solicitud || 'OTRA') === hoja.tipo);
    }

    function barraTipos() {
        const fila = document.createElement('div');
        fila.className = 'filtros-tareas fila-tipos';
        const selector = document.createElement('select');
        selector.className = 'filtro-persona';
        const pintar = () => {
            const tipos = (campana.tipos && campana.tipos.tipos) || [];
            selector.innerHTML = '<option value="">🎫 Todos los tipos</option>' +
                tipos.map((x) => '<option>' + escapar(x) + '</option>').join('');
            selector.value = hoja.tipo;
        };
        pintar();
        if (!campana.tipos) cargarTipos().then(pintar).catch(() => {});
        selector.onchange = () => { hoja.tipo = selector.value; hoja.pintar(); };
        fila.appendChild(selector);
        // El editor de los tipos vive en el módulo MIS TICKETS (Leonardo, 2026-10-12).
        cuerpo.appendChild(fila);
    }

    /* «⚡ Error Conexión»: las alertas automáticas de las modelos (OBS, Drive,
     * conexión…). Mirarlas las da por vistas: la campana deja de contarlas. */
    function pintarAlertas() {
        marcarAlertasVistas();
        pintarGlobo();
        cuerpo.innerHTML = campana.alertas.length ? '' : '<div class="vacio">No han llegado alertas de conexión. 🎉</div>';
        campana.alertas.slice(0, 150).forEach((a) => {
            const caja = document.createElement('div');
            caja.className = 'tarjeta tarjeta-falta';
            caja.innerHTML =
                '<div class="cabeza-falta"><b>' + escapar(a.nombre || a.cedula) + '</b>' +
                '<span class="pildora urgente">⚡ Error</span></div>' +
                '<div class="detalle-falta">' + escapar(a.texto) + '</div>' +
                '<div class="nota-falta">' + escapar((a.fecha || '') + ' ' + (a.hora || '')) + '</div>' +
                '<div class="botones"><a class="boton-secundario" href="personal_chat.html?cedula=' +
                encodeURIComponent(a.cedula) + '">💬 Abrir su chat</a></div>';
            cuerpo.appendChild(caja);
        });
    }

    /* «🛍 Productos»: lo que el personal le asignó a una modelo y espera al CEO
     * (productos_aprobacion.py de la API). No es deuda hasta que diga APROBAR. */
    async function pintarProductos() {
        cuerpo.innerHTML = '<div class="cargando"><span class="girando">◌</span> Cargando…</div>';
        let datos;
        try {
            datos = await pedir('/api/personal/productos');
        } catch (error) {
            cuerpo.innerHTML = '<div class="vacio">' + escapar(error.message) + '</div>';
            return;
        }
        if (hoja.pestana !== 'productos') return;
        campana.productos = datos.puede_decidir ? datos.solicitudes.length : 0;
        pintarGlobo();
        cuerpo.innerHTML = datos.solicitudes.length ? '' : '<div class="vacio">No hay productos por aprobar. 🎉</div>';
        datos.solicitudes.forEach((s) => cuerpo.appendChild(tarjetaProducto(s, datos.puede_decidir)));
    }

    function tarjetaProducto(s, puedeDecidir) {
        const pesos = (n) => '$ ' + Number(n || 0).toLocaleString('es-CO');
        const caja = document.createElement('div');
        caja.className = 'tarjeta tarjeta-falta sin-ver';
        caja.innerHTML =
            '<div class="cabeza-falta"><b>' + escapar(s.producto) + '</b><span class="pildora urgente">Por aprobar</span></div>' +
            '<div class="detalle-falta">Para <b>' + escapar(s.modelo) + '</b> · ' + s.cantidad + ' × ' + pesos(s.precio_unitario) +
            ' = <b>' + pesos(s.total) + '</b></div>' +
            '<div class="nota-falta">' + (s.cuotas ? s.cuotas + ' cuotas de ' + pesos(Math.ceil(s.total / s.cuotas))
                                                  : 'Sin cuotas: la nómina descuenta todo') +
            ' · Entrega ' + escapar(s.fecha_entrega) +
            (s.descontar && s.sede ? ' · Baja el stock de ' + escapar(s.sede) : '') + '</div>' +
            (s.notas ? '<div class="version-falta"><b>Notas:</b> ' + escapar(s.notas) + '</div>' : '') +
            '<div class="nota-falta">Lo asignó ' + escapar(s.por) + ' · ' + escapar(s.cuando) + '</div>' +
            (puedeDecidir ? '<div class="botones-falta"><button class="boton-principal aprobar">APROBAR</button>' +
                            '<button class="boton-secundario rechazar">RECHAZAR</button></div>'
                          : '<div class="nota-falta">Lo aprueba o lo rechaza el CEO.</div>');
        const decidir = async (accion, cuerpoPedido) => {
            caja.querySelectorAll('button').forEach((b) => { b.disabled = true; });
            try {
                const r = await pedir('/api/personal/productos/' + encodeURIComponent(s.id) + '/' + accion, 'POST', cuerpoPedido);
                avisar(r.mensaje, 'bueno');
            } catch (error) { avisar(error.message, 'malo'); }
            pintarProductos();
        };
        if (puedeDecidir) {
            const aprobar = caja.querySelector('.aprobar');
            aprobar.onclick = () => decidir('aprobar', {});
            const rechazar = caja.querySelector('.rechazar');
            rechazar.onclick = () => {
                const motivo = prompt('¿Por qué se rechaza? (opcional; le llega a ' + s.por + ')', '');
                if (motivo !== null) decidir('rechazar', { motivo: motivo });
            };
        }
        return caja;
    }

    /* «⚠️ Faltas»: las que le notificó el CEO (seguimiento_interno.py de la API). */
    async function pintarFaltas() {
        cuerpo.innerHTML = '<div class="cargando"><span class="girando">◌</span> Cargando…</div>';
        let datos;
        try {
            datos = await pedir('/api/personal/seguimiento/faltas/mias');
        } catch (error) {
            cuerpo.innerHTML = '<div class="vacio">' + escapar(error.message) + '</div>';
            return;
        }
        if (hoja.pestana !== 'faltas') return;
        campana.faltas = datos.resumen.sin_ver;
        pintarGlobo();
        document.dispatchEvent(new CustomEvent('personal:faltas', { detail: datos.resumen }));
        cuerpo.innerHTML = datos.faltas.length ? '' : '<div class="vacio">No tienes faltas. 🎉</div>';
        datos.faltas.forEach((f) => cuerpo.appendChild(tarjetaFaltaPropia(f)));
    }

    /* ⛔ Una tarea que venció por plazo (api/tareas_plazo.faltas_por_plazo): sale de la
       tarea, sin versión ni anulación; «Entendido» es el mismo del aviso grande. Si le
       aprueban más plazo, la tarea vuelve a pendiente y deja de salir aquí. */
    function tarjetaFaltaPlazo(f) {
        const caja = document.createElement('div');
        caja.className = 'tarjeta tarjeta-falta' + (f.vista ? '' : ' sin-ver');
        caja.innerHTML =
            '<div class="cabeza-falta"><b>' + escapar(f.tipo) + '</b>' +
            (f.vista ? '' : '<span class="pildora urgente">Nueva</span>') + '</div>' +
            '<div class="detalle-falta">' + escapar(f.detalle) + '</div>' +
            '<div class="nota-falta">Te la asignó ' + escapar(f.creada_por) + ' · ' + escapar(f.fecha) + '</div>' +
            (f.vista ? '' : '<div class="botones-falta"><button class="boton-secundario entendido">Entendido</button></div>');
        const entendido = caja.querySelector('.entendido');
        if (entendido) {
            entendido.onclick = async () => {
                entendido.disabled = true;
                try {
                    await pedir('/api/personal/tareas/plazo/aviso/visto', 'POST', { ids: [f.id_tarea] });
                    pintarFaltas();
                } catch (error) { avisar(error.message, 'malo'); entendido.disabled = false; }
            };
        }
        return caja;
    }

    function tarjetaFaltaPropia(f) {
        if (f.origen === 'plazo') return tarjetaFaltaPlazo(f);
        const caja = document.createElement('div');
        caja.className = 'tarjeta tarjeta-falta' + (f.anulada ? ' anulada' : f.vista ? '' : ' sin-ver');
        const pasos = f.anulada ? '' :
            (f.vista ? '' : '<button class="boton-secundario marcar-vista">Marcar como vista</button>') +
            (f.version ? '' : '<button class="boton-secundario dar-version">Dar mi versión</button>');
        caja.innerHTML =
            '<div class="cabeza-falta"><b>' + escapar(f.tipo) + '</b>' +
            (f.anulada ? '<span class="pildora">Anulada</span>' : f.vista ? '' : '<span class="pildora urgente">Nueva</span>') + '</div>' +
            (f.sesion ? '<div class="nota-falta">Sesión: ' + escapar(f.sesion) + '</div>' : '') +
            '<div class="detalle-falta">' + escapar(f.detalle) + '</div>' +
            '<div class="zona-adjuntos"></div>' +
            (f.anulada && f.motivo_anulacion ? '<div class="version-falta"><b>Motivo de la anulación:</b> ' + escapar(f.motivo_anulacion) + '</div>' : '') +
            (f.version ? '<div class="version-falta"><b>Tu versión:</b> ' + escapar(f.version) + '</div>' : '') +
            '<div class="nota-falta">De ' + escapar(f.creada_por) + ' · ' + escapar(f.fecha) +
            (f.vista_en ? ' · Vista: ' + escapar(f.vista_en) : '') + '</div>' +
            (pasos ? '<div class="botones-falta">' + pasos + '</div>' : '');
        caja.querySelector('.zona-adjuntos').replaceWith(adjuntosDeFalta(f));
        const vista = caja.querySelector('.marcar-vista');
        if (vista) {
            vista.onclick = async () => {
                vista.disabled = true;
                try {
                    await pedir('/api/personal/seguimiento/faltas/' + encodeURIComponent(f.id) + '/vista', 'POST');
                    pintarFaltas();
                } catch (error) { avisar(error.message, 'malo'); vista.disabled = false; }
            };
        }
        const version = caja.querySelector('.dar-version');
        if (version) {
            version.onclick = () => {
                const zona = document.createElement('div');
                zona.className = 'campo';
                zona.style.marginTop = '10px';
                zona.innerHTML = '<label>Tu versión. Una vez enviada no se puede cambiar.</label>' +
                    '<textarea maxlength="2000"></textarea>' +
                    '<button class="boton-principal" style="margin-top:8px">Enviar mi versión</button>';
                caja.appendChild(zona);
                version.remove();
                const area = zona.querySelector('textarea');
                area.focus();
                zona.querySelector('button').onclick = async (e) => {
                    if (!area.value.trim()) { avisar('Escribe tu versión.', 'malo'); return; }
                    e.target.disabled = true;
                    try {
                        await pedir('/api/personal/seguimiento/faltas/' + encodeURIComponent(f.id) + '/version', 'POST',
                                    { texto: area.value.trim() });
                        avisar('Tu versión quedó guardada.', 'bueno');
                        pintarFaltas();
                    } catch (error) { avisar(error.message, 'malo'); e.target.disabled = false; }
                };
            };
        }
        return caja;
    }

    /* «🎫 Mis tickets»: lo que le mandó al CEO, y el formulario para uno nuevo. */
    function pintarMisTickets() {
        cuerpo.innerHTML = '';
        const nuevo = document.createElement('button');
        nuevo.className = 'boton-principal';
        nuevo.textContent = '＋ Nuevo ticket al CEO';
        nuevo.onclick = () => formularioTicket(cuerpo, () => { revisarTareas(true); hoja.pintar(); });
        cuerpo.appendChild(nuevo);
        const porModelo = document.createElement('button');
        porModelo.className = 'boton-secundario';
        porModelo.style.cssText = 'margin-top:8px;width:100%';
        porModelo.textContent = '👩 Ticket en nombre de una modelo';
        porModelo.onclick = () => formularioTicket(cuerpo, () => { revisarTareas(true); hoja.pintar(); }, true);
        cuerpo.appendChild(porModelo);
        if (!campana.misTickets.length) {
            cuerpo.insertAdjacentHTML('beforeend', '<div class="vacio">No le has mandado tickets al CEO.</div>');
            return;
        }
        campana.misTickets.forEach((t) => cuerpo.appendChild(tarjetaMiTicket(t, () => hoja.pintar())));
        const vistos = campana.misTickets.filter((t) => t.nuevo).map((t) => t.id);
        if (vistos.length) {
            pedir('/api/personal/tickets/vistos', 'POST', { ids: vistos }).then(() => {
                campana.misTickets.forEach((t) => { if (vistos.indexOf(t.id) >= 0) t.nuevo = false; });
                pintarGlobo();
            }).catch(() => {});
        }
    }

    function pasaFiltro(t) {
        const f = FILTROS_TAREA.find((x) => x.id === hoja.filtro);
        return !f || !f.estados || f.estados.indexOf(t.estado) >= 0;
    }

    function botonMas(alPulsar) {
        const b = document.createElement('button');
        b.className = 'boton-secundario mostrar-mas';
        b.textContent = 'Mostrar más';
        b.onclick = async () => { b.disabled = true; b.textContent = 'Cargando…'; await alPulsar(); };
        return b;
    }

    /* Las cerradas de «Para mí» (solo con Todas, Hechas o Cerradas). */
    async function cargarHistorial(desde) {
        const filtro = hoja.filtro;
        const tipo = hoja.tipo;
        try {
            const datos = await pedir('/api/personal/tareas/historial?filtro=' + encodeURIComponent(filtro) +
                                      '&tipo=' + encodeURIComponent(tipo) + '&desde=' + desde);
            if (filtro !== hoja.filtro || tipo !== hoja.tipo) return;
            const previas = desde && hoja.historial ? hoja.historial.tareas : [];
            hoja.historial = { filtro: filtro, tipo: tipo, tareas: previas.concat(datos.tareas || []), hay_mas: datos.hay_mas };
        } catch (error) {
            hoja.historial = { filtro: filtro, tipo: tipo, tareas: [], hay_mas: false, error: error.message };
        }
        if (hoja.pestana === 'recibidas') pintarRecibidas();
    }

    function pintarRecibidas() {
        cuerpo.innerHTML = '';
        if (hoja.plazo) {
            formularioPlazo(cuerpo, (enviada) => {
                hoja.plazo = false;
                if (enviada) revisarTareas(true);
                hoja.pintar();
            }, hoja.plazo);
            return;
        }
        // 2026-12-16: se quitó el botón general «⏳ Solicitar más plazo» (Leonardo); queda el de cada tarea.
        if (campana.misDatos) cuerpo.appendChild(tarjetaMisDatos(() => revisarTareas(true)));
        (campana.presentaciones || []).forEach((p) =>
            cuerpo.appendChild(tarjetaPresentacion(p, () => revisarTareas(true).then(() => hoja.pintar()))));
        if ((campana.facturas || []).length) cuerpo.appendChild(tarjetaFacturas(campana.facturas));
        if (esCeo()) seguimientoPresentaciones(cuerpo);
        if (campana.descanso && !descansoCerrado(campana.descanso)) {
            cuerpo.appendChild(tarjetaDescanso(campana.descanso, () => revisarTareas(true), () => {
                pintarGlobo();
                hoja.pintar();
                avisar('Anuncio cerrado. Tu descanso lo cambias en 🗓️ Cronograma.');
            }));
        }
        if (campana.actividades.length) {
            const titulo = document.createElement('div');
            titulo.className = 'titulo-seccion';
            titulo.textContent = '🗓️ Actividades del cronograma';
            cuerpo.appendChild(titulo);
            campana.actividades.forEach((a) => cuerpo.appendChild(tarjetaActividad(a)));
            const porVer = campana.actividades.filter(actividadSuena).map((a) => a.id);
            if (porVer.length) {
                pedir('/api/personal/cronograma/vistas', 'POST', { ids: porVer }).then(() => {
                    campana.actividades.forEach((a) => {
                        if (porVer.indexOf(a.id) >= 0) { a.nuevo = false; a.pronto = false; a.movida = ''; }
                    });
                    pintarGlobo();
                }).catch(() => {});
            }
        }
        barraFiltros();
        // El filtro por tipo de los tickets vive en MIS TICKETS (Leonardo, 2026-10-12).
        if (campana.respuestas.length && !hoja.tipo) {
            const titulo = document.createElement('div');
            titulo.className = 'titulo-seccion';
            titulo.textContent = '💬 Te respondieron en tareas que asignaste';
            cuerpo.appendChild(titulo);
            campana.respuestas.forEach((t) => cuerpo.appendChild(tarjetaTarea(t, false, () => revisarTareas(true))));
        }
        const abiertas = campana.tareas.filter(pasaFiltro).filter(pasaTipo);
        abiertas.forEach((t) => cuerpo.appendChild(tarjetaTarea(t, true, () => revisarTareas(true))));
        // Al fondo, las ya cerradas (no vienen en la campana: se piden aparte).
        // Las terminadas no vienen en la campana: se piden aparte.
        const conHistorial = ['hechas', 'cerradas', 'no_realizadas'].indexOf(hoja.filtro) >= 0;
        const historial = hoja.historial && hoja.historial.filtro === hoja.filtro &&
            (hoja.historial.tipo || '') === hoja.tipo ? hoja.historial : null;
        if (conHistorial && !historial) {
            cuerpo.insertAdjacentHTML('beforeend', '<div class="cargando"><span class="girando">◌</span></div>');
            cargarHistorial(0);
        } else if (historial) {
            historial.tareas.forEach((t) => cuerpo.appendChild(tarjetaTarea(t, true, () => revisarTareas(true))));
            if (historial.hay_mas) cuerpo.appendChild(botonMas(() => cargarHistorial(historial.tareas.length)));
        }
        if (!abiertas.length && (!conHistorial || (historial && !historial.tareas.length))) {
            cuerpo.insertAdjacentHTML('beforeend', '<div class="vacio">' + (historial && historial.error ?
                escapar(historial.error) : hoja.filtro === 'pendientes' ?
                'No tienes tareas pendientes. 🎉' : 'No hay tareas en esta pestaña.') + '</div>');
        }
        // Las tareas ya no se dan por leídas al abrir: una pendiente cuenta
        // hasta que se pone en curso, y lo nuevo del CEO hasta que se abre la
        // conversación. Los TICKET de las modelos sí: vistos, dejan de sumar.
        const tickets = campana.tareas.filter((t) => t.ticket && !t.leida).map((t) => t.id);
        if (tickets.length) {
            pedir('/api/personal/tareas/leidas', 'POST', { ids: tickets }).then(() => {
                campana.tareas.forEach((t) => { if (tickets.indexOf(t.id) >= 0) t.leida = true; });
                pintarGlobo();
            }).catch(() => {});
        }
    }

    /* Todas las que asignó, ya ordenadas y filtradas por la API, de 20 en 20. */
    /* «📊 Por persona»: cuántas hizo y cuántas no realizó cada uno. */
    async function pintarResumen() {
        cuerpo.innerHTML = '';
        const cabeza = document.createElement('div');
        cabeza.className = 'cabeza-resumen';
        cabeza.innerHTML = '<button class="boton-secundario volver-lista">← Tareas</button>' +
            '<select class="filtro-persona periodo">' +
            [['este_mes', 'Este mes'], ['mes_pasado', 'Mes pasado'], ['todo', 'Todo']].map((p) =>
                '<option value="' + p[0] + '"' + (p[0] === hoja.periodo ? ' selected' : '') + '>' + p[1] + '</option>').join('') +
            '</select>';
        cuerpo.appendChild(cabeza);
        cabeza.querySelector('.volver-lista').onclick = () => { hoja.resumen = false; hoja.pintar(); };
        cabeza.querySelector('.periodo').onchange = (e) => { hoja.periodo = e.target.value; pintarResumen(); };
        const zona = document.createElement('div');
        zona.innerHTML = '<div class="cargando"><span class="girando">◌</span></div>';
        cuerpo.appendChild(zona);
        const periodo = hoja.periodo;
        try {
            const datos = await pedir('/api/personal/tareas/resumen?periodo=' + periodo);
            if (!hoja.resumen || hoja.periodo !== periodo) return;
            const actividades = datos.actividades || [];
            if (!datos.personas.length && !datos.grupales.no_realizadas && !datos.grupales.pendientes) {
                zona.innerHTML = '<div class="vacio">No asignaste tareas en ese periodo.</div>';
                return;
            }
            // Tocar un encabezado ordena por esa columna; otro toque invierte.
            // Sin tocar nada queda el orden que trae la API.
            const columnas = [['nombre', 'Persona'], ['hechas', '✅ Hechas'], ['no_realizadas', '⛔ No realizadas'],
                ['en_curso', '▶ En curso'], ['pendientes', 'Pendientes'], ['actividades', '📝 Actividades realizadas']];
            const pintarTabla = () => {
                const orden = hoja.ordenResumen;
                const personas = datos.personas.slice();
                if (orden) {
                    personas.sort((a, b) => {
                        const r = orden.col === 'nombre' ?
                            String(a.nombre).localeCompare(String(b.nombre), 'es', { sensitivity: 'base' }) :
                            (a[orden.col] || 0) - (b[orden.col] || 0);
                        return orden.asc ? r : -r;
                    });
                }
                zona.innerHTML = '<table class="tabla-resumen"><thead><tr>' +
                    columnas.map((c) => '<th data-col="' + c[0] + '" style="cursor:pointer;user-select:none">' + c[1] +
                        (orden && orden.col === c[0] ? (orden.asc ? ' ▲' : ' ▼') : '') + '</th>').join('') +
                    '</tr></thead><tbody>' +
                    personas.map((p) => '<tr data-persona="' + escapar(p.nombre) + '"><td>' + escapar(p.nombre) +
                        '</td><td>' + p.hechas + '</td><td>' + p.no_realizadas + '</td><td>' + p.en_curso +
                        '</td><td>' + p.pendientes + '</td><td>' + (p.actividades ?
                            '<button class="enlace-plazo ver-actividades" data-persona="' + escapar(p.nombre) + '">' +
                            p.actividades + '</button>' : '0') + '</td></tr>').join('') +
                    '<tr class="grupales"><td>👥 Grupales sin tomar</td><td>—</td><td>' + datos.grupales.no_realizadas +
                    '</td><td>—</td><td>' + datos.grupales.pendientes + '</td><td>—</td></tr></tbody></table>' +
                    '<div class="meta" style="margin-top:8px">Por la fecha en que se asignó. «Hechas» incluye las ' +
                    'cerradas. «Actividades realizadas»: las ⏳ solicitudes de más plazo que aprobó el CEO, por su ' +
                    'fecha. Toca un encabezado para ordenar y a una persona para ver sus tareas.</div>' +
                    '<div class="lista-actividades"></div>';
                const pintarActividades = (persona) => {
                    const lista = actividades.filter((a) => !persona || a.monitor === persona);
                    zona.querySelector('.lista-actividades').innerHTML = !lista.length ? '' :
                        '<div class="titulo-seccion" style="margin-top:14px">📝 Actividades realizadas' +
                        (persona ? ' · ' + escapar(persona) : '') + '</div>' +
                        lista.map((a) => '<div class="tarea"><div class="cabeza"><div class="t">' + escapar(a.titulo) +
                            '</div><span class="pildora bien">' + escapar(a.duracion) + '</span></div>' +
                            '<div class="meta">' + escapar(a.monitor) + ' · ' + escapar(a.fecha) + ' · plazo hasta las ' +
                            escapar(a.hora_texto) + ' · aprobó ' + escapar(a.decidida_por || '') +
                            (a.n_extendidas ? ' · ' + a.n_extendidas + ' tarea(s) corridas' : '') + '</div>' +
                            '<div class="desc">' + escapar(a.descripcion) + '</div></div>').join('');
                };
                pintarActividades('');
                zona.querySelectorAll('.ver-actividades').forEach((b) => {
                    b.onclick = (e) => { e.stopPropagation(); pintarActividades(b.dataset.persona); };
                });
                zona.querySelectorAll('th[data-col]').forEach((th) => {
                    th.onclick = () => {
                        const col = th.dataset.col;
                        // Los números empiezan de mayor a menor; el nombre, de la A a la Z.
                        hoja.ordenResumen = orden && orden.col === col ? { col: col, asc: !orden.asc } :
                            { col: col, asc: col === 'nombre' };
                        pintarTabla();
                    };
                });
                zona.querySelectorAll('tr[data-persona]').forEach((fila) => {
                    fila.onclick = () => {
                        hoja.persona = fila.dataset.persona;
                        hoja.resumen = false;
                        hoja.filtro = 'hechas';
                        hoja.pintar();
                    };
                });
            };
            pintarTabla();
        } catch (error) {
            zona.innerHTML = '<div class="vacio">' + escapar(error.message) + '</div>';
        }
    }

    async function pintarEnviadas() {
        if (hoja.resumen) { pintarResumen(); return; }
        cuerpo.innerHTML = '';
        barraFiltros();
        const botonResumen = document.createElement('button');
        botonResumen.className = 'filtro-tarea boton-resumen';
        botonResumen.textContent = '📊 Por persona';
        botonResumen.onclick = () => { hoja.resumen = true; pintarResumen(); };
        if (ficha().puede_asignar) cuerpo.querySelector('.filtros-tareas').appendChild(botonResumen);
        // A la derecha de los filtros: las de una sola persona.
        const selector = document.createElement('select');
        selector.className = 'filtro-persona';
        const pintarPersonas = () => {
            selector.innerHTML = '<option value="">👤 Todas las personas</option>' +
                (hoja.personas || []).map((n) => '<option value="' + escapar(n) + '">' + escapar(n) + '</option>').join('');
            selector.value = hoja.persona || '';
        };
        pintarPersonas();
        selector.onchange = () => { hoja.persona = selector.value; pintarEnviadas(); };
        cuerpo.querySelector('.filtros-tareas').appendChild(selector);
        const lista = document.createElement('div');
        lista.innerHTML = '<div class="cargando"><span class="girando">◌</span></div>';
        cuerpo.appendChild(lista);
        const filtro = hoja.filtro;
        const persona = hoja.persona || '';
        const recargar = () => { if (hoja.pestana === 'enviadas') pintarEnviadas(); };
        const pagina = async (desde) => {
            const datos = await pedir('/api/personal/tareas/enviadas?filtro=' + encodeURIComponent(filtro) +
                                      '&persona=' + encodeURIComponent(persona) + '&desde=' + desde);
            if (hoja.pestana !== 'enviadas' || hoja.filtro !== filtro || (hoja.persona || '') !== persona) return;
            if (JSON.stringify(datos.personas || []) !== JSON.stringify(hoja.personas || [])) {
                hoja.personas = datos.personas || [];
                pintarPersonas();
            }
            if (!desde) lista.innerHTML = '';
            const viejo = lista.querySelector('.mostrar-mas');
            if (viejo) viejo.remove();
            if (!desde && !(datos.tareas || []).length) {
                lista.innerHTML = '<div class="vacio">' + (persona ? 'No hay tareas con ese filtro.' :
                    'No hay tareas en esta pestaña.') + '</div>';
                return;
            }
            datos.tareas.forEach((t) => lista.appendChild(tarjetaTarea(t, false, recargar)));
            if (datos.hay_mas) lista.appendChild(botonMas(() => pagina(desde + datos.tareas.length)));
        };
        try { await pagina(0); } catch (error) {
            lista.innerHTML = '<div class="vacio">' + escapar(error.message) + '</div>';
        }
    }

    async function pintarNueva() {
        cuerpo.innerHTML = '<div class="cargando"><span class="girando">◌</span></div>';
        let datos;
        try { datos = await pedir('/api/personal/tareas/destinatarios'); } catch (error) {
            cuerpo.innerHTML = '<div class="vacio">' + escapar(error.message) + '</div>';
            return;
        }
        if (hoja.pestana !== 'nueva') return;
        const imagenes = [];         // {archivo, vista}: el original va a Drive (2026-10-18)
        // 🔁 Reasignar una «no realizada»: el formulario sale lleno y lleva sus imágenes.
        const base = hoja.reasignar || null;
        hoja.reasignar = null;
        const maxNuevas = MAX_IMAGENES - (base ? base.num_imagenes || 0 : 0);
        cuerpo.innerHTML =
            (base ? '<div class="aviso-reasignar meta" style="margin-bottom:10px">🔁 Reasignando «' +
                escapar(base.titulo) + '», que quedó no realizada' +
                (base.num_imagenes ? '. Lleva sus ' + base.num_imagenes + ' imagen(es).' : '.') +
                ' Elige a quién y el plazo nuevo.</div>' : '') +
            '<div class="campo"><label>Para</label><select class="t-para">' +
            (datos.todo_el_personal && (datos.todo_el_personal.personas || []).length ?
                '<option value="' + escapar(datos.todo_el_personal.valor) + '">' +
                escapar(datos.todo_el_personal.texto) + ' (' + datos.todo_el_personal.personas.length +
                ')</option>' : '') +
            (datos.monitores || []).map((m) => '<option value="' + escapar(m.nombre) + '">' +
                escapar(m.nombre) + ' · ' + escapar(m.roles) + '</option>').join('') + '</select></div>' +
            '<div class="campo t-modelo"></div>' +
            '<div class="campo"><label>Título</label><input class="t-titulo" maxlength="200" placeholder="Qué hay que hacer"></div>' +
            '<div class="campo"><label>Detalle (opcional)</label><textarea class="t-desc" maxlength="4000"></textarea></div>' +
            '<div class="campo"><label>Prioridad</label><select class="t-prioridad">' +
            (datos.prioridades || ['Normal']).map((p) => '<option>' + escapar(p) + '</option>').join('') + '</select></div>' +
            campoPlazo(datos) +
            '<div class="campo"><label>Imágenes (opcional, hasta ' + MAX_IMAGENES + ')</label>' +
            '<button class="boton-secundario t-adjuntar">📎 Adjuntar imagen</button>' +
            '<input type="file" class="t-archivo oculto" accept="image/*" multiple>' +
            '<div class="miniaturas t-miniaturas"></div></div>' +
            '<button class="boton-principal t-enviar">Asignar tarea</button>';
        const $ = (s) => cuerpo.querySelector(s);
        const relacionada = campoModelo($('.t-modelo'), datos.modelos || [], base && base.relacionada_cedula ?
            { cedula: base.relacionada_cedula, nombre: base.relacionada_nombre, jornada: '' } : null);
        if (base) {
            $('.t-titulo').value = base.titulo || '';
            $('.t-desc').value = base.descripcion || '';
            $('.t-prioridad').value = base.prioridad || 'Normal';
            const persona = base.para_todos ? (base.tomada_por || (datos.todo_el_personal || {}).valor) : base.asignada_a;
            if (Array.from($('.t-para').options).some((o) => o.value === persona)) $('.t-para').value = persona;
            if (base.plazo_horas && Array.from($('.t-plazo').options).some((o) => Number(o.value) === base.plazo_horas)) {
                $('.t-plazo').value = String(base.plazo_horas);
            }
            $('.t-enviar').textContent = 'Reasignar tarea';
        }
        const pintarVence = () => { $('.t-plazo-texto').textContent = textoVence($('.t-plazo').value); };
        $('.t-plazo').onchange = pintarVence;
        pintarVence();
        const pintarMinis = () => {
            const mini = $('.t-miniaturas');
            mini.innerHTML = '';
            imagenes.forEach((imagen, i) => {
                const envoltura = document.createElement('div');
                envoltura.className = 'quitar-img';
                envoltura.innerHTML = '<img alt=""><button title="Quitar">✕</button>';
                envoltura.querySelector('img').src = imagen.vista;
                envoltura.querySelector('img').onclick = () => abrirVisor(imagen.vista);
                envoltura.querySelector('button').onclick = () => { imagenes.splice(i, 1); pintarMinis(); };
                mini.appendChild(envoltura);
            });
        };
        $('.t-adjuntar').onclick = () => $('.t-archivo').click();
        $('.t-archivo').onchange = async (e) => {
            const archivos = Array.from(e.target.files || []);
            e.target.value = '';
            for (const archivo of archivos) {
                if (imagenes.length >= maxNuevas) { avisar('Como mucho ' + MAX_IMAGENES + ' imágenes.', 'malo'); break; }
                try { imagenes.push({ archivo: archivo, vista: await comprimir(archivo) }); } catch (error) { avisar(error.message, 'malo'); }
            }
            pintarMinis();
        };
        $('.t-enviar').onclick = async () => {
            if (relacionada.pendiente()) {
                avisar('Toca la modelo en la lista, o borra lo que escribiste si la tarea no es sobre ninguna.', 'malo');
                relacionada.enfocar();
                return;
            }
            const boton = $('.t-enviar');
            const textoBoton = boton.textContent;
            boton.disabled = true;
            boton.textContent = 'Enviando…';
            try {
                const formulario = new FormData();
                formulario.append('asignada_a', $('.t-para').value);
                formulario.append('titulo', $('.t-titulo').value);
                formulario.append('descripcion', $('.t-desc').value);
                formulario.append('prioridad', $('.t-prioridad').value);
                formulario.append('plazo_horas', $('.t-plazo').value);
                formulario.append('modelo_cedula', relacionada.cedula() || 'ninguna');
                if (base) formulario.append('copiar_de', base.id);
                formulario.append('vistas', JSON.stringify(imagenes.map((x) => x.vista)));
                imagenes.forEach((x) => formulario.append('fotos', x.archivo, x.archivo.name || 'foto.jpg'));
                const r = await pedirFormulario('/api/personal/tareas/nueva', formulario);
                avisar(r.mensaje, 'bueno');
                hoja.pestana = 'enviadas';
                hoja.pintar();
            } catch (error) {
                avisar(error.message, 'malo');
                boton.disabled = false;
                boton.textContent = textoBoton;
            }
        };
    }

    // =================================================================
    // 🗓 SEMANA: las tareas programadas (Leonardo, 2026-11-01)
    // =================================================================
    /* Lo que quien asigna dejó listo, de lunes a domingo. La tarea sale el día
     * elegido (api/tareas_programadas.py); hasta entonces nadie la ve. */
    async function pintarSemana() {
        cuerpo.innerHTML = '<div class="cargando"><span class="girando">◌</span></div>';
        let datos;
        try {
            datos = await pedir('/api/personal/tareas/programadas?semana=' + encodeURIComponent(hoja.semana || ''));
        } catch (error) {
            cuerpo.innerHTML = '<div class="vacio">' + escapar(error.message) + '</div>';
            return;
        }
        if (hoja.pestana !== 'semana') return;
        hoja.semana = datos.lunes;
        cuerpo.innerHTML =
            '<div class="navega-semana"><button class="boton-secundario anterior" title="Semana anterior">‹</button>' +
            '<b>' + escapar(datos.etiqueta) + '</b>' +
            '<button class="boton-secundario siguiente" title="Semana siguiente">›</button></div>' +
            (datos.lunes !== datos.esta_semana ? '<button class="boton-secundario hoy-semana">Esta semana</button>' : '');
        const ir = (lunes) => { hoja.semana = lunes; pintarSemana(); };
        cuerpo.querySelector('.anterior').onclick = () => ir(datos.anterior);
        cuerpo.querySelector('.siguiente').onclick = () => ir(datos.siguiente);
        const hoy = cuerpo.querySelector('.hoy-semana');
        if (hoy) hoy.onclick = () => ir(datos.esta_semana);
        datos.dias.forEach((dia) => {
            const caja = document.createElement('div');
            caja.className = 'dia-semana' + (dia.pasado ? ' pasado' : '');
            caja.innerHTML = '<div class="cabeza-dia"><b>' + escapar(dia.nombre) + ' ' + dia.numero + '</b>' +
                (dia.pasado ? '' : '<button class="boton-secundario mas-dia" title="Programar tarea este día">+</button>') + '</div>';
            const mas = caja.querySelector('.mas-dia');
            if (mas) mas.onclick = () => formularioProgramada(datos, dia.fecha, null);
            dia.tareas.forEach((t) => {
                const fila = document.createElement('button');
                fila.className = 'programada' + (t.salio ? ' salio' : '');
                fila.innerHTML = '<span class="titulo-programada"></span><small></small>';
                fila.querySelector('.titulo-programada').textContent = t.titulo;
                fila.querySelector('small').textContent = t.para_texto + ' · ' + t.hora_texto +
                    (t.repetir ? ' · cada semana' : '') + (t.salio ? ' · ya salió' : '') +
                    (t.error ? ' · ⚠️ ' + t.error : '');
                if (t.salio) {
                    fila.onclick = () => { hoja.pestana = 'enviadas'; hoja.pintar(); };
                } else {
                    fila.onclick = () => formularioProgramada(datos, t.fecha, t);
                }
                caja.appendChild(fila);
            });
            cuerpo.appendChild(caja);
        });
    }

    /* El formulario de una programada: nueva (varios días) o una que ya existe
     * (un solo día). `fecha` es el día desde el que se abrió. */
    async function formularioProgramada(semana, fecha, tarea) {
        cuerpo.innerHTML = '<div class="cargando"><span class="girando">◌</span></div>';
        let datos;
        try { datos = await pedir('/api/personal/tareas/destinatarios'); } catch (error) {
            cuerpo.innerHTML = '<div class="vacio">' + escapar(error.message) + '</div>';
            return;
        }
        if (hoja.pestana !== 'semana') return;
        const imagenes = [];
        const marcados = new Set([fecha]);
        const volver = () => pintarSemana();
        const opcionTodos = datos.todo_el_personal && (datos.todo_el_personal.personas || []).length ?
            '<option value="' + escapar(datos.todo_el_personal.valor) + '">' +
            escapar(datos.todo_el_personal.texto) + ' (' + datos.todo_el_personal.personas.length + ')</option>' : '';
        cuerpo.innerHTML =
            '<div class="titulo-seccion">' + (tarea ? 'Cambiar tarea programada' : 'Programar tarea') + '</div>' +
            '<div class="campo"><label>Título</label><input class="t-titulo" maxlength="200" placeholder="Qué hay que hacer"></div>' +
            '<div class="campo"><label>Detalle (opcional)</label><textarea class="t-desc" maxlength="4000"></textarea></div>' +
            '<div class="campo"><label>Para</label><select class="t-para">' + opcionTodos +
            (datos.monitores || []).map((m) => '<option value="' + escapar(m.nombre) + '">' +
                escapar(m.nombre) + ' · ' + escapar(m.roles) + '</option>').join('') + '</select></div>' +
            '<div class="campo"><label>' + (tarea ? 'Día' : 'Días') + '</label><div class="dias-programar">' +
            semana.dias.map((d, i) => '<button type="button" class="dia-programar" data-fecha="' + d.fecha + '"' +
                (d.pasado ? ' disabled' : '') + ' title="' + escapar(d.nombre) + '">' + 'LMXJVSD'[i] + '</button>').join('') +
            '</div></div>' +
            '<div class="aviso-descanso oculto"></div>' +
            '<div class="fila-campos"><div class="campo"><label>Le aparece a las</label><select class="t-hora">' +
            semana.horas.map((h) => '<option value="' + h.valor + '">' + escapar(h.texto) + '</option>').join('') +
            '</select></div><div class="campo"><label>Prioridad</label><select class="t-prioridad">' +
            (datos.prioridades || ['Normal']).map((p) => '<option>' + escapar(p) + '</option>').join('') + '</select></div></div>' +
            campoPlazo(datos, tarea && tarea.plazo_horas) +
            '<label class="casilla-repetir"><input type="checkbox" class="t-repetir"> Repetir cada semana</label>' +
            (tarea ? (tarea.num_imagenes ? '<div class="meta">🖼️ ' + tarea.num_imagenes + ' imagen(es) adjunta(s)</div>' : '') :
                '<div class="campo"><label>Imágenes (opcional, hasta ' + MAX_IMAGENES + ')</label>' +
                '<button class="boton-secundario t-adjuntar">📎 Adjuntar imagen</button>' +
                '<input type="file" class="t-archivo oculto" accept="image/*" multiple>' +
                '<div class="miniaturas t-miniaturas"></div></div>') +
            '<button class="boton-principal t-enviar"></button>' +
            (tarea && tarea.repetir ? '<button class="boton-secundario t-solo-esta">Quitar solo esta semana</button>' : '') +
            (tarea ? '<button class="boton-secundario t-eliminar">🗑 Eliminar</button>' : '') +
            '<button class="boton-secundario t-volver">Volver</button>';
        const $ = (s) => cuerpo.querySelector(s);
        $('.t-hora').value = tarea ? tarea.hora : semana.hora_por_defecto;
        const pintarVence = () => {
            $('.t-plazo-texto').textContent = 'Desde que le aparece, tiene ' +
                $('.t-plazo').selectedOptions[0].textContent.replace(' (por defecto)', '') +
                ' para entregarla. Si no está hecha, queda «No realizada».';
        };
        $('.t-plazo').onchange = pintarVence;
        pintarVence();
        if (tarea) {
            $('.t-titulo').value = tarea.titulo;
            $('.t-desc').value = tarea.descripcion;
            $('.t-para').value = tarea.para;
            $('.t-prioridad').value = tarea.prioridad;
            $('.t-repetir').checked = tarea.repetir;
        }
        function pintarDias() {
            cuerpo.querySelectorAll('.dia-programar').forEach((b) => b.classList.toggle('elegido', marcados.has(b.dataset.fecha)));
            const enviar = $('.t-enviar');
            enviar.textContent = tarea ? 'Guardar cambios' :
                (marcados.size === 1 ? 'Programar tarea' : 'Programar ' + marcados.size + ' tareas');
            const descansan = semana.dias.filter((d) => marcados.has(d.fecha) &&
                (d.descansan || []).indexOf($('.t-para').value) >= 0);
            const aviso = $('.aviso-descanso');
            aviso.classList.toggle('oculto', !descansan.length);
            aviso.textContent = descansan.length ? $('.t-para').value + ' descansa el ' +
                descansan.map((d) => d.nombre.toLowerCase()).join(' y el ') +
                '. Puedes guardarla igual: el recordatorio lo espera hasta su turno.' : '';
        }
        cuerpo.querySelectorAll('.dia-programar').forEach((b) => {
            b.onclick = () => {
                if (tarea) marcados.clear();
                if (marcados.has(b.dataset.fecha)) marcados.delete(b.dataset.fecha);
                else marcados.add(b.dataset.fecha);
                pintarDias();
            };
        });
        $('.t-para').onchange = pintarDias;
        pintarDias();
        $('.t-volver').onclick = volver;
        if (!tarea) {
            const pintarMinis = () => {
                const mini = $('.t-miniaturas');
                mini.innerHTML = '';
                imagenes.forEach((imagen, i) => {
                    const envoltura = document.createElement('div');
                    envoltura.className = 'quitar-img';
                    envoltura.innerHTML = '<img alt=""><button title="Quitar">✕</button>';
                    envoltura.querySelector('img').src = imagen.vista;
                    envoltura.querySelector('button').onclick = () => { imagenes.splice(i, 1); pintarMinis(); };
                    mini.appendChild(envoltura);
                });
            };
            $('.t-adjuntar').onclick = () => $('.t-archivo').click();
            $('.t-archivo').onchange = async (e) => {
                const archivos = Array.from(e.target.files || []);
                e.target.value = '';
                for (const archivo of archivos) {
                    if (imagenes.length >= MAX_IMAGENES) { avisar('Como mucho ' + MAX_IMAGENES + ' imágenes.', 'malo'); break; }
                    try { imagenes.push({ archivo: archivo, vista: await comprimir(archivo) }); } catch (error) { avisar(error.message, 'malo'); }
                }
                pintarMinis();
            };
        }
        $('.t-enviar').onclick = async () => {
            const boton = $('.t-enviar');
            if (!marcados.size) { avisar('Marca al menos un día.', 'malo'); return; }
            boton.disabled = true;
            try {
                let r;
                if (tarea) {
                    r = await pedir('/api/personal/tareas/programadas/' + encodeURIComponent(tarea.id), 'POST', {
                        titulo: $('.t-titulo').value, para: $('.t-para').value, descripcion: $('.t-desc').value,
                        prioridad: $('.t-prioridad').value, hora: $('.t-hora').value,
                        fecha: Array.from(marcados)[0], fecha_original: tarea.fecha, repetir: $('.t-repetir').checked,
                        plazo_horas: Number($('.t-plazo').value) });
                } else {
                    const formulario = new FormData();
                    formulario.append('titulo', $('.t-titulo').value);
                    formulario.append('para', $('.t-para').value);
                    formulario.append('descripcion', $('.t-desc').value);
                    formulario.append('prioridad', $('.t-prioridad').value);
                    formulario.append('hora', $('.t-hora').value);
                    formulario.append('plazo_horas', $('.t-plazo').value);
                    formulario.append('fechas_elegidas', JSON.stringify(Array.from(marcados)));
                    formulario.append('repetir', $('.t-repetir').checked ? '1' : '');
                    formulario.append('vistas', JSON.stringify(imagenes.map((x) => x.vista)));
                    imagenes.forEach((x) => formulario.append('fotos', x.archivo, x.archivo.name || 'foto.jpg'));
                    r = await pedirFormulario('/api/personal/tareas/programadas', formulario);
                }
                avisar(r.mensaje, 'bueno');
                volver();
            } catch (error) {
                avisar(error.message, 'malo');
                boton.disabled = false;
            }
        };
        const quitar = async (cuerpoPedido, pregunta) => {
            if (!confirm(pregunta)) return;
            try {
                const r = await pedir('/api/personal/tareas/programadas/' + encodeURIComponent(tarea.id) + '/borrar', 'POST', cuerpoPedido);
                avisar(r.mensaje, 'bueno');
                volver();
            } catch (error) { avisar(error.message, 'malo'); }
        };
        if ($('.t-solo-esta')) $('.t-solo-esta').onclick = () => quitar({ fecha: tarea.fecha, solo_esta: true },
            '¿Quitarla solo de esta semana? Las siguientes siguen.');
        if ($('.t-eliminar')) $('.t-eliminar').onclick = () => quitar({ fecha: tarea.fecha, solo_esta: false },
            tarea.repetir ? '¿Eliminarla de todas las semanas?' : '¿Eliminar esta tarea programada?');
    }

    hoja.pintar();
}

// =======================================================================
// EL DESCANSO DE LA SEMANA (cronograma)
// =======================================================================
/* Los siete días de la semana que se elige. info = `descanso` de /tareas
 * (o `eleccion` de /cronograma). alCambiar() se llama tras elegir.
 * La ✕ (Leonardo, 2026-12-26) cierra el anuncio de ESA semana para esa persona en
 * este navegador, sin tocar el día elegido; con la semana siguiente vuelve a salir.
 * Cerrado, en el Cronograma queda un botón para volver a abrirlo. */
const CLAVE_DESCANSO_CERRADO = 'paradise_personal_descanso_cerrado';

function descansosCerrados() {
    try { return JSON.parse(leerLocal(CLAVE_DESCANSO_CERRADO) || '{}') || {}; } catch (e) { return {}; }
}

function descansoCerrado(info) {
    return !!info && descansosCerrados()[ficha().monitor || ''] === info.etiqueta;
}

function cerrarDescanso(info, si) {
    const cerrados = descansosCerrados();
    if (si) cerrados[ficha().monitor || ''] = info.etiqueta;
    else delete cerrados[ficha().monitor || ''];
    guardarLocal(CLAVE_DESCANSO_CERRADO, JSON.stringify(cerrados));
    pintarGlobo();
}

function tarjetaDescanso(info, alCambiar, alCerrar) {
    const caja = document.createElement('div');
    caja.className = 'tarea tarjeta-descanso' + (info.elegido == null ? ' por-elegir' : '');
    const nombre = (d) => (info.dias[d] || {}).nombre || '';
    const pie = info.elegido != null
        ? 'Descansas el <b>' + escapar(nombre(info.elegido).toLowerCase()) + '</b>. Puedes cambiarlo hasta ' + escapar(info.cierra_texto) + '.'
        : 'Si no eliges antes de ' + escapar(info.cierra_texto) + ' se queda el de esta semana' +
          (info.anterior != null ? ' (' + escapar(nombre(info.anterior).toLowerCase()) + ')' : '') + '.';
    caja.innerHTML =
        '<button type="button" class="cerrar cerrar-descanso" aria-label="Cerrar el anuncio" title="Cerrar el anuncio">✕</button>' +
        '<div class="titulo-seccion">🗓️ Tu día de descanso · semana ' + escapar(info.etiqueta) + '</div>' +
        '<div class="dias-descanso">' + info.dias.map((d) =>
            '<button type="button" class="dia-descanso' + (d.dia === info.elegido ? ' elegido' : '') + '"' +
            (d.libre ? '' : ' disabled title="' + escapar(d.motivo) + '"') + ' data-dia="' + d.dia + '">' +
            '<span>' + escapar(d.nombre.slice(0, 3)) + '</span><small>' + escapar(d.fecha || '') + '</small></button>').join('') +
        '</div><div class="pie-descanso">' + pie + '</div>';
    caja.querySelector('.cerrar-descanso').onclick = () => {
        cerrarDescanso(info, true);
        if (alCerrar) alCerrar(); else caja.remove();
    };
    caja.querySelectorAll('.dia-descanso').forEach((b) => {
        b.onclick = async () => {
            const dia = Number(b.dataset.dia);
            if (dia === info.elegido) return;
            if (!confirm('¿Descansar el ' + nombre(dia).toLowerCase() + ' (' + (info.dias[dia].fecha || '') + ')?')) return;
            caja.querySelectorAll('button').forEach((x) => { x.disabled = true; });
            try {
                const r = await pedir('/api/personal/cronograma/elegir', 'POST', { dia: dia });
                avisar(r.mensaje, 'bueno');
            } catch (error) { avisar(error.message, 'malo'); }
            if (alCambiar) alCambiar();
        };
    });
    return caja;
}

/* 🆕 PRESENTARSE A UNA MODELO NUEVA (api/presentaciones.py, Leonardo 2026-12-13).
 * Arriba de «Para mí», una por modelo nueva, hasta que la persona le escribe desde
 * aquí: el mensaje (su predeterminado, ya rellenado) va al chat de esa modelo por
 * Soporte o por el chat de su rol. Dice quién falta por presentarse. */
function tarjetaPresentacion(p, alEnviar) {
    const d = p.detalles || {};
    const caja = document.createElement('div');
    caja.className = 'tarea tarjeta-descanso por-elegir tarjeta-presentacion';
    const fila = (etiqueta, valor) => valor ? '<li><span>' + escapar(etiqueta) + '</span><b>' + escapar(valor) + '</b></li>' : '';
    caja.innerHTML =
        '<div class="titulo-seccion">🆕 ' + escapar(p.titulo) + '</div>' +
        '<div class="pie-descanso">' + escapar(p.texto) + '</div>' +
        '<ul class="detalles-ingreso">' +
            fila('Modelo', p.nombre) + fila('Cédula', d.cedula) + fila('Jornada', p.jornada) +
            fila('Celular', d.celular) + fila('Ingresó', d.ingreso) + fila('La registró', d.creada_por) +
            fila('Desde', d.origen) +
        '</ul>' +
        (d.datos_pendientes ? '<div class="pie-descanso">Aún no llena sus datos en la web: por eso no sale su nombre.</div>' : '') +
        '<div class="campo"><label>Tu mensaje de presentación' + (p.canal ? ' <small>(va por ' + escapar(p.canal) + ')</small>' : '') +
            '</label><textarea class="p-texto" rows="4" maxlength="1000"></textarea></div>' +
        '<label class="p-guardar"><input type="checkbox" class="p-predeterminado"> Guardar como mi mensaje predeterminado</label>' +
        '<div class="botones-presentacion"><button class="boton-principal p-enviar">Enviar presentación</button>' +
        '<button class="boton-secundario p-editar">✏️ Mi mensaje predeterminado</button></div>' +
        (p.faltan && p.faltan.length ? '<div class="pie-descanso faltan-presentarse">Faltan por presentarse: ' +
            escapar(p.faltan.join(', ')) + '</div>' : '');
    caja.querySelector('.p-texto').value = p.mensaje || '';
    caja.querySelector('.p-editar').onclick = () => abrirMensajePresentacion(alEnviar);
    caja.querySelector('.p-enviar').onclick = async (e) => {
        const texto = caja.querySelector('.p-texto').value.trim();
        if (!texto) { avisar('Escribe tu mensaje de presentación.', 'malo'); return; }
        e.target.disabled = true;
        try {
            const r = await pedir('/api/personal/presentaciones/' + encodeURIComponent(p.cedula) + '/enviar', 'POST',
                                  { texto: texto, guardar: caja.querySelector('.p-predeterminado').checked });
            avisar(r.mensaje || 'Listo: te presentaste.', 'bueno');
            campana.presentaciones = (campana.presentaciones || []).filter((x) => x.cedula !== p.cedula);
            pintarGlobo();
            if (alEnviar) alEnviar();
        } catch (error) { avisar(error.message, 'malo'); e.target.disabled = false; }
    };
    return caja;
}

/* Al CEO: las modelos nuevas a las que él ya se presentó y quién del personal falta. */
async function seguimientoPresentaciones(cuerpo) {
    const caja = document.createElement('div');
    cuerpo.insertBefore(caja, cuerpo.children[1] || null);
    try {
        const datos = await pedir('/api/personal/presentaciones');
        const lista = datos.seguimiento || [];
        if (!lista.length) { caja.remove(); return; }
        caja.className = 'tarea tarjeta-presentacion';
        caja.innerHTML = '<div class="titulo-seccion">🆕 Presentaciones pendientes del personal</div>' +
            '<ul class="detalles-ingreso">' + lista.map((p) => '<li><span>' + escapar(p.nombre) + ' · ' +
                escapar(p.jornada) + '</span><b>Faltan: ' + escapar(p.faltan.join(', ')) + '</b></li>').join('') + '</ul>';
    } catch (error) { caja.remove(); }
}

/* ✏️ El mensaje de presentación predeterminado de esta persona (Ajustes, ☰ y la tarjeta). */
async function abrirMensajePresentacion(alGuardar) {
    let datos;
    try { datos = await pedir('/api/personal/presentaciones/mi-mensaje'); } catch (error) { avisar(error.message, 'malo'); return; }
    const capa = document.createElement('div');
    capa.className = 'capa-conversacion';
    capa.innerHTML = '<div class="velo"></div><div class="hoja">' +
        '<div class="hoja-cabecera"><h3>💬 Mi mensaje de presentación</h3><button class="cerrar" title="Cerrar">✕</button></div>' +
        '<div class="hoja-cuerpo">' +
        '<div class="pie-descanso">Es el que sale ya escrito cuando llega una modelo nueva. ' + escapar(datos.ayuda || '') + '</div>' +
        '<div class="campo"><textarea class="m-texto" rows="6" maxlength="1000"></textarea></div>' +
        '<div class="botones-presentacion"><button class="boton-principal m-guardar">Guardar</button>' +
        '<button class="boton-secundario m-defecto">Usar el de por defecto</button></div></div></div>';
    document.getElementById('capas-personal').appendChild(capa);
    const caja = capa.querySelector('.m-texto');
    caja.value = datos.texto || '';
    const cerrar = () => capa.remove();
    capa.querySelector('.velo').onclick = cerrar;
    capa.querySelector('.cerrar').onclick = cerrar;
    capa.querySelector('.m-defecto').onclick = () => { caja.value = datos.por_defecto || ''; };
    capa.querySelector('.m-guardar').onclick = async (e) => {
        e.target.disabled = true;
        try {
            // Igual al de por defecto = no tener uno propio.
            const texto = caja.value.trim() === (datos.por_defecto || '').trim() ? '' : caja.value;
            const r = await pedir('/api/personal/presentaciones/mi-mensaje', 'POST', { texto: texto });
            avisar(r.mensaje, 'bueno');
            cerrar();
            if (alGuardar) alGuardar();
        } catch (error) { avisar(error.message, 'malo'); e.target.disabled = false; }
    };
}

/* «📝 Actualiza tus datos» arriba de «Para mí» mientras le falte alguno. */
function tarjetaMisDatos(alGuardar) {
    const caja = document.createElement('div');
    caja.className = 'tarea tarjeta-descanso por-elegir';
    caja.innerHTML =
        '<div class="titulo-seccion">📝 Actualiza tus datos</div>' +
        '<div class="pie-descanso">Déjanos tu nombre, apellido, teléfono y tu correo de Gmail ' +
        '(con ese te invitamos a las reuniones de Meet y también puedes entrar con él).</div>' +
        '<button class="boton-principal" style="margin-top:10px">Actualizar mis datos</button>';
    caja.querySelector('button').onclick = () => abrirMisDatos(alGuardar);
    return caja;
}

/* El formulario de los datos del personal (el mismo de las modelos, más corto). */
async function abrirMisDatos(alGuardar) {
    let datos;
    try { datos = await pedir('/api/personal/mis-datos'); } catch (error) { avisar(error.message, 'malo'); return; }
    const dominio = datos.dominio || 'gmail.com';
    const capa = document.createElement('div');
    capa.className = 'capa-conversacion';
    capa.innerHTML = '<div class="velo"></div><div class="hoja">' +
        '<div class="hoja-cabecera"><h3>📝 Actualiza tus datos</h3><button class="cerrar" title="Cerrar">✕</button></div>' +
        '<div class="hoja-cuerpo">' +
        '<div class="foto-perfil"><div class="bm-avatar d-avatar"></div><div class="texto-foto">' +
            '<b>Foto de perfil</b><small>Es la misma de la Admin de escritorio.</small>' +
            '<button class="boton-secundario d-cambiar-foto">📷 Cambiar foto</button></div>' +
            '<input type="file" class="oculto d-archivo" accept="image/*"></div>' +
        '<div class="campo"><label>Nombres</label><input class="d-nombres" maxlength="40" autocomplete="given-name"></div>' +
        '<div class="campo"><label>Apellidos</label><input class="d-apellidos" maxlength="40" autocomplete="family-name"></div>' +
        '<div class="campo"><label>Teléfono</label><input class="d-telefono" maxlength="20" inputmode="tel" autocomplete="tel" placeholder="3001234567"></div>' +
        '<div class="campo"><label>Correo de Gmail <small>(también sirve para entrar)</small></label><input class="d-correo" maxlength="120" type="email" inputmode="email" autocomplete="email" placeholder="tucorreo@' + escapar(dominio) + '"></div>' +
        '<button class="boton-principal guardar-datos">Guardar</button></div></div>';
    document.getElementById('capas-personal').appendChild(capa);
    const campo = (nombre) => capa.querySelector('.d-' + nombre);
    ['nombres', 'apellidos', 'telefono', 'correo'].forEach((n) => { campo(n).value = datos[n] || ''; });
    const yo = ficha();
    const pintarFotoHoja = (foto) => {
        const caja = capa.querySelector('.d-avatar');
        if (foto) { caja.innerHTML = '<img alt="">'; caja.querySelector('img').src = 'data:image/png;base64,' + foto; }
        else caja.textContent = iniciales(yo.monitor);
    };
    pintarFotoHoja(datos.foto === undefined ? yo.foto : datos.foto);
    capa.querySelector('.d-cambiar-foto').onclick = () => capa.querySelector('.d-archivo').click();
    capa.querySelector('.d-archivo').onchange = async (e) => {
        const archivo = e.target.files && e.target.files[0];
        e.target.value = '';
        if (!archivo) return;
        const boton = capa.querySelector('.d-cambiar-foto');
        boton.disabled = true;
        boton.textContent = 'Subiendo…';
        try {
            const formulario = new FormData();
            formulario.append('archivo', archivo, archivo.name || 'foto.jpg');
            const r = await pedirFormulario('/api/personal/mis-datos/foto', formulario);
            const nueva = Object.assign(ficha(), { foto: r.foto });
            try { guardarFicha(nueva); } catch (error) { /* sin espacio: se ve hasta recargar */ }
            pintarFotoHoja(r.foto);
            pintarAvatar(nueva);
            avisar(r.mensaje || 'Foto de perfil guardada.', 'bueno');
        } catch (error) { avisar(error.message, 'malo'); }
        boton.disabled = false;
        boton.textContent = '📷 Cambiar foto';
    };
    const cerrar = () => capa.remove();
    capa.querySelector('.velo').onclick = cerrar;
    capa.querySelector('.cerrar').onclick = cerrar;
    capa.querySelector('.guardar-datos').onclick = async (e) => {
        const cuerpo = {
            nombres: campo('nombres').value.trim(), apellidos: campo('apellidos').value.trim(),
            telefono: campo('telefono').value.trim(), correo: campo('correo').value.trim().toLowerCase(),
        };
        if (!cuerpo.nombres || !cuerpo.apellidos || !cuerpo.telefono || !cuerpo.correo) {
            avisar('Llena los cuatro datos.', 'malo'); return;
        }
        if (!cuerpo.correo.endsWith('@' + dominio)) { avisar('Usa un correo @' + dominio + '.', 'malo'); return; }
        e.target.disabled = true;
        try {
            const r = await pedir('/api/personal/mis-datos', 'POST', cuerpo);
            avisar(r.mensaje, 'bueno');
            cerrar();
            if (alGuardar) alGuardar();
        } catch (error) { avisar(error.message, 'malo'); e.target.disabled = false; }
    };
}

/* Una actividad del cronograma (campana e INICIO). */
function tarjetaActividad(a) {
    const caja = document.createElement('div');
    caja.className = 'tarea tarjeta-actividad' + (actividadSuena(a) ? ' por-elegir' : '');
    caja.style.borderLeft = '4px solid ' + (a.color || 'var(--cian)');
    const sello = a.movida ? 'Se movió' : a.pronto ? 'Empieza pronto' : a.nuevo ? 'Nueva' : '';
    caja.innerHTML =
        '<div style="display:flex;gap:8px;align-items:center"><b style="flex:1">' + escapar(a.icono + ' ' + a.titulo) + '</b>' +
        (sello ? '<span class="pildora urgente">' + sello + '</span>' : '') + '</div>' +
        '<div class="pie-descanso">' + escapar(a.texto_tipo + ' · ' + a.cuando) +
        (a.tipo === 'modelos' || a.tipo === 'privada' ? ' · ' + escapar(a.responsable) + ' con ' + escapar(a.modelo) : '') + '</div>' +
        (a.movida ? '<div class="pie-descanso" style="color:var(--ambar)">' + escapar(a.movida) + '</div>' : '') +
        (a.descripcion ? '<div class="pie-descanso">' + escapar(a.descripcion) + '</div>' : '') +
        (a.meet ? '<div class="botones" style="margin-top:8px"><a class="boton-secundario" target="_blank" rel="noopener" href="' +
            escapar(a.meet) + '">🎥 Entrar a la reunión</a></div>' : '');
    return caja;
}

// =======================================================================
// BARRAS
// =======================================================================
function ficha() {
    try { return JSON.parse(localStorage.getItem(CLAVE_FICHA) || '{}'); } catch (e) { return {}; }
}

function guardarFicha(datos) {
    const copia = Object.assign({}, datos);
    delete copia.token;
    localStorage.setItem(CLAVE_FICHA, JSON.stringify(copia));
}

async function cerrarSesion() {
    // La sesión ya no caduca: solo este botón la cierra. Antes se le
    // dice a la API que este teléfono deja de recibir sus mensajes.
    if (window.PARADISE_PUSH) await PARADISE_PUSH.salir(true);
    else { try { await pedir('/api/personal/salir', 'POST'); } catch (e) { /* da igual */ } }
    PARADISE.olvidar(CLAVE_TOKEN);
    localStorage.removeItem(CLAVE_FICHA);
    aLogin();
}

async function buscarActualizacion() {
    avisar('Buscando la última versión…', 'bueno');
    try {
        if ('serviceWorker' in navigator) {
            const registro = await navigator.serviceWorker.getRegistration();
            if (registro) await registro.update();
        }
    } catch (e) { /* se recarga igual */ }
    window.location.reload();
}

function modulosVisibles(yo) {
    const permitidos = ['inicio'].concat(yo.modulos || []);
    return MODULOS.filter((m) => permitidos.indexOf(m.id) >= 0);
}

/* Los mosaicos del Inicio que su rol le deja ver (Bitácora, Fotografía, Seguimiento, Cronograma).
 * `mosaicos_ocultos`: los que la API quita de su Inicio (el Contable ve Bancos y Facturas en su
 * lugar); siguen en el menú ☰. */
function mosaicosInicio(yo) {
    const ocultos = yo.mosaicos_ocultos || [];
    return modulosVisibles(yo).filter((m) => m.mosaico && ocultos.indexOf(m.id) < 0);
}

/* El menú ☰ (Leonardo, 2026-11-27): ya no repite los módulos de la barra de abajo
 * (Seguimiento…Chat salieron). Inicio SIEMPRE primero, luego 🤝 Convenios (solo el
 * CEO: la API se lo pone en `modulos`) y lo de la cuenta. */
const MENU_LATERAL = [
    { id: 'inicio', texto: 'Inicio', icono: 'svg:inicio', pagina: 'personal_panel.html' },
    { id: 'bancos', texto: 'Bancos', icono: 'svg:bancos', pagina: 'personal_bancos.html' },
    { id: 'facturas', texto: 'Facturas', icono: 'svg:facturas', pagina: 'personal_facturas.html' },
    { id: 'bitacora', texto: 'Bitácora', icono: 'bitacora', pagina: 'personal_bitacora.html' },
    { id: 'fotografia', texto: 'Fotografía', icono: 'fotografia', pagina: 'personal_fotografia.html' },
    { id: 'seguimiento', texto: 'Seguimiento', icono: 'lupa', pagina: 'personal_seguimiento.html' },
    { id: 'cronograma', texto: 'Cronograma', icono: 'svg:cronograma', pagina: 'personal_cronograma.html' },
    { id: 'convenios', texto: 'Convenios', icono: 'convenios', pagina: 'personal_convenios.html' },
];

function abrirMenu(actual) {
    const yo = ficha();
    const capa = document.createElement('div');
    const permitidos = ['inicio'].concat(yo.modulos || []);
    capa.innerHTML = '<div class="bm-velo"></div><div class="bm-cajon"><img src="img/logo.png" alt="The Paradise">' +
        MENU_LATERAL.filter((m) => permitidos.indexOf(m.id) >= 0).map((m) =>
            '<button data-pagina="' + m.pagina + '"' + (m.id === actual ? ' class="activo"' : '') + '>' +
            icono(m.icono) + escapar(m.titulo || m.texto) + '</button>').join('') +
        '<hr><button data-op="datos"><span class="e">📝</span>Mis datos</button>' +
        '<button data-op="presentacion"><span class="e">💬</span>Mi mensaje de presentación</button>' +
        '<button data-op="actualizar">' + icono('actualizar') + 'Buscar actualización</button>' +
        '<button data-op="salir"><span class="e">⏻</span>Cerrar sesión</button></div>';
    document.body.appendChild(capa);
    const cerrar = () => capa.remove();
    capa.querySelector('.bm-velo').onclick = cerrar;
    capa.querySelectorAll('[data-pagina]').forEach((b) => {
        b.onclick = () => { cerrar(); window.location.href = b.dataset.pagina; };
    });
    capa.querySelector('[data-op="datos"]').onclick = () => { cerrar(); abrirMisDatos(); };
    capa.querySelector('[data-op="presentacion"]').onclick = () => { cerrar(); abrirMensajePresentacion(); };
    capa.querySelector('[data-op="actualizar"]').onclick = () => { cerrar(); buscarActualizacion(); };
    capa.querySelector('[data-op="salir"]').onclick = cerrarSesion;
}

/* La tuerca: lo de la cuenta, en una hoja desde abajo. */
function abrirAjustes() {
    const capa = document.createElement('div');
    capa.className = 'capa-conversacion';
    capa.innerHTML = '<div class="velo"></div><div class="hoja">' +
        '<div class="hoja-cabecera"><h3>Ajustes</h3><button class="cerrar" title="Cerrar">✕</button></div>' +
        '<div class="hoja-cuerpo">' +
        '<button class="opcion-ajuste" data-op="datos"><span class="icono">📝</span>' +
            '<span>Mis datos<small>Nombre, teléfono y correo de Gmail</small></span></button>' +
        '<button class="opcion-ajuste" data-op="presentacion"><span class="icono">💬</span>' +
            '<span>Mi mensaje de presentación<small>El que envías a cada modelo nueva</small></span></button>' +
        '<button class="opcion-ajuste" data-op="actualizar"><span class="icono">⬇️</span>' +
            '<span>Buscar actualización<small>Recarga la última versión de la web</small></span></button>' +
        '<button class="opcion-ajuste" data-op="salir"><span class="icono">⏻</span><span>Cerrar sesión</span></button>' +
        '</div></div>';
    document.getElementById('capas-personal').appendChild(capa);
    const cerrar = () => capa.remove();
    capa.querySelector('.velo').onclick = cerrar;
    capa.querySelector('.cerrar').onclick = cerrar;
    capa.querySelector('[data-op="datos"]').onclick = () => { cerrar(); abrirMisDatos(); };
    capa.querySelector('[data-op="presentacion"]').onclick = () => { cerrar(); abrirMensajePresentacion(); };
    capa.querySelector('[data-op="actualizar"]').onclick = () => { cerrar(); buscarActualizacion(); };
    capa.querySelector('[data-op="salir"]').onclick = cerrarSesion;
}

function iniciales(nombre) {
    const partes = String(nombre || '').trim().split(/\s+/).filter(Boolean);
    return ((partes[0] || '?').charAt(0) + (partes.length > 1 ? partes[1].charAt(0) : '')).toUpperCase();
}

/* «‹ Inicio» junto al título, como en la web de modelos. Si la página no trae
 * título propio, se le pone una fila con el nombre del módulo. */
function pintarVolver(actual) {
    if (actual === 'inicio' || document.getElementById('volver-inicio')) return;
    const volver = document.createElement('button');
    volver.id = 'volver-inicio';
    volver.className = 'bm-volver';
    volver.textContent = '‹ Inicio';
    volver.onclick = () => { window.location.href = 'personal_panel.html'; };
    const principal = document.querySelector('main');
    const titulo = principal && principal.querySelector('.titulo-pagina h1, h1.titulo-pagina');
    if (titulo) { titulo.insertBefore(volver, titulo.firstChild); return; }
    const modulo = MODULOS.find((m) => m.id === actual);
    const fila = document.createElement('div');
    fila.className = 'bm-subtitulo';
    fila.appendChild(volver);
    const nombre = document.createElement('h1');
    nombre.textContent = modulo ? (modulo.titulo || modulo.texto) : (actual === 'chat' ? 'Chat' : '');
    fila.appendChild(nombre);
    if (principal) principal.parentNode.insertBefore(fila, principal);
}

/* La foto de perfil (la de la Admin o la de «Mis datos»); sin foto, las iniciales. */
function pintarAvatar(yo) {
    const avatar = document.getElementById('btn-avatar');
    if (!avatar) return;
    if (yo.foto) {
        const src = 'data:image/png;base64,' + yo.foto;
        const img = avatar.querySelector('img');
        if (img && img.getAttribute('src') === src) return;
        avatar.innerHTML = '<img alt="Tu foto">';
        avatar.querySelector('img').src = src;
    } else {
        avatar.textContent = iniciales(yo.monitor);
    }
}

function pintarBarras(actual, yo) {
    campana.pagina = actual;
    // ---- la cabecera fija: ☰, iniciales, logo con nombre y rol, campana y tuerca
    let barra = document.getElementById('barra-personal');
    if (!barra) {
        barra = document.createElement('div');
        barra.id = 'barra-personal';
        barra.className = 'bm-arriba';
        barra.innerHTML =
            '<button class="bm-ic bm-menu" id="btn-menu" title="Menú" aria-label="Menú">' + icono('menu') + '</button>' +
            '<button class="bm-avatar" id="btn-avatar" title="Mis datos"></button>' +
            '<button class="bm-quien" id="btn-quien" title="Inicio"><img src="img/logo.png" alt="The Paradise"><b></b><span></span></button>' +
            '<div class="bm-derecha derecha">' +
            '  <button class="bm-ic" id="btn-campana" title="Tareas" aria-label="Tareas y avisos">' + icono('campana') +
                '<span class="globo oculto" id="globo-tareas">0</span></button>' +
            '  <button class="bm-ic" id="btn-tuerca" title="Ajustes" aria-label="Ajustes">' + icono('ajustes') + '</button>' +
            '</div>';
        document.body.insertBefore(barra, document.body.firstChild);
        document.body.classList.add('bm-con-arriba');
        document.getElementById('btn-menu').onclick = () => abrirMenu(actual);
        document.getElementById('btn-avatar').onclick = () => abrirMisDatos();
        document.getElementById('btn-quien').onclick = () => {
            if (actual === 'inicio') window.scrollTo({ top: 0, behavior: 'smooth' });
            else window.location.href = 'personal_panel.html';
        };
        document.getElementById('btn-campana').onclick = () => abrirCampana();
        document.getElementById('btn-tuerca').onclick = abrirAjustes;
    }
    // Se pinta dos veces (con la ficha guardada y con la de la API): solo cambia el texto.
    pintarAvatar(yo);
    barra.querySelector('.bm-quien b').textContent = yo.monitor || '—';
    barra.querySelector('.bm-quien span').textContent = (yo.texto_roles || '') +
        (yo.jornada && yo.jornada !== 'Todas' ? ' · ' + yo.jornada : '');

    // ---- la barra de abajo: un icono por módulo
    let nav = document.getElementById('nav-personal');
    if (!nav) {
        nav = document.createElement('nav');
        nav.id = 'nav-personal';
        document.body.appendChild(nav);
    }
    nav.className = 'bm-nav';
    const visibles = modulosVisibles(yo).filter((m) => m.barra);
    // Con 6 o 7 botones la letra se achica para que quepan en un teléfono.
    nav.dataset.botones = visibles.length;
    nav.innerHTML = visibles.map((m) =>
        '<button class="' + (m.id === actual ? 'activo' : '') + '" data-pagina="' + m.pagina + '" data-id="' + m.id + '">' +
        icono(m.icono) + escapar(m.texto) + '</button>').join('');
    nav.querySelectorAll('button').forEach((b) => {
        b.onclick = () => {
            if (b.dataset.id === actual) window.scrollTo({ top: 0, behavior: 'smooth' });
            else window.location.href = b.dataset.pagina;
        };
    });

    if (!document.getElementById('capas-personal')) {
        const capas = document.createElement('div');
        capas.id = 'capas-personal';
        document.body.appendChild(capas);
    }
    pintarVolver(actual);
    pintarBurbujaChat(actual, yo);
}

/* 💬 LA BURBUJA DEL CHAT (Leonardo, 2026-11-01): como la de Messenger. Se arrastra
 * con el dedo o el mouse, al soltarla se pega al borde más cercano y recuerda su
 * sitio en este dispositivo. Un toque sin arrastrar abre el chat. Vive dentro de
 * la web: no puede flotar sobre otras apps del teléfono. */
const LADO_BURBUJA = 56;
const MARGEN_BURBUJA = 12;
const CLAVE_BURBUJA = 'burbuja_chat_personal';
const CLAVE_GLOBO_CHAT = 'globo_chat_personal';

function leerLocal(clave) {
    try { return localStorage.getItem(clave); } catch (e) { return null; }
}

function guardarLocal(clave, valor) {
    try { localStorage.setItem(clave, valor); } catch (e) { /* solo es comodidad */ }
}

function pintarBurbujaChat(actual, yo) {
    const existente = document.getElementById('burbuja-chat');
    if (actual === 'chat' || (yo.modulos || []).indexOf('chat') < 0) {
        if (existente) existente.remove();
        return;
    }
    if (existente) return;
    const burbuja = document.createElement('button');
    burbuja.id = 'burbuja-chat';
    burbuja.className = 'burbuja-chat';
    burbuja.title = 'Chat';
    burbuja.setAttribute('aria-label', 'Abrir el chat');
    burbuja.innerHTML = '💬<span class="globo oculto" id="globo-chat">0</span>';
    document.body.appendChild(burbuja);

    let sitio = { lado: 'der', altura: 0.68 };
    try { sitio = Object.assign(sitio, JSON.parse(leerLocal(CLAVE_BURBUJA) || '{}')); } catch (e) { /* el de siempre */ }

    // Ni encima de la barra de arriba ni de la de abajo.
    const topeArriba = () => 78;
    const topeAbajo = () => Math.max(topeArriba(), window.innerHeight - LADO_BURBUJA - 92);
    const limitar = (y) => Math.min(topeAbajo(), Math.max(topeArriba(), y));
    const xDe = (lado) => (lado === 'izq' ? MARGEN_BURBUJA : window.innerWidth - LADO_BURBUJA - MARGEN_BURBUJA);
    function colocar() {
        burbuja.style.left = xDe(sitio.lado) + 'px';
        burbuja.style.top = limitar(sitio.altura * window.innerHeight) + 'px';
    }
    colocar();
    window.addEventListener('resize', colocar);

    let toque = null;
    burbuja.addEventListener('pointerdown', (e) => {
        burbuja.setPointerCapture(e.pointerId);
        const caja = burbuja.getBoundingClientRect();
        toque = { x: e.clientX, y: e.clientY, dx: e.clientX - caja.left, dy: e.clientY - caja.top, movio: false };
        burbuja.classList.add('arrastrando');
    });
    burbuja.addEventListener('pointermove', (e) => {
        if (!toque) return;
        if (Math.abs(e.clientX - toque.x) + Math.abs(e.clientY - toque.y) > 6) toque.movio = true;
        if (!toque.movio) return;
        burbuja.style.left = Math.max(0, Math.min(window.innerWidth - LADO_BURBUJA, e.clientX - toque.dx)) + 'px';
        burbuja.style.top = limitar(e.clientY - toque.dy) + 'px';
    });
    const soltar = () => {
        if (!toque) return;
        const movio = toque.movio;
        toque = null;
        burbuja.classList.remove('arrastrando');
        if (!movio) { window.location.href = 'personal_chat.html'; return; }
        const caja = burbuja.getBoundingClientRect();
        sitio = { lado: caja.left + LADO_BURBUJA / 2 < window.innerWidth / 2 ? 'izq' : 'der',
                  altura: caja.top / window.innerHeight };
        guardarLocal(CLAVE_BURBUJA, JSON.stringify(sitio));
        colocar();
    };
    burbuja.addEventListener('pointerup', soltar);
    burbuja.addEventListener('pointercancel', () => { toque = null; burbuja.classList.remove('arrastrando'); colocar(); });
    // Con teclado también abre (el clic del mouse ya lo resolvió `soltar`).
    burbuja.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); window.location.href = 'personal_chat.html'; }
    });
    pintarGloboChat(parseInt(leerLocal(CLAVE_GLOBO_CHAT) || '0', 10) || 0);
}

function pintarGloboChat(n) {
    const globo = document.getElementById('globo-chat');
    if (!globo) return;
    globo.textContent = n > 99 ? '99+' : String(n);
    globo.classList.toggle('oculto', !n);
}

function globoChat(n) {
    guardarLocal(CLAVE_GLOBO_CHAT, String(n || 0));
    pintarGloboChat(n);
}

/* Arranca la página: comprueba la sesión, pinta las barras y la campana.
 * Devuelve la ficha (quién es) o no resuelve nunca si hay que ir al login. */
async function iniciar(actual) {
    if (!token()) { aLogin(); return new Promise(() => {}); }
    // 🧲 Un reclutador no usa estas páginas: tiene personal_reclutador.html.
    if (ficha().es_reclutador) { window.location.href = 'personal_reclutador.html'; return new Promise(() => {}); }
    pintarBarras(actual, ficha());
    let yo;
    try {
        yo = await pedir('/api/personal/yo');
    } catch (error) {
        if (!token()) return new Promise(() => {});
        avisar(error.message, 'malo');
        yo = ficha();
    }
    guardarFicha(yo);
    pintarBarras(actual, yo);
    if (actual !== 'inicio' && (yo.modulos || []).indexOf(actual) < 0) {
        window.location.href = 'personal_panel.html';
        return new Promise(() => {});
    }
    revisarTareas(true).then(() => {
        // El aviso de un ticket nuevo abre aquí con ?tareas=1.
        const parametros = new URLSearchParams(window.location.search);
        if (parametros.get('faltas')) {
            history.replaceState(null, '', window.location.pathname);
            abrirCampana('faltas');
        } else if (parametros.get('presentaciones')) {
            history.replaceState(null, '', window.location.pathname);
            abrirCampana('recibidas');
        } else if (parametros.get('productos')) {
            history.replaceState(null, '', window.location.pathname);
            abrirCampana(ficha().ve_vistas_ceo ? 'productos' : undefined);
        } else if (parametros.get('tareas')) {
            history.replaceState(null, '', window.location.pathname);
            abrirCampana();
            // El aviso de un mensaje en una tarea abre directo su conversación.
            const id = parametros.get('tarea');
            const t = id && campana.tareas.concat(campana.respuestas).find((x) => x.id === id);
            if (id) abrirConversacion(t || { id: id, titulo: 'Tarea' },
                                      () => { if (campana.abierta) campana.abierta.pintar(); });
        } else {
            recordarTareas();
        }
    });
    campana.reloj = setInterval(revisarTareas, CADA_MS_TAREAS);
    document.addEventListener('visibilitychange', revisarTareas);
    contarActividad();
    return yo;
}

/* ACTIVIDAD DEL MONITOR (Leonardo, 2026-12-27; api/inactividad_personal.py): usar esta web también
 * cuenta para no quedar inactivo más de una hora. Solo dice «la está usando» (toque o tecla de la
 * persona), como mucho cada 5 minutos; nunca qué escribió. Se guarda en el teléfono porque cada
 * página empieza de cero. */
const CADA_MS_ACTIVIDAD = 5 * 60 * 1000;
function contarActividad() {
    const usada = (evento) => {
        if (!evento.isTrusted || !token()) return;
        const antes = Number(localStorage.getItem('actividad_personal') || 0);
        if (Math.abs(Date.now() - antes) < CADA_MS_ACTIVIDAD) return;
        localStorage.setItem('actividad_personal', String(Date.now()));
        pedir('/api/personal/alertas/actividad', 'POST', { hace: 0, que: 'Web del personal', origen: 'web' })
            .catch(() => localStorage.removeItem('actividad_personal'));
    };
    document.addEventListener('pointerdown', usada, true);
    document.addEventListener('keydown', usada, true);
}

/* Lista de modelos con buscador, dentro de `contenedor`. Llama a
 * `alElegir(modelo)` al tocar una. modelos = [{cedula, nombre, jornada}]. */
function selectorModelos(contenedor, modelos, alElegir) {
    const sinTildes = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    let elegida = '';
    contenedor.classList.add('selector-modelos');
    contenedor.innerHTML = '<input class="buscar" type="search" placeholder="Buscar modelo…" autocomplete="off">' +
        '<div class="opciones"></div>';
    const buscar = contenedor.querySelector('.buscar');
    const opciones = contenedor.querySelector('.opciones');
    function pintar() {
        const f = sinTildes(buscar.value.trim());
        const lista = modelos.filter((m) => !f || sinTildes(m.nombre + ' ' + m.jornada).indexOf(f) >= 0);
        opciones.innerHTML = lista.length ? lista.map((m) =>
            '<button type="button" class="opcion' + (m.cedula === elegida ? ' elegida' : '') +
            '" data-cedula="' + escapar(m.cedula) + '"><span>' + escapar(m.nombre) + '</span><small>' +
            escapar(m.jornada) + '</small></button>').join('')
            : '<div class="vacio">Ninguna modelo con ese nombre.</div>';
        opciones.querySelectorAll('.opcion').forEach((b) => {
            b.onclick = () => {
                elegida = b.dataset.cedula;
                pintar();
                alElegir(modelos.find((m) => m.cedula === elegida));
            };
        });
    }
    buscar.oninput = pintar;
    pintar();
}

window.Personal = {
    selectorModelos: selectorModelos, descargar: descargar, botonesArchivo: botonesArchivo,
    iniciar: iniciar, pedir: pedir, pedirArchivo: pedirArchivo, pedirFormulario: pedirFormulario,
    adjuntosDeFalta: adjuntosDeFalta, ACEPTA_ARCHIVOS: ACEPTA_ARCHIVOS, avisar: avisar,
    escapar: escapar, abrirVisor: abrirVisor, abrirConversacion: abrirConversacion, aDataUrl: aDataUrl, comprimir: comprimir,
    abrirCampana: abrirCampana, abrirTiposSolicitud: abrirTiposSolicitud, globoChat: globoChat, guardarFicha: guardarFicha, ficha: ficha,
    tarjetaTarea: tarjetaTarea, revisarTareas: revisarTareas, tarjetaDescanso: tarjetaDescanso,
    descansoCerrado: descansoCerrado, cerrarDescanso: cerrarDescanso,
    tarjetaActividad: tarjetaActividad, mosaicosInicio: mosaicosInicio, actividades: () => campana.actividades,
    tareas: () => campana.tareas, CLAVE_TOKEN: CLAVE_TOKEN,
};
})();
