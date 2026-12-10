/* ===========================================================================
 * PARADISE · Reacciones y enlaces de los chats (js/chat.js y js/chat_personal.js)
 * ===========================================================================
 *
 * REACCIONES (Leonardo, 2026-10-17)
 * ---------------------------------
 * Mantener el dedo sobre un mensaje (o clic derecho en el ordenador) saca una
 * barra con los emojis. Tocar uno lo pone; tocar el que ya tienes lo quita.
 * Es el MISMO campo que usan los dos escritorios (`reacciones` del mensaje,
 * una llave por persona: 'modelo' o 'monitor:Nombre'), así que lo que pone la
 * modelo en la web lo ve el monitor en el escritorio y al revés. La API manda
 * en cada vuelta de «nuevos» las reacciones que cambiaron.
 *
 * La barra también trae «📋 Copiar»: copia el texto del mensaje (con sus
 * enlaces), que en el teléfono es lo que se busca al mantener el dedo.
 *
 * RESPONDER (Leonardo, 2026-12-10; estilo WhatsApp)
 * -------------------------------------------------
 * La misma barra trae «↩ Responder»; en el ordenador sale además una flechita
 * al pasar el ratón por el mensaje y en el teléfono basta deslizarlo hacia la
 * derecha. Encima de la caja de escribir aparece la franja «Respondiendo a…»
 * con ✕ para cancelar. El mensaje nuevo lleva `responde_a` (la API copia el
 * autor y el texto del citado) y se pinta con la franja de la cita encima;
 * tocarla lleva al mensaje original si está cargado.
 *
 * ENLACES
 * -------
 * `enlazar(texto)` convierte lo que parece una dirección (https://…, www.…)
 * en un enlace que se abre en otra pestaña. El resto sigue siendo texto: nada
 * del mensaje se mete como HTML.
 */

(function () {
'use strict';

// El orden es el de la barra. Los mismos que en los escritorios y en la API.
const EMOJIS = ['❤️', '👍', '😂', '😮', '😢', '🙏', '🔥', '👏', '😍', '🎉'];
const MS_PRESION = 450;              // lo que hay que mantener el dedo
const TOLERANCIA_PX = 10;            // moverse más que esto es hacer scroll

const PATRON_ENLACE = /\b((?:https?:\/\/|www\.)[^\s<>"']+)/gi;
const COLA_SOBRANTE = /[.,;:!?)\]}»"']+$/;

function direccion(enlace) {
    return /^https?:\/\//i.test(enlace) ? enlace : 'https://' + enlace;
}

/* El texto como nodos: texto normal y <a> para cada dirección. */
function enlazar(texto) {
    const fragmento = document.createDocumentFragment();
    const cadena = String(texto == null ? '' : texto);
    let desde = 0;
    cadena.replace(PATRON_ENLACE, (coincidencia, _g, posicion) => {
        // «mira esto: https://x.com/a.» -> el punto final no es del enlace.
        const sobra = (coincidencia.match(COLA_SOBRANTE) || [''])[0];
        const enlace = coincidencia.slice(0, coincidencia.length - sobra.length);
        if (!enlace) return coincidencia;
        if (posicion > desde) fragmento.appendChild(document.createTextNode(cadena.slice(desde, posicion)));
        const a = document.createElement('a');
        a.className = 'chat-enlace';
        a.href = direccion(enlace);
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.textContent = enlace;
        fragmento.appendChild(a);
        desde = posicion + enlace.length;
        return coincidencia;
    });
    if (desde < cadena.length) fragmento.appendChild(document.createTextNode(cadena.slice(desde)));
    return fragmento;
}

function limpio(mapa) {
    const salida = {};
    Object.keys(mapa || {}).forEach((k) => { if (EMOJIS.indexOf(mapa[k]) >= 0) salida[k] = mapa[k]; });
    return salida;
}

function iguales(a, b) {
    const x = limpio(a), y = limpio(b);
    const kx = Object.keys(x).sort(), ky = Object.keys(y).sort();
    return kx.length === ky.length && kx.every((k, i) => k === ky[i] && x[k] === y[k]);
}

/* Las fichas «❤️ 2» debajo de la burbuja, o null si no hay ninguna. */
function fila(mapa, miClave, alPulsar) {
    const conteo = {};
    const reacciones = limpio(mapa);
    Object.keys(reacciones).forEach((k) => { conteo[reacciones[k]] = (conteo[reacciones[k]] || 0) + 1; });
    const mia = reacciones[miClave] || '';
    const presentes = EMOJIS.filter((e) => conteo[e]);
    if (!presentes.length) return null;
    const caja = document.createElement('div');
    caja.className = 'chat-reacciones';
    presentes.forEach((emoji) => {
        const ficha = document.createElement('button');
        ficha.type = 'button';
        ficha.className = 'chat-ficha' + (emoji === mia ? ' mia' : '');
        ficha.textContent = conteo[emoji] > 1 ? emoji + ' ' + conteo[emoji] : emoji;
        ficha.title = emoji === mia ? 'Quitar tu reacción' : 'Reaccionar con ' + emoji;
        if (alPulsar) ficha.onclick = (e) => { e.stopPropagation(); alPulsar(emoji === mia ? '' : emoji); };
        else ficha.disabled = true;
        caja.appendChild(ficha);
    });
    return caja;
}

// ------------------------------------------------------------- la barra
let abierta = null;

function cerrar() {
    if (!abierta) return;
    abierta.remove();
    abierta = null;
    document.removeEventListener('pointerdown', fuera, true);
    window.removeEventListener('scroll', cerrar, true);
}

function fuera(e) {
    if (abierta && !abierta.contains(e.target)) cerrar();
}

async function copiar(texto) {
    try {
        await navigator.clipboard.writeText(texto);
        return true;
    } catch (error) {
        // Navegadores viejos o sin permiso: el truco de siempre.
        const area = document.createElement('textarea');
        area.value = texto;
        area.style.position = 'fixed';
        area.style.opacity = '0';
        document.body.appendChild(area);
        area.select();
        let ok = false;
        try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
        area.remove();
        return ok;
    }
}

/* opciones: {mia: '❤️'|'', alElegir(emoji) (null = sin reacciones), texto, avisar} */
function mostrarBarra(x, y, opciones) {
    cerrar();
    const barra = document.createElement('div');
    barra.className = 'chat-barra-emojis';
    if (opciones.alElegir) {
        EMOJIS.forEach((emoji) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'emoji' + (emoji === opciones.mia ? ' mia' : '');
            b.textContent = emoji;
            b.onclick = () => { cerrar(); opciones.alElegir(emoji === opciones.mia ? '' : emoji); };
            barra.appendChild(b);
        });
    }
    if (opciones.alResponder) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'accion';
        b.textContent = '↩ Responder';
        b.onclick = () => { cerrar(); opciones.alResponder(); };
        barra.appendChild(b);
    }
    if (opciones.texto) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'accion';
        b.textContent = '📋 Copiar';
        b.onclick = async () => {
            cerrar();
            const ok = await copiar(opciones.texto);
            if (opciones.avisar) opciones.avisar(ok ? 'Mensaje copiado.' : 'No se pudo copiar.', ok ? 'bueno' : 'malo');
        };
        barra.appendChild(b);
    }
    if (!barra.children.length) return;
    document.body.appendChild(barra);
    abierta = barra;
    // Encima del dedo, sin salirse de la pantalla.
    const ancho = barra.offsetWidth, alto = barra.offsetHeight;
    const izquierda = Math.max(8, Math.min(x - ancho / 2, window.innerWidth - ancho - 8));
    const arriba = y - alto - 14 < 8 ? y + 18 : y - alto - 14;
    barra.style.left = izquierda + 'px';
    barra.style.top = Math.max(8, Math.min(arriba, window.innerHeight - alto - 8)) + 'px';
    setTimeout(() => {
        document.addEventListener('pointerdown', fuera, true);
        window.addEventListener('scroll', cerrar, true);
    }, 0);
}

/* Mantener presionado o clic derecho sobre `elemento` abre la barra.
   `opciones()` se pide en ese momento: así la reacción «mía» está al día. */
function gestos(elemento, opciones) {
    let reloj = null, inicio = null;
    const soltar = () => { clearTimeout(reloj); reloj = null; };
    elemento.addEventListener('pointerdown', (e) => {
        if (e.button !== 0 || e.target.closest('a, button, audio, video, .chat-ficha')) return;
        inicio = { x: e.clientX, y: e.clientY };
        soltar();
        reloj = setTimeout(() => {
            reloj = null;
            if (navigator.vibrate) { try { navigator.vibrate(15); } catch (err) { /* da igual */ } }
            // Que el texto no quede seleccionado debajo de la barra.
            try { window.getSelection().removeAllRanges(); } catch (err) { /* da igual */ }
            mostrarBarra(inicio.x, inicio.y, opciones());
        }, MS_PRESION);
    });
    elemento.addEventListener('pointermove', (e) => {
        if (reloj && inicio && (Math.abs(e.clientX - inicio.x) > TOLERANCIA_PX ||
                                Math.abs(e.clientY - inicio.y) > TOLERANCIA_PX)) soltar();
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((t) => elemento.addEventListener(t, soltar));
    elemento.addEventListener('contextmenu', (e) => {
        // En el teléfono el menú del sistema sale con la presión larga: se
        // cambia por la barra. Sobre un enlace se deja el del navegador.
        if (e.target.closest('a')) return;
        e.preventDefault();
        soltar();
        mostrarBarra(e.clientX, e.clientY, opciones());
    });
}

document.addEventListener('keydown', (e) => { if (e.key === 'Escape') cerrar(); });

// ===================================================================
// RESPONDER
// ===================================================================
const ROTULO_TIPO = { foto: '📷 Foto', audio: '🎤 Nota de voz', video: '🎬 Video', pdf: '📄 Documento' };
const DESLIZAR_PX = 64;                 // lo que hay que arrastrar para responder

/* La cita que se guarda/pinta a partir de un mensaje de la lista. */
function citaDe(m, autor) {
    const adjunto = m.adjunto || null;
    let tipo = '';
    if (m.imagen || (adjunto && adjunto.tipo === 'imagen')) tipo = 'foto';
    else if (adjunto && ROTULO_TIPO[adjunto.tipo]) tipo = adjunto.tipo;
    return { id: m.id, autor: autor || '', texto: String(m.texto || '').slice(0, 200),
             tipo: tipo, de_modelo: !!m.de_modelo };
}

/* «📷 Foto · texto», o solo el texto, o solo el rótulo. */
function resumenCita(c) {
    const texto = String((c && c.texto) || '').replace(/\s+/g, ' ').trim();
    const rotulo = ROTULO_TIPO[(c && c.tipo) || ''] || '';
    if (rotulo && texto) return rotulo.split(' ')[0] + ' ' + texto;
    return texto || rotulo || 'Mensaje';
}

/* La franja de la cita DENTRO de la burbuja. `alPulsar(id)` lleva al original. */
function cita(c, autor, alPulsar) {
    const caja = document.createElement(alPulsar ? 'button' : 'div');
    if (alPulsar) {
        caja.type = 'button';
        caja.title = 'Ir al mensaje';
        caja.onclick = (e) => { e.stopPropagation(); alPulsar(c.id); };
    }
    caja.className = 'chat-cita';
    const quien = document.createElement('b');
    quien.textContent = autor || c.autor || '';
    const texto = document.createElement('span');
    texto.textContent = resumenCita(c);
    caja.appendChild(quien);
    caja.appendChild(texto);
    return caja;
}

/* «Respondiendo a…» encima de la caja de escribir, con ✕ para cancelar.
   `c` null la quita. */
function previaRespuesta(contenedor, c, autor, alCancelar) {
    if (!contenedor) return;
    contenedor.innerHTML = '';
    contenedor.classList.toggle('oculto', !c);
    if (!c) return;
    const franja = cita(c, autor, null);
    contenedor.appendChild(franja);
    const x = document.createElement('button');
    x.type = 'button';
    x.className = 'quitar';
    x.title = 'Cancelar respuesta';
    x.textContent = '✕';
    x.onclick = alCancelar;
    contenedor.appendChild(x);
}

/* Lleva al mensaje original y lo ilumina un momento. */
function irA(lista, id, avisar) {
    const fila = lista && Array.from(lista.querySelectorAll('[data-id]')).find((f) => f.dataset.id === id);
    if (!fila) {
        if (avisar) avisar('El mensaje original ya no está en la pantalla.', 'malo');
        return;
    }
    fila.scrollIntoView({ block: 'center', behavior: 'smooth' });
    fila.classList.remove('resaltado');
    void fila.offsetWidth;                         // para que la animación vuelva a empezar
    fila.classList.add('resaltado');
    setTimeout(() => fila.classList.remove('resaltado'), 1600);
}

/* La flechita ↩ al pasar el ratón (ordenador) y deslizar a la derecha (teléfono). */
function gestoResponder(fila, globo, alResponder) {
    const flecha = document.createElement('button');
    flecha.type = 'button';
    flecha.className = 'chat-btn-responder';
    flecha.title = 'Responder';
    flecha.textContent = '↩';
    flecha.onclick = (e) => { e.stopPropagation(); alResponder(); };
    fila.appendChild(flecha);

    let x0 = null, y0 = null, dx = 0, horizontal = null;
    globo.addEventListener('touchstart', (e) => {
        if (e.touches.length !== 1) return;
        x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; dx = 0; horizontal = null;
    }, { passive: true });
    globo.addEventListener('touchmove', (e) => {
        if (x0 === null) return;
        const mx = e.touches[0].clientX - x0, my = e.touches[0].clientY - y0;
        if (horizontal === null && (Math.abs(mx) > 8 || Math.abs(my) > 8)) horizontal = Math.abs(mx) > Math.abs(my) && mx > 0;
        if (!horizontal) return;
        dx = Math.max(0, Math.min(mx, DESLIZAR_PX + 20));
        globo.style.transform = 'translateX(' + dx + 'px)';
        fila.classList.toggle('deslizando', dx >= DESLIZAR_PX);
    }, { passive: true });
    const soltar = () => {
        if (x0 === null) return;
        const listo = horizontal && dx >= DESLIZAR_PX;
        x0 = null;
        globo.style.transition = 'transform .15s';
        globo.style.transform = '';
        setTimeout(() => { globo.style.transition = ''; }, 160);
        fila.classList.remove('deslizando');
        if (listo) {
            if (navigator.vibrate) { try { navigator.vibrate(12); } catch (err) { /* da igual */ } }
            alResponder();
        }
    };
    globo.addEventListener('touchend', soltar);
    globo.addEventListener('touchcancel', soltar);
}

window.Reacciones = {
    EMOJIS: EMOJIS, enlazar: enlazar, fila: fila, gestos: gestos,
    iguales: iguales, limpio: limpio, cerrar: cerrar,
    citaDe: citaDe, resumenCita: resumenCita, cita: cita, previaRespuesta: previaRespuesta,
    irA: irA, gestoResponder: gestoResponder,
};
})();
