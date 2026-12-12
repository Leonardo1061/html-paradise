/* ===========================================================================
 * PARADISE · Tema personalizable de la web de modelos (2026-12-09)
 * ===========================================================================
 * Leonardo aprobó el diseño cobre (lienzo «Dashboard modelos · propuesta
 * cobre»): la modelo elige en el Inicio (botón «Colores») un tema o escribe
 * sus 8 colores, y TODA la web sigue esa configuración. Las letras se ponen
 * claras u oscuras solas según el fondo (luminancia > 0,36 = fondo claro →
 * letra #2B211E; si no, blanca). Nunca negro puro: el oscuro es #2B211E.
 *
 * Va en el <head> de cada página de la modelo, ANTES de las hojas de estilo,
 * para que no se vea un parpadeo con los colores viejos:
 *
 *     <script src="js/tema.js"></script>
 *
 * Se guarda en este teléfono (localStorage «pdz_tema»). Pone variables
 * --t-* en <html>; css/tema_modelo.css y los colores de cada página las usan
 * con el color viejo de respaldo: var(--t-tarjeta, #141416). La web del
 * personal no carga este archivo, así que allá sigue el negro y dorado.
 */
(function () {
    'use strict';

    const OSCURO = '#2B211E';
    const CLAVE = 'pdz_tema';

    const PRESETS = {
        cobre:     { n: 'Cobre',     arriba: '#B98463', abajo: '#F6E9DD', tarjetas: '#FFFFFF', acento: '#A8602F', bitIni: '#7E4321', bitFin: '#B0764B', barra: '#2B211E', flor: '#6E3F22' },
        atardecer: { n: 'Atardecer', arriba: '#9A8CC0', abajo: '#FBC3BE', tarjetas: '#F4EFF1', acento: '#8E6F8A', bitIni: '#837A94', bitFin: '#B5606A', barra: '#5E4A58', flor: '#5E4A58' },
        lino:      { n: 'Lino',      arriba: '#DCCBB8', abajo: '#FFFFFF', tarjetas: '#FFFFFF', acento: '#8C6A55', bitIni: '#E8DCCD', bitFin: '#D2BCA5', barra: '#3A2E27', flor: '#9A7A63' },
        rosa:      { n: 'Rosa',      arriba: '#D9A3A0', abajo: '#FBE6E0', tarjetas: '#FFFFFF', acento: '#B0606A', bitIni: '#F1C9C4', bitFin: '#E3A6A6', barra: '#5A2E33', flor: '#7A4A4A' },
        espresso:  { n: 'Espresso',  arriba: '#2B211E', abajo: '#9A5F35', tarjetas: '#3A2A22', acento: '#D9A27A', bitIni: '#5A3524', bitFin: '#A8602F', barra: '#140D0A', flor: '#E8C9AE' },
    };
    const CAMPOS = [
        ['arriba', 'Fondo arriba'], ['abajo', 'Fondo abajo'], ['tarjetas', 'Tarjetas'], ['acento', 'Acento'],
        ['bitIni', 'Bitácora inicio'], ['bitFin', 'Bitácora final'], ['barra', 'Barra inferior'], ['flor', 'Flor'],
    ];

    // ----------------------------------------------------------- colores
    const valido = (h) => typeof h === 'string' && /^#[0-9a-fA-F]{6}$/.test(h);
    const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
    const hex = (v) => '#' + v.map((x) => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')).join('').toUpperCase();
    function lum(h) {
        const v = rgb(h).map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); });
        return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
    }
    const contraste = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
    const lerp = (a, b, t) => { const x = rgb(a), y = rgb(b); return hex(x.map((v, i) => v + (y[i] - v) * t)); };
    const mezcla = (a, b) => lerp(a, b, 0.5);
    const claro = (h) => lum(h) > 0.36;
    const tinta = (h) => (claro(h) ? OSCURO : '#FFFFFF');
    const suave = (h) => (claro(h) ? 'rgba(43,33,30,.68)' : 'rgba(255,255,255,.78)');
    const alfa = (h, a) => 'rgba(' + rgb(h).join(',') + ',' + a + ')';
    // Los iconos PNG de la web son blancos: sobre un fondo claro se oscurecen.
    const filtro = (h) => (claro(h) ? 'brightness(0) opacity(.82)' : 'none');

    // Acerca `a` hacia `b` lo más que se pueda (hasta t) sin cambiar si es claro u oscuro.
    function hacia(a, b, t) {
        for (; t > 0.01; t -= 0.05) { const x = lerp(a, b, t); if (claro(x) === claro(a)) return x; }
        return a;
    }
    function cabecera(c) {
        const ini = hacia(c.arriba, lerp(c.acento, OSCURO, claro(c.arriba) ? 0 : 0.3), 0.85);
        const fin = hacia(c.arriba, claro(c.arriba) ? '#FFFFFF' : c.abajo, 0.7);
        return 'linear-gradient(100deg,' + alfa(ini, 0.96) + ' 0%,' + alfa(c.arriba, 0.92) + ' 50%,' + alfa(fin, 0.92) + ' 100%)';
    }

    // Cabecera en movimiento (2026-12-12, Leonardo: «que se muevan igual que la
    // Bitácora»): los mismos colores de la cabecera en una tira 3 veces más ancha,
    // repetidos como en --t-bit-mov, para deslizarla de lado a lado.
    function cabeceraMov(c) {
        const ini = alfa(hacia(c.arriba, lerp(c.acento, OSCURO, claro(c.arriba) ? 0 : 0.3), 0.85), 0.96);
        const mid = alfa(c.arriba, 0.92);
        const fin = alfa(hacia(c.arriba, claro(c.arriba) ? '#FFFFFF' : c.abajo, 0.7), 0.92);
        return 'linear-gradient(110deg,' + ini + ' 0%,' + fin + ' 25%,' + mid + ' 50%,' + fin + ' 75%,' + ini + ' 100%)';
    }

    // ------------------------------------------------------ guardar/leer
    function leer() {
        try {
            const t = JSON.parse(localStorage.getItem(CLAVE) || 'null');
            if (t && t.col && CAMPOS.every(([k]) => valido(t.col[k]))) {
                return { tema: t.tema || '', col: t.col, flor: t.flor !== false };
            }
        } catch (e) { /* tema dañado: el de fábrica */ }
        return { tema: 'cobre', col: Object.assign({}, PRESETS.cobre), flor: true };
    }

    function guardar(t) {
        try { localStorage.setItem(CLAVE, JSON.stringify({ tema: t.tema || '', col: t.col, flor: t.flor !== false })); } catch (e) { /* sin espacio */ }
        aplicar(t);
    }

    // ------------------------------------------------- variables --t-*
    function variables(c) {
        const card = c.tarjetas, ac = c.acento;
        const cardClaro = claro(card);
        const fondoMid = mezcla(c.arriba, c.abajo);
        const bitMid = mezcla(c.bitIni, c.bitFin);
        const tintaCard = tinta(card);
        // El acento como letra sobre la tarjeta: si no se lee, se acerca a la tinta.
        let acTexto = ac;
        for (let t = 0.15; contraste(acTexto, card) < 3.2 && t <= 0.9; t += 0.15) acTexto = lerp(ac, tintaCard, t);
        return {
            '--t-arriba': c.arriba, '--t-abajo': c.abajo, '--t-fondo-mid': fondoMid,
            '--t-fondo': 'linear-gradient(200deg,' + c.arriba + ' 0%,' + fondoMid + ' 45%,' + c.abajo + ' 100%)',
            '--t-fondo-texto': tinta(fondoMid), '--t-fondo-tenue': suave(fondoMid), '--t-fondo-icono': filtro(fondoMid),

            '--t-tarjeta': card, '--t-tarjeta-velo': alfa(card, 0.94),
            '--t-tarjeta-alto': lerp(card, tintaCard, cardClaro ? 0.045 : 0.07),
            '--t-hoja': cardClaro ? lerp(card, c.abajo, 0.35) : card,
            '--t-borde': cardClaro ? 'rgba(43,33,30,.13)' : 'rgba(255,255,255,.15)',
            '--t-texto': tintaCard, '--t-tenue': suave(card),
            '--t-apagado': cardClaro ? 'rgba(43,33,30,.5)' : 'rgba(255,255,255,.52)',
            '--t-icono': filtro(card),
            '--t-sombra': cardClaro ? '0 10px 24px -14px rgba(43,33,30,.35), 0 2px 6px -2px rgba(43,33,30,.08)'
                                    : '0 10px 24px -14px rgba(0,0,0,.65), 0 2px 6px -2px rgba(0,0,0,.3)',

            '--t-acento': ac, '--t-acento-icono': filtro(ac), '--t-acento-rgb': rgb(ac).join(', '), '--t-sobre-acento': tinta(ac),
            '--t-acento-texto': acTexto, '--t-acento-velo': alfa(ac, 0.14),
            '--t-acento-hondo': lerp(ac, OSCURO, 0.35),
            '--t-degradado': 'linear-gradient(135deg,' + lerp(ac, '#FFFFFF', 0.16) + ' 0%,' + ac + ' 50%,' + lerp(ac, OSCURO, 0.22) + ' 100%)',
            '--t-anillo': alfa(tinta(ac) === '#FFFFFF' ? '#FFFFFF' : OSCURO, 0.2),

            '--t-bit': 'linear-gradient(90deg,' + c.bitIni + ' 0%,' + c.bitFin + ' 100%)',
            // Bitácora en movimiento (2026-12-10, Leonardo): los mismos dos colores
            // repetidos en una tira 3 veces más ancha que la tarjeta; el CSS la
            // desliza despacio de lado a lado (panel.html, .bitacora).
            '--t-bit-mov': 'linear-gradient(110deg,' + c.bitIni + ' 0%,' + c.bitFin + ' 25%,' +
                           mezcla(c.bitIni, c.bitFin) + ' 50%,' + c.bitFin + ' 75%,' + c.bitIni + ' 100%)',
            '--t-bit-texto': tinta(bitMid), '--t-bit-chip': claro(bitMid) ? 'rgba(43,33,30,.12)' : 'rgba(255,255,255,.28)',

            '--t-barra': c.barra, '--t-barra-texto': claro(c.barra) ? 'rgba(43,33,30,.72)' : 'rgba(255,255,255,.74)',
            '--t-barra-activo': claro(c.barra) ? OSCURO : '#FFFFFF', '--t-barra-icono': filtro(c.barra),

            // Cabecera fija en degradado (2026-12-10, Leonardo: «queda muy plano»):
            // del tono del acento al Fondo arriba y luego hacia el Fondo abajo,
            // sin cruzar el umbral claro/oscuro para que la letra se siga leyendo.
            '--t-cabecera': cabecera(c), '--t-cabecera-mov': cabeceraMov(c), '--t-cabecera-texto': tinta(c.arriba),
            '--t-cabecera-tenue': suave(c.arriba), '--t-cabecera-icono': filtro(c.arriba),

            '--t-flor': c.flor,
        };
    }

    function aplicar(t) {
        t = t || leer();
        const raiz = document.documentElement;
        const vars = variables(t.col);
        Object.keys(vars).forEach((k) => raiz.style.setProperty(k, vars[k]));
        raiz.classList.add('pdz-tema');
        raiz.classList.toggle('pdz-tema-oscuro', !claro(t.col.tarjetas));
        raiz.classList.toggle('pdz-sin-flor', t.flor === false);
        raiz.style.colorScheme = claro(t.col.tarjetas) ? 'light' : 'dark';
        const meta = document.querySelector('meta[name="theme-color"]');
        if (meta) meta.setAttribute('content', t.col.arriba);
    }

    window.PdzTema = {
        PRESETS: PRESETS, CAMPOS: CAMPOS, OSCURO: OSCURO,
        leer: leer, guardar: guardar, aplicar: aplicar,
        valido: valido, claro: claro, tinta: tinta, suave: suave, lerp: lerp, alfa: alfa, mezcla: mezcla,
    };

    aplicar(leer());
    // La meta theme-color se lee después de este script: se repinta al cargar.
    document.addEventListener('DOMContentLoaded', () => aplicar(leer()));
})();
