/* ===========================================================================
 * PARADISE · «➕ Contexto» de Nohe-IA, solo para el CEO (personal_nohe.html)
 * ===========================================================================
 *
 *     NoheContexto.montar(boton);   // el botón abre la hoja
 *
 * El CEO le cuenta a Nohe-IA algo que debe saber, ESCRITO o DICTADO, y para
 * quién vale (Todos, Modelos o Personal). Desde el siguiente mensaje entra en
 * su guía (api/nohe.py, Nohe_Ajustes con tipo 'contexto').
 *
 * 🎤 DICTAR usa el reconocimiento de voz del propio navegador (Web Speech API,
 * Chrome y Edge): no se sube ningún audio a PARADISE ni cuesta nada; a la API
 * solo le llega el texto, que el CEO revisa antes de guardar. Donde el
 * navegador no lo trae (Firefox), el botón lo dice.
 *
 *     POST /api/personal/nohe/contexto            {texto, titulo, para, origen}
 *     POST /api/personal/nohe/contexto/archivo    formulario: archivo, para, titulo
 *
 * 📎 ADJUNTAR (2026-12-07): un PDF, TXT o Word (.docx). La API saca el texto y
 * lo guarda como un contexto más (el archivo no se guarda). El título, si no
 * se escribe, es el nombre del archivo.
 *     GET  /api/personal/nohe/ajustes             contextos y respuestas ajustadas
 *     POST /api/personal/nohe/ajustes/{id}/quitar
 */

(function () {
'use strict';

const P = window.Personal;
const esc = P.escapar;
const PARA = [['todos', 'Todos'], ['modelos', 'Modelos'], ['personal', 'Personal']];
const NOMBRE_PARA = { todos: 'Todos', modelos: 'Modelos', personal: 'Personal' };
const Reconocedor = window.SpeechRecognition || window.webkitSpeechRecognition;

function montar(boton) {
    boton.onclick = abrir;
}

function abrir() {
    const capa = document.createElement('div');
    capa.className = 'nc-capa';
    capa.innerHTML =
        '<div class="nc-hoja" role="dialog" aria-label="Darle contexto a Nohe-IA">' +
        '  <div class="nc-cabeza"><b>➕ Darle contexto a Nohe-IA</b>' +
        '    <button type="button" class="nc-cerrar" aria-label="Cerrar">✕</button></div>' +
        '  <p class="nc-ayuda">Escribe, dicta o adjunta (PDF, TXT, Word o una imagen) lo que Nohe-IA debe saber. Lo usa desde el siguiente mensaje. Con una imagen, escribe antes qué muestra: Nohe-IA la enseñará cuando ayude a explicar.</p>' +
        '  <label class="nc-rotulo">Para quién</label>' +
        '  <div class="nc-para">' + PARA.map((p, i) =>
            '<button type="button" data-p="' + p[0] + '" class="' + (i === 0 ? 'activo' : '') + '">' + p[1] + '</button>').join('') +
        '  </div>' +
        '  <input class="nc-titulo" type="text" maxlength="120" placeholder="Título (opcional), ej.: Fiesta de diciembre">' +
        '  <textarea class="nc-texto" rows="7" maxlength="10000" placeholder="Ej.: Desde enero el pago mínimo sube a $120.000."></textarea>' +
        '  <div class="nc-acciones">' +
        '    <button type="button" class="nc-dictar">🎤 Dictar</button>' +
        '    <button type="button" class="nc-adjuntar" title="PDF, TXT, Word (.docx) o imagen (JPG, PNG, WEBP)">📎 Adjuntar</button>' +
        '    <input type="file" class="nc-archivo oculto" accept=".pdf,.txt,.docx,application/pdf,text/plain,' +
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document,.jpg,.jpeg,.png,.webp,.gif,image/*">' +
        '    <span class="nc-estado"></span>' +
        '    <button type="button" class="nc-guardar" disabled>Guardar</button>' +
        '  </div>' +
        '  <div class="nc-lista-titulo">📚 Lo que ya sabe</div>' +
        '  <div class="nc-lista"><div class="nc-vacio">Cargando…</div></div>' +
        '</div>';
    document.body.appendChild(capa);
    const el = (s) => capa.querySelector(s);
    const texto = el('.nc-texto');
    const guardar = el('.nc-guardar');
    const dictar = el('.nc-dictar');
    const estado = el('.nc-estado');
    let para = 'todos';
    let porVoz = false;
    let oyente = null;

    function revisar() { guardar.disabled = !texto.value.trim(); }
    texto.oninput = revisar;

    el('.nc-para').querySelectorAll('button').forEach((b) => {
        b.onclick = () => {
            para = b.dataset.p;
            el('.nc-para').querySelectorAll('button').forEach((x) => x.classList.toggle('activo', x === b));
        };
    });

    function cerrar() {
        if (oyente) { try { oyente.abort(); } catch (e) { /* ya parado */ } }
        capa.remove();
    }
    el('.nc-cerrar').onclick = cerrar;
    capa.addEventListener('click', (e) => { if (e.target === capa) cerrar(); });

    // ------------------------------------------------------------ dictado
    if (!Reconocedor) {
        dictar.title = 'Este navegador no trae dictado. Usa Chrome o Edge.';
    }
    dictar.onclick = () => {
        if (!Reconocedor) {
            P.avisar('Este navegador no trae dictado por voz. Ábrelo en Chrome o Edge.', 'malo');
            return;
        }
        if (oyente) { oyente.stop(); return; }
        const base = texto.value ? texto.value.replace(/\s*$/, ' ') : '';
        let final = '';
        oyente = new Reconocedor();
        oyente.lang = 'es-CO';
        oyente.continuous = true;
        oyente.interimResults = true;
        oyente.onresult = (e) => {
            let parcial = '';
            for (let i = e.resultIndex; i < e.results.length; i++) {
                if (e.results[i].isFinal) final += e.results[i][0].transcript + ' ';
                else parcial += e.results[i][0].transcript;
            }
            texto.value = (base + final + parcial).replace(/\s+$/, parcial ? '' : ' ');
            porVoz = true;
            revisar();
        };
        oyente.onerror = (e) => {
            const motivo = e.error === 'not-allowed' || e.error === 'service-not-allowed'
                ? 'Permite el micrófono para dictar.' : (e.error === 'no-speech' ? 'No te escuché.' : 'Se cortó el dictado.');
            P.avisar(motivo, 'malo');
        };
        oyente.onend = () => {
            oyente = null;
            dictar.textContent = '🎤 Dictar';
            dictar.classList.remove('grabando');
            estado.textContent = porVoz ? 'Revisa el texto antes de guardar' : '';
            texto.value = texto.value.trim();
            revisar();
        };
        try {
            oyente.start();
            dictar.textContent = '⏹ Parar';
            dictar.classList.add('grabando');
            estado.textContent = 'Escuchando…';
        } catch (error) {
            oyente = null;
            P.avisar('No se pudo empezar a dictar.', 'malo');
        }
    };

    // ------------------------------------------------------------ adjuntar
    const adjuntar = el('.nc-adjuntar');
    const archivo = el('.nc-archivo');
    adjuntar.onclick = () => archivo.click();
    archivo.onchange = async () => {
        const elegido = archivo.files && archivo.files[0];
        archivo.value = '';
        if (!elegido) return;
        const esImagen = /\.(jpe?g|png|webp|gif)$/i.test(elegido.name);
        if (!esImagen && !/\.(pdf|txt|docx)$/i.test(elegido.name)) {
            P.avisar(/\.doc$/i.test(elegido.name) ? 'Los Word viejos (.doc) no se leen: guárdalo como .docx.'
                                                  : 'Solo se pueden adjuntar PDF, TXT, Word (.docx) o imágenes.', 'malo');
            return;
        }
        if (elegido.size > 10 * 1024 * 1024) { P.avisar('El archivo pesa más de 10 MB.', 'malo'); return; }
        const formulario = new FormData();
        formulario.append('archivo', elegido);
        formulario.append('para', para);
        formulario.append('titulo', el('.nc-titulo').value.trim());
        if (esImagen) formulario.append('texto', texto.value.trim());
        adjuntar.disabled = true;
        adjuntar.textContent = esImagen ? '📎 Mirando la imagen…' : '📎 Leyendo…';
        estado.textContent = elegido.name;
        try {
            const r = await P.pedirFormulario('/api/personal/nohe/contexto/archivo', formulario);
            if (r.imagen_id) {
                P.avisar('Listo: Nohe-IA ya tiene la imagen «' + elegido.name + '» y la mostrará cuando ayude a explicar.', 'bueno');
                texto.value = '';
                revisar();
            } else {
                P.avisar('Listo: Nohe-IA ya leyó «' + elegido.name + '» (' +
                         Number(r.caracteres || 0).toLocaleString('es-CO') + ' caracteres).', 'bueno');
            }
            el('.nc-titulo').value = '';
            estado.textContent = '';
            cargar();
        } catch (error) {
            estado.textContent = '';
            P.avisar(error.message || 'No se pudo leer el archivo.', 'malo');
        }
        adjuntar.disabled = false;
        adjuntar.textContent = '📎 Adjuntar';
    };

    // ------------------------------------------------------------ guardar
    guardar.onclick = async () => {
        if (oyente) oyente.stop();
        const cuerpo = { texto: texto.value.trim(), titulo: el('.nc-titulo').value.trim(),
                         para: para, origen: porVoz ? 'voz' : 'texto' };
        if (!cuerpo.texto) return;
        guardar.disabled = true;
        guardar.textContent = 'Guardando…';
        try {
            await P.pedir('/api/personal/nohe/contexto', 'POST', cuerpo);
            P.avisar('Listo: Nohe-IA ya lo sabe.', 'bueno');
            texto.value = '';
            el('.nc-titulo').value = '';
            porVoz = false;
            estado.textContent = '';
            cargar();
        } catch (error) {
            P.avisar(error.message || 'No se pudo guardar.', 'malo');
        }
        guardar.textContent = 'Guardar';
        revisar();
    };

    // ------------------------------------------------------------ lista
    async function cargar() {
        const lista = el('.nc-lista');
        try {
            const datos = await P.pedir('/api/personal/nohe/ajustes');
            const items = datos.ajustes || [];
            if (!items.length) { lista.innerHTML = '<div class="nc-vacio">Todavía no le has dado contexto.</div>'; return; }
            lista.innerHTML = items.map((a) => {
                const ctx = a.tipo === 'contexto';
                const icono = ctx ? ({ voz: '🎤', archivo: '📎', imagen: '🖼' }[a.origen] || '📝') : '✏';
                const cabeza = ctx ? (a.titulo || 'Contexto') : ('Respuesta ajustada: ' + (a.pregunta || ''));
                return '<div class="nc-item"><div class="nc-item-cabeza"><span>' + icono + ' <b>' + esc(cabeza) +
                    '</b></span><small>' + esc(NOMBRE_PARA[a.para] || a.para) + ' · ' + esc(String(a.cuando || '').slice(0, 10)) +
                    '</small></div>' + (a.archivo ? '<div class="nc-item-archivo">📎 ' + esc(a.archivo) + '</div>' : '') +
                    (a.imagen_id ? '<div class="nohe-img-caja"><img class="nohe-img nc-miniatura" data-img="' + esc(a.imagen_id) + '" alt="Imagen"></div>' : '') +
                    '<div class="nc-item-texto' + (a.archivo ? ' largo' : '') + '">' + esc(a.respuesta).replace(/\n/g, '<br>') +
                    '</div><button type="button" class="nc-quitar" data-id="' + esc(a.id) + '">Quitar</button></div>';
            }).join('');
            if (window.NoheLIA && NoheLIA.cargarImagenes) NoheLIA.cargarImagenes(lista, '/api/personal/nohe', 'token_personal');
            lista.querySelectorAll('.nc-quitar').forEach((b) => {
                b.onclick = async () => {
                    b.disabled = true;
                    try {
                        await P.pedir('/api/personal/nohe/ajustes/' + encodeURIComponent(b.dataset.id) + '/quitar', 'POST');
                        cargar();
                    } catch (error) {
                        b.disabled = false;
                        P.avisar(error.message || 'No se pudo quitar.', 'malo');
                    }
                };
            });
        } catch (error) {
            lista.innerHTML = '<div class="nc-vacio">' + esc(error.message || 'No se pudo cargar.') + '</div>';
        }
    }
    cargar();
    texto.focus();
}

window.NoheContexto = { montar: montar, abrir: abrir };
})();
