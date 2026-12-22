# 🧹 CADENA G217 · Cerrar todo lo pendiente (6 chats seguidos, cada uno abre el siguiente)

Origen: Josué (22/12/2026) pidió corregir todo lo pendiente en 6 partes, un chat por parte, y que la **parte 6 publique directo en main de los 6 repos** (push normal, nunca forzado) sin volver a preguntar. Rama anterior de la parte 1: `claude/g217-plan` en centromando; `main` en los otros 5 (núcleo 4.21).

## Decisiones para esta cadena
Josué dijo "corrige todo" después de ver las recomendaciones; se aplican las recomendadas, que se pueden revertir:
- **BiciTaller:** ocultar 🔁 suscripciones (Compras recurrentes). Quien ya la usa la sigue viendo y sus cobros automáticos siguen igual.
- **Billetera:** su `/admin/` pasa a desviar al CM (como Despega). No se borran datos ni funciones de la base.
- **Tablas viejas: NO se borran** (borrar datos no tiene vuelta atrás; necesita respaldo y un OK propio de Josué).
- **Capturador G214:** se completa el código, pero NO se prende: lo prende Josué, partiendo por Estaciona.
- Ningún chat libera versiones, toca bases en vivo ni publica funciones Edge: son pasos de Josué y van en LANZAMIENTO.md "G217 🧹".

## Reglas para cada chat
1. **Ahorrar contexto:** las partes 2 a 6 leen SOLO este archivo y el APP.md de los repos que tocan. PROMPT.md, PLAN.md y MEMORIA.md: solo grep. Sin subagentes. No releer ni imprimir archivos enteros. Cada parte deja aquí máx. 10 líneas con lo que la siguiente necesita.
2. **Repos** en /home/user: centromando (CM + núcleo), despegapyme, reservaki, bicitaller, billetera, estacionamiento. ⛔ Contenido NO se toca. Falta alguno → `add_repo` (CodeFixService, access push) y clonar con `--depth 50`. Enlaces (los usan sincronizar.py y las pruebas): `cd /home/user; for p in SaaS:centromando saas:centromando Aplicaciones:despegapyme Barberia:reservaki barberia:reservaki Taller:bicitaller taller:bicitaller Emprendedor:billetera emprendedor:billetera Estacionamiento:estacionamiento; do ln -sfn ${p#*:} ${p%%:*}; done`
3. **Ramas** `claude/g217-parteN` en los 6 repos, desde la parte anterior: `git fetch origin <RAMA_ANTERIOR> && git checkout -B claude/g217-parteN FETCH_HEAD`. Empujar los 6 aunque no se toquen. **Main solo en la parte 6.**
4. **Núcleo:** se edita solo en `nucleo/` → `python3 centromando/nucleo/sincronizar.py /home/user` → `git checkout icons/badge.png` en cada repo. SQL re-ejecutable; si cambia, subir bd en las 6 (en la parte 6).
5. **Pruebas por parte:** `pruebas/g217pN.js` (máx. 3 verificaciones, que falle con lo viejo) + `node universales.js U1 U2` y luego `U3 U4` + las g217 anteriores. Parte 6 además: g213p1-p6, g214p1-p6, g215, g215b y g216p1-p5. En paralelo solo si no comparten base (g215* y U4 comparten las de apps6.js).
6. **Preparar pruebas:** Postgres 16 como en `docs/CADENA-G214.md` regla 6 (y `export PATH=/usr/lib/postgresql/16/bin:$PATH`) · `cd centromando/pruebas && npm i && mkdir -p capturas` · `cd /home/user && npm init -y && npm i pg`.
7. **Versiones:** solo en la parte 6 y DESPUÉS de `git fetch` de main en los 6 (otro chat puede haber usado los mismos números). Main avanzó → unir sin perder nada (el clon es corto: antes `git fetch --unshallow origin main`). Choque en copias del núcleo: resolver `nucleo/` y volver a sincronizar. Hubo rebase → subir a una rama nueva: NUNCA forzar un push.
8. **Permiso bloqueado:** no rodearlo; anotarlo en "Bloqueado" y seguir con lo demás.
9. 320 px, modo oscuro, nunca confirm/alert. Nada de datos personales de Josué en commits ni textos públicos; archivos con su correo (config.js, instalar.sql, schema.sql): cambios puntuales sin imprimirlo.
10. **Duda chica:** decidir lo más simple y anotarlo. No frenar la cadena.
11. **Al terminar:** commit, push, marcar ✅ y abrir el siguiente chat con `create_session` (mismo entorno, sin source_url), título "CodeFix G217 · Parte N/6" y este prompt:
    `Continúa la CADENA G217. Eres la parte N de 6. Rama anterior: <TU_RAMA>. Si falta algún repo en /home/user, conéctalo con add_repo (CodeFixService, access push) y clónalo. Lee centromando/docs/CADENA-G217.md en esa rama y sigue sus reglas.`
    Si no se puede abrir, darle a Josué ese prompt listo para pegar.
12. Respuestas cortas, en español, pasos fáciles.

## Partes
### 1/6 ✅ CM: falsa alarma de versiones + bug chico de Estaciona
- `admin/apps.js` (`desfase`): el CM lee version.json y el código por separado en raw.githubusercontent.com y la caché puede dar uno nuevo y otro viejo ("⛔ mal publicada" falso). Antes de marcar desfase, releer los dos archivos del MISMO commit y decidir con eso. Si no se pudo comprobar: aviso suave ("GitHub se está actualizando, reintenta") y sin 🚀 Liberar. Un desfase real debe seguir bloqueando.
- Estaciona: error de consola en `navAdmin` al entrar un socio (docs/CADENA-G213.md, "Lo que falta" 4).
- **Hecho** (rama `claude/g217-parte1`, prueba `g217p1.js`, núcleo sin cambios):
  - `admin/apps.js` `mismoCommit`: si version.json y código no calzan, pide el commit de main a api.github.com y relee los dos de ESE commit. Calza → normal · no calza → ⛔ · commit más viejo que lo visto o GitHub no contesta → `duda`: ⏳ y sin 🚀. Si calzan de entrada no se pide nada extra.
  - Igual que antes: si el archivo del código no se pudo leer, no se marca desfase (no se comprueba nada).
  - Estaciona `navAdmin`: el botón ⋯ Más que dibuja barra.js no tiene `.i`; ahora solo cambia a dónde lleva (antes, además del error, el socio quedaba con `#/mas`).
  - Pruebas: g217p1, U1 a U4 bien en 5 repos. **Despega SIN probar** (ver "Bloqueado"): correr U1 a U4 con ella en cuanto esté.
### 2/6 ✅ Decisiones: BiciTaller y Billetera
- BiciTaller: receta en docs/CADENA-G216.md, parte 3, "🚲 propuesta" (1 línea en schema.sql + generar.mjs + ajustar g215b y g162b). Comprobar que un negocio con recurrentes activas la sigue viendo y cobrando.
- Billetera: `/admin/` desvía al CM igual que `apps/admin/` de Despega. Antes, revisar que nada enlace a una pantalla que solo exista ahí (avisos push, correos, CM) y anotar lo que se pierde (tabla de G216 parte 5).
- **Hecho** (rama `claude/g217-parte2`, prueba `g217p2.js`, ~40 s; núcleo sin cambios salvo `sincronizar.py`):
  - BiciTaller: 🔁 suscripciones oculta de fábrica (schema.sql + generar.mjs). Quien ya la usa la ve y su cobro del día corre igual. bd sube en la parte 6. Ajustada g215b (g162b ya la mostraba sola).
  - Billetera `/admin/`: página liviana que desvía al CM; los avisos push `#pagos`, `#soporte/…` y `#negocios` caen en Pagos, Mensajes y Apps del CM (no abren la ficha exacta).
  - ⚠️ G216 decía "Billetera no tiene socios", pero CM → Control → 🤝 Socios sí permite agregarlos, y el CM no los deja entrar. Su panel sigue vivo en `/admin/socio/` (nueva; `js/admin.js`): al entrar, el socio va ahí y el admin al CM. `sincronizar.py` salta solo el desvío. Un socio que guardó `/admin/` como favorito debe entrar por la portada.
  - Lo que pierde el admin: tocar el nombre en Resumen para abrir la ficha y "Regenerar claves push" ya creadas (el CM solo crea las que faltan). Mi perfil está en el CM.
  - OK: g217p1, g217p2, g215b, g162b (Billetera y BiciTaller), g216p5, U1 a U4 en 5 repos. **Despega SIN probar ni rama** (ver "Bloqueado"): las universales se cortan sin ella; se corrió una copia temporal sin Despega.
### 3/6 ✅ Capturador: catch propios de Despega y Reservaki
- REGLA G214 (PROMPT.md): catch que muestra un mensaje → `CFX_ERRORES.falla(e, 'dónde')`. Modelo: Estaciona. Incluye el `ia.js` de Despega si sigue sin `falla` (hoy vive en el núcleo). Vacíos a propósito: storage, portapapeles, vibrar, cerrar diálogos y consultas a la base. El dinero nunca se repite solo.
- **Hecho** (rama `claude/g217-parte3` en los 6, prueba `g217p3.js`, ~25 s; núcleo y SQL sin cambios):
  - `CFX_ERRORES.falla` en 149 catch de Despega y 80 de Reservaki (incluye su `admin/admin.js`). La pantalla muestra lo mismo; el `ia.js` de Despega ya lo tenía por el núcleo.
  - También los que siguen de largo pero pintan la pantalla (contadores, listas, fotos), como en Estaciona. Ningún reintento nuevo: el dinero no se repite.
  - Sin avisar a propósito: storage, portapapeles, compartir, notificación del sistema, archivo de respaldo no válido, consultas sueltas a la base y los `.catch(() => {})`.
  - Para la parte 4: la verificación 1 de `g217p3.js` (`sinFalla`) dice archivo y línea de lo que falta en cualquier repo. Ojo: al filtrar `min.js`, usar `\.min\.js` o se salta `admin.js`.
  - OK: g217p1, g217p2, g217p3 y U1 a U4 en las **6** (Despega incluida: queda probado lo que faltaba de las partes 1 y 2).
### 4/6 ✅ Capturador: Billetera, BiciTaller, CM y sus funciones `servidor`
- Los mismos catch en Billetera, BiciTaller y CM.
- Funciones `servidor` de CM y BiciTaller: `anotarFalla` y `anotarPushFallido`, copiados de `supabase/functions/enviar/index.ts` de Estaciona. Tienen el correo de la cuenta: no imprimirlo. Si un permiso o plugin no deja leerlas, NO rodearlo: anotarlo en "Bloqueado" y seguir. Subir su versión y dejar `corto.ts` listo para la parte 6.
- **Hecho** (rama `claude/g217-parte4` en los 6, prueba `g217p4.js`, ~12 s; núcleo y SQL sin cambios):
  - `CFX_ERRORES.falla` en los catch de Billetera (30 + todos los que pasan por `error(e)` de `js/core.js`, que ahora avisa), BiciTaller (158) y CM (249). La pantalla muestra lo mismo; ningún reintento nuevo.
  - Sin avisar a propósito: lo mismo de la parte 3 y los catch que vuelven a lanzar el mismo error (avisa quien lo recibe).
  - Función `servidor`: CM 3.13 y BiciTaller 2.6 (index.ts, version.json, SERVER_VERSION) con `anotarFalla` y `anotarPushFallido`: push rechazado, claves que faltan, pago, QR, crear/borrar cuenta, base y Cloudflare. Un celular dado de baja (404/410) no se anota.
  - ⚠️ Parte 6: `corto.ts` ya apunta al commit de esta rama. **BiciTaller hay que volver a fijarlo** después de subir bd (cambia `instalar.ts`, que viaja dentro de la función); CM solo si cambia su `index.ts`.
  - Paso de Josué: volver a pegar `corto.ts` en `servidor` de CM y BiciTaller (sumarlo a LANZAMIENTO "G217 🧹").
  - OK: g217p1 a p4 y U1 a U4 en las 6.
### 5/6 ✅ Ingreso confiable (aviso rojo de Google) + pruebas viejas
- Lo que Despega ya tiene desde 7.80, en las que les falte (Reservaki, BiciTaller, Billetera, Estaciona): "Contraseña de <App>", decir que es un servicio de CodeFix y que no se usa la clave del correo, enlaces a términos y privacidad.
- `robots.txt`: Reservaki bloquea todo; dejar que Google revise el sitio como en Despega, con `noindex` en las pantallas privadas. Revisar las demás.
- Pruebas viejas (docs/CADENA-G213.md "Lo que falta" 4): pasar a `alDia` las que piden copia igual al original (y g212p5). De las que ya fallaban, arreglar las que sean de la prueba; si una muestra un bug real, corregirlo o anotarlo.
- **Hecho** (rama `claude/g217-parte5` en los 6, prueba `g217p5.js`, ~12 s; SQL sin cambios; núcleo: `ayuda.js`, `ayuda-mas.js`, `premium.js`):
  - Ingreso de Reservaki, BiciTaller, Billetera y Estaciona: "Clave/Contraseña de <App>", servicio de CodeFix, no es la del correo, y términos. Reservaki en dominio propio lo dice con el nombre de la tienda.
  - BiciTaller no tenía página de términos: nueva `legal/`, con los textos del núcleo (`CFX_LEGAL.html('taller')`).
  - `robots.txt` de Reservaki y Billetera deja revisar todo. `noindex` nuevo: BiciTaller g/, p/, r/ · CM admin/, app/ · Estaciona actualizar.html. CM, BiciTaller y Estaciona no tienen robots.txt (= todo permitido).
  - 🐞 Bug real (lo mostró `legal_ui`): al entrar por primera vez al CM, el recorrido y "¡Ya eres Premium!" tapaban los términos. Ahora esperan a que se cierre la otra ventana.
  - A `alDia`: g164, g165, g169, g172, g196a, g198a, g198c, g212p5. Al día con lo que cambió después: g43_guia, g25_ui, menu_ui, g145a (G206 cerró ese camino del dominio). g113 y g78_menu ya pasaban.
  - Pruebas largas: por app y a la vez (`node g78_menu.js taller`, `menu_ui.js`, `legal_ui.js`; menu_ui y legal_ui comparten base). U1 y U2 NO a la vez: chocan por un archivo temporal.
  - OK: g217p1 a p5 y U1 a U4 en las 6. Si el contenedor se reinicia, volver a prender Postgres.
### 6/6 ✅ Cierre: unir, probar y publicar en main de los 6
- Regla 7 (fetch antes de elegir versiones) y todas las pruebas de la regla 5. Si algo falla, corregir antes de publicar; si no se puede, dejar ESO fuera de main y decirlo.
- PROMPT.md, PLAN.md y APP.md al día · LANZAMIENTO.md "G217 🧹" con los pasos de Josué: Cloudflare, ⬆️ Actualizar base, 🚀 Liberar, funciones Edge que cambiaron, y lo que ya tenía pendiente (Search Console de Despega, prender el capturador en Estaciona, remitente de correos de Billetera).
- Confirmar que Cloudflare publicó las 6 y cerrar con un resumen corto: qué quedó hecho, qué no y sus pasos.
- **Hecho** (rama `claude/g217-parte6` → main de los 6; main no avanzó desde la parte 1, nada que unir):
  - Versiones: núcleo 4.22 · CM 6.52 · Despega 7.87 · Reservaki 4.44 · Billetera 1.21.198 · BiciTaller 3.124 · Estaciona 2.112. Base: solo BiciTaller (3.06); el SQL de las otras 5 no cambió. Funciones: CM 3.13 y BiciTaller 2.6 (`corto.ts` de BiciTaller fijado de nuevo).
  - OK: U1 a U4 · g217p1-p5 · g216p1-p5 · g215 · g215b · g214p1-p6 · g213p1-p6.
  - g213p2 fallaba por la prueba: no conocía el desvío de Billetera `admin/index.html` (parte 2). Ahora salta solo ese archivo, igual que `sincronizar.py`.
  - Pasos de Josué: LANZAMIENTO.md "G217 🧹".

## Fuera de esta cadena
- Borrar tablas viejas · más velocidad (ideas opcionales de G213) · Contenido, Reservehub y Capstone.

## Bloqueado
- Parte 1: el permiso para conectar `despegapyme` fue denegado en ese chat. No se tocó, y ahí NO existe `claude/g217-parte1`: la siguiente parte que la tenga parte desde `main` en ese repo.
- Parte 2: no se volvió a pedir `despegapyme` (denegado en la parte 1) y no hacía falta aquí. **La parte 3 sí la necesita**: Josué tiene que dar ese permiso; sin él, hacer solo Reservaki y dejar Despega anotada.
- Parte 3: ✅ resuelto. `despegapyme` se conectó sin problema; su `claude/g217-parte3` parte desde `main`.
- Parte 4: el plugin de privacidad rechazó UNA consulta que juntaba `instalar.ts`, `generar.mjs`, `g214p4.js` y otros archivos (alguno lleva el correo de la cuenta). No se insistió y no hizo falta. Las dos `index.ts` se editaron sin bloqueo. Si la parte 6 choca con lo mismo al correr g214p4 o generar.mjs: anotarlo, no rodearlo.
