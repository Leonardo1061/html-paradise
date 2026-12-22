/* ===========================================================================
 * 🧾 FACTURAS del rol Contable (personal_facturas.html, Leonardo 2026-12-21)
 * ===========================================================================
 * Contabilidad › Gastos y presupuesto de la Admin, para ver y descargar: no
 * paga ni registra nada. Cuatro pestañas: Facturas del mes, Gastos, Presupuesto
 * y Gastos fijos. La factura y el comprobante salen solo en lo ya pagado.
 */
(function () {
'use strict';

const P = window.Personal;
const $ = (id) => document.getElementById(id);
const esc = P.escapar;
const RUTA = '/api/personal/contabilidad/facturas';
const NOMBRES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre',
                 'Noviembre', 'Diciembre'];
const PESTANAS = [['facturas', '🧾 Facturas del mes'], ['gastos', '💸 Gastos'], ['presupuesto', '📊 Presupuesto'],
                  ['fijos', '📌 Gastos fijos']];
const FILTROS = ['Pagadas', 'Sin pagar', 'Todas'];
const CLASE = { Pagada: 'bien', Pendiente: 'alta', Vencida: 'urgente' };
let datos = null;
let pestana = 'facturas';
let filtro = 'Pagadas';

const pesos = (n) => (n < 0 ? '-' : '') + '$' + Math.abs(Number(n || 0)).toLocaleString('es-CO');
const dia = (iso) => String(iso || '').split('-').reverse().join('/');
const unir = (partes) => partes.filter(Boolean).map(esc).join(' · ');

/* El mes actual (hora de Colombia) y los 17 anteriores. */
function llenarMeses() {
    const [anio, mes] = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Bogota' }).split('-').map(Number);
    for (let i = 0; i < 18; i++) {
        const n = anio * 12 + mes - 1 - i;
        const a = Math.floor(n / 12), m = n % 12;
        $('mes').add(new Option(NOMBRES[m] + ' ' + a, a + '-' + String(m + 1).padStart(2, '0')));
    }
}

function fila(titulo, valor, detalle, extra, clase) {
    const caja = document.createElement('div');
    caja.className = 'tarjeta cb-tarjeta' + (clase ? ' ' + clase : '');
    caja.innerHTML = '<div class="cb-cabeza"><div><b>' + esc(titulo) + '</b><small>' + detalle + '</small></div>' +
        '<div class="cb-valor"><b>' + valor + '</b>' + (extra || '') + '</div></div>';
    return caja;
}

function conArchivos(caja, gastoId, archivos) {
    if (!archivos.length) return caja;
    const zona = document.createElement('div');
    zona.className = 'cb-botones';
    P.botonesArchivo(zona, gastoId, archivos);
    caja.appendChild(zona);
    return caja;
}

function pintarFacturas(lista) {
    const r = datos.resumen;
    lista.innerHTML = '<div class="cb-cifras">' + [
        ['Pagadas', r.pagadas + ' de ' + r.total, pesos(r.pagado)],
        ['Sin pagar', r.pendientes, r.vencidas + ' vencidas'],
        ['Estimado por pagar', pesos(r.estimado), 'con la factura o el último pago'],
        ['Total del mes', pesos(r.total_mes), 'mes pasado: ' + pesos(r.mes_pasado)],
    ].map((c) => '<div class="tarjeta"><small>' + c[0] + '</small><b>' + c[1] + '</b><small>' + c[2] + '</small></div>').join('') +
        '</div><div class="filtros-tareas">' + FILTROS.map((f) => '<button class="filtro-tarea' +
            (f === filtro ? ' activo' : '') + '">' + f + '</button>').join('') + '</div>';
    lista.querySelectorAll('.filtro-tarea').forEach((b) => { b.onclick = () => { filtro = b.textContent; pintar(); }; });
    const filas = datos.facturas.filter((f) => filtro === 'Todas' || (f.estado === 'Pagada') === (filtro === 'Pagadas'));
    if (!filas.length) lista.insertAdjacentHTML('beforeend', '<div class="vacio">No hay facturas aquí en este mes.</div>');
    filas.forEach((f) => {
        const pagada = f.estado === 'Pagada';
        const detalle = unir([f.locacion, f.titular, f.contrato && '#' + f.contrato]) + '<br>' + (pagada
            ? unir([f.fecha_pago ? 'Pagada el ' + dia(f.fecha_pago) : 'Pagada', f.pagado_por, f.observacion])
            : unir(['Vence el día ' + f.vence, f.observacion]));
        const caja = fila(f.detalle, f.valor ? pesos(f.valor) : '—', detalle,
            '<span class="pildora ' + CLASE[f.estado] + '">' + f.estado + '</span>' +
            (f.subio ? '<small>+' + f.subio + ' % que el mes pasado</small>' : ''));
        conArchivos(caja, f.gasto_id, f.archivos);
        if (pagada && !f.archivos.length) caja.insertAdjacentHTML('beforeend', '<div class="cb-sin">Se pagó sin adjuntar la factura.</div>');
        lista.appendChild(caja);
    });
}

function pintarGastos(lista) {
    lista.innerHTML = '<div class="cb-total">' + datos.gastos.filter((g) => !g.anulado).length + ' gastos · Total <b>' +
        pesos(datos.total_gastos) + '</b></div>' + (datos.gastos.length ? '' : '<div class="vacio">Sin gastos en este mes.</div>');
    datos.gastos.forEach((g) => lista.appendChild(conArchivos(
        fila(g.detalle, pesos(g.valor), unir([dia(g.fecha), g.sede, g.categoria]) + '<br>' +
            unir([g.pagado_por && 'Pagó ' + g.pagado_por, g.por && 'registró ' + g.por, g.observacion]),
            g.anulado ? '<span class="pildora urgente">Anulado</span>' : '', g.anulado ? 'cb-anulado' : ''),
        g.id, g.archivos)));
}

function pintarPresupuesto(lista) {
    lista.innerHTML = datos.presupuesto.length ? '' : '<div class="vacio">Sin presupuesto ni gastos en este mes.</div>';
    datos.presupuesto.forEach((p) => {
        const paso = p.presupuesto && p.diferencia < 0;
        lista.appendChild(fila(p.categoria, pesos(p.gastado), p.presupuesto
            ? 'de ' + pesos(p.presupuesto) + ' · ' + (paso ? 'se pasó ' : 'quedan ') + pesos(Math.abs(p.diferencia))
            : 'sin tope', p.porcentaje == null ? '' : '<span class="pildora ' +
                (paso ? 'urgente' : p.porcentaje >= 80 ? 'alta' : 'bien') + '">' + p.porcentaje + ' %</span>'));
    });
}

function pintarFijos(lista) {
    lista.innerHTML = datos.fijos.length ? '' : '<div class="vacio">La plantilla de gastos fijos está vacía.</div>';
    datos.fijos.forEach((f) => {
        const caja = fila(f.detalle, f.valor ? pesos(f.valor) : 'variable',
            unir([f.locacion, f.sede, f.categoria]) + '<br>' +
            unir([f.titular, f.documento, f.contrato && '#' + f.contrato, 'día ' + f.dia]));
        if (f.pagina) {
            caja.insertAdjacentHTML('beforeend', '<div class="cb-botones"><a class="boton-secundario" target="_blank" ' +
                'rel="noopener" href="' + esc(f.pagina) + '">🌐 Página de pago</a></div>');
        }
        lista.appendChild(caja);
    });
}

function pintar() {
    $('pestanas').innerHTML = PESTANAS.map((p) => '<button class="pestana' + (p[0] === pestana ? ' activa' : '') +
        '" data-p="' + p[0] + '">' + p[1] + '</button>').join('');
    $('pestanas').querySelectorAll('button').forEach((b) => { b.onclick = () => { pestana = b.dataset.p; pintar(); }; });
    if (!datos) return;
    ({ facturas: pintarFacturas, gastos: pintarGastos, presupuesto: pintarPresupuesto, fijos: pintarFijos })[pestana]($('lista'));
}

async function leer() {
    const mes = $('mes').value;
    datos = null;
    $('exportar').disabled = true;
    $('lista').innerHTML = '<div class="cargando"><span class="girando">◌</span> Cargando…</div>';
    try {
        const leidos = await P.pedir(RUTA + '?mes=' + mes);
        if (mes !== $('mes').value) return;          // cambió de mes mientras cargaba
        datos = leidos;
        $('exportar').disabled = !datos.facturas.length;
        pintar();
    } catch (error) {
        if (mes === $('mes').value) $('lista').innerHTML = '<div class="vacio">' + esc(error.message) + '</div>';
    }
}

llenarMeses();
pintar();
$('exportar').disabled = true;
$('mes').onchange = leer;
$('exportar').onclick = () => P.descargar($('exportar'), RUTA + '/exportar?mes=' + $('mes').value,
                                          'Facturas_' + $('mes').value + '.xlsx');
P.iniciar('facturas').then(leer);
})();
