/* BOT NOHE-IA (Leonardo, 2026-12-10): el formulario de bot_nohe.html.
 *
 * BLOQUES = [CONTRATO] con api nohe_estilo.py (CAMPOS): mismos nombres de bloque y campo.
 * tipo: 'texto' (una línea), 'area' (varias líneas), 'chips' (varias opciones + «otro»),
 *       'uno' (una sola opción), 'emojis' (tabla de emojis para tocar; se guarda como texto
 *       «😈 🔥 💋», igual que antes, así la API no cambia: voz.emojis texto de hasta 120).
 * GET /api/nohe-estilo trae lo guardado; POST lo guarda. Mientras escribe, borrador en
 * localStorage `pdz_bot_nohe_borrador` (por modelo: está en CLAVES_MODELO de js/config.js).
 */
(function () {
'use strict';
const token = localStorage.getItem('token_sesion');
if (!token) { window.location.href = PARADISE.URL_LOGIN; return; }

const CLAVE_BORRADOR = 'pdz_bot_nohe_borrador';

// 2ª ronda (Leonardo, 2026-12-10): bloque «Hoy» arriba (vence solo al otro día, no cuenta en el avance),
// bloque 5 «Preguntas difíciles» y en el 3: público vs privado, juguetes, países/idiomas.
const BLOQUES = [
    { id: 'hoy', extra: true, titulo: 'Hoy en tu transmisión',
      sub: 'Ropa, juguete conectado, show del día… Se borra sola mañana.',
      campos: [
        { id: 'texto', tipo: 'area', rot: '¿Qué hay hoy?',
          ayuda: 'Nohe-IA lo usa solo hoy para conversar de lo que de verdad está pasando.',
          ph: 'ej. lencería roja, Lush conectado, goal = baile sexy, hoy cumplo 1 año en Stripchat' },
      ] },
    { id: 'voz', titulo: 'Voz, estilo de escritura y «huella digital»',
      sub: 'Para que no suene robótica y sea igual a como hablas en cámara.',
      campos: [
        { id: 'arquetipos', tipo: 'chips', rot: 'Tu vibra o arquetipo principal', ayuda: 'Puedes marcar varias.',
          opciones: ['Dulce / GFE', 'Dominante / sarcástica', 'Juguetona / brat', 'Misteriosa', 'Tierna / tímida',
                     'Sensual / elegante', 'Divertida / loca'], otro: 'arquetipo_otro', otroPh: 'Otra (escríbela)' },
        { id: 'apodos_usa', tipo: 'texto', rot: '¿Cómo llamas a tus usuarios?', ph: 'ej. babe, amor, daddy, cielo, rey' },
        { id: 'apodos_odia', tipo: 'texto', rot: 'Apodos que detestas usar', ph: 'ej. papi, bebé' },
        { id: 'mayusculas', tipo: 'uno', rot: '¿Cómo escribes?',
          opciones: ['Todo en minúsculas', 'Con mayúsculas normales', 'A veces EN MAYÚSCULAS para enfatizar'] },
        { id: 'puntuacion', tipo: 'uno', rot: 'Puntuación y largo',
          opciones: ['Signos de puntuación correctos', 'Mensajes cortos divididos en varios', 'Casi sin signos'] },
        { id: 'risa', tipo: 'texto', rot: '¿Cómo te ríes por texto?', ph: 'ej. jajaja, jsjsjs, hahaha, lol, lmao' },
        { id: 'emojis', tipo: 'emojis', rot: 'Tus emojis favoritos',
          ayuda: 'Toca los que más usas (ideal entre 5 y 8; máximo 12). Tócalo otra vez para quitarlo.' },
        { id: 'frecuencia_emojis', tipo: 'uno', rot: '¿Cada cuánto usas emojis?',
          opciones: ['En casi todos los mensajes', 'A veces', 'Casi nunca'] },
        { id: 'muletillas', tipo: 'area', rot: 'Muletillas y jerga',
          ayuda: 'Expresiones tuyas, modismos de tu región o palabras que repites mucho en cámara.',
          ph: 'ej. «uy no», «parce», «qué rico», «mmm»' },
        { id: 'ingles', tipo: 'uno', rot: 'Tu nivel REAL de inglés en cámara',
          ayuda: 'Muy importante: si Nohe-IA escribe un inglés perfecto y tú hablas básico, los usuarios notan que es un bot.',
          opciones: ['No hablo inglés', 'Básico (A1–A2)', 'Spanglish', 'Intermedio', 'Avanzado / fluido'] },
        { id: 'ingles_nota', tipo: 'texto', rot: 'Algo más sobre tu inglés', ph: 'ej. uso traductor, digo «yes baby» y «thank you so much»' },
        { sub: 'Escribe con tus propias palabras cómo responderías' },
        { id: 'ej_saludo', tipo: 'area', rot: '1. Saludar a un usuario nuevo que acaba de seguirte' },
        { id: 'ej_cumplido', tipo: 'area', rot: '2. Responder a un cumplido sobre tu cuerpo' },
        { id: 'ej_rechazo', tipo: 'area', rot: '3. Rechazar algo que no haces sin perder al cliente' },
        { id: 'ej_privado', tipo: 'area', rot: '4. Invitar a alguien a un show privado o exclusivo' },
        { id: 'ej_despedida', tipo: 'area', rot: '5. Despedirte al terminar el día' },
      ] },
    { id: 'lore', titulo: 'Personalidad, gustos e historia segura',
      sub: 'Para conversar natural y crear conexión sin inventar cosas que contradigan lo que dices en vivo.',
      campos: [
        { id: 'intereses', tipo: 'area', rot: 'Intereses y hobbies reales',
          ph: 'Música, series, videojuegos, deportes, comida favorita, mascotas, rutinas…' },
        { id: 'rasgos', tipo: 'area', rot: 'Rasgos de tu imagen',
          ph: 'Tatuajes, piercings, color de pelo, acento, estilo de ropa, detalles por los que te elogian…' },
        { id: 'puede_decir', tipo: 'area', rot: 'Lo que SÍ puede contar de tu personaje',
          ph: 'ej. edad artística 23, soy de Sudamérica, estudio diseño, me encanta bailar' },
        { id: 'nunca_revelar', tipo: 'area', rot: 'Lo que NUNCA puede revelar ni inventar',
          ph: 'ej. nombre real, ciudad exacta, redes personales, si tengo hijos' },
        { id: 'temas', tipo: 'area', rot: 'Temas favoritos de charla', ayuda: 'De qué te encanta hablar cuando la sala está tranquila.' },
      ] },
    { id: 'comercial', titulo: 'Preferencias, límites y estrategia comercial',
      sub: 'Hacia dónde debe llevar Nohe-IA la conversación.',
      campos: [
        { id: 'especialidades', tipo: 'chips', rot: 'Fetiches, roles y especialidades que disfrutas',
          opciones: ['Roleplay', 'Pies', 'Cosplay', 'JOI', 'Dominación suave', 'Baile', 'GFE', 'Lencería', 'Juguetes / Lovense'],
          otro: 'especialidad_otra', otroPh: 'Otras (escríbelas)' },
        { id: 'limites', tipo: 'area', rot: 'Límites estrictos', ayuda: 'Prácticas, temas o peticiones que nunca aceptas.' },
        { id: 'actitud_rechazo', tipo: 'uno', rot: '¿Cómo quieres rechazarlos?',
          opciones: ['Desvío coqueto', 'Broma sarcástica', 'Corte seco y directo'] },
        { id: 'objetivos', tipo: 'chips', rot: '¿A qué debe empujar Nohe-IA?', ayuda: 'Tu objetivo principal en el chat. Puedes marcar varios.',
          opciones: ['Que entre a mi próximo live', 'Llevarlo a privado', 'Reservar un Exclusive en Streamate',
                     'Comprar videos o fotos personalizadas', 'Unirse a mi Fan Club', 'Enviar tip para subir el tono'],
          otro: 'objetivo_otro', otroPh: 'Otro (escríbelo)' },
        { id: 'horario', tipo: 'texto', rot: 'Tu horario habitual', ph: 'ej. lunes a viernes de 2 p. m. a 8 p. m.' },
        { id: 'zona', tipo: 'texto', rot: 'Zona horaria', ph: 'Colombia (UTC−5)', defecto: 'Colombia (UTC−5)' },
        { id: 'precios', tipo: 'area', rot: 'Precios o menú básico',
          ayuda: 'Lo que Nohe-IA puede mencionar, o si debe mandar al tip menu de tu perfil.',
          ph: 'ej. video personalizado 5 min = 300 tk; para lo demás, revisa mi tip menu 😘' },
        { id: 'publico_privado', tipo: 'area', rot: '¿Qué haces en público y qué solo en privado?',
          ayuda: 'Así Nohe-IA sabe cuándo decir «eso lo hacemos en privado».',
          ph: 'ej. en público baile y lencería; topless y juguetes solo en privado o Exclusive' },
        { id: 'juguetes', tipo: 'chips', rot: 'Juguetes que tienes',
          opciones: ['Lovense Lush', 'Lovense Nora', 'Lovense Domi', 'Lovense Ferri', 'Handy', 'Fuckmachine', 'Dildo', 'Vibrador', 'Plug'],
          otro: 'juguete_otro', otroPh: 'Otros juguetes (escríbelos)' },
        { id: 'juguetes_niveles', tipo: 'area', rot: '¿Qué hace cada nivel de tokens?',
          ph: 'ej. 1–9 tk suave, 10–49 medio, 50–99 fuerte, 100+ ola 30 s' },
        { id: 'paises', tipo: 'texto', rot: 'Países o idiomas de los que más te dan propina',
          ph: 'ej. Estados Unidos y Alemania; latinos en español' },
      ] },
    { id: 'negativas', titulo: 'Lo que Nohe-IA NO debe hacer',
      sub: 'Prohibiciones y cómo tratar a cada tipo de usuario.',
      campos: [
        { id: 'frases_prohibidas', tipo: 'area', rot: 'Frases que jamás dirías',
          ph: 'ej. «espero que estés teniendo un excelente día», «será un placer»' },
        { id: 'largo', tipo: 'uno', rot: 'Largo máximo de cada mensaje',
          opciones: ['1 línea', '2 líneas', '3 líneas'] },
        { id: 'trato_vip', tipo: 'area', rot: 'Trato a VIP y habituales', ph: 'ej. más cálida y cercana, recordarle lo que me contó' },
        { id: 'trato_gratis', tipo: 'area', rot: 'Trato a usuarios gratis o que no dan propina',
          ph: 'ej. coqueta pero breve, sin sexting largo sin propina' },
        { id: 'picardia', tipo: 'uno', rot: 'Picardía permitida en texto gratis',
          ayuda: 'Hasta dónde sube el tono antes de frenar y pedir propina o llevarlo a privado.',
          opciones: ['Muy suave', 'Coqueta', 'Atrevida', 'Muy atrevida'] },
        { id: 'picardia_nota', tipo: 'texto', rot: 'Algo más sobre eso', ph: 'ej. si pide más, que mande tip o vamos a privado' },
      ] },
    { id: 'dificiles', titulo: 'Preguntas difíciles',
      sub: 'Donde más clientes se pierden. Escribe cómo respondes tú.',
      campos: [
        { id: 'ob_real', tipo: 'area', rot: '«¿Eres real?» / «¿eres un bot?»' },
        { id: 'ob_novio', tipo: 'area', rot: '«¿Tienes novio?»' },
        { id: 'ob_contacto', tipo: 'area', rot: '«Dame tu WhatsApp / Instagram»' },
        { id: 'ob_gratis', tipo: 'area', rot: '«Muéstrame gratis»' },
        { id: 'ob_caro', tipo: 'area', rot: '«¿Por qué tan caro?»' },
        { id: 'ob_vernos', tipo: 'area', rot: '«¿Nos vemos en persona?»' },
      ] },
];
const BLOQUES_AVANCE = BLOQUES.filter((b) => !b.extra);

// Tabla de emojis (2026-12-10): los que más se usan en chats de cam, por grupos.
const EMOJIS = [
    ['Coqueta', '😈 😏 😘 😉 😜 😛 🤭 🙈 🫦 👅 💋 👄 😍 🥰 🤤 🥵 😳 🫣 😇 🤫'],
    ['Corazones', '❤️ 🧡 💛 💚 💙 💜 🖤 🤍 💕 💖 💗 💓 💞 💘 💝 ❤️‍🔥 💔'],
    ['Risa y caras', '😂 🤣 😅 😆 😁 😊 🙂 🥹 😌 🤗 🤔 🙄 😒 😤 😭 🥺 😴 🤪 😎 🤩'],
    ['Picante', '🔥 💦 🍑 🍒 🍆 🍌 🍓 🌶️ 💥 ✨ 💫 ⭐ 🌟 👀 👙 👠 🩱 🎀 🛁 🛏️'],
    ['Gestos', '👋 👍 👌 🤞 🤙 🫶 🙏 👏 💪 🤘 ✌️ 🫰 💅 👑'],
    ['Dinero y show', '💰 💸 💎 🎁 🎉 🥂 🍾 🎥 📸 📱 🎮 🎶 🎧 💃'],
    ['Otros', '🦋 🌸 🌹 🌷 🌙 ☀️ 🌈 🍫 🍭 🍷 ☕ 🐱 🐶 🐰 👻 💤'],
];
const MAX_EMOJIS = 12;

function separarEmojis(texto) {
    const t = String(texto || '');
    let partes;
    if (window.Intl && Intl.Segmenter) {
        partes = [...new Intl.Segmenter('es', { granularity: 'grapheme' }).segment(t)].map((x) => x.segment);
    } else {
        partes = t.split(/\s+/);
    }
    const vistos = [];
    partes.map((x) => x.trim()).forEach((x) => { if (x && !vistos.includes(x)) vistos.push(x); });
    return vistos;
}

function pintarElegidos(caja, lista) {
    caja.querySelectorAll('.emojis-tabla button').forEach((b) => b.classList.toggle('on', lista.includes(b.dataset.e)));
    const res = caja.querySelector('.emojis-elegidos');
    res.innerHTML = lista.length
        ? '<span>' + lista.length + ' elegidos:</span> <b>' + escapar(lista.join(' ')) + '</b>'
        : '<span>Aún no eliges ninguno.</span>';
}

let datos = {};
BLOQUES.forEach((b) => { datos[b.id] = {}; });
let cambios = false;
// SOLO LO QUE TOCÓ (2026-12-27): el estudio también edita este perfil desde la Admin y manda el último
// cambio. Por eso se guarda y se deja en borrador únicamente {bloque: {campo: valor}} de lo que ella cambió.
let tocados = {};
const $ = (id) => document.getElementById(id);

function diaLocal() {
    const d = new Date();
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
}

function escapar(t) {
    return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function vacio(v) { return Array.isArray(v) ? !v.length : !String(v == null ? '' : v).trim(); }
function igual(a, b) { return (vacio(a) && vacio(b)) || JSON.stringify(a) === JSON.stringify(b); }

function lleno(bloque) {
    const d = datos[bloque.id] || {};
    const campos = bloque.campos.filter((c) => c.id);
    const con = campos.filter((c) => {
        const v = d[c.id];
        return Array.isArray(v) ? v.length : String(v || '').trim();
    }).length;
    return con / campos.length;
}

function pintarAvance() {
    let completos = 0;
    BLOQUES.forEach((b) => {
        const listo = lleno(b) >= 0.6;
        if (listo && !b.extra) completos++;
        $('bloque-' + b.id).classList.toggle('listo', listo);
    });
    $('avance-texto').textContent = completos + ' de ' + BLOQUES_AVANCE.length + ' bloques';
    $('avance-barra').style.width = Math.round(completos * 100 / BLOQUES_AVANCE.length) + '%';
}

function htmlCampo(bloque, c) {
    if (c.sub) return '<div class="subtitulo">' + escapar(c.sub) + '</div>';
    const d = datos[bloque.id] || {};
    const nombre = bloque.id + '.' + c.id;
    let h = '<div class="campo">';
    h += (c.tipo === 'chips' || c.tipo === 'uno')
        ? '<span class="rot">' + escapar(c.rot) + '</span>'
        : '<label for="c-' + nombre + '">' + escapar(c.rot) + '</label>';
    if (c.ayuda) h += '<p class="ayuda">' + escapar(c.ayuda) + '</p>';
    if (c.tipo === 'texto') {
        const v = d[c.id] != null && d[c.id] !== '' ? d[c.id] : (c.defecto || '');
        h += '<input type="text" id="c-' + nombre + '" data-b="' + bloque.id + '" data-c="' + c.id + '" value="' +
            escapar(v) + '" placeholder="' + escapar(c.ph || '') + '" autocomplete="off">';
    } else if (c.tipo === 'emojis') {
        const lista = separarEmojis(d[c.id]);
        h += '<div class="emojis" data-b="' + bloque.id + '" data-c="' + c.id + '">' +
            '<div class="emojis-elegidos"></div><div class="emojis-tabla">' +
            EMOJIS.map(([grupo, lista2]) => '<div class="emojis-grupo">' + escapar(grupo) + '</div>' +
                lista2.split(' ').map((e) => '<button type="button" class="' + (lista.includes(e) ? 'on' : '') +
                    '" data-e="' + escapar(e) + '" aria-label="' + escapar(e) + '">' + escapar(e) + '</button>').join('')).join('') +
            '</div></div>';
    } else if (c.tipo === 'area') {
        h += '<textarea id="c-' + nombre + '" data-b="' + bloque.id + '" data-c="' + c.id + '" placeholder="' +
            escapar(c.ph || '') + '">' + escapar(d[c.id] || '') + '</textarea>';
    } else {
        const marcadas = c.tipo === 'chips' ? (Array.isArray(d[c.id]) ? d[c.id] : []) : [d[c.id] || ''];
        h += '<div class="chips" data-b="' + bloque.id + '" data-c="' + c.id + '" data-tipo="' + c.tipo + '">' +
            c.opciones.map((o) => '<button type="button" class="' + (marcadas.includes(o) ? 'on' : '') + '" data-v="' +
                escapar(o) + '">' + escapar(o) + '</button>').join('') + '</div>';
        if (c.otro) {
            h += '<input type="text" data-b="' + bloque.id + '" data-c="' + c.otro + '" value="' + escapar(d[c.otro] || '') +
                '" placeholder="' + escapar(c.otroPh || 'Otro') + '" autocomplete="off">';
        }
    }
    return h + '</div>';
}

function pintar() {
    $('bloques').innerHTML = BLOQUES.map((b, i) =>
        '<section class="bloque" id="bloque-' + b.id + '">' +
        '<button type="button" class="cab" data-abrir="' + b.id + '"><span class="num">' + (b.extra ? '☀' : BLOQUES_AVANCE.indexOf(b) + 1) + '</span>' +
        '<span><b>' + escapar(b.titulo) + '</b><small>' + escapar(b.sub) + '</small></span>' +
        '<svg class="ico flecha" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></button>' +
        '<div class="cuerpo">' + b.campos.map((c) => htmlCampo(b, c)).join('') + '</div></section>').join('');
    // Los campos con valor por defecto cuentan como escritos.
    document.querySelectorAll('#bloques input[data-c]').forEach((el) => {
        if (el.value) datos[el.dataset.b][el.dataset.c] = el.value;
    });
    document.querySelectorAll('#bloques .emojis').forEach((caja) =>
        pintarElegidos(caja, separarEmojis(datos[caja.dataset.b][caja.dataset.c])));
    pintarAvance();
}

function escribirBorrador() {
    try {
        if (cambios) localStorage.setItem(CLAVE_BORRADOR, JSON.stringify(Object.assign({ _dia: diaLocal(), _v: 2 }, tocados)));
        else localStorage.removeItem(CLAVE_BORRADOR);
    } catch (e) { /* sin espacio: da igual */ }
}

function tocar(bloque, campo) {
    (tocados[bloque] = tocados[bloque] || {})[campo] = datos[bloque][campo];
    cambios = true;
    escribirBorrador();
    pintarAvance();
    estado('');
}

function estado(texto, error) {
    const e = $('estado');
    e.textContent = texto || '';
    e.classList.toggle('error', !!error);
}

$('bloques').addEventListener('click', (ev) => {
    const cab = ev.target.closest('[data-abrir]');
    if (cab) { cab.parentElement.classList.toggle('abierto'); return; }
    const emoji = ev.target.closest('.emojis-tabla button');
    if (emoji) {
        const caja = emoji.closest('.emojis');
        const d = datos[caja.dataset.b];
        let lista = separarEmojis(d[caja.dataset.c]);
        const e = emoji.dataset.e;
        if (lista.includes(e)) lista = lista.filter((x) => x !== e);
        else if (lista.length >= MAX_EMOJIS) { estado('Máximo ' + MAX_EMOJIS + ' emojis: quita uno para poner otro.', true); return; }
        else lista.push(e);
        d[caja.dataset.c] = lista.join(' ');
        pintarElegidos(caja, lista);
        tocar(caja.dataset.b, caja.dataset.c);
        return;
    }
    const boton = ev.target.closest('.chips button');
    if (!boton) return;
    const caja = boton.parentElement;
    const d = datos[caja.dataset.b];
    if (caja.dataset.tipo === 'uno') {
        const ya = boton.classList.contains('on');
        caja.querySelectorAll('button').forEach((b) => b.classList.remove('on'));
        if (!ya) boton.classList.add('on');
        d[caja.dataset.c] = ya ? '' : boton.dataset.v;
    } else {
        boton.classList.toggle('on');
        d[caja.dataset.c] = [...caja.querySelectorAll('button.on')].map((b) => b.dataset.v);
    }
    tocar(caja.dataset.b, caja.dataset.c);
});

$('bloques').addEventListener('input', (ev) => {
    const el = ev.target;
    if (!el.dataset || !el.dataset.c) return;
    datos[el.dataset.b][el.dataset.c] = el.value;
    tocar(el.dataset.b, el.dataset.c);
});

async function pedir(metodo, cuerpo) {
    const r = await fetch(PARADISE.API_URL + '/api/nohe-estilo', {
        method: metodo, cache: 'no-store',
        headers: { 'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json' },
        body: cuerpo ? JSON.stringify(cuerpo) : undefined });
    if (r.status === 401) { PARADISE.olvidar('token_sesion'); window.location.href = PARADISE.URL_LOGIN; throw new Error('sesion'); }
    let j = {};
    try { j = await r.json(); } catch (e) { /* nada */ }
    if (!r.ok) throw new Error(j.detail || 'No se pudo guardar. Revisa tu conexión e inténtalo de nuevo.');
    return j;
}

$('btn-guardar').addEventListener('click', async () => {
    const boton = $('btn-guardar');
    boton.disabled = true;
    boton.textContent = 'Guardando…';
    try {
        const enviado = JSON.parse(JSON.stringify(tocados));
        // Con `cambios` la api no mira lo demás; los bloques enteros son para una api sin actualizar.
        const r = await pedir('POST', Object.assign({}, datos, { cambios: enviado }));
        // Lo que siguió escribiendo mientras se guardaba queda pendiente.
        Object.keys(enviado).forEach((b) => {
            Object.keys(enviado[b]).forEach((c) => { if (igual(tocados[b][c], enviado[b][c])) delete tocados[b][c]; });
            if (!Object.keys(tocados[b]).length) delete tocados[b];
        });
        cambios = Object.keys(tocados).length > 0;
        escribirBorrador();
        estado(r.mensaje || 'Guardado.');
        boton.textContent = 'Guardado ✓';
        setTimeout(() => { boton.textContent = 'Guardar'; }, 2500);
    } catch (error) {
        estado(error.message, true);
        boton.textContent = 'Guardar';
    } finally {
        boton.disabled = false;
    }
});

window.addEventListener('beforeunload', (ev) => {
    if (cambios) { ev.preventDefault(); ev.returnValue = ''; }
});

// LO QUE APRENDIÓ (2026-12-11): /api/nohe-estilo/aprendido (+ /quitar). Al instante, sin «Guardar».
let aprendido = [];
function pintarAprendido() {
    const lista = $('ap-lista');
    if (!aprendido.length) {
        lista.innerHTML = '<p class="ap-vacio">Todavía nada. En Stripchat, escribe debajo de una sugerencia qué no dirías tú.</p>';
        return;
    }
    lista.innerHTML = aprendido.map((a) => '<div class="ap-item"><div>' + escapar(a.comentario) +
        (a.es ? '<small>Sobre: «' + escapar(a.es) + '»</small>' : '') + '</div>' +
        '<button type="button" data-quitar-ap="' + escapar(a.id) + '">Quitar</button></div>').join('');
}

async function pedirAprendido(ruta, cuerpo) {
    const r = await fetch(PARADISE.API_URL + '/api/nohe-estilo/aprendido' + ruta, {
        method: 'POST', cache: 'no-store',
        headers: { 'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json' },
        body: JSON.stringify(cuerpo) });
    let j = {};
    try { j = await r.json(); } catch (e) { /* nada */ }
    if (!r.ok) throw new Error(j.detail || 'No se pudo guardar. Revisa tu conexión.');
    return j;
}

async function ensenar() {
    const campo = $('ap-texto');
    const comentario = campo.value.trim();
    if (comentario.length < 2) return;
    $('ap-enviar').disabled = true;
    try {
        const r = await pedirAprendido('', { comentario });
        aprendido.unshift(r.aprendido);
        campo.value = '';
        pintarAprendido();
        estado('Listo. Nohe-IA ya lo aprendió.');
    } catch (error) { estado(error.message, true); }
    $('ap-enviar').disabled = false;
}
$('ap-enviar').addEventListener('click', ensenar);
$('ap-texto').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); ensenar(); } });
$('ap-lista').addEventListener('click', async (ev) => {
    const b = ev.target.closest('[data-quitar-ap]');
    if (!b) return;
    b.disabled = true;
    try {
        await pedirAprendido('/quitar', { id: b.dataset.quitarAp });
        aprendido = aprendido.filter((a) => a.id !== b.dataset.quitarAp);
        pintarAprendido();
    } catch (error) { estado(error.message, true); b.disabled = false; }
});

async function cargar() {
    let borrador = null, delEstudio = false, cargo = false;
    const nuevos = {};
    try { borrador = JSON.parse(localStorage.getItem(CLAVE_BORRADOR) || 'null'); } catch (e) { borrador = null; }
    try {
        const r = await pedir('GET');
        BLOQUES.forEach((b) => { datos[b.id] = Object.assign({}, r[b.id] || {}); });
        aprendido = Array.isArray(r.aprendido) ? r.aprendido : [];
        delEstudio = !!r.editado_por_estudio;
        cargo = true;
    } catch (error) {
        if (error.message !== 'sesion') estado('No se pudo traer lo que guardaste. Revisa tu conexión.', true);
    }
    if (borrador && typeof borrador === 'object' && borrador._dia !== diaLocal()) delete borrador.hoy;
    if (borrador && typeof borrador === 'object') {
        // Lo que escribió y no alcanzó a guardar gana. Un borrador de antes (sin _v) traía el perfil entero,
        // no lo que cambió: si después lo editó el estudio, solo rellena lo que esté vacío.
        BLOQUES.forEach((b) => Object.keys(borrador[b.id] || {}).forEach((c) => {
            const suyo = borrador[b.id][c], guardado = datos[b.id][c];
            if (borrador._v !== 2 && (igual(suyo, guardado) || vacio(suyo) || (delEstudio && !vacio(guardado)))) return;
            (nuevos[b.id] = nuevos[b.id] || {})[c] = suyo;
        }));
    }
    // Lo que alcanzó a escribir mientras cargaba también gana.
    [nuevos, tocados].forEach((de) => Object.keys(de).forEach((b) => Object.assign(datos[b], de[b])));
    Object.keys(tocados).forEach((b) => { nuevos[b] = Object.assign({}, nuevos[b], tocados[b]); });
    tocados = nuevos;
    cambios = Object.keys(tocados).length > 0;
    if (cambios) estado('Tienes cambios sin guardar.');
    if (cargo) escribirBorrador();
    pintar();
    pintarAprendido();
    const primero = BLOQUES_AVANCE.find((b) => lleno(b) < 0.6) || BLOQUES_AVANCE[0];
    $('bloque-' + primero.id).classList.add('abierto');
}

pintar();
pintarAprendido();
cargar();
})();
