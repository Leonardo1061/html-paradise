/* ===========================================================================
 * PARADISE · Bitácora de la modelo (bitacora.html) · 2026-11-22
 * ===========================================================================
 *
 * Los registros que el personal escribió (Admin o web del personal) y marcó
 * «Compartir con la modelo» (`/api/bitacora`). Solo lectura. La evidencia la
 * sirve la API desde Drive (`/api/bitacora/{id}/adjunto/{n}`).
 * Las TAREAS asignadas a ella (2026-12-25) salen también: se abren, responden y
 * marcan hechas con la hoja de js/barra_modelo.js (abrirTarea).
 * Antes era la parte de abajo de Seguimiento; las estadísticas se quitaron.
 */

(function () {
'use strict';

const API = PARADISE.API_URL;
const $ = (id) => document.getElementById(id);

const estado = {
    token: localStorage.getItem('token_sesion') || '',
};

function escapar(texto) {
    return String(texto == null ? '' : texto)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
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

async function pedir(ruta, metodo, cuerpo) {
    const respuesta = await fetch(API + ruta, {
        method: metodo || 'GET',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + estado.token },
        cache: 'no-store',
        body: cuerpo ? JSON.stringify(cuerpo) : undefined,
    });
    if (respuesta.status === 401) {
        PARADISE.olvidar('token_sesion');
        avisar('Tu sesión caducó. Entra otra vez.', 'malo');
        setTimeout(() => { window.location.href = PARADISE.URL_LOGIN; }, 1500);
        throw new Error('sesión caducada');
    }
    let datos = {};
    try { datos = await respuesta.json(); } catch (e) { datos = {}; }
    if (!respuesta.ok) throw new Error(datos.detail || 'No se pudo completar la acción.');
    return datos;
}

// =======================================================================
// CARGA
// =======================================================================
function cargar() {
    if (!estado.token) {
        window.location.href = PARADISE.URL_LOGIN;
        return;
    }
    cargarBitacora();
}

// =======================================================================
// BITÁCORA
// =======================================================================
/* Rediseño 2026-11-30 (solo presentación): línea de tiempo por día, avatar
 * con iniciales del manager, «hace N días», miniaturas de las fotos (se piden
 * a la API solo al verse, de a 3) y visor a pantalla completa con deslizar.
 * Video, PDF y demás siguen abriéndose en otra pestaña. */
const ICONO_ADJUNTO = { imagen: '🖼️', video: '🎬', pdf: '📄', audio: '🎙️', archivo: '📎' };
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

function aFecha(iso) {
    const p = String(iso || '').split('-').map(Number);
    if (p.length !== 3 || p.some(isNaN)) return null;
    return new Date(p[0], p[1] - 1, p[2]);
}

function fechaLegible(iso) {
    const d = aFecha(iso);
    if (!d) return iso || '';
    return d.getDate() + ' ' + MESES[d.getMonth()] + ' ' + d.getFullYear();
}

function diasDesde(iso) {
    const d = aFecha(iso);
    if (!d) return null;
    const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
    return Math.round((hoy - d) / 86400000);
}

function etiquetaDia(iso) {
    const d = aFecha(iso), n = diasDesde(iso);
    if (!d) return iso || 'Sin fecha';
    if (n === 0) return 'Hoy · ' + d.getDate() + ' ' + MESES[d.getMonth()];
    if (n === 1) return 'Ayer · ' + d.getDate() + ' ' + MESES[d.getMonth()];
    const anio = d.getFullYear() !== new Date().getFullYear() ? ' ' + d.getFullYear() : '';
    return DIAS[d.getDay()].slice(0, 3) + ' ' + d.getDate() + ' ' + MESES[d.getMonth()] + anio;
}

function hace(iso) {
    const n = diasDesde(iso);
    if (n == null || n < 0) return '';
    if (n === 0) return 'Hoy';
    if (n === 1) return 'Ayer';
    if (n < 7) return 'Hace ' + n + ' días';
    if (n < 14) return 'Hace 1 semana';
    if (n < 31) return 'Hace ' + Math.floor(n / 7) + ' semanas';
    return fechaLegible(iso);
}

function iniciales(nombre) {
    const p = String(nombre || '').trim().split(/\s+/).filter(Boolean);
    if (!p.length) return 'P';
    return ((p[0][0] || '') + (p.length > 1 ? p[p.length - 1][0] : '')).toUpperCase();
}

function urlAdjunto(id, n) {
    return API + '/api/bitacora/' + encodeURIComponent(id) + '/adjunto/' + n;
}

/* --- miniaturas: blob con el token, en caché, de a 3 a la vez --------- */
const cacheBlobs = new Map();
const cola = [];
let activos = 0;

function blobDe(id, n) {
    const clave = id + '/' + n;
    if (!cacheBlobs.has(clave)) {
        cacheBlobs.set(clave, new Promise((resolver, rechazar) => {
            cola.push({ id, n, resolver, rechazar });
            bombear();
        }).catch((e) => { cacheBlobs.delete(clave); throw e; }));
    }
    return cacheBlobs.get(clave);
}

function bombear() {
    while (activos < 3 && cola.length) {
        const t = cola.shift();
        activos++;
        fetch(urlAdjunto(t.id, t.n), { headers: { 'Authorization': 'Bearer ' + estado.token } })
            .then((r) => { if (!r.ok) throw new Error('No se pudo abrir el archivo.'); return r.blob(); })
            .then((b) => t.resolver(URL.createObjectURL(b)), t.rechazar)
            .finally(() => { activos--; bombear(); });
    }
}

const observador = ('IntersectionObserver' in window) ? new IntersectionObserver((entradas) => {
    entradas.forEach((e) => {
        if (!e.isIntersecting) return;
        observador.unobserve(e.target);
        cargarMini(e.target);
    });
}, { rootMargin: '200px' }) : null;

function cargarMini(boton) {
    const img = boton.querySelector('img');
    blobDe(boton.dataset.id, boton.dataset.n).then((url) => {
        img.onload = () => boton.classList.add('listo');
        img.src = url;
    }).catch(() => {
        boton.classList.add('fallo');
        img.remove();
        boton.insertAdjacentText('afterbegin', '🖼️');
    });
}

/* --- pintar ------------------------------------------------------------- */
/* 📌 Una tarea asignada a ella. Las que son SOBRE ella no llegan: la api no las manda. */
function pintarTarea(r, i) {
    const t = r.tarea;
    const abierta = t && ['pendiente', 'en curso', 'hecha'].indexOf(t.estado) >= 0;
    const respuestas = t ? (t.respuestas || []) : [];
    const ultima = respuestas[respuestas.length - 1];
    const cerrada = t && (t.estado === 'hecha' || t.estado === 'cerrada') ? ' si' : t && t.estado === 'no realizada' ? ' no' : '';
    return '<article class="bt-nota bt-tarea" style="animation-delay:' + Math.min(i * 60, 400) + 'ms">' +
        '<div class="bt-autor">' +
            '<div class="bt-avatar" aria-hidden="true">📌</div>' +
            '<div class="quien"><b>Tarea para ti</b><span>De ' + escapar(r.por || 'tu manager') + '</span></div>' +
            (t ? '<div class="bt-estado' + cerrada + '">' + escapar(t.estado) + '</div>' : '') +
        '</div>' +
        '<h3>' + escapar((t && t.titulo) || r.titulo) + '</h3>' +
        (t && t.detalle ? '<div class="texto">' + escapar(t.detalle) + '</div>' : '') +
        (t && t.fecha_limite ? '<div class="bt-plazo">⏳ Entrega hasta el ' + escapar(t.fecha_limite) + '</div>' : '') +
        (ultima ? '<div class="bt-ultima"><b>' + escapar(ultima.de) + '</b> ' +
            escapar(ultima.texto || '📎 ' + ((ultima.adjunto || {}).nombre || 'Archivo')) + '</div>' : '') +
        (r.tarea_id ? '<button type="button" class="bt-abrir" data-tarea="' + escapar(r.tarea_id) + '">' +
            (abierta && t.estado !== 'hecha' ? 'Responder o marcar hecha' : 'Ver la tarea') +
            (respuestas.length ? ' · 💬 ' + respuestas.length : '') + '</button>' : '') +
    '</article>';
}

function pintarNota(r, i) {
    if (r.tarea_id) return pintarTarea(r, i);
    const adjuntos = r.adjuntos || [];
    const fotos = adjuntos.filter((a) => a.tipo === 'imagen');
    const otros = adjuntos.filter((a) => a.tipo !== 'imagen');
    const visibles = fotos.slice(0, 6);
    const clase = visibles.length <= 2 ? 'n' + visibles.length : (visibles.length === 4 ? 'n4' : '');
    return '<article class="bt-nota" style="animation-delay:' + Math.min(i * 60, 400) + 'ms">' +
        '<div class="bt-autor">' +
            '<div class="bt-avatar" aria-hidden="true">' + escapar(iniciales(r.por)) + '</div>' +
            '<div class="quien"><b>' + escapar(r.por || (r.movimiento ? 'PARADISE' : 'Tu manager')) + '</b><span>' +
                (r.movimiento ? 'Movimiento de tu cuenta' : 'Tu manager') + '</span></div>' +
            (hace(r.fecha) ? '<div class="hace">' + escapar(hace(r.fecha)) + '</div>' : '') +
        '</div>' +
        '<h3>' + escapar(r.titulo) + '</h3>' +
        (r.texto ? '<div class="texto">' + escapar(r.texto) + '</div>' : '') +
        (visibles.length ? '<div class="bt-galeria ' + clase + '">' + visibles.map((a, k) =>
            '<button type="button" class="bt-mini" data-id="' + escapar(r.id) + '" data-n="' + a.n + '" data-k="' + k + '"' +
            ' aria-label="Ver ' + escapar(a.nombre) + '"><img alt="">' +
            (k === 5 && fotos.length > 6 ? '<span class="mas">+' + (fotos.length - 6) + '</span>' : '') +
            '</button>').join('') + '</div>' : '') +
        (otros.length ? '<div class="bt-archivos">' + otros.map((a) =>
            '<button type="button" class="bt-archivo" data-id="' + escapar(r.id) + '" data-n="' + a.n + '">' +
            '<span class="ico">' + (ICONO_ADJUNTO[a.tipo] || '📎') + '</span>' +
            '<span class="nom">' + escapar(a.nombre) + '</span><span class="ir">Abrir ›</span></button>').join('') + '</div>' : '') +
    '</article>';
}

function pintarVacio(caja, titulo, texto, conBoton) {
    caja.innerHTML = '<div class="bt-vacio">' +
        '<div class="halo"><img src="img/bitacora.png" alt=""></div>' +
        '<h3>' + escapar(titulo) + '</h3><p>' + escapar(texto) + '</p>' +
        (conBoton ? '<button type="button">Reintentar</button>' : '') + '</div>';
    const b = caja.querySelector('.bt-vacio button');
    if (b) b.onclick = () => { caja.innerHTML = '<div class="bt-linea"><div class="bt-esqueleto"></div></div>'; cargarBitacora(); };
}

async function cargarBitacora() {
    const caja = $('bitacora');
    try {
        const datos = await pedir('/api/bitacora');
        const registros = datos.registros || [];
        caja.removeAttribute('aria-busy');
        if (!registros.length) {
            pintarVacio(caja, 'Tu bitácora está en blanco',
                'Todavía no hay notas compartidas contigo. Cuando tu manager te comparta una, aparece aquí.');
            return;
        }
        // Agrupar por día, en el orden en que llegan (más reciente primero).
        const grupos = [];
        registros.forEach((r) => {
            const ultimo = grupos[grupos.length - 1];
            if (ultimo && ultimo.fecha === r.fecha) ultimo.notas.push(r);
            else grupos.push({ fecha: r.fecha, notas: [r] });
        });
        let i = 0;
        const ultima = hace(registros[0].fecha);
        caja.innerHTML =
            '<div class="bt-resumen"><div class="num">' + registros.length + '</div>' +
            '<div class="txt"><b>' + (registros.some((r) => r.tarea_id) ? 'Notas y tareas de tu manager'
                : registros.length === 1 ? 'Nota de tu manager' : 'Notas de tu manager') + '</b>' +
            '<span>' + (ultima ? 'La más reciente: ' + escapar(ultima.toLowerCase()) : '') + '</span></div></div>' +
            '<div class="bt-linea">' + grupos.map((g) =>
                '<div class="bt-dia">' + escapar(etiquetaDia(g.fecha)) + '</div>' +
                g.notas.map((r) => pintarNota(r, i++)).join('')).join('') + '</div>';

        caja.querySelectorAll('.bt-abrir').forEach((b) => { b.onclick = () => PARADISE_BARRA.abrirTarea(b.dataset.tarea); });
        const porId = new Map(registros.map((r) => [String(r.id), r]));
        caja.querySelectorAll('.bt-mini').forEach((b) => {
            if (observador) observador.observe(b); else cargarMini(b);
            b.onclick = () => {
                const r = porId.get(b.dataset.id);
                abrirVisor((r.adjuntos || []).filter((a) => a.tipo === 'imagen'), r.id, Number(b.dataset.k));
            };
        });
        caja.querySelectorAll('.bt-archivo').forEach((b) => {
            b.onclick = () => abrirEvidencia(b.dataset.id, b.dataset.n, b);
        });
    } catch (error) {
        caja.removeAttribute('aria-busy');
        pintarVacio(caja, 'No se pudo cargar tu bitácora', error.message, true);
    }
}

/* --- visor de fotos ---------------------------------------------------- */
function abrirVisor(fotos, id, inicio) {
    let k = inicio || 0;
    const capa = document.createElement('div');
    capa.className = 'bt-visor';
    capa.setAttribute('role', 'dialog');
    capa.setAttribute('aria-modal', 'true');
    capa.innerHTML = '<div class="arriba"><span class="cont"></span><span class="nom"></span>' +
        '<button type="button" class="x" aria-label="Cerrar">✕</button></div>' +
        '<div class="lienzo"><img alt="">' +
        (fotos.length > 1 ? '<button type="button" class="flecha izq" aria-label="Anterior">‹</button>' +
            '<button type="button" class="flecha der" aria-label="Siguiente">›</button>' : '') + '</div>' +
        (fotos.length > 1 ? '<div class="puntos">' + fotos.map(() => '<i></i>').join('') + '</div>' : '<div class="puntos"></div>');
    document.body.appendChild(capa);
    const img = capa.querySelector('.lienzo img');
    const desbloqueo = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    function mostrar() {
        const a = fotos[k];
        capa.querySelector('.cont').textContent = fotos.length > 1 ? (k + 1) + ' / ' + fotos.length : '';
        capa.querySelector('.nom').textContent = a.nombre || '';
        capa.querySelectorAll('.puntos i').forEach((p, j) => p.classList.toggle('si', j === k));
        img.style.opacity = '.3';
        const pedido = k;
        blobDe(String(id), a.n).then((url) => {
            if (pedido !== k) return;
            img.src = url; img.style.opacity = '1';
        }).catch((e) => avisar(e.message, 'malo'));
    }
    function mover(d) { if (fotos.length > 1) { k = (k + d + fotos.length) % fotos.length; mostrar(); } }
    function cerrar() {
        document.removeEventListener('keydown', teclas);
        document.body.style.overflow = desbloqueo;
        capa.remove();
    }
    function teclas(e) {
        if (e.key === 'Escape') cerrar();
        else if (e.key === 'ArrowLeft') mover(-1);
        else if (e.key === 'ArrowRight') mover(1);
    }
    document.addEventListener('keydown', teclas);
    capa.querySelector('.x').onclick = cerrar;
    const izq = capa.querySelector('.izq'), der = capa.querySelector('.der');
    if (izq) izq.onclick = (e) => { e.stopPropagation(); mover(-1); };
    if (der) der.onclick = (e) => { e.stopPropagation(); mover(1); };
    capa.querySelector('.lienzo').onclick = (e) => { if (e.target === e.currentTarget) cerrar(); };
    let x0 = null;
    capa.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
    capa.addEventListener('touchend', (e) => {
        if (x0 == null) return;
        const dx = e.changedTouches[0].clientX - x0;
        if (Math.abs(dx) > 50) mover(dx < 0 ? 1 : -1);
        x0 = null;
    });
    mostrar();
}

/* Video, PDF y demás: la ventana se abre YA, en el toque, o el navegador la bloquea. */
async function abrirEvidencia(id, n, boton) {
    const ventana = window.open('', '_blank');
    boton.disabled = true;
    try {
        const url = await blobDe(id, n);
        if (ventana) ventana.location.href = url; else window.location.href = url;
    } catch (error) {
        if (ventana) ventana.close();
        avisar(error.message, 'malo');
    }
    boton.disabled = false;
}

// Respondió o marcó hecha una tarea: la tarjeta se pone al día.
document.addEventListener('paradise:tarea', cargarBitacora);
cargar();

})();
