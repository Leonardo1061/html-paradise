/*
 * 🛌 ALERTA DEL DÍA DE DESCANSO (2026-12-23, Leonardo)
 * ======================================================================================
 * Lo carga js/barra_modelo.js en todas las páginas de la modelo. Jueves y viernes, hora de
 * Bogotá: el mismo plazo de la programación (api main.py, DIAS_PROGRAMACION).
 *
 *   · A quién: a la que tiene cupo asegurado en Mañana, Tarde o Noche (`jornadas_oficiales`)
 *     y no ha guardado su descanso. Satélites, supernumerarias y Aire Libre no tienen.
 *   · Si la cierra sin elegir, vuelve a salir la próxima vez que entre y también el viernes.
 *   · En su Inicio (panel.html) queda una tarjeta: «Te falta elegir» o el día que eligió.
 *   · Si no elige, el sábado la api la programa los 7 días (programar_por_defecto).
 *
 * Guarda por la misma ruta del Status Room (/api/semana/pre_agendar), que reemplaza TODA su
 * programación: por eso se mandan también los días que ya marcó en lista de espera y su nota.
 */
window.DescansoSemana = (function () {
'use strict';

const API = PARADISE.API_URL;
const CERRADA = 'pdz_descanso_cerrada';
const ELEGIDA = 'pdz_descanso_elegido';
const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const JORNADAS = ['Mañana', 'Tarde', 'Noche'];
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre',
    'octubre', 'noviembre', 'diciembre'];
const OK = '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

let mia = null;         // { nombre, oficiales, previa, guardado }; null si no le toca elegir
let elegido = null;     // el día tocado en la hoja, sin guardar
let capa = null;
let revisando = false;
let ultima = 0;           // la última lectura: volver a la pestaña no la repite antes de CADA_MS
const CADA_MS = 5 * 60 * 1000;

function token() { return localStorage.getItem('token_sesion') || ''; }
function esc(t) {
    return String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
// Igual que ESTUDIO en turnos.html.
function estudio() {
    const j = localStorage.getItem('jornada_actual');
    return j === 'Tropic Studio' ? 'tropic' : (j === 'Imperio' ? 'imperio' : 'paradise');
}
function enInicio() { return !!document.getElementById('aviso-clave'); }

// ------------------------------------------------------------- fechas
function hoyBogota() {
    const [a, m, d] = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota',
        year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()).split('-').map(Number);
    return new Date(a, m - 1, d, 12);
}
function mas(fecha, dias) { const d = new Date(fecha); d.setDate(d.getDate() + dias); return d; }
function abierta() { const d = hoyBogota().getDay(); return d === 4 || d === 5; }
function domingo() { const h = hoyBogota(); return mas(h, 7 - h.getDay()); }     // el de la próxima semana
function fechaDe(dia) { return mas(domingo(), DIAS.indexOf(dia)); }
function textoDia(dia) { return dia.toLowerCase() + ' ' + fechaDe(dia).getDate(); }
function cierre() {
    const h = hoyBogota();
    return h.getDay() === 5 ? 'hoy a las 11:59 PM' : 'el viernes ' + mas(h, 5 - h.getDay()).getDate() + ' a las 11:59 PM';
}
function textoSemana() {
    const a = domingo(), b = mas(a, 6), mes = (f) => ' de ' + MESES[f.getMonth()];
    return 'Semana del ' + a.getDate() + (a.getMonth() === b.getMonth() ? '' : mes(a)) + ' al ' + b.getDate() + mes(b);
}

// ----------------------------------------- lo que recuerda esta pestaña
// La marca lleva el día y la sesión: otro día, u otro ingreso en el mismo PC, empieza de cero.
function marca() { const h = hoyBogota(); return h.getMonth() + '-' + h.getDate() + '-' + token().slice(-16); }
function leer(clave) { try { return sessionStorage.getItem(clave) === marca(); } catch (e) { return false; } }
function anotar(clave, si) {
    try { if (si) sessionStorage.setItem(clave, marca()); else sessionStorage.removeItem(clave); } catch (e) { /* modo privado */ }
}

// --------------------------------------------------------------- api
async function pedir(ruta, cuerpo) {
    const opciones = { cache: 'no-store', headers: { 'Authorization': 'Bearer ' + token() } };
    if (cuerpo) {
        opciones.method = 'POST';
        opciones.headers['Content-Type'] = 'application/json';
        opciones.body = JSON.stringify(cuerpo);
    }
    const r = await fetch(API + '/api/semana' + ruta, opciones);
    let d = {};
    try { d = await r.json(); } catch (e) { d = {}; }
    if (!r.ok) {
        throw new Error(r.status === 403 ? 'La programación de la semana ya cerró.'
            : ((d && typeof d.detail === 'string' && d.detail) || 'No se pudo guardar. Intenta otra vez.'));
    }
    return d;
}

/* El día que falta, el mismo en todas sus jornadas oficiales; null si aún no eligió. */
function descansoDe(previa, oficiales) {
    if (!previa || !previa.dias) return null;
    const faltan = oficiales.map((j) => DIAS.filter((d) => !(previa.dias[j] || []).includes(d)));
    return faltan.every((f) => f.length === 1 && f[0] === faltan[0][0]) ? faltan[0][0] : null;
}

async function cargar() {
    const s = await pedir('?estudio=' + estudio() + '&t=' + Date.now());
    const nombre = s.nombre_sesion;
    const oficiales = ((s.perfiles || {})[nombre] || {}).jornadas_oficiales || [];
    if (!s.sesion_valida || !s.fase_abierta || !oficiales.length) return null;
    const previa = (s.selecciones_previas || {})[nombre] || null;
    return { nombre: nombre, oficiales: JORNADAS.filter((j) => oficiales.includes(j)), previa: previa,
        guardado: descansoDe(previa, oficiales) };
}

async function guardar(dia) {
    // Se relee antes de escribir: pudo cambiar algo en el Status Room con esto abierto.
    const actual = await cargar();
    if (!actual) throw new Error('La programación de la semana ya cerró.');
    const previos = (actual.previa || {}).dias || {};
    const dias = {};
    JORNADAS.forEach((j) => {
        dias[j] = actual.oficiales.includes(j) ? DIAS.filter((d) => d !== dia) : (previos[j] || []);
    });
    const motivo = (actual.previa || {}).motivo || '';
    const r = await pedir('/pre_agendar', { nombre: actual.nombre, dias: dias, motivo: motivo, estudio: estudio() });
    mia = { nombre: actual.nombre, oficiales: actual.oficiales, previa: { dias: dias, motivo: motivo }, guardado: dia };
    anotar(ELEGIDA, true);
    document.dispatchEvent(new CustomEvent('paradise:descanso', { detail: { dias: dias } }));
    return r.sin_cuarto || [];
}

// ------------------------------------------------------------ estilos
function estilos() {
    if (document.getElementById('dd-estilos')) return;
    const css = document.createElement('style');
    css.id = 'dd-estilos';
    css.textContent = `
.dd-velo { position: fixed; inset: 0; z-index: 8900; background: rgba(43,33,30,.55); display: flex; align-items: flex-end;
  justify-content: center; font: 500 15px/1.45 Manrope, system-ui, sans-serif; }
.dd-hoja { box-sizing: border-box; width: 100%; max-width: 480px; max-height: 96%; overflow-y: auto; -webkit-overflow-scrolling: touch;
  background: var(--t-hoja, #FCF7F3); color: var(--t-texto, #2B211E); border-radius: 28px 28px 0 0;
  padding: 20px 18px calc(18px + env(safe-area-inset-bottom)); }
.dd-hoja * { box-sizing: border-box; }
.dd-hoja button { font-family: inherit; }
.dd-tit { display: flex; gap: 10px; align-items: flex-start; }
.dd-hoja h2 { flex: 1; margin: 0; font: italic 500 26px/1.12 Fraunces, Georgia, serif; color: inherit; }
.dd-x { flex: none; width: 44px; height: 44px; margin: -4px -2px 0 0; border-radius: 50%; font-size: 19px; cursor: pointer;
  border: 1px solid var(--t-borde, rgba(43,33,30,.15)); background: var(--t-tarjeta, #fff); color: inherit; }
.dd-p { margin: 7px 0 12px; color: var(--t-tenue, #5d4a40); }
.dd-adv { background: #FBE4DF; color: #7d2114; border-radius: 16px; padding: 12px 14px; margin-bottom: 14px; }
.dd-adv b { display: block; font-size: 16px; }
.dd-dias { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; }
.dd-dia { border: 0; border-radius: 12px; min-height: 64px; padding: 6px 1px; cursor: pointer; font-weight: 700; font-size: 12.5px;
  line-height: 1.25; background: var(--t-degradado, linear-gradient(135deg,#B67749,#A8602F 50%,#8D5229)); color: var(--t-sobre-acento, #fff); }
.dd-dia b { display: block; font-size: 17px; font-weight: 800; }
.dd-dia small { display: block; font-size: 10px; }
.dd-dia.dd-si { background: #fbbf24; color: #2b1d00; box-shadow: 0 0 0 2px #2b1d00; }
.dd-nota { text-align: center; margin: 13px 0 10px; font-weight: 700; min-height: 20px; }
.dd-error { text-align: center; color: #7d2114; background: #FBE4DF; border-radius: 12px; font-weight: 700; margin-bottom: 10px; padding: 8px 12px; }
.dd-error:empty { display: none; }
.dd-b1, .dd-b2 { display: block; width: 100%; border: 0; cursor: pointer; font-weight: 800; font-size: 16px; }
.dd-b1 { height: 52px; border-radius: 26px; background: #2B211E; color: #fff; box-shadow: 0 0 0 1px rgba(255,255,255,.16); }
.dd-b1:disabled { background: #E2D3C6; color: #6B5A50; cursor: default; }
.dd-b2 { height: 44px; margin-top: 4px; background: none; color: var(--t-acento-texto, #7E4321); }
.dd-listo { text-align: center; padding-top: 28px; }
.dd-listo svg { width: 72px; height: 72px; padding: 18px; border-radius: 50%; background: #2f7a45; }
.dd-listo h2 { margin: 14px 0 6px; }
.dd-sem { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 4px; margin: 16px 0; }
.dd-sem div { background: #EAD8CA; color: #2B211E; border-radius: 9px; padding: 7px 0; font-size: 11.5px; font-weight: 700; line-height: 1.3; }
.dd-sem div.dd-si { background: #fbbf24; box-shadow: none; }
.dd-sem b { display: block; font-size: 15px; }
.dd-ini { box-sizing: border-box; display: flex; gap: 12px; align-items: center; width: 100%; text-align: left; margin: 0 0 14px; padding: 14px 15px;
  border: 0; border-radius: 20px; cursor: pointer; font: 500 13.5px/1.4 Manrope, system-ui, sans-serif;
  background: var(--t-tarjeta, #fff); color: var(--t-texto, #2B211E); box-shadow: var(--t-sombra, 0 10px 24px -14px rgba(43,33,30,.35)); }
.dd-ini.dd-falta { background: #FFF3D6; color: #2B211E; box-shadow: inset 0 0 0 2px #E0A21B; }
.dd-ini span { flex: 1; }
.dd-ini b { display: block; font-size: 15px; }
.dd-ini i { flex: none; font-style: normal; font-weight: 800; font-size: 13px; border-radius: 99px; padding: 8px 13px; background: #E3F1E6; color: #1F5A2E; }
.dd-ini.dd-falta i { background: #2B211E; color: #fff; }
`;
    document.head.appendChild(css);
}

// ------------------------------------------------------------ la hoja
function montar(html, clase) {
    estilos();
    if (!capa) {
        capa = document.createElement('div');
        capa.className = 'dd-velo';
        document.body.appendChild(capa);
        document.documentElement.style.overflow = 'hidden';
    }
    capa.innerHTML = '<div class="dd-hoja ' + (clase || '') + '" role="dialog" aria-modal="true" aria-label="Tu día de descanso">' + html + '</div>';
}

function cerrar() {
    if (capa) capa.remove();
    capa = null;
    document.documentElement.style.overflow = '';
    pintarInicio();
}

function abrir() {
    if (!mia) return;
    elegido = mia.guardado;
    vistaElegir();
}

function vistaElegir(error) {
    const viernes = hoyBogota().getDay() === 5;
    const jornadas = mia.oficiales.join(', ').replace(/, ([^,]*)$/, ' y $1');
    const n = mia.oficiales.length;
    const aviso = mia.guardado
        ? '<div class="dd-nota">Tienes guardado el ' + esc(textoDia(mia.guardado)) + '. Puedes cambiarlo hasta ' + esc(cierre()) + '.</div>'
        : '<div class="dd-adv"><b>' + (viernes ? 'Hoy es el último día para elegir' : 'Si no eliges, trabajas toda la semana') + '</b>' +
          'Tienes hasta ' + esc(cierre()) + '. Si no guardas tu descanso, quedas programada los 7 días.</div>';
    montar('<div class="dd-tit"><h2>Elige tu día de descanso</h2><button type="button" class="dd-x" aria-label="Cerrar">✕</button></div>' +
        '<p class="dd-p">' + esc(textoSemana()) + ', jornada <b>' + esc(jornadas) + '</b>.' +
        (n > 1 ? ' El descanso aplica a tus ' + (n === 2 ? 'dos' : 'tres') + ' jornadas.' : '') + '</p>' + aviso +
        '<div class="dd-dias">' + DIAS.map((d) => {
            const si = d === elegido;
            return '<button type="button" class="dd-dia' + (si ? ' dd-si' : '') + '" data-dia="' + d + '" aria-pressed="' + si + '">' + d +
                '<b>' + fechaDe(d).getDate() + '</b><small>' + (si ? 'DESCANSO' : 'ASISTIRÉ') + '</small></button>';
        }).join('') + '</div>' +
        '<div class="dd-nota">' + (elegido ? 'Descansas el ' + esc(textoDia(elegido)) + ' y asistes los otros 6 días.'
            : 'Toca el día que vas a descansar.') + '</div>' +
        '<div class="dd-error" role="alert">' + esc(error || '') + '</div>' +
        '<button type="button" class="dd-b1"' + (elegido && elegido !== mia.guardado ? '' : ' disabled') + '>' +
        (elegido ? 'Guardar mi descanso' : 'Elige un día para guardar') + '</button>' +
        '<button type="button" class="dd-b2">' + (mia.guardado ? 'Dejarlo como está' : 'Elegir más tarde') + '</button>');
    const despues = () => { anotar(CERRADA, true); cerrar(); };
    capa.querySelector('.dd-x').onclick = despues;
    capa.querySelector('.dd-b2').onclick = despues;
    capa.querySelectorAll('.dd-dia').forEach((b) => {
        b.onclick = () => {
            const alto = capa.firstChild.scrollTop;
            elegido = b.dataset.dia;
            vistaElegir();
            capa.firstChild.scrollTop = alto;
            capa.querySelector('.dd-si').focus({ preventScroll: true });
        };
    });
    capa.querySelector('.dd-b1').onclick = async () => {
        capa.querySelectorAll('button').forEach((b) => { b.disabled = true; });
        capa.querySelector('.dd-b1').textContent = 'Guardando…';
        let sinCuarto;
        try { sinCuarto = await guardar(elegido); } catch (e) {
            vistaElegir(e instanceof TypeError ? 'Sin conexión. Intenta otra vez.' : e.message);
            return;
        }
        pintarInicio();
        vistaListo(sinCuarto);
    };
}

function vistaListo(sinCuarto) {
    montar(OK + '<h2>Descansas el ' + esc(textoDia(mia.guardado)) + '</h2>' +
        '<p class="dd-p">Tu descanso quedó guardado. Puedes cambiarlo desde tu Inicio hasta ' + esc(cierre()) + '.</p>' +
        '<div class="dd-sem">' + DIAS.map((d) => '<div' + (d === mia.guardado ? ' class="dd-si"' : '') + '>' + d.slice(0, 3) +
            '<b>' + fechaDe(d).getDate() + '</b></div>').join('') + '</div>' +
        (sinCuarto.length ? '<div class="dd-error">No quedó cuarto libre: ' + esc(sinCuarto.join(', ')) + '. Avísale al monitor.</div>' : '') +
        '<button type="button" class="dd-b1">Entendido</button>', 'dd-listo');
    capa.querySelector('.dd-b1').onclick = cerrar;
}

// ------------------------------------------------ la tarjeta del Inicio
function pintarInicio() {
    const ancla = document.getElementById('aviso-clave');
    if (!ancla) return;                                // solo en el Inicio (panel.html)
    let caja = document.getElementById('dd-inicio');
    if (!mia || !abierta()) { if (caja) caja.remove(); return; }
    estilos();
    if (!caja) {
        caja = document.createElement('button');
        caja.type = 'button';
        caja.id = 'dd-inicio';
        caja.onclick = abrir;
        ancla.parentNode.insertBefore(caja, ancla);
    }
    caja.className = 'dd-ini' + (mia.guardado ? '' : ' dd-falta');
    caja.innerHTML = mia.guardado
        ? '<span><b>Descansas el ' + esc(textoDia(mia.guardado)) + '</b>Puedes cambiarlo hasta ' + esc(cierre()) + '.</span><i>Cambiar</i>'
        : '<span><b>Te falta elegir tu descanso</b>Tienes hasta ' + esc(cierre()) + '. Si no, quedas programada toda la semana.</span><i>Elegir</i>';
}

// =====================================================================
async function revisar() {
    if (!token() || revisando || capa || document.visibilityState !== 'visible') return;
    if (!abierta()) { mia = null; pintarInicio(); return; }
    // /api/semana es la lectura más cara de la base: fuera del Inicio solo se pide si falta avisar.
    if (!enInicio() && (leer(CERRADA) || leer(ELEGIDA))) return;
    if (Date.now() - ultima < CADA_MS) return;
    revisando = true;
    try {
        mia = await cargar();
        ultima = Date.now();
        anotar(ELEGIDA, !mia || !!mia.guardado);
        pintarInicio();
        if (mia && !mia.guardado && !leer(CERRADA)) abrir();
    } catch (e) { /* sin red: se intenta en la próxima página */ } finally { revisando = false; }
}

function arrancar() {
    revisar();
    document.addEventListener('visibilitychange', revisar);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arrancar);
else arrancar();

return { abrir: abrir, revisar: revisar };
})();
