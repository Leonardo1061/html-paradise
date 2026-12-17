/* ===========================================================================
 * PARADISE · Fotografía del personal (personal_fotografia.html)
 * ===========================================================================
 *
 * La misma pantalla que js/fotografia.js de las modelos, contra
 * `/api/personal/fotografia/…`. Las diferencias:
 *
 *   BLOQUE LIBRE      «Agendar» pide además la MODELO (cualquiera que la
 *                     persona vea) y acepta un estilo del portafolio.
 *   BLOQUE RESERVADO  ficha con la modelo, su celular y las fotos de
 *                     referencia; Programada / Asistió / No Asistió;
 *                     cancelar la sesión.
 *   PORTAFOLIO        «Agendar» lleva a la malla con el estilo elegido.
 *                     Con su descripción y su duración: un show de 1 hora
 *                     ocupa dos bloques, se marca y se cancela entero.
 *   RESUMEN           de una semana (◀ ▶) o de un rango: programadas,
 *                     asistieron, no asistieron y quién agendó a cada
 *                     modelo (`/resumen?desde=&hasta=`).
 *
 *   EDICIÓN / DESCANSO  (2026-12-01) Fotografía, CEO, Gerencia y Programación
 *                     (`puede_bloquear`) apartan bloques libres para «✂️ Edición» o
 *                     «☕ Descanso» (`/bloquear`): nadie más los toma, las modelos
 *                     los ven «Ocupado» y no generan la tarea de subir la sesión.
 *
 * Fotografía, CEO y Gerencia ven y agendan a TODAS las modelos, de Paradise
 * y de Tropic (lo decide la API, `ve_modelo_fotografia`).
 *
 * La malla se vuelve a pedir cada 20 s con la página a la vista.
 */

(function () {
'use strict';

const P = window.Personal;
const escapar = P.escapar;
const avisar = P.avisar;
const $ = (id) => document.getElementById(id);

const CADA_MS = 20000;
const MAX_FOTOS = 4;
const TOPE_BASE64 = 850000;

const estado = {
    vista: 'agenda',
    indice: 0,
    semana: null,
    diaElegido: null,
    estilos: null,
    modelos: null,                 // a quién puede agendar
    pendiente: null,               // {id, nombre, duracion, bloques}: estilo del portafolio
    actualizada: 0,
    cargandoMalla: false,
    resumen: null,                 // lo último que dio /resumen
    yo: null,                      // quien entró (Personal.iniciar): roles y módulos
    resDesde: '', resHasta: '',    // '' = la semana de la malla
};

const pedir = (ruta, metodo, cuerpo) => P.pedir('/api/personal/fotografia' + ruta, metodo, cuerpo);

function claseEstadoSesion(texto) {
    if (texto === 'Asistió') return 'asistio';
    if (texto === 'No Asistió') return 'no-asistio';
    return 'programada';
}

function sedeCorta(sede) { return /TROPIC/i.test(sede || '') ? 'Tropic' : 'Paradise'; }

function capas() { return $('capas-personal'); }

// =======================================================================
// AGENDA
// =======================================================================
async function cargarAgenda(silencioso) {
    if (estado.cargandoMalla) return;
    estado.cargandoMalla = true;
    try {
        const semana = await pedir('/semana?indice=' + estado.indice);
        estado.semana = semana;
        estado.actualizada = Date.now();
        if (!semana.dias.some((d) => d.fecha === estado.diaElegido)) {
            const hoy = semana.dias.find((d) => d.es_hoy);
            estado.diaElegido = (hoy || semana.dias[0]).fecha;
        }
        pintarAgenda();
    } catch (error) {
        if (!silencioso) {
            $('bloques').innerHTML = '<div class="cargando">No se pudo cargar la malla.<br><small>' +
                escapar(error.message) + '</small></div>';
        }
    } finally {
        estado.cargandoMalla = false;
    }
}

function textoSemana(indice) {
    if (indice === 0) return 'Esta semana';
    if (indice === 1) return 'La próxima semana';
    if (indice === -1) return 'La semana pasada';
    return indice > 0 ? 'En ' + indice + ' semanas' : 'Hace ' + (-indice) + ' semanas';
}

function pintarAgenda() {
    pintarPendiente();
    const semana = estado.semana;
    $('sem-rotulo').innerHTML = escapar(semana.etiqueta) +
        '<small>' + textoSemana(semana.indice) + ' · lunes a sábado</small>';
    $('sem-anterior').disabled = semana.indice <= semana.min_indice;
    $('sem-siguiente').disabled = semana.indice >= semana.max_indice;

    $('dias').innerHTML = semana.dias.map((dia) => {
        const libres = dia.bloques.filter((b) => b.estado === 'libre' && !b.pasado).length;
        const sesiones = dia.bloques.some((b) => b.estado === 'reservado');
        const partes = dia.etiqueta.split(' ');
        return '<button class="dia' + (dia.fecha === estado.diaElegido ? ' activo' : '') +
            '" data-fecha="' + dia.fecha + '">' +
            (sesiones ? '<span class="punto"></span>' : '') +
            '<span class="nombre">' + escapar(dia.es_hoy ? 'Hoy' : partes[0]) + '</span>' +
            '<span class="numero">' + escapar((partes[1] || '').split('/')[0]) + '</span>' +
            '<span class="libres">' + libres + ' libres</span></button>';
    }).join('');
    document.querySelectorAll('.dia').forEach((boton) => {
        boton.onclick = () => { estado.diaElegido = boton.dataset.fecha; pintarAgenda(); };
    });

    const dia = semana.dias.find((d) => d.fecha === estado.diaElegido) || semana.dias[0];
    let corteHecho = false;
    $('bloques').innerHTML = dia.bloques.map((bloque) => {
        let corte = '';
        if (!corteHecho && sedeCorta(bloque.sede) === 'Tropic') {
            corteHecho = true;
            corte = '<div class="corte-sede">Desde las 2:00 PM · Sede Tropic <span class="linea"></span></div>';
        }
        const clases = ['bloque', bloque.estado];
        if (bloque.pasado) clases.push('pasado');
        let lado;
        if (bloque.estado === 'reservado') {
            lado = '<div style="text-align:right"><div class="estado">' + escapar(bloque.nombre || 'Reservado') + '</div>' +
                '<div class="asunto">' + (bloque.parte ? escapar(bloque.parte) + ' · ' : '') +
                escapar(bloque.asunto) + '</div></div>' +
                '<span class="chapa ' + claseEstadoSesion(bloque.estado_sesion) + '">' +
                escapar(bloque.estado_sesion) + '</span>';
        } else if (bloque.estado === 'bloqueo') {
            const detalle = bloque.modelo || bloque.nota || '';
            lado = '<div style="text-align:right"><div class="estado">' + escapar(bloque.icono + ' ' + bloque.etiqueta) + '</div>' +
                ((bloque.parte || detalle) ? '<div class="asunto">' + (bloque.parte ? escapar(bloque.parte) + (detalle ? ' · ' : '') : '') +
                    escapar(detalle) + '</div>' : '') + '</div>';
        } else if (bloque.estado === 'ocupado') {
            lado = '<span class="estado">Ocupado</span>';
        } else {
            lado = '<span class="estado">' + (bloque.pasado ? '—' : 'Libre ＋') + '</span>';
        }
        return corte + '<button class="' + clases.join(' ') + '" data-hora="' + bloque.hora_inicio + '">' +
            '<div><div class="hora">' + escapar(bloque.rango.split(' – ')[0]) + '</div>' +
            '<div class="sede">' + escapar(sedeCorta(bloque.sede)) + ' · 30 min</div></div>' +
            '<div class="lado">' + lado + '</div></button>';
    }).join('');

    document.querySelectorAll('.bloque').forEach((boton) => {
        boton.onclick = () => {
            const bloque = dia.bloques.find((b) => b.hora_inicio === boton.dataset.hora);
            if (!bloque) return;
            if (bloque.estado === 'reservado') abrirSesion(dia, bloque);
            else if (bloque.estado === 'bloqueo') abrirBloqueo(dia, bloque);
            else if (bloque.estado === 'libre' && !bloque.pasado) abrirAgendar(dia, bloque);
        };
    });
    pintarActualizada();
}

function pintarActualizada() {
    if (!estado.actualizada) return;
    const segundos = Math.round((Date.now() - estado.actualizada) / 1000);
    $('al-dia').textContent = 'Se actualiza sola · ' + (segundos < 5 ? 'ahora mismo' : 'hace ' + segundos + ' s');
}

function pintarPendiente() {
    const caja = $('pendiente');
    if (!estado.pendiente) { caja.innerHTML = ''; return; }
    const largo = estado.pendiente.bloques > 1
        ? ' Dura ' + escapar(estado.pendiente.duracion) + ': ocupa ' + estado.pendiente.bloques + ' bloques seguidos.'
        : '';
    caja.innerHTML = '<div class="pendiente"><div>Elige un bloque libre para la sesión ' +
        '<b>' + escapar(estado.pendiente.nombre) + '</b>.' + largo + '</div>' +
        '<button id="quitar-pendiente" title="Quitar">✕</button></div>';
    $('quitar-pendiente').onclick = () => { estado.pendiente = null; pintarPendiente(); };
}

// =======================================================================
// HOJAS
// =======================================================================
function cerrarHoja() { capas().innerHTML = ''; }

function abrirHoja(titulo, subtitulo, cuerpo) {
    capas().innerHTML = '<div class="velo" id="velo"></div>' +
        '<div class="hoja"><div class="hoja-cabecera"><div><h3>' + escapar(titulo) + '</h3>' +
            (subtitulo ? '<div class="sub">' + escapar(subtitulo) + '</div>' : '') + '</div>' +
            '<button class="cerrar" id="cerrar-hoja">✕</button></div>' +
        '<div class="hoja-cuerpo">' + cuerpo + '</div></div>';
    $('velo').onclick = cerrarHoja;
    $('cerrar-hoja').onclick = cerrarHoja;
}

async function modelos() {
    if (!estado.modelos) estado.modelos = (await pedir('/modelos')).modelos || [];
    return estado.modelos;
}

/* --- agendar a una modelo en un bloque libre ---------------------------- */
async function abrirAgendar(dia, bloque) {
    const fotos = [];
    let elegida = null;
    const estilo = estado.pendiente;

    // Fotografía (y CEO, Gerencia, Programación) puede apartar el bloque para sí.
    const apartar = (estado.semana.puede_bloquear && !estilo)
        ? '<div class="botones-estado" style="margin:0 0 14px">' + (estado.semana.bloqueos || []).map((b) =>
            '<button data-bloqueo="' + escapar(b.tipo) + '">' + escapar(b.icono + ' ' + b.etiqueta) + '</button>').join('') +
          '</div><div class="nota" style="margin:-8px 0 14px">O aparta este bloque para ti: no lo podrá tomar nadie ' +
          'y las modelos lo verán «Ocupado».</div>'
        : '';

    abrirHoja('Agendar sesión de fotos',
        dia.nombre + ' ' + dia.fecha.slice(8, 10) + '/' + dia.fecha.slice(5, 7) + ' · ' +
        bloque.rango + ' · ' + bloque.sede,
        apartar +
        '<div class="campo"><label>Modelo</label><div id="f-modelos"><div class="cargando"><span class="girando">◌</span></div></div>' +
            '<div class="modelo-elegida" id="f-elegida"></div></div>' +
        (estilo && estilo.bloques > 1
            ? '<div class="nota" style="margin:0 0 12px">⏱ Dura ' + escapar(estilo.duracion) + ': se agendan ' +
              estilo.bloques + ' bloques seguidos desde este.</div>' : '') +
        '<div class="campo"><label>' + (estilo ? 'Sesión del portafolio' : 'Asunto de las fotos') + '</label>' +
            '<textarea id="f-asunto" maxlength="200" placeholder="Ej: Fotos para perfil">' +
            escapar(estilo ? estilo.nombre : '') + '</textarea></div>' +
        '<div class="campo"><label>Fotos de referencia (opcional, hasta ' + MAX_FOTOS + ')</label>' +
            '<div class="miniaturas" id="f-miniaturas"></div></div>' +
        '<button class="boton-principal" id="f-agendar">Agendar</button>');

    const pintarFotos = () => {
        const caja = $('f-miniaturas');
        if (!caja) return;
        caja.innerHTML = fotos.map((f, i) =>
            '<div class="miniatura"><img src="' + f + '" alt="Referencia ' + (i + 1) + '">' +
            '<button data-i="' + i + '" title="Quitar">✕</button></div>').join('') +
            (fotos.length < MAX_FOTOS ? '<button class="adjuntar" id="f-adjuntar"><span>＋</span>Adjuntar</button>' : '');
        caja.querySelectorAll('.miniatura button').forEach((b) => {
            b.onclick = () => { fotos.splice(parseInt(b.dataset.i, 10), 1); pintarFotos(); };
        });
        const adjuntar = $('f-adjuntar');
        if (adjuntar) adjuntar.onclick = () => elegirFotos(fotos, pintarFotos);
    };
    pintarFotos();
    document.querySelectorAll('[data-bloqueo]').forEach((b) => {
        b.onclick = () => abrirApartar(dia, bloque, (estado.semana.bloqueos || []).find((x) => x.tipo === b.dataset.bloqueo));
    });

    $('f-agendar').onclick = async () => {
        if (!elegida) { avisar('Elige la modelo.', 'malo'); return; }
        const asunto = $('f-asunto').value.trim();
        if (!asunto) { avisar('Escribe el asunto de las fotos.', 'malo'); return; }
        const boton = $('f-agendar');
        boton.disabled = true;
        boton.textContent = 'Agendando…';
        try {
            const r = await pedir('/agendar', 'POST', {
                fecha: dia.fecha, hora_inicio: bloque.hora_inicio, cedula: elegida.cedula,
                asunto: asunto, fotos: fotos, portafolio_id: estilo ? estilo.id : '',
            });
            estado.pendiente = null;
            cerrarHoja();
            avisar(r.mensaje || 'Agendada.', 'bueno');
        } catch (error) {
            avisar(error.message, 'malo');
            if (error.codigo === 409) cerrarHoja();
            else { boton.disabled = false; boton.textContent = 'Agendar'; }
        }
        cargarAgenda(true);
    };

    try {
        const lista = await modelos();
        const caja = $('f-modelos');
        if (!caja) return;
        P.selectorModelos(caja, lista, (m) => {
            elegida = m;
            $('f-elegida').textContent = m ? '✓ ' + m.nombre + (m.jornada ? ' · ' + m.jornada : '') : '';
        });
    } catch (error) {
        const caja = $('f-modelos');
        if (caja) caja.innerHTML = '<div class="vacio">' + escapar(error.message) + '</div>';
    }
}

/* --- ✂️ Edición / ☕ Descanso: apartar bloques para el fotógrafo --------- */
function textoMinutos(minutos) {
    const horas = Math.floor(minutos / 60), resto = minutos % 60;
    if (!horas) return resto + ' min';
    const base = horas === 1 ? '1 hora' : horas + ' horas';
    return resto ? horas + ' h ' + resto + ' min' : base;
}

function abrirApartar(dia, bloque, tipo) {
    if (!tipo) return;
    // Cuántos bloques caben desde este hasta el cierre (o hasta el primero tomado).
    const desde = dia.bloques.findIndex((b) => b.hora_inicio === bloque.hora_inicio);
    let caben = 0;
    for (let i = desde; i < dia.bloques.length && dia.bloques[i].estado === 'libre'; i++) caben++;
    caben = Math.max(1, Math.min(caben, estado.semana.max_bloques_bloqueo || 18));
    const opciones = [];
    for (let n = 1; n <= caben; n++) {
        const fin = dia.bloques[desde + n - 1].rango.split(' – ')[1];
        opciones.push('<option value="' + n + '">' + textoMinutos(n * 30) + ' (hasta las ' + escapar(fin) + ')</option>');
    }
    // Leonardo 2026-12-13: en Edición la modelo es OBLIGATORIA (llega al informe del CEO).
    const esEdicion = tipo.tipo === 'edicion';
    let elegida = null;
    abrirHoja(tipo.icono + ' Apartar para ' + tipo.etiqueta,
        dia.nombre + ' ' + dia.fecha.slice(8, 10) + '/' + dia.fecha.slice(5, 7) + ' · desde las ' +
        bloque.rango.split(' – ')[0],
        '<div class="campo"><label>¿Cuánto tiempo?</label><select id="a-bloques">' + opciones.join('') + '</select></div>' +
        (esEdicion ? '<div class="campo"><label>¿De qué modelo es el material? (obligatorio)</label>' +
            '<div id="a-modelos"><div class="cargando"><span class="girando">◌</span></div></div>' +
            '<div class="modelo-elegida" id="a-elegida"></div></div>' : '') +
        '<div class="campo"><label>Nota (opcional, solo la ve el personal)</label>' +
            '<textarea id="a-nota" maxlength="200" placeholder="' + (esEdicion ? 'Ej: retoque de las fotos de perfil' : 'Ej: almuerzo') + '"></textarea></div>' +
        '<div class="nota" style="margin:-4px 0 14px">Nadie podrá agendar en esos bloques; las modelos los verán ' +
            '«Ocupado». No genera la tarea de subir la sesión.</div>' +
        '<button class="boton-principal" id="a-apartar">Apartar</button>');
    $('a-apartar').onclick = async () => {
        if (esEdicion && !elegida) { avisar('Elige la modelo cuyo material vas a editar.', 'malo'); return; }
        const boton = $('a-apartar');
        boton.disabled = true;
        boton.textContent = 'Apartando…';
        try {
            const r = await pedir('/bloquear', 'POST', {
                fecha: dia.fecha, hora_inicio: bloque.hora_inicio, tipo: tipo.tipo,
                bloques: parseInt($('a-bloques').value, 10) || 1, nota: $('a-nota').value.trim(),
                cedula: elegida ? elegida.cedula : '',
            });
            cerrarHoja();
            avisar(r.mensaje || 'Apartado.', 'bueno');
        } catch (error) {
            avisar(error.message, 'malo');
            boton.disabled = false;
            boton.textContent = 'Apartar';
        }
        cargarAgenda(true);
    };
    if (esEdicion) {
        modelos().then((lista) => {
            const caja = $('a-modelos');
            if (!caja) return;
            P.selectorModelos(caja, lista, (m) => {
                elegida = m;
                $('a-elegida').textContent = m ? '✓ ' + m.nombre + (m.jornada ? ' · ' + m.jornada : '') : '';
            });
        }).catch((error) => {
            const caja = $('a-modelos');
            if (caja) caja.innerHTML = '<div class="vacio">' + escapar(error.message) + '</div>';
        });
    }
}

function abrirBloqueo(dia, bloque) {
    const fecha = dia.fecha.slice(8, 10) + '/' + dia.fecha.slice(5, 7);
    abrirHoja(bloque.icono + ' ' + bloque.etiqueta, dia.nombre + ' ' + fecha + ' · ' + (bloque.rango_show || bloque.rango),
        (bloque.parte ? '<div class="fila-dato"><span class="r">Dura</span><span>' + escapar(bloque.duracion) +
            ' · bloque ' + escapar(bloque.parte) + '</span></div>' : '') +
        (bloque.modelo ? '<div class="fila-dato"><span class="r">Modelo</span><span>' + escapar(bloque.modelo) + '</span></div>' : '') +
        (bloque.nota ? '<div class="fila-dato"><span class="r">Nota</span><span>' + escapar(bloque.nota) + '</span></div>' : '') +
        (bloque.creado_por ? '<div class="fila-dato"><span class="r">Apartó</span><span>' + escapar(bloque.creado_por) + '</span></div>' : '') +
        '<div class="nota">Las modelos ven este espacio «Ocupado» y nadie puede agendar en él.</div>' +
        (estado.semana.puede_bloquear && !bloque.pasado
            ? '<button class="boton-peligro" id="b-quitar">Quitar ' + escapar(bloque.etiqueta.toLowerCase()) +
              (bloque.parte ? ' (todos sus bloques)' : '') + '</button>' : ''));
    const quitar = $('b-quitar');
    if (quitar) quitar.onclick = async () => {
        if (!confirm('¿Quitar ' + bloque.etiqueta.toLowerCase() + ' y dejar libre ' +
                     (bloque.parte ? 'todo ese tiempo' : 'el bloque') + '?')) return;
        quitar.disabled = true;
        try {
            const r = await pedir('/liberar', 'POST', { fecha: dia.fecha, hora_inicio: bloque.hora_inicio });
            cerrarHoja();
            avisar(r.mensaje, 'bueno');
        } catch (error) { avisar(error.message, 'malo'); quitar.disabled = false; }
        cargarAgenda(true);
    };
}

/* --- una sesión reservada: ficha, estado, cancelar y chat ---------------- */
/* «💬 Chatear con la modelo» (Leonardo, 2026-12-16): abre su chat en la web
 * del personal. Quien tiene el rol Fotografía le escribe por el canal
 * Fotografía (reglas_personal.canales_para de la API); el resto del personal
 * con chat entra por los canales que ya tenía. */
const CANAL_FOTOGRAFIA = 'fotografia';

function puedeChatear(bloque) {
    const yo = estado.yo || {};
    return !!bloque.cedula && (yo.modulos || []).indexOf('chat') >= 0;
}

function abrirSesion(dia, bloque) {
    const fecha = dia.fecha.slice(8, 10) + '/' + dia.fecha.slice(5, 7);
    abrirHoja(bloque.nombre || 'Sesión de fotos', dia.nombre + ' ' + fecha + ' · ' + (bloque.rango_show || bloque.rango),
        (bloque.parte ? '<div class="fila-dato"><span class="r">Show</span><span>' + escapar(bloque.duracion) +
            ' · bloque ' + escapar(bloque.parte) + ' (el estado y cancelar valen para todo el show)</span></div>' : '') +
        '<div class="fila-dato"><span class="r">Sede</span><span>' + escapar(bloque.sede) + '</span></div>' +
        '<div class="fila-dato"><span class="r">Asunto</span><span>' + escapar(bloque.asunto) + '</span></div>' +
        (bloque.celular ? '<div class="fila-dato"><span class="r">Celular</span><a style="color:#f3d98b" href="tel:' +
            escapar(bloque.celular) + '">' + escapar(bloque.celular) + '</a></div>' : '') +
        (bloque.creado_por ? '<div class="fila-dato"><span class="r">Agendó</span><span>' + escapar(bloque.creado_por) + '</span></div>' : '') +
        '<div class="fila-dato" style="border-bottom:0"><span class="r">Fotos</span><span id="f-refs">' +
            (bloque.referencias ? '<button class="boton-secundario" id="f-ver-refs">🖼️ Ver ' + bloque.referencias +
                ' de referencia</button>' : 'Sin fotos de referencia') + '</span></div>' +
        '<div class="campo" style="margin:12px 0 0"><label>Estado de la sesión</label></div>' +
        '<div class="botones-estado">' + (estado.semana.estados || []).map((e) =>
            '<button data-estado="' + escapar(e) + '" class="' + (e === bloque.estado_sesion ? 'elegido' : '') + '">' +
            escapar(e) + '</button>').join('') + '</div>' +
        '<button class="boton-peligro" id="f-cancelar">Cancelar esta sesión</button>' +
        (puedeChatear(bloque) ? '<a class="boton-principal boton-chat-modelo" href="personal_chat.html?cedula=' +
            encodeURIComponent(bloque.cedula) + '&canal=' + CANAL_FOTOGRAFIA + '">💬 Chatear con la modelo</a>' : ''));

    document.querySelectorAll('.botones-estado button').forEach((b) => {
        b.onclick = async () => {
            if (b.dataset.estado === bloque.estado_sesion) return;
            b.disabled = true;
            try {
                const r = await pedir('/estado', 'POST',
                    { fecha: dia.fecha, hora_inicio: bloque.hora_inicio, estado: b.dataset.estado });
                bloque.estado_sesion = b.dataset.estado;
                document.querySelectorAll('.botones-estado button').forEach((x) =>
                    x.classList.toggle('elegido', x.dataset.estado === bloque.estado_sesion));
                avisar(r.mensaje, 'bueno');
                pintarAgenda();
            } catch (error) { avisar(error.message, 'malo'); }
            b.disabled = false;
        };
    });

    const verRefs = $('f-ver-refs');
    if (verRefs) verRefs.onclick = async () => {
        verRefs.disabled = true;
        try {
            const r = await pedir('/referencias/' + encodeURIComponent(bloque.id));
            const galeria = document.createElement('div');
            galeria.className = 'galeria';
            galeria.style.marginTop = '8px';
            (r.fotos || []).forEach((f) => {
                const img = document.createElement('img');
                img.src = P.aDataUrl(f);
                img.onclick = () => abrirSlider(galeria, img, bloque.nombre || 'Fotos de referencia');
                galeria.appendChild(img);
            });
            $('f-refs').replaceWith(galeria);
        } catch (error) { avisar(error.message, 'malo'); verRefs.disabled = false; }
    };

    $('f-cancelar').onclick = async () => {
        if (!confirm('¿Cancelar la sesión de ' + (bloque.nombre || 'esta modelo') + ' de las ' +
                     (bloque.rango_show || bloque.rango).split(' – ')[0] + '? ' +
                     (bloque.parte ? 'Se liberan todos los bloques del show.' : 'El bloque quedará libre.'))) return;
        const boton = $('f-cancelar');
        boton.disabled = true;
        try {
            const r = await pedir('/liberar', 'POST', { fecha: dia.fecha, hora_inicio: bloque.hora_inicio });
            cerrarHoja();
            avisar(r.mensaje, 'bueno');
        } catch (error) { avisar(error.message, 'malo'); boton.disabled = false; }
        cargarAgenda(true);
    };
}

// =======================================================================
// FOTOS DE REFERENCIA: elegir y comprimir en el teléfono
// =======================================================================
function elegirFotos(fotos, alTerminar) {
    const selector = $('selector-fotos');
    selector.value = '';
    selector.onchange = async () => {
        const archivos = Array.from(selector.files || []).slice(0, MAX_FOTOS - fotos.length);
        if (!archivos.length) return;
        avisar('Preparando ' + archivos.length + ' foto(s)…');
        try {
            const usado = fotos.reduce((t, f) => t + f.length, 0);
            const tope = Math.max(60000, Math.floor((TOPE_BASE64 - usado) / archivos.length));
            for (const archivo of archivos) fotos.push(await P.comprimir(archivo, tope));
        } catch (error) {
            avisar(error.message || 'No se pudo leer una de las fotos.', 'malo');
        }
        alTerminar();
    };
    selector.click();
}

// =======================================================================
// PORTAFOLIO
// =======================================================================
async function cargarPortafolio() {
    try {
        estado.estilos = (await pedir('/portafolio')).estilos || [];
        pintarPortafolio();
    } catch (error) {
        $('estilos').innerHTML = '<div class="cargando">No se pudo cargar el portafolio.<br><small>' +
            escapar(error.message) + '</small></div>';
    }
}

function sinTildes(texto) {
    return String(texto || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
}

function pintarPortafolio() {
    const filtro = sinTildes($('buscador').value.trim());
    const lista = (estado.estilos || []).filter((e) => !filtro ||
        sinTildes(e.nombre_sesion + ' ' + e.descripcion + ' ' + e.requisitos).indexOf(filtro) >= 0);
    if (!lista.length) {
        $('estilos').innerHTML = '<div class="vacio">' + (estado.estilos.length
            ? 'Ninguna sesión coincide con «' + escapar($('buscador').value.trim()) + '».'
            : 'Todavía no hay sesiones en el portafolio.') + '</div>';
        return;
    }
    $('estilos').innerHTML = lista.map((e) =>
        '<button class="estilo" data-id="' + escapar(e.id) + '">' +
            // La primera foto en pequeño (la API la manda ya reducida a 160 px).
            (e.miniatura
                ? '<div class="icono foto"><img alt="" loading="lazy" src="data:image/jpeg;base64,' +
                  escapar(e.miniatura) + '"></div>'
                : '<div class="icono">🎞️</div>') +
            '<div style="min-width:0"><div class="nombre">' + escapar(e.nombre_sesion) + '</div>' +
            '<div class="resumen">' + escapar(e.descripcion || e.requisitos) + '</div>' +
            '<div class="resumen" style="margin-top:4px">⏱ ' + escapar(e.duracion || '30 min') +
                ' · 📷 ' + e.cantidad_fotos + (e.cantidad_fotos === 1 ? ' foto' : ' fotos') + '</div></div>' +
            '<span class="flecha">›</span></button>').join('');
    document.querySelectorAll('.estilo').forEach((boton) => {
        boton.onclick = () => abrirEstilo(estado.estilos.find((e) => e.id === boton.dataset.id));
    });
}

/* Las fotos de un estilo llegan de 6 en 6 (`siguiente`): se van pintando
   según llegan, sin bajar un estilo de muchas fotos de golpe. */
/* Tocar una foto abre el slider (js/slider_fotos.js) con TODAS las fotos de
   la galería, empezando por esa. Se leen al tocar: si siguen llegando tandas,
   entran las que ya están pintadas. */
function abrirSlider(galeria, img, titulo) {
    const todas = Array.from(galeria.querySelectorAll('img'));
    window.SliderFotos.abrir(todas.map((i) => i.src), Math.max(0, todas.indexOf(img)), titulo);
}

async function pintarFotosEstilo(ruta, estilo, galeria, aSrc, abrir) {
    let desde = 0;
    let pintadas = 0;
    galeria.innerHTML = '<div class="vacio" style="grid-column:1/-1"><span class="girando">◌</span> Cargando fotos…</div>';
    try {
        while (desde !== null && desde !== undefined) {
            const datos = await pedir(ruta + encodeURIComponent(estilo.id) + '?desde=' + desde);
            if (!galeria.isConnected) return;          // la cerró antes de que llegaran
            if (!pintadas) galeria.innerHTML = '';
            (datos.fotos || []).forEach((b64) => {
                const img = document.createElement('img');
                img.alt = estilo.nombre_sesion;
                img.loading = 'lazy';
                img.src = aSrc(b64);
                img.onclick = () => abrirSlider(galeria, img, estilo.nombre_sesion);
                galeria.appendChild(img);
                pintadas++;
            });
            desde = datos.siguiente;
        }
        if (!pintadas) galeria.innerHTML = '<div class="vacio" style="grid-column:1/-1">Este estilo no tiene fotos.</div>';
    } catch (error) {
        if (!galeria.isConnected) return;
        if (!pintadas) galeria.innerHTML = '';
        galeria.insertAdjacentHTML('beforeend', '<div class="vacio" style="grid-column:1/-1">' +
            escapar(error.message) + '</div>');
    }
}

function textoBloques(estilo) {
    return estilo.bloques > 1 ? estilo.duracion + ' · ocupa ' + estilo.bloques + ' bloques'
                              : (estilo.duracion || '30 min');
}

function abrirEstilo(estilo) {
    if (!estilo) return;
    abrirHoja(estilo.nombre_sesion, 'Portafolio de fotografía · ⏱ ' + textoBloques(estilo),
        (estilo.descripcion
            ? '<div class="campo" style="margin-bottom:6px"><label>Descripción</label></div>' +
              '<div class="requisitos">' + escapar(estilo.descripcion) + '</div>'
            : '') +
        '<div class="galeria" id="galeria">' + (estilo.cantidad_fotos ? ''
            : '<div class="vacio" style="grid-column:1/-1">Este estilo no tiene fotos.</div>') + '</div>' +
        '<div class="campo" style="margin-bottom:6px"><label>Requisitos</label></div>' +
        '<div class="requisitos">' + escapar(estilo.requisitos || 'Sin requisitos escritos.') + '</div>' +
        '<button class="boton-principal" id="f-agendar-estilo">Agendar a una modelo</button>');

    $('f-agendar-estilo').onclick = () => {
        estado.pendiente = { id: estilo.id, nombre: estilo.nombre_sesion,
                             duracion: estilo.duracion, bloques: estilo.bloques || 1 };
        cerrarHoja();
        cambiarVista('agenda');
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    if (!estilo.cantidad_fotos) return;
    pintarFotosEstilo('/portafolio/', estilo, $('galeria'), P.aDataUrl, P.abrirVisor);
}

// =======================================================================
// RESUMEN
// =======================================================================
function fechaIso(d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

function moverIso(iso, dias) {
    const [a, m, d] = iso.split('-').map(Number);
    return fechaIso(new Date(a, m - 1, d + dias));
}

async function cargarResumen() {
    const caja = $('resumen');
    if (!estado.resumen) caja.innerHTML = '<div class="cargando"><span class="girando">◌</span> Cargando el resumen…</div>';
    try {
        const consulta = estado.resDesde ? '?desde=' + estado.resDesde + '&hasta=' + estado.resHasta : '';
        estado.resumen = await pedir('/resumen' + consulta);
        estado.resDesde = estado.resumen.desde;
        estado.resHasta = estado.resumen.hasta;
        pintarResumen();
    } catch (error) {
        caja.innerHTML = '<div class="cargando">No se pudo cargar el resumen.<br><small>' +
            escapar(error.message) + '</small></div>';
    }
}

function chapaModelo(m) {
    return '<span class="chapa ' + claseEstadoSesion(m.estado) + '" title="' + escapar(m.estado) + '">' +
        escapar(m.modelo) + ' · ' + escapar(m.dia) + '</span>';
}

function tarjetaQuien(titulo, total, modelos) {
    return '<div class="tarjeta quien"><div class="cab"><span>' + titulo + '</span>' +
        '<span class="chapa">' + total + '</span></div>' +
        '<div class="lista">' + modelos.map(chapaModelo).join('') + '</div></div>';
}

function pintarResumen() {
    const r = estado.resumen;
    $('res-rotulo').innerHTML = escapar(r.etiqueta) + '<small>' +
        (r.programadas === 1 ? '1 sesión' : r.programadas + ' sesiones') + '</small>';
    $('res-desde').value = r.desde;
    $('res-hasta').value = r.hasta;

    const extra = [];
    if (r.por_venir) extra.push(r.por_venir + ' por venir');
    if (r.sin_marcar) extra.push(r.sin_marcar + ' ya pasaron sin marcar asistencia');
    if (r.ocultas) extra.push(r.ocultas + ' de modelos que no ves no se cuentan');

    let html = '<div class="cifras">' +
        '<div class="cifra oro"><div class="n">' + r.programadas + '</div><div class="t">Programadas</div></div>' +
        '<div class="cifra verde"><div class="n">' + r.asistieron + '</div><div class="t">Asistieron</div></div>' +
        '<div class="cifra rojo"><div class="n">' + r.no_asistieron + '</div><div class="t">No asistieron</div></div>' +
        '</div>' + (extra.length ? '<div class="cifras-nota">' + escapar(extra.join(' · ')) + '</div>' : '');

    html += '<div class="titulo-seccion">Quién programó <span class="linea"></span></div>';
    if (!r.programadas) html += '<div class="vacio">No hay sesiones en estas fechas.</div>';
    r.personal.forEach((p) => {
        html += tarjetaQuien('<b>' + escapar(p.nombre) + '</b> programó a', p.total, p.modelos);
    });
    if (r.auto.total) {
        html += tarjetaQuien('<b>Auto-programadas</b> · la modelo desde su web', r.auto.total, r.auto.modelos);
    }
    if (r.sin_dato.total) {
        html += tarjetaQuien('<b>Sin dato</b> de quién la agendó', r.sin_dato.total, r.sin_dato.modelos);
    }

    if (r.sesiones.length) {
        html += '<div class="titulo-seccion">Sesiones <span class="linea"></span></div><div class="tarjeta">' +
            r.sesiones.map((s) => {
                const quien = s.agendo_tipo === 'modelo' ? 'Se agendó ella misma'
                    : s.agendo ? 'Agendó ' + s.agendo : 'Sin dato de quién agendó';
                const marco = s.asistencia_por && s.estado !== 'Programada' ? ' · marcó ' + s.asistencia_por : '';
                return '<div class="fila-sesion"><div class="cuando">' + escapar(s.dia) + '<br>' +
                    escapar(s.rango.split(' – ')[0]) + ' · ' + escapar(sedeCorta(s.sede)) + '</div>' +
                    '<div><div>' + escapar(s.modelo) + '</div><div class="quien-s">' + escapar(quien + marco) + '</div></div>' +
                    '<span class="chapa ' + claseEstadoSesion(s.estado) + '">' + escapar(s.estado) + '</span></div>';
            }).join('') + '</div>';
    }
    $('resumen').innerHTML = html;
}

function moverResumen(semanas) {
    if (!estado.resDesde) return;
    // Siempre de lunes a sábado, desde la semana del «desde».
    const [a, m, d] = estado.resDesde.split('-').map(Number);
    const dia = new Date(a, m - 1, d);
    const lunes = moverIso(estado.resDesde, -((dia.getDay() + 6) % 7) + 7 * semanas);
    estado.resDesde = lunes;
    estado.resHasta = moverIso(lunes, 5);
    cargarResumen();
}

// =======================================================================
// PESTAÑAS Y ARRANQUE
// =======================================================================
function cambiarVista(vista) {
    estado.vista = vista;
    $('tab-agenda').classList.toggle('activo', vista === 'agenda');
    $('tab-portafolio').classList.toggle('activo', vista === 'portafolio');
    $('tab-resumen').classList.toggle('activo', vista === 'resumen');
    $('vista-agenda').classList.toggle('oculto', vista !== 'agenda');
    $('vista-portafolio').classList.toggle('oculto', vista !== 'portafolio');
    $('vista-resumen').classList.toggle('oculto', vista !== 'resumen');
    if (vista === 'agenda') {
        if (estado.semana) pintarAgenda();
        cargarAgenda(!!estado.semana);
    } else if (vista === 'resumen') {
        cargarResumen();
    } else if (estado.estilos === null) {
        cargarPortafolio();
    }
}

P.iniciar('fotografia').then((yo) => {
    estado.yo = yo || null;
    $('tab-agenda').onclick = () => cambiarVista('agenda');
    $('tab-portafolio').onclick = () => cambiarVista('portafolio');
    $('tab-resumen').onclick = () => cambiarVista('resumen');
    $('res-anterior').onclick = () => moverResumen(-1);
    $('res-siguiente').onclick = () => moverResumen(1);
    $('res-ver').onclick = () => {
        const desde = $('res-desde').value, hasta = $('res-hasta').value;
        if (!desde && !hasta) { avisar('Elige las fechas.'); return; }
        estado.resDesde = desde || hasta;
        estado.resHasta = hasta || desde;
        cargarResumen();
    };
    $('buscador').oninput = pintarPortafolio;
    $('sem-anterior').onclick = () => { estado.indice--; estado.diaElegido = null; cargarAgenda(); };
    $('sem-siguiente').onclick = () => { estado.indice++; estado.diaElegido = null; cargarAgenda(); };
    document.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape') return;
        const visor = document.querySelector('.visor');
        if (visor) visor.remove(); else cerrarHoja();
    });
    setInterval(() => {
        // No se repinta con una hoja abierta: se perdería lo que están escribiendo.
        if (document.visibilityState === 'visible' && estado.vista === 'agenda' && !capas().innerHTML) cargarAgenda(true);
    }, CADA_MS);
    setInterval(pintarActualizada, 5000);
    cargarAgenda();
});

})();
