# 🚀 CADENA G227 · Velocidad de carga (6 chats seguidos, cada uno abre el siguiente)

Origen: Josué (23/12/2026) pidió revisar rendimiento y velocidad de las 6 apps, en 6 partes, un chat por parte, y que la **parte 6 publique directo en main de los 6 repos** (push normal, nunca forzado). Confirmó: las 6 apps, directo a main y **el diseño queda igual**. Es solo velocidad de carga: nada de funciones nuevas ni cambios visuales.
Segunda pasada: la primera fue `docs/CADENA-G213.md` (núcleo reducido, defer, ayuda-mas.js, publica.js, /admin/ a pedido, ajustes guardados). Leerla antes de partir: no se repite ni se deshace; sus decisiones y los dos 🐞 de su parte 6 siguen valiendo.

## Punto de partida ("antes" de todas las medidas = main con G225, núcleo 4.30)
centromando `b4ada87ec400a2c923ad009472a562d9fbca3ef8` · despegapyme `bf40b162616075abcd88712324541f152793cb25` · reservaki `b22b014faf57a1dea0ad34f409f339668a90c124` · bicitaller `2fa2722aea77adbab9e734d9d1c58d5a5f2e1fb7` · billetera `71289cd302ef2460825baf23777fc746ab26861e` · estacionamiento `8e30a4f7a2c4dfabbd13848156944ef420325e5c`

En vivo (se pueden abrir desde la sesión, sin cuenta): `<app>.codefixservice.workers.dev` con app = centromando, despegapyme, reservaki, bicitaller, billetera, estacionamiento.
Pistas ya vistas, por confirmar midiendo: íconos de 512 px de 164 a 340 KB · Estaciona `vendor/maplibre-gl.js` 803 KB y 621 KB de .js en la portada · `ayuda.js` 201 KB sin comprimir en cada app · Despega `index.html` 137 KB · `_headers` pone `no-cache` a `/shared/*` y `/js/*`.

## ⚠️ Otras cadenas a la vez
- **G226 🔎** (revisión de errores, ramas `claude/g226-parteN`, chats "CodeFix G226 · Parte N/6") corre al mismo tiempo en los mismos 6 repos y su parte 6 también publica en main. Puede partir otra de aspecto visual. No tocar sus ramas ni sus chats, y no arreglar aquí errores de lógica: van en "Encontrado en el camino".
- Cambios chicos y puntuales: no reordenar ni reformatear archivos, para que unir sea fácil.
- Al empezar cada parte: `git fetch origin main` en los 6. Si main avanzó, unirlo (`git merge`, regla 9) y volver a pasar las pruebas. Un arreglo de otra cadena nunca se pierde: ante un choque se conserva su arreglo y se rehace encima lo de velocidad. Si al unir cambió el aspecto a propósito, ese aspecto nuevo es el que "queda igual".
- Parte 6: antes de publicar mirar con `list_sessions` si la parte 6 de otra cadena está trabajando. Si lo está, esperar con `send_later` (cada 20 min) a que termine, y recién ahí unir, probar todo de nuevo, subir versiones y publicar. Si esa parte está detenida esperando a Josué, avisarle a Josué. Volver a hacer `git fetch` justo antes del push. Si main avanzó, la tabla antes → después compara contra el main que se va a reemplazar.

## Límites (no se pasan aunque parezca útil)
- **Main solo en la parte 6.** Ningún chat libera versiones, publica funciones Edge ni cambia ajustes de Supabase o Cloudflare: son pasos de Josué y van en LANZAMIENTO.md "G227 🚀".
- **El diseño queda igual:** mismos colores, letras, tamaños, posiciones, textos, animaciones e imágenes a la vista. Si algo visible pesa mucho, no se quita: se anota en "Josué decide".
- **Nada se pierde ni se esconde:** funciones, módulos, sin internet, avisos, sesión, capturador G214 y seguridad (CSP incluida) siguen igual.
- **No se borran datos ni tablas.** Las bases en vivo solo se leen, por el túnel (`node tunel/fallas.mjs`). No llamar a las funciones Edge (hace correr avisos pendientes).
- Al publicar en main las bases se actualizan solas (`auto_actualizar`). SQL de esta cadena: solo índices y consultas que devuelvan EXACTAMENTE lo mismo, que corra 2 veces y sin bloquear tablas mucho rato. Los permisos (RLS, `security definer`, grants) no cambian.
- **Se mide, no se supone.** Un cambio que no baja tiempos ni peso, o que empeora otra pantalla, se deshace.

## Reglas para cada chat
1. **Ahorrar contexto:** leer este archivo, G213 y el APP.md de los repos que se tocan. PROMPT.md, PLAN.md y MEMORIA.md: solo grep. Sin subagentes. Cada parte deja aquí máx. 12 líneas para la siguiente.
2. **Repos** clonados de verdad en /home/user: centromando (CM + núcleo), despegapyme, reservaki, bicitaller, billetera, estacionamiento. ⛔ Contenido NO se toca. Falta alguno → `add_repo` (CodeFixService, access push) y clonar con `--depth 50`. Enlaces: `cd /home/user; for p in SaaS:centromando saas:centromando Aplicaciones:despegapyme Barberia:reservaki barberia:reservaki Taller:bicitaller taller:bicitaller Emprendedor:billetera emprendedor:billetera Estacionamiento:estacionamiento; do ln -sfn ${p#*:} ${p%%:*}; done`
3. **Ramas** `claude/g227-parteN` en los 6 repos, desde la parte anterior: `git fetch origin <RAMA_ANTERIOR> && git checkout -B claude/g227-parteN FETCH_HEAD`. La parte 1 parte de `claude/g227-plan` en centromando y de `main` en los otros 5. Empujar los 6 aunque no se toquen.
4. **Núcleo:** se edita solo en `nucleo/` → `python3 centromando/nucleo/sincronizar.py /home/user` → `git checkout icons/badge.png` en cada repo. BiciTaller: schema.sql → `node supabase/generar.mjs`. Archivo nuevo → FILES de `sw.js`. Código que espera a los demás archivos → `CFX_LISTO`.
5. **Pruebas por parte:** `pruebas/g227pN.js` (máx. 3 verificaciones, que falle con lo viejo) + `node universales.js U1`, `U2`, `U3`, `U4` + g213p1…p6 + las g227 anteriores. U1 y U2 no a la vez; U3 y U4 sí.
6. **Mismo aspecto (partes 2 a 6):** comparar capturas de antes y después de las pantallas tocadas (320 px y computador, claro y oscuro). Diferencia que no sea hora o dato al azar = se arregla o se deshace.
7. **Medir:** `node pruebas/medir.js <carpeta de antes>` (cabecera del archivo dice cómo). Sin otras pruebas corriendo a la vez. Anotar antes → después de lo que tocó la parte, también lo que NO mejoró.
8. **Preparar pruebas:** Postgres 16 como en `docs/CADENA-G214.md` regla 6 (y `export PATH=/usr/lib/postgresql/16/bin:$PATH`) · `cd centromando/pruebas && npm i && mkdir -p capturas` · `cd centromando/nucleo && npm i` · `cd /home/user && npm init -y && npm i pg`. No commitear node_modules ni capturas.
9. **Versiones:** solo en la parte 6, después de `git fetch` de main en los 6. Main avanzó → unir sin perder nada (antes `git fetch --unshallow origin main`). Choque en copias del núcleo: resolver `nucleo/` y volver a sincronizar. NUNCA forzar un push a main.
10. **Permiso bloqueado:** no rodearlo; anotarlo en "Bloqueado" y seguir con lo demás.
11. Nunca confirm/alert. Nada de datos personales de Josué en commits ni textos públicos; archivos con su correo (config.js, instalar.sql, schema.sql): cambios puntuales sin imprimirlo.
12. **Duda chica:** decidir lo más simple y anotarlo. Error nuevo: arreglarlo si cabe en la parte; si no, anotarlo en "Encontrado en el camino" con archivo y línea. No decir "listo" sin haberlo visto funcionar.
13. **Al terminar** (partes 1 a 5): commit, push, marcar ✅ y abrir UN solo chat siguiente con `create_session` (mismo entorno, sin source_url), título "CodeFix G227 · Parte N/6" y este prompt:
    `Continúa la CADENA G227. Eres la parte N de 6. Rama anterior: <TU_RAMA>. Si falta algún repo en /home/user, conéctalo con add_repo (CodeFixService, access push) y clónalo. Lee centromando/docs/CADENA-G227.md en esa rama y sigue sus reglas.`
    Antes de abrirlo, mirar con `list_sessions` que no exista ya. Si no se puede abrir, darle a Josué ese prompt listo para pegar. **Si algo quedó roto y no se pudo arreglar ni deshacer: no abrir el siguiente; avisar a Josué.**
14. Respuestas cortas, en español, pasos fáciles.

## Partes
### 1/6 Medir y ordenar (no cambia las apps)
- Tabla "antes" con `medir.js` en las 6 (portada y con sesión) + lo que falta medir: **segunda visita** (con service worker y caché), computador, y las páginas públicas más usadas (tienda, reserva, cobro). Lo que `medir.js` no cubra se le agrega.
- En vivo: tiempo de respuesta, compresión y encabezados de caché reales de los 6 sitios.
- Por app: qué archivos pesan, cuáles no se usan al abrir, cuántos pedidos a Supabase hace y si van en fila, y qué movimiento de pantalla (CLS) hay.
- Dejar aquí la lista de arreglos ordenada por ganancia real, repartida en las partes 2 a 5. Las partes siguientes siguen esa lista por sobre los ejemplos de abajo.
### 2/6 Imágenes, íconos y letras
- Íconos y fotos propias más livianos sin que se note · tamaño fijo para que nada salte · lo que está más abajo se carga al llegar · letras sin frenar el texto · fotos subidas por los negocios: pedirlas del tamaño que se muestran si ya existe cómo (sin servicios pagados).
### 3/6 Código
- Cargar al abrir solo lo que esa pantalla usa: mapa de Estaciona, `ayuda.js` en "aspecto" + "cuenta" (💡 de G213), .js grandes de cada app, CSS sin uso comprobado. Cabecera y barra pintadas desde el HTML en CM `/app/` y Reservaki `/equipo/` (💡 de G213), idénticas a las de hoy.
### 4/6 Datos
- Menos pedidos a Supabase al abrir: juntar, pedir a la vez, no repetir, traer solo columnas y filas que se ven. Índices donde `explain` con datos de prueba abundantes muestre que falta. Guardar en el teléfono solo lo que ya permite `CFX_COLA`; nunca datos de una cuenta a la vista de otra.
### 5/6 Caché y segunda visita
- Service worker, `_headers` y conexiones adelantadas. Volver a entrar debe ser casi al instante **sin que nadie quede pegado en una versión vieja**: probar el paso de la versión publicada hoy a la nueva, sin internet y con internet lento. La liberación por versiones del CM sigue igual.
### 6/6 Prueba final y publicar
- Todas las g227, g213, g214 y U1-U4, `pulido.js` e `intruso.js` en las 6, y comparar capturas. Tabla antes → después completa, honesta.
- Subir versiones (`nucleo/versiones.py`; bd solo donde cambió SQL), LANZAMIENTO.md "G227 🚀", PROMPT.md, PLAN.md y APP.md al día.
- **Publicar en main de los 6 (push normal) solo si todo pasa.** Si algo falla y no se arregla: no publicar y avisar a Josué. Después comprobar en GitHub y en los sitios en vivo que quedó la versión nueva y abre sin errores.
- Respuesta final a Josué: tabla simple antes → después y sus pasos uno por uno.

## Josué decide
## Encontrado en el camino
## Bloqueado
