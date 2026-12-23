# 🎨 CADENA G228 · Todo cuadradito: solo lo visual (6 chats seguidos, cada uno abre el siguiente)

Origen: Josué (23/12/2026) pidió textual: "busca puros problemas visuales en todas las webs. Quiero que quede todo cuadradito (…) arregla puras cosas visuales de las 6 app directo al [main]", un chat por punto, y el 6.º pasa todo a main. Confirmó ("dale"): **una app por chat · ordenar y emparejar SIN cambiar el estilo · las 6 como familia, cada una con su color**. Y agregó: "intenta no chocar con otras ramas. Si ves que las ramas están pasando al main, tú no pases, lo pasamos al final (…) que no se dañe nada."
Punto de partida: main con G225 (núcleo 4.30). La parte 1 parte de `claude/g228-plan` en centromando y de `main` en los otros 5. No se ha mirado todavía ninguna pantalla: la lista de problemas la hace cada parte en su app.

## ⚠️ Otras cadenas a la vez: G228 SIEMPRE VA ÚLTIMA
- **G226 🔎** (errores, `claude/g226-parteN`) y **G227 🚀** (velocidad, `claude/g227-parteN`) trabajan en los mismos 6 repos y también publican en main en su parte 6. No tocar sus ramas ni sus chats. Ellas **no esperan** a G228; G228 las espera a las dos.
- G227 exige "el aspecto queda igual" comparando contra main: por eso nada de G228 entra a main antes que G227.
- Para chocar poco: **arreglar en CSS siempre que se pueda**. HTML o JS solo si con CSS no se puede, y lo mínimo (una clase, un orden). No reordenar, renombrar ni reformatear archivos. No tocar SQL, `sw.js`, `_headers`, funciones Edge ni los `<script>`/`<link>` de las páginas.
- Al empezar cada parte: `git fetch origin main` en los 6. Si main avanzó → unirlo a la rama (`git merge`, regla 9). Ante un choque se conserva lo de ellas y se rehace encima lo visual.

## Límites (no se pasan aunque parezca útil)
- **Main solo en la parte 6 y solo cuando G226 y G227 ya publicaron** (ver parte 6). Ningún chat libera versiones, publica funciones ni cambia ajustes de Supabase o Cloudflare.
- **Solo lo visual.** Sin funciones nuevas, sin rediseño: mismos colores de marca, logos, letras, íconos, textos y distribución general. Nada se quita ni se esconde. Error de lógica → "Encontrado en el camino", no se arregla aquí.
- **Sin cambios de base de datos.** Las bases en vivo no se tocan. Apps en vivo (`https://<repo>.codefixservice.workers.dev`): solo abrir y mirar, sin iniciar sesión ni crear nada.
- Idea de mejora que sea gusto y no un defecto → "Josué decide".

## Qué es "cuadradito" (lo que se busca en cada pantalla)
1. **Alineado:** bordes izquierdo y derecho parejos entre título, tarjetas, campos y botones; íconos centrados con su texto; precios y números en la misma línea.
2. **Parejo:** en una misma fila, botones, campos y tarjetas de la misma altura; mismo radio, borde y sombra para lo mismo; grillas sin una tarjeta suelta o deforme.
3. **Espacios:** separaciones iguales entre cosas iguales (múltiplos de 4 px); nada pegado al borde ni huecos grandes sin razón.
4. **Texto:** nada cortado, encimado ni partido en mitad de palabra sin necesidad; tamaños parejos por nivel; contraste legible (≥ 4,5 texto normal, ≥ 3 grande).
5. **Tamaños:** se mira en 320, 390, 768 y 1280 px, claro y oscuro. Botones que se tocan: ≥ 40 px. Nada tapado por la barra de abajo, el + o los botones flotantes; sin scroll hacia el lado.
6. **Estados:** vacío, cargando, error, texto muy largo, números grandes, foto que falta o de otra proporción, ventanas y hojas abiertas, teclado del celular.
7. **Familia:** lo mismo se ve igual en las 6 (botón principal, tarjeta, campo, chip, título fijo, hoja). La regla es la de `nucleo/tema.css`; la app se ajusta a él y no al revés, salvo que el error esté en el núcleo.

## Reglas para cada chat
1. **Ahorrar contexto:** leer SOLO este archivo y el APP.md de la app que toca. PROMPT.md, PLAN.md, MEMORIA.md y otras CADENAS: solo grep (en PLAN.md, `G113` es la uniformidad anterior: no se deshace). Sin subagentes. Capturas: mirarlas a escala 1 y de a pocas; primero los detectores, después el ojo. Cada parte deja aquí máx. 12 líneas para la siguiente.
2. **Repos** clonados de verdad en /home/user: centromando (CM + núcleo), despegapyme, reservaki, bicitaller, billetera, estacionamiento (en GitHub es `Estacionamiento`). ⛔ Contenido y Portafolio NO se tocan. Falta alguno → `add_repo` (CodeFixService, access push) y clonar con `--depth 50`. Enlaces: `cd /home/user; for p in SaaS:centromando saas:centromando Aplicaciones:despegapyme Barberia:reservaki barberia:reservaki Taller:bicitaller taller:bicitaller Emprendedor:billetera emprendedor:billetera Estacionamiento:estacionamiento; do ln -sfn ${p#*:} ${p%%:*}; done`
3. **Ramas** `claude/g228-parteN` en los 6 repos, desde la parte anterior: `git fetch origin <RAMA_ANTERIOR> && git checkout -B claude/g228-parteN FETCH_HEAD`. Empujar los 6 aunque no se toquen.
4. **Núcleo:** se edita solo en `nucleo/` (nunca las copias) → `python3 centromando/nucleo/sincronizar.py /home/user` → `git checkout icons/badge.png` en cada repo. Un cambio en `tema.css` llega a las 6: después hay que mirar las 6, no solo la propia.
5. **Un problema cuenta si se ve en una captura.** Orden de cada parte: a) recorrer con los detectores y con capturas de TODAS las pantallas (con y sin cuenta, cada rol, cada opción del ☰ Más, módulos encendidos, páginas públicas, hojas y ventanas) · b) lista numerada con pantalla, ancho y tema · c) arreglar por causa (una regla que corrige diez pantallas antes que diez parches; sin `!important` si se puede) · d) captura de después y comparar: lo que no se quería cambiar debe seguir igual.
6. **Pruebas por parte:** `pruebas/g228pN.js` (un control por problema importante, que falle con lo viejo) + `node alineado.js <app>` y `node pulido.js <app>` (320 dark y 390 light, con `MOD=1`) + `node universales.js U1`, `U3`, `U4` + las g228 anteriores. Si se tocó el núcleo: `alineado.js` en las 6 y `g66.js` (barra de abajo). U3 y U4 pueden ir a la vez.
7. **Preparar pruebas:** Postgres 16 como en `docs/CADENA-G214.md` regla 6 (y `export PATH=/usr/lib/postgresql/16/bin:$PATH`) · `cd centromando/pruebas && npm i && mkdir -p capturas` · `cd centromando/nucleo && npm i` · `cd /home/user && npm init -y && npm i pg`. No commitear node_modules ni capturas.
8. **Versiones:** solo en la parte 6.
9. **Unir main:** antes, `git fetch --unshallow origin main` si el clon es corto. Choque en copias del núcleo: resolver `nucleo/` y volver a sincronizar. NUNCA forzar un push.
10. **Permiso bloqueado:** no rodearlo; anotarlo en "Bloqueado", decírselo a Josué y seguir con lo demás.
11. Nunca confirm/alert. Nada de datos personales de Josué en commits ni textos públicos; archivos con su correo (config.js, instalar.sql, schema.sql): no tocarlos.
12. **Duda chica:** decidir lo más simple y anotarlo. Un arreglo que rompe otra cosa se deshace. No decir "listo" sin haberlo visto en captura.
13. **Al terminar** (partes 1 a 5): commit, push, marcar ✅ y abrir UN solo chat siguiente con `create_session` (mismo entorno, sin source_url), título "CodeFix G228 · Parte N/6" y este prompt:
    `Continúa la CADENA G228. Eres la parte N de 6. Rama anterior: <TU_RAMA>. Si falta algún repo en /home/user, conéctalo con add_repo (CodeFixService, access push) y clónalo. Lee centromando/docs/CADENA-G228.md en esa rama y sigue sus reglas.`
    Antes de abrirlo, mirar con `list_sessions` que no exista ya. Si no se puede abrir, darle a Josué ese prompt listo para pegar. Si algo quedó roto y no se pudo arreglar ni deshacer: no abrir el siguiente y avisarle.
14. Respuestas cortas, en español, pasos fáciles.

## Partes
### ✅ 1/6 Centro de Mando + base común (23/12, `claude/g228-parte1`)
- Crear `pruebas/alineado.js` reutilizando `pulido.js` (cuentas y recorrido), `auditoria.js` y `celular.js`. Agrega lo que ellos no miran: alturas distintas en una misma fila, bordes que no calzan entre hermanos, separaciones desiguales, radio distinto en elementos iguales, ícono descentrado, contraste < 4,5. `ANCHO`, `TEMA` y `MOD` por variable; salida corta y agrupada por causa. Probar que detecta un desorden puesto a propósito y que no llena de falsas alarmas.
- Pasarlo por las 6 y dejar aquí, por app, los problemas más repetidos. Los que vienen del núcleo se arreglan en esta parte.
- Después, todo el CM: portada, `/app/` (usuario y mando, cada sección de Control) y `/admin/`.
**Para la siguiente:**
- `ANCHO=320 TEMA=dark MOD=1 PROC=8 node alineado.js <app> [rol]` recorre TODO (cada cuenta y opción) y agrupa por causa; incluye el informe de `pulido.js`; capturas en `capturas/pulido/`, detalle en `capturas/alineado/`. `MAX=0` = solo el resumen, `VER=altura,borde`, `node alineado.js auto` = autoprueba. Postgres con `max_connections = 600`. No más de 3 apps a la vez.
- Núcleo (`tema.css`, final, "G228 📐"): `.small` 40 px, buscador y Filtros en línea, tarjeta sin hueco arriba, campana táctil 40, botones de Mis redes/Promo/key con estilo en Billetera y Estaciona. **Letra de color** → `var(--cfx-marca-tx)`, `--cfx-mal-tx`, `--cfx-ok-tx`, `--cfx-aviso-tx` (nunca en fondos).
- App de color claro: `:root{--cfx-marca-osc:80%}` en su CSS oscurece su color SOLO como letra en modo claro (falta en Reservaki, BiciTaller y Billetera). En las 5: `a`, `.alt`, `.danger` y pills todavía usan el color puro → pasarlos a las variables de arriba (como en `shared/app.css` del CM).
- "Blanco sobre el color de la marca" sale en rojo en la lista y NO se toca (Josué decide).
- Despega: "Quitar" vs select en Mi equipo (40/48), vistas y ♥ de 36-38, subpestañas 38. Reservaki: `.orden` ↑↓ corridos 3 px, `.seg` 33 px, "Miércoles" partido en la tabla. BiciTaller: Reserva vs fecha en Agenda (40/52), ✕ en `.bt-pr`. Billetera: montos partidos ("$3.08/4.990") y "Atrasados" cortado en las 3 cifras a 320, `.chico` 38, rojo sobre oscuro. Estaciona: filas `.row` 40/44/46/62, chips del mapa 30 px, pestañas de Ingresar 35.
### ✅ 2/6 DespegaPyme (23/12, `claude/g228-parte2`)
- Portada, `apps/*`, tienda `/t/`, `/r/`, `/n/`. De ~24 causas a solo las del verde con letra blanca (Josué decide) y la campana de 32 px (se toca en 40). Todo en `shared/core.css`, final, "G228 📐".
**Para la siguiente:**
- `ALTO=2400` antes de `alineado.js` hace capturas altas: se ve la hoja o página entera de una vez. `RAIZ=<copia vieja>` (con `git archive` y los mismos enlaces de carpeta) para comparar con lo anterior.
- El recorrido NO cubre: portada sin cuenta, `/contador/`, ni un `/r/` con link válido (el token de prueba debe medir 24). Hay que abrirlos aparte; ahí había varios defectos.
- Núcleo tocado (llega a las 6, ya mirado): barra "Agregar" de la ficha pegada abajo, `.t-vistas` 40, `.cfx-re` ✎ ✕ redondos de 40, tablas de tallas a todo el ancho, título del plan Pro, comprobante sin partir "Cliente", link de contador inválido en tarjeta, "Listo" del cajón, aviso de dominio con casilla.
- Ideas de CSS que sirvieron y quizás hagan falta en tu app: `.btns` que llena la fila en ≤480, última tarjeta impar a todo el ancho, `h2 > .ic-e{margin-right:0}` si el título ya usa `gap`, `padding-block` en botones de dos líneas, casillas con `min-width:22px`.
- Reservaki ahora (320 oscuro, sin contar el dorado con blanco): ↑↓ de `.orden` corridos 3 px, "Miércoles" partido en la tabla de `/b/`, `.alt` dorado 3,7, `.fo-err` 3,7.
- Billetera y Estaciona: el botón de `.cfx-rc` (cobros, compras y arriendos recurrentes) mide 22 px y sale sin estilo.
### ✅ 3/6 Reservaki (23/12, `claude/g228-parte3`)
- Portada, `/equipo/`, `/cliente/`, `/registro/`, `/admin/`, `/b/`, `/r/`. Queda solo el blanco sobre dorado o verde (Josué decide). Todo en `shared/core.css`, final, "G228 📐".
**Para la siguiente:**
- El recorrido no abre fichas, carros ni links con datos: ahí salió la mitad de los problemas. Sembrar datos con nombres largos y montos de millones (ver `pruebas/g228p3.js`) y abrir cada hoja a 320, 390, 768 y 1280.
- Mirar a 740 px de alto (no 2400): el chat escondía la caja de escribir detrás de la barra. BiciTaller puede tener lo mismo (`.chat-wrap`).
- Ícono de color sobre botón pintado (✅ verde en botón verde): `> .ic-e{color:inherit}`. Íconos dentro de `.av`/`.foto`: `margin:0`. Ícono grande al lado de la ✕ flotante: queda corrido.
- `style="color:var(--bad)"` en el JS → `var(--cfx-mal-tx,var(--bad))`; igual con `--ok`.
- Cifras: `auto-fit` + 2 por fila en ≤480 y la impar a todo el ancho; montos con `nowrap`.
- Núcleo tocado (llega a las 6, `alineado.js` pasado y mirado): cifras de Garantías/Encargos/Arriendos a la misma altura, íconos de chips de Módulos, medio de pago impar a todo el ancho, `.fo-err` legible, ✕ de avisos 40.
- BiciTaller ahora: "Reserva" vs fecha en Agenda (40/52), ✕ de `.bt-pr` (40/50), "Suspender" 3,4 en oscuro.
- Billetera, además de lo anotado: "Letra más grande: no hace nada al tocar" (ya pasaba antes), "conectadas" y "Clientes" partidas, `.bloq-pro` 3,2. Estaciona: enlaces azules 3,4, filas 40/44/46.
- Encontrado en el camino (Reservaki, no se arregló): muestras de color de "Perfil de la barbería" de 38 px; Ofertas dice "Hasta el 2027-01-01" (fecha sin formato). `pulido.js` marca "Siguiente tapado por el +": falsa alarma.
### ✅ 4/6 BiciTaller (23/12, `claude/g228-parte4`)
- Portada, `/taller/`, `/cliente/`, `/admin/` y las públicas `/t/ /p/ /n/ /g/ /u/ /r/ /d/`. Queda solo el blanco sobre verde (Josué decide). Todo en `shared/app.css`, final, "G228 📐".
**Para la siguiente:**
- Abrir cada hoja con datos sembrados (nombres largos, millones: `pruebas/g228p4.js`) sigue siendo lo que más encuentra. Capturas de 1700 px de alto juntas en una sola imagen ahorran contexto.
- `/admin/` no lo cubre el recorrido, y el administrador se va al Centro de Mando EN VIVO: entrar como **socio** (cuenta de taller y luego `rol='socio', taller_id=null`). Ahí salieron botones redondos (`.cfx-redondo`) mezclados con cuadrados.
- El `<style>` de cada página va después de `app.css`: para ganarle sin `!important`, anteponer `html`.
- Ojo con reglas anchas: `div.check` y `h2` con `nowrap` rompieron otras pantallas; acotar con `:has(> button)` y excluir títulos con pastilla.
- Núcleo tocado (`tema.css`, "Parte 4", llega a las 6): letra de marca legible en la tarjeta de Instalar y en las fichas, chips 40, 2 columnas en ≤360. En las otras 5 se pasó solo el detector a 320 oscuro, NO se miraron capturas: mirar esas pantallas en Billetera, y las demás en la parte 6.
- Billetera ahora: "Atrasados"/"Recuperado" partidos en las 3 cifras, "conectadas" y "Clientes" partidas, rojo sobre oscuro 3,5, `.bloq-pro` 3,2, enlaces 4,4, `.chico` 38, etiqueta 3,4.
- Estaciona ahora: filas 40/44/46/62, enlaces azules 3,4, chips del mapa 30, pestañas 35, botón de `.cfx-rc` 22.
- "Tapado por la barra" en `pulido.js`: "Activar Premium" es falsa alarma (carga después de bajar); "Parte de pago", "Guía de tallas", "Política de privacidad" y "Mis datos" ya salían antes.
### ✅ 5/6 Billetera (23/12, `claude/g228-parte5`)
- Portada, `/app/`, `/admin/socio/`, `/c/`, `/legal/`, `/contador/`. Queda solo el blanco sobre verde (Josué decide). Todo en `css/app.css`, final, "G228 📐". Prueba `g228p5.js` (11 controles; los 11 fallan con lo viejo).
- **Unido main con G226 publicada** (núcleo 4.31) en los 6. Falta que publique G227.
**Para la siguiente:**
- `pulido.js` nunca había mirado dos cosas de Billetera (corregido): el link del cliente `/c/` con cuenta (pedía la columna `codigo`; es `link_codigo`) y los módulos encendidos (ahí el negocio es la billetera, no la cuenta). Revisar que en Estaciona los módulos salgan encendidos de verdad.
- Montos: `container-type:inline-size` en la cifra + `font-size:clamp(14px,17cqi,1.25em)` + `nowrap` = nunca partidos, sin tocar los anchos grandes.
- Filas con foto, nombre, monto y botón: envolver con `:has(> .crece .nom)` y `flex-basis` 100 px; el nombre dejó de verse como "M…".
- Ventanas con 3 botones o más: de a dos (`:has(> :nth-child(3))`); antes el núcleo las deslizaba y "Anular" quedaba escondido.
- `:has(> .ic-e:only-child)` también acierta si hay texto al lado (el texto suelto no cuenta como hijo): excluir `.crece`.
- Núcleo tocado (`tema.css`, "Parte 5", llega a las 6): botones de `.cfx-rc`, ✕ de Mis redes, letras de "Más equipos", pestaña dorada del Pro un poco más oscura. Miradas Mis redes y recurrentes a 320 oscuro en las 5 apps con capturas; detector pasado en las 6.
- Las 6 lado a lado siguen pendientes (paso b).
- Estaciona ahora (320 oscuro): key "Activar" 44/46, "Usar zona del mapa" y "Editar" 40/46, "Finalizar" vs "Cancelar reserva" 44/62, buscador de dirección 44/46, enlaces azules 3,4, `.pill.bad` 3,3, hora del chat 3,3, chips del mapa 30, `.fo-x` "Escribir datos de banco" 38, pestañas de Ingresar 35. El botón de recurrentes ya quedó.
### ✅ 6/6 Estaciona + cierre y main (23/12, `claude/g228-parte6`)
- **Estaciona** (a): portada, mapa, conductor, dueño, admin y `/contador/`. De 18 causas a 320 oscuro a solo el blanco sobre azul. Todo en `css/app.css`, final, "G228 📐". Prueba `g228p6.js` (14 controles).
- **Familia** (b, 320 y 1280): Billetera tenía el margen lateral doble en ≤360 (tarjetas más angostas); en Estaciona la barra de arriba quedaba clara encima del fondo de la hoja; ícono del título de las hojas con el mismo cuadrito en las 6.
- Núcleo tocado (`tema.css`, "Parte 6", llega a las 6): botones grises de Estudio, Botón flotante y Links de pago; título de hoja en 2 líneas; ⭐ sobre botón dorado; cuadrito del ícono. `alineado.js` detecta ahora botones sin estilo (`gris`).
- En Billetera "Mis redes" es página y no hoja: así está hecha, no se cambió.
- **Unido con G227** (núcleo 4.32 → 4.33): choques solo en copias del núcleo, `pulido.js` y APP.md de Billetera. Sobre lo unido pasan U1 a U4, g66, g226p1-p6, g227p1-p5 y g228p1-p6; `alineado.js` en las 6 a 320 oscuro: queda el blanco sobre el color de marca y la campana de 32 px (se toca en 40).
- **Velocidad** (`medir.js`, en vivo → nuevo): mismos archivos y pedidos, +1 a 4 KB; primera visita igual. Segunda visita: diferencias de ±10 % que cambian de signo al repetir; en BiciTaller se midió el trabajo del navegador (estilos 245 → 256 ms, acomodar 167 → 162, total 1390 → 1324): es ruido.
- a) Estaciona: portada, mapa, conductor, dueño, admin, `/contador/`. Commit y push en su rama.
- b) Las 6 lado a lado (320 y 1280): botón principal, tarjeta, campo, título y hoja deben verse de la misma familia.
- c) **Esperar turno.** Mirar en cada repo si main ya tiene los cierres de G226 y de G227 (`git log origin/main`, LANZAMIENTO.md "G226 🔎" y "G227 🚀") y con `list_sessions` cómo van. Si falta alguna: dejar todo empujado, **no publicar**, avisar a Josué en una línea y volver a mirar con `send_later` cada 60 min, terminando el turno entre medio para que la otra cadena no crea que hay alguien publicando. Si una está detenida esperando a Josué, decirle cuál y qué le falta. Solo se publica antes si Josué lo pide en ese chat.
- d) Con las dos en main: unir main en los 6 (regla 9) y **repetir las pruebas sobre lo unido**: U1 a U4 (U1 y U2 no a la vez), g228p1-p6, `alineado.js` y `pulido.js` en las 6, y las g226 y g227 que existan. Nada de ellas se pierde y las mejoras de velocidad siguen (`medir.js`: lo visual no puede dejar más lento el abrir).
- e) Subir versiones con `nucleo/versiones.py --subir` (bd sin cambio), LANZAMIENTO.md "G228 🎨", PROMPT.md, PLAN.md y APP.md al día.
- f) `git fetch` otra vez justo antes. **Publicar en main de los 6** (push normal) solo si todo pasa; comprobar en GitHub y en los sitios en vivo que abren con la versión nueva. Algo falla y no se arregla: dejar ESO fuera y decirlo.
- g) Respuesta a Josué: qué se arregló por app, algunas capturas antes → después, qué quedó pendiente y sus pasos. No abrir otro chat.

## Josué decide
- Letra blanca sobre el color de marca queda bajo 4,5 en BiciTaller (verde, 3,3), Reservaki (dorado, 3,6) y Billetera (3,8). Se lee, pero para llegar a 4,5 habría que oscurecer el color de los botones. No se tocó: es color de marca.

## Encontrado en el camino
- `pulido.js` dice que en Billetera "Letra más grande" no hace nada al tocar: parece falsa alarma (cambia el tamaño, no el texto). Mirarlo en la parte 5.
- Despega: el comprobante dice "Síguenos: WhatsApp WhatsApp" (nombre y valor repetidos) y Mejores clientes dice "1 pedidos". Son textos armados en JS: no se tocaron.
- Despega: un pedido con despacho sin dirección muestra "Despacho a" y nada más (en `/r/`, Pedidos y el comprobante).
- BiciTaller: `taller/taller.js` ~1382 escribe `style=""display:block…` (comillas dobles repetidas; se compensó con CSS). Una orden terminada muestra "Estado del trabajo" vacío. `/r/` dice "Tu plan: Plan Plan Ciclista". `/t/` muestra "Reservas como … ·" con un punto suelto, y Usuarios de `/admin/` "· ·" si falta el teléfono.
- `pulido.js` abría la página del taller con `/t/?t=` y la página lee `?s=`: nunca se había revisado. Corregido en la prueba.
- Billetera: ☰ Más → "📏 Guía de tallas" (módulo oculto de fábrica) avisa "CFX_TALLAS.guiaDe is not a function": `vTallas` usa `guiaDe` antes de que cargue `tallas.js` (el cargador de `ayuda.js` no la trae). No se arregló: es lógica.
- Billetera: textos armados en JS: "1 clientes", "anotado 2026-12" en Gastos fijos.
- CM: `alineado.js cm` anota un 404 en `/admin/#resumen`; no se investigó de dónde sale.

- Estaciona: abrir o recargar directo el link `#/mas/cuenta` abría la hoja dos veces y sin QR en la visible. Unido con G227 el QR ya salió en la prueba; falta confirmarlo en el teléfono.
- Estaciona: la barra de uso de "Mis estacionamientos" y "Mi cuenta" queda verde con 3 de 1 (en "Mi plan" sale roja). Textos: "1 reservas", "p. m.." y "¿Cuántas meses más?".

## Bloqueado
(nada aún)
