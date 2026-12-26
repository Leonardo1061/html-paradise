# PARADISE · Web

Las páginas que usan las modelos y el personal administrativo desde el navegador. Sitio
**estático**: solo HTML, CSS y JavaScript. Desplegado en Render.

    https://paradise-go1a.onrender.com

## El mapa del proyecto

| Pieza | Repositorio | Dónde vive |
|---|---|---|
| Páginas web (esto) | `html-paradise` | `paradise-go1a.onrender.com` |
| API | `api` (privado) | `api-v03l.onrender.com` |
| Escritorio del monitor | `1.PARADISE_ADMIN` | .exe en los equipos del estudio |
| Escritorio de las modelos | `2.PARADISE_MODEL` | .exe en los equipos de las modelos |

Las cuatro piezas hablan con la MISMA base de Firestore.

## Páginas

| Archivo | Qué es |
|---|---|
| `index.html` | Login por **cédula + contraseña**. Es la portada del sitio |
| `panel.html` | **Inicio** (rediseño negro y dorado, 2026-11-15): seis mosaicos, capacitaciones y reuniones, y el chat con el estudio |
| `seguimiento.html` | **Seguimiento**: los números y la gráfica de su semana (lo que antes era el inicio). La bitácora está pendiente |
| `pagos.html` | **Pagos**: pestañas 💳 Recibos y 💵 Mi producido (`js/producido.js`) |
| `convenios.html` | **Convenios** (`js/convenios.js`, `/api/convenios`): los descuentos con empresas aliadas que carga el CEO, en tarjetas como la SexShop con buscador y «Más info» (foto grande, descripción, requisitos y contacto) (teléfonos, @instagram y enlaces se pueden tocar) |
| `personal_bancos.html`, `personal_facturas.html` | Web del personal, solo rol **Contable** (2026-12-21, `js/bancos_personal.js`, `js/facturas_personal.js`, `/api/personal/contabilidad/…`): cuentas de banco de las modelos (agregar, editar, inscribir, desactivar, borrar y elegir la de la nómina), y Gastos y presupuesto de la Admin en solo lectura con descarga de facturas y comprobantes. Cada factura pagada le llega como aviso (push y campana) |
| `personal_convenios.html` | Web del personal › ☰ › **Convenios** (solo el CEO, `js/convenios_personal.js`, `/api/personal/convenios`): crear, editar, ocultar y borrar. El menú ☰ ya no repite los módulos de la barra de abajo: Inicio, Convenios (CEO) y lo de la cuenta |
| `sexshop.html`, `capacitaciones.html`, `rank.html` | Pantallas nuevas del rediseño. Todavía sin API: muestran «Próximamente» (Capacitaciones sí lista las reuniones del cronograma) |
| `css/tema_dorado.css` | El tema negro y dorado común a todas las páginas de la modelo. Va después del `<style>` de cada página |
| `img/` | Logo, fondo e iconos del rediseño |
| `js/votacion.js` | **Votación «Mejor Monitor del Año 2026»** (2026-12-26, `/api/votacion`): banner en el Inicio y votación anónima en pantalla completa; Paradise, Satélites, Tropic e Imperio, un solo envío, mientras el CEO la tenga abierta |
| `turnos.html` | Pre-agendamiento y toma de cupos de la semana |
| `plan.html` | **Plan de trabajo** (TUS SHOWS): la misma pantalla del programa de escritorio |
| `fotografia.html` | **Fotografía**: malla del fotógrafo (agendarse y cancelar) y portafolio de estilos |
| `dashboard.html` | Tablero de métricas. Hoy con datos de ejemplo |
| `js/barra_modelo.js` | Arriba a la derecha de todas sus páginas: la ⚙️ **tuerca** (cambiar contraseña, alerta de prueba, salir) y la 🔔 **campana** con sus tickets; y el botón 🎫 **TICKET CEO** de la barra de abajo |

**Rediseño 2026-11-15.** La cabecera fija (☰ menú, foto, logo, nombre, jornada, 🔔, ⚙️) y la barra de abajo
(Fotografía · Room · Contenido · CEO · Pagos) las pone `js/barra_modelo.js` en todas las páginas de la modelo;
la `.navegacion` vieja de cada página sigue en el HTML pero escondida. En Room (`turnos.html`) los colores de
estado de los cuartos (libre, ocupado, tu turno, fijo…) se dejaron como estaban porque tienen significado.

`seguimiento.html` usa `js/seguimiento.js`: los números los calcula la API (`/api/acceso/panel`)
con las mismas funciones del planificador, así que el panel y el plan no pueden
decir cosas distintas. La barra de abajo lleva a TUS SHOWS (`plan.html`), a
STATUS ROOM (`turnos.html`) y a FOTOGRAFÍA (`fotografia.html`).

`fotografia.html` usa `js/fotografia.js` y la API `/api/fotografia/…`. La malla
se vuelve a pedir cada 20 segundos mientras la página está a la vista, y las
fotos de referencia se comprimen en el teléfono antes de subirlas.

La contraseña inicial de una modelo son los últimos 4 dígitos de su cédula, igual
que en el programa de escritorio; la cambia desde la ⚙️ tuerca y vale para los dos.

🎫 **TICKET CEO** (`js/barra_modelo.js`, API `/api/tickets`): la modelo le escribe
al CEO con asunto, fotos, videos y PDF (se escogen como en el chat, con
`js/adjuntos.js`, y van a su Drive). Le llega al CEO como una tarea en su campana
del escritorio y de la web del personal, con «💬 Responder». En la campana de la
modelo queda pendiente hasta que el CEO responde.

`plan.html` usa `js/plan.js`. Pinta y pregunta: las reglas del plan (qué se
puede quitar, cuántos minutos hay que reponer) viven en la API, en una copia
exacta del archivo de reglas del escritorio. Si se reescribieran aquí, en un
mes el plan dependería de por dónde se abrió —y cualquiera podría saltárselas
desde la consola del navegador—.

Para entrar necesita el `token_sesion` que guarda `index.html` al iniciar
sesión. Si falta (o se cerró con «Salir»), la página devuelve al login sola.

## Web del personal administrativo

Para el equipo (monitores, CEO, Gerencia, Fotografía…). Se entra desde
`personal.html` (hay un enlace al pie del login de las modelos) con **el mismo
usuario y la misma contraseña del programa de escritorio** (PARADISE ADMIN,
`Configuracion/Monitores`). Las cuentas se siguen creando y cambiando en el
BackOffice del escritorio.

| Archivo | Qué es |
|---|---|
| `personal.html` | Login del personal: usuario + contraseña |
| `personal_panel.html` | **Inicio**: tareas, fotos de hoy y cuartos (los chats sin responder están en Chat) |
| `personal_seguimiento.html` | **Seguimiento Interno**, solo el CEO: faltas, actividades y pantallazos (`js/seguimiento_personal.js`) |
| `personal_chat.html` | **Chat** (se entra por la burbuja flotante) con las modelos y chat privado entre el personal (`js/chat_personal.js`, burbujas de `css/chat.css`) |
| `js/adjuntos.js` | Lo que se adjunta en TODOS los chats (modelos y personal): 📎 Galería, Cámara y Documento (PDF), y 🎤 nota de voz en WAV |
| `personal_fotografia.html` | **Fotografía**: la misma pantalla de las modelos; agenda a cualquier modelo (asunto o estilo del portafolio), marca Asistió / No Asistió y cancela (`js/fotografia_personal.js`) |
| `personal_status.html` | **Status Room**: la misma pantalla de las modelos; pone a cualquier modelo en un cuarto disponible o en un cupo vacío de la semana, o lo libera |
| `personal_tickets.html` | **MIS TICKETS** (solo el CEO): el historial de los TICKET CEO, 15 a la vez con «Cargar más», y se responden ahí mismo |
| `js/personal.js` | Lo común: sesión, cabecera fija (☰ menú, campana, ⚙ ajustes), barra de iconos de abajo y la 🔔 **campana de tareas** |
| `css/personal.css` | El aspecto: el mismo negro y dorado de la web de modelos (rediseño 2026-11-16); cada página enlaza también `css/tema_dorado.css` |

Las reglas de roles son las del escritorio y las aplica la API
(`/api/personal/…`, `reglas_personal.py`): solo CEO y Gerencia asignan tareas;
Soporte llega a Monitor Mañana, Tarde, Noche y Satélites según su jornada (y la
de su segundo rol); el chat de un rol le llega a quien tiene ese rol; Tropic
Studio solo lo ve quien está asignado a Tropic, el CEO y Gerencia, y el
asignado a Tropic no tiene Status Room. La página solo pinta lo que la API le
manda.

**Visto por**: abrir el chat de una modelo deja su nombre en lo que ella
escribió; ella lo ve debajo de su mensaje («✓✓ Visto por …») y ese chat deja
de estar pendiente para todo el personal. En el chat privado, «✓✓ Visto» en
lo tuyo cuando el otro lo leyó.

La sesión es `token_personal`, aparte del `token_sesion` de las modelos.

## La configuración está en un solo sitio

`js/config.js` guarda la dirección de la API y la del propio sitio. Las
páginas la leen así:

```js
const API_URL   = PARADISE.API_URL;
const URL_LOGIN = PARADISE.URL_LOGIN;
```

Para probar contra una API local, abre la página con `?api=http://localhost:8000`.
Queda guardado para esa pestaña y no afecta a nadie más.

**No escribas direcciones dentro de los .html.** El día que cambie el servicio
tocaría editar cuatro archivos y se te olvidaría uno.

## Se instala en el teléfono (PWA)

| Archivo | Qué es |
|---|---|
| `manifest.webmanifest` | Nombre, iconos y colores de la aplicación instalada (modelos) |
| `manifest_personal.webmanifest` | La del personal: se instala aparte y abre en `personal_panel.html` |
| `sw.js` | Service worker: enseña las notificaciones con la app cerrada |
| `js/push.js` | Registra el service worker y suscribe el teléfono a los avisos |
| `iconos/` | Los iconos de la aplicación |
| `probar_sw.js` | Prueba del service worker sin navegador: `node probar_sw.js` |

**Para instalarla**, la modelo abre el sitio en Chrome y elige «Instalar
aplicación» / «Añadir a la pantalla de inicio». Queda como un icono más, sin
barra del navegador.

**Los avisos con la aplicación cerrada** los manda la API (ver su README:
llaves VAPID y cron). El permiso se pide cuando pulsa «Empezar» un show, que
es cuando se entiende para qué sirve; también puede activarlos o probarlos
desde PERFIL. Si los rechaza, todo lo demás sigue funcionando: solo pierde el
aviso cuando la página no está delante.

**Los mensajes de chat** también llegan como notificación, con el teléfono
bloqueado, a quien puede leerlos (las mismas reglas de roles del escritorio;
ver `avisos_chat.py` en la API). Vale para las dos webs: al abrir cualquier
página con sesión sale abajo la tarjeta «Activar avisos»; si ya dio permiso,
la suscripción se renueva sola. **En iPhone** solo funciona con la web
instalada en la pantalla de inicio (Compartir → Agregar a inicio) e iOS 16.4
o más nuevo; en Safari normal la tarjeta explica cómo instalarla.

**La sesión no caduca**: quien entra en un teléfono no vuelve a ver el login
hasta que pulse «Salir». Salir borra la sesión en la API y hace que ese
teléfono deje de recibir los avisos de esa cuenta.

`sw.js` **no cachea nada** a propósito. Un service worker que sirve archivos
viejos es la forma más rápida de que una modelo siga viendo la versión de la
semana pasada después de un despliegue.

## Este repositorio es PÚBLICO

Nada de credenciales aquí dentro: ni llaves de Firebase, ni tokens, ni
contraseñas. El código del backend tampoco: vive en el repositorio `api`, que
es privado.

## Despliegue

Render sirve estos archivos tal cual, sin compilar nada. Un push a `main` se
publica solo.
