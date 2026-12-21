# 🪶 CADENA G213 · Rendimiento (6 chats seguidos, cada uno lanza el siguiente)

Origen: `docs/CADENA-G212.md` ("Lo que falta" 3 y 4, 💡 19-21). Meta: que las 6 apps abran más rápido en un teléfono normal, sin perder nada. Un bloque por chat, en orden. **Main SOLO en la parte 6.**
Rama anterior de la parte 1: `main` (con G212, G214 y 🎨 Íconos de línea, núcleo 4.18).

## Reglas para cada chat
1. Lee primero `centromando/PROMPT.md` y este archivo; de los repos que toques, SOLO su APP.md. PLAN.md/MEMORIA.md: grep, no enteros.
2. Repos en /home/user: `centromando` (CM + núcleo), `despegapyme`, `reservaki`, `bicitaller`, `billetera`, `estacionamiento`. ⛔ `Contenido` NO se toca. Si falta alguno: `add_repo` (owner CodeFixService, access push) y clónalo con `--depth 50`. Symlinks: `cd /home/user; for p in SaaS:centromando saas:centromando Aplicaciones:despegapyme Barberia:reservaki barberia:reservaki Taller:bicitaller taller:bicitaller Emprendedor:billetera emprendedor:billetera Estacionamiento:estacionamiento; do ln -sfn ${p#*:} ${p%%:*}; done` (si clonaste como `Estacionamiento`, el último al revés).
3. Rama: en CADA repo `git fetch origin <RAMA_ANTERIOR> && git checkout -B claude/g213-parteN FETCH_HEAD`. Si main avanzó: `git rebase origin/main`. ⚠️ Chocan las copias reducidas del núcleo: no se resuelven a mano. Resuelve `nucleo/`, toma cualquiera de las dos copias y vuelve a sincronizar. Empuja SOLO a `claude/g213-parteN` (en los 6 repos, aunque no los toques).
4. Haz SOLO tu parte. Código → prueba `pruebas/g213p<N>.js` (máx. 3 verificaciones, que FALLE con lo viejo) → si tocaste núcleo: `python3 centromando/nucleo/sincronizar.py /home/user` + `git checkout icons/badge.png` en cada repo → `cd centromando/pruebas && node universales.js U1` … `U4` (U1+U2 a la vez y U3+U4 a la vez) + g213p1…pN + g214p1…p6 (el capturador no se puede romper). **NO subas versiones** (parte 6). Commit + push. Marca tu parte ✅ aquí con 1 línea por cosa. Duda: decide lo más simple que respete PROMPT.md y anótalo. Permiso bloqueado: NO lo rodees; anótalo en "Bloqueado".
   ⚠️ Antes de sincronizar: ¿main de alguna app trae un archivo del núcleo más nuevo que `nucleo/`? Pásalo primero al núcleo o se pierde (pasó 2 veces con `ia.js`).
5. 🧩 Núcleo primero. Nada de lo que existe se pierde. 320 px y modo oscuro. NUNCA confirm/alert (CFX_DIALOGO). SQL re-ejecutable.
6. Pruebas locales: Postgres 16 como en `docs/CADENA-G214.md` regla 6 · `cd centromando/pruebas && npm i && mkdir -p capturas` · `cd /home/user && npm init -y && npm i pg`. No correr en paralelo pruebas con la misma base.
7. Al terminar, lanza el siguiente chat con `create_session` (mismo entorno, sin source_url), title "CodeFix G213 · Parte N/6", prompt:
   `Continúa la CADENA G213. Eres la parte N de 6. Rama anterior: <TU_RAMA>. Lee centromando/docs/CADENA-G213.md en esa rama (git fetch origin <TU_RAMA> en /home/user/centromando y checkout) y sigue sus reglas.`
   Si falla, escribe el prompt exacto en tu respuesta final para que Josué lo pegue.
8. Respuestas cortas, en español. Nada de datos personales de Josué en commits ni textos públicos. Archivos con su correo (config.js, instalar.sql, schema.sql): cambios puntuales sin imprimir el correo.

## Partes
- ✅ **1/6 · Reducir el núcleo al sincronizar** · rama `claude/g213-parte1`
  - ✅ `nucleo/minificar.mjs` (esbuild 0.28.2, versión fija en `nucleo/package.json`): quita comentarios y espacios de los .js y de tema.css. El original vive SOLO en `nucleo/`; cada copia lo dice en su primera línea.
  - ✅ `sincronizar.py` reduce todo ANTES de tocar las apps: si no se puede, se detiene sin copiar nada. Instala esbuild solo la 1.ª vez. Correrlo 2 veces da lo mismo. `versiones.py` no cambió (config.js y core.js son de cada app y no se reducen).
  - ✅ Peso del núcleo por app, comprimido (todos sus archivos, no solo los de una página): CM 366→286 KB · Despega 511→414 · Reservaki 487→393 · BiciTaller 514→416 · Billetera 484→391 · Estaciona 460→369. Entre 19 y 22 % menos. (Medido con gzip sobre el núcleo 4.17.)
  - Decidido: los nombres de variables NO se achican. Ahorraba solo unos 3 puntos más y el capturador G214 diría "t is not a function" en vez del nombre real.
  - 🔎 Error en `ui.js:12:340` de una app → `node nucleo/minificar.mjs --donde ui.js:12:340` dice su línea en `nucleo/ui.js` (con el núcleo de esa misma versión).
  - 🧪 Prueba `pruebas/g213p1.js`. `pruebas/nucleo.js` (`alDia(ruta)`) reemplaza el "copia igual al original" en g167, g168, g192, g196f y g212p6. g214p6 fallaba a ratos también con el núcleo viejo (contaba la recarga antes de tiempo): corregida la prueba, no la app.
- ✅ **2/6 · defer y ayuda.js a pedido** · rama `claude/g213-parte2`
  - ✅ defer en las 38 páginas de las 6 apps (`diferir` en `sincronizar.py`): los archivos corren en el mismo orden de siempre, sin frenar la página. Un `<script>` escrito en la página después de un archivo → `type="module"` (mismo lugar en la fila; sus variables no salen de ahí: lo que otro archivo necesite va en `window`). Tema y CFX_BARRA del `<head>` siguen corriendo al tiro.
  - ✅ `CFX_LISTO(f)` (errores.js) = "cuando ya cargaron todos los archivos". ⚠️ Con defer `document.readyState` NO sirve para eso: código nuevo del núcleo o de una app usa CFX_LISTO. Cambiado en 9 archivos del núcleo + Despega core/cuenta, Reservaki rubro y Estaciona app.
  - ✅ `CFX_ANTES` (1.ª línea de cada página, la pone `sincronizar.py`): junta lo que falla antes de que corra el capturador G214, que lo revisa al partir.
  - ✅ `nucleo/ayuda-mas.js` (nuevo, a pedido): chat, reportar falla, términos, privacidad, mis datos, invitar y QR, guía, registro, promos, servidores del CM, pop-up 🚀 y rueda de colores. Se usan con los mismos nombres. ayuda.js 85→62 KB comprimidos. Va en la lista de los 6 sw.js (sirve sin internet); si no carga, avisa y el toque siguiente lo intenta de nuevo.
  - Decidido: Mi perfil, Ajustes, el PIN y Reparar la app se quedan en ayuda.js (se ven al partir o deben abrir siempre). Las páginas contador/ y legales no llevan defer (2 a 4 archivos).
  - ✅ Medido en la portada (320 px, 5 Mbps, 150 ms, procesador ×4 más lento, mediana de 3): se ve algo en CM 888→700 ms · Despega 1020→700 · Reservaki 864→736 · BiciTaller 888→728 · Billetera 1008→984 · Estaciona 1076→888. "Todo listo" casi no cambia (0 a 3 %): eso lo baja cargar MENOS archivos (partes 3 y 4).
  - 🧪 `pruebas/g213p2.js`. `terminos()`, `privacidad()`, etc. ahora devuelven una promesa: las pruebas que leían la ventana al instante usan `await` (g190, g190c, g211p2, legal_ui); g198f y g205e al día.
  - 🔎 Ya fallaban igual en la parte 1 (no son de aquí): g43_guia, g25_ui, menu_ui (Despega), legal_ui (CM), g113 y g78_menu (se cierra el navegador; g78_menu no se comparó) y las que piden "copia igual al original": g165, g172, g196a, g198a, g198c (falta pasarlas a `alDia` de `pruebas/nucleo.js`).
- ✅ **3/6 · núcleo liviano en páginas públicas** · rama `claude/g213-parte3`
  - ✅ `PUBLICAS` y `CORTOS` en `sincronizar.py`: las 13 páginas (BiciTaller d g n p r t u · Reservaki b r · Despega t r n · Billetera c) enlazan del grupo final solo iconos, ui, auto, fotos y empresa + lo que esa página usa apenas se abre (vitrina, pagos o filtro). Página pública nueva → a `PUBLICAS`. Los 6 del `<head>` (seguridad y capturador) siguen igual.
  - ✅ `nucleo/publica.js` (nuevo): trae el resto. Al partir, sin frenar: instalar, barra, ayuda y datos · al escribir: voz · al tocar 📋 `[data-cfx-copiar]`: vitrina · con sesión guardada: TODOS. `CFX_PUBLICA.traer('pagos')` / `.todo()`. La lista de lo que falta va en `data-falta` (la escribe `sincronizar.py`).
  - ✅ `ayuda.js` `iniciar()`: si alguien entra en una página pública, espera al núcleo completo antes de armar la cuenta.
  - ✅ Reservaki /r/ baja pagos.js solo si hay que pagar el abono en línea · Billetera /c/ espera a ayuda.js antes de pedir encargos, tallas, garantías, arriendos y ofertas.
  - 🔧 Error viejo arreglado: en Billetera los links directos `/c/?garantia=`, `?arriendo=` y `?oferta=` mostraban "Link incompleto" (ayuda.js cargaba después). Probado con garantía; los otros dos usan el mismo arreglo.
  - ✅ Medido sin cuenta: núcleo del final 195→134 KB comprimidos por página (promedio de las 13). Con datos reales en 6 páginas (320 px, 5 Mbps, 150 ms, procesador ×4 más lento, 1 sola medida): lista para usar 2,5-2,7 → 1,5-1,9 s · todo cargado 7 a 13 % antes. Se ven iguales (posición, tamaño, color y letra de cada elemento).
  - Decidido: ayuda.js (62 KB) se baja igual después, aunque no haya cuenta: pone letra, colores, botón de subir foto y dominio propio. Partirla en "aspecto" + "cuenta" ahorraría más, con más riesgo (💡 para después).
  - 🧪 `pruebas/g213p3.js`. Pasan también U1-U4, g213p1-p2, g214p1-p6 y 20 pruebas viejas de páginas públicas. ⚠️ No correr U1 y U2 a la vez: U1 a veces ve el .sql temporal de U2 y se cae (sola pasa).
- ✅ **4/6 · /admin/ a pedido + Despega apps/admin/** · rama `claude/g213-parte4`
  - ✅ CM `/admin/`: `index.html` enlaza 29 archivos (antes 45). Cada pantalla baja lo suyo al abrirla y una sola vez: Resumen → dinero · Pagos → pagos + comprobante + impresora · Mensajes · Analítica · Control → control, y dentro modulos, anuncios, optimizar y el 🧭 Panel (panel.js + solo el de la app elegida).
  - ✅ `CM_TRAER('archivo', …)` y `PEREZOSOS` en `admin/admin.js`; `pantalla(…)` en `admin/control.js`. Archivo nuevo en admin/ → ahí + ARCHIVOS de sw.js (sigue sirviendo sin internet).
  - ✅ Si no baja: avisa con 🔄 Reintentar. Si cambias de sección mientras baja, no pinta encima.
  - ✅ Medido con sesión iniciada (320 px, 5 Mbps, 150 ms, procesador ×4 más lento, mediana de 5): números del Resumen a la vista 2,42 → 1,91 s · .js comprimidos 436 → 301 KB.
  - ✅ Despega `apps/admin/index.html`: solo desvía al CM, sin núcleo (antes bajaba 24 .js). Respeta el dominio propio de CodeFix. `SALTAR` de `sincronizar.py` la deja fuera.
  - Decidido: los archivos del núcleo de `/admin/` siguen enlazados (los mismos que /app/); con sesión se usan casi todos.
  - 🧪 `pruebas/g213p4.js`. Pasan también U1-U4, g213p1-p3, g214p1-p6 y 30 pruebas viejas del CM y sus paneles.
  - 🔎 Ya fallaban igual antes: g145a (dominio, 4 líneas) y g34_panel (su último paso abre el CM publicado y la red de aquí lo bloquea). g164 y g169 piden "copia igual al original": faltan pasar a `alDia`, como las de la parte 2.
- ✅ **5/6 · Ajustes públicos guardados + chicos** · rama `claude/g213-parte5`
  - ✅ `CFX_COLA.fresco(clave, traer, { version, al, forzar })` (nucleo/cola.js, en las 6): guardado hace menos de 10 min = no pide nada · hasta 1 día = lo entrega al tiro y lo renueva por detrás · más viejo, de otra versión de la app o `forzar` = lo pide · sin red = lo guardado · varios a la vez = 1 pedido. Solo para lo que es igual para todos, nunca datos de una cuenta.
  - ✅ Lo usan Estaciona `Api.ajustes`, Reservaki `K.ajustes` y Despega `Cuenta.settings`. Volver a abrir: Estaciona 2 → 0 pedidos · Reservaki 2 → 0 · Despega 1 → 0. Con `(true)` se piden siempre: Mi plan, registro y panel de Reservaki, Premium de Estaciona y la versión liberada.
  - Ojo: un cambio de textos, reglas o links en el CM puede demorar 10 min en verse; pasado ese rato, se ve en la apertura siguiente a la que lo renueva (el servidor siempre valida con lo nuevo).
  - ✅ Estaciona: buscar versión nueva (cada 10 min y al volver a la app) ya no pide los ajustes si no hay versión nueva.
  - ✅ Reservaki `#caja`: el botón se borraba si el núcleo ya había cargado, y con el núcleo lento faltaba "💵 Abrir y cerrar caja". Ahora `K.exigir` espera a que carguen todos los archivos (CFX_LISTO) y 🛍️ Vender producto se queda siempre, junto a 🛒 Nueva venta.
  - ✅ Estaciona `#/admin` (lo ven los socios): la base que pide sale de version.json → bd. `BD` fuera de config.js. Sin red no afirma nada.
  - 🧪 `pruebas/g213p5.js` (falla con lo viejo). Pasan también U1-U4, g213p1-p4, g214p1-p6 y 9 viejas (g189, g194, g196e, g198f, g199d, g199f, g207, qa18_est, qa18_bar).
  - 🔎 Ya fallaba antes (no es de aquí): Estaciona, al entrar un socio, error de consola en `navAdmin` (js/app.js ~l.1316: `.i` es null porque barra.js cambió el botón).
- ✅ **6/6 · Medir y publicar** · rama `claude/g213-parte6` → main en los 6
  - ✅ `pruebas/medir.js <carpeta de antes>`: compara dos copias de las 6 apps (320 px, 5 Mbps, 150 ms, procesador ×4 más lento, comprimido, sin nada guardado; mediana de 5). Antes = main previo a G213.

  | ms (antes → ahora) | Se ve algo | Datos a la vista | Termina de cargar | .js KB |
  |---|---|---|---|---|
  | CM portada | 652 → 496 | 652 → 496 | 1552 → 1494 | 362 → 273 |
  | CM con sesión | 1044 → 1052 | 1476 → 1536 | 2255 → 2062 | 391 → 302 |
  | Despega portada | 808 → 492 | 1040 → 1020 | 1953 → 1711 | 418 → 325 |
  | Despega con sesión | 824 → 488 | 1144 → 1100 | 2117 → 1887 | 418 → 325 |
  | Reservaki portada | 672 → 516 | 932 → 928 | 1695 → 1562 | 372 → 283 |
  | Reservaki con sesión | 1332 → 1400 | 1628 → 1620 | 2185 → 2014 | 491 → 398 |
  | BiciTaller portada | 684 → 540 | 1640 → 1348 | 1650 → 1389 | 369 → 280 |
  | BiciTaller con sesión | 696 → 532 | 1808 → 1656 | 2046 → 2005 | 492 → 399 |
  | Billetera portada | 836 → 648 | 1188 → 980 | 1632 → 1531 | 368 → 279 |
  | Billetera con sesión | 728 → 560 | 1372 → 1416 | 1865 → 1744 | 451 → 359 |
  | Estaciona portada | 684 → 512 | 684 → 512 | 2662 → 2566 | 712 → 621 |
  | Estaciona con sesión | 692 → 532 | 692 → 532 | 2654 → 2602 | 712 → 621 |

  - En simple: se ve algo 21 a 41 % antes en 10 de 12 · termina de cargar 2 a 16 % antes en todas · 13 a 25 % menos .js. NO mejora: lo primero que se ve con sesión en CM (igual) y Reservaki (+0,07 s), porque su página viene vacía hasta que el código la llena · datos con sesión en CM (+0,06 s) y Billetera (+0,04 s). Páginas públicas y /admin/: partes 3 y 4.
  - "Datos a la vista" = cuándo aparece lo más grande de la pantalla. Es una simulación en computador: el teléfono real se mira en CM → Control → 🩺 Salud → ⚡ Carga.
  - 🐞 Encontrado al medir y arreglado (`sincronizar.py`): con defer solo, Chrome baja los archivos con prioridad baja y los datos salían más tarde que antes de G213 (Reservaki +0,5 s). Ahora todos llevan `fetchpriority="high"`.
  - 🐞 Y Reservaki `K.exigir` (parte 5) esperaba a todos los archivos en cada pantalla: +0,3 s en el Inicio. Ahora espera solo al entrar directo a otra pantalla (#caja…).
  - 🧪 `pruebas/g213p6.js` (falla con lo viejo). Pasan U1-U4, g213p1-p5 y g214p1-p6.
  - ✅ Unido con G215 🔒 (otro chat publicó en main el mismo día con los números 4.19 / 6.49…): por eso el cierre sube uno más. Su color del pop-up 🚀 pasó a `nucleo/ayuda-mas.js`, donde vive ahora. La tabla se midió antes de unir.
  - ✅ CIERRE: núcleo 4.20 · CM 6.50 · Despega 7.85 · Reservaki 4.42 · Billetera 1.21.196 · BiciTaller 3.122 · Estaciona 2.110. Bases y funciones Edge SIN cambio. Pasos de Josué: LANZAMIENTO "G213 🪶".

## 📋 Lo que falta (para Josué, en orden)
1. 🚀 LANZAMIENTO "G213 🪶" (abajo de eso, "G214 🛟" si aún no lo haces).
2. 🧭 Responder lo de "Josué decide".
3. 💡 Más velocidad (opcional): pintar cabecera y barra desde el HTML en CM `/app/` y Reservaki `/equipo/` (hoy la página parte vacía) · partir ayuda.js en "aspecto" + "cuenta" (parte 3).
4. 🐞 Chicos: Estaciona `navAdmin` error de consola al entrar un socio (parte 5) · pruebas viejas que piden "copia igual al original" → `alDia` (g164, g165, g169, g172, g196a, g198a, g198c) · ya fallaban: g43_guia, g25_ui, menu_ui, legal_ui (CM), g145a, g113, g78_menu.

## 🧭 Josué decide (sin respuesta al 21/12; NO tocar sin su OK; vuelto a preguntar al cierre de G213)
Igual que en `docs/CADENA-G212.md`: 16 admin/ duplicados · 17 nombre de Billetera · 🗂️ módulos que sobran por rubro · 23 borrar tablas viejas. Si responde, se suma como parte extra.

## Bloqueado
- Parte 6: el paso a main en los 6 repos pidió permiso de Josué. Todo está listo y probado en la rama `claude/g213-parte6b` (ya unida con G215). Si lees esto en main, ya se publicó.
