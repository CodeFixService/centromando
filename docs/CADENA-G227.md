# 🚀 CADENA G227 · Velocidad de carga (6 chats seguidos, cada uno abre el siguiente)

Origen: Josué (23/12/2026) pidió revisar rendimiento y velocidad de las 6 apps, en 6 partes, un chat por parte, y que la **parte 6 publique directo en main de los 6 repos** (push normal, nunca forzado). Confirmó: las 6 apps, directo a main y **el diseño queda igual**. Es solo velocidad de carga: nada de funciones nuevas ni cambios visuales.
Segunda pasada: la primera fue `docs/CADENA-G213.md` (núcleo reducido, defer, ayuda-mas.js, publica.js, /admin/ a pedido, ajustes guardados). Leerla antes de partir: no se repite ni se deshace; sus decisiones y los dos 🐞 de su parte 6 siguen valiendo.

## Punto de partida ("antes" de todas las medidas = main con G225, núcleo 4.30)
centromando `b4ada87ec400a2c923ad009472a562d9fbca3ef8` · despegapyme `bf40b162616075abcd88712324541f152793cb25` · reservaki `b22b014faf57a1dea0ad34f409f339668a90c124` · bicitaller `2fa2722aea77adbab9e734d9d1c58d5a5f2e1fb7` · billetera `71289cd302ef2460825baf23777fc746ab26861e` · estacionamiento `8e30a4f7a2c4dfabbd13848156944ef420325e5c`

En vivo (se pueden abrir desde la sesión, sin cuenta): `<app>.codefixservice.workers.dev` con app = centromando, despegapyme, reservaki, bicitaller, billetera, estacionamiento.
Pistas ya vistas, por confirmar midiendo: íconos de 512 px de 164 a 340 KB · Estaciona `vendor/maplibre-gl.js` 803 KB y 621 KB de .js en la portada · `ayuda.js` 201 KB sin comprimir en cada app · Despega `index.html` 137 KB · `_headers` pone `no-cache` a `/shared/*` y `/js/*`.

## ⚠️ Otras cadenas a la vez
- **G226 🔎** (revisión de errores, ramas `claude/g226-parteN`, chats "CodeFix G226 · Parte N/6") corre al mismo tiempo en los mismos 6 repos y su parte 6 también publica en main. También corre **G228** (revisión visual, chats "CodeFix G228 · Parte N/6"): lo de los saltos de pantalla de la parte 2 puede tocar los mismos archivos. No tocar sus ramas ni sus chats, y no arreglar aquí errores de lógica: van en "Encontrado en el camino".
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
### ✅ 1/6 Medir y ordenar (no cambia las apps) · rama `claude/g227-parte1`
- Solo se tocaron `pruebas/medir.js`, `pruebas/sim.js` (exporta `manejar`), `pruebas/g227p1.js` (nueva) y este archivo. Las 5 apps y el núcleo están iguales a main.
- `medir.js` ahora: HTTP/2, caché como Cloudflare, 150 ms también en Supabase y 2 vueltas por conexión. Opciones: `VISTA=segunda` · `ANCHO=1280` · `PUBLICAS=1` · `DETALLE=1` (pedidos, archivos, saltos) · `USO=1` (código sin usar). Una sola carpeta: `node medir.js /home/user -`. ⚠️ No comparar con los tiempos de la tabla de G213.
- 🧪 Pasan U1-U4, g213p1-p6 y g227p1 (falla con el medidor viejo).
- Carpeta "antes" para las partes 2 a 6: `git -C <repo> archive <commit de "Punto de partida"> | tar x -C <carpeta>/<repo>`.

**ANTES** (320 px, 5 Mbps, procesador ×4 más lento, mediana de 5; ms). ver = se ve algo · datos = lo más grande a la vista · fin = deja de cargar · fila = pedidos a Supabase uno detrás de otro · salto = CLS×1000 (bueno < 100)

| | 1.ª visita ver / datos / fin | KB (.js) | 2.ª visita ver / datos / fin | Supabase (fila) | salto |
|---|---|---|---|---|---|
| CM portada | 1048 / 1048 / 1991 | 389 (275) | 188 / 188 / 736 | 1 (1) | 22 |
| CM con sesión | 2072 / 3136 / 4533 | 424 (306) | 836 / 1880 / 3561 | 21 (6) | 8 |
| Despega portada | 1080 / 1688 / 2160 | 478 (328) | 156 / 628 / 797 | 2 (1) | 111 |
| Despega con sesión | 1084 / 4092 / 5149 | 483 (332) | 196 / 2352 / 2916 | **45 (9)** | **1493** |
| Reservaki portada | 1068 / 2340 / 2681 | 365 (285) | 224 / 748 / 890 | 1 (1) | 4 |
| Reservaki con sesión | 1832 / 3448 / 4040 | 480 (403) | 728 / 2096 / 2680 | 23 (7) | 86 |
| Billetera portada | 1264 / 1752 / 2724 | 393 (281) | 468 / 1756 / 1556 | 2 (2) | 1 |
| Billetera con sesión | 1112 / 3528 / 4085 | 474 (364) | 284 / 2404 / 4047 | 18 (8) | 76 |
| BiciTaller portada | 1068 / 1484 / 2031 | 394 (282) | **476** / 856 / 1137 | 1 (1) | 42 |
| BiciTaller con sesión | 1140 / 3296 / 4458 | 479 (403) | **480** / 2324 / 3766 | 28 (8) | 26 |
| Estaciona portada | 1196 / 1196 / 2791 | **748 (626)** | 272 / 272 / 1236 | 3 (1) | 1 |
| Estaciona con sesión | 1180 / 1192 / 2959 | **748 (626)** | 292 / 292 / 1579 | 12 (2) | 54 |
| Despega tienda /t/ * | 964 / 1176 / 2755 | 383 (299) | 184 / 388 / 1581 | 13 (3) | 185 |
| Reservaki reserva /b/ * | 964 / 2088 / 2422 | 344 (268) | 260 / 1004 / 1215 | 7 (3) | 104 |
| BiciTaller reserva /t/ * | 904 / 1952 / 2348 | 379 (260) | 436 / 1244 / 1652 | 11 (4) | 134 |
| Billetera cuenta del cliente /c/ * | 1712 / 1712 / 1932 | 303 (228) | 868 / 868 / 949 | 3 (2) | 0 |

`*` mediana de 3. En Estaciona "datos" no cuenta el mapa: aquí las teselas llegan vacías. Billetera "datos" en la 2.ª visita puede salir después de "fin" (no se buscó por qué).

**Computador** (1280 px, ×2 más lento, mediana de 3): 1.ª visita con sesión, datos / fin / salto: CM 2620 / 2427 / 147 · Despega 2600 / 2765 / **593** · Reservaki 2728 / 3515 / 183 · Billetera 3064 / 3737 / 85 · BiciTaller 2696 / 4414 / **281** · Estaciona 1160 / 2652 / 161. 2.ª visita, datos: CM 1312 · Despega 1436 · Reservaki 1376 · Billetera 1664 · BiciTaller 1540 · Estaciona 164. Portadas: datos 1004 a 2244 ms; salto en Despega 151 y Estaciona 148.

**En vivo** (23/12, desde la sesión, no desde Chile): los 6 responden en 0,09 a 0,39 s, con HTTP/2, HTTP/3 ofrecido y Brotli. /shared, /js y sw.js: `no-cache`; el resto `max-age=0, must-revalidate`; version.json `no-store`. Volver a preguntar da 304 sin bajar nada. Cloudflare está bien: el margen está en las apps.

**Qué se vio**
- En la 2.ª visita no se baja nada: la espera es **Supabase en fila** (6 a 9 vueltas de ~160 ms) más el procesador. Es lo que más pesa en el uso diario.
- Código sin usar al abrir: 63 a 76 % (191 a 477 KB). En todas, KB que sobran: ayuda ~36 de 63 · supabase ~22 de 28 · ui 19 de 28 · pagos 16 de 20 · vitrina 15 de 17 · modulos 14 de 18 · respaldo 8 de 8 · qr 6 de 6.
- `icon-192.png` (34 a 54 KB) baja al abrir en 5 de las 6 (en Reservaki, 54 KB, solo al instalar). Con 256 colores quedaría en 5 a 14 KB y el de 512 en 17 a 56 (prueba en 3 apps; falta mirar que no se note).
- Al instalarse, cada sw.js baja 67 a 102 archivos (1,1 a 1,4 MB): íconos de 512 y las 5 letras, aunque se use 1.

### 📋 Lista de arreglos por ganancia (manda sobre los ejemplos de cada parte)
**Parte 2 · imágenes, letras y saltos**
1. Íconos 192 y 512 de las 6 a 256 colores, comparando a la vista; si se nota, solo sin pérdida (−5 a −50 %). Los copia el teléfono al instalar: mismo nombre y tamaño.
2. Letra inter.woff2 (47 KB) se descubre tarde: probar `preload` SOLO si la página usa esa letra, y medir que no atrase el resto.
3. Saltos: Despega Inicio (516 `#titulo`/main · 322 `#cProMini` y footer · 639 es la luz de la guía de la primera vez, no lo ve quien ya la cerró) · Despega portada 93 y tienda (footer.marca) · BiciTaller /t/ 134 (`#cerrado`, pie) y computador 281 · Reservaki /b/ 104 (main, botones) e Inicio 72 (pie) · Estaciona, CM y Reservaki en computador. Guardar el espacio, sin cambiar cómo queda.
**Parte 3 · código**
4. Estaciona: `maplibre-gl.js` 207 KB (el 33 % de su .js). Ya va a pedido, pero el mapa es la portada: bajarlo sin que compita con el resto; `qrcode.js` (12) y `admin.js` (9) solo cuando se usan.
5. Núcleo en las 6 con sesión y portada: pagos, vitrina, respaldo, qr, modulos y buscar a pedido o después de los datos (como `publica.js`). Hasta ~65 KB.
6. `ayuda.js` en "aspecto" + "cuenta" (hasta ~36 KB). Es lo más riesgoso: al final y solo si 4 y 5 salieron bien.
7. CM `/app/` y Reservaki `/equipo/`: cabecera y barra en el HTML (hoy "se ve algo" a 2072 y 1832; las demás ~1100).
**Parte 4 · datos** (la mayor ganancia diaria)
8. Despega Inicio, 45 pedidos: ~14 son de Ajustes, que está cerrado (`index.html` ~l.999-1313: mis_links_pago, mp_estado, cfx_flow_neg_estado, boleta_estado, mi_equipo, conexiones_estado, mi_marca_web, premium_info, mi_correo, cfx_redes_mias, mi_despacho) → pedirlos al abrir su hoja. Repetidos: cfx_pago_estado ×5, hoy_negocio ×3 (`cuenta.js` contar + `index.html` ~l.802), my_inbox ×3, cfx_msg_sin_leer ×3, tienda_info, cfx_modulos y cfx_clave_debo ×2.
9. BiciTaller Inicio: `taller_reservas` ×5 en 2 vueltas (`taller.js` l.168-172) → las 5 a la vez; notificaciones ×4, taller_panel ×2.
10. Billetera: fila mi_estado → cfx_pago_estado → mis_modulos → gastos_fijos_aplicar → tablero → resumen_caja → cpp_pronto. Juntar las que no dependen entre sí. ⚠️ gastos_fijos_aplicar escribe: debe terminar antes de resumen_caja.
11. Reservaki `equipo.js` l.112-127: ver_caja y espera_resumen esperan a cargarDatos sin necesitarlo · mis_avisos y cfx_modulos ×2.
12. CM `/app/`: config_publica, cfx_guia y cfx_dominio_mio ×2 · items espera a config_publica.
13. Núcleo en las 6: cfx_equipo_registrar, cfx_clave_debo, cfx_sitio, cfx_pin_estado, cfx_empresa, cfx_guia, cfx_personal y cfx_dominio_mio salen al abrir y compiten con los datos → después de los datos, menos los que bloquean por seguridad (clave, PIN, equipos): esos quedan donde están.
**Parte 5 · caché**
14. BiciTaller: su sw.js pregunta por internet cada archivo en cada apertura (37 a 44 pedidos; ver 476 en vez de ~200, y peor con internet lento). Pasarlo a "primero lo guardado", por versión, como las otras 5, sin dejar a nadie en una versión vieja.
15. Precarga del sw.js: sacar los íconos de 512 y las letras que no se usan, guardándolas al usarlas (sin internet la letra ELEGIDA debe seguir). En Despega `./` e `index.html` bajan dos veces la misma página (40 KB).
16. `preconnect` a Supabase en las 6: hoy conectar cuesta ~300 ms y recién parte al correr el .js. Solo Estaciona tiene uno, y es al mapa.

### ✅ 2/6 Imágenes, letras y saltos · rama `claude/g227-parte2`
- ✅ Íconos de 192 y 512 de las 6 a 256 colores con tramado (mismo nombre y tamaño; ampliados ×3 se ven iguales): los 3 grandes de cada app 392-570 → 92-139 KB. El de 192 de Billetera va SIN pérdida (32 KB): con el de 11 KB sus datos salían 0,28 s después en la 1.ª visita (la app se conectaba más tarde a Supabase). ⚠️ Parte 5: al poner `preconnect`, probar de nuevo el liviano.
- ✅ Pie de página: se muestra cuando la página lleva 1 s quieta (`cfx-pie-ya`, barra.js) y menú del costado en computador cuando ya está en su lugar (tema.css). Si barra.js falla, aparecen solos a los 6 s.
- ✅ `.cfx-llegan` / `.cfx-tras` (tema.css): lo de abajo espera a lo que se está pidiendo arriba, máx. 3 s. En Despega Inicio y BiciTaller /t/. Página nueva con módulos que llegan tarde → usar esto.
- ✅ Redes públicas (vitrina.js): el WhatsApp del negocio se pinta desde el principio, sin esperar la respuesta.
- **Saltos 320 px antes → después:** Despega Inicio 1493 → 670 (639 son la luz de la guía de la primera vez) · Despega portada 111 → 18 · tienda 185 → 0 · BiciTaller /t/ 254 → 17 · Reservaki /b/ 104 → 46 · Reservaki Inicio 86 → 14 · Billetera 76 → 10. **Computador con sesión (1 a 3 vueltas):** CM 147 → 14 · Despega 593 → 298 (290 la guía) · Reservaki 183 → 1 · Billetera 85 → 5 · BiciTaller 281 → 23 · Estaciona 160 → 11.
- **NO mejoró:** los tiempos (ver, datos, fin) quedan casi iguales; solo bajan 24 a 27 KB en CM, Despega, BiciTaller y Estaciona. Siguen igual: CM portada 22, BiciTaller portada 42, Estaciona con sesión 54 (los tres buenos).
- ⚠️ Reservaki `/equipo/` en computador: "ver" 1116 → 1540, porque lo primero que se veía era la barra en el lugar equivocado. Lo arregla el punto 7 (parte 3). · Tienda de Despega: "datos" 1128 → 1800 no es más lento, antes medía el pie; ahora mide la tienda.
- ❌ Probado y descartado: `preload` de inter.woff2 (se ve algo 110 a 160 ms más tarde) · separación fija bajo la cabecera (corría 16 px las portadas). Fotos de negocios: ya usan miniatura y `loading="lazy"`, nada que ganar.
- 🧪 `pruebas/g227p2.js` (falla con lo viejo). Pasan U1-U4, g213p1-p6, g227p1 y 24 viejas. Capturas iguales en 320/1280, claro/oscuro. `medir.js` DETALLE=1 dice de dónde a dónde se mueve cada cosa.
- 🔎 Fallan también sin estos cambios o no parten aquí: g141 (igual en la parte 1) · g173 pide "copia igual al original" · g178 (ruta `aplicaciones`) · g23_ui (base sin crear).
### ✅ 3/6 Código · rama `claude/g227-parte3`
- ✅ `nucleo/tarde.js` (`CFX_TARDE`): pagos, vitrina, respaldo y modulos (~63 KB) ya no bajan al abrir; llegan con el primer toque o a los 4 s, y mientras hay suplentes con los mismos nombres. Páginas: `TARDE` en sincronizar.py (portadas de las 6 y los paneles, menos Billetera). ⚠️ Lo que necesita la respuesta al tiro (`CFX_TIPO`, `CodeFixVitrina.leer`, `transfLeer`…) lleva antes `if (window.CFX_TARDE) await CFX_TARDE.traer('pagos')`. Cabecera del archivo = instrucciones.
- ✅ CM `/app/` (cabecera y barra) y Reservaki `/equipo/` (cabecera) escritas en el HTML. Si cambian CM.TABS o los íconos, cambiar también app/index.html (g227p3 avisa).
- ✅ Estaciona: `qrcode.js` y `admin.js` solo al usarlos; el motor del mapa se pide desde el `<head>` con prioridad baja, solo si se abre en el mapa.
- **320 px, 1.ª visita con sesión, antes → después (ver · datos · .js KB):** CM 1936 → 988 · 2844 → 2608 · 306 → 262 | Reservaki 1660 → 1088 · 2800 → 2700 · 403 → 362 | Despega 1060 → 1016 · 2912 → 2872 · 332 → 308 | BiciTaller 1100 → 1036 · 2948 → 2828 · 403 → 342 | Estaciona 1152 → 1084 · igual · 626 → 545 y **mapa listo 2412 → 1808**. Portadas: ver 36 a 72 ms antes, 43 a 81 KB menos.
- **2.ª visita, ver:** CM 504 → 136 · Reservaki 396 → 164. **1280:** Reservaki 1532 → 1056; las otras 40 a 90 ms antes.
- **NO mejoró:** 2.ª visita de Despega, BiciTaller y Estaciona (casi igual) · "datos" de la portada de Despega 1352 → 1448 · medir.js no cuenta lo que baja después: esos KB igual llegan, pero sin competir.
- ❌ Deshecho: Billetera `/app/` con tarde.js (datos 3112 → 3228, 11 repeticiones; probado también con `preconnect`: no lo arregla). Queda como estaba. · ❌ No hecho: partir `ayuda.js` (punto 6, opcional): es lo más riesgoso y en Billetera bajar .js no adelantó los datos.
- 💡 Parte 4: en Despega Inicio, `cargarTienda`, `cargarFlow` y `MODT.cargar` (index.html) todavía traen vitrina, pagos y modulos al abrir; Reservaki trae pagos por el aviso "sin medio de pago" de Hoy. Los datos parten cuando terminan de correr todos los .js: pedirlos antes es la ganancia grande.
- 🧪 `pruebas/g227p3.js` (falla con lo viejo). Pasan U1-U4, g213p1-p6, g227p1-p2 y 73 viejas (g147 ajustada: leía vitrina al tiro). Capturas con sesión iguales en 320/1280, claro/oscuro; la campana de Reservaki salía a veces de 21 y a veces de 18 px según el orden de carga, ahora siempre 18.
- 🔎 Fallan igual con el código anterior: g102, g107, g112, g176, g198b, g214p2, g220a, g24_modulos, g32_qr, g59c_modulos, u_ui (no termina).
### ✅ 4/6 Datos · rama `claude/g227-parte4`
- ✅ `nucleo/adelanto.js` (nuevo): la página dice en `window.CFX_PIDE` (en el `<head>`) lo que pide siempre al abrir y sale todo junto al tiro, mientras cargan los .js; cuando la app lo pide, recibe esa respuesta. Solo lecturas, con el token de la sesión guardada (otra cuenta, vencida o sin internet = pedido normal), en memoria y máx. 30 s; si la app escribe, se bota. ⚠️ Si cambia un pedido del Inicio, cambiarlo también en `CFX_PIDE` (g227p4 avisa si algo queda sin usar o repetido).
- ✅ Despega: los ~14 pedidos de Ajustes salen 1 vez, al abrir Ajustes o una de sus hojas. BiciTaller: las 5 reservas a la vez y `taller_panel` 1 vez. Reservaki y Billetera: caja, lista de espera y cuotas a la vez. Estaciona: el mapa se pide 1 vez. Núcleo: dominio, sitio y empresa 1,5 s después; dominio y avisos sin repetir.
- ✅ CM: `items` pedía "todo lo que puedo ver" y la base revisaba los de TODAS las cuentas (694 ms con 20.000 filas). Ahora los míos por dueño y aparte los compartidos: se ve lo mismo. Índices nuevos: CM `compartidos_de_idx`, Reservaki `ofertas_barberia_idx` (ya no recorre la tabla entera). En las otras 4 no falta ninguno para abrir (20.000 filas por tabla, `auto_explain`).
- **320 px, con sesión, parte 3 → 4.** 2.ª visita (datos · fin · vueltas en fila): CM 1540 → 1008 · 1372 → 1009 · 4 → 3 | Despega 1732 → 964 · 2552 → 932 · 7 → 1 | Reservaki 1660 → 924 · 3535 → 1130 · 8 → 2 | Billetera 2008 → 1204 · 3768 → 1130 · 9 → 3 | BiciTaller 1764 → 436* · 2659 → 1418 · 8 → 3 | Estaciona igual · 1057 → 802 · 2 → 2. 1.ª visita, datos: CM 2836 → 2136 · Despega 3044 → 2152 · Reservaki 3156 → 2104 · Billetera 3496 → 2340 · BiciTaller 3020 → 1072* · Estaciona igual.
- **NO mejoró:** "ver" y los saltos (iguales) · .js +2 KB en 5 apps (Despega −20) · Estaciona 1.ª visita: "ver" 1064 → 1104. `*` BiciTaller: lo más grande a la vista pasa a ser otro bloque; comparar por "fin". "fin" no cuenta los 3 pedidos que se corrieron 1,5 s (dominio, sitio, empresa): siguen saliendo, pero después de los datos. Total en los primeros 6 s: Despega 45 → 20 · BiciTaller 29 → 26 · Reservaki 24 → 22 · CM 22 → 20 · Estaciona 14 → 13 · Billetera 19 → 19: en las otras 5 la ganancia es pedir a la vez.
- 🔀 Main con **G226 completa** (núcleo 4.31) ya está unido aquí, con todos sus arreglos; las pruebas y los tiempos se repitieron después (iguales). Las capturas y las viejas son de antes de unir. Las versiones siguen siendo las de main.
- 💡 Parte 5: `adelanto.js` conecta a Supabase apenas corre config.js: medir si `preconnect` todavía gana algo. En la 2.ª visita BiciTaller sigue pidiendo 40 archivos (punto 14).
- 🧪 `pruebas/g227p4.js` (falla con lo viejo). Pasan U1-U4, g213p1-p6, g226p1-p6, g227p1-p3 y 213 viejas (39 fallan igual con el código de la parte 3; 5 no se compararon: analisis_fotos, auditoria, celular, recorrido y humo). Ajustadas g227p1, g213p2 (deja pasar `CFX_PIDE`) y g226p5 (espera `respaldo.js`). Capturas iguales píxel a píxel en 320/1280, claro/oscuro: Inicio de las 6 y 7 pantallas de Ajustes de Despega.
### ✅ 5/6 Caché y segunda visita · rama `claude/g227-parte5`
- ✅ BiciTaller abre con lo guardado, por versión, como las otras 5. "🔄 Actualizar" baja la versión completa y recién ahí cambia; si se corta, avisa y sigue la que había. ⚠️ **Cambia para Josué:** desde ahora BiciTaller también hay que **Liberarla** en CM → Apps (antes todos veían lo publicado al tiro) → ponerlo en LANZAMIENTO. Al publicar G227 todavía les llega sola, sin liberar.
- ✅ Precarga: sin íconos de 512, sin las 4 letras que casi nadie usa (la elegida se guarda al usarla y pasa de versión en versión) y sin páginas repetidas; lo que ya bajó la página no se baja otra vez. La primera vez parte 3 s después de cargar. **Teléfono nuevo, portada, KB comprimidos en total:** CM 1281 → 730 · Despega 1260 → 914 · Reservaki 1257 → 707 · BiciTaller 1311 → 772 · Billetera 1324 → 704 · Estaciona 1734 → 872. Actualizar baja solo lo que cambió. Una letra que cambie va con otro nombre de archivo.
- 🐞 Encontrado y arreglado (ya estaba en main): si cambiaba `sw.js`, recargar con la app abierta a veces quedaba pegado (3 a 10 % en Despega y Reservaki). Ahora el `sw.js` nuevo toma el mando al cerrar la app: 0 de 180. No volver a poner `skipWaiting` directo.
- ✅ `preconnect` a Supabase en todas las páginas con config.js (lo pone sincronizar.py). ⚠️ En incógnito Chrome lo ignora y las pruebas normales son de incógnito: medirlo con `PERFIL=1` (nuevo en medir.js; también `SW=1`). Por eso la parte 3 no le vio efecto.
- **320 px con sesión, parte 4 → 5 (PERFIL=1; no comparar con las tablas de arriba).** 2.ª visita, ver · datos · fin: **BiciTaller 432 → 164 · 432 → 164 · 1250 → 899** (40 → 1 archivos) | CM 152 → 136 · 988 → 872 · 981 → 872 | Billetera 180 → 164 · 1028 → 896 · 961 → 835. 1.ª visita, datos: CM 2208 → 2044 · Despega 2044 → 1944 · Reservaki 2044 → 1988 · Billetera 2304 → 2184 · BiciTaller fin 2152 → 2034.
- **NO mejoró:** 2.ª visita de Despega, Reservaki (ver 156 → 180) y Estaciona · 1.ª visita de Estaciona (fin 2622 → 2652) · "ver" en la 1.ª visita (Despega 1076 → 1116).
- ❌ No hecho: `_headers` queda igual (con lo guardado no aporta y arriesga versiones mezcladas) · ícono liviano de Billetera: ya no atrasa, pero tampoco gana tiempo y se nota el grano.
- 🧪 `pruebas/g227p5.js` (falla con lo viejo; usa el main de antes de G227 como "hoy", necesita la historia completa de los repos). Pasan U1-U4, g213p1-p6, g214p1-p6, g226p1-p6, g227p1-p4 y 9 viejas. No correr g227p1 y p2 a la vez (misma base). g61_ui: lo de sw.js pasa; se corta porque pide una base que no crea. Capturas iguales de las 6 portadas en 320/1280, claro/oscuro. Falta para la parte 6: `pulido.js`, `intruso.js` y el paso de versión en un teléfono de verdad.
### ✅ 6/6 Prueba final y publicar · rama `claude/g227-parte6` → main de los 6
- Main no avanzó desde G226 (ya unida en la parte 4). G228 espera a que esta cadena publique.
- 🧪 Pasan U1-U4, g213p1-p6, g214p1-p6, g225p1-p5, g226p1-p6 y g227p1-p5. `intruso.js` corrido en las 6 (ninguna función SQL cambió: solo 2 índices).
- `pulido.js` en las 6 (320 px, oscuro, módulos encendidos; todas las cuentas): ningún aviso nuevo de los que se compararon con el main anterior. Los "tapado por la barra / por el +" ya estaban. Corregidas sus 2 direcciones malas (BiciTaller /t/ y Billetera /c/): ahora sí se revisan con datos y salen bien.
- Capturas main → nuevo, portada, Inicio y página pública en 320/1280, claro/oscuro: iguales, salvo el QR, la versión escrita al pie y el puerto de la prueba.
- Bases de CM y Reservaki con datos creadas con el main anterior y actualizadas 2 veces: 0 errores y 0 filas perdidas.
- Falta: el paso de versión en un teléfono de verdad (lo hace Josué).
- ✅ CIERRE: núcleo 4.32 · CM 6.62 bd 5.10 · Despega 7.96 · Reservaki 4.53 bd 3.67 · Billetera 1.21.207 · BiciTaller 3.133 · Estaciona 2.121. Las otras bases y las funciones Edge, sin cambio. Pasos: LANZAMIENTO "G227 🚀".

**ANTES → DESPUÉS** (antes = main con G226; PERFIL=1, 5 Mbps; ms. No comparar con las tablas de arriba)

2.ª visita con sesión, 320 px, mediana de 5 (el uso de todos los días)

| | ver | datos | fin | KB | Supabase | fila | salto |
|---|---|---|---|---|---|---|---|
| CM con sesión | 1380 → 388 | 2804 → 2220 | 3781 → 3891 | 0 → 0 | 22 → 19 | 6 → 6 | 8 → 8 |
| Despega con sesión | 440 → 428 | 4684 → 2900 | 5140 → 3678 | 0 → 0 | 45 → 19 | 11 → 2 | 854 → 31 |
| Reservaki con sesión | 1560 → 492 | 3468 → 2412 | 3742 → 3569 | 0 → 0 | 24 → 21 | 6 → 3 | 86 → 14 |
| Billetera con sesión | 516 → 428 | 3508 → 2448 | 3699 → 2256 | 0 → 0 | 19 → 15 | 8 → 3 | 76 → 10 |
| BiciTaller con sesión | 592 → 460 | 3148 → 460 | 3969 → 4002 | 0 → 0 | 29 → 25 | 7 → 4 | 26 → 26 |
| Estaciona con sesión | 492 → 592 | 492 → 592 | 2737 → 2334 | 0 → 0 | 13 → 9 | 2 → 2 | 54 → 54 |

1.ª visita, 320 px, mediana de 5

| | ver | datos | fin | KB | Supabase | fila | salto |
|---|---|---|---|---|---|---|---|
| CM portada | 1284 → 1220 | 1284 → 1220 | 2711 → 2374 | 389 → 319 | 1 → 1 | 1 → 1 | 22 → 22 |
| CM con sesión | 2876 → 1248 | 4352 → 3592 | 5163 → 4822 | 425 → 358 | 21 → 19 | 7 → 6 | 8 → 8 |
| Despega portada | 1332 → 1264 | 2600 → 2440 | 3073 → 2904 | 479 → 393 | 2 → 2 | 1 → 1 | 111 → 18 |
| Despega con sesión | 1344 → 1276 | 6024 → 4020 | 6376 → 7213 | 483 → 456 | 46 → 21 | 11 → 4 | 854 → 31 |
| Reservaki portada | 1376 → 1260 | 2708 → 2540 | 3556 → 3104 | 419 → 332 | 1 → 1 | 1 → 1 | 137 → 137 |
| Reservaki con sesión | 2496 → 1352 | 4864 → 3624 | 5112 → 4653 | 535 → 453 | 25 → 21 | 7 → 3 | 86 → 14 |
| Billetera portada | 1648 → 1588 | 2180 → 2124 | 3730 → 3479 | 395 → 349 | 2 → 2 | 2 → 2 | 1 → 1 |
| Billetera con sesión | 1464 → 1500 | 4764 → 3692 | 5019 → 3530 | 477 → 476 | 19 → 15 | 8 → 3 | 76 → 10 |
| BiciTaller portada | 1392 → 1300 | 2216 → 2128 | 2927 → 2619 | 395 → 326 | 1 → 1 | 1 → 1 | 42 → 42 |
| BiciTaller con sesión | 1440 → 1268 | 4140 → 1268 | 4857 → 4860 | 519 → 434 | 28 → 25 | 7 → 4 | 26 → 26 |
| Estaciona portada | 1460 → 1424 | 1460 → 1424 | 3821 → 3659 | 750 → 648 | 3 → 2 | 1 → 1 | 1 → 1 |
| Estaciona con sesión | 1580 → 1476 | 1580 → 1476 | 4080 → 3981 | 750 → 648 | 14 → 9 | 2 → 2 | 54 → 54 |

Páginas públicas, 320 px, mediana de 3

| | ver | datos | fin | KB | Supabase | fila | salto |
|---|---|---|---|---|---|---|---|
| Despega tienda | 1120 → 1176 | 1512 → 2704 | 4320 → 4379 | 422 → 396 | 13 → 13 | 5 → 5 | 220 → 0 |
| Reservaki reserva | 1100 → 1100 | 2752 → 2524 | 3223 → 2914 | 399 → 355 | 7 → 7 | 4 → 3 | 104 → 46 |
| Billetera cuenta del cliente | 1952 → 1976 | 1952 → 1976 | 2189 → 2278 | 340 → 337 | 3 → 3 | 2 → 2 | 0 → 0 |
| BiciTaller reserva | 1056 → 1048 | 2520 → 2400 | 2959 → 2837 | 381 → 355 | 11 → 11 | 4 → 3 | 134 → 13 |

Computador, 1280 px, 1.ª visita, mediana de 3

| | ver | datos | fin | KB | Supabase | fila | salto |
|---|---|---|---|---|---|---|---|
| CM con sesión | 1228 → 1172 | 3200 → 2304 | 4624 → 2061 | 425 → 358 | 21 → 15 | 7 → 3 | 147 → 14 |
| Despega con sesión | 1292 → 1220 | 3760 → 2424 | 4267 → 2427 | 483 → 414 | 45 → 16 | 7 → 1 | 303 → 21 |
| Reservaki con sesión | 1436 → 1372 | 3576 → 2300 | 4201 → 2434 | 535 → 453 | 24 → 18 | 8 → 2 | 183 → 15 |
| Billetera con sesión | 1428 → 1404 | 3584 → 2496 | 4156 → 2378 | 477 → 476 | 18 → 15 | 8 → 3 | 85 → 5 |
| BiciTaller con sesión | 1424 → 1324 | 3264 → 2288 | 4573 → 2367 | 519 → 434 | 28 → 22 | 8 → 3 | 281 → 2 |
| Estaciona con sesión | 1492 → 1388 | 1492 → 1388 | 2972 → 2838 | 750 → 648 | 13 → 9 | 2 → 2 | 161 → 11 |

**NO mejoró:** Estaciona 2.ª visita "ver" 492 → 592 · Despega 1.ª visita "fin" 6376 → 7213 ("fin" puede incluir los archivos que ahora llegan 4 s después; sus datos salen 2 s antes) · CM y BiciTaller en 320 px: "fin" casi igual · Billetera "ver" 1.ª visita y cuenta del cliente /c/: casi igual o 0,1 s más · tienda de Despega: "datos" 1512 → 2704 (antes medía el pie y ahora la tienda, ver parte 2; "fin" igual) · BiciTaller: "datos" pasa a ser otro bloque, comparar por "fin" · Reservaki portada: salto 137, igual que antes.

## Josué decide
## Encontrado en el camino
- ✅ `pruebas/pulido.js` abría 2 páginas públicas con la dirección mala: corregido en la parte 6.
## Bloqueado
