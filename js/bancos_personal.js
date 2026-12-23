/* ===========================================================================
 * 🏦 BANCOS del rol Contable (personal_bancos.html, Leonardo 2026-12-21)
 * ===========================================================================
 * Contabilidad › Cuentas de banco de la Admin, en la web: las cuentas de las
 * modelos por el estado de su inscripción. Se cambia el estado, se baja la
 * certificación y se exporta el archivo de Bancolombia (las Nuevas pasan a En
 * proceso). También se agregan, editan, desactivan y borran cuentas y se elige a cuál
 * paga la nómina (PAB), como en la Admin › Modelos › ··· › Configuración › Bancos.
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
    { id: 'desactivada', texto: '⏸ Desactivadas', uno: 'Desactivada', clase: '' },
    { id: 'sin_cuenta', texto: '➖ Sin cuenta', uno: 'Sin cuenta', clase: 'alta' },
    { id: '', texto: 'Todas' },
];
const CAMBIABLES = ['nueva', 'en_proceso', 'inscrita', 'con_errores'];
const POR_PAGINA = 40;
let cuentas = [];
let modelos = [];
let bancos = [];
let ver = 'nueva';
let tope = POR_PAGINA;

const sinTildes = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/* La pestaña de una cuenta: una desactivada solo sale en la suya. */
const pestana = (c) => (c.sin_cuenta ? 'sin_cuenta' : c.activa ? c.estado : 'desactivada');

/* Las modelos sin ninguna cuenta activa, como fichas al final de la lista. */
function sinCuenta() {
    const con = new Set(cuentas.filter((c) => c.activa).map((c) => c.cedula));
    return modelos.filter((m) => !con.has(m.cedula)).map((m) => ({ sin_cuenta: true, cedula: m.cedula, nombre: m.nombre,
        modelo: m, modelo_inactiva: m.inactiva }));
}

/* Cada pestaña muestra lo suyo; las inactivas sin cuenta solo salen al buscarlas. */
const enPestana = (c, id) => (id ? pestana(c) === id : c.sin_cuenta || c.activa) && !(c.sin_cuenta && c.modelo_inactiva);

/* Al buscar se mira TODO, sin importar la pestaña: cuentas de cualquier estado,
 * modelos sin cuenta y modelos inactivas (Leonardo, 2026-12-23). */
function visibles() {
    const palabras = sinTildes($('buscar').value).split(/\s+/).filter(Boolean);
    const todo = cuentas.concat(sinCuenta());
    if (!palabras.length) return todo.filter((c) => enPestana(c, ver));
    return todo.filter((c) => {
        const texto = sinTildes([c.nombre, c.cedula, c.cuenta, c.beneficiario, c.documento].join(' '));
        return palabras.every((x) => texto.indexOf(x) >= 0);
    });
}

/* Lo que va al archivo de Bancolombia: cuentas activas. */
const exportables = () => visibles().filter((c) => !c.sin_cuenta && c.activa);

function pintarEstados() {
    const todo = cuentas.concat(sinCuenta());
    const buscando = $('buscar').value.trim();
    $('estados').innerHTML = ESTADOS.map((e) => '<button class="filtro-tarea' + (e.id === ver && !buscando ? ' activo' : '') +
        '" data-e="' + e.id + '">' + e.texto + ' (' +
        todo.filter((c) => enPestana(c, e.id)).length + ')</button>').join('');
    $('estados').querySelectorAll('button').forEach((b) => {
        b.onclick = () => { ver = b.dataset.e; $('buscar').value = ''; tope = POR_PAGINA; pintar(); };
    });
}

/* Un dato que se copia con un toque: así se pasa al portal del banco sin escribirlo. */
function dato(rotulo, valor) {
    return valor ? '<button class="cb-dato" data-copiar="' + esc(valor) + '" title="Copiar"><small>' + rotulo +
        '</small><b>' + esc(valor) + '</b></button>' : '';
}

const INACTIVA = ' · <b class="cb-inactiva">Modelo inactiva</b>';

function tarjetaSinCuenta(c) {
    const caja = document.createElement('div');
    caja.className = 'tarjeta cb-tarjeta';
    caja.innerHTML = '<div class="cb-cabeza"><div><b>' + esc(c.nombre) + '</b><small>' + esc(c.cedula) +
        (c.modelo_inactiva ? INACTIVA : '') + '</small></div><span class="pildora alta">Sin cuenta</span></div>' +
        '<div class="cb-botones"><button class="boton-secundario">＋ Agregar cuenta</button></div>';
    const boton = caja.querySelector('button');
    boton.onclick = async () => { boton.disabled = true; await nuevaCuenta(c.modelo); boton.disabled = false; };
    return caja;
}

function tarjeta(c) {
    if (c.sin_cuenta) return tarjetaSinCuenta(c);
    const estado = ESTADOS.find((e) => e.id === pestana(c));
    const caja = document.createElement('div');
    caja.className = 'tarjeta cb-tarjeta';
    caja.innerHTML =
        '<div class="cb-cabeza"><div><b>' + esc(c.nombre) + '</b><small>' +
            (c.principal ? '★ Recibe la nómina (PAB)' : 'Otra cuenta') +
            (c.modelo_inactiva ? INACTIVA : '') + '</small></div>' +
            '<span class="pildora ' + estado.clase + '">' + esc(estado.uno) + '</span></div>' +
        '<div class="cb-datos">' + dato('Banco', c.banco_texto) + dato(c.tipo_cuenta_texto || 'Cuenta', c.cuenta) +
            dato('Titular', c.beneficiario) + dato(c.tipo_documento_texto || 'Documento', c.documento) +
            dato('Llave Bre-B', c.llave_breb) + '</div>' +
        (c.nota ? '<div class="cb-nota">' + esc(c.nota) + '</div>' : '') +
        '<div class="cb-botones">' + (c.activa ? '<select class="filtro-persona" aria-label="Cambiar estado">' +
            '<option value="">Cambiar estado…</option>' +
            ESTADOS.filter((e) => CAMBIABLES.includes(e.id) && e.id !== c.estado).map((e) =>
                '<option value="' + e.id + '">' + e.uno + '</option>').join('') + '</select>' : '') +
            '<button class="boton-secundario cb-editar">✏ Editar</button>' +
            (c.activa && !c.principal ? '<button class="boton-secundario" data-accion="nomina">★ Pagar la nómina aquí</button>' : '') +
            (c.certificacion ? '<button class="boton-secundario cb-cert">⬇ Certificación</button>' : '') +
            (c.historial.length ? '<button class="boton-secundario cb-historial">🕑 Historial</button>' : '') +
            '<button class="boton-secundario" data-accion="' + (c.activa ? 'desactivar">⏸ Desactivar' : 'activar">▶ Activar') + '</button>' +
            '<button class="boton-secundario" data-accion="borrar">🗑 Borrar</button></div>' +
        '<div class="cb-lineas oculto">' + c.historial.map((h) => '<div>' + esc(h.cuando) + ' · ' + esc(h.por) + ': ' +
            esc(h.de) + ' → ' + esc(h.a) + (h.nota ? ' (' + esc(h.nota) + ')' : '') + '</div>').join('') + '</div>';
    caja.querySelectorAll('[data-copiar]').forEach((b) => {
        b.onclick = () => navigator.clipboard.writeText(b.dataset.copiar)
            .then(() => P.avisar('Copiado: ' + b.dataset.copiar, 'bueno'))
            .catch(() => P.avisar('No se pudo copiar.', 'malo'));
    });
    const selector = caja.querySelector('select');
    if (selector) selector.onchange = () => { if (selector.value) cambiar(c, selector); };
    caja.querySelector('.cb-editar').onclick = () => formulario(c, c);
    caja.querySelectorAll('[data-accion]').forEach((b) => { b.onclick = () => actuar(c, b); });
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

/* Lo que se pregunta antes de cada acción sobre una cuenta. */
function pregunta(c, accion) {
    const cual = c.banco_texto + ' ' + c.cuenta;
    const sinPab = c.principal ? '\n\nEs la que recibe la nómina: ' + c.nombre + ' queda SIN cuenta para el PAB hasta que elijas otra.' : '';
    if (accion === 'nomina') {
        const ahora = cuentas.find((o) => o.cedula === c.cedula && o.principal);
        return '¿Pagarle la nómina de ' + c.nombre + ' a esta cuenta?\n\n' + cual + '\nTitular: ' + c.beneficiario +
            (ahora ? '\n\nLa de ahora (' + ahora.banco_texto + ' ' + ahora.cuenta + ') queda guardada como otra cuenta.' : '');
    }
    if (accion === 'desactivar') return '¿Desactivar ' + cual + ' de ' + c.nombre + '? Queda guardada y se puede activar otra vez.' + sinPab;
    if (accion === 'borrar') return '¿Borrar ' + cual + ' de ' + c.nombre + '? No se puede deshacer.' + sinPab;
    return '';
}

async function actuar(c, boton) {
    const accion = boton.dataset.accion;
    const texto = pregunta(c, accion);
    if (texto && !confirm(texto)) return;
    boton.disabled = true;
    try {
        const r = await P.pedir(RUTA + '/accion', 'POST',
                                { cedula: c.cedula, id: c.id, accion: accion, banco: String(c.banco), cuenta: c.cuenta });
        P.avisar(r.mensaje, 'bueno');
        await leer();
    } catch (error) {
        P.avisar(error.message, 'malo');
        boton.disabled = false;
        if (error.codigo === 409) leer();
    }
}

function abrirHoja(titulo) {
    const capa = document.createElement('div');
    capa.className = 'capa-conversacion';
    capa.innerHTML = '<div class="velo"></div><div class="hoja"><div class="hoja-cabecera"><h3>' + esc(titulo) +
        '</h3><button class="cerrar" title="Cerrar">✕</button></div><div class="hoja-cuerpo"></div></div>';
    document.body.appendChild(capa);
    capa.querySelector('.cerrar').onclick = () => capa.remove();
    return { cuerpo: capa.querySelector('.hoja-cuerpo'), cerrar: () => capa.remove() };
}

async function nuevaCuenta(m) {
    try {
        const r = await P.pedir(RUTA + '/modelo?cedula=' + encodeURIComponent(m.cedula));
        formulario({ cedula: m.cedula, nombre: m.nombre, documento: m.cedula, beneficiario: r.titular,
                     tiene_nomina: r.tiene_nomina }, null);
        return true;
    } catch (error) {
        P.avisar(error.message, 'malo');
        return false;
    }
}

function elegirModelo() {
    const hoja = abrirHoja('Agregar cuenta: elige la modelo');
    P.selectorModelos(hoja.cuerpo, modelos, async (m) => { if (await nuevaCuenta(m)) hoja.cerrar(); });
}

/* `c`: con qué se llena; `antes`: la cuenta que se edita, o null si es nueva. */
function formulario(c, antes) {
    const hoja = abrirHoja((antes ? 'Editar cuenta de ' : 'Agregar cuenta a ') + c.nombre);
    hoja.cuerpo.classList.add('cb-formulario');
    const opcion = (valor, texto, elegido) => '<option value="' + valor + '"' + (String(valor) === String(elegido) ? ' selected' : '') +
        '>' + esc(texto) + '</option>';
    const campo = (rotulo, clase, valor, extra) => '<div class="campo"><label>' + rotulo + '<input class="' + clase + '" value="' +
        esc(valor || '') + '" autocomplete="off" ' + (extra || '') + '></label></div>';
    // La de la nómina deja de serlo eligiendo otra, no desmarcando; la primera de la modelo lo es siempre.
    const hayNomina = antes ? cuentas.some((o) => o.cedula === c.cedula && o.principal) : c.tiene_nomina;
    const fija = antes ? antes.principal || !antes.activa : !hayNomina;
    const marcada = antes ? antes.principal : !hayNomina;
    hoja.cuerpo.innerHTML =
        '<div class="campo"><label>Banco o wallet *<select class="f-banco"><option value="">Elige el banco</option>' +
            bancos.map((b) => opcion(b[0], b[1], c.banco)).join('') + '</select></label></div>' +
        '<div class="fila-campos"><div class="campo"><label>Tipo de cuenta *<select class="f-tipo">' +
            opcion('S', 'Ahorros', c.tipo_cuenta) + opcion('D', 'Corriente', c.tipo_cuenta) + '</select></label></div>' +
            campo('Número de cuenta *', 'f-cuenta', c.cuenta, 'inputmode="numeric" maxlength="20" placeholder="En Nequi, el celular"') + '</div>' +
        campo('Nombre del titular *', 'f-titular', c.beneficiario, 'maxlength="60"') +
        '<div class="fila-campos"><div class="campo"><label>Documento del titular *<select class="f-tipodoc">' +
            opcion(1, 'Cédula de ciudadanía', c.tipo_documento) + opcion(2, 'Cédula de extranjería', c.tipo_documento) +
            opcion(3, 'NIT', c.tipo_documento) + '</select></label></div>' +
            campo('Número *', 'f-documento', c.documento, 'inputmode="numeric" maxlength="20" placeholder="NIT sin dígito de verificación"') + '</div>' +
        campo('Llave Bre-B', 'f-llave', c.llave_breb, 'maxlength="60" placeholder="Opcional: celular, correo, documento o @llave"') +
        '<div class="campo"><label>Certificación bancaria (PDF o foto, hasta 15 MB)<input class="f-archivo" type="file" ' +
            'accept=".pdf,.jpg,.jpeg,.png,.webp,.heic,.heif"></label>' +
            (antes && antes.certificacion ? '<small class="cb-actual">Adjunta: ' + esc(antes.certificacion) + '</small>' : '') + '</div>' +
        (antes && antes.certificacion ? '<label class="casilla-repetir"><input type="checkbox" class="f-quitar"> Quitar la certificación</label>' : '') +
        '<label class="casilla-repetir"><input type="checkbox" class="f-nomina"' + (marcada ? ' checked' : '') + (fija ? ' disabled' : '') +
            '> La nómina (PAB) le paga a esta cuenta</label>' +
        '<button class="boton-principal f-guardar">' + (antes ? 'Guardar' : 'Agregar cuenta') + '</button>';
    const q = (clase) => hoja.cuerpo.querySelector(clase);
    q('.f-guardar').onclick = async (e) => {
        const faltan = [['.f-banco', 'Elige el banco.'], ['.f-cuenta', 'Escribe el número de cuenta.'],
                        ['.f-titular', 'Escribe el nombre del titular.'], ['.f-documento', 'Escribe el documento del titular.']];
        const falta = faltan.find((f) => !q(f[0]).value.trim());
        if (falta) { P.avisar(falta[1], 'malo'); q(falta[0]).focus(); return; }
        const banco = q('.f-banco').selectedOptions[0].textContent;
        const numero = q('.f-cuenta').value.replace(/\D/g, '');
        const pagaAqui = q('.f-nomina').checked;
        const otra = !antes || String(antes.banco) !== q('.f-banco').value || antes.cuenta !== numero;
        if (pagaAqui && (otra || !antes.principal) &&
            !confirm('La nómina de ' + c.nombre + ' se va a pagar a:\n\n' + banco + ' ' + numero + '\nTitular: ' +
                     q('.f-titular').value.trim() + '\n\n¿Está bien escrito?')) return;
        const datos = new FormData();
        const poner = { cedula: c.cedula, id: antes ? antes.id : '', banco: q('.f-banco').value, tipo_cuenta: q('.f-tipo').value,
                        cuenta: numero, beneficiario: q('.f-titular').value, tipo_documento: q('.f-tipodoc').value,
                        documento: q('.f-documento').value, llave_breb: q('.f-llave').value, nomina: pagaAqui ? '1' : '',
                        quitar_certificacion: q('.f-quitar') && q('.f-quitar').checked ? '1' : '',
                        antes_banco: antes ? antes.banco : '', antes_cuenta: antes ? antes.cuenta : '' };
        Object.keys(poner).forEach((k) => datos.append(k, poner[k]));
        if (q('.f-archivo').files[0]) datos.append('archivo', q('.f-archivo').files[0]);
        e.target.disabled = true;
        e.target.textContent = 'Guardando…';
        try {
            const r = await P.pedirFormulario(RUTA + '/cuenta', datos);
            hoja.cerrar();
            P.avisar(r.mensaje, 'bueno');
            if (!antes) { ver = 'nueva'; $('buscar').value = ''; }
            await leer();
        } catch (error) {
            P.avisar(error.message, 'malo');
            e.target.disabled = false;
            e.target.textContent = antes ? 'Guardar' : 'Agregar cuenta';
        }
    };
}

function pintar() {
    pintarEstados();
    const lista = visibles();
    $('cuantas').textContent = lista.length + (lista.length === 1 ? ' resultado' : ' resultados');
    $('exportar').disabled = !exportables().length;
    $('lista').innerHTML = lista.length ? '' : '<div class="vacio">' + ($('buscar').value.trim() ?
        'Ninguna modelo ni cuenta con esos datos.' : 'No hay cuentas aquí.') + '</div>';
    lista.slice(0, tope).forEach((c) => $('lista').appendChild(tarjeta(c)));
    if (lista.length > tope) {
        const mas = document.createElement('button');
        mas.className = 'boton-secundario cb-mas';
        mas.textContent = 'Mostrar más (' + (lista.length - tope) + ')';
        mas.onclick = () => { tope += POR_PAGINA; pintar(); };
        $('lista').appendChild(mas);
    }
}

async function leer(refrescar) {
    try {
        const r = await P.pedir(RUTA + (refrescar ? '?refrescar=true' : ''));
        cuentas = r.cuentas || [];
        // La cédula también se ve y se busca: una modelo recién creada aún no tiene nombre.
        modelos = (r.modelos || []).map((m) => Object.assign({}, m, { jornada: m.cedula + ' · ' + m.jornada }));
        const inactivas = new Set(modelos.filter((m) => m.inactiva).map((m) => m.cedula));
        cuentas.forEach((c) => { c.modelo_inactiva = inactivas.has(c.cedula); });
        bancos = r.bancos || [];
        $('agregar').disabled = false;
        pintar();
    } catch (error) {
        $('lista').innerHTML = '<div class="vacio">' + esc(error.message) + '</div>';
    }
}

$('exportar').disabled = true;
$('agregar').onclick = elegirModelo;
$('buscar').oninput = () => { tope = POR_PAGINA; pintar(); };
$('exportar').onclick = async () => {
    const lista = exportables();
    const nuevas = lista.filter((c) => c.estado === 'nueva').length;
    if (!confirm('¿Exportar ' + lista.length + ' cuenta(s) para inscribirlas en Bancolombia?' +
                 (nuevas ? '\n\n' + nuevas + ' nueva(s) pasan a «En proceso».' : ''))) return;
    const hoy = new Date().toLocaleDateString('en-CA').replace(/-/g, '');
    const listo = await P.descargar($('exportar'), RUTA + '/exportar', 'Inscripcion_cuentas_' + hoy + '.xlsx',
                                    { cuentas: lista.map((c) => ({ cedula: c.cedula, id: c.id })) });
    if (listo) leer();
};
P.iniciar('bancos').then(() => leer(true));
})();
