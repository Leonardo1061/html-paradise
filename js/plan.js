/* ===========================================================================
 * PARADISE · Plan de trabajo de las modelos (plan.html)
 * ===========================================================================
 *
 * QUÉ HACE ESTE ARCHIVO
 * ---------------------
 * Pinta el plan y manda a la API lo que la modelo toca. Nada más. Las reglas
 * —qué se puede quitar, cuántos minutos hay que reponer, qué duraciones
 * valen— viven en la API (`plan.py`, que usa una copia exacta del archivo de
 * reglas del escritorio). Aquí no se repiten: se repiten los contadores que
 * ella necesita VER mientras elige, pero quien decide es el servidor.
 *
 * DESPUÉS DE CADA CAMBIO SE REPINTA CON LO QUE DEVUELVE LA API
 * -----------------------------------------------------------
 * Cada endpoint devuelve la semana entera tal como quedó en Firestore. Así,
 * si el monitor cambió algo desde su equipo al mismo tiempo, se ve en el
 * acto, y la pantalla nunca enseña algo que no esté guardado.
 *
 * LA SESIÓN
 * ---------
 * El token lo da el login (index.html) y lo guarda en localStorage. La cédula
 * NO viaja al navegador: la API la saca de la sesión. Si el token caduca, se
 * vuelve al login.
 */

(function () {
'use strict';

const API = PARADISE.API_URL;

// ---------------------------------------------------------------- estado
const estado = {
    token: localStorage.getItem('token_sesion') || '',
    nombre: localStorage.getItem('modelo_actual') || '',
    semana: 0,              // 0 esta · 1 la anterior · -1 la próxima
    dia: '',                // «Viernes»
    datos: null,            // la semana que devolvió la API
    catalogo: [],
    duraciones: [15, 30, 45, 60],
    duracionesPorVibra: {}, // el Special Show va de 1 a 6 horas
    reemplazando: null,     // el bloque del monitor que se está sustituyendo
    elegidos: [],           // shows elegidos para ese reemplazo
    vigilando: null,        // temporizador que mira si el monitor cambió algo
    cuenta: null,           // {id, fin, timer} de la cuenta atrás en curso
    sonando: null,          // la alarma que está sonando ahora mismo
    audio: null,            // AudioContext, creado al primer toque de la modelo
    desfase: 0,             // segundos de diferencia entre su reloj y el servidor
    marcados: [],           // ids de shows marcados en la biblioteca, en orden
    anadiendoVarios: false, // mientras se mandan los marcados uno a uno
};

const $ = (id) => document.getElementById(id);
const capas = $('capas');

function escapar(texto) {
    return String(texto == null ? '' : texto)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

// Las duraciones que admite un show de esa vibra (las manda la API).
function duracionesDe(vibra) {
    return estado.duracionesPorVibra[vibra] || estado.duraciones;
}

function textoMinutos(total) {
    const horas = Math.floor((total || 0) / 60), resto = (total || 0) % 60;
    if (horas && resto) return horas + ' h ' + resto + ' min';
    if (horas) return horas + ' h';
    return resto + ' min';
}

// ---------------------------------------------------------------- avisos
let avisoActual = null;
function avisar(mensaje, tipo) {
    if (avisoActual) avisoActual.remove();
    const caja = document.createElement('div');
    caja.className = 'aviso ' + (tipo || '');
    caja.textContent = mensaje;
    document.body.appendChild(caja);
    avisoActual = caja;
    setTimeout(() => { if (caja === avisoActual) { caja.remove(); avisoActual = null; } },
              tipo === 'malo' ? 6000 : 3200);
}

// ---------------------------------------------------------------- la API
async function pedir(ruta, metodo, cuerpo) {
    const respuesta = await fetch(API + ruta, {
        method: metodo || 'GET',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer ' + estado.token,
        },
        cache: 'no-store',
        body: cuerpo ? JSON.stringify(cuerpo) : undefined,
    });

    if (respuesta.status === 401) {
        PARADISE.olvidar('token_sesion');
        avisar('Tu sesión caducó. Entra otra vez.', 'malo');
        setTimeout(() => { window.location.href = PARADISE.URL_LOGIN; }, 1500);
        throw new Error('sesión caducada');
    }

    let datos = {};
    try { datos = await respuesta.json(); } catch (e) { datos = {}; }
    if (!respuesta.ok) throw new Error(datos.detail || 'No se pudo completar la acción.');
    return datos;
}

/* Envoltorio de las acciones: manda, repinta y enseña el error si lo hay.
   Los mensajes de la API están escritos para la modelo: se enseñan tal cual. */
async function accion(ruta, cuerpo, bien) {
    try {
        estado.datos = await pedir(ruta, 'POST', Object.assign({ semana: estado.semana }, cuerpo));
        pintar();
        if (bien) avisar(bien, 'bueno');
    } catch (error) {
        avisar(error.message, 'malo');
    }
}

// =======================================================================
// CARGA
// =======================================================================
async function cargar() {
    if (!estado.token) {
        avisar('Entra con tu nombre y tu contraseña para ver tu plan.', 'malo');
        setTimeout(() => { window.location.href = PARADISE.URL_LOGIN; }, 1500);
        return;
    }
    try {
        const [semana, catalogo] = await Promise.all([
            pedir('/api/plan/semana?indice=' + estado.semana),
            pedir('/api/plan/catalogo'),
        ]);
        estado.datos = semana;
        estado.catalogo = catalogo.shows || [];
        estado.duraciones = catalogo.duraciones || estado.duraciones;
        estado.duracionesPorVibra = catalogo.duraciones_por_vibra || {};
        cargarCaratulas();
        if (!estado.dia) estado.dia = semana.hoy || (semana.dias[0] || {}).dia;
        $('cargando').classList.add('oculto');
        $('dia').classList.remove('oculto');
        pintar();
        if (revisarAlMonitor(true)) {
            avisar('Tu monitor cambió tu plan desde la última vez que entraste.', 'malo');
        }
        vigilar();
    } catch (error) {
        $('cargando').innerHTML = 'No se pudo cargar tu plan.<br><small>' +
            escapar(error.message) + '</small>';
    }
}

// =======================================================================
// LO QUE HIZO EL MONITOR
// =======================================================================
/* El plan lo escriben dos personas desde dos equipos. Esto compara lo que
 * puso el monitor con lo que había la última vez que ella entró, y se lo
 * dice: en el escritorio lo ve al momento porque hay un listener abierto;
 * aquí se mira al entrar y cada dos minutos, que para un turno sobra y no
 * convierte la página en una lectura constante de la base. */
function firmaDelMonitor() {
    const trozos = [];
    (estado.datos.dias || []).forEach((dia) => {
        (dia.bloques || []).forEach((bloque) => {
            if (bloque.es_del_monitor) {
                trozos.push(dia.dia + '|' + bloque.id + '|' + bloque.duracion + '|' + bloque.estado);
            }
        });
    });
    return trozos.join('~');
}

function revisarAlMonitor(guardarSiempre) {
    const clave = 'plan_monitor_' + (estado.datos.semana_inicio || '');
    const ahora = firmaDelMonitor();
    let anterior = null;
    try { anterior = localStorage.getItem(clave); } catch (e) { anterior = null; }

    const cambio = anterior !== null && anterior !== ahora;
    if (guardarSiempre || cambio) {
        try { localStorage.setItem(clave, ahora); } catch (e) { /* sin storage, no pasa nada */ }
    }
    return cambio;
}

function vigilar() {
    if (estado.vigilando) return;
    estado.vigilando = setInterval(async () => {
        // Ni con la pestaña en segundo plano ni con una hoja abierta: no se
        // le repinta el plan por debajo mientras está eligiendo un show.
        if (document.visibilityState !== 'visible') return;
        if (capas.innerHTML || estado.sonando) return;
        try {
            const fresca = await pedir('/api/plan/semana?indice=' + estado.semana);
            const antes = JSON.stringify(estado.datos.dias);
            estado.datos = fresca;
            if (JSON.stringify(fresca.dias) !== antes) pintar();
            if (revisarAlMonitor(false)) {
                avisar('Tu monitor acaba de cambiar tu plan. Ya lo tienes actualizado.', 'malo');
            }
        } catch (error) { /* un fallo de red no tiene que molestarla */ }
    }, 120000);
}

async function cambiarSemana(indice) {
    estado.semana = indice;
    $('cargando').classList.remove('oculto');
    $('dia').classList.add('oculto');
    $('biblioteca').classList.add('oculto');
    try {
        estado.datos = await pedir('/api/plan/semana?indice=' + indice);
        // Al cambiar de semana se mantiene el día elegido; si es la semana en
        // curso, se vuelve a hoy, que es lo que ella quiere ver.
        if (indice === 0 && estado.datos.hoy) estado.dia = estado.datos.hoy;
        $('cargando').classList.add('oculto');
        $('dia').classList.remove('oculto');
        pintar();
    } catch (error) {
        avisar(error.message, 'malo');
    }
}

// =======================================================================
// PINTAR
// =======================================================================
function diaActual() {
    return (estado.datos.dias || []).find((d) => d.dia === estado.dia) ||
           (estado.datos.dias || [])[0];
}

function esHoy(nombreDia) {
    const dia = (estado.datos.dias || []).find((d) => d.dia === nombreDia);
    return dia ? !!dia.es_hoy : nombreDia === estado.datos.hoy;
}

function textoAnadido(nombreShow) {
    return nombreShow + ' añadido a ' +
        (esHoy(estado.dia) ? 'tu turno de hoy' : 'tu ' + estado.dia.toLowerCase()) + '.';
}

function pintar() {
    pintarCabecera();
    pintarDias();
    pintarDia();
    pintarBiblioteca();
}

function pintarCabecera() {
    $('quien').textContent = estado.nombre || '';
    const titulos = { 0: 'Esta semana', 1: 'Semana anterior', '-1': 'Próxima semana' };
    $('semana-titulo').textContent = titulos[estado.semana] || 'Semana';
    $('semana-rango').textContent = estado.datos.etiqueta || '';
    // Hacia atrás, el historial; hacia delante, solo la próxima: más allá no
    // hay nada que programar todavía.
    $('semana-atras').disabled = estado.semana >= 4;
    $('semana-adelante').disabled = estado.semana <= -1;
}

function pintarDias() {
    const contenedor = $('dias');
    contenedor.innerHTML = '';
    (estado.datos.dias || []).forEach((dia) => {
        const boton = document.createElement('button');
        boton.className = 'dia' +
            (dia.dia === estado.dia ? ' activo' : '') +
            (dia.es_hoy ? ' hoy' : '') +
            (dia.resumen.bloques ? ' lleno' : '');
        boton.innerHTML = '<div class="letra">' + escapar(dia.inicial) + '</div>' +
                          '<div class="numero">' + dia.dia_mes + '</div>';
        boton.onclick = () => { estado.dia = dia.dia; pintar(); };
        contenedor.appendChild(boton);
    });
}

function pintarDia() {
    const dia = diaActual();
    const caja = $('dia');
    if (!dia) { caja.innerHTML = ''; return; }

    const resumen = dia.resumen;
    const partes = [];
    partes.push('<div class="titulo-dia"><div>' +
        '<h2>Turno: ' + escapar(dia.dia) + ' ' + dia.dia_mes + '</h2>' +
        '<div class="resumen">' +
            (resumen.bloques ? resumen.bloques + ' bloques · ' + resumen.texto_minutos +
                (resumen.pendientes ? ' · faltan ' + resumen.texto_pendientes : ' · todo hecho')
             : 'Sin shows programados todavía') +
        '</div></div>' +
        botonEmpezarTurno(dia) +
        '</div>');

    const bloques = dia.bloques || [];
    // Día vacío (2026-12-09, Leonardo): sin el «+ Añadir el primero» ni la
    // sugerencia; los shows se eligen en la biblioteca de abajo.
    if (bloques.length) {
        bloques.forEach((bloque) => {
            partes.push(bloque.id === dia.id_actual ? tarjetaEnVivo(bloque)
                                                    : tarjetaBloque(bloque));
        });
        partes.push('<button class="hueco" id="btn-hueco">+ Añadir otro show al turno</button>');
    }

    caja.innerHTML = partes.join('');
    conectarDia(dia);
}

/* --- tarjeta pequeña (modo planeación) ------------------------------- */
function tarjetaBloque(bloque) {
    const clases = ['bloque', bloque.vibra];
    if (bloque.estado === 'completado' || bloque.estado === 'saltado') clases.push('hecho');
    if (bloque.estado === 'reemplazado') clases.push('reemplazado');

    const etiquetas = [];
    etiquetas.push('<span class="chip ' + bloque.vibra + '">' + escapar(bloque.etiqueta_vibra) + '</span>');
    etiquetas.push('<span class="chip">' + textoMinutos(bloque.duracion) + '</span>');
    if (bloque.es_del_monitor) etiquetas.push('<span class="chip monitor">De tu monitor</span>');
    if (bloque.reemplaza) etiquetas.push('<span class="chip mia">Lo pusiste tú</span>');
    if (bloque.estado === 'completado') etiquetas.push('<span class="chip">✓ Hecho</span>');
    if (bloque.estado === 'saltado') etiquetas.push('<span class="chip">Saltado</span>');
    if (bloque.estado === 'reemplazado') etiquetas.push('<span class="chip">Lo cambiaste</span>');

    const acciones = bloque.abierto ? (
        '<div class="acciones">' +
        '<button class="mini" data-mover="-1" data-id="' + bloque.id + '" title="Subir">▲</button>' +
        '<button class="mini" data-mover="1"  data-id="' + bloque.id + '" title="Bajar">▼</button>' +
        '<button class="mini" data-quitar="' + bloque.id + '" title="Quitar">✕</button>' +
        '</div>') : '';

    return '<div class="' + clases.join(' ') + '">' +
        '<div class="icono-tile">' + escapar(bloque.icono) + '</div>' +
        '<div class="texto" data-ficha="' + bloque.id_show + '" data-bloque="' + bloque.id + '">' +
            '<div class="nombre">' + escapar(bloque.nombre_show) + '</div>' +
            '<div class="meta">' + etiquetas.join('') + '</div>' +
        '</div>' + acciones + '</div>';
}

/* --- tarjeta grande «En vivo» ---------------------------------------- */
function tarjetaEnVivo(bloque) {
    const show = estado.catalogo.find((s) => s.id === bloque.id_show) || {};
    const tipo = show.tipo_tarjeta || 'pasos';
    const cuerpo = [];

    if (tipo === 'mindset') {
        if (show.tema_habitacion) cuerpo.push('<div class="frase">"' + escapar(show.tema_habitacion) + '"</div>');
        if (show.mindset) cuerpo.push('<div class="mindset"><b>Actitud:</b> ' + escapar(show.mindset) + '</div>');
    } else if (tipo === 'goals') {
        cuerpo.push('<div class="goals">' + (show.goals || []).map((goal) =>
            '<div class="goal"><span class="accion">' + escapar(goal.accion) + '</span>' +
            '<span class="precio">🪙 ' + goal.tokens + '</span></div>').join('') + '</div>');
    }

    if ((show.pasos || []).length) {
        const hechos = bloque.pasos_hechos || [];
        cuerpo.push('<ul class="pasos">' + show.pasos.map((paso, i) =>
            '<li class="paso' + (hechos.indexOf(i) >= 0 ? ' hecho' : '') + '">' +
            '<button class="marca" data-paso="' + i + '" data-id="' + bloque.id + '" ' +
                    'data-hecho="' + (hechos.indexOf(i) >= 0 ? '1' : '0') + '">' +
                (hechos.indexOf(i) >= 0 ? '✓' : '') + '</button>' +
            '<span>' + escapar(paso) + '</span></li>').join('') + '</ul>');
    }

    if (tipo !== 'mindset' && show.mindset) {
        cuerpo.push('<div class="mindset"><b>Mindset:</b> ' + escapar(show.mindset) + '</div>');
    }
    if (show.playlist) {
        cuerpo.push('<div class="mindset">🎵 ' + escapar(show.playlist) + '</div>');
    }

    // La cuenta atrás solo tiene sentido con el show corriendo.
    if (bloque.en_curso && bloque.fin_previsto) {
        cuerpo.push('<div class="cuenta" id="cuenta">' +
            '<div class="reloj"><div class="tiempo" id="tiempo">--:--</div>' +
            '<div class="de">de ' + textoMinutos(bloque.duracion) + '</div></div>' +
            '<div class="riel"><div class="avance" id="avance"></div></div></div>');
    }

    const botones = bloque.en_curso
        ? '<button class="boton-saltar" data-detener="' + bloque.id + '" title="Volver a pendiente">⏸</button>' +
          '<button class="boton-saltar" data-estado="saltado" data-id="' + bloque.id + '">⏭ Saltar</button>' +
          '<button class="boton-principal" style="flex:1" data-estado="completado" data-id="' + bloque.id + '">Completado ✓</button>'
        : '<button class="boton-saltar" data-estado="saltado" data-id="' + bloque.id + '">⏭ Saltar</button>' +
          '<button class="boton-principal" style="flex:1" data-empezar="' + bloque.id + '">▶ Empezar este show</button>';

    return '<div class="envivo ' + bloque.vibra + '">' +
        '<div class="ahora">' + (bloque.en_curso ? '● En vivo ahora' : 'Lo siguiente en tu turno') + '</div>' +
        '<div class="encabezado">' +
            '<div class="icono-tile">' + escapar(bloque.icono) + '</div>' +
            '<div style="flex:1"><h3>' + escapar(bloque.nombre_show) + '</h3>' +
                '<div class="meta" style="margin-top:6px">' +
                '<span class="chip ' + bloque.vibra + '">' + escapar(bloque.etiqueta_vibra) + '</span>' +
                '<span class="chip">' + textoMinutos(bloque.duracion) + '</span>' +
                (bloque.es_del_monitor ? '<span class="chip monitor">De tu monitor</span>' : '') +
                (show.personalizado ? '<span class="chip mia">✏️ Mi versión</span>' : '') +
                '</div></div>' +
            '<button class="mini" data-ficha="' + bloque.id_show + '" title="Ver ficha">⋯</button>' +
        '</div>' +
        cuerpo.join('') +
        '<div class="botones">' + botones + '</div>' +
        '</div>';
}

/* «▶ Empezar» junto al título del turno (Leonardo, 2026-12-10): con el plan ya
 * cuadrado —a mano o por Nohe-IA— arranca el siguiente show pendiente, igual que
 * «▶ Empezar este show» de la tarjeta (usa el mismo data-empezar). Si ya hay un
 * show corriendo o no queda nada pendiente, no sale. */
function botonEmpezarTurno(dia) {
    const actual = (dia.bloques || []).find((b) => b.id === dia.id_actual);
    if (!actual || actual.en_curso || !dia.resumen.pendientes) return '';
    return '<div class="derecha"><button class="boton-principal" data-empezar="' + actual.id +
           '" title="Empieza tu siguiente show: ' + escapar(actual.nombre_show) + '">▶ Empezar</button></div>';
}

/* --- enganchar los clics del día ------------------------------------- */
function conectarDia(dia) {
    const caja = $('dia');

    // Los «+ Añadir» del turno bajan a la biblioteca, que ya está en la página.
    const anadir = $('btn-anadir'); if (anadir) anadir.onclick = irABiblioteca;
    const vacio = $('btn-vacio');   if (vacio)  vacio.onclick  = irABiblioteca;
    const hueco = $('btn-hueco');   if (hueco)  hueco.onclick  = irABiblioteca;

    caja.querySelectorAll('[data-mover]').forEach((boton) => {
        boton.onclick = () => accion('/api/plan/mover', {
            dia: dia.dia, id: boton.dataset.id,
            desplazamiento: parseInt(boton.dataset.mover, 10),
        });
    });

    caja.querySelectorAll('[data-quitar]').forEach((boton) => {
        boton.onclick = () => quitar(dia, boton.dataset.quitar);
    });

    caja.querySelectorAll('[data-empezar]').forEach((boton) => {
        boton.onclick = () => {
            // Este toque es el que le da permiso al navegador para sonar luego.
            prepararSonido();
            activarAvisos();
            accion('/api/plan/empezar', { dia: dia.dia, id: boton.dataset.empezar },
                   'Empieza la cuenta atrás. Te aviso cuando se acabe.')
                .then(() => {
                    // Desde el botón del título, baja a la tarjeta del show que arrancó.
                    const tarjeta = caja.querySelector('.envivo');
                    if (tarjeta) tarjeta.scrollIntoView({ behavior: 'smooth', block: 'start' });
                });
        };
    });
    caja.querySelectorAll('[data-detener]').forEach((boton) => {
        boton.onclick = () => accion('/api/plan/detener', { dia: dia.dia, id: boton.dataset.detener });
    });
    caja.querySelectorAll('[data-estado]').forEach((boton) => {
        boton.onclick = () => accion('/api/plan/estado',
            { dia: dia.dia, id: boton.dataset.id, estado: boton.dataset.estado });
    });
    caja.querySelectorAll('[data-paso]').forEach((boton) => {
        boton.onclick = () => accion('/api/plan/paso', {
            dia: dia.dia, id: boton.dataset.id,
            indice: parseInt(boton.dataset.paso, 10),
            hecho: boton.dataset.hecho !== '1',
        });
    });
    caja.querySelectorAll('[data-ficha]').forEach((elemento) => {
        elemento.onclick = () => {
            const show = estado.catalogo.find((s) => s.id === elemento.dataset.ficha);
            if (show) abrirFicha(show, elemento.dataset.bloque || '');
            else avisar('Ese show ya no está en el catálogo del estudio.', 'malo');
        };
    });


    const corriendo = (dia.bloques || []).find((b) => b.en_curso && b.fin_previsto);
    if (corriendo) arrancarCuenta(corriendo);
    else pararCuenta();
}

// =======================================================================
// LA CUENTA ATRÁS
// =======================================================================
/* El final del show lo manda la API (`fin_previsto`, en segundos UTC), no el
 * reloj del teléfono: así la cuenta sobrevive a que se bloquee la pantalla,
 * se recargue la página o entre desde otro aparato. Lo único que se calcula
 * aquí es cuánto falta, corrigiendo la diferencia entre su reloj y el del
 * servidor. */
function ahoraServidor() {
    return Math.floor(Date.now() / 1000) + estado.desfase;
}

function arrancarCuenta(bloque) {
    // Ya está corriendo la de este mismo bloque: no se reinicia.
    if (estado.cuenta && estado.cuenta.id === bloque.id &&
        estado.cuenta.fin === bloque.fin_previsto) { latido(); return; }

    pararCuenta();
    if (bloque.ahora) estado.desfase = bloque.ahora - Math.floor(Date.now() / 1000);
    estado.cuenta = {
        id: bloque.id,
        fin: bloque.fin_previsto,
        total: Math.max(1, bloque.duracion * 60),
        nombre: bloque.nombre_show,
        dia: diaActual().dia,
        timer: setInterval(latido, 1000),
    };
    latido();
}

function pararCuenta() {
    if (estado.cuenta) clearInterval(estado.cuenta.timer);
    estado.cuenta = null;
}

function latido() {
    const cuenta = estado.cuenta;
    const caja = $('cuenta');
    if (!cuenta || !caja) return;

    const restante = cuenta.fin - ahoraServidor();
    const pasado = Math.min(1, Math.max(0, (cuenta.total - restante) / cuenta.total));

    if (restante <= 0) {
        $('tiempo').textContent = '00:00';
        $('avance').style.width = '100%';
        caja.classList.add('ultimo');
        pararCuenta();
        sonarAlarma(cuenta);
        return;
    }

    const minutos = Math.floor(restante / 60), segundos = restante % 60;
    $('tiempo').textContent = minutos + ':' + (segundos < 10 ? '0' : '') + segundos;
    $('avance').style.width = (pasado * 100).toFixed(1) + '%';
    caja.classList.toggle('ultimo', restante <= 60);

    // Un aviso suave un minuto antes, para que vaya cerrando el show.
    if (restante === 60) {
        pitar(1);
        avisar('Te queda 1 minuto de «' + cuenta.nombre + '». Ve cerrando.', 'malo');
    }
}

// =======================================================================
// LA ALARMA
// =======================================================================
/* Suena, vibra y, si dio permiso, manda una notificación del teléfono. El
 * sonido se genera con el propio navegador (un par de pitidos), así que no
 * hay ningún archivo que cargar ni que se pueda quedar a medias con mala
 * señal. Eso sí: el navegador solo deja sonar si antes hubo un toque de la
 * persona, y por eso el AudioContext se crea cuando ella pulsa «Empezar». */
function prepararSonido() {
    try {
        const Motor = window.AudioContext || window.webkitAudioContext;
        if (!Motor) return;
        if (!estado.audio) estado.audio = new Motor();
        if (estado.audio.state === 'suspended') estado.audio.resume();
    } catch (error) { /* sin audio, quedan la vibración y el aviso en pantalla */ }

    // El permiso de notificaciones se pide aquí, con el gesto de empezar, que
    // es cuando se entiende para qué sirve.
    try {
        if ('Notification' in window && Notification.permission === 'default') {
            Notification.requestPermission();
        }
    } catch (error) { /* da igual */ }
}

/* El aviso que llega CON LA APLICACIÓN CERRADA. La alarma de arriba solo
 * suena con la página delante; en cuanto bloquea el teléfono, el navegador
 * congela la página. Esto lo manda el servidor al teléfono (ver js/push.js y
 * push.py), así que suena igual aunque haya cerrado todo.
 *
 * Se pide al empezar un show, que es cuando se entiende para qué sirve, y
 * solo una vez: si ya está suscrita, no se le vuelve a preguntar nada. */
async function activarAvisos() {
    if (!window.PARADISE_PUSH) return;
    // Si las desactivó en Ajustes, se respeta: solo suena con la página abierta.
    if (PARADISE_PUSH.apagadas && PARADISE_PUSH.apagadas()) return;
    try {
        const ya = await PARADISE_PUSH.estaActivo();
        const listo = await PARADISE_PUSH.activar(estado.token);
        if (listo && !ya) {
            avisar('Listo: te avisaré aunque cierres la aplicación.', 'bueno');
        } else if (!listo && Notification.permission === 'denied') {
            avisar('Tienes bloqueadas las notificaciones: solo te avisaré con ' +
                   'la página abierta. Puedes permitirlas desde los ajustes del navegador.', 'malo');
        }
    } catch (error) { /* los avisos son un extra: nunca cortan el turno */ }
}

function pitar(veces) {
    const audio = estado.audio;
    if (!audio) return;
    for (let i = 0; i < (veces || 1); i++) {
        const cuando = audio.currentTime + i * 0.42;
        const onda = audio.createOscillator();
        const volumen = audio.createGain();
        onda.type = 'sine';
        onda.frequency.setValueAtTime(880, cuando);
        onda.frequency.setValueAtTime(660, cuando + 0.16);
        volumen.gain.setValueAtTime(0.0001, cuando);
        volumen.gain.exponentialRampToValueAtTime(0.35, cuando + 0.03);
        volumen.gain.exponentialRampToValueAtTime(0.0001, cuando + 0.33);
        onda.connect(volumen).connect(audio.destination);
        onda.start(cuando);
        onda.stop(cuando + 0.35);
    }
}

function vibrar() {
    try { if (navigator.vibrate) navigator.vibrate([400, 180, 400, 180, 600]); }
    catch (error) { /* en un ordenador no vibra nada */ }
}

function sonarAlarma(cuenta) {
    if (estado.sonando) return;

    const dia = diaActual();
    const bloques = dia.bloques || [];
    const posicion = bloques.findIndex((b) => b.id === cuenta.id);
    const siguiente = bloques.slice(posicion + 1).find((b) => b.abierto);

    // Suena hasta que ella lo toque, con un tope: si dejó el teléfono lejos,
    // no se queda pitando el resto del turno.
    pitar(3); vibrar();
    let vueltas = 0;
    estado.sonando = setInterval(() => {
        vueltas += 1;
        if (vueltas > 9) { callarAlarma(); return; }
        pitar(3); vibrar();
    }, 4000);

    try {
        if ('Notification' in window && Notification.permission === 'granted') {
            new Notification('Se acabó «' + cuenta.nombre + '»', {
                body: siguiente ? 'Sigue: ' + siguiente.nombre_show + ' · ' +
                                  textoMinutos(siguiente.duracion)
                                : 'Era tu último show programado.',
                tag: 'paradise-plan',
            });
        }
    } catch (error) { /* sin notificación, queda la pantalla */ }

    capas.innerHTML = '<div class="centrado" id="velo-alarma"><div class="alarma">' +
        '<div class="campana">🔔</div>' +
        '<h3>Se acabó el tiempo</h3>' +
        '<p>Se cumplieron ' + textoMinutos(Math.round(cuenta.total / 60)) + ' de <b>' +
            escapar(cuenta.nombre) + '</b>.</p>' +
        (siguiente
            ? '<div class="proximo"><div class="icono-tile">' + escapar(siguiente.icono) + '</div>' +
              '<div><div class="rotulo">Ahora sigue</div><div class="nombre">' +
              escapar(siguiente.nombre_show) + ' · ' + textoMinutos(siguiente.duracion) + '</div></div></div>' +
              '<button class="boton-principal ancho" id="a-siguiente">Listo · empezar el siguiente</button>'
            : '<div class="proximo"><div class="icono-tile">🏁</div><div>' +
              '<div class="rotulo">No queda nada pendiente</div>' +
              '<div class="nombre">Era tu último show de hoy</div></div></div>') +
        '<button class="boton-saltar" style="width:100%;margin-top:8px" id="a-completar">' +
            'Marcar como completado</button>' +
        '<button class="boton-saltar" style="width:100%;margin-top:8px;border:0" id="a-cerrar">' +
            'Todavía no he terminado</button>' +
        '</div></div>';

    const completar = async (encadenar) => {
        callarAlarma();
        cerrarHoja();
        await accion('/api/plan/estado',
                     { dia: cuenta.dia, id: cuenta.id, estado: 'completado' });
        if (encadenar && siguiente) {
            prepararSonido();
            await accion('/api/plan/empezar', { dia: cuenta.dia, id: siguiente.id },
                         'Empieza ' + siguiente.nombre_show + '.');
        }
    };

    const btnSiguiente = $('a-siguiente');
    if (btnSiguiente) btnSiguiente.onclick = () => completar(true);
    $('a-completar').onclick = () => completar(false);
    $('a-cerrar').onclick = () => { callarAlarma(); cerrarHoja(); };
}

function callarAlarma() {
    if (estado.sonando) clearInterval(estado.sonando);
    estado.sonando = null;
    try { if (navigator.vibrate) navigator.vibrate(0); } catch (error) { /* nada */ }
}

/* Cuando el día está vacío, la API propone el siguiente show (misma regla
   que el escritorio: rota Soft → Mid → High y evita lo recién hecho). */
async function sugerir(dia) {
    try {
        const respuesta = await pedir('/api/plan/sugerencia?dia=' +
            encodeURIComponent(dia.dia) + '&semana=' + estado.semana);
        const caja = $('sugerencia');
        if (!caja || !respuesta.show) return;
        const show = respuesta.show;
        caja.innerHTML = '<div class="aviso-minutos">Te propongo empezar con ' +
            escapar(show.icono) + ' <b>' + escapar(show.nombre) + '</b> (' +
            escapar(show.etiqueta_vibra) + ', ' + textoMinutos(show.duracion_sugerida) + ').</div>' +
            '<button class="boton-icono" id="btn-sugerido">Añadirlo al turno</button>';
        $('btn-sugerido').onclick = () => accion('/api/plan/agregar',
            { dia: dia.dia, id_show: show.id }, show.nombre + ' añadido.');
    } catch (error) { /* la sugerencia es un extra: si falla, no se dice nada */ }
}

// =======================================================================
// QUITAR / REEMPLAZAR
// =======================================================================
function quitar(dia, idBloque) {
    const bloque = (dia.bloques || []).find((b) => b.id === idBloque);
    if (!bloque) return;

    // Un bloque del monitor no se quita: se REEMPLAZA por otros que sumen al
    // menos sus minutos. La API lo impide igual; aquí se le ofrece el camino
    // bueno en vez de un error.
    if (bloque.es_del_monitor) {
        estado.reemplazando = bloque;
        estado.elegidos = [];
        abrirCatalogo();
        return;
    }
    accion('/api/plan/quitar', { dia: dia.dia, id: idBloque });
}


// =======================================================================
// BIBLIOTECA DE SHOWS (2026-12-09)
// =======================================================================
/* Debajo del turno, siempre a la vista: tarjetas de 3 en 3 como la SexShop.
 *   - «Añadir» mete ese show en el día elegido con su duración sugerida.
 *   - «Ver» abre la ficha de siempre (pasos, goals, fotos, duración).
 *   - El círculo de la esquina lo marca; con uno o más marcados aparece la
 *     barra de abajo, que los añade todos en el orden en que se marcaron.
 * El buscador mira SOLO el nombre, sin tildes ni mayúsculas. Los filtros son
 * los mismos de la hoja del catálogo (que sigue para los reemplazos). La
 * biblioteca se monta una vez: repintar el día no borra lo que ella escribió
 * ni lo que marcó. */
const bib = { texto: '', clave: 'todos', montada: false };

/* Carátulas (2026-12-09): la foto que el monitor pone en la Admin («+ Añadir
 * carátula»). El catálogo trae solo su id; la imagen se pide aparte, de una
 * vez (/api/plan/caratulas), y se guarda en el teléfono por id: una carátula
 * no cambia nunca (al cambiarla en la Admin nace otra con otro id). */
const caratulas = {};
const PREFIJO_CARATULA = 'pdz_car_';

function caratulaGuardada(id) {
    if (caratulas[id]) return caratulas[id];
    try {
        const dato = localStorage.getItem(PREFIJO_CARATULA + id);
        if (dato) caratulas[id] = dato;
    } catch (e) { /* sin almacenamiento */ }
    return caratulas[id] || '';
}

async function cargarCaratulas() {
    const ids = [...new Set(estado.catalogo.map((s) => s.caratula).filter(Boolean))];
    const faltan = ids.filter((id) => !caratulaGuardada(id));
    // Las que ya no usa ningún show se borran del teléfono.
    try {
        Object.keys(localStorage).forEach((clave) => {
            if (clave.startsWith(PREFIJO_CARATULA) && ids.indexOf(clave.slice(PREFIJO_CARATULA.length)) < 0) {
                localStorage.removeItem(clave);
            }
        });
    } catch (e) { /* sin almacenamiento */ }
    if (!faltan.length) return;
    for (let i = 0; i < faltan.length; i += 40) {
        try {
            const respuesta = await pedir('/api/plan/caratulas?ids=' + faltan.slice(i, i + 40).join(','));
            Object.entries(respuesta.caratulas || {}).forEach(([id, dato]) => {
                const url = dato.startsWith('data:') ? dato : 'data:image/jpeg;base64,' + dato;
                caratulas[id] = url;
                try { localStorage.setItem(PREFIJO_CARATULA + id, url); } catch (e) { /* lleno: solo en memoria */ }
            });
        } catch (error) { /* la carátula es un extra: queda el icono */ }
    }
    pintarTarjetas();
}
const FILTROS_BIB = [
    ['todos', 'Todos'], ['soft', '❄ Soft'], ['mid', '👗 Mid'], ['high', '🔥 High'],
    ['special', '⭐ Special'], ['tokens', '🪙 + Tokens'], ['cortos', '🕐 Cortos'],
];
const ORDEN_VIBRAS = { special: 0, high: 1, mid: 2, soft: 3 };
const sinTildes = (texto) => String(texto || '').normalize('NFD')
    .replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

function montarBiblioteca() {
    if (bib.montada) return;
    bib.montada = true;
    $('bib-filtros').innerHTML = FILTROS_BIB.map(([clave, texto]) =>
        '<button class="filtro' + (clave === bib.clave ? ' activo' : '') +
        '" data-bfiltro="' + clave + '">' + texto + '</button>').join('');
    $('bib-filtros').querySelectorAll('[data-bfiltro]').forEach((boton) => {
        boton.onclick = () => {
            bib.clave = boton.dataset.bfiltro;
            $('bib-filtros').querySelectorAll('.filtro').forEach((b) => b.classList.toggle('activo', b === boton));
            pintarTarjetas();
        };
    });
    let espera = 0;
    $('bib-buscar').addEventListener('input', (evento) => {
        clearTimeout(espera);
        espera = setTimeout(() => {
            bib.texto = sinTildes(evento.target.value);
            $('bib-limpiar').classList.toggle('oculto', !bib.texto);
            pintarTarjetas();
        }, 120);
    });
    $('bib-buscar').addEventListener('keydown', (evento) => { if (evento.key === 'Enter') evento.target.blur(); });
    $('bib-limpiar').onclick = () => {
        $('bib-buscar').value = '';
        bib.texto = '';
        $('bib-limpiar').classList.add('oculto');
        pintarTarjetas();
    };
    $('varios-quitar').onclick = () => { estado.marcados = []; pintarTarjetas(); };
    $('varios-anadir').onclick = anadirMarcados;
}

function pintarBiblioteca() {
    montarBiblioteca();
    $('biblioteca').classList.remove('oculto');
    pintarTarjetas();
}

function irABiblioteca() {
    $('biblioteca').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function showsDeBiblioteca() {
    return estado.catalogo.filter((show) => {
        if (bib.texto && sinTildes(show.nombre).indexOf(bib.texto) < 0) return false;
        if (bib.clave === 'tokens') return show.es_rentable;
        if (bib.clave === 'cortos') return show.es_corto;
        if (bib.clave !== 'todos') return show.vibra === bib.clave;
        return true;
    }).sort((a, b) => (ORDEN_VIBRAS[a.vibra] ?? 9) - (ORDEN_VIBRAS[b.vibra] ?? 9));
}

function tarjetaShow(show, enTurno) {
    const posicion = estado.marcados.indexOf(show.id);
    const marcado = posicion >= 0;
    const foto = show.caratula ? caratulaGuardada(show.caratula) : '';
    return '<div class="show-card ' + escapar(show.vibra) + (marcado ? ' marcado' : '') + '">' +
        '<div class="im' + (foto ? ' con-foto' : '') + '">' +
            (foto ? '<img src="' + escapar(foto) + '" alt="" loading="lazy" decoding="async">'
                  : escapar(show.icono || '🎬')) +
            (enTurno ? '<span class="en-turno">En el turno</span>' : '') +
            (show.personalizado ? '<span class="mia-tag">✏️ mi versión</span>' : '') +
            '<button class="marca" data-marcar="' + escapar(show.id) + '" aria-label="' +
                (marcado ? 'Desmarcar ' : 'Marcar ') + escapar(show.nombre) + '">' +
                (marcado ? posicion + 1 : '') + '</button>' +
        '</div>' +
        '<div class="tx"><b>' + escapar(show.nombre) + '</b>' +
            '<span class="mt"><span class="punto-vibra"></span>' +
                escapar(String(show.etiqueta_vibra || show.vibra || '').replace(/\s*vibe$/i, '')) +
                ' · ' + textoMinutos(show.duracion_sugerida) + '</span>' +
            '<div class="bo"><button class="ver" data-bver="' + escapar(show.id) + '">Ver</button>' +
            '<button class="an" data-banadir="' + escapar(show.id) + '">Añadir</button></div>' +
        '</div></div>';
}

function pintarTarjetas() {
    if (!bib.montada) return;
    // Los marcados que ya no estén en el catálogo se olvidan.
    estado.marcados = estado.marcados.filter((id) => estado.catalogo.some((s) => s.id === id));
    const lista = showsDeBiblioteca();
    const dia = estado.datos ? diaActual() : null;
    const enTurno = new Set(((dia && dia.bloques) || []).map((b) => b.id_show));

    $('bib-cuenta').textContent = lista.length + (lista.length === 1 ? ' show' : ' shows');
    const caja = $('bib-grid');
    caja.innerHTML = lista.length
        ? lista.map((show) => tarjetaShow(show, enTurno.has(show.id))).join('')
        : '<div class="bib-nada">' + (bib.texto ? 'No hay shows con ese nombre.' : 'No hay shows con ese filtro.') + '</div>';

    const buscar = (id) => estado.catalogo.find((s) => s.id === id);
    caja.querySelectorAll('[data-marcar]').forEach((boton) => {
        boton.onclick = () => alternarMarcado(boton.dataset.marcar);
    });
    caja.querySelectorAll('[data-bver]').forEach((boton) => {
        boton.onclick = () => { const show = buscar(boton.dataset.bver); if (show) abrirFicha(show, ''); };
    });
    caja.querySelectorAll('[data-banadir]').forEach((boton) => {
        boton.onclick = () => {
            const show = buscar(boton.dataset.banadir);
            if (!show) return;
            accion('/api/plan/agregar', { dia: estado.dia, id_show: show.id }, textoAnadido(show.nombre));
        };
    });
    pintarBarraVarios();
}

function alternarMarcado(idShow) {
    const posicion = estado.marcados.indexOf(idShow);
    if (posicion >= 0) estado.marcados.splice(posicion, 1);
    else estado.marcados.push(idShow);
    pintarTarjetas();
}

function pintarBarraVarios() {
    const shows = estado.marcados.map((id) => estado.catalogo.find((s) => s.id === id)).filter(Boolean);
    const total = shows.reduce((suma, s) => suma + (s.duracion_sugerida || 0), 0);
    $('barra-varios').classList.toggle('visible', shows.length > 0);
    document.body.classList.toggle('con-varios', shows.length > 0);
    $('varios-texto').innerHTML = '<b>' + shows.length + (shows.length === 1 ? ' show elegido' : ' shows elegidos') +
        '</b>' + textoMinutos(total) + ' en total';
    const dia = estado.datos ? diaActual() : null;
    const boton = $('varios-anadir');
    boton.disabled = estado.anadiendoVarios;
    boton.textContent = estado.anadiendoVarios ? 'Añadiendo…'
        : 'Añadir al ' + (dia ? dia.dia + ' ' + dia.dia_mes : 'turno');
}

/* Uno a uno con el mismo /api/plan/agregar de siempre: así cada show pasa
 * por las reglas de la API igual que si lo hubiera añadido a mano. Si uno
 * falla, se para ahí y los que faltan se quedan marcados. */
async function anadirMarcados() {
    if (estado.anadiendoVarios || !estado.marcados.length) return;
    estado.anadiendoVarios = true;
    pintarBarraVarios();
    const dia = estado.dia;
    let hechos = 0;
    try {
        while (estado.marcados.length) {
            const id = estado.marcados[0];
            estado.datos = await pedir('/api/plan/agregar', 'POST',
                { semana: estado.semana, dia: dia, id_show: id });
            estado.marcados.shift();
            hechos += 1;
        }
        avisar(hechos === 1 ? 'Show añadido a ' + (esHoy(dia) ? 'tu turno de hoy.' : 'tu ' + dia.toLowerCase() + '.')
                            : hechos + ' shows añadidos a ' + (esHoy(dia) ? 'tu turno de hoy.' : 'tu ' + dia.toLowerCase() + '.'),
               'bueno');
    } catch (error) {
        avisar((hechos ? 'Se añadieron ' + hechos + '. ' : '') + error.message, 'malo');
    } finally {
        estado.anadiendoVarios = false;
        pintar();
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// =======================================================================
// HOJAS
// =======================================================================
function cerrarHoja() {
    callarAlarma();
    capas.innerHTML = '';
    estado.reemplazando = null;
    estado.elegidos = [];
}

function abrirHoja(titulo, cuerpo, pie) {
    capas.innerHTML =
        '<div class="velo" id="velo"></div>' +
        '<div class="hoja">' +
            '<div class="hoja-cabecera"><h3>' + titulo + '</h3>' +
                '<button class="cerrar" id="cerrar-hoja">✕</button></div>' +
            '<div class="hoja-cuerpo" id="hoja-cuerpo">' + cuerpo + '</div>' +
            (pie ? '<div class="hoja-pie" id="hoja-pie">' + pie + '</div>' : '') +
        '</div>';
    $('velo').onclick = cerrarHoja;
    $('cerrar-hoja').onclick = cerrarHoja;
}

/* --- catálogo --------------------------------------------------------- */
const filtros = { texto: '', clave: 'todos' };

function abrirCatalogo() {
    filtros.texto = '';
    filtros.clave = 'todos';

    const reemplazo = estado.reemplazando;
    const titulo = reemplazo
        ? 'Reemplazar «' + escapar(reemplazo.nombre_show) + '»'
        : 'Biblioteca de shows';

    const aviso = reemplazo
        ? '<div class="aviso-minutos" id="contador">Tu monitor puso ' +
          '<b>' + escapar(reemplazo.nombre_show) + '</b> (' + textoMinutos(reemplazo.duracion) + '). ' +
          'Elige uno o varios shows que sumen al menos esos minutos.</div>'
        : '';

    abrirHoja(titulo,
        aviso +
        '<input class="buscador" id="buscar" placeholder="Buscar shows…" autocomplete="off">' +
        '<div class="filtros" id="filtros"></div>' +
        '<div id="lista-shows"></div>',
        reemplazo ? '<button class="boton-principal ancho" id="btn-confirmar">Reemplazar</button>' : '');

    const botones = [
        ['todos', 'Todos'], ['tokens', '🪙 + Tokens'], ['cortos', '🕐 Cortos'],
        ['soft', '❄ Soft'], ['mid', '👗 Mid'], ['high', '🔥 High'], ['special', '⭐ Special'],
    ];
    $('filtros').innerHTML = botones.map(([clave, texto]) =>
        '<button class="filtro' + (clave === filtros.clave ? ' activo' : '') +
        '" data-filtro="' + clave + '">' + texto + '</button>').join('');
    $('filtros').querySelectorAll('[data-filtro]').forEach((boton) => {
        boton.onclick = () => {
            filtros.clave = boton.dataset.filtro;
            $('filtros').querySelectorAll('.filtro').forEach((b) => b.classList.remove('activo'));
            boton.classList.add('activo');
            pintarShows();
        };
    });

    $('buscar').oninput = (evento) => {
        filtros.texto = evento.target.value.trim().toLowerCase();
        pintarShows();
    };

    if (reemplazo) $('btn-confirmar').onclick = confirmarReemplazo;
    pintarShows();
}

function showsFiltrados() {
    return estado.catalogo.filter((show) => {
        if (filtros.texto) {
            const saco = (show.nombre + ' ' + show.descripcion_corta + ' ' +
                          show.mindset + ' ' + (show.pasos || []).join(' ')).toLowerCase();
            if (saco.indexOf(filtros.texto) < 0) return false;
        }
        if (filtros.clave === 'tokens') return show.es_rentable;
        if (filtros.clave === 'cortos') return show.es_corto;
        if (['soft', 'mid', 'high', 'special'].indexOf(filtros.clave) >= 0) return show.vibra === filtros.clave;
        return true;
    });
}

function pintarShows() {
    const lista = showsFiltrados();
    const caja = $('lista-shows');
    if (!lista.length) {
        caja.innerHTML = '<div class="vacio"><p>No hay shows con ese filtro.</p></div>';
        return;
    }

    const carriles = [
        ['special', '⭐ Special Show · eventos de 1 a 6 horas'],
        ['high', '🔥 High Vibe · clímax y horas pico'],
        ['mid',  '👗 Mid Vibe · subir la temperatura'],
        ['soft', '❄ Soft Vibe · conectar y fidelizar'],
    ];

    caja.innerHTML = carriles.map(([vibra, titulo]) => {
        const suyos = lista.filter((s) => s.vibra === vibra);
        if (!suyos.length) return '';
        return '<div class="carril-titulo ' + vibra + '">' + titulo + '</div>' +
               suyos.map(filaShow).join('');
    }).join('');

    caja.querySelectorAll('[data-abrir]').forEach((fila) => {
        fila.onclick = () => {
            const show = estado.catalogo.find((s) => s.id === fila.dataset.abrir);
            if (!show) return;
            if (estado.reemplazando) alternarElegido(show);
            else abrirFicha(show, '');
        };
    });
    caja.querySelectorAll('[data-agregar]').forEach((boton) => {
        boton.onclick = (evento) => {
            evento.stopPropagation();
            const show = estado.catalogo.find((s) => s.id === boton.dataset.agregar);
            if (!show) return;
            if (estado.reemplazando) { alternarElegido(show); return; }
            cerrarHoja();
            accion('/api/plan/agregar', { dia: estado.dia, id_show: show.id },
                   textoAnadido(show.nombre));
        };
    });
}

function filaShow(show) {
    const elegido = estado.elegidos.some((e) => e.id === show.id);
    return '<button class="fila-show' + (elegido ? ' elegido' : '') + '" data-abrir="' + show.id + '">' +
        '<div class="icono-tile">' + escapar(show.icono) + '</div>' +
        '<div style="flex:1;min-width:0">' +
            '<div class="nombre">' + escapar(show.nombre) +
                (show.personalizado ? ' <span class="chip mia">✏️ mi versión</span>' : '') + '</div>' +
            (show.descripcion_corta
                ? '<div class="descripcion">' + escapar(show.descripcion_corta) + '</div>' : '') +
            '<div class="meta" style="margin-top:6px">' +
                '<span class="chip ' + show.vibra + '">' + escapar(show.etiqueta_vibra) + '</span>' +
                '<span class="chip">' + textoMinutos(show.duracion_sugerida) + '</span>' +
                (show.tokens_maximos ? '<span class="chip">🪙 hasta ' + show.tokens_maximos + '</span>' : '') +
            '</div>' +
        '</div>' +
        '<div class="mas" data-agregar="' + show.id + '">' + (elegido ? '✓' : '+') + '</div>' +
        '</button>';
}

/* --- reemplazo: ir sumando minutos ------------------------------------ */
function alternarElegido(show) {
    const posicion = estado.elegidos.findIndex((e) => e.id === show.id);
    if (posicion >= 0) estado.elegidos.splice(posicion, 1);
    else estado.elegidos.push({ id: show.id, nombre: show.nombre,
                                duracion: show.duracion_sugerida });
    pintarShows();
    pintarContador();
}

function pintarContador() {
    const caja = $('contador');
    if (!caja || !estado.reemplazando) return;
    const suma = estado.elegidos.reduce((total, e) => total + e.duracion, 0);
    const falta = Math.max(0, estado.reemplazando.duracion - suma);
    caja.innerHTML = 'Tu monitor puso <b>' + escapar(estado.reemplazando.nombre_show) +
        '</b> (' + textoMinutos(estado.reemplazando.duracion) + ').<br>' +
        'Llevas <b>' + textoMinutos(suma) + '</b>' +
        (falta ? ' · te faltan <b>' + textoMinutos(falta) + '</b>' : ' · ya lo cubres ✓');
}

function confirmarReemplazo() {
    if (!estado.elegidos.length) { avisar('Elige al menos un show.', 'malo'); return; }
    const nuevos = estado.elegidos.map((e) => ({ id_show: e.id, duracion: e.duracion }));
    const bloque = estado.reemplazando;
    cerrarHoja();
    accion('/api/plan/reemplazar', { dia: estado.dia, id: bloque.id, nuevos: nuevos },
           'Listo: cambiaste «' + bloque.nombre_show + '».');
}

/* --- ficha del show --------------------------------------------------- */
function abrirFicha(show, idBloque) {
    const dia = diaActual();
    const bloque = idBloque ? (dia.bloques || []).find((b) => b.id === idBloque) : null;

    const partes = [];
    partes.push('<div class="encabezado" style="display:flex;gap:12px;align-items:flex-start">' +
        '<div class="icono-tile">' + escapar(show.icono) + '</div>' +
        '<div><div class="meta">' +
            '<span class="chip ' + show.vibra + '">' + escapar(show.etiqueta_vibra) + '</span>' +
            '<span class="chip">' + textoMinutos(show.duracion_sugerida) + ' sugeridos</span>' +
            (show.personalizado ? '<span class="chip mia">✏️ Mi versión</span>' : '') +
        '</div>' +
        (show.descripcion_corta
            ? '<div class="descripcion" style="margin-top:8px;color:var(--tenue);font-size:13px">' +
              escapar(show.descripcion_corta) + '</div>' : '') +
        '</div></div>');

    if (show.tema_habitacion) partes.push('<div class="frase" style="margin-top:14px;color:var(--t-acento-texto, #f3d98b);font-style:italic">"' +
        escapar(show.tema_habitacion) + '"</div>');
    if (show.mindset) partes.push('<div class="mindset"><b>Mindset:</b> ' + escapar(show.mindset) + '</div>');

    if ((show.pasos || []).length) {
        partes.push('<ul class="pasos">' + show.pasos.map((paso) =>
            '<li class="paso"><span style="color:var(--mid)">•</span><span>' +
            escapar(paso) + '</span></li>').join('') + '</ul>');
    }
    if ((show.goals || []).length) {
        partes.push('<div class="goals">' + show.goals.map((goal, indice) =>
            '<button class="goal" data-goal="' + indice + '" title="Copiar este goal">' +
            '<span class="accion">' + escapar(goal.accion) + '</span>' +
            '<span class="copiar">📋</span>' +
            '<span class="precio">🪙 ' + goal.tokens + '</span></button>').join('') + '</div>');
        partes.push('<button class="boton-icono" style="margin-top:10px" id="btn-copiar-goals">' +
            '📋 Copiar el menú para la sala</button>');
    }
    if (show.playlist) partes.push('<div class="mindset">🎵 ' + escapar(show.playlist) + '</div>');
    if (show.video_referencia) partes.push('<div class="mindset">🎬 <a style="color:var(--mid)" target="_blank" rel="noopener" href="' +
        escapar(show.video_referencia) + '">Ver el video de referencia</a></div>');
    if (show.video_explicacion) partes.push('<div class="mindset">🎓 <a style="color:var(--mid)" target="_blank" rel="noopener" href="' +
        escapar(show.video_explicacion) + '">Ver el video explicación (cómo se hace)</a></div>');

    partes.push('<div id="imagenes" style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px"></div>');

    // Duración con la que se programa (píldoras, como en los PDF).
    if (!bloque) {
        partes.push('<div class="campo" style="margin-top:18px"><label>Duración del bloque</label>' +
            '<div class="opciones" id="duraciones">' + duracionesDe(show.vibra).map((minutos) =>
                '<button class="opcion' + (minutos === show.duracion_sugerida ? ' activo' : '') +
                '" data-duracion="' + minutos + '">' + textoMinutos(minutos) + '</button>').join('') +
            '</div></div>');
    } else if (bloque.abierto) {
        partes.push('<div class="campo" style="margin-top:18px"><label>Cambiar la duración de este bloque</label>' +
            '<div class="opciones" id="duraciones-bloque">' + duracionesDe(bloque.vibra).map((minutos) =>
                '<button class="opcion' + (minutos === bloque.duracion ? ' activo' : '') +
                '" data-duracion="' + minutos + '">' + textoMinutos(minutos) + '</button>').join('') +
            '</div></div>');
    }

    partes.push('<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:18px">' +
        '<button class="boton-icono" id="btn-editar">✏️ Editar solo para mí</button>' +
        (show.personalizado
            ? '<button class="boton-icono" id="btn-restaurar">↺ Volver al del estudio</button>' : '') +
        '</div>');

    const marcado = estado.marcados.indexOf(show.id) >= 0;
    const pie = bloque ? '' :
        '<div style="display:grid;grid-template-columns:1fr 1.4fr;gap:8px">' +
        '<button class="boton-icono" id="btn-marcar-ficha" style="padding:12px 8px">' +
            (marcado ? '✓ Marcado' : 'Marcar para varios') + '</button>' +
        '<button class="boton-principal ancho" id="btn-programar">📅 ' +
        (esHoy(estado.dia) ? 'Programar ahora' : 'Programar en ' + escapar(estado.dia)) + '</button></div>';

    abrirHoja(escapar(show.nombre), partes.join(''), pie);

    let duracion = show.duracion_sugerida;
    const grupo = $('duraciones');
    if (grupo) grupo.querySelectorAll('[data-duracion]').forEach((boton) => {
        boton.onclick = () => {
            duracion = parseInt(boton.dataset.duracion, 10);
            grupo.querySelectorAll('.opcion').forEach((b) => b.classList.remove('activo'));
            boton.classList.add('activo');
        };
    });

    const grupoBloque = $('duraciones-bloque');
    if (grupoBloque) grupoBloque.querySelectorAll('[data-duracion]').forEach((boton) => {
        boton.onclick = () => {
            cerrarHoja();
            accion('/api/plan/duracion', { dia: dia.dia, id: bloque.id,
                                           duracion: parseInt(boton.dataset.duracion, 10) });
        };
    });

    const marcarFicha = $('btn-marcar-ficha');
    if (marcarFicha) marcarFicha.onclick = () => {
        cerrarHoja();
        if (estado.marcados.indexOf(show.id) < 0) alternarMarcado(show.id);
    };

    const programar = $('btn-programar');
    if (programar) programar.onclick = () => {
        cerrarHoja();
        accion('/api/plan/agregar', { dia: estado.dia, id_show: show.id, duracion: duracion },
               textoAnadido(show.nombre));
    };

    // Mismo formato que el menú completo, pero una sola línea.
    const textoGoal = (g) => g.accion + ' (' + g.tokens + 'tk)';

    const copiar = $('btn-copiar-goals');
    if (copiar) copiar.onclick = async () => {
        const texto = (show.goals || []).map(textoGoal).join(' | ');
        try { await navigator.clipboard.writeText(texto); avisar('Menú copiado.', 'bueno'); }
        catch (e) { avisar('Tu navegador no deja copiar aquí. Mantén pulsado el texto.', 'malo'); }
    };

    document.querySelectorAll('[data-goal]').forEach((fila) => {
        fila.onclick = async () => {
            const goal = (show.goals || [])[parseInt(fila.dataset.goal, 10)];
            if (!goal) return;
            try { await navigator.clipboard.writeText(textoGoal(goal)); }
            catch (e) { avisar('Tu navegador no deja copiar aquí. Mantén pulsado el texto.', 'malo'); return; }
            const marca = fila.querySelector('.copiar');
            fila.classList.add('copiado');
            marca.textContent = '✓ Copiado';
            clearTimeout(fila._reloj);
            fila._reloj = setTimeout(() => {
                fila.classList.remove('copiado');
                marca.textContent = '📋';
            }, 1500);
        };
    });

    $('btn-editar').onclick = () => abrirEditor(show);
    const restaurar = $('btn-restaurar');
    if (restaurar) restaurar.onclick = async () => {
        try {
            await pedir('/api/plan/restaurar', 'POST', { id_show: show.id });
            await recargarCatalogo();
            cerrarHoja();
            avisar('«' + show.nombre + '» vuelve a ser el del estudio.', 'bueno');
        } catch (error) { avisar(error.message, 'malo'); }
    };

    cargarImagenes(show);
}

async function cargarImagenes(show) {
    if (!(show.imagenes || []).length) return;
    try {
        const respuesta = await pedir('/api/plan/imagenes?ids=' + show.imagenes.join(','));
        const caja = $('imagenes');
        if (!caja) return;
        caja.innerHTML = Object.values(respuesta.imagenes || {}).map((dato) =>
            '<img src="' + (dato.startsWith('data:') ? dato : 'data:image/jpeg;base64,' + dato) +
            '" style="width:88px;height:88px;object-fit:cover;border-radius:12px;border:1px solid var(--borde)">'
        ).join('');
    } catch (error) { /* las imágenes son un extra */ }
}

/* --- editor «solo para mí» -------------------------------------------- */
function abrirEditor(show) {
    const vibras = [['soft', 'Soft'], ['mid', 'Mid'], ['high', 'High'], ['special', 'Special Show']];
    const tipos = [['pasos', 'Pasos'], ['mindset', 'Mindset'], ['goals', 'Menú de goals']];

    abrirHoja('Editar «' + escapar(show.nombre) + '» para mí',
        '<div class="aviso-minutos">Esto cambia el show <b>solo para ti</b>. El catálogo ' +
        'del estudio no se toca, y las demás modelos lo siguen viendo igual. ' +
        'Cada vez que lo programes, saldrá con tus cambios.</div>' +

        '<div class="campo"><label>Nombre</label>' +
        '<input id="e-nombre" maxlength="40" value="' + escapar(show.nombre) + '"></div>' +

        '<div class="campo"><label>Icono</label>' +
        '<input id="e-icono" maxlength="4" value="' + escapar(show.icono) + '"></div>' +

        '<div class="campo"><label>Vibra</label><div class="opciones" id="e-vibra">' +
        vibras.map(([clave, texto]) => '<button class="opcion' +
            (show.vibra === clave ? ' activo' : '') + '" data-valor="' + clave + '">' +
            texto + '</button>').join('') + '</div></div>' +

        '<div class="campo"><label>Duración sugerida</label><div class="opciones" id="e-duracion">' +
        '</div></div>' +

        '<div class="campo"><label>Cómo se presenta en vivo</label><div class="opciones" id="e-tipo">' +
        tipos.map(([clave, texto]) => '<button class="opcion' +
            (show.tipo_tarjeta === clave ? ' activo' : '') + '" data-valor="' + clave + '">' +
            texto + '</button>').join('') + '</div></div>' +

        '<div class="campo"><label>Descripción corta</label>' +
        '<input id="e-descripcion" maxlength="90" value="' + escapar(show.descripcion_corta) + '">' +
        '<div class="ayuda">La línea que ves en la biblioteca. Máximo 90 caracteres.</div></div>' +

        '<div class="campo"><label>Mindset (actitud)</label>' +
        '<textarea id="e-mindset" rows="3">' + escapar(show.mindset) + '</textarea></div>' +

        '<div class="campo"><label>Frase del tema de la sala</label>' +
        '<input id="e-tema" value="' + escapar(show.tema_habitacion) + '"></div>' +

        '<div class="campo"><label>Pasos (uno por línea)</label>' +
        '<textarea id="e-pasos" rows="5">' + escapar((show.pasos || []).join('\n')) + '</textarea>' +
        '<div class="ayuda">Máximo 7: los lees de reojo mientras transmites.</div></div>' +

        '<div class="campo"><label>Menú de goals (uno por línea: acción: tokens)</label>' +
        '<textarea id="e-goals" rows="5">' +
        escapar((show.goals || []).map((g) => g.accion + ': ' + g.tokens).join('\n')) +
        '</textarea><div class="ayuda">Ejemplo:  Mirada profunda 🔥: 20</div></div>' +

        '<div class="campo"><label>Playlist</label>' +
        '<input id="e-playlist" value="' + escapar(show.playlist) + '"></div>' +

        '<div class="campo"><label>Video de referencia (enlace)</label>' +
        '<input id="e-video" value="' + escapar(show.video_referencia) + '"></div>',

        '<button class="boton-principal ancho" id="btn-guardar">Guardar mi versión</button>');

    const elegidos = {
        vibra: show.vibra,
        duracion: show.duracion_sugerida,
        tipo: show.tipo_tarjeta,
    };
    // Las duraciones dependen de la vibra: el Special Show va en horas.
    // Al cambiar de vibra se repintan y, si la elegida ya no vale, se
    // toma la primera de la vibra nueva.
    const pintarDuraciones = () => {
        const permitidas = duracionesDe(elegidos.vibra);
        if (permitidas.indexOf(elegidos.duracion) < 0) elegidos.duracion = permitidas[0];
        $('e-duracion').innerHTML = permitidas.map((minutos) => '<button class="opcion' +
            (elegidos.duracion === minutos ? ' activo' : '') + '" data-valor="' + minutos + '">' +
            textoMinutos(minutos) + '</button>').join('');
        $('e-duracion').querySelectorAll('[data-valor]').forEach((boton) => {
            boton.onclick = () => {
                elegidos.duracion = parseInt(boton.dataset.valor, 10);
                $('e-duracion').querySelectorAll('.opcion').forEach((b) => b.classList.remove('activo'));
                boton.classList.add('activo');
            };
        });
    };
    pintarDuraciones();
    [['e-vibra', 'vibra'], ['e-tipo', 'tipo']].forEach(([id, campo]) => {
        $(id).querySelectorAll('[data-valor]').forEach((boton) => {
            boton.onclick = () => {
                elegidos[campo] = boton.dataset.valor;
                $(id).querySelectorAll('.opcion').forEach((b) => b.classList.remove('activo'));
                boton.classList.add('activo');
                if (campo === 'vibra') pintarDuraciones();
            };
        });
    });

    $('btn-guardar').onclick = async () => {
        const goals = $('e-goals').value.split('\n').map((linea) => {
            const partido = linea.match(/^\s*(.+?)\s*[:=]\s*(\d+)\s*$/);
            return partido ? { accion: partido[1].trim(), tokens: parseInt(partido[2], 10) } : null;
        }).filter(Boolean);

        try {
            await pedir('/api/plan/mi_version', 'POST', {
                id_show: show.id,
                nombre: $('e-nombre').value.trim(),
                icono: $('e-icono').value.trim() || '✨',
                vibra: elegidos.vibra,
                duracion_sugerida: elegidos.duracion,
                tipo_tarjeta: elegidos.tipo,
                descripcion_corta: $('e-descripcion').value.trim(),
                mindset: $('e-mindset').value.trim(),
                tema_habitacion: $('e-tema').value.trim(),
                pasos: $('e-pasos').value.split('\n').map((p) => p.trim()).filter(Boolean),
                goals: goals,
                playlist: $('e-playlist').value.trim(),
                video_referencia: $('e-video').value.trim(),
            });
            await recargarCatalogo();
            cerrarHoja();
            avisar('Guardado. Ese show ahora sale con tus cambios.', 'bueno');
        } catch (error) {
            avisar(error.message, 'malo');
        }
    };
}

async function recargarCatalogo() {
    const catalogo = await pedir('/api/plan/catalogo');
    estado.catalogo = catalogo.shows || [];
    pintar();
    cargarCaratulas();
}

// =======================================================================
// ARRANQUE
// =======================================================================
$('nav-status').onclick = () => { window.location.href = 'turnos.html'; };
$('nav-fotografia').onclick = () => { window.location.href = 'fotografia.html'; };
$('nav-programador').onclick = () => window.scrollTo({ top: 0, behavior: 'smooth' });
$('semana-atras').onclick = () => cambiarSemana(estado.semana + 1);
$('semana-adelante').onclick = () => cambiarSemana(estado.semana - 1);

document.addEventListener('keydown', (evento) => {
    if (evento.key === 'Escape') cerrarHoja();
});

cargar();

})();
