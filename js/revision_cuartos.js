/*
 * 🧹 REVISIÓN DE CUARTOS EN LA WEB DE MODELOS (2026-12-16, api revision_cuartos.py)
 * ==================================================================================
 * Lo carga js/barra_modelo.js en todas las páginas de la modelo:
 *
 *   · ALERTA EN PANTALLA COMPLETA: si el monitor le reportó una falta al recibir
 *     su cuarto (sucio, incompleto o con daños), le sale apenas abre la web, con
 *     los ítems, el comentario y las fotos, hasta que pulsa «Entendido».
 *   · RevisionCuartos.historial(): cómo se recibió su cuarto cada día, quién lo
 *     revisó, novedades o 🌟 felicitación por entrega óptima, y sus reportes.
 *   · RevisionCuartos.reportar(): recibió el cuarto mal; elige los ítems, escribe
 *     y adjunta fotos. Suma una falta de supervisión al monitor responsable.
 *
 * turnos.html (Status Room) tiene los dos botones arriba.
 */
window.RevisionCuartos = (function () {
'use strict';

const API = PARADISE.API_URL;
const BASE = '/api/revisiones-cuartos';
const ESCOBA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 2v2"/><path d="M12 3h-2"/><path d="M13.5 10.5 22 2"/><path d="M14.734 13.841a2 2 0 0 0-.314-2.42L12.58 9.58a2 2 0 0 0-2.421-.314l-7.657 4.461A1 1 0 0 0 2.3 15.3l6.403 6.403a1 1 0 0 0 1.571-.204z"/><path d="M20 15v4"/><path d="M22 17h-4"/><path d="M4 4v4"/><path d="m5 18 2-2"/><path d="M6 6H2"/><path d="m7.699 10.7 5.602 5.601"/></svg>';
const CADA_MS = 3 * 60 * 1000;        // la alerta se pregunta como mucho cada 3 min por pestaña
const fotosCache = {};

function token() { return localStorage.getItem('token_sesion') || ''; }
function esc(t) {
    return String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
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
    const r = await fetch(API + BASE + ruta, {
        method: metodo || 'GET', cache: 'no-store',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token() },
        body: cuerpo ? JSON.stringify(cuerpo) : undefined,
    });
    let datos = {};
    try { datos = await r.json(); } catch (e) { datos = {}; }
    if (!r.ok) throw new Error(textoDetalle(datos.detail) || 'No se pudo completar la acción.');
    return datos;
}

async function foto(id) {
    if (fotosCache[id]) return fotosCache[id];
    const r = await fetch(API + BASE + '/foto/' + encodeURIComponent(id), { headers: { 'Authorization': 'Bearer ' + token() } });
    if (!r.ok) throw new Error('foto');
    fotosCache[id] = URL.createObjectURL(await r.blob());
    return fotosCache[id];
}

function estilos() {
    if (document.getElementById('rc-estilos')) return;
    const css = document.createElement('style');
    css.id = 'rc-estilos';
    css.textContent = `
.rc-capa { position: fixed; inset: 0; z-index: 9000; background: rgba(5,5,6,.97); color: #f4efe1;
  overflow-y: auto; font-family: inherit; -webkit-overflow-scrolling: touch; }
.rc-alerta { max-width: 560px; margin: 0 auto; padding: 28px 18px 40px; }
.rc-alerta .rc-icono { width: 74px; height: 74px; border-radius: 50%; display: grid; place-items: center; margin: 4px auto 14px;
  background: rgba(239,68,68,.15); border: 2px solid #ef4444; color: #fca5a5; }
.rc-alerta .rc-icono svg { width: 38px; height: 38px; }
.rc-alerta h2 { text-align: center; font-size: 1.35rem; margin: 0 0 6px; color: #fca5a5; }
.rc-alerta .rc-sub { text-align: center; color: #b9b3a1; font-size: .9rem; margin-bottom: 18px; }
.rc-tarjeta { background: #121214; border: 1px solid #2c281d; border-radius: 16px; padding: 14px; margin-bottom: 12px; }
.rc-tarjeta h4 { margin: 0 0 8px; font-size: .82rem; letter-spacing: .08em; text-transform: uppercase; color: #d9b44a; }
.rc-item { padding: 8px 0; border-top: 1px solid #23201a; font-size: .92rem; }
.rc-item:first-of-type { border-top: 0; }
.rc-item b { color: #fff; }
.rc-item .rc-obs { color: #c8c2ae; font-size: .85rem; margin-top: 3px; }
.rc-fotos { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 8px; }
.rc-fotos img { width: 92px; height: 92px; object-fit: cover; border-radius: 10px; border: 1px solid #3a3424; cursor: zoom-in; background: #1b1a16; }
.rc-boton { width: 100%; border: 0; border-radius: 14px; padding: 15px; font-size: 1rem; font-weight: 700; cursor: pointer;
  background: linear-gradient(135deg,#e6c25a,#b8901f); color: #1d1606; margin-top: 8px; }
.rc-boton:disabled { opacity: .6; }
.rc-boton.sec { background: #1b1a16; color: #f4efe1; border: 1px solid #3a3424; }
.rc-hoja-velo { position: fixed; inset: 0; z-index: 8000; background: rgba(0,0,0,.6); }
.rc-hoja { position: fixed; left: 0; right: 0; bottom: 0; z-index: 8001; max-height: 92vh; display: flex; flex-direction: column;
  background: #0e0e10; color: #f4efe1; border-top: 1px solid #8a6a12; border-radius: 22px 22px 0 0; }
@media (min-width: 760px) { .rc-hoja { left: 50%; transform: translateX(-50%); width: 560px; } }
.rc-hoja-cab { display: flex; align-items: center; gap: 10px; padding: 16px; border-bottom: 1px solid #2c281d; }
.rc-hoja-cab h3 { flex: 1; margin: 0; font-size: 1.05rem; display: flex; gap: 8px; align-items: center; }
.rc-hoja-cab h3 svg { width: 20px; height: 20px; color: #d9b44a; }
.rc-hoja-cab button { background: none; border: 0; color: #b9b3a1; font-size: 22px; cursor: pointer; }
.rc-hoja-cuerpo { padding: 14px 16px 22px; overflow-y: auto; }
.rc-dia { background: #121214; border: 1px solid #2c281d; border-radius: 14px; padding: 12px; margin-bottom: 10px; }
.rc-dia-cab { display: flex; gap: 8px; align-items: center; cursor: pointer; }
.rc-dia-cab .rc-fecha { flex: 1; font-weight: 700; font-size: .92rem; }
.rc-dia-cab .rc-quien { display: block; font-weight: 400; color: #b9b3a1; font-size: .8rem; margin-top: 2px; }
.rc-chip { font-size: .72rem; font-weight: 700; border-radius: 999px; padding: 5px 9px; white-space: nowrap; }
.rc-chip.ok { background: rgba(76,175,80,.18); color: #a5d6a7; }
.rc-chip.nov { background: rgba(255,152,0,.18); color: #ffd180; }
.rc-chip.falta { background: rgba(239,68,68,.2); color: #fca5a5; }
.rc-chip.anulado { background: #23201a; color: #8d8673; }
.rc-detalle { margin-top: 10px; }
.rc-linea { display: flex; justify-content: space-between; gap: 10px; font-size: .85rem; padding: 6px 0; border-top: 1px solid #1f1d17; }
.rc-linea .rc-est-ok { color: #a5d6a7; } .rc-linea .rc-est-nov { color: #ffd180; }
.rc-felicita { background: linear-gradient(135deg, rgba(217,180,74,.2), rgba(217,180,74,.05)); border: 1px solid #8a6a12;
  border-radius: 12px; padding: 10px; font-size: .88rem; margin-top: 8px; }
.rc-vacio { text-align: center; color: #8d8673; padding: 24px 6px; font-size: .9rem; }
.rc-titulo { font-size: .78rem; letter-spacing: .08em; text-transform: uppercase; color: #d9b44a; margin: 16px 0 8px; font-weight: 700; }
.rc-campo { margin-bottom: 12px; }
.rc-campo label.rc-l { display: block; font-size: .8rem; color: #b9b3a1; margin-bottom: 6px; }
.rc-campo select, .rc-campo textarea { width: 100%; background: #121214; color: #f4efe1; border: 1px solid #3a3424;
  border-radius: 12px; padding: 10px; font-size: .92rem; font-family: inherit; }
.rc-campo textarea { min-height: 84px; resize: vertical; }
.rc-check { display: flex; gap: 10px; align-items: center; padding: 9px 4px; font-size: .92rem; border-top: 1px solid #1f1d17; }
.rc-check input { width: 19px; height: 19px; accent-color: #d9b44a; flex: none; }
.rc-cat { font-size: .72rem; color: #8d8673; margin-left: auto; }
.rc-foto-btn { border: 1px dashed #3a3424; background: transparent; color: #b9b3a1; border-radius: 10px; padding: 10px 12px; cursor: pointer; }
.rc-visor { position: fixed; inset: 0; z-index: 9500; background: rgba(0,0,0,.94); display: grid; place-items: center; }
.rc-visor img { max-width: 96vw; max-height: 92vh; border-radius: 8px; }
.rc-aviso { position: fixed; left: 50%; bottom: 96px; transform: translateX(-50%); z-index: 9600; background: #1b1a16;
  border: 1px solid #8a6a12; color: #f4efe1; padding: 11px 16px; border-radius: 12px; font-size: .9rem; max-width: 90vw; }
.rc-aviso.malo { border-color: #ef4444; color: #fca5a5; }
`;
    document.head.appendChild(css);
}

function avisar(texto, tipo) {
    const a = document.createElement('div');
    a.className = 'rc-aviso ' + (tipo || '');
    a.textContent = texto;
    document.body.appendChild(a);
    setTimeout(() => a.remove(), tipo === 'malo' ? 6000 : 3500);
}

function visor(src) {
    const v = document.createElement('div');
    v.className = 'rc-visor';
    v.innerHTML = '<img alt="">';
    v.querySelector('img').src = src;
    v.onclick = () => v.remove();
    document.body.appendChild(v);
}

/* Pone las fotos (con token) dentro de los <img data-rc-foto="id">. */
function cargarFotos(raiz) {
    raiz.querySelectorAll('img[data-rc-foto]').forEach((img) => {
        foto(img.dataset.rcFoto).then((src) => { img.src = src; img.onclick = () => visor(src); })
            .catch(() => { img.alt = 'sin foto'; });
    });
}
function htmlFotos(ids) {
    return (ids && ids.length) ? '<div class="rc-fotos">' + ids.map((id) => '<img alt="" data-rc-foto="' + esc(id) + '">').join('') + '</div>' : '';
}

function fechaLarga(iso) {
    const d = new Date(iso);
    if (isNaN(d)) return iso || '';
    return d.toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' }) + ' · ' +
        d.toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit' });
}

// =====================================================================
// ⚠️ ALERTA EN PANTALLA COMPLETA
// =====================================================================
let mostrando = false;

function alertaFalta(rev) {
    return new Promise((listo) => {
        estilos();
        const afectados = new Set((rev.falta && rev.falta.items) || []);
        const items = (rev.items || []).filter((i) => afectados.has(i.id));
        const capa = document.createElement('div');
        capa.className = 'rc-capa';
        capa.innerHTML = '<div class="rc-alerta"><div class="rc-icono">' + ESCOBA + '</div>' +
            '<h2>Falta en la entrega del cuarto ' + esc(rev.room) + '</h2>' +
            '<div class="rc-sub">' + esc(fechaLarga(rev.falta.cuando || rev.cuando)) + '<br>Revisó: <b>' + esc(rev.monitor) + '</b></div>' +
            '<div class="rc-tarjeta"><h4>Comentario del monitor</h4><div style="font-size:.95rem;line-height:1.5">' +
            esc(rev.falta.comentario) + '</div>' + htmlFotos(rev.falta.fotos) + '</div>' +
            '<div class="rc-tarjeta"><h4>Ítems con novedad</h4>' +
            items.map((i) => '<div class="rc-item"><b>' + esc(i.nombre) + '</b>' +
                (i.observacion ? '<div class="rc-obs">' + esc(i.observacion) + '</div>' : '') + htmlFotos(i.fotos) + '</div>').join('') +
            '</div><div style="font-size:.85rem;color:#b9b3a1;text-align:center;margin:6px 0 4px">' +
            'Recuerda entregar tu cuarto limpio y con todos sus equipos e insumos.</div>' +
            '<button class="rc-boton">Entendido</button></div>';
        document.body.appendChild(capa);
        cargarFotos(capa);
        const boton = capa.querySelector('.rc-boton');
        boton.onclick = async () => {
            boton.disabled = true;
            try { await pedir('/falta/' + encodeURIComponent(rev.id) + '/vista', 'POST'); } catch (e) { /* la próxima vez */ }
            capa.remove();
            listo();
        };
    });
}

async function revisarPendientes(forzar) {
    if (!token() || mostrando) return;
    const clave = 'pdz_rc_revisado';
    try {
        const ultima = Number(sessionStorage.getItem(clave) || 0);
        if (!forzar && Date.now() - ultima < CADA_MS) return;
        sessionStorage.setItem(clave, String(Date.now()));
    } catch (e) { /* sin sessionStorage: igual pregunta */ }
    let datos;
    try { datos = await pedir('/pendientes'); } catch (e) { return; }
    const faltas = datos.faltas || [];
    if (!faltas.length) return;
    mostrando = true;
    for (const f of faltas) await alertaFalta(f);
    mostrando = false;
}

// =====================================================================
// HOJAS
// =====================================================================
function hoja(titulo) {
    estilos();
    const velo = document.createElement('div');
    velo.className = 'rc-hoja-velo';
    const h = document.createElement('div');
    h.className = 'rc-hoja';
    h.innerHTML = '<div class="rc-hoja-cab"><h3>' + ESCOBA + '<span></span></h3><button title="Cerrar">✕</button></div>' +
        '<div class="rc-hoja-cuerpo"><div class="rc-vacio">Cargando…</div></div>';
    h.querySelector('h3 span').textContent = titulo;
    document.body.appendChild(velo);
    document.body.appendChild(h);
    const cerrar = () => { velo.remove(); h.remove(); };
    velo.onclick = cerrar;
    h.querySelector('.rc-hoja-cab button').onclick = cerrar;
    return { cuerpo: h.querySelector('.rc-hoja-cuerpo'), cerrar: cerrar };
}

function chipDe(r) {
    if (r.falta) return '<span class="rc-chip falta">Falta reportada</span>';
    if (r.optima) return '<span class="rc-chip ok">🌟 Óptima</span>';
    return '<span class="rc-chip nov">' + r.novedades + ' novedad' + (r.novedades === 1 ? '' : 'es') + '</span>';
}

async function historial() {
    const h = hoja('Historial de revisiones');
    let datos;
    try { datos = await pedir('/historial'); } catch (e) { h.cuerpo.innerHTML = '<div class="rc-vacio">' + esc(e.message) + '</div>'; return; }
    const revs = datos.revisiones || [];
    const reps = datos.reportes || [];
    let html = '<div style="font-size:.85rem;color:#b9b3a1;margin-bottom:10px">Cómo recibió el monitor tu cuarto cada día (últimos 45 días). Toca un día para ver el detalle.</div>';
    if (!revs.length) html += '<div class="rc-vacio">Todavía no hay revisiones de tus entregas.</div>';
    revs.forEach((r, n) => {
        const afectados = new Set((r.falta && r.falta.items) || []);
        html += '<div class="rc-dia"><div class="rc-dia-cab" data-n="' + n + '"><span class="rc-fecha">Cuarto ' + esc(r.room) + ' · ' +
            esc(fechaLarga(r.cuando)) + '<span class="rc-quien">Revisó ' + esc(r.monitor) + ' · ' + esc(r.jornada) + '</span></span>' +
            chipDe(r) + '</div><div class="rc-detalle" hidden>' +
            (r.optima ? '<div class="rc-felicita">🌟 <b>¡Felicitaciones!</b> Entregaste tu cuarto en estado óptimo.</div>' : '') +
            (r.falta ? '<div class="rc-tarjeta" style="margin-top:8px;border-color:#7f1d1d"><h4 style="color:#fca5a5">Falta reportada</h4>' +
                esc(r.falta.comentario) + htmlFotos(r.falta.fotos) + '</div>' : '') +
            (r.items || []).map((i) => '<div class="rc-linea"><span>' + esc(i.nombre) +
                (i.observacion ? '<div style="color:#c8c2ae;font-size:.8rem">' + esc(i.observacion) + '</div>' : '') +
                (afectados.has(i.id) ? '<div style="color:#fca5a5;font-size:.75rem">En la falta</div>' : '') +
                htmlFotos(i.fotos) + '</span><span class="' + (i.estado === 'ok' ? 'rc-est-ok">✓ OK' : 'rc-est-nov">Con novedad') +
                '</span></div>').join('') + '</div></div>';
    });
    if (reps.length) {
        html += '<div class="rc-titulo">Tus reportes de cuarto recibido mal</div>';
        reps.forEach((r) => {
            html += '<div class="rc-dia"><div class="rc-dia-cab"><span class="rc-fecha">Cuarto ' + esc(r.room) + ' · ' + esc(fechaLarga(r.cuando)) +
                '<span class="rc-quien">' + esc((r.items || []).map((i) => i.nombre).join(', ')) + '</span></span>' +
                (r.estado === 'anulado' ? '<span class="rc-chip anulado">Anulado</span>' : '<span class="rc-chip nov">Enviado</span>') +
                '</div><div style="font-size:.85rem;color:#c8c2ae;margin-top:6px">' + esc(r.observacion) + '</div>' + htmlFotos(r.fotos) + '</div>';
        });
    }
    h.cuerpo.innerHTML = html;
    h.cuerpo.querySelectorAll('.rc-dia-cab[data-n]').forEach((cab) => {
        cab.onclick = () => {
            const det = cab.nextElementSibling;
            det.hidden = !det.hidden;
            if (!det.hidden && !det.dataset.cargado) { det.dataset.cargado = '1'; cargarFotos(det); }
        };
    });
    h.cuerpo.querySelectorAll('.rc-dia > .rc-fotos').forEach(cargarFotos);
    h.cuerpo.querySelectorAll('.rc-dia').forEach((d) => { if (!d.querySelector('.rc-dia-cab[data-n]')) cargarFotos(d); });
}

/* Las fotos van ORIGINALES (sin achicar ni recomprimir) a Drive, una por una,
   al enviar; aquí solo se muestran con una vista previa local. */
function elegirFoto(archivo) {
    if (!archivo || !archivo.type.startsWith('image/')) throw new Error('Solo se pueden adjuntar imágenes.');
    if (archivo.size > 30 * 1024 * 1024) throw new Error('Esa foto pesa más de 30 MB.');
    return { archivo: archivo, src: URL.createObjectURL(archivo), id: '' };
}

async function subirFotos(fotos, alAvanzar) {
    const ids = [];
    for (let n = 0; n < fotos.length; n++) {
        const f = fotos[n];
        if (!f.id) {
            if (alAvanzar) alAvanzar(n + 1, fotos.length);
            const formulario = new FormData();
            formulario.append('archivo', f.archivo, f.archivo.name || 'foto.jpg');
            const r = await fetch(API + BASE + '/foto', {
                method: 'POST', headers: { 'Authorization': 'Bearer ' + token() }, body: formulario });
            let datos = {};
            try { datos = await r.json(); } catch (e) { datos = {}; }
            if (!r.ok) throw new Error(textoDetalle(datos.detail) || 'No se pudo subir una foto.');
            f.id = datos.id;
        }
        ids.push(f.id);
    }
    return ids;
}

async function reportar() {
    const h = hoja('Reportar cuarto');
    let datos;
    try { datos = await pedir('/items'); } catch (e) { h.cuerpo.innerHTML = '<div class="rc-vacio">' + esc(e.message) + '</div>'; return; }
    const fotos = [];
    const elegidos = new Set();
    h.cuerpo.innerHTML = '<div style="font-size:.88rem;color:#c8c2ae;margin-bottom:12px;line-height:1.5">' +
        '¿Recibiste el cuarto sucio, sin los 6 productos o la toalla, o con equipos con fallas? Cuéntanos: ' +
        'el monitor que debía revisarlo recibe una falta de supervisión.</div>' +
        '<div class="rc-campo"><label class="rc-l">Cuarto que recibiste</label><select id="rc-room">' +
        '<option value="">Elige el cuarto</option>' +
        (datos.cuartos || []).map((n) => '<option value="' + n + '"' + (n === datos.cuarto ? ' selected' : '') + '>Cuarto ' + n + '</option>').join('') +
        '</select></div><div class="rc-campo"><label class="rc-l">¿Qué estaba mal?</label><div id="rc-items"></div></div>' +
        '<div class="rc-campo"><label class="rc-l">Observación</label><textarea id="rc-obs" placeholder="Describe lo que encontraste"></textarea></div>' +
        '<div class="rc-campo"><label class="rc-l">Fotos (hasta 4)</label><div class="rc-fotos" id="rc-fotos"></div>' +
        '<input type="file" id="rc-archivo" accept="image/*" multiple hidden></div>' +
        '<button class="rc-boton" id="rc-enviar">Enviar reporte</button>';
    const cajaItems = h.cuerpo.querySelector('#rc-items');
    (datos.items || []).forEach((it) => {
        const l = document.createElement('label');
        l.className = 'rc-check';
        l.innerHTML = '<input type="checkbox"><span></span><span class="rc-cat"></span>';
        l.querySelector('span').textContent = it.nombre;
        l.querySelector('.rc-cat').textContent = it.categoria;
        l.querySelector('input').onchange = (e) => { if (e.target.checked) elegidos.add(it.id); else elegidos.delete(it.id); };
        cajaItems.appendChild(l);
    });
    const archivo = h.cuerpo.querySelector('#rc-archivo');
    const cajaFotos = h.cuerpo.querySelector('#rc-fotos');
    function pintarFotos() {
        cajaFotos.innerHTML = '';
        fotos.forEach((f, i) => {
            const img = document.createElement('img');
            img.src = f.src; img.title = 'Toca para quitar';
            img.onclick = () => { URL.revokeObjectURL(f.src); fotos.splice(i, 1); pintarFotos(); };
            cajaFotos.appendChild(img);
        });
        if (fotos.length < 4) {
            const b = document.createElement('button');
            b.type = 'button'; b.className = 'rc-foto-btn'; b.textContent = '📷 Adjuntar foto';
            b.onclick = () => archivo.click();
            cajaFotos.appendChild(b);
        }
    }
    archivo.onchange = async () => {
        for (const a of Array.from(archivo.files || [])) {
            if (fotos.length >= 4) break;
            try { fotos.push(elegirFoto(a)); } catch (e) { avisar(e.message, 'malo'); }
        }
        archivo.value = '';
        pintarFotos();
    };
    pintarFotos();
    const enviar = h.cuerpo.querySelector('#rc-enviar');
    enviar.onclick = async () => {
        const room = Number(h.cuerpo.querySelector('#rc-room').value || 0);
        const obs = h.cuerpo.querySelector('#rc-obs').value.trim();
        if (!room) { avisar('Elige el cuarto que recibiste.', 'malo'); return; }
        if (!elegidos.size) { avisar('Elige qué estaba mal.', 'malo'); return; }
        if (!obs) { avisar('Escribe qué encontraste.', 'malo'); return; }
        enviar.disabled = true;
        enviar.textContent = 'Enviando…';
        try {
            const ids = await subirFotos(fotos, (n, total) => { enviar.textContent = 'Subiendo foto ' + n + ' de ' + total + '…'; });
            enviar.textContent = 'Enviando…';
            const r = await pedir('/reportar', 'POST', { room: room, items: Array.from(elegidos), observacion: obs, fotos: ids });
            h.cerrar();
            avisar(r.mensaje);
        } catch (e) {
            avisar(e.message, 'malo');
            enviar.disabled = false;
            enviar.textContent = 'Enviar reporte';
        }
    };
}

if (token()) {
    revisarPendientes(/(^|\/)(panel|index)?(\.html)?$/.test(window.location.pathname));
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') revisarPendientes(); });
}

return { historial: historial, reportar: reportar, revisarPendientes: revisarPendientes, icono: ESCOBA };
})();
