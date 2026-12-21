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
- ⬜ **2/6 · defer y ayuda.js a pedido** · hoy ninguna página usa defer y cada una carga 24 a 45 scripts seguidos. ayuda.js es lo más pesado: 84 KB comprimidos ya reducida (ui.js 29, pagos.js 20). Ojo: con defer, un `<script>` escrito dentro de la página corre ANTES que los archivos; errores.js, seguro.js y cola.js deben seguir primero; `sincronizar.py` (enlazar) es quien escribe las etiquetas; muchas apps llaman a CFX_AYUDA al partir (g211 cuida el orden).
- ⬜ **3/6 · núcleo liviano en páginas públicas** · BiciTaller /d/ /g/ /n/ /p/ /r/ /t/ /u/, Reservaki /b/ /r/, Despega /t/ /r/ /n/, Billetera /c/: 27 a 33 scripts cada una. Lista corta de núcleo para públicas en `sincronizar.py`; lo demás, a pedido.
- ⬜ **4/6 · /admin/ a pedido + Despega apps/admin/** · CM /admin/ carga 45 scripts → a pedido como /app/. Despega `apps/admin/index.html` (2 KB) carga 24 scripts solo para redirigir → redirección sola, sin núcleo.
- ⬜ **5/6 · Cachear ajustes + chicos** · `ajustes_publicos` (Estaciona js/base.js, Reservaki shared/cuenta.js) y `public_settings` (Despega shared/cuenta.js) · Reservaki: "🛍️ Vender producto" a veces no sale al entrar directo a #caja · Estaciona `js/config.js` `BD: 28` → leer version.json → bd.
- ⬜ **6/6 · Medir y publicar** · antes/después en las 6 a 320 px (antes = main previo a G213) · LANZAMIENTO, PROMPT, PLAN y APP.md al día · subir versiones (`versiones.py --subir` + núcleo) · merge a main en los 6 · entregar lo que falta y volver a preguntar 🧭.

## 🧭 Josué decide (sin respuesta al 21/12; NO tocar sin su OK)
Igual que en `docs/CADENA-G212.md`: 16 admin/ duplicados · 17 nombre de Billetera · 🗂️ módulos que sobran por rubro · 23 borrar tablas viejas. Si responde, se suma como parte extra.

## Bloqueado
(nada aún)
