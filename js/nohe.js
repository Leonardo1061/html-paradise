/* ===========================================================================
 * PARADISE · Nohe-IA, la asistente de IA (nohe.html, primer ícono de la barra de abajo)
 * ===========================================================================
 *
 *     const nohe = NoheLIA.montar(elemento, { avisar, irASoporte });
 *     nohe.activar();       // carga su última conversación
 *
 * Habla con la API (api/nohe.py), NUNCA con Anthropic: la clave vive solo en
 * Render. La API sabe quién es por el token de la sesión, así que Nohe-IA
 * solo ve los pagos, deudas, meta y plan de ELLA.
 *
 *     GET  /api/nohe/estado      {activo, restantes_hoy, limite}
 *     GET  /api/nohe/historial   {conversacion_id, mensajes: [{rol, texto}]}
 *     POST /api/nohe/mensaje     {texto, conversacion_id} → {respuesta, conversacion_id, mensaje_id, restantes_hoy}
 *     POST /api/nohe/valorar     {conversacion_id, mensaje_id, valor: bien|mal|'', comentario}
 *
 * 👍/👎 (2026-12-06): Nohe-IA no aprende sola; los 👎 le llegan al CEO para
 * corregir las guías.
 *
 * El ícono solo sale si /estado dice activo (piloto en Configuracion/Nohe).
 * No pregunta cada pocos segundos como el chat: solo habla cuando ella escribe.
 * La primera vez sale un aviso: es una IA, puede equivocarse, lo oficial es el
 * recibo. «Hablar con mi monitor» la lleva al chat de Soporte (chat.html).
 *
 * PERSONAL (2026-12-06, personal_nohe.html): la misma pantalla con
 *     NoheLIA.montar(el, { base: '/api/personal/nohe', clave: 'token_personal',
 *                          atajos: [...], textos: {...} })
 * Sin irASoporte no sale «Hablar con mi monitor».
 * POR PARTES (2026-12-26, nohe.html): con `porPartes: 4` al entrar solo se pintan los
 * últimos 4 mensajes y arriba sale «Ver más», que va sumando 4 anteriores por toque.
 * Sin esa opción (personal y reclutador) se pinta toda la conversación.
 * RECLUTADOR (2026-12-10, personal_reclutador.html #nohe): base '/api/reclutador/nohe',
 * clave 'token_personal'; versión de las modelos y solo SUS referidas. Con atajoOro {texto, alTocar}
 * sale primero una píldora dorada (el CEO: «DAR CONTEXTO A NOHE»). El CEO, además, tiene
 * «➕ Contexto» (js/nohe_contexto.js).
 */

(function () {
'use strict';

const API = PARADISE.API_URL;
const CLAVE_AVISO = 'nohe_aviso_visto';
const ATAJOS = [
    ['💵', 'Mi último pago', '¿Cuánto me pagan en mi última liquidación y por qué?'],
    ['🎯', 'Mi meta de hoy', '¿Cómo voy con mi meta de hoy y de la semana?'],
    ['💳', 'Lo que debo', '¿Cuánto debo de préstamos y productos?'],
    ['📋', 'Mi plan', 'Revisa mi plan de trabajo de esta semana y dame ideas para mejorarlo.'],
];

let CLAVE_TOKEN = 'token_sesion';
function token() { return localStorage.getItem(CLAVE_TOKEN) || ''; }

function escapar(texto) {
    return String(texto == null ? '' : texto)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

/* 🖼 Imágenes del contexto del CEO (2026-12-07): Nohe-IA escribe [[imagen:ID]] y aquí va un
   <img> vacío; cargarImagenes() lo pide con el token (GET <base>/imagen/ID) y lo pinta. */
const MARCA_IMAGEN = /\[\[imagen:([A-Za-z0-9_-]{4,40})\]\]/g;
const urlsImagen = {};

function htmlImagen(id) {
    return '<div class="nohe-img-caja"><img class="nohe-img" data-img="' + id + '" alt="Imagen de Nohe-IA"></div>';
}

async function cargarImagenes(raiz, base, clave) {
    const imgs = raiz.querySelectorAll('img[data-img]:not([src])');
    for (const img of imgs) {
        const id = img.dataset.img;
        try {
            if (!urlsImagen[id]) {
                const tok = localStorage.getItem(clave || CLAVE_TOKEN) || '';
                urlsImagen[id] = fetch(API + (base || '/api/nohe') + '/imagen/' + encodeURIComponent(id),
                                       { headers: { 'Authorization': 'Bearer ' + tok } })
                    .then((r) => { if (!r.ok) throw new Error(r.status); return r.blob(); })
                    .then((b) => URL.createObjectURL(b))
                    .catch((e) => { delete urlsImagen[id]; throw e; });
            }
            img.src = await urlsImagen[id];
            img.onclick = () => window.open(img.src, '_blank');
        } catch (error) {
            img.closest('.nohe-img-caja').classList.add('oculto');
        }
    }
}

/* Markdown mínimo: **negrita**, listas con «- » y saltos de línea. Primero se escapa. */
function formato(texto) {
    const lineas = escapar(texto).split('\n');
    let html = '', enLista = false;
    for (const linea of lineas) {
        if (MARCA_IMAGEN.test(linea)) {
            MARCA_IMAGEN.lastIndex = 0;
            if (enLista) { html += '</ul>'; enLista = false; }
            const resto = linea.replace(MARCA_IMAGEN, '').trim();
            if (resto) html += resto + '<br>';
            let m;
            while ((m = MARCA_IMAGEN.exec(linea)) !== null) html += htmlImagen(m[1]);
            MARCA_IMAGEN.lastIndex = 0;
            continue;
        }
        const item = linea.match(/^\s*(?:[-•*]|\d+[.)])\s+(.*)$/);
        if (item) {
            if (!enLista) { html += '<ul class="nohe-ul">'; enLista = true; }
            html += '<li>' + item[1] + '</li>';
            continue;
        }
        if (enLista) { html += '</ul>'; enLista = false; }
        html += linea + '<br>';
    }
    if (enLista) html += '</ul>';
    return html.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(<br>)+$/, '');
}

async function pedir(ruta, metodo, cuerpo) {
    const respuesta = await fetch(API + ruta, {
        method: metodo || 'GET',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token() },
        cache: 'no-store',
        body: cuerpo ? JSON.stringify(cuerpo) : undefined,
    });
    let datos = {};
    try { datos = await respuesta.json(); } catch (error) { datos = {}; }
    if (!respuesta.ok) {
        const error = new Error((datos && datos.detail) || 'No se pudo hablar con Nohe-IA.');
        error.codigo = respuesta.status;
        throw error;
    }
    return datos;
}

/* ¿Está activa para ella? Sin red o con error: no se muestra.
   `clave` = dónde está el token si no es el de la modelo (reclutador, 2026-12-10). */
async function disponible(base, clave) {
    if (clave) CLAVE_TOKEN = clave;
    try { return await pedir((base || '/api/nohe') + '/estado'); } catch (error) { return { activo: false }; }
}

function montar(raiz, opciones) {
    opciones = opciones || {};
    const avisar = opciones.avisar || function () {};
    const BASE = opciones.base || '/api/nohe';
    if (opciones.clave) CLAVE_TOKEN = opciones.clave;
    const atajos = opciones.atajos || ATAJOS;
    const textos = Object.assign({
        sub: 'Responde al momento · solo ve tus datos',
        aviso: '<b>Nohe-IA es una inteligencia artificial.</b> Te ayuda con tus pagos, tu meta, tu plan de ' +
               'trabajo e ideas. Puede equivocarse: el valor oficial de tu pago es tu recibo en Mis pagos. ' +
               'Solo ve tus datos, nunca los de otras modelos.',
        vacio: 'Hola, soy <b>Nohe-IA</b> ✨<br>Pregúntame por tu pago, ' +
               'tu meta, lo que debes o pídeme ideas para tu plan de trabajo.',
    }, opciones.textos || {});
    const porPartes = Math.max(0, Number(opciones.porPartes) || 0);
    // `desde`: índice del primer mensaje que se ve; los anteriores esperan a «Ver más».
    const estado = { conversacion: '', mensajes: [], desde: 0, pensando: false, restantes: null, cargado: false };

    raiz.innerHTML =
        '<div class="nohe-cabeza">' +
        '  <small class="nohe-sub">' + escapar(textos.sub) + '</small>' +
        '  <button class="nohe-nueva" type="button" title="Empezar una conversación nueva">Nueva</button>' +
        '</div>' +
        '<div class="nohe-aviso oculto">' +
        textos.aviso +
        '  <button type="button" class="nohe-entendido">Entendido</button>' +
        '</div>' +
        '<div class="chat-lista nohe-lista"><div class="chat-vacio">Cargando…</div></div>' +
        '<div class="chat-pie">' +
        '  <div class="nohe-atajos">' +
        (opciones.atajoOro ? '    <button type="button" class="nohe-atajo-oro">' + escapar(opciones.atajoOro.texto) + '</button>' : '') +
        atajos.map((a, i) => '<button type="button" data-i="' + i + '">' + a[0] + ' ' + escapar(a[1]) + '</button>').join('') +
        (opciones.irASoporte ? '    <button type="button" class="nohe-monitor">🙋 Hablar con mi monitor</button>' : '') +
        '  </div>' +
        '  <div class="chat-barra">' +
        '    <textarea class="chat-texto" rows="1" maxlength="1500" placeholder="Pregúntale a Nohe-IA"></textarea>' +
        '    <button class="chat-enviar" type="button" title="Enviar" disabled>➤</button>' +
        '  </div>' +
        '  <div class="nohe-restantes"></div>' +
        '</div>';

    const el = (sel) => raiz.querySelector(sel);
    const lista = el('.nohe-lista');
    const caja = el('.chat-texto');
    const enviar = el('.chat-enviar');

    function pintar(quieto) {
        if (!estado.mensajes.length && !estado.pensando) {
            lista.innerHTML = '<div class="chat-vacio">' + textos.vacio + '</div>';
            return;
        }
        const verMas = estado.desde > 0 ?
            '<button type="button" class="nohe-ver-mas">Ver más</button>' : '';
        lista.innerHTML = verMas + estado.mensajes.slice(estado.desde).map((m) => {
            const mio = m.rol === 'persona';
            return '<div class="chat-msg ' + (mio ? 'mio' : 'suyo') + '">' +
                (mio ? '' : '<div class="chat-autor">Nohe-IA</div>') +
                '<div class="chat-burbuja">' + (mio ? escapar(m.texto).replace(/\n/g, '<br>') : formato(m.texto)) +
                '</div>' + (mio || !m.id ? '' : botonesValorar(m)) + '</div>';
        }).join('') + (estado.pensando ?
            '<div class="chat-msg suyo"><div class="chat-autor">Nohe-IA</div>' +
            '<div class="chat-burbuja nohe-pensando"><span></span><span></span><span></span></div></div>' : '');
        cargarImagenes(lista, BASE);
        if (!quieto) window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
    }

    function botonesValorar(m) {
        const id = escapar(m.id);
        return '<div class="nohe-valorar" data-id="' + id + '">' +
            '<button type="button" data-v="bien" class="' + (m.valor === 'bien' ? 'activo' : '') +
            '" title="Buena respuesta" aria-label="Buena respuesta">👍</button>' +
            '<button type="button" data-v="mal" class="' + (m.valor === 'mal' ? 'activo' : '') +
            '" title="Respuesta mala o equivocada" aria-label="Respuesta mala o equivocada">👎</button>' +
            (m.valor === 'mal' && !m.comentado ?
                '<span class="nohe-comentario"><input type="text" maxlength="500" ' +
                'placeholder="¿Qué estuvo mal? (opcional)"><button type="button" data-v="comentar">Enviar</button></span>' :
                (m.valor ? '<small>' + (m.valor === 'mal' ? 'Gracias, lo revisaremos' : 'Gracias') + '</small>' : '')) +
            '</div>';
    }

    async function valorar(id, valor, comentario) {
        const m = estado.mensajes.find((x) => x.id === id);
        if (!m || !estado.conversacion) return;
        const antes = m.valor;
        m.valor = (valor === m.valor && !comentario) ? '' : valor;
        m.comentado = Boolean(comentario);
        pintarSinBajar();
        try {
            await pedir(BASE + '/valorar', 'POST', { conversacion_id: estado.conversacion, mensaje_id: id,
                                                       valor: m.valor, comentario: comentario || '' });
        } catch (error) {
            m.valor = antes;
            pintarSinBajar();
            avisar(error.message || 'No se pudo guardar tu valoración.', 'malo');
        }
    }

    function pintarSinBajar() {
        const y = window.scrollY;
        pintar(true);
        window.scrollTo(0, y);
    }

    /* Suma los anteriores sin mover lo que ella estaba leyendo. */
    function verAnteriores() {
        const antes = lista.offsetHeight;
        const y = window.scrollY;
        estado.desde = Math.max(0, estado.desde - porPartes);
        pintar(true);
        window.scrollTo(0, y + lista.offsetHeight - antes);
    }

    lista.addEventListener('click', (e) => {
        if (e.target.closest('.nohe-ver-mas')) { verAnteriores(); return; }
        const boton = e.target.closest('.nohe-valorar button');
        if (!boton) return;
        const id = boton.closest('.nohe-valorar').dataset.id;
        if (boton.dataset.v === 'comentar') {
            const campo = boton.parentElement.querySelector('input');
            valorar(id, 'mal', (campo && campo.value.trim()) || ' ');
            return;
        }
        valorar(id, boton.dataset.v, '');
    });

    function pintarRestantes() {
        el('.nohe-restantes').textContent = estado.restantes == null ? '' :
            (estado.restantes > 0 ? 'Te quedan ' + estado.restantes + ' mensajes hoy'
                                  : 'Ya usaste tus mensajes de hoy. Vuelve mañana.');
    }

    function revisarBoton() {
        enviar.disabled = estado.pensando || !caja.value.trim() || estado.restantes === 0;
    }

    async function mandar(texto) {
        texto = String(texto || '').trim();
        if (!texto || estado.pensando) return;
        estado.mensajes.push({ rol: 'persona', texto: texto });
        estado.pensando = true;
        caja.value = '';
        caja.style.height = '';
        revisarBoton();
        pintar();
        try {
            const r = await pedir(BASE + '/mensaje', 'POST',
                                  { texto: texto, conversacion_id: estado.conversacion });
            estado.conversacion = r.conversacion_id || estado.conversacion;
            estado.mensajes.push({ rol: 'nohe', texto: r.respuesta || '', id: r.mensaje_id || '', valor: '' });
            estado.restantes = r.restantes_hoy;
        } catch (error) {
            estado.mensajes.pop();
            caja.value = texto;
            if (error.codigo === 401) {
                if (opciones.alSalir) opciones.alSalir();
                else {
                    PARADISE.olvidar('token_sesion');
                    setTimeout(() => { window.location.href = PARADISE.URL_LOGIN; }, 1500);
                }
            }
            if (error.codigo === 429 && /hoy/.test(error.message)) estado.restantes = 0;
            avisar(error.message || 'Nohe-IA no respondió. Intenta otra vez.', 'malo');
        }
        estado.pensando = false;
        pintar();
        pintarRestantes();
        revisarBoton();
    }

    async function cargar() {
        const [hist, est] = await Promise.all([
            pedir(BASE + '/historial').catch(() => ({ mensajes: [] })),
            disponible(BASE)]);
        estado.conversacion = hist.conversacion_id || '';
        estado.mensajes = (hist.mensajes || []).filter((m) => m && m.texto)
            .map((m) => Object.assign({}, m, { comentado: Boolean(m.valor) }));
        estado.desde = porPartes ? Math.max(0, estado.mensajes.length - porPartes) : 0;
        estado.restantes = est.activo ? est.restantes_hoy : 0;
        estado.cargado = true;
        pintar();
        pintarRestantes();
        revisarBoton();
    }

    // ------------------------------------------------------------ eventos
    caja.addEventListener('input', () => {
        caja.style.height = '';
        caja.style.height = Math.min(caja.scrollHeight, 120) + 'px';
        revisarBoton();
    });
    caja.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey && window.matchMedia('(min-width: 760px)').matches) {
            e.preventDefault();
            mandar(caja.value);
        }
    });
    enviar.onclick = () => mandar(caja.value);
    el('.nohe-atajos').querySelectorAll('button[data-i]').forEach((b) => {
        b.onclick = () => mandar(atajos[Number(b.dataset.i)][2]);
    });
    if (el('.nohe-atajo-oro')) el('.nohe-atajo-oro').onclick = () => opciones.atajoOro.alTocar();
    if (el('.nohe-monitor')) el('.nohe-monitor').onclick = () => opciones.irASoporte();
    el('.nohe-nueva').onclick = () => {
        if (estado.pensando) return;
        estado.conversacion = '';
        estado.mensajes = [];
        estado.desde = 0;
        pintar();
        caja.focus();
    };
    el('.nohe-entendido').onclick = () => {
        try { localStorage.setItem(CLAVE_AVISO, '1'); } catch (error) { /* sin almacenamiento */ }
        el('.nohe-aviso').classList.add('oculto');
    };

    return {
        activar() {
            let visto = false;
            try { visto = localStorage.getItem(CLAVE_AVISO) === '1'; } catch (error) { visto = false; }
            el('.nohe-aviso').classList.toggle('oculto', visto);
            if (!estado.cargado) cargar();
            else pintar();
        },
        desactivar() { /* no pregunta nada en segundo plano */ },
    };
}

window.NoheLIA = { montar: montar, disponible: disponible, formato: formato, escapar: escapar,
                   cargarImagenes: cargarImagenes };
})();
