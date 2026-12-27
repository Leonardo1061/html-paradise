/*
 * 📵 INASISTENCIA ESTANDO PROGRAMADA EN EL STATUS ROOM (2026-12-20, api inasistencias.py)
 * ======================================================================================
 * Lo carga js/barra_modelo.js en todas las páginas de la modelo:
 *
 *   · ADVERTENCIA (1.ª vez): un aviso en pantalla completa que no la deja seguir
 *     usando la web hasta que marca que lo leyó (POST /api/inasistencias/{id}/leida).
 *   · MULTA (2.ª vez en adelante): en su Inicio (panel.html) una alerta con la multa
 *     de 15 USD y el botón «⚖️ Apelar con un ticket al CEO» (texto y soportes), que
 *     abre el formulario de ticket de la barra con el tipo fijo y la ruta de la api
 *     (POST /api/inasistencias/{id}/apelar).
 *     Apelada (o anulada) lleva una ✕: al cerrarla no vuelve al Inicio y queda en la
 *     campana 🔔, entre los tickets por fecha, así que baja con lo nuevo. Si después el
 *     CEO decide, la campana la marca como nueva (2026-12-27, Leonardo).
 */
window.Inasistencias = (function () {
'use strict';

const API = PARADISE.API_URL;
const CADA_MS = 3 * 60 * 1000;
const TIPO_TICKET = '⚖️ Apelación multa por inasistencia';
const ICONO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.5 20H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.93a2 2 0 0 1 1.66.9l.82 1.2a2 2 0 0 0 1.66.9H20a2 2 0 0 1 2 2v3"/><circle cx="18" cy="18" r="3"/><path d="m22 22-1.5-1.5"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>';

function token() { return localStorage.getItem('token_sesion') || ''; }
function esc(t) {
    return String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

async function pedir(ruta, metodo) {
    const r = await fetch(API + '/api/inasistencias' + ruta, {
        method: metodo || 'GET', cache: 'no-store',
        headers: { 'Authorization': 'Bearer ' + token() },
    });
    let datos = {};
    try { datos = await r.json(); } catch (e) { datos = {}; }
    if (!r.ok) throw new Error((datos && typeof datos.detail === 'string' && datos.detail) || 'No se pudo completar la acción.');
    return datos;
}

function estilos() {
    if (document.getElementById('ina-estilos')) return;
    const css = document.createElement('style');
    css.id = 'ina-estilos';
    css.textContent = `
.ina-capa { position: fixed; inset: 0; z-index: 9100; background: rgba(5,5,6,.98); color: #f4efe1;
  overflow-y: auto; font-family: inherit; -webkit-overflow-scrolling: touch; }
.ina-alerta { max-width: 560px; margin: 0 auto; padding: 30px 18px 40px; }
.ina-icono { width: 78px; height: 78px; border-radius: 50%; display: grid; place-items: center; margin: 4px auto 14px;
  background: rgba(239,68,68,.15); border: 2px solid #ef4444; color: #fca5a5; }
.ina-icono svg { width: 40px; height: 40px; }
.ina-alerta h2 { text-align: center; font-size: 1.35rem; margin: 0 0 6px; color: #fca5a5; letter-spacing: .02em; }
.ina-sub { text-align: center; color: #b9b3a1; font-size: .9rem; margin-bottom: 18px; }
.ina-tarjeta { background: #121214; border: 1px solid #2c281d; border-radius: 16px; padding: 16px; margin-bottom: 14px;
  color: #f4efe1; font-size: .98rem; line-height: 1.55; }
.ina-check { display: flex; gap: 10px; align-items: flex-start; padding: 12px 4px; color: #f4efe1; font-size: .95rem; cursor: pointer; }
.ina-check input { width: 22px; height: 22px; accent-color: #d9b44a; flex: none; margin-top: 1px; }
.ina-boton { width: 100%; border: 0; border-radius: 14px; padding: 15px; font-size: 1rem; font-weight: 700; cursor: pointer;
  background: linear-gradient(135deg,#e6c25a,#b8901f); color: #1d1606; margin-top: 6px; }
.ina-boton:disabled { opacity: .45; cursor: default; }
/* La multa va sobre la tarjeta del tema que eligió la modelo (js/tema.js): fondo y letra salen
   de las mismas variables, así se lee en los temas claros, oscuros y a su gusto (2026-12-27). */
.ina-multa { background: var(--t-tarjeta, #141416); color: var(--t-texto, #f4f1e8); border: 1px solid var(--t-borde, #3a3424);
  border-left: 5px solid #b3261e; border-radius: 18px; padding: 14px 16px; margin: 0 0 14px; box-shadow: var(--t-sombra, none); }
.ina-multa .ina-cierra { flex: none; width: 44px; height: 44px; margin: -10px -12px -10px -4px; border: 0; background: transparent;
  color: inherit; cursor: pointer; display: grid; place-items: center; }
.ina-multa.anulada { border-left-color: #2f8f5b; }
.ina-multa .ina-cab { display: flex; gap: 10px; align-items: center; font-weight: 700; font-size: 1rem; color: inherit; }
.ina-multa .ina-cab .ina-monto { margin-left: auto; background: #b3261e; color: #fff; border-radius: 999px; padding: 4px 10px;
  font-size: .9rem; white-space: nowrap; }
.ina-multa.anulada .ina-cab .ina-monto { background: transparent; color: var(--t-tenue, #b9b3a1); padding: 4px 0; text-decoration: line-through; }
.ina-multa p { margin: 8px 0 0; font-size: .92rem; line-height: 1.5; color: inherit; }
.ina-multa .ina-estado { display: block; margin-top: 12px; font-size: .88rem; line-height: 1.45; font-weight: 700; border-radius: 12px;
  padding: 10px 12px; background: var(--t-tarjeta-alto, #232326); color: inherit; border: 1px solid var(--t-borde, #3a3424);
  overflow-wrap: anywhere; }
.ina-multa .ina-apelar { width: 100%; margin-top: 12px; border: 0; background: var(--t-acento, #d9b44a); color: var(--t-sobre-acento, #1d1606);
  border-radius: 12px; padding: 13px 14px; font-weight: 700; cursor: pointer; font-family: inherit; font-size: .95rem; }
`;
    document.head.appendChild(css);
}

function fechaCorta(iso) {
    const d = new Date(String(iso) + 'T12:00:00');
    return isNaN(d) ? (iso || '') : d.toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' });
}

// =====================================================================
// ⚠️ ADVERTENCIA BLOQUEANTE
// =====================================================================
let mostrando = false;

function advertencia(aviso) {
    return new Promise((listo) => {
        estilos();
        const capa = document.createElement('div');
        capa.className = 'ina-capa';
        capa.setAttribute('role', 'alertdialog');
        capa.setAttribute('aria-modal', 'true');
        capa.innerHTML = '<div class="ina-alerta"><div class="ina-icono">' + ICONO + '</div>' +
            '<h2>ADVERTENCIA POR INASISTENCIA</h2>' +
            '<div class="ina-sub">Status Room · ' + esc(fechaCorta(aviso.fecha)) + '</div>' +
            '<div class="ina-tarjeta">' + esc(aviso.texto) + '</div>' +
            '<label class="ina-check"><input type="checkbox"> <span>He leído y entiendo el aviso. Sé que en la próxima ' +
            'inasistencia se me multará con 15 USD.</span></label>' +
            '<button class="ina-boton" disabled>Marcar como leído</button></div>';
        document.body.appendChild(capa);
        document.documentElement.style.overflow = 'hidden';
        const casilla = capa.querySelector('input');
        const boton = capa.querySelector('.ina-boton');
        casilla.onchange = () => { boton.disabled = !casilla.checked; };
        boton.onclick = async () => {
            boton.disabled = true;
            boton.textContent = 'Guardando…';
            try {
                await pedir('/' + encodeURIComponent(aviso.id) + '/leida', 'POST');
            } catch (e) {
                boton.disabled = false;
                boton.textContent = 'No se pudo guardar. Intenta otra vez';
                return;
            }
            capa.remove();
            document.documentElement.style.overflow = '';
            listo();
        };
    });
}

// =====================================================================
// ⛔ LA MULTA EN EL INICIO
// =====================================================================
function estadoMulta(m) {
    if (m.estado === 'anulada') return '✅ Anulada por el CEO' + (m.motivo_anulacion ? ': ' + m.motivo_anulacion : '');
    const ap = m.apelacion || {};
    if (ap.estado === 'enviada') return '⚖️ Apelación enviada: el CEO está revisando tu caso';
    if (ap.estado === 'mantenida') return '⚖️ El CEO revisó tu apelación: la multa se mantiene' + (ap.nota ? ' · ' + ap.nota : '');
    return m.cobrada ? 'Descontada de tu pago' : 'Se descontará de tu próximo pago';
}

const EQUIS = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
let enCampana = [];                  // ids de las multas que están en la campana

function idTarjeta(m) { return 'multa_' + m.id; }
function seCierra(m) { return m.estado === 'anulada' || !!m.apelacion; }
function cerrada(m) { return seCierra(m) && window.PARADISE_BARRA.tarjetaCerrada(idTarjeta(m)); }
// El último estado que ella vio, para avisarle si el CEO decide después de cerrarla.
function claveVista(m) { return 'pdz_multa_vista|' + m.id + '|' + (localStorage.getItem('modelo_actual') || ''); }
function marcarVista(m) { try { localStorage.setItem(claveVista(m), estadoMulta(m)); } catch (e) { /* sin espacio */ } }
function cambio(m) { try { return localStorage.getItem(claveVista(m)) !== estadoMulta(m); } catch (e) { return false; } }

function ponerMultasEnCampana(multas) {
    const B = window.PARADISE_BARRA;
    const van = multas.filter(seCierra);
    enCampana.filter((id) => !van.some((m) => idTarjeta(m) === id)).forEach((id) => B.ponerEnCampana(id, null));
    enCampana = van.map(idTarjeta);
    van.forEach((m) => B.ponerEnCampana(idTarjeta(m), {
        titulo: '⛔ Multa por inasistencia · ' + (m.usd_multa || 15) + ' USD',
        texto: 'Del ' + fechaCorta(m.fecha) + ' · ' + estadoMulta(m),
        cuando: (m.apelacion && m.apelacion.cuando) || m.fecha,
        nuevo: cerrada(m) && cambio(m),
        alVer: () => marcarVista(m),
    }));
}

function pintarMultas(multas) {
    multas = multas || [];
    ponerMultasEnCampana(multas);
    const ancla = document.getElementById('aviso-clave');
    if (!ancla) return;                          // solo en el Inicio (panel.html)
    estilos();
    let caja = document.getElementById('ina-multas');
    if (!caja) {
        caja = document.createElement('div');
        caja.id = 'ina-multas';
        ancla.parentNode.insertBefore(caja, ancla.nextSibling);
    }
    caja.innerHTML = '';
    multas.filter((m) => !cerrada(m)).forEach((m) => {
        const t = document.createElement('div');
        t.className = 'ina-multa' + (m.estado === 'anulada' ? ' anulada' : '');
        const puedeApelar = m.estado !== 'anulada' && !m.apelacion;
        t.innerHTML = '<div class="ina-cab"><span>⛔ Multa por inasistencia</span><span class="ina-monto">' +
            esc(m.usd_multa || 15) + ' USD</span>' + (seCierra(m) ? '<button type="button" class="ina-cierra" aria-label="Quitar del Inicio">' +
            EQUIS + '</button>' : '') + '</div>' +
            '<p>' + esc(m.texto) + '</p>' +
            '<span class="ina-estado">' + esc(estadoMulta(m)) + '</span>' +
            (puedeApelar ? '<div><button class="ina-apelar">⚖️ Apelar con un ticket al CEO</button></div>' : '');
        const boton = t.querySelector('.ina-apelar');
        if (boton) boton.onclick = () => apelar(m);
        const equis = t.querySelector('.ina-cierra');
        if (equis) equis.onclick = () => {
            marcarVista(m);
            window.PARADISE_BARRA.cerrarTarjeta(idTarjeta(m), 'La multa quedó en tus notificaciones 🔔');
            pintarMultas(multas);
        };
        caja.appendChild(t);
    });
}

function apelar(m) {
    if (!window.PARADISE_BARRA || !window.PARADISE_BARRA.abrirNuevo) return;
    window.PARADISE_BARRA.abrirNuevo({
        titulo: '⚖️ Apelar multa',
        tipoFijo: TIPO_TICKET,
        ruta: '/api/inasistencias/' + encodeURIComponent(m.id) + '/apelar',
        asunto: 'Multa ' + (m.usd_multa || 15) + ' USD por inasistencia del ' + m.fecha,
        etiquetaDetalle: 'Cuéntale al CEO tu caso (obligatorio)',
        detalleObligatorio: 'Cuéntale al CEO por qué apelas la multa.',
        detalle: '',
        alEnviar: () => revisar(true),
    });
}

// =====================================================================
async function revisar(forzar) {
    if (!token() || mostrando) return;
    if (forzar !== true && document.visibilityState !== 'visible') return;
    let datos;
    try { datos = await pedir('/mias'); } catch (e) { return; }
    pintarMultas(datos.multas);
    const pendientes = datos.sin_leer || [];
    if (!pendientes.length) return;
    mostrando = true;
    try {
        for (const aviso of pendientes) await advertencia(aviso);
    } finally {
        mostrando = false;
    }
}

function arrancar() {
    revisar(true);
    setInterval(revisar, CADA_MS);
    document.addEventListener('visibilitychange', () => revisar());
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arrancar);
else arrancar();

return { revisar: revisar };
})();
