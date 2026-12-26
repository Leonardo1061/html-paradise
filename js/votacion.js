/*
 * 🏆 VOTACIÓN «MEJOR MONITOR DEL AÑO 2026» (2026-12-26, api votacion_monitor.py)
 * ============================================================================
 * Lo carga js/barra_modelo.js. El banner sale en el Inicio (panel.html).
 *
 *   · Mientras el CEO la tenga abierta, a las partícipes de Paradise, Satélites, Tropic e Imperio les sale
 *     el banner. Abre la votación en pantalla completa: aviso de anonimato → los 5
 *     monitores, uno por uno → voto directo y mensaje → gracias.
 *   · «Nunca he trabajado con este monitor» esconde sus estrellas y pasa al siguiente.
 *   · Votar no es obligatorio: el banner y la tarjeta de «ya votaste» llevan una ✕. Al cerrarlos
 *     salen del Inicio y quedan en la campana 🔔 de todas las páginas, con «Votar» si aún no
 *     ha votado (2026-12-26).
 *   · Qué preguntas salen (el ítem de habitaciones es solo de Studio) lo decide la API.
 *   · Lo que va marcando se guarda en esta pestaña (sessionStorage) por si se recarga la
 *     página, y se borra al enviar. Un solo envío: no se puede cambiar.
 */
window.VotacionMonitor = (function () {
'use strict';

const IMAGEN = 'img/monitor-del-ano-2026.jpg?v=1';
const BORRADOR = 'pdz_votacion_2026';
const NOTAS = ['', 'Muy mal', 'Mal', 'Regular', 'Bien', 'Excelente'];
const ESTRELLA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.9 5.9 6.5.95-4.7 4.6 1.1 6.45L12 17.45 6.2 20.5l1.1-6.45-4.7-4.6 6.5-.95z"/></svg>';
const CANDADO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2.5"/><path d="M8 11V7a4 4 0 018 0v4"/></svg>';
const CHULO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const EQUIS = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';

const B = window.PARADISE_BARRA;
const ID = 'votacion_2026';

let datos = null;
let capa = null;
let paso = 0;             // 0 aviso · 1..5 monitores · 6 cierre · 7 gracias
let voto = nuevo();
let enviando = false;

function nuevo() { return { monitores: {}, directo: '', mensaje: '', para: '' }; }
function token() { return localStorage.getItem('token_sesion') || ''; }
function esc(t) {
    return String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// =====================================================================
// API Y BORRADOR
// =====================================================================
async function pedir(ruta, cuerpo) {
    const opciones = { method: cuerpo ? 'POST' : 'GET', cache: 'no-store', headers: { 'Authorization': 'Bearer ' + token() } };
    if (cuerpo) {
        opciones.headers['Content-Type'] = 'application/json';
        opciones.body = JSON.stringify(cuerpo);
    }
    let r;
    try { r = await fetch(PARADISE.API_URL + '/api/votacion' + ruta, opciones); }
    catch (e) { throw new Error('No hay conexión. Tus respuestas siguen aquí: intenta otra vez.'); }
    let d = {};
    try { d = await r.json(); } catch (e) { d = {}; }
    if (!r.ok) {
        const error = new Error((d && typeof d.detail === 'string' && d.detail) || 'No se pudo enviar. Intenta otra vez.');
        error.estado = r.status;
        throw error;
    }
    return d;
}

function guardarBorrador() {
    try { sessionStorage.setItem(BORRADOR, JSON.stringify({ de: token().slice(-8), voto: voto })); } catch (e) { /* modo privado */ }
}
function leerBorrador() {
    try {
        const b = JSON.parse(sessionStorage.getItem(BORRADOR) || 'null');
        if (b && b.de === token().slice(-8) && b.voto && b.voto.monitores) voto = Object.assign(nuevo(), b.voto);
    } catch (e) { /* borrador dañado: empieza de cero */ }
}
function borrarBorrador() {
    voto = nuevo();
    try { sessionStorage.removeItem(BORRADOR); } catch (e) { /* nada */ }
}

// =====================================================================
// REGLAS DE LA PANTALLA (la API vuelve a revisar todo)
// =====================================================================
function de(clave) { return voto.monitores[clave] || (voto.monitores[clave] = { nunca: false, estrellas: {} }); }
function faltan(clave) {
    const m = de(clave);
    return m.nunca ? 0 : datos.items.filter((i) => !m.estrellas[i.clave]).length;
}
function primerPendiente() {
    const i = datos.monitores.findIndex((m) => faltan(m.clave) > 0);
    return i < 0 ? datos.monitores.length + 1 : i + 1;
}
function paraEnviar() {
    const monitores = {};
    datos.monitores.forEach((m) => {
        const r = de(m.clave);
        if (r.nunca) { monitores[m.clave] = { trabajo: false }; return; }
        const estrellas = {};
        datos.items.forEach((i) => { estrellas[i.clave] = r.estrellas[i.clave]; });
        monitores[m.clave] = { trabajo: true, estrellas: estrellas };
    });
    return { monitores: monitores, directo: voto.directo, mensaje: voto.mensaje, mensaje_para: voto.para };
}

// =====================================================================
// ESTILOS (negro y dorado, como el afiche)
// =====================================================================
function estilos() {
    if (document.getElementById('vm-estilos')) return;
    const css = document.createElement('style');
    css.id = 'vm-estilos';
    css.textContent = `
.vm-ban { display: block; width: 100%; box-sizing: border-box; margin: 0 0 14px; padding: 0; border: 1px solid #B58A28; border-radius: 22px;
  overflow: hidden; background: #0D0B07; color: #F4F1E8; text-align: left; cursor: pointer; font: 500 14px/1.45 Manrope, system-ui, sans-serif;
  box-shadow: 0 10px 26px rgba(20,14,4,.28); }
.vm-caja { position: relative; }
.vm-caja .vm-cierra { position: absolute; top: 8px; right: 8px; width: 44px; height: 44px; border-radius: 22px; border: 1px solid rgba(243,217,139,.55);
  background: rgba(11,10,8,.78); color: #F4F1E8; cursor: pointer; display: grid; place-items: center; }
.vm-ban img { display: block; width: 100%; aspect-ratio: 4 / 3; object-fit: cover; object-position: 50% 14%; }
.vm-ban-t { display: flex; flex-direction: column; align-items: flex-start; gap: 12px; padding: 14px 16px 16px; }
.vm-ban-t b { display: block; font: 600 19px/1.2 Fraunces, Georgia, serif; color: #F3D98B; margin-bottom: 3px; }
.vm-votar { flex: none; background: #D9B44A; color: #1A1404; border-radius: 999px; padding: 11px 28px; font-weight: 800; font-size: 15px; }
@media (min-width: 620px) { .vm-ban { display: grid; grid-template-columns: 1fr 1fr; align-items: center; } .vm-ban-t { padding: 24px 28px; } .vm-ban-t b { font-size: 24px; } }
.vm-ban:focus-visible, .vm-capa button:focus-visible { outline: 3px solid #F3D98B; outline-offset: 2px; }
.vm-ya { display: flex; align-items: center; gap: 12px; margin: 0 0 14px; padding: 13px 16px; border-radius: 18px; background: #0D0B07; color: #F4F1E8;
  border: 1px solid #B58A28; font: 500 14px/1.4 Manrope, system-ui, sans-serif; }
.vm-ya > span { flex: 1; }
.vm-ya button { flex: none; width: 44px; height: 44px; margin: -8px -10px -8px 0; border: 0; background: transparent; color: #F4F1E8; cursor: pointer;
  display: grid; place-items: center; }
.vm-ya b { display: block; color: #F3D98B; }
.vm-ya > svg { flex: none; width: 24px; height: 24px; color: #D9B44A; }
.vm-capa { position: fixed; inset: 0; z-index: 9060; background: #0B0A08; color: #F4F1E8; overflow-y: auto; -webkit-overflow-scrolling: touch;
  font: 500 15px/1.5 Manrope, system-ui, sans-serif; }
.vm-capa * { box-sizing: border-box; }
.vm-cab { position: sticky; top: 0; z-index: 2; background: #0B0A08; padding: calc(10px + env(safe-area-inset-top)) 12px 10px 18px; border-bottom: 1px solid #2E2919; }
.vm-cab > div { max-width: 560px; margin: 0 auto; display: flex; align-items: center; gap: 10px; }
.vm-cab b { flex: 1; font-size: 14px; color: #F3D98B; }
.vm-x { flex: none; width: 44px; height: 44px; border-radius: 22px; border: 1px solid #4A4128; background: transparent; color: #F4F1E8; cursor: pointer;
  display: grid; place-items: center; }
.vm-cab .vm-barra { height: 4px; border-radius: 2px; background: #2E2919; margin-top: 10px; display: block; overflow: hidden; }
.vm-barra i { display: block; height: 100%; border-radius: 2px; background: #D9B44A; transition: width .25s ease; }
.vm-cuerpo { max-width: 560px; margin: 0 auto; padding: 18px 18px 0; display: flex; flex-direction: column; gap: 18px; }
.vm-cuerpo h1 { margin: 0; font: 600 27px/1.18 Fraunces, Georgia, serif; color: #F3D98B; outline: none; text-wrap: balance; }
.vm-cuerpo p { margin: 0; }
.vm-suave { color: #B9B4A3; }
.vm-afiche { width: 100%; max-width: 400px; margin: 0 auto; aspect-ratio: 3 / 4; border-radius: 18px; display: block; }
.vm-anon { display: flex; gap: 14px; padding: 16px; border-radius: 16px; background: #1D1809; border: 1px solid #B58A28; }
.vm-anon svg { flex: none; width: 26px; height: 26px; color: #D9B44A; }
.vm-anon b { display: block; font-size: 16px; color: #F3D98B; }
.vm-quien { display: flex; align-items: center; gap: 14px; }
.vm-foto { flex: none; width: 72px; height: 72px; border-radius: 36px; object-fit: cover; border: 2px solid #D9B44A; background: #1D1809; color: #F3D98B;
  display: grid; place-items: center; font: 600 24px Fraunces, Georgia, serif; }
.vm-foto.ch { width: 44px; height: 44px; font-size: 16px; border-width: 1px; }
.vm-op { display: flex; align-items: center; gap: 12px; width: 100%; min-height: 52px; padding: 12px 14px; border-radius: 14px; border: 1.5px solid #4A4128;
  background: #15130D; color: #F4F1E8; font: 700 15px/1.35 Manrope, system-ui, sans-serif; text-align: left; cursor: pointer; }
.vm-op .vm-marca { flex: none; width: 24px; height: 24px; border-radius: 7px; border: 2px solid #8A8060; display: grid; place-items: center; color: transparent; }
.vm-op.redonda .vm-marca { border-radius: 12px; }
.vm-op .vm-marca svg { width: 15px; height: 15px; }
.vm-op.on { border-color: #D9B44A; background: #241D0B; }
.vm-op.on .vm-marca { background: #D9B44A; border-color: #D9B44A; color: #1A1404; }
.vm-op small { display: block; font-weight: 500; font-size: 13px; color: #B9B4A3; }
.vm-preg { border: 0; margin: 0; padding: 18px 0 0; border-top: 1px solid #2E2919; min-width: 0; }
.vm-preg legend { float: left; width: 100%; padding: 0; font-weight: 800; font-size: 16px; }
.vm-preg p { clear: both; padding-top: 4px; font-size: 14.5px; color: #CFCAB9; }
.vm-est { display: flex; align-items: center; margin: 8px 0 0 -8px; }
.vm-est label { position: relative; width: 48px; height: 48px; display: grid; place-items: center; cursor: pointer; border-radius: 12px; }
.vm-est input { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: pointer; }
.vm-est svg { width: 34px; height: 34px; fill: transparent; stroke: #8A8060; stroke-width: 1.5; stroke-linejoin: round; }
.vm-est label.on svg { fill: #D9B44A; stroke: #D9B44A; }
.vm-est label:has(input:focus-visible) { outline: 2px solid #F3D98B; outline-offset: -2px; }
.vm-est output { margin-left: 8px; font-size: 13.5px; font-weight: 700; color: #F3D98B; }
.vm-lista { display: flex; flex-direction: column; gap: 10px; }
.vm-campo { display: flex; flex-direction: column; gap: 6px; font-weight: 700; font-size: 14px; }
.vm-campo textarea, .vm-campo select { width: 100%; border: 1.5px solid #4A4128; border-radius: 12px; background: #15130D; color: #F4F1E8;
  font: 500 16px/1.45 Manrope, system-ui, sans-serif; padding: 12px 14px; }
.vm-campo textarea { height: 116px; resize: vertical; }
.vm-campo textarea::placeholder { color: #9A947F; }
.vm-campo select { height: 50px; }
.vm-pie { position: sticky; bottom: 0; margin: 0 -18px; padding: 12px 18px calc(14px + env(safe-area-inset-bottom)); background: #0B0A08;
  border-top: 1px solid #2E2919; }
.vm-pie .vm-ayuda { min-height: 20px; margin: 0 0 8px; text-align: center; font-size: 13.5px; color: #CFCAB9; }
.vm-pie .vm-ayuda.mal { color: #FF9C8C; font-weight: 700; }
.vm-pie > div { display: flex; gap: 10px; }
.vm-b1, .vm-b2 { height: 52px; border-radius: 26px; font: 800 16px Manrope, system-ui, sans-serif; cursor: pointer; padding: 0 22px; }
.vm-b1 { flex: 1; border: 0; background: #D9B44A; color: #1A1404; }
.vm-b1:disabled { background: #3A3422; color: #A79F86; cursor: default; }
.vm-b2 { border: 1.5px solid #6B6040; background: transparent; color: #F4F1E8; }
.vm-fin { align-items: center; text-align: center; padding-top: 56px; }
.vm-fin > svg { width: 84px; height: 84px; fill: #D9B44A; }
@media (max-width: 350px) { .vm-est label { width: 42px; } .vm-est svg { width: 30px; } .vm-est output { font-size: 12px; margin-left: 4px; } }
@media (prefers-reduced-motion: reduce) { .vm-barra i { transition: none; } }
`;
    document.head.appendChild(css);
}

function foto(m, chica) {
    const clase = 'vm-foto' + (chica ? ' ch' : '');
    if (m.foto) return '<img class="' + clase + '" alt="" src="data:image/png;base64,' + esc(m.foto) + '">';
    const iniciales = m.nombre.split(' ').map((p) => p[0]).slice(0, 2).join('');
    return '<span class="' + clase + '" aria-hidden="true">' + esc(iniciales) + '</span>';
}

// =====================================================================
// LA CAPA
// =====================================================================
function cerrar() {
    if (enviando) return;
    if (capa) capa.remove();
    capa = null;
    document.documentElement.style.overflow = '';
    document.removeEventListener('keydown', alTeclear);
}
function alTeclear(e) { if (e.key === 'Escape') cerrar(); }

function abrir() {
    if (!datos || !datos.mostrar || datos.ya_voto || capa) return;
    estilos();
    capa = document.createElement('div');
    capa.className = 'vm-capa';
    capa.setAttribute('role', 'dialog');
    capa.setAttribute('aria-modal', 'true');
    capa.setAttribute('aria-label', 'Votación Mejor Monitor del Año 2026');
    document.body.appendChild(capa);
    document.documentElement.style.overflow = 'hidden';
    document.addEventListener('keydown', alTeclear);
    ir(0);
}

function ir(n) {
    paso = n;
    const total = datos.monitores.length;
    if (n === 0) vistaAviso();
    else if (n <= total) vistaMonitor(datos.monitores[n - 1]);
    else if (n === total + 1) vistaCierre();
    else vistaGracias();
    capa.scrollTop = 0;
    const h = capa.querySelector('h1');
    if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
}

function montar(html, pie) {
    const total = datos.monitores.length;
    const titulo = paso >= 1 && paso <= total ? 'Monitor ' + paso + ' de ' + total
        : paso === total + 1 ? 'Último paso' : 'Mejor Monitor del Año 2026';
    capa.innerHTML = '<div class="vm-cab"><div><b>' + titulo + '</b>' +
        '<button type="button" class="vm-x" aria-label="Cerrar la votación">' + EQUIS + '</button></div>' +
        (paso >= 1 && paso <= total + 1 ? '<div class="vm-barra"><i style="width:' + Math.round(100 * paso / (total + 1)) + '%"></i></div>' : '') + '</div>' +
        '<div class="vm-cuerpo' + (paso > total + 1 ? ' vm-fin' : '') + '">' + html +
        (pie ? '<div class="vm-pie"><p class="vm-ayuda" role="status"></p><div>' + pie + '</div></div>' : '') + '</div>';
    capa.querySelector('.vm-x').onclick = cerrar;
    const atras = capa.querySelector('[data-atras]');
    if (atras) atras.onclick = () => { if (!enviando) ir(paso - 1); };
}
function ayuda(texto, mal) {
    const p = capa && capa.querySelector('.vm-ayuda');
    if (!p) return;
    p.textContent = texto;
    p.classList.toggle('mal', !!mal);
}

function vistaAviso() {
    const empezada = Object.keys(voto.monitores).some((c) => voto.monitores[c].nunca || Object.keys(voto.monitores[c].estrellas).length);
    montar('<h1>Vota por el Mejor Monitor del Año 2026</h1>' +
        '<div class="vm-anon">' + CANDADO + '<div><b>Tu votación es 100 % anónima y confidencial</b>' +
        'Tu nombre no se guarda con tus calificaciones ni con tu mensaje. Nadie, tampoco el CEO, ve quién puso cada nota.</div></div>' +
        '<p>Vas a responder por los ' + datos.monitores.length + ' monitores, uno por uno. Si nunca has trabajado con alguno, lo marcas y pasas al siguiente.</p>' +
        '<p class="vm-suave">Solo puedes enviar tu voto una vez y después no se puede cambiar. El premio se entrega en la fiesta de fin de año.</p>' +
        '<img class="vm-afiche" src="' + IMAGEN + '" alt="Afiche Monitor del Año 2026 con los cinco monitores nominados">',
        '<button type="button" class="vm-b1">' + (empezada ? 'Seguir votando' : 'Empezar a votar') + '</button>');
    capa.querySelector('.vm-b1').onclick = () => ir(primerPendiente());
}

function vistaMonitor(m) {
    const r = de(m.clave);
    montar('<div class="vm-quien">' + foto(m) + '<div><h1>' + esc(m.nombre) + '</h1><span class="vm-suave">' + esc(m.turno) + '</span></div></div>' +
        '<button type="button" class="vm-op" data-nunca role="checkbox"><span class="vm-marca">' + CHULO + '</span><span>Nunca he trabajado con este monitor</span></button>' +
        '<div class="vm-preguntas">' + datos.items.map((i, n) =>
            '<fieldset class="vm-preg" style="margin-bottom:18px" data-item="' + esc(i.clave) + '"><legend>' + (n + 1) + '. ' + esc(i.titulo) + '</legend><p>' + esc(i.pregunta) + '</p>' +
            '<div class="vm-est">' + [1, 2, 3, 4, 5].map((v) =>
                '<label><input type="radio" name="vm-' + esc(i.clave) + '" value="' + v + '" aria-label="' + v + (v === 1 ? ' estrella' : ' estrellas') + '">' + ESTRELLA + '</label>').join('') +
            '<output></output></div></fieldset>').join('') + '</div>',
        '<button type="button" class="vm-b2" data-atras>Atrás</button><button type="button" class="vm-b1">Continuar</button>');
    const nunca = capa.querySelector('[data-nunca]');
    const seguir = capa.querySelector('.vm-b1');
    const pintar = () => {
        nunca.classList.toggle('on', r.nunca);
        nunca.setAttribute('aria-checked', String(r.nunca));
        capa.querySelector('.vm-preguntas').style.display = r.nunca ? 'none' : '';
        capa.querySelectorAll('.vm-preg').forEach((f) => {
            const valor = r.estrellas[f.dataset.item] || 0;
            f.querySelectorAll('label').forEach((l, n) => { l.classList.toggle('on', n < valor); l.firstChild.checked = n + 1 === valor; });
            f.querySelector('output').textContent = NOTAS[valor];
        });
        const n = faltan(m.clave);
        seguir.disabled = n > 0;
        ayuda(r.nunca ? 'No cuenta en el promedio de este monitor.' : n === 0 ? '' : n === 1 ? 'Te falta 1 pregunta.' : 'Te faltan ' + n + ' preguntas.');
    };
    nunca.onclick = () => {
        r.nunca = !r.nunca;
        guardarBorrador();
        if (r.nunca) ir(paso + 1); else pintar();
    };
    capa.querySelectorAll('.vm-est input').forEach((e) => {
        e.onchange = () => {
            r.estrellas[e.closest('.vm-preg').dataset.item] = Number(e.value);
            guardarBorrador();
            pintar();
        };
    });
    seguir.onclick = () => { if (!faltan(m.clave)) ir(paso + 1); };
    pintar();
}

function vistaCierre() {
    montar('<h1>Si tuvieras que elegir a UN solo monitor como el Mejor del Año 2026, ¿a quién eliges?</h1>' +
        '<div class="vm-lista" role="radiogroup" aria-label="Mejor Monitor del Año 2026">' + datos.monitores.map((m) =>
            '<button type="button" class="vm-op redonda" role="radio" data-m="' + esc(m.clave) + '">' + foto(m, true) +
            '<span style="flex:1">' + esc(m.nombre) + '<small>' + esc(m.turno) + '</small></span><span class="vm-marca">' + CHULO + '</span></button>').join('') + '</div>' +
        '<label class="vm-campo"><span>Déjale un mensaje de agradecimiento o una sugerencia para el 2027 <span class="vm-suave">(opcional)</span></span>' +
        '<textarea maxlength="' + datos.max_mensaje + '" placeholder="Los mejores mensajes se leen en la fiesta"></textarea></label>' +
        '<label class="vm-campo">¿Para quién es el mensaje?<select><option value="">Para todos</option>' +
        datos.monitores.map((m) => '<option value="' + esc(m.clave) + '">' + esc(m.nombre) + '</option>').join('') + '</select></label>' +
        '<p class="vm-suave" style="font-size:13.5px">Para que siga siendo anónimo, no escribas tu nombre en el mensaje.</p>',
        '<button type="button" class="vm-b2" data-atras>Atrás</button><button type="button" class="vm-b1">Enviar mi voto</button>');
    const texto = capa.querySelector('textarea');
    const para = capa.querySelector('select');
    const enviar = capa.querySelector('.vm-b1');
    const pintar = () => {
        capa.querySelectorAll('[data-m]').forEach((b) => {
            const si = b.dataset.m === voto.directo;
            b.classList.toggle('on', si);
            b.setAttribute('aria-checked', String(si));
        });
        enviar.disabled = !voto.directo || enviando;
        ayuda(voto.directo ? 'Se envía una sola vez y no se puede cambiar.' : 'Elige a un monitor para poder enviar.');
    };
    texto.value = voto.mensaje;
    para.value = voto.para;
    texto.oninput = () => { voto.mensaje = texto.value; guardarBorrador(); };
    para.onchange = () => { voto.para = para.value; guardarBorrador(); };
    capa.querySelectorAll('[data-m]').forEach((b) => { b.onclick = () => { voto.directo = b.dataset.m; guardarBorrador(); pintar(); }; });
    enviar.onclick = async () => {
        if (enviando) return;
        enviando = true;
        enviar.disabled = true;
        enviar.textContent = 'Enviando…';
        let error = null;
        try { await pedir('/votar', paraEnviar()); } catch (e) { error = e; }
        enviando = false;
        if (error && error.estado !== 409) {          // 409: ya había quedado guardado
            enviar.disabled = false;
            enviar.textContent = 'Enviar mi voto';
            ayuda(error.message, true);
            return;
        }
        borrarBorrador();
        ir(datos.monitores.length + 2);
        datos.ya_voto = true;
        pintarInicio();
    };
    pintar();
}

function vistaGracias() {
    montar(ESTRELLA + '<h1>¡Gracias por votar!</h1>' +
        '<p>Tu voto quedó guardado de forma anónima. El Mejor Monitor del Año 2026 se conocerá en la fiesta de fin de año.</p>' +
        '<button type="button" class="vm-b2" style="min-width:200px">Volver al inicio</button>');
    capa.querySelector('.vm-b2').onclick = cerrar;
}

// =====================================================================
// EL BANNER EN EL INICIO
// =====================================================================
function pintarInicio() {
    const ancla = document.getElementById('aviso-clave');
    const viejo = document.getElementById('vm-inicio');
    if (viejo) viejo.remove();
    if (!datos) return;
    const cerrada = !!datos.mostrar && B.tarjetaCerrada(ID);
    B.ponerEnCampana(ID, !cerrada ? null : datos.ya_voto
        ? { titulo: '🏆 Mejor Monitor del Año 2026', texto: 'Ya enviaste tu voto. ¡Gracias por participar!' }
        : { titulo: '🏆 Mejor Monitor del Año 2026', texto: 'Si quieres participar, tu voto es 100 % anónimo.', boton: 'Votar', abrir: abrir });
    if (!ancla || !datos.mostrar || cerrada) return;
    estilos();
    const caja = document.createElement('div');
    caja.id = 'vm-inicio';
    if (datos.ya_voto) {
        caja.className = 'vm-ya';
        caja.innerHTML = CHULO + '<span><b>Mejor Monitor del Año 2026</b>Ya enviaste tu voto. ¡Gracias por participar!</span>' +
            '<button type="button" class="vm-cierra" aria-label="Quitar del Inicio">' + EQUIS + '</button>';
    } else {
        caja.className = 'vm-caja';
        caja.innerHTML = '<button type="button" class="vm-ban"><img src="' + IMAGEN + '" alt=""><span class="vm-ban-t"><span><b>Mejor Monitor del Año 2026</b>Tu voto es 100 % anónimo.</span><span class="vm-votar">Votar</span></span></button>' +
            '<button type="button" class="vm-cierra" aria-label="Quitar del Inicio">' + EQUIS + '</button>';
        caja.querySelector('.vm-ban').onclick = abrir;
    }
    caja.querySelector('.vm-cierra').onclick = () => { B.cerrarTarjeta(ID); pintarInicio(); };
    ancla.parentNode.insertBefore(caja, ancla);
}

async function revisar() {
    // Fuera del Inicio solo hace falta si la cerró: para tenerla en la campana.
    if (!token() || !(document.getElementById('aviso-clave') || B.tarjetaCerrada(ID))) return;
    try { datos = await pedir('/mia'); } catch (e) { return; }
    if (datos.mostrar && !datos.ya_voto) leerBorrador();
    pintarInicio();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', revisar);
else revisar();

return { abrir: abrir, revisar: revisar };
})();
