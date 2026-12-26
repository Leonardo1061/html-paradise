/*
 * 🌺 CONFIRMACIÓN FIESTA DE FIN DE AÑO 2026 (2026-12-21, api fiesta_fin_ano.py)
 * ============================================================================
 * Lo carga js/barra_modelo.js en todas las páginas de la modelo.
 *
 *   · Al entrar, si no ha respondido (y el CEO lo tiene activo), sale el aviso en
 *     pantalla completa: la imagen, el texto oficial, «Cómo llegar» (Google Maps) y
 *     los botones «Confirmar asistencia» / «Cancelar asistencia».
 *   · Si lo cierra con la ✕, no vuelve a salir mientras navega; sale otra vez la
 *     próxima vez que entre (sessionStorage), hasta que responda.
 *   · En su Inicio (panel.html) queda una tarjeta con su respuesta que abre el aviso
 *     de nuevo (para ver la ubicación o cambiar la respuesta). Si ya respondió lleva una ✕:
 *     al cerrarla sale del Inicio y queda en la campana 🔔 (2026-12-26).
 */
window.FiestaFinAno = (function () {
'use strict';

const API = PARADISE.API_URL;
const CERRADO = 'pdz_fiesta_2026_cerrada';
const IMAGEN = 'img/fiesta-fin-ano-2026.jpg?v=1';
const ICONO_X = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const ICONO_ATRAS = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>';
const ICONO_PIN = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s7-6.2 7-12a7 7 0 10-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="10" r="2.6"/></svg>';
const ICONO_OK = '<svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

let datos = null;
let capa = null;

function token() { return localStorage.getItem('token_sesion') || ''; }
function esc(t) {
    return String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function enlace(url) { return /^https:\/\//.test(url || '') ? url : 'https://maps.app.goo.gl/65uZiijaNWq52LXY8'; }

async function pedir(ruta, cuerpo) {
    const opciones = { method: cuerpo ? 'POST' : 'GET', cache: 'no-store',
        headers: { 'Authorization': 'Bearer ' + token() } };
    if (cuerpo) {
        opciones.headers['Content-Type'] = 'application/json';
        opciones.body = JSON.stringify(cuerpo);
    }
    const r = await fetch(API + '/api/fiesta' + ruta, opciones);
    let d = {};
    try { d = await r.json(); } catch (e) { d = {}; }
    if (!r.ok) throw new Error((d && typeof d.detail === 'string' && d.detail) || 'No se pudo enviar. Intenta otra vez.');
    return d;
}

function estilos() {
    if (document.getElementById('fi-estilos')) return;
    const css = document.createElement('style');
    css.id = 'fi-estilos';
    css.textContent = `
.fi-capa { position: fixed; inset: 0; z-index: 9050; background: #F6F1EA; color: #2B211E; overflow-y: auto;
  -webkit-overflow-scrolling: touch; font-family: Manrope, system-ui, sans-serif; }
.fi-cab { position: sticky; top: 0; z-index: 2; display: flex; align-items: center; justify-content: space-between; gap: 10px;
  padding: 12px 12px 12px 18px; background: #2A1D16; color: #F6F1EA; }
.fi-cab small { display: block; font-size: 11px; letter-spacing: .12em; text-transform: uppercase; color: #E8C9A8; font-weight: 700; }
.fi-cab b { font-size: 15px; }
.fi-x { flex: none; width: 44px; height: 44px; border-radius: 22px; border: 1px solid rgba(246,241,234,.35); background: transparent;
  color: #F6F1EA; cursor: pointer; display: grid; place-items: center; }
.fi-cuerpo { max-width: 560px; margin: 0 auto; padding: 16px; display: flex; flex-direction: column; gap: 18px; }
.fi-img { width: 100%; height: auto; border-radius: 18px; display: block; box-shadow: 0 8px 24px rgba(42,29,22,.18); }
.fi-cuerpo h1 { margin: 0; font-family: Fraunces, Georgia, serif; font-size: 27px; line-height: 1.15; color: #2A1D16; }
.fi-cuerpo h2 { margin: 0; font-family: Fraunces, Georgia, serif; font-style: italic; font-size: 20px; color: #7E4321; }
.fi-p { margin: 0; font-size: 14px; line-height: 1.55; }
.fi-sec { display: flex; flex-direction: column; gap: 10px; }
.fi-li { display: flex; gap: 10px; font-size: 14px; line-height: 1.5; }
.fi-li b { color: #2A1D16; }
.fi-li::before { content: ''; flex: 0 0 6px; height: 6px; border-radius: 3px; background: #A8602F; margin-top: 8px; }
.fi-tarjeta { background: #fff; border-radius: 16px; padding: 16px; border: 1px solid #E8DCCD; display: flex; flex-direction: column; gap: 12px; }
.fi-normas { background: #F3E2D2; border-radius: 16px; padding: 16px; border: 1px solid #E2C3A6; display: flex; flex-direction: column; gap: 10px; }
.fi-sanc { background: #fff; border-radius: 12px; padding: 12px 14px; display: flex; flex-direction: column; gap: 6px; font-size: 14px; line-height: 1.45; }
.fi-mapa { display: flex; align-items: center; gap: 14px; padding: 14px 16px; border-radius: 16px; background: #A8602F; color: #fff !important;
  text-decoration: none !important; }
.fi-mapa .fi-pin { flex: 0 0 44px; height: 44px; border-radius: 22px; background: rgba(255,255,255,.18); display: grid; place-items: center; }
.fi-mapa b { display: block; font-size: 15px; }
.fi-mapa span span { font-size: 12.5px; opacity: .92; }
.fi-cierre { margin: 0; font-family: Fraunces, Georgia, serif; font-style: italic; font-size: 16px; line-height: 1.55; color: #7E4321; }
.fi-botones { position: sticky; bottom: 0; margin: 0 -16px -16px; padding: 14px 16px calc(14px + env(safe-area-inset-bottom));
  background: #fff; border-top: 1px solid #E8DCCD; display: flex; flex-direction: column; gap: 10px; }
.fi-b1, .fi-b2 { width: 100%; border-radius: 26px; font: 800 16px Manrope, system-ui, sans-serif; cursor: pointer; }
.fi-b1 { height: 52px; border: 0; background: #2A1D16; color: #F6F1EA; }
.fi-b1:disabled { background: #D9C7B4; color: #6B5A50; cursor: default; }
.fi-b2 { height: 48px; border: 1.5px solid #A8602F; background: #fff; color: #7E4321; font-size: 15px; }
.fi-nota { text-align: center; font-size: 12px; color: #6B5A50; }
.fi-form { display: flex; flex-direction: column; gap: 14px; }
.fi-form label.fi-lb { font-size: 13px; font-weight: 700; color: #2A1D16; display: flex; flex-direction: column; gap: 6px; }
.fi-in { height: 48px; box-sizing: border-box; border: 1.5px solid #D9C7B4; border-radius: 12px; padding: 0 14px;
  font: 600 15px Manrope, system-ui, sans-serif; color: #2B211E; background: #fff; width: 100%; }
textarea.fi-in { height: 120px; padding: 12px 14px; resize: none; line-height: 1.45; }
.fi-check { display: flex; gap: 12px; align-items: flex-start; padding: 14px; border-radius: 14px; background: #fff;
  border: 1.5px solid #D9C7B4; cursor: pointer; }
.fi-check.ok { border-color: #A8602F; }
.fi-check input { width: 22px; height: 22px; margin: 1px 0 0; accent-color: #A8602F; flex: 0 0 22px; }
.fi-check b { font-size: 14.5px; color: #2A1D16; }
.fi-error { color: #9A2F1F; font-size: 13px; font-weight: 700; text-align: center; min-height: 1em; }
.fi-titulo { display: flex; align-items: center; gap: 10px; }
.fi-atras { flex: none; width: 44px; height: 44px; border-radius: 22px; display: grid; place-items: center; background: #fff;
  border: 1px solid #E8DCCD; color: #2A1D16; cursor: pointer; }
.fi-listo { display: flex; flex-direction: column; align-items: center; gap: 12px; padding: 24px 8px 8px; text-align: center; }
.fi-listo .fi-circ { width: 72px; height: 72px; border-radius: 36px; background: #A8602F; display: grid; place-items: center; }
.fi-ini { display: flex; gap: 12px; align-items: center; width: 100%; box-sizing: border-box; text-align: left; margin: 0 0 14px;
  padding: 12px 14px; border-radius: 18px; border: 1px solid #E2C3A6; background: #F3E2D2; color: #2B211E; cursor: pointer;
  font: 600 14px Manrope, system-ui, sans-serif; }
.fi-fila { position: relative; }
.fi-fila.con-x .fi-ini { padding-right: 46px; }
.fi-cierra { position: absolute; top: 0; bottom: 14px; right: 0; width: 44px; border: 0; background: transparent; color: #6B3A1E; cursor: pointer;
  display: grid; place-items: center; }
.fi-ini img { width: 52px; height: 52px; border-radius: 12px; object-fit: cover; flex: none; }
.fi-ini b { display: block; color: #2A1D16; font-size: 14.5px; }
.fi-ini .fi-chip { margin-left: auto; white-space: nowrap; font-size: 12px; font-weight: 800; border-radius: 999px; padding: 5px 10px; }
`;
    document.head.appendChild(css);
}

// =====================================================================
// EL TEXTO OFICIAL (Leonardo, 2026-12-21)
// =====================================================================
function htmlAviso(cfg) {
    const url = esc(enlace(cfg.maps_url));
    return '' +
'<img class="fi-img" src="' + IMAGEN + '" alt="Integración de fin de año The Paradise: pool party hawaiana, martes 29 de diciembre, Estadero La Torre (Popayán)">' +
'<div class="fi-sec"><h1>🌺 Fiesta de Fin de Año 2026: The Paradise 🌴</h1>' +
'<p class="fi-p">¡Llegó el momento de celebrar! Todo el esfuerzo, la dedicación y los logros de este 2026 merecen un cierre inolvidable. Te invitamos a vivir una experiencia tropical única en nuestra gran fiesta de fin de año.</p></div>' +
'<div class="fi-tarjeta">' +
'<div class="fi-li"><span><b>📅 Fecha:</b> martes 29 de diciembre de 2026</span></div>' +
'<div class="fi-li"><span><b>📍 Lugar:</b> ' + esc(cfg.lugar) + ' (100% reservado exclusivamente para nosotros)</span></div>' +
'<div class="fi-li"><span><b>🕐 Horario:</b> apertura desde la 1:00 p.m. hasta las 2:00 a.m.</span></div>' +
'<div class="fi-li"><span><b>🛏️ Hospedaje:</b> quienes deseen quedarse después de las 2:00 a.m. deberán consultarlo previamente con el CEO, ya que contamos con espacio disponible, pero el cupo es limitado.</span></div>' +
'<div class="fi-li"><span><b>🍹 Todo Incluido (100% Gratis):</b> ingreso, cócteles, licor, pasabocas y nuestra gran Cena Navideña.</span></div>' +
'</div>' +
'<a class="fi-mapa" href="' + url + '" target="_blank" rel="noopener"><span class="fi-pin">' + ICONO_PIN + '</span>' +
'<span style="flex:1"><b>Cómo llegar</b><span>' + esc(cfg.lugar) + ' · abrir en Google Maps</span></span>' +
'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8"/></svg></a>' +
'<div class="fi-sec"><h2>🎶 Agenda y actividades</h2>' +
'<p class="fi-p">Durante todo el día contaremos con DJ en vivo, zonas de piscina y cancha para que la energía no pare ni un segundo:</p>' +
'<div class="fi-li"><span><b>🏝️ Rompehielos «Tribus de la Isla»:</b> división en equipos por colores de collares y reto rápido de integración.</span></div>' +
'<div class="fi-li"><span><b>🏆 Olimpiadas Hawaianas:</b> circuitos físicos, relevos y pruebas de fuerza y agilidad por equipos.</span></div>' +
'<div class="fi-li"><span><b>💦 Aqua Rumba / Baile en Piscina:</b> sesión de baile dirigido en el agua con música movida.</span></div>' +
'<div class="fi-li"><span><b>🧭 Reto «Lost in Hawaii»:</b> una prueba especial llena de sorpresas.</span></div>' +
'<div class="fi-li"><span><b>✨ Gran Cierre Nocturno:</b> show de juegos artificiales, nuestra Premiación Especial 2026 y una explosiva Hora Loca.</span></div></div>' +
'<div class="fi-sec"><h2>👕 Recomendaciones para el evento</h2>' +
'<div class="fi-li"><span><b>Código de vestuario:</b> estilo hawaiano, colorido y con detalles playeros. En lo posible, lleva dos outfits: uno cómodo y fresco para las actividades de día/piscina, y otro para brillar en la noche.</span></div>' +
'<div class="fi-li"><span><b>Transporte seguro:</b> si vienes en vehículo propio, te recomendamos contar con conductor elegido, o bien llegar y regresar en InDrive u otro medio de transporte seguro que no te ponga en riesgo.</span></div>' +
'<div class="fi-li"><span><b>Actitud al 100%:</b> ven con la mejor vibra para desconectarte, reír, compartir… y por supuesto, ¡disfruta e intégrate haciendo besos de 3, 4, 5 y más! 😉🔥</span></div></div>' +
'<div class="fi-normas"><h2>⚠️ Normas de convivencia y excepción de responsabilidades</h2>' +
'<p class="fi-p">Con el fin de garantizar un ambiente seguro, sano y agradable para todos, la asistencia al evento implica la aceptación de las siguientes condiciones:</p>' +
'<div class="fi-li"><span><b>Acceso estrictamente privado:</b> solo se permitirá el ingreso a partícipes registradas. Cualquier tercero o acompañante externo que se presente no podrá ingresar sin excepción, ya que el evento es privado y el lugar está reservado en su totalidad.</span></div>' +
'<div class="fi-li"><span><b>Objetos personales:</b> la empresa no se hace responsable por objetos extraviados, olvidados o perdidos dentro de las instalaciones. Te recomendamos cuidar tus pertenencias en todo momento.</span></div>' +
'<div class="fi-li"><span><b>Consumo de licor y participación en actividades:</b> cada persona es totalmente responsable de la cantidad de alcohol que decida ingerir. Nadie está obligado a consumir licor ni a participar en retos o actividades que considere puedan poner en riesgo su salud o integridad física.</span></div>' +
'<div class="fi-li"><span><b>Cero tolerancia a conflictos (sanciones):</b> el objetivo principal de esta fiesta es la integración y el disfrute. Cualquier altercado, riña o disputa que se genere dentro del evento e irrumpa con la armonía del mismo será sancionado de manera inmediata con:</span></div>' +
'<div class="fi-sanc"><span>• Suspensión de pagos por un (1) mes a las partícipes involucradas.</span>' +
'<span>• Multa económica equivalente a <b>$1,000 USD</b>.</span>' +
'<span>• Ninguna cuenta será liberada hasta que el valor total de la multa haya sido cancelado.</span></div></div>' +
'<p class="fi-cierre">Esta fiesta fue creada con mucho cariño para celebrar el increíble trabajo que hicimos juntos durante todo el 2026. ¡Prepárate para pasarla increíble, integrarte y despedir el año en el paraíso! 🌊🥂✨</p>';
}

function textoRespuesta(r) {
    if (!r || !r.estado) return '';
    return r.estado === 'confirma' ? 'Confirmaste tu asistencia.' : 'Cancelaste tu asistencia.';
}

// =====================================================================
// LA CAPA: aviso → formulario → listo
// =====================================================================
function cerrar(marcar) {
    if (marcar) { try { sessionStorage.setItem(CERRADO, '1'); } catch (e) { /* modo privado */ } }
    if (capa) capa.remove();
    capa = null;
    document.documentElement.style.overflow = '';
}

function abrir() {
    if (!datos) return;
    estilos();
    if (!capa) {
        capa = document.createElement('div');
        capa.className = 'fi-capa';
        capa.setAttribute('role', 'dialog');
        capa.setAttribute('aria-modal', 'true');
        capa.setAttribute('aria-label', 'Confirmación Fiesta de Fin de Año 2026');
        document.body.appendChild(capa);
        document.documentElement.style.overflow = 'hidden';
    }
    vistaAviso();
}

function cabecera() {
    return '<div class="fi-cab"><div><small>Aviso del estudio</small><b>Confirmación Fiesta de Fin de Año 2026</b></div>' +
        '<button type="button" class="fi-x" aria-label="Cerrar aviso">' + ICONO_X + '</button></div>';
}

function montar(html) {
    capa.innerHTML = cabecera() + '<div class="fi-cuerpo">' + html + '</div>';
    capa.querySelector('.fi-x').onclick = () => cerrar(true);
    capa.scrollTop = 0;
}

function vistaAviso() {
    const r = datos.respuesta || {};
    const ya = textoRespuesta(r);
    montar(htmlAviso(datos.config || {}) +
        '<div class="fi-botones">' +
        (ya ? '<div class="fi-nota" style="font-weight:800;color:#2A1D16">' + esc(ya) + ' Puedes cambiar tu respuesta.</div>' : '') +
        '<button type="button" class="fi-b1" data-ir="confirmar">Confirmar asistencia</button>' +
        '<button type="button" class="fi-b2" data-ir="cancelar">Cancelar asistencia</button>' +
        (ya ? '' : '<div class="fi-nota">Si cierras con la ✕, el aviso vuelve a salir la próxima vez que entres hasta que respondas.</div>') +
        '</div>');
    capa.querySelector('[data-ir="confirmar"]').onclick = vistaConfirmar;
    capa.querySelector('[data-ir="cancelar"]').onclick = vistaCancelar;
}

function tituloForm(texto) {
    return '<div class="fi-titulo"><button type="button" class="fi-atras" aria-label="Volver al aviso">' + ICONO_ATRAS + '</button>' +
        '<h1 style="font-size:23px">' + esc(texto) + '</h1></div>';
}

function vistaConfirmar() {
    const p = datos.prellenar || {};
    const r = datos.respuesta || {};
    montar(tituloForm('Confirmar asistencia') +
        '<form class="fi-form" novalidate>' +
        '<label class="fi-lb">Nombre completo<input class="fi-in" name="nombre" autocomplete="name" placeholder="Como aparece en tu cédula"></label>' +
        '<label class="fi-lb">Número de cédula<input class="fi-in" name="cedula" inputmode="numeric" placeholder="Solo números"></label>' +
        '<label class="fi-lb">Número de teléfono<input class="fi-in" name="telefono" inputmode="tel" autocomplete="tel" placeholder="Celular con WhatsApp"></label>' +
        '<label class="fi-check"><input type="checkbox" name="acepto"><span><b>Leí y acepté las condiciones del evento</b></span></label>' +
        '<button type="submit" class="fi-b1" disabled>Enviar confirmación</button>' +
        '<div class="fi-nota fi-ayuda">Marca la casilla para poder enviar.</div>' +
        '<div class="fi-error" role="alert"></div></form>');
    const f = capa.querySelector('form');
    f.nombre.value = r.estado === 'confirma' && r.nombre_completo ? r.nombre_completo : (p.nombre_completo || '');
    f.cedula.value = p.cedula || '';
    f.telefono.value = r.estado === 'confirma' && r.telefono ? r.telefono : (p.telefono || '');
    const boton = f.querySelector('button[type="submit"]');
    const caja = f.querySelector('.fi-check');
    f.acepto.onchange = () => {
        boton.disabled = !f.acepto.checked;
        caja.classList.toggle('ok', f.acepto.checked);
        f.querySelector('.fi-ayuda').textContent = f.acepto.checked ? 'Listo para enviar.' : 'Marca la casilla para poder enviar.';
    };
    capa.querySelector('.fi-atras').onclick = vistaAviso;
    f.onsubmit = (ev) => {
        ev.preventDefault();
        if (!f.acepto.checked) return;
        enviar(f, boton, '/confirmar', { nombre_completo: f.nombre.value, cedula: f.cedula.value,
            telefono: f.telefono.value, acepto: true });
    };
}

function vistaCancelar() {
    const p = datos.prellenar || {};
    montar(tituloForm('Cancelar asistencia') +
        '<form class="fi-form" novalidate>' +
        '<p class="fi-p">Nos hará falta tu energía. Cuéntanos por qué no puedes ir para organizar la logística.</p>' +
        '<label class="fi-lb">Número de cédula<input class="fi-in" name="cedula" inputmode="numeric" placeholder="Solo números"></label>' +
        '<label class="fi-lb">Motivo de no asistencia<textarea class="fi-in" name="motivo" placeholder="Escribe el motivo (obligatorio)"></textarea></label>' +
        '<button type="submit" class="fi-b1" disabled style="background:#A8602F;color:#fff">Enviar cancelación</button>' +
        '<div class="fi-nota fi-ayuda">Escribe el motivo para poder enviar.</div>' +
        '<div class="fi-error" role="alert"></div></form>');
    const f = capa.querySelector('form');
    f.cedula.value = p.cedula || '';
    const boton = f.querySelector('button[type="submit"]');
    const pintar = () => {
        const ok = f.motivo.value.trim().length > 0;
        boton.disabled = !ok;
        boton.style.background = ok ? '#A8602F' : '';
        boton.style.color = ok ? '#fff' : '';
        f.querySelector('.fi-ayuda').textContent = ok ? 'Listo para enviar.' : 'Escribe el motivo para poder enviar.';
    };
    pintar();
    f.motivo.oninput = pintar;
    capa.querySelector('.fi-atras').onclick = vistaAviso;
    f.onsubmit = (ev) => {
        ev.preventDefault();
        if (!f.motivo.value.trim()) return;
        enviar(f, boton, '/cancelar', { cedula: f.cedula.value, motivo: f.motivo.value });
    };
}

async function enviar(f, boton, ruta, cuerpo) {
    const error = f.querySelector('.fi-error');
    const texto = boton.textContent;
    error.textContent = '';
    boton.disabled = true;
    boton.textContent = 'Enviando…';
    let r;
    try {
        r = await pedir(ruta, cuerpo);
    } catch (e) {
        error.textContent = e.message;
        boton.disabled = false;
        boton.textContent = texto;
        return;
    }
    datos.respuesta = r.respuesta || {};
    datos.mostrar = false;
    pintarInicio();
    vistaListo();
}

function vistaListo() {
    const confirma = (datos.respuesta || {}).estado === 'confirma';
    montar('<div class="fi-listo">' +
        '<div class="fi-circ"' + (confirma ? '' : ' style="background:#E8DCCD"') + '>' +
        (confirma ? ICONO_OK : ICONO_OK.replace('#fff', '#7E4321')) + '</div>' +
        '<h1 style="font-style:italic;font-size:24px">' + (confirma ? '¡Te esperamos en el paraíso!' : 'Recibimos tu respuesta') + '</h1>' +
        '<p class="fi-p">' + (confirma
            ? 'Tu asistencia quedó confirmada. El aviso ya no te vuelve a salir; lo encuentras en tu Inicio si quieres ver la ubicación o cambiar tu respuesta.'
            : 'Quedó registrado que no asistes. Si cambias de opinión, entra al aviso desde tu Inicio y confirma antes del evento.') + '</p>' +
        (confirma ? '<a class="fi-b1" style="display:grid;place-items:center;text-decoration:none;max-width:320px" href="' +
            esc(enlace((datos.config || {}).maps_url)) + '" target="_blank" rel="noopener">Ver ubicación en Google Maps</a>' : '') +
        '<button type="button" class="fi-b2" style="max-width:320px">Cerrar</button></div>');
    capa.querySelector('.fi-listo .fi-b2').onclick = () => cerrar(false);
}

// =====================================================================
// LA TARJETA EN EL INICIO
// =====================================================================
function pintarInicio() {
    const ancla = document.getElementById('aviso-clave');
    if (!datos) return;
    const cfg = datos.config || {};
    const r = datos.respuesta || {};
    const B = window.PARADISE_BARRA;
    const cerrada = !!r.estado && B.tarjetaCerrada('fiesta_2026');
    B.ponerEnCampana('fiesta_2026', cerrada ? { titulo: '🌺 Fiesta de Fin de Año 2026',
        texto: 'Martes 29 de diciembre · ' + textoRespuesta(r), boton: 'Ver invitación', abrir: abrir } : null);
    if (!ancla) return;                                // la tarjeta, solo en el Inicio (panel.html)
    let fila = document.getElementById('fi-inicio');
    if (cerrada || (!cfg.activo && !r.estado)) { if (fila) fila.remove(); return; }
    estilos();
    if (!fila) {
        fila = document.createElement('div');
        fila.id = 'fi-inicio';
        ancla.parentNode.insertBefore(fila, ancla);
    }
    fila.className = 'fi-fila' + (r.estado ? ' con-x' : '');
    fila.innerHTML = '<button type="button" class="fi-ini"></button>' +
        (r.estado ? '<button type="button" class="fi-cierra" aria-label="Quitar del Inicio">' + ICONO_X + '</button>' : '');
    const caja = fila.firstChild;
    caja.onclick = abrir;
    if (r.estado) fila.lastChild.onclick = () => { B.cerrarTarjeta('fiesta_2026'); pintarInicio(); };
    const chip = r.estado === 'confirma' ? '<span class="fi-chip" style="background:#E3F1E6;color:#1F5A2E">✓ Confirmaste</span>'
        : r.estado === 'cancela' ? '<span class="fi-chip" style="background:#FBE4DF;color:#9A2F1F">No asistes</span>'
        : '<span class="fi-chip" style="background:#2A1D16;color:#F6F1EA">Responder</span>';
    caja.innerHTML = '<img src="' + IMAGEN + '" alt=""><span><b>🌺 Fiesta de Fin de Año 2026</b>Martes 29 de diciembre · ver invitación</span>' + chip;
}

// =====================================================================
async function revisar() {
    if (!token()) return;
    try { datos = await pedir('/mia'); } catch (e) { return; }
    pintarInicio();
    let cerrada = false;
    try { cerrada = sessionStorage.getItem(CERRADO) === '1'; } catch (e) { cerrada = false; }
    if (datos.mostrar && !cerrada && !capa) abrir();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', revisar);
else revisar();

return { abrir: abrir, revisar: revisar };
})();
