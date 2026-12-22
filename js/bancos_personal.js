/* ===========================================================================
 * 🏦 BANCOS del rol Contable (personal_bancos.html, Leonardo 2026-12-21)
 * ===========================================================================
 * Contabilidad › Cuentas de banco de la Admin, en la web: las cuentas de las
 * modelos por el estado de su inscripción. Se cambia el estado, se baja la
 * certificación y se exporta el archivo de Bancolombia (las Nuevas pasan a En
 * proceso). Crear o editar una cuenta sigue en la Admin.
 */
(function () {
'use strict';

const P = window.Personal;
const $ = (id) => document.getElementById(id);
const esc = P.escapar;
const RUTA = '/api/personal/contabilidad/bancos';
const ESTADOS = [
    { id: 'nueva', texto: '🆕 Nuevas', uno: 'Nueva', clase: 'cian' },
    { id: 'en_proceso', texto: '⏳ En proceso', uno: 'En proceso', clase: 'alta' },
    { id: 'inscrita', texto: '✅ Inscritas', uno: 'Inscrita', clase: 'bien' },
    { id: 'con_errores', texto: '⛔ Con errores', uno: 'Con errores', clase: 'urgente' },
    { id: '', texto: 'Todas' },
];
const POR_PAGINA = 40;
let cuentas = [];
let ver = 'nueva';
let tope = POR_PAGINA;

const sinTildes = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

function visibles() {
    const f = sinTildes($('buscar').value.trim());
    return cuentas.filter((c) => (!ver || c.estado === ver) && (!f ||
        sinTildes([c.nombre, c.cedula, c.cuenta, c.beneficiario, c.documento].join(' ')).indexOf(f) >= 0));
}

function pintarEstados() {
    $('estados').innerHTML = ESTADOS.map((e) => '<button class="filtro-tarea' + (e.id === ver ? ' activo' : '') +
        '" data-e="' + e.id + '">' + e.texto + ' (' +
        (e.id ? cuentas.filter((c) => c.estado === e.id).length : cuentas.length) + ')</button>').join('');
    $('estados').querySelectorAll('button').forEach((b) => {
        b.onclick = () => { ver = b.dataset.e; tope = POR_PAGINA; pintar(); };
    });
}

/* Un dato que se copia con un toque: así se pasa al portal del banco sin escribirlo. */
function dato(rotulo, valor) {
    return valor ? '<button class="cb-dato" data-copiar="' + esc(valor) + '" title="Copiar"><small>' + rotulo +
        '</small><b>' + esc(valor) + '</b></button>' : '';
}

function tarjeta(c) {
    const estado = ESTADOS.find((e) => e.id === c.estado);
    const caja = document.createElement('div');
    caja.className = 'tarjeta cb-tarjeta';
    caja.innerHTML =
        '<div class="cb-cabeza"><div><b>' + esc(c.nombre) + '</b><small>' +
            (c.principal ? 'Cuenta de la nómina' : 'Otra cuenta') + '</small></div>' +
            '<span class="pildora ' + estado.clase + '">' + esc(c.estado_texto) + '</span></div>' +
        '<div class="cb-datos">' + dato('Banco', c.banco_texto) + dato(c.tipo_cuenta_texto || 'Cuenta', c.cuenta) +
            dato('Titular', c.beneficiario) + dato(c.tipo_documento_texto || 'Documento', c.documento) +
            dato('Llave Bre-B', c.llave_breb) + '</div>' +
        (c.nota ? '<div class="cb-nota">' + esc(c.nota) + '</div>' : '') +
        '<div class="cb-botones"><select class="filtro-persona" aria-label="Cambiar estado"><option value="">Cambiar estado…</option>' +
            ESTADOS.filter((e) => e.id && e.id !== c.estado).map((e) =>
                '<option value="' + e.id + '">' + e.uno + '</option>').join('') + '</select>' +
            (c.certificacion ? '<button class="boton-secundario cb-cert">⬇ Certificación</button>' : '') +
            (c.historial.length ? '<button class="boton-secundario cb-historial">🕑 Historial</button>' : '') + '</div>' +
        '<div class="cb-lineas oculto">' + c.historial.map((h) => '<div>' + esc(h.cuando) + ' · ' + esc(h.por) + ': ' +
            esc(h.de) + ' → ' + esc(h.a) + (h.nota ? ' (' + esc(h.nota) + ')' : '') + '</div>').join('') + '</div>';
    caja.querySelectorAll('[data-copiar]').forEach((b) => {
        b.onclick = () => navigator.clipboard.writeText(b.dataset.copiar)
            .then(() => P.avisar('Copiado: ' + b.dataset.copiar, 'bueno'))
            .catch(() => P.avisar('No se pudo copiar.', 'malo'));
    });
    const selector = caja.querySelector('select');
    selector.onchange = () => { if (selector.value) cambiar(c, selector); };
    const cert = caja.querySelector('.cb-cert');
    if (cert) {
        cert.onclick = () => P.descargar(cert, RUTA + '/certificacion?cedula=' + encodeURIComponent(c.cedula) +
            '&id=' + encodeURIComponent(c.id), c.certificacion);
    }
    const historial = caja.querySelector('.cb-historial');
    if (historial) historial.onclick = () => caja.querySelector('.cb-lineas').classList.toggle('oculto');
    return caja;
}

async function cambiar(c, selector) {
    let nota = '';
    if (selector.value === 'con_errores') {
        nota = (prompt('¿Qué está mal en la cuenta de ' + c.nombre + '?') || '').trim();
        if (!nota) { selector.value = ''; return; }
    }
    selector.disabled = true;
    try {
        const r = await P.pedir(RUTA + '/estado', 'POST', { cedula: c.cedula, id: c.id, estado: selector.value, nota: nota });
        P.avisar(r.mensaje, 'bueno');
        await leer();
    } catch (error) {
        P.avisar(error.message, 'malo');
        selector.disabled = false;
        selector.value = '';
    }
}

function pintar() {
    pintarEstados();
    const lista = visibles();
    $('cuantas').textContent = lista.length + (lista.length === 1 ? ' cuenta' : ' cuentas');
    $('exportar').disabled = !lista.length;
    $('lista').innerHTML = lista.length ? '' : '<div class="vacio">No hay cuentas aquí.</div>';
    lista.slice(0, tope).forEach((c) => $('lista').appendChild(tarjeta(c)));
    if (lista.length > tope) {
        const mas = document.createElement('button');
        mas.className = 'boton-secundario cb-mas';
        mas.textContent = 'Mostrar más (' + (lista.length - tope) + ')';
        mas.onclick = () => { tope += POR_PAGINA; pintar(); };
        $('lista').appendChild(mas);
    }
}

async function leer() {
    try {
        cuentas = (await P.pedir(RUTA)).cuentas || [];
        pintar();
    } catch (error) {
        $('lista').innerHTML = '<div class="vacio">' + esc(error.message) + '</div>';
    }
}

$('exportar').disabled = true;
$('buscar').oninput = () => { tope = POR_PAGINA; pintar(); };
$('exportar').onclick = async () => {
    const lista = visibles();
    const nuevas = lista.filter((c) => c.estado === 'nueva').length;
    if (!confirm('¿Exportar ' + lista.length + ' cuenta(s) para inscribirlas en Bancolombia?' +
                 (nuevas ? '\n\n' + nuevas + ' nueva(s) pasan a «En proceso».' : ''))) return;
    const hoy = new Date().toLocaleDateString('en-CA').replace(/-/g, '');
    const listo = await P.descargar($('exportar'), RUTA + '/exportar', 'Inscripcion_cuentas_' + hoy + '.xlsx',
                                    { cuentas: lista.map((c) => ({ cedula: c.cedula, id: c.id })) });
    if (listo) leer();
};
P.iniciar('bancos').then(leer);
})();
