/* ===========================================================================
 * PARADISE · Inicio de la modelo (panel.html)
 * ===========================================================================
 *
 * REDISEÑO COBRE (2026-12-09, aprobado por Leonardo en el lienzo «Dashboard
 * modelos · propuesta cobre»): portada propia, hoja «Personaliza tu inicio»
 * (Portada / Colores con 8 campos de texto hex, js/tema.js), Nohe-IA, plan de
 * la semana en círculos, estadísticas USD, accesos, Bitácora y Novedades.
 * La portada y los colores se guardan EN ESTE TELÉFONO (localStorage).
 *
 * Lo de antes (rediseño 2026-11-15):
 *
 * El inicio son los seis mosaicos y las capacitaciones y reuniones que
 * vienen (el chat es el botón flotante CHAT de js/barra_modelo.js). Aquí
 * solo queda lo poco que tiene de vivo:
 *
 *   · pedir `/api/acceso/panel` para saber si sigue con la contraseña de la
 *     cédula (y aconsejarle cambiarla) y refrescar su nombre en la cabecera;
 *   · pintar las actividades que manda js/barra_modelo.js.
 *
 * El producido está en js/producido.js (pestaña de Pagos).
 */

(function () {
'use strict';

const API = PARADISE.API_URL;
const $ = (id) => document.getElementById(id);
const capas = $('capas');

const estado = {
    token: localStorage.getItem('token_sesion') || '',
    datos: null,
};

function escapar(texto) {
    return String(texto == null ? '' : texto)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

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

async function pedir(ruta, metodo, cuerpo) {
    const respuesta = await fetch(API + ruta, {
        method: metodo || 'GET',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + estado.token },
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

// =======================================================================
// CARGA
// =======================================================================
// El aviso de la contraseña de la cédula. La X lo cierra (Leonardo 2026-12-09)
// y no vuelve a salir en este teléfono por 7 días.
const CLAVE_AVISO_CERRADO = 'pdz_aviso_clave_cerrado';
const DIAS_AVISO_CERRADO = 7;

function avisoClaveCerrado() {
    const cuando = Number(localStorage.getItem(CLAVE_AVISO_CERRADO) || 0);
    return cuando && Date.now() - cuando < DIAS_AVISO_CERRADO * 24 * 3600 * 1000;
}

function pintarClave() {
    const caja = $('aviso-clave');
    if (localStorage.getItem('password_por_defecto') !== '1' || avisoClaveCerrado()) { caja.innerHTML = ''; return; }
    caja.innerHTML = '<div class="sugerencia-clave"><button class="cerrar-aviso" id="btn-cerrar-clave" ' +
        'aria-label="Cerrar aviso" title="Cerrar">✕</button>Estás entrando con los últimos 4 dígitos ' +
        'de tu cédula. Cualquiera que los sepa puede entrar a tu cuenta.<br>' +
        '<button id="btn-cambiar-ya">Cambiar mi contraseña ahora</button></div>';
    $('btn-cambiar-ya').onclick = () => PARADISE_BARRA.cambiarClave();
    $('btn-cerrar-clave').onclick = () => {
        try { localStorage.setItem(CLAVE_AVISO_CERRADO, String(Date.now())); } catch (e) { /* sin espacio: solo se cierra ahora */ }
        caja.innerHTML = '';
    };
}

async function cargar() {
    if (!estado.token) {
        window.location.href = PARADISE.URL_LOGIN;
        return;
    }
    pintarClave();
    try {
        estado.datos = await pedir('/api/acceso/panel');
        // La API dice si HOY sigue con la de la cédula: lo guardado en el login
        // se queda viejo si la cambió en el escritorio o se la cambió el monitor.
        if (estado.datos.password_por_defecto === true) localStorage.setItem('password_por_defecto', '1');
        else if (estado.datos.password_por_defecto === false) localStorage.removeItem('password_por_defecto');
        pintarClave();
    } catch (error) { /* el inicio no depende de esto: los mosaicos ya están */ }
    pintarRank();
    pintarPlan();
    cargarDiasUsd();
    pintarEstadisticas();
    pintarBeneficios();
    // 📰 Las noticias ancladas en Novedades (js/publicaciones.js).
    PUBLICACIONES.noticias($('noticias-inicio')).then(revisarNovedades);
}

// El Rank de la semana pasada (api: /api/rank, rank_semanal.py). Leonardo
// (2026-12-10): ya no hay mosaico; si quedó en el top 9 sale una insignia en la
// portada (medalla de oro, plata o bronce; del 4 al 9 el laurel azul con el
// número) que abre rank.html. Fuera del top 9 no sale nada.
function medallaRank(puesto, alto) {
    const img = puesto <= 3 ? 'img/rank-' + puesto + '.png' : 'img/rank-otros.png';
    const ancho = puesto <= 3 ? Math.round(alto * 0.67) : alto;
    return '<span class="medalla" style="width:' + ancho + 'px;height:' + alto + 'px;font-size:' + Math.round(alto * 0.36) + 'px">' +
        '<img src="' + img + '" alt="Puesto ' + puesto + '">' + (puesto > 3 ? '<b>' + puesto + '</b>' : '') + '</span>';
}

async function pintarRank() {
    try {
        const rank = await pedir('/api/rank');
        const puesto = rank.listo ? Number(rank.mi_puesto || 0) : 0;
        const insignia = $('insignia-rank');
        if (puesto >= 1 && puesto <= 9) {
            insignia.innerHTML = medallaRank(puesto, 64) + '<i>Rank</i>';
            insignia.setAttribute('aria-label', 'Rank: quedaste de ' + puesto + ' la semana pasada');
            insignia.classList.remove('oculto');
        } else insignia.classList.add('oculto');
    } catch (error) { /* sin insignia no pasa nada */ }
}

// =======================================================================
// PORTADA Y SALUDO
// =======================================================================
const CLAVE_PORTADA = 'pdz_portada';

function leerPortada() {
    try { return JSON.parse(localStorage.getItem(CLAVE_PORTADA) || 'null') || {}; } catch (e) { return {}; }
}

function pintarSaludo() {
    const nombre = (localStorage.getItem('modelo_actual') || '').trim().split(/\s+/)[0] || '';
    const hora = new Date().getHours();
    $('saludo').textContent = nombre ? 'Hola, ' + nombre : (hora < 12 ? 'Buenos días' : 'Hola');
    const hoy = new Date().toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'America/Bogota' });
    $('fecha-hoy').textContent = hoy;
}

/* La foto de perfil guardada en el teléfono es de 150 px (la de los avatares) y
   estirada en la portada se ve borrosa. La original está en Drive: la API da su
   URL (pdz_foto_hd, js/barra_modelo.js). Se pinta la pequeña y, cuando la grande
   ya bajó, se cambia; si falla, queda la pequeña (2026-12-26, Leonardo). */
let fotoHdLista = '';       // URL ya descargada
let fotoHdPedida = '';      // URL que se está descargando (o que falló)

function fotoPerfilHd() {
    let ruta = '';
    try { ruta = localStorage.getItem('pdz_foto_hd') || ''; } catch (e) { ruta = ''; }
    return ruta ? API + ruta : '';
}

function perfilParaPortada(pequena) {
    const hd = fotoPerfilHd();
    if (hd && hd === fotoHdLista) return hd;
    if (hd && hd !== fotoHdPedida) {
        fotoHdPedida = hd;
        const previa = new Image();
        previa.onload = () => { fotoHdLista = hd; pintarPortada(); };
        previa.src = hd;
    }
    return 'data:image/png;base64,' + pequena;
}

/* Su portada; si no eligió, su foto de perfil; si no hay, solo el degradado. */
function pintarPortada() {
    const p = leerPortada();
    let src = p.img || '';
    if (!src) {
        let perfil = '';
        try { perfil = localStorage.getItem('pdz_foto_perfil') || ''; } catch (e) { perfil = ''; }
        if (perfil && !p.sin_foto) src = perfilParaPortada(perfil);
    }
    const img = $('portada-foto');
    img.classList.toggle('oculto', !src);
    $('portada').classList.toggle('con-foto', !!src);
    if (src) {
        if (img.getAttribute('src') !== src) img.src = src;
        img.style.objectPosition = 'center ' + (p.y == null ? 30 : p.y) + '%';
    }
}

/* [CONTRATO] con la API (personalizacion.py): JPEG de 1600 px de ancho como
   mucho y menos de 900 KB en base64, para que quepa en la cuenta y el teléfono.
   Primero baja la calidad y solo después el tamaño. */
const ANCHO_PORTADA = 1600;
const LARGO_MAX_PORTADA = 900 * 1024;

function comprimirPortada(imagen) {
    let ancho = Math.min(ANCHO_PORTADA, imagen.naturalWidth);
    let calidad = 0.85;
    for (;;) {
        const lienzo = document.createElement('canvas');
        lienzo.width = ancho;
        lienzo.height = Math.max(1, Math.round(imagen.naturalHeight * ancho / imagen.naturalWidth));
        const pincel = lienzo.getContext('2d');
        pincel.imageSmoothingQuality = 'high';
        pincel.drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
        for (; calidad >= 0.7; calidad -= 0.05) {
            const url = lienzo.toDataURL('image/jpeg', calidad);
            if (url.length <= LARGO_MAX_PORTADA) return url;
        }
        if (ancho <= 300) return lienzo.toDataURL('image/jpeg', 0.7);
        ancho = Math.round(ancho * 0.85);
        calidad = 0.75;
    }
}

function aPortada(archivo) {
    return new Promise((resolver, fallar) => {
        const lector = new FileReader();
        lector.onerror = () => fallar(new Error('No se pudo leer la foto.'));
        lector.onload = () => {
            const imagen = new Image();
            imagen.onerror = () => fallar(new Error('Ese archivo no parece una foto.'));
            imagen.onload = () => {
                try { resolver(comprimirPortada(imagen)); }
                catch (e) { fallar(new Error('No se pudo preparar la foto. Prueba con otra.')); }
            };
            imagen.src = lector.result;
        };
        lector.readAsDataURL(archivo);
    });
}

// =======================================================================
// HOJA «PERSONALIZA TU INICIO» (Portada / Colores)
// =======================================================================
const T = window.PdzTema;
const ICO = (d, w) => '<svg class="ico" aria-hidden="true" width="' + (w || 22) + '" height="' + (w || 22) + '" viewBox="0 0 24 24">' + d + '</svg>';
const IC_GALERIA = '<path d="M2 13h8"/><path d="M2 9V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H20a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-1"/><path d="m7 16 3-3-3-3"/>';
const IC_CAMARA = '<path d="M13.997 4a2 2 0 0 1 1.76 1.05l.486.9A2 2 0 0 0 18.003 7H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h1.997a2 2 0 0 0 1.759-1.048l.489-.904A2 2 0 0 1 10.004 4z"/><circle cx="12" cy="13" r="3"/>';
const IC_PERFIL = '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="10" r="3"/><path d="M7 20.662V19a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v1.662"/>';

/* Lo guarda también en su cuenta (api personalizacion.py), para verlo igual
   en cualquier teléfono. Solo sube lo que cambió. */
async function subirPersonalizacion(temaAntes, temaNuevo, portadaAntes, portadaNueva) {
    const tareas = [];
    if (JSON.stringify(temaAntes) !== JSON.stringify(temaNuevo) || !localStorage.getItem('pdz_tema')) {
        tareas.push(pedir('/api/personalizacion/tema', 'POST',
            { tema: temaNuevo.tema, col: temaNuevo.col, flor: temaNuevo.flor }));
    }
    const p = portadaNueva || {};
    const cambio = ['img', 'y', 'sin_foto'].some((k) => (portadaAntes || {})[k] !== p[k]);
    if (cambio) {
        tareas.push(pedir('/api/personalizacion/portada', 'POST',
            { img: p.img || '', y: p.y == null ? 30 : p.y, sin_foto: !!p.sin_foto })
            .then((r) => {
                if (r && r.portada) {
                    const guardada = Object.assign({}, p, { v: r.portada.v });
                    try { window.PARADISE.guardarPortada(guardada); } catch (e) { /* nada */ }
                }
            }));
    }
    try { await Promise.all(tareas); }
    catch (e) { avisar('Quedó en este teléfono, pero no se pudo guardar en tu cuenta. Inténtalo más tarde.', 'malo'); }
}

function abrirPersonalizar(pestana) {
    const inicial = T.leer();
    const borrador = { tema: inicial.tema, col: Object.assign({}, inicial.col), flor: inicial.flor };
    const portadaInicial = leerPortada();
    const portada = Object.assign({}, portadaInicial);
    const textos = {};
    let guardado = false;

    const capa = document.createElement('div');
    capa.innerHTML = '<div class="hp-velo"></div><div class="hp" role="dialog" aria-label="Personaliza tu inicio">' +
        '<div class="asa"></div><div class="cab"><h3>Personaliza tu inicio</h3>' +
        '<button class="x" aria-label="Cerrar">' + ICO('<path d="M6 6l12 12M18 6L6 18"/>', 18) + '</button></div>' +
        '<div class="tabs"><button data-t="portada">Portada</button><button data-t="colores">Colores</button></div>' +
        '<div class="cuerpo"></div>' +
        '<div class="acciones"><button class="restablecer">Restablecer</button><button class="guardar">Guardar</button></div>' +
        '<div class="nota">Se guarda en tu cuenta: lo verás igual en cualquier teléfono.</div></div>';
    document.body.appendChild(capa);
    const cuerpo = capa.querySelector('.cuerpo');

    function cerrar() {
        if (!guardado) { T.aplicar(inicial); try { window.PARADISE.guardarPortada(portadaInicial); } catch (e) { /* vuelve de la API */ } pintarPortada(); }
        capa.remove();
        document.removeEventListener('keydown', tecla);
    }
    const tecla = (e) => { if (e.key === 'Escape') cerrar(); };
    document.addEventListener('keydown', tecla);
    capa.querySelector('.hp-velo').onclick = cerrar;
    capa.querySelector('.x').onclick = cerrar;
    capa.querySelector('.guardar').onclick = () => {
        guardado = true;
        T.guardar(borrador);
        try { window.PARADISE.guardarPortada(portada); }
        catch (e) { avisar('La foto es muy pesada para este teléfono. Prueba con otra.', 'malo'); guardado = false; return; }
        capa.remove();
        document.removeEventListener('keydown', tecla);
        pintarPortada(); pintarPlan(true); pintarEstadisticas(true);
        avisar('Listo: guardamos tu inicio.', 'bueno');
        subirPersonalizacion(inicial, borrador, portadaInicial, portada);
    };
    capa.querySelector('.restablecer').onclick = () => {
        borrador.tema = 'cobre'; borrador.col = Object.assign({}, T.PRESETS.cobre); borrador.flor = true;
        Object.keys(portada).forEach((k) => delete portada[k]);
        Object.keys(textos).forEach((k) => delete textos[k]);
        vistaPrevia(); pintar();
    };
    capa.querySelectorAll('.tabs button').forEach((b) => { b.onclick = () => { pestana = b.dataset.t; pintar(); }; });

    function vistaPrevia() {
        T.aplicar(borrador);
        try { window.PARADISE.guardarPortada(portada); } catch (e) { /* se ve igual */ }
        pintarPortada(); pintarPlan(true); pintarEstadisticas(true);
    }

    function pintarColores() {
        const c = borrador.col;
        cuerpo.innerHTML = '<div class="ayuda">Elige un tema o escribe el código de cada color (por ejemplo #A8602F). ' +
            'Las letras cambian solas a claro u oscuro según el fondo.</div>' +
            '<div class="temas">' + Object.keys(T.PRESETS).map((k) => {
                const p = T.PRESETS[k];
                return '<div><button data-tema="' + k + '" aria-label="' + p.n + '"' + (borrador.tema === k ? ' class="on"' : '') +
                    ' style="background:linear-gradient(200deg,' + p.arriba + ',' + p.abajo + ')"></button>' + p.n + '</div>';
            }).join('') + '</div>' +
            '<div class="campos">' + T.CAMPOS.map(([k, rotulo]) => {
                const txt = textos[k] != null ? textos[k] : c[k];
                return '<label><span class="caps">' + rotulo + '</span><span class="campo' + (T.valido(txt) ? '' : ' malo') + '" data-k="' + k + '">' +
                    '<input type="color" aria-label="Elegir ' + rotulo + '" value="' + c[k].toLowerCase() + '">' +
                    '<input type="text" maxlength="7" spellcheck="false" autocomplete="off" value="' + escapar(txt.toUpperCase()) + '">' +
                    '<span class="aa" style="background:' + c[k] + ';color:' + T.tinta(c[k]) + '">Aa</span></span></label>';
            }).join('') + '</div>' +
            '<label class="fila-flor">Mostrar la flor de fondo<input type="checkbox"' + (borrador.flor ? ' checked' : '') + '></label>';
        cuerpo.querySelectorAll('[data-tema]').forEach((b) => {
            b.onclick = () => {
                borrador.tema = b.dataset.tema; borrador.col = Object.assign({}, T.PRESETS[b.dataset.tema]);
                Object.keys(textos).forEach((k) => delete textos[k]);
                vistaPrevia(); pintarColores();
            };
        });
        cuerpo.querySelectorAll('.campo').forEach((caja) => {
            const k = caja.dataset.k;
            const selector = caja.querySelector('input[type=color]');
            const texto = caja.querySelector('input[type=text]');
            const aa = caja.querySelector('.aa');
            const poner = (v) => {
                borrador.col[k] = v.toUpperCase(); borrador.tema = '';
                aa.style.background = v; aa.style.color = T.tinta(v.toUpperCase());
                cuerpo.querySelectorAll('[data-tema]').forEach((b) => b.classList.remove('on'));
                vistaPrevia();
            };
            selector.oninput = () => { texto.value = selector.value.toUpperCase(); delete textos[k]; caja.classList.remove('malo'); poner(selector.value); };
            texto.oninput = () => {
                let v = texto.value.trim();
                if (v && v[0] !== '#') v = '#' + v;
                textos[k] = v;
                const bien = T.valido(v);
                caja.classList.toggle('malo', !bien);
                if (bien) { selector.value = v.toLowerCase(); poner(v); }
            };
        });
        cuerpo.querySelector('.fila-flor input').onchange = (e) => { borrador.flor = e.target.checked; vistaPrevia(); };
    }

    function pintarPortadaHoja() {
        const p = portada;
        let perfil = '';
        try { perfil = localStorage.getItem('pdz_foto_perfil') || ''; } catch (e) { perfil = ''; }
        const usaPerfil = !p.img && !!perfil && !p.sin_foto;
        const src = p.img || (usaPerfil ? perfilParaPortada(perfil) : '');
        cuerpo.innerHTML = '<div class="previa">' + (src ? '<img alt="Vista previa de la portada">' : '<span>Sin foto: se ve solo el degradado</span>') + '</div>' +
            (src ? '<label class="encuadre">Encuadre<input type="range" min="0" max="100" value="' + (p.y == null ? 30 : p.y) + '"></label>' : '') +
            (usaPerfil && !fotoPerfilHd() ? '<div class="ayuda">Tu foto de perfil está guardada en pequeño y aquí se ve borrosa. ' +
                'Elige una de tu galería o vuelve a subirla en Mis datos.</div>' : '') +
            '<div class="origenes">' +
            '<button data-o="galeria">' + ICO(IC_GALERIA) + 'Galería</button>' +
            '<button data-o="camara">' + ICO(IC_CAMARA) + 'Tomar foto</button>' +
            '<button data-o="perfil">' + ICO(IC_PERFIL) + 'Foto de perfil</button></div>' +
            (src ? '<button class="pildora" data-o="quitar" style="margin:12px auto 0">Quitar foto</button>' : '');
        const img = cuerpo.querySelector('.previa img');
        if (img) { img.src = src; img.style.objectPosition = 'center ' + (p.y == null ? 30 : p.y) + '%'; }
        const rango = cuerpo.querySelector('.encuadre input');
        if (rango) rango.oninput = () => { p.y = Number(rango.value); img.style.objectPosition = 'center ' + p.y + '%'; vistaPrevia(); };
        const elegir = (input) => {
            input.value = '';
            input.onchange = async () => {
                const archivo = input.files && input.files[0];
                if (!archivo) return;
                try { p.img = await aPortada(archivo); delete p.sin_foto; p.y = 30; vistaPrevia(); pintarPortadaHoja(); }
                catch (e) { avisar(e.message, 'malo'); }
            };
            input.click();
        };
        cuerpo.querySelector('[data-o="galeria"]').onclick = () => elegir($('archivo-portada'));
        cuerpo.querySelector('[data-o="camara"]').onclick = () => elegir($('camara-portada'));
        cuerpo.querySelector('[data-o="perfil"]').onclick = () => {
            if (!perfil) { avisar('Aún no tienes foto de perfil. Súbela en Mis datos.', 'malo'); return; }
            delete p.img; delete p.sin_foto; vistaPrevia(); pintarPortadaHoja();
        };
        const quitar = cuerpo.querySelector('[data-o="quitar"]');
        if (quitar) quitar.onclick = () => { delete p.img; p.sin_foto = true; vistaPrevia(); pintarPortadaHoja(); };
    }

    function pintar() {
        capa.querySelectorAll('.tabs button').forEach((b) => b.classList.toggle('on', b.dataset.t === pestana));
        if (pestana === 'portada') pintarPortadaHoja(); else pintarColores();
    }
    pintar();
}

// =======================================================================
// PLAN DE TRABAJO: la semana en círculos (/api/plan/semana)
// =======================================================================
let semanaPlan = null;

/* Del tono claro al acento y luego al oscuro: más shows, círculo más fuerte. */
function tonosPlan() {
    const c = T.leer().col;
    const claroBase = T.claro(c.tarjetas) ? T.lerp(c.acento, '#FFFFFF', 0.72) : T.lerp(c.acento, c.tarjetas, 0.6);
    const oscuro = T.lerp(c.acento, T.OSCURO, 0.5);
    return [0, 1, 2, 3, 4, 5, 6].map((i) => (i <= 3 ? T.lerp(claroBase, c.acento, i / 3) : T.lerp(c.acento, oscuro, (i - 3) / 3)));
}

/* Los dólares de cada día debajo de su círculo (Leonardo, 2026-12-26, opción A).
   /api/nomina/dias → {dias: {AAAA-MM-DD: {usd, paginas}}, incompletos}. Se guardan 30 minutos,
   como Estadísticas; si una plataforma no contestó, 2 minutos. Un día sin dólares no lleva nada. */
const CLAVE_DIAS_USD = 'pdz_dias_usd_1';
let diasUsd = null;

/* Si un monitor le cargó dólares desde una alerta (Leonardo, 2026-12-27), lo guardado de 30 minutos ya
   no vale: /api/ingresos-manuales/cambio → {cambio: ms de la última carga}. Se pregunta al abrir y al
   volver a la página. Sin respuesta en 4 segundos se sigue con lo guardado. */
const CLAVE_CAMBIO_USD = 'pdz_cambio_usd';
let revisandoCargas = null;

function revisarCargas() {
    if (!revisandoCargas) {
        const pregunta = pedir('/api/ingresos-manuales/cambio').then((r) => {
            const quien = localStorage.getItem('modelo_actual') || '';
            const nuevo = quien + ':' + Number((r && r.cambio) || 0);
            const antes = localStorage.getItem(CLAVE_CAMBIO_USD) || quien + ':0';
            if (nuevo === antes) return false;
            localStorage.removeItem(CLAVE_STATS);
            localStorage.removeItem(CLAVE_DIAS_USD);
            localStorage.setItem(CLAVE_CAMBIO_USD, nuevo);
            return true;
        }).catch(() => false);
        revisandoCargas = Promise.race([pregunta, new Promise((listo) => setTimeout(() => listo(false), 4000))]);
        revisandoCargas.then(() => setTimeout(() => { revisandoCargas = null; }, 5000));
    }
    return revisandoCargas;
}

document.addEventListener('visibilitychange', async () => {
    if (document.visibilityState !== 'visible' || !statsDatos || !(await revisarCargas())) return;
    statsDatos = null;
    cargarDiasUsd();
    pintarEstadisticas();
});

function leerDiasUsd() {
    try {
        const g = JSON.parse(localStorage.getItem(CLAVE_DIAS_USD) || 'null');
        return g && g.quien === (localStorage.getItem('modelo_actual') || '') ? g : null;
    } catch (e) { return null; }
}

async function cargarDiasUsd() {
    await revisarCargas();
    const guardado = leerDiasUsd();
    if (guardado) {
        diasUsd = guardado.datos;
        const dura = (diasUsd.incompletos || []).length ? 2 * 60 * 1000 : DURA_STATS;
        if (semanaPlan) pintarPlan(true);       // si aún no llegó, los pinta el propio plan
        if (Date.now() - guardado.cuando < dura) return;
    }
    try {
        const datos = await pedir('/api/nomina/dias');
        diasUsd = datos;
        try { localStorage.setItem(CLAVE_DIAS_USD, JSON.stringify({ quien: localStorage.getItem('modelo_actual') || '', cuando: Date.now(), datos: datos })); } catch (e) { /* sin espacio */ }
        if (semanaPlan) pintarPlan(true);
    } catch (e) { /* el plan se ve igual, sin los dólares */ }
}

function dolaresDelDia(fecha) {
    const d = diasUsd && diasUsd.dias && diasUsd.dias[fecha];
    return d ? Number(d.usd || 0) : 0;
}

/* Desde 1.000, sin centavos: en un celular pequeño cada día tiene 37 px. */
function usdCorto(n) {
    return n >= 999.995 ? Math.round(n).toLocaleString('es-CO', { useGrouping: true }) : usd(n);
}

async function pintarPlan(soloColores) {
    if (!soloColores || !semanaPlan) {
        try { semanaPlan = await pedir('/api/plan/semana?indice=0'); }
        catch (e) { $('plan-sello').textContent = 'Ábrelo aquí'; if (!semanaPlan) return; }
    }
    const dias = semanaPlan.dias || [];
    const tonos = tonosPlan();
    const total = dias.reduce((n, d) => n + ((d.resumen && d.resumen.bloques) || 0), 0);
    $('plan-sello').textContent = total ? total + (total === 1 ? ' show' : ' shows') + ' esta semana' : 'Sin organizar';
    const hayUsd = dias.some((d) => dolaresDelDia(d.fecha) > 0);
    $('plan-dias').innerHTML = dias.map((d) => {
        const dolares = dolaresDelDia(d.fecha);
        const n = (d.resumen && d.resumen.bloques) || 0;
        const tono = tonos[Math.min(6, n)];
        return '<div class="' + (d.es_hoy ? 'hoy' : '') + '"><span class="l">' + escapar(d.inicial || (d.dia || '').charAt(0)) + '</span>' +
            '<span class="c" style="background:' + tono + ';color:' + T.tinta(tono) + '" title="' + escapar(d.dia) + ': ' + n + ' shows">' +
            escapar(d.dia_mes || '') + '</span>' +
            (hayUsd ? '<span class="d"' + (dolares > 0 ? ' title="' + escapar(d.dia) + ': ' + escapar(usd(dolares)) + ' USD"><b>' + escapar(usdCorto(dolares)) + '</b>USD' : '>') + '</span>' : '') +
            '</div>';
    }).join('');
}

// =======================================================================
// ESTADÍSTICAS: esta semana vs la anterior, por página (Leonardo 2026-12-10:
// «los datos de la aplicación de modelos, sobre todo Streamate»).
//   /api/nomina/hoy  lo mismo que ve la app de Modelos: usd_semana (total con
//                    Streamate leído por la extensión) y las filas de Streamate
//                    con semana_usd y semana_anterior_usd.
//   /api/nomina/mio  Stripchat, Chaturbate, LiveJasmin… por API, semana en curso y anterior.
// Las dos consultas son pesadas: se guardan 30 minutos en el teléfono.
// =======================================================================
const CLAVE_STATS = 'pdz_stats_usd_6';   // _3: segundos_en_linea_semana; _4: lo de hoy de Chaturbate; _5: mio.plataformas; _6: hoy.manuales
const DURA_STATS = 30 * 60 * 1000;
let statsDatos = null;

function usd(n) {
    return Number(n || 0).toLocaleString('es-CO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

async function traerEstadisticas() {
    const [mio, hoy] = await Promise.all([
        pedir('/api/nomina/mio').catch(() => null),
        pedir('/api/nomina/hoy').catch(() => null),
    ]);
    if (!mio && !hoy) throw new Error('sin datos');
    return { mio: mio || {}, hoy: hoy || {} };
}

/* Una fila por página: {pagina, act, prev}. Streamate sale de la app (extensión). */
function paginasEstadisticas(d) {
    const filas = [];
    const sem = (f, i) => ((f.semanas || [])[i]) || {};
    ((d.mio && d.mio.paginas) || []).forEach((f) => {
        filas.push({ pagina: f.pagina || f.nick || '', act: sem(f, 0).ok ? Number(sem(f, 0).usd || 0) : null,
                     prev: sem(f, 1).ok ? Number(sem(f, 1).usd || 0) : null });
    });
    ((d.hoy && d.hoy.paginas) || []).forEach((f) => {
        // Chaturbate: lo de hoy leído en el PC aún no está en el reporte de /mio; el
        // total (usd_semana) ya lo cuenta, la barra también (Leonardo, 2026-12-13).
        if (f.fuente === 'extension' && Number(f.semana_extra_usd) > 0) {
            const ya = filas.find((x) => x.pagina === f.pagina);
            if (ya) ya.act = (ya.act || 0) + Number(f.semana_extra_usd);
            else filas.push({ pagina: f.pagina || 'Chaturbate', act: Number(f.semana_extra_usd), prev: null });
            return;
        }
        if (f.fuente !== 'extension' || !('semana_usd' in f)) return;   // Streamate
        const ya = filas.find((x) => x.pagina === f.pagina);
        const fila = { pagina: f.pagina || 'Streamate', act: f.semana_usd == null ? null : Number(f.semana_usd),
                       prev: f.semana_anterior_usd == null ? null : Number(f.semana_anterior_usd) };
        if (ya) Object.assign(ya, fila); else filas.push(fila);
    });
    return porPaginaBase(filas, (d.mio && d.mio.plataformas) || [], (d.hoy && d.hoy.manuales) || {});
}

/* Una barra por página de la modelo (Leonardo, 2026-12-13): las cuentas _2, _3 se suman
   en su página base y las que tiene en Plataformas sin lectura (CamSoda, Cam4…) o sin
   producido salen en 0,00. `plataformas` = /api/nomina/mio (las mismas de Tus Accesos). */
const NO_FACTURAN = new Set(['lovense']);
function porPaginaBase(filas, plataformas, manuales) {
    const grupos = new Map();
    const sumar = (a, b) => (b == null ? a : (a || 0) + b);
    const meter = (nombre) => {
        const base = String(nombre || '').replace(/_\d+$/, '');
        const clave = base.toLowerCase();
        if (!grupos.has(clave)) grupos.set(clave, { pagina: base, act: null, prev: null });
        return grupos.get(clave);
    };
    filas.forEach((f) => { const g = meter(f.pagina); g.act = sumar(g.act, f.act); g.prev = sumar(g.prev, f.prev); });
    plataformas.forEach((p) => meter(p));
    // Lo escrito a mano (2026-12-13): la api ya dice cuánto falta sobre lo leído (`extra`).
    Object.keys(manuales || {}).forEach((p) => {
        const g = meter(p), m = manuales[p] || {};
        g.manual = m;
        if (Number(m.extra) > 0) g.act = (g.act || 0) + Number(m.extra);
    });
    // Lovense no es página para facturar: sin barra (Leonardo, 2026-12-13).
    return Array.from(grupos.values()).filter((g) => !NO_FACTURAN.has(g.pagina.toLowerCase())).sort((a, b) => a.pagina.toLowerCase().localeCompare(b.pagina.toLowerCase()));
}

/* «LiveJasmin» → «Live‹wbr›Jasmin»: con muchas barras el nombre parte en dos renglones. */
const CORTES = { chaturbate: 'Chatur\u00ADbate', streamate: 'Stream\u00ADate', stripchat: 'Strip\u00ADchat' };
function nombrePartible(nombre) {
    // Los de una sola palabra parten con guion suave (Chatur-bate) en vez de a la mitad.
    const texto = CORTES[String(nombre).toLowerCase()] || nombre;
    return escapar(texto).replace(/([a-z])(?=[A-Z0-9])/g, '$1<wbr>');
}

async function refrescarHorasSemana() {
    try {
        const r = await pedir('/api/tiempo-en-linea/semana');
        if (!r || r.segundos_en_linea_semana == null) return;
        if (statsDatos && statsDatos.hoy) statsDatos.hoy.segundos_en_linea_semana = r.segundos_en_linea_semana;
        const linea = $('stats-linea');
        linea.querySelector('b').textContent = horasTexto(r.segundos_en_linea_semana);
        linea.classList.remove('oculto');
    } catch (e) { /* se queda lo guardado */ }
}

async function pintarEstadisticas(soloColores) {
    if (!soloColores || !statsDatos) {
        await revisarCargas();
        let guardado = null;
        try { guardado = JSON.parse(localStorage.getItem(CLAVE_STATS) || 'null'); } catch (e) { guardado = null; }
        const quien = localStorage.getItem('modelo_actual') || '';
        if (guardado && guardado.quien === quien && Date.now() - guardado.cuando < DURA_STATS) {
            statsDatos = guardado.datos;
        } else {
            try {
                statsDatos = await traerEstadisticas();
                try { localStorage.setItem(CLAVE_STATS, JSON.stringify({ quien: quien, cuando: Date.now(), datos: statsDatos })); } catch (e) { /* sin espacio */ }
            } catch (e) {
                if (guardado && guardado.quien === quien) statsDatos = guardado.datos;
                else { $('stats-nota').textContent = 'No se pudo cargar tu producido. Inténtalo más tarde.'; $('stats-nota').classList.remove('oculto'); return; }
            }
        }
    }
    const filas = paginasEstadisticas(statsDatos);
    const suma = (k) => filas.reduce((n, f) => n + (f[k] || 0), 0);
    // El total es el de la app (Meta de la semana); si no llegó, la suma de las páginas.
    const total = statsDatos.hoy && statsDatos.hoy.usd_semana != null ? Number(statsDatos.hoy.usd_semana) : suma('act');
    $('stats-cifra').innerHTML = escapar(usd(total)) + ' <small>USD</small> <span>esta semana</span>';
    // Tiempo en línea de la semana (app de Modelos → Reportes_Diarios, suma de todos sus PCs).
    const seg = statsDatos.hoy ? statsDatos.hoy.segundos_en_linea_semana : null;
    const linea = $('stats-linea');
    if (seg != null) {
        linea.querySelector('b').textContent = horasTexto(seg);
        linea.classList.remove('oculto');
    } else linea.classList.add('oculto');
    // Las horas sin los 30 min guardados (Leonardo, 2026-12-19): si leyó Striphours en otro
    // equipo, aquí salían las de antes. /api/tiempo-en-linea/semana es liviano.
    if (!soloColores) refrescarHorasSemana();
    // El % solo con las páginas que tienen las dos semanas: así no sube o baja por una página sin lectura.
    const comparables = filas.filter((f) => f.act != null && f.prev != null);
    const antes = comparables.reduce((n, f) => n + f.prev, 0);
    const ahora = comparables.reduce((n, f) => n + f.act, 0);
    const variacion = $('stats-var');
    if (antes > 0) {
        const pct = Math.round(((ahora - antes) / antes) * 100);
        variacion.textContent = (pct >= 0 ? '▲ ' : '▼ ') + Math.abs(pct) + ' %';
        variacion.className = 'var ' + (pct >= 0 ? 'sube' : 'baja');
        variacion.title = 'Frente a la semana pasada (' + usd(antes) + ' USD)';
    } else variacion.className = 'var oculto';
    const nota = $('stats-nota');
    const conValor = filas;   // todas sus páginas, también las de 0,00 (2026-12-13)
    if (!conValor.length) {
        $('stats-barras').innerHTML = ''; $('stats-rotulos').innerHTML = '';
        nota.textContent = 'Todavía no hay producido para mostrar.'; nota.classList.remove('oculto');
        return;
    }
    nota.classList.add('oculto');
    const valores = conValor.map((f) => f.act || 0);
    const mayor = Math.max.apply(null, valores.concat([1]));
    // Repartidas a lo ancho; con muchas páginas, más juntas y el nombre más pequeño.
    const n = conValor.length;
    ['stats-barras', 'stats-rotulos'].forEach((id) => {
        $(id).style.gap = (n <= 4 ? 14 : n <= 6 ? 10 : 6) + 'px';
        $(id).classList.toggle('muchas', n > 5);
    });
    $('stats-barras').innerHTML = valores.map((v) =>
        '<div class="' + (v === mayor && v > 0 ? 'max' : '') + '" style="height:' + Math.max(4, Math.round((v / mayor) * 100)) + '%" title="' + usd(v) + ' USD"></div>').join('');
    // Debajo del nombre, los USD de la semana sin «USD» (2026-12-12, Leonardo).
    // El nombre es un botón sutil (2026-12-13): abre el editor para escribir los USD a mano.
    // Stripchat no: sale solo de su API.
    $('stats-rotulos').innerHTML = conValor.map((f, i) => {
        const nombre = nombrePartible(f.pagina);
        const marca = f.manual && Number(f.manual.extra) > 0 ? ' ✎' : '';
        const cab = SOLO_API_STATS.has(f.pagina.toLowerCase())
            ? '<b class="pag fija">' + nombre + '</b>'
            : '<button type="button" class="pag" data-pagina="' + escapar(f.pagina) + '">' + nombre + '</button>';
        return '<span title="' + escapar(f.pagina) + '">' + cab + '<i>' + escapar(usd(valores[i])) + marca + '</i></span>';
    }).join('');
    $('stats-rotulos').querySelectorAll('button.pag').forEach((b) => b.addEventListener('click', () => abrirEditorManual(b.dataset.pagina)));
    if (editorManual && !conValor.some((f) => f.pagina === editorManual.pagina)) cerrarEditorManual();
}

// =======================================================================
// DÓLARES A MANO (Leonardo, 2026-12-13): toca el nombre de una página (no Stripchat) y
// escribe lo de un día o el total de la semana. La api (ingresos_manuales.py) lo junta
// con lo leído y queda el mayor (2026-12-17). En Chaturbate por día solo cuenta hoy:
// la API del día siguiente reescribe lo escrito. Solo estadísticas, nunca la nómina.
// =======================================================================
const SOLO_API_STATS = new Set(['stripchat']);
const INICIALES = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];
let editorManual = null;    // {pagina, modo, dia}

function diasDeLaSemana() {
    // El día de hoy de la api (Colombia); si no llegó, el del teléfono.
    const hoyIso = (statsDatos && statsDatos.hoy && statsDatos.hoy.dia) || new Date().toLocaleDateString('en-CA');
    const hoy = new Date(hoyIso + 'T12:00:00Z');
    const salida = [];
    // El domingo también el sábado anterior: la Noche del sábado sube lo suyo hasta el
    // domingo a las 9:00 a. m. (api inasistencias.py e ingresos_manuales.dia_permitido).
    if (hoy.getUTCDay() === 0) {
        const s = new Date(hoy.getTime() - 86400000);
        salida.push({ iso: s.toISOString().slice(0, 10), inicial: 'S', num: s.getUTCDate(), anterior: true });
    }
    for (let i = 0; i <= hoy.getUTCDay(); i++) {
        const d = new Date(hoy.getTime() - (hoy.getUTCDay() - i) * 86400000);
        salida.push({ iso: d.toISOString().slice(0, 10), inicial: INICIALES[i], num: d.getUTCDate() });
    }
    return salida;
}

function manualDe(pagina) {
    const m = (statsDatos && statsDatos.hoy && statsDatos.hoy.manuales) || {};
    const llave = Object.keys(m).find((k) => k.toLowerCase() === pagina.toLowerCase());
    return llave ? m[llave] : null;
}

function abrirEditorManual(pagina) {
    const m = manualDe(pagina);
    const dias = diasDeLaSemana();
    editorManual = { pagina: pagina, modo: (m && m.modo) || 'dia', dia: dias[dias.length - 1].iso };
    pintarEditorManual();
}

function cerrarEditorManual() {
    editorManual = null;
    $('stats-editor').classList.add('oculto');
    $('stats-editor').innerHTML = '';
}

function pintarEditorManual() {
    const caja = $('stats-editor');
    if (!editorManual) { cerrarEditorManual(); return; }
    const e = editorManual, m = manualDe(e.pagina) || {}, dias = diasDeLaSemana();
    const sabado = (statsDatos && statsDatos.hoy && statsDatos.hoy.manuales_sabado) || {};
    const llaveSabado = Object.keys(sabado).find((k) => k.toLowerCase() === e.pagina.toLowerCase());
    const valorDia = (iso) => {
        const d = dias.find((x) => x.iso === iso);
        if (d && d.anterior) return llaveSabado != null ? Number(sabado[llaveSabado]) : null;
        return m.dias && m.dias[iso] != null ? Number(m.dias[iso]) : null;
    };
    const actual = e.modo === 'dia' ? valorDia(e.dia) : (m.semana != null ? Number(m.semana) : null);
    caja.innerHTML =
        '<div class="em-cab"><b>' + escapar(e.pagina) + '</b><span>Escribe tus USD</span>' +
        '<button type="button" class="em-x" aria-label="Cerrar">✕</button></div>' +
        '<div class="em-modo"><button type="button" data-modo="dia" class="' + (e.modo === 'dia' ? 'on' : '') + '">Por día</button>' +
        '<button type="button" data-modo="semana" class="' + (e.modo === 'semana' ? 'on' : '') + '">Toda la semana</button></div>' +
        (e.modo === 'dia' ? '<div class="em-dias">' + dias.map((d) => {
            const v = valorDia(d.iso);
            return '<button type="button" data-dia="' + d.iso + '" class="' + (d.iso === e.dia ? 'on' : '') + '">' +
                '<small>' + d.inicial + '</small>' + d.num + (v != null ? '<i>' + escapar(usd(v)) + '</i>' : '') + '</button>';
        }).join('') + '</div>' : '') +
        '<label class="em-campo"><input type="number" inputmode="decimal" min="0" step="0.01" placeholder="0,00" value="' +
        (actual != null ? actual : '') + '"><span>USD</span></label>' +
        '<p class="em-nota">' + (e.pagina.toLowerCase() === 'chaturbate' && e.modo === 'dia'
            ? 'Tu marca cuenta hoy; mañana la reemplaza el dato de la API de Chaturbate. '
            : 'Siempre queda el mayor: lo que escribes o lo que lee el sistema. ') + 'No cambia tu pago.</p>' +
        '<div class="em-acciones">' + (actual != null ? '<button type="button" class="em-borrar">Borrar</button>' : '') +
        '<button type="button" class="em-guardar">Guardar</button></div>';
    caja.classList.remove('oculto');
    caja.querySelector('.em-x').addEventListener('click', cerrarEditorManual);
    caja.querySelectorAll('.em-modo button').forEach((b) => b.addEventListener('click', () => { e.modo = b.dataset.modo; pintarEditorManual(); }));
    caja.querySelectorAll('.em-dias button').forEach((b) => b.addEventListener('click', () => { e.dia = b.dataset.dia; pintarEditorManual(); }));
    const campo = caja.querySelector('input');
    caja.querySelector('.em-guardar').addEventListener('click', () => {
        const texto = String(campo.value || '').replace(',', '.').trim();
        const valor = Number(texto);
        if (texto === '' || !isFinite(valor) || valor < 0) { avisar('Escribe los USD (0 o más).', 'malo'); return; }
        guardarManual(valor);
    });
    const borrar = caja.querySelector('.em-borrar');
    if (borrar) borrar.addEventListener('click', () => guardarManual(null));
}

async function guardarManual(valor) {
    const e = editorManual;
    if (!e) return;
    const botones = $('stats-editor').querySelectorAll('button');
    botones.forEach((b) => { b.disabled = true; });
    try {
        await pedir('/api/ingresos-manuales', 'POST', { pagina: e.pagina, modo: e.modo, fecha: e.modo === 'dia' ? e.dia : null, usd: valor });
    } catch (error) {
        botones.forEach((b) => { b.disabled = false; });
        avisar(error.message || 'No se pudo guardar.', 'malo');
        return;
    }
    avisar(valor == null ? 'Listo: lo borramos.' : 'Listo: guardamos tus USD de ' + e.pagina + '.', 'bueno');
    // Lo nuevo sale ya: se vuelve a pedir todo (sin lo guardado de 30 minutos).
    try { localStorage.removeItem(CLAVE_STATS); localStorage.removeItem(CLAVE_DIAS_USD); } catch (err) { /* nada */ }
    statsDatos = null;
    cargarDiasUsd();
    await pintarEstadisticas();
    if (editorManual) pintarEditorManual();
}

// =======================================================================
// ACTUALIZAR EL TIEMPO EN LÍNEA CON UNA CAPTURA (Leonardo, 2026-12-17): la de barras de
// Stripchat (fondo azul, striphours.com) o la de Streamate (fondo blanco, total de la
// semana). La api (tiempo_capturas.py) la lee con Claude y deja el mayor por día. La
// imagen se achica aquí (máx. 1600 px, JPEG) para que suba rápido.
// =======================================================================
function achicarImagen(archivo) {
    return new Promise((resolver, rechazar) => {
        const url = URL.createObjectURL(archivo);
        const img = new Image();
        img.onload = () => {
            const escala = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
            const lienzo = document.createElement('canvas');
            lienzo.width = Math.round(img.naturalWidth * escala);
            lienzo.height = Math.round(img.naturalHeight * escala);
            const ctx = lienzo.getContext('2d');
            ctx.fillStyle = '#fff';
            ctx.fillRect(0, 0, lienzo.width, lienzo.height);
            ctx.drawImage(img, 0, 0, lienzo.width, lienzo.height);
            URL.revokeObjectURL(url);
            resolver(lienzo.toDataURL('image/jpeg', 0.92).split(',')[1]);
        };
        img.onerror = () => { URL.revokeObjectURL(url); rechazar(new Error('No se pudo abrir la imagen.')); };
        img.src = url;
    });
}

// =======================================================================
// BENEFICIOS POR HORAS (Leonardo, 2026-12-18; DINÁMICOS desde 2026-12-20).
// El CEO los administra en la Admin (Administración › Beneficios): nombre, descripción, meta
// de horas, periodo (semanal, quincenal, mensual o promedio de 4 semanas) y categorías. La api
// manda solo los activos de su categoría con su avance (/api/beneficios/mios → beneficios):
// una fila por cada uno (diseño A, 2026-12-21). Estado: % o «¡Ganado!»/«¡Logrado!»;
// los de vigencia «siguiente» (almuerzo) dicen además si lo ganó con el periodo anterior.
// Se guarda 30 minutos como Estadísticas; con una captura nueva se vuelve a pedir.
// =======================================================================
const CLAVE_BENEF = 'pdz_beneficios_2';
const ARO = 2 * Math.PI * 21.5;
const ICONOS_BENEF = {
    gimnasio: '<path d="M17.596 12.768a2 2 0 1 0 2.829-2.829l-1.768-1.767a2 2 0 0 0 2.828-2.829l-2.828-2.828a2 2 0 0 0-2.829 2.828l-1.767-1.768a2 2 0 1 0-2.829 2.829z"/><path d="m2.5 21.5 1.4-1.4"/><path d="m20.1 3.9 1.4-1.4"/><path d="M5.343 21.485a2 2 0 1 0 2.829-2.828l1.767 1.768a2 2 0 1 0 2.829-2.829l-6.364-6.364a2 2 0 1 0-2.829 2.829l1.768 1.767a2 2 0 0 0-2.828 2.829z"/><path d="m9.6 14.4 4.8-4.8"/>',
    almuerzo: '<path d="m13 2-3 11"/><path d="m22 2-8 11"/><ellipse cx="12" cy="13" rx="10" ry="2"/><path d="M2 13a10 10 0 0 0 20 0"/>',
    regalo: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13"/><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5"/>',
};

function horasCortas(seg) {
    const h = Number(seg || 0) / 3600;
    return (Math.round(h * 10) / 10).toLocaleString('es-CO', { maximumFractionDigits: 1 }) + ' h';
}

function llenarAnillo(tarjeta, fraccion) {
    const aro = tarjeta.querySelector('.avance');
    aro.setAttribute('stroke-dasharray', ARO.toFixed(1));
    const off = ARO * (1 - Math.max(0, Math.min(1, fraccion)));
    requestAnimationFrame(() => aro.setAttribute('stroke-dashoffset', off.toFixed(1)));
}

function estadoBeneficio(b) {
    if (b.vigencia === 'siguiente' && b.disfruta) return { texto: '¡Ganado!', listo: true, ganado: true };
    if (b.estado === 'desbloqueado') return { texto: '¡Logrado!', listo: true, ganado: true };
    return { texto: (b.porcentaje || 0) + ' %', listo: false, ganado: false };
}

/* Una fila de la lista (diseño A, 2026-12-21): anillo de 48 px con el ícono, nombre,
   «30,6 / 36 h · promedio 4 semanas», el premio y a la derecha el % o «¡Ganado!». */
function tarjetaBeneficio(b) {
    const esAlmuerzo = b.tipo === 'almuerzo';
    const fila = document.createElement(esAlmuerzo ? 'button' : 'div');
    if (esAlmuerzo) fila.type = 'button';
    fila.className = 'benef';
    const num = (seg) => (Math.round(Number(seg || 0) / 360) / 10).toLocaleString('es-CO', { maximumFractionDigits: 1 });
    const meta = Number(b.meta_h || 0).toLocaleString('es-CO', { maximumFractionDigits: 1 });
    const est = estadoBeneficio(b);
    const periodo = (b.periodo_texto || '').toLowerCase();
    // Leonardo (2026-12-21): si ya lo ganó con la semana pasada, lo disfruta ESTA semana
    // (la que empezó el domingo), no «la semana siguiente».
    let premio = b.premio || '';
    if (est.ganado && b.vigencia === 'siguiente' && b.tipo === 'almuerzo') premio = 'Almuerzo gratis esta semana';
    let detalle = b.descripcion || '';
    if (!est.ganado && b.faltan_seg) detalle = (detalle ? detalle + ' · ' : '') + 'Faltan ' + horasCortas(b.faltan_seg);
    fila.title = detalle + (esAlmuerzo ? (detalle ? ' · ' : '') + 'Toca para ver el menú del día.' : '');
    fila.innerHTML = '<span class="anillo"><svg class="aro" viewBox="0 0 48 48" aria-hidden="true"><circle class="pista" cx="24" cy="24" r="21.5" fill="none" stroke-width="5"/><circle class="avance" cx="24" cy="24" r="21.5" fill="none" stroke-width="5" stroke-linecap="round" stroke-dasharray="135" stroke-dashoffset="135"/></svg>' +
        '<span class="icono">' + ICO(ICONOS_BENEF[b.icono] || ICONOS_BENEF[b.tipo] || ICONOS_BENEF.regalo, 20) + '</span></span>' +
        '<span class="txt"><span class="nom">' + escapar(b.nombre) + '</span>' +
        '<span class="sub"><b>' + escapar(num(b.progreso_seg)) + '</b> / ' + escapar(meta) + ' h' + (periodo ? ' · ' + escapar(periodo) : '') + '</span>' +
        (premio ? '<span class="premio">' + escapar(premio) + '</span>' : '') + '</span>' +
        '<span class="sello' + (est.listo ? ' listo' : '') + '">' + escapar(est.texto) + '</span>';
    if (esAlmuerzo) fila.addEventListener('click', abrirMenuAlmuerzo);
    llenarAnillo(fila, b.meta_seg ? b.progreso_seg / b.meta_seg : 1);
    return fila;
}

async function pintarBeneficios(fresco) {
    const quien = localStorage.getItem('modelo_actual') || '';
    let datos = null, guardado = null;
    try { guardado = JSON.parse(localStorage.getItem(CLAVE_BENEF) || 'null'); } catch (e) { guardado = null; }
    if (!fresco && guardado && guardado.quien === quien && Date.now() - guardado.cuando < DURA_STATS) datos = guardado.datos;
    else {
        try {
            datos = await pedir('/api/beneficios/mios');
            try { localStorage.setItem(CLAVE_BENEF, JSON.stringify({ quien: quien, cuando: Date.now(), datos: datos })); } catch (e) { /* sin espacio */ }
        } catch (e) {
            if (guardado && guardado.quien === quien) datos = guardado.datos; else return;
        }
    }
    const caja = $('beneficios');
    const lista = (datos && datos.beneficios) || [];
    const filas = $('benef-lista');
    filas.innerHTML = '';
    lista.forEach((b) => filas.appendChild(tarjetaBeneficio(b)));
    caja.classList.toggle('oculto', !lista.length);
}

// =======================================================================
// 🍽 MENÚ DEL DÍA (Leonardo, 2026-12-19): tocando el anillo «Almuerzo», la modelo con
// almuerzo disponible (48 h la semana pasada; la semana del 13-dic, la lista inicial) ve
// el menú que subió la Admin (vale hasta las 2:30 p. m.) y escribe su pedido, que queda
// anotado en Seguimiento Almuerzos de la Admin (/api/beneficios/pedido-almuerzo). Ya no va
// al chat de Soporte. La api decide quién puede verlo: /api/beneficios/menu-almuerzo.
// =======================================================================
let abriendoMenu = false;

// 🔔 La campana (js/barra_modelo.js) y el aviso del teléfono (panel.html?menu=1) abren esta misma hoja.
window.abrirMenuAlmuerzo = abrirMenuAlmuerzo;
(function abrirMenuSiLoPiden() {
    const parametros = new URLSearchParams(window.location.search);
    if (!parametros.get('menu')) return;
    parametros.delete('menu');
    const resto = parametros.toString();
    history.replaceState(null, '', window.location.pathname + (resto ? '?' + resto : ''));
    setTimeout(abrirMenuAlmuerzo, 400);
})();

async function abrirMenuAlmuerzo() {
    if (abriendoMenu) return;
    abriendoMenu = true;
    let r;
    try {
        r = await pedir('/api/beneficios/menu-almuerzo');
    } catch (error) {
        avisar(error.message || 'No se pudo abrir el menú.', 'malo');
        return;
    } finally {
        abriendoMenu = false;
    }
    if (!r.disponible) {
        avisar('El menú es para quien ganó el almuerzo con sus horas en línea de la semana pasada.');
        return;
    }
    if (!r.menu) {
        avisar('Todavía no hay menú del día. Vuelve a mirar en un rato.');
        return;
    }
    const vence = new Date(r.menu.vence);
    const capa = document.createElement('div');
    capa.innerHTML = '<div class="hp-velo"></div><div class="hp hoja-menu" role="dialog" aria-label="Menú del día">' +
        '<div class="asa"></div><div class="cab"><h3>Menú del día</h3>' +
        '<button class="x" aria-label="Cerrar">' + ICO('<path d="M6 6l12 12M18 6L6 18"/>', 18) + '</button></div>' +
        '<div class="ayuda">Disponible hoy hasta las ' + escapar(vence.toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit', timeZone: 'America/Bogota' })) + '</div>' +
        '<img class="menu-img" alt="Menú del día">' +
        '<label class="caps pedido-lbl" for="pedido-almuerzo">¿Qué vas a pedir?</label>' +
        '<textarea id="pedido-almuerzo" class="pedido" rows="3" maxlength="500" placeholder="Escribe aquí lo que vas a pedir…"></textarea>' +
        '<div class="nota">Tu pedido queda anotado para Soporte.</div>' +
        '<div class="acciones"><button class="guardar enviar">Enviar pedido</button></div></div>';
    document.body.appendChild(capa);
    capa.querySelector('.menu-img').src = 'data:' + (r.menu.tipo || 'image/jpeg') + ';base64,' + r.menu.imagen;
    const texto = capa.querySelector('.pedido');
    const boton = capa.querySelector('.enviar');
    if (r.pedido) {   // ya pidió hoy: lo ve y lo puede cambiar
        texto.value = r.pedido;
        capa.querySelector('.nota').textContent = 'Ya pediste hoy. Si lo cambias y lo envías, queda el nuevo.';
    }
    function cerrar() {
        capa.remove();
        document.removeEventListener('keydown', tecla);
    }
    const tecla = (e) => { if (e.key === 'Escape') cerrar(); };
    document.addEventListener('keydown', tecla);
    capa.querySelector('.hp-velo').onclick = cerrar;
    capa.querySelector('.x').onclick = cerrar;
    boton.onclick = async () => {
        const pedido = texto.value.trim();
        if (!pedido) { texto.focus(); avisar('Escribe lo que vas a pedir.', 'malo'); return; }
        if (new Date() >= vence) { avisar('El menú de hoy ya cerró (2:30 p. m.).', 'malo'); cerrar(); return; }
        boton.disabled = true;
        boton.textContent = 'Enviando…';
        try {
            // Solo queda anotado en la Admin (Seguimiento Almuerzos › columna «Pedido»).
            // Ya NO va al chat de Soporte (Leonardo, 2026-12-19): Soporte manda todos juntos por WhatsApp.
            await pedir('/api/beneficios/pedido-almuerzo', 'POST', { pedido: pedido });
            avisar('Listo: tu pedido quedó anotado.', 'bueno');
            document.dispatchEvent(new CustomEvent('paradise:almuerzo'));   // la campana se pone al día
            cerrar();
        } catch (error) {
            boton.disabled = false;
            boton.textContent = 'Enviar pedido';
            avisar(error.message || 'No se pudo enviar el pedido.', 'malo');
        }
    };
}


function horasTexto(seg) {
    const h = Math.floor(Number(seg) / 3600), m = Math.floor((Number(seg) % 3600) / 60);
    return h + ' h ' + String(m).padStart(2, '0') + ' min';
}

async function subirCapturaTiempo(archivo, enHoja) {
    const boton = $('stats-actualizar');
    if (!archivo || boton.disabled) return false;
    if (!/^image\//.test(archivo.type)) { avisar('Sube una imagen (captura de pantalla).', 'malo'); return false; }
    boton.disabled = true;
    boton.classList.add('girando');
    if (!enHoja) avisar('Leyendo tus horas… espera unos segundos.');
    let ok = false;
    try {
        const imagen = await achicarImagen(archivo);
        const r = await pedir('/api/tiempo-en-linea/captura', 'POST', { imagen: imagen, tipo: 'image/jpeg' });
        const l = r.lectura || {};
        const leido = l.dias ? Object.values(l.dias).reduce((n, s) => n + s, 0) : (l.semana || 0);
        ok = true;
        avisar('Listo: Striphours marca ' + horasTexto(leido) +
            ' esta semana. Tu tiempo en línea: ' + horasTexto(r.segundos_en_linea_semana || 0) + '.', 'bueno');
        try { localStorage.removeItem(CLAVE_STATS); } catch (err) { /* nada */ }
        statsDatos = null;
        await pintarEstadisticas();
        pintarBeneficios(true);
    } catch (error) {
        avisar(error.message || 'No se pudo leer las horas.', 'malo');
    } finally {
        boton.disabled = false;
        boton.classList.remove('girando');
    }
    return ok;
}

// =======================================================================
// ⟳ ABRE SU PÁGINA DE STRIPHOURS (Leonardo, 2026-12-18): en vez de buscarla, la hoja
// muestra striphours.com/user/<nick>.html (sus nicks de Stripchat, de /api/nomina/mio)
// dentro de la web. La web no puede fotografiar otra página (el navegador no lo deja):
// la modelo hace el pantallazo y lo sube, o en el PC lo pega con Ctrl+V. Striphours no
// prohíbe que lo abran dentro de otra página (sin X-Frame-Options ni CSP, revisado el
// 2026-12-17); si algún día lo prohíbe, queda «Abrir en otra pestaña».
// SOLO STRIPHOURS (Leonardo, 2026-12-18): ya no se leen horas de Streamate. En el PC no
// se usa la galería (en el celular sí: ella toma el pantallazo y lo elige); «Leer horas» fotografía el recuadro, muestra «Leyendo…» en la
// hoja y al terminar la cierra y repinta Estadísticas.
// =======================================================================
function nicksStripchat() {
    const vistos = new Set(), nicks = [];
    const paginas = (statsDatos && statsDatos.mio && statsDatos.mio.paginas) || [];
    paginas.forEach((f) => {
        const nick = String(f.nick || '').trim();
        if (!nick || String(f.plataforma || f.pagina || '').toLowerCase().indexOf('stripchat') < 0) return;
        if (vistos.has(nick.toLowerCase())) return;
        vistos.add(nick.toLowerCase());
        nicks.push(nick);
    });
    return nicks;
}

function urlStriphours(nick) {
    return 'https://www.striphours.com/user/' + encodeURIComponent(nick.toLowerCase()) + '.html';
}

/* BAJAR HASTA LAS BARRAS (Leonardo, 2026-12-18): la página de otro sitio no deja que la
   movamos por dentro, así que el marco es ALTO (ALTO_MARCO px, Striphours no necesita su
   propio scroll y su barra de arriba queda fuera de vista) y lo que se desliza es la caja
   de afuera, que sí es nuestra. Dónde empiezan las barras depende del ancho: en el
   computador la hoja es ancha (dos columnas en Striphours, barras a ~345 px) y en el
   celular las tarjetas van una debajo de otra (~720 px). Son estimaciones: si la modelo
   ajusta la caja, ese punto se guarda para ese ancho y se usa la próxima vez. */
const ALTO_MARCO = 1600;
const CLAVE_BAJADA_SH = 'pdz_striphours_bajada';
function bajadaStriphours(ancho) {
    const tramo = Math.round(ancho / 50) * 50;
    try {
        const g = JSON.parse(localStorage.getItem(CLAVE_BAJADA_SH) || '{}');
        if (g[tramo] != null) return Number(g[tramo]);
    } catch (e) { /* nada */ }
    return ancho >= 760 ? 345 : 720;
}
function guardarBajadaStriphours(ancho, y) {
    const tramo = Math.round(ancho / 50) * 50;
    try {
        const g = JSON.parse(localStorage.getItem(CLAVE_BAJADA_SH) || '{}');
        g[tramo] = Math.round(y);
        localStorage.setItem(CLAVE_BAJADA_SH, JSON.stringify(g));
    } catch (e) { /* nada */ }
}

/* 📷 CAPTURA DE UNA VEZ (Leonardo, 2026-12-18): el navegador no deja leer los píxeles de
   otra página, salvo con «Compartir pantalla» de la PROPIA pestaña (getDisplayMedia,
   preferCurrentTab): Chrome pregunta una vez «¿Compartir esta pestaña?», se toma un solo
   cuadro y se apaga enseguida. Con Region Capture (CropTarget, Chrome/Edge) el cuadro sale
   recortado a la caja de Striphours; sin eso, se recorta con su posición en pantalla.
   Celulares (no tienen getDisplayMedia): se elige el pantallazo de la galería, como antes. */
function puedeCapturarPestana() {
    return !!(navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia) &&
        !/Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
}

async function capturarCaja(caja) {
    const flujo = await navigator.mediaDevices.getDisplayMedia({
        video: { displaySurface: 'browser', frameRate: 5 }, audio: false,
        preferCurrentTab: true, selfBrowserSurface: 'include', surfaceSwitching: 'exclude',
    });
    const [pista] = flujo.getVideoTracks();
    try {
        let recortada = false;
        if (window.CropTarget && pista.cropTo) {
            try { await pista.cropTo(await CropTarget.fromElement(caja)); recortada = true; } catch (e) { recortada = false; }
        }
        const video = document.createElement('video');
        video.muted = true;
        video.playsInline = true;
        video.srcObject = flujo;
        await video.play();
        // Unos cuadros para que se vaya el aviso de Chrome y llegue la imagen recortada.
        await new Promise((r) => setTimeout(r, 700));
        const vw = video.videoWidth, vh = video.videoHeight;
        let sx = 0, sy = 0, sw = vw, sh = vh;
        if (!recortada) {
            const r = caja.getBoundingClientRect();
            const ex = vw / window.innerWidth, ey = vh / window.innerHeight;
            sx = Math.max(0, r.left * ex); sy = Math.max(0, r.top * ey);
            sw = Math.min(vw - sx, r.width * ex); sh = Math.min(vh - sy, r.height * ey);
        }
        const lienzo = document.createElement('canvas');
        lienzo.width = Math.round(sw);
        lienzo.height = Math.round(sh);
        lienzo.getContext('2d').drawImage(video, sx, sy, sw, sh, 0, 0, lienzo.width, lienzo.height);
        const blob = await new Promise((r) => lienzo.toBlob(r, 'image/png'));
        if (!blob) throw new Error('No se pudo tomar la captura.');
        return new File([blob], 'striphours.png', { type: 'image/png' });
    } finally {
        flujo.getTracks().forEach((t) => t.stop());
    }
}

function abrirHojaTiempo() {
    if ($('stats-actualizar').disabled) return;
    const nicks = nicksStripchat();
    const automatica = !!nicks.length && puedeCapturarPestana();
    const capa = document.createElement('div');
    capa.innerHTML = '<div class="hp-velo"></div><div class="hp hoja-tiempo" role="dialog" aria-label="Actualizar tiempo en línea">' +
        '<div class="asa"></div><div class="cab"><h3>Tiempo en línea</h3>' +
        '<button class="x" aria-label="Cerrar">' + ICO('<path d="M6 6l12 12M18 6L6 18"/>', 18) + '</button></div>' +
        (nicks.length
            ? '<div class="ayuda">' + (automatica
                ? 'Cuando se vean las <b>barras amarillas</b> de tus horas, toca <b>Leer horas</b>: Claude las lee y las actualiza. Chrome te preguntará si compartes esta pestaña: elige <b>Compartir</b>.' +
                  ' Si no ves las barras, desliza dentro del recuadro.'
                : 'Cuando se vean las <b>barras amarillas</b> de tus horas: <b>1.</b> toma un pantallazo con los botones del teléfono (encendido + bajar volumen); <b>2.</b> toca <b>Leer horas</b> y elige ese pantallazo (sale de primero). Claude las lee y las actualiza.' +
                  ' Si no ves las barras, desliza dentro del recuadro.') +
              '</div>' +
              (nicks.length > 1 ? '<div class="tabs">' + nicks.map((n, i) => '<button data-n="' + i + '"' + (i ? '' : ' class="on"') + '>' + escapar(n) + '</button>').join('') + '</div>' : '') +
              '<div class="marco-env"><div class="marco-sh"><iframe title="Tus horas en Striphours" referrerpolicy="no-referrer" loading="eager" style="height:' + ALTO_MARCO + 'px"></iframe></div>' +
              '<div class="leyendo oculto"><span>Leyendo…</span></div></div>' +
              '<a class="otra-pestana" target="_blank" rel="noopener noreferrer">¿No carga? Ábrela en otra pestaña ↗</a>'
            : '<div class="ayuda">No tienes un nick de Stripchat en Plataformas. Pídele a tu monitor que lo agregue para ver aquí tus horas.</div>') +
        '<input type="file" class="foto-celular" accept="image/*" hidden>' +
        '<div class="acciones"><button class="guardar subir"' + (nicks.length ? '' : ' disabled') + '>📊 Leer horas</button></div></div>';
    document.body.appendChild(capa);

    const caja = capa.querySelector('.marco-sh');
    const marco = capa.querySelector('iframe');
    const enlace = capa.querySelector('.otra-pestana');
    let colocando = false;
    function bajar() {
        if (!caja) return;
        colocando = true;
        caja.scrollTop = bajadaStriphours(caja.clientWidth);
        setTimeout(() => { colocando = false; }, 300);
    }
    function mostrar(i) {
        if (!marco) return;
        marco.src = urlStriphours(nicks[i]);
        enlace.href = marco.src;
        capa.querySelectorAll('.tabs button').forEach((b) => b.classList.toggle('on', Number(b.dataset.n) === i));
        bajar();
    }
    capa.querySelectorAll('.tabs button').forEach((b) => { b.onclick = () => mostrar(Number(b.dataset.n)); });
    if (caja) {
        marco.addEventListener('load', bajar);
        let espera = 0;
        caja.addEventListener('scroll', () => {
            if (colocando) return;
            clearTimeout(espera);
            espera = setTimeout(() => guardarBajadaStriphours(caja.clientWidth, caja.scrollTop), 600);
        });
    }
    if (nicks.length) mostrar(0);

    function cerrar() {
        capa.remove();
        document.removeEventListener('keydown', tecla);
    }
    let leyendo = false;
    const tecla = (e) => { if (e.key === 'Escape' && !leyendo) cerrar(); };
    document.addEventListener('keydown', tecla);
    capa.querySelector('.hp-velo').onclick = () => { if (!leyendo) cerrar(); };
    capa.querySelector('.x').onclick = () => { if (!leyendo) cerrar(); };
    const boton = capa.querySelector('.subir');
    const letrero = capa.querySelector('.leyendo');
    async function leer(imagen) {
        leyendo = true;
        boton.disabled = true;
        boton.textContent = 'Leyendo…';
        letrero.classList.remove('oculto');
        await subirCapturaTiempo(imagen, true);
        leyendo = false;
        cerrar();
    }
    // Celular (2026-12-18, Leonardo «opción 1»): el pantallazo lo toma ella con los botones
    // del teléfono y aquí solo lo elige; lo demás es igual que en el computador.
    const foto = capa.querySelector('.foto-celular');
    foto.addEventListener('change', () => {
        const archivo = foto.files && foto.files[0];
        foto.value = '';
        if (archivo) leer(archivo);
    });
    boton.onclick = async () => {
        if (!nicks.length || leyendo) return;
        if (!automatica) { foto.click(); return; }
        boton.disabled = true;
        let imagen;
        try {
            imagen = await capturarCaja(caja);
        } catch (error) {
            boton.disabled = false;
            if (!(error && error.name === 'NotAllowedError')) avisar('No se pudo tomar la imagen de tus horas. Inténtalo otra vez.', 'malo');
            return;   // «Cancelar» en el aviso de Chrome: la hoja sigue abierta
        }
        await leer(imagen);
    };
}

$('stats-actualizar').addEventListener('click', abrirHojaTiempo);
$('stats-captura').addEventListener('change', (e) => {
    const archivo = e.target.files && e.target.files[0];
    e.target.value = '';
    subirCapturaTiempo(archivo);
});

// =======================================================================
// NOVEDADES: noticias ancladas + capacitaciones y reuniones
// =======================================================================
let filtroNov = 'todas';
let actividades = [];

function filaActividad(a) {
    const tipo = a.tipo === 'modelos' ? 'Reunión' : a.tipo === 'privada' ? 'Reunión privada' : 'Reunión general';
    const quien = a.responsable ? 'Con ' + a.responsable + (a.tipo === 'modelos' ? (a.para_mi ? ' · es para ti' : ' · puedes ir de refuerzo') : '') : '';
    return '<div class="act"><span class="ic">' + escapar(a.icono || '🗓️') + '</span><span class="cuerpo">' +
        '<span class="caps tipo">' + escapar(tipo) + '</span><span class="cuando"> · ' + escapar(a.cuando || '') + '</span>' +
        '<h4>' + escapar(a.titulo || '') + '</h4>' +
        (quien ? '<p>' + escapar(quien) + '</p>' : '') +
        (a.descripcion ? '<p>' + escapar(a.descripcion) + '</p>' : '') +
        (a.meet ? '<a class="meet" target="_blank" rel="noopener" href="' + escapar(a.meet) + '">🎥 Entrar a la reunión</a>' : '') +
        '</span>' + ((a.nuevo || a.pronto) ? '<span class="punto" role="img" aria-label="Nueva"></span>' : '') + '</div>';
}

function revisarNovedades() {
    const noticias = $('noticias-inicio');
    const lista = $('lista-actividades');
    lista.innerHTML = actividades.slice(0, 6).map(filaActividad).join('');
    const hayNoticias = !!noticias.querySelector('.pub-noticia');
    noticias.classList.toggle('oculto', filtroNov === 'reuniones');
    lista.classList.toggle('oculto', filtroNov === 'noticias' || !actividades.length);
    const visibles = (filtroNov !== 'reuniones' && hayNoticias) || (filtroNov !== 'noticias' && actividades.length);
    $('nov-vacio').classList.toggle('oculto', !!visibles);
    const nuevas = noticias.querySelectorAll('.pub-noticia:not(.hecha)').length + actividades.filter((a) => a.nuevo || a.pronto).length;
    $('nov-nuevas').textContent = nuevas + (nuevas === 1 ? ' nueva' : ' nuevas');
    $('nov-nuevas').classList.toggle('oculto', !nuevas);
}

$('nov-filtros').querySelectorAll('button').forEach((b) => {
    b.onclick = () => {
        filtroNov = b.dataset.f;
        $('nov-filtros').querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
        revisarNovedades();
    };
});

// Las capacitaciones y reuniones del cronograma, con la hora y quién la da.
document.addEventListener('paradise:actividades', (e) => {
    actividades = e.detail || [];
    revisarNovedades();
});
// Si la barra las trajo antes de que este archivo cargara.
(function () {
    const ya = PARADISE_BARRA.actividades() || [];
    if (ya.length) document.dispatchEvent(new CustomEvent('paradise:actividades', { detail: ya }));
})();

// Nohe-IA: la misma regla de la barra de abajo (/api/nohe/estado).
function pintarNohe(activo) { $('nohe').classList.toggle('oculto', !activo); }
try { pintarNohe(localStorage.getItem('pdz_nohe_activo') === '1'); } catch (e) { pintarNohe(false); }
document.addEventListener('paradise:nohe', (e) => pintarNohe(!!e.detail));

// Las preguntas de ejemplo de Nohe-IA cambian cada 5 segundos (Leonardo, 2026-12-10).
const PREGUNTAS_NOHE = [
    '¿Puedo dar mi información personal en Stripchat?',
    '¿Cuánto me van a pagar la próxima nómina?',
    '¿Qué no puedo hacer en Stripchat?',
    '¿Cuánto tengo ahorrado hasta la fecha?',
    'Ayúdame a organizar un plan de trabajo',
    'Un usuario me pide JOI, ¿qué puedo hacer?',
    '¿Cómo son los pagos?',
];
(function rotarPreguntas() {
    const caja = $('nohe-pregunta');
    let i = 0;
    const quieto = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setInterval(() => {
        if (document.hidden) return;
        i = (i + 1) % PREGUNTAS_NOHE.length;
        if (quieto) { caja.textContent = PREGUNTAS_NOHE[i]; return; }
        caja.classList.add('saliendo');
        setTimeout(() => { caja.textContent = PREGUNTAS_NOHE[i]; caja.classList.remove('saliendo'); }, 350);
    }, 5000);
})();

// Cuando llega de la API (otro teléfono la cambió), se repinta.
// La foto de perfil nueva también: es la portada si no eligió otra.
document.addEventListener('paradise:foto', pintarPortada);
document.addEventListener('paradise:personalizacion', () => {
    pintarPortada(); pintarPlan(true); pintarEstadisticas(true);
});
$('btn-portada').onclick = () => abrirPersonalizar('portada');
$('btn-colores').onclick = () => abrirPersonalizar('colores');
pintarSaludo();
pintarPortada();


PARADISE_BARRA.ponerExtra(() => {
    const espera = (estado.datos && estado.datos.turnos && estado.datos.turnos.en_espera) || 0;
    return espera ? '⏳ Tienes <b>' + espera + '</b> turno(s) en lista de espera. Míralos en Room.'
                  : '';
});

// Al cambiar la contraseña desaparece el consejo de cambiarla.
document.addEventListener('paradise:clave', pintarClave);

cargar();

// El inicio abre SIEMPRE arriba, en los mosaicos (el navegador no recuerda
// dónde se quedó la vez anterior).
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
window.scrollTo(0, 0);

// Enlaces viejos a panel.html#perfil: abren el cambio de contraseña.
if (window.location.hash === '#perfil') {
    history.replaceState(null, '', window.location.pathname);
    PARADISE_BARRA.cambiarClave();
}

// Carrusel «Para ti» (diseño D, 2026-12-13): puntos que siguen el deslizado y
// la flecha redonda que avanza una pantalla (al final vuelve al principio).
// 2026-12-20: las tarjetas «asoman» (clase .asoma) hasta que ella desliza o toca la flecha.
(function carrusel() {
    const caja = document.getElementById('accesos'), puntos = document.getElementById('accesos-puntos'), mas = document.getElementById('para-mas');
    if (!caja || !puntos) return;
    let n = 0;
    const pintar = () => {
        const total = Math.max(1, Math.ceil(caja.scrollWidth / Math.max(1, caja.clientWidth) - 0.05));
        if (total !== n) { n = total; puntos.innerHTML = '<span></span>'.repeat(n); }
        const fin = caja.scrollWidth - caja.clientWidth;
        const i = fin <= 1 ? 0 : Math.round(caja.scrollLeft / fin * (n - 1));
        puntos.querySelectorAll('span').forEach((p, k) => p.classList.toggle('on', k === i));
        puntos.style.visibility = n > 1 ? '' : 'hidden';
        if (mas) mas.style.visibility = n > 1 ? '' : 'hidden';
        if (n <= 1) quieto();
    };
    const quieto = () => caja.classList.remove('asoma');
    caja.addEventListener('scroll', pintar, { passive: true });
    caja.addEventListener('scroll', () => { if (caja.scrollLeft > 8) quieto(); }, { passive: true });
    caja.addEventListener('pointerdown', quieto, { once: true });
    window.addEventListener('resize', pintar);
    if (mas) mas.addEventListener('click', () => {
        quieto();
        const fin = caja.scrollWidth - caja.clientWidth;
        caja.scrollTo({ left: caja.scrollLeft >= fin - 4 ? 0 : caja.scrollLeft + caja.clientWidth - 40, behavior: 'smooth' });
    });
    pintar();
})();

})();
