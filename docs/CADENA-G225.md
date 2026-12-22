# 🎯 CADENA G225 · Ajuste fino: sin errores (6 chats seguidos, cada uno abre el siguiente)

Origen: Josué (22/12/2026) pidió dividir en 6 todo lo que salió de la revisión de las 6 apps, un chat por parte, y que la **parte 6 publique directo en main de los 6 repos** (push normal, nunca forzado) sin volver a preguntar. Meta: apps bien ajustadas, sin errores. Rama anterior de la parte 1: `claude/g225-plan` en centromando; `main` en los otros 5 (núcleo 4.29).

## Punto de partida (revisión del 22/12)
- U1 a U4 bien en las 6 · núcleo igual en las 6 · 76 pruebas recientes: 70 bien. Las otras 6: g217p3 y g217p4 (parte 1) · g209b, g209d, g210p1 y g212p5 (parte 2).
- Nada de esto agrega funciones nuevas: se corrige y se pule lo que hay.

## Límites (no se pasan aunque parezca útil)
- **Main solo en la parte 6.** Ningún chat libera versiones, publica funciones Edge ni cambia ajustes de Supabase o Cloudflare: son pasos de Josué y van en LANZAMIENTO.md "G225 🎯".
- **No se borran datos ni tablas** de producción. Las bases en vivo solo se leen, por el túnel (`node tunel/fallas.mjs` y `errores`). Ojo: llamar a las funciones Edge, aunque sea para ver su versión, hace correr el envío de avisos pendientes: no llamarlas.
- Ojo: al publicar en main las bases se actualizan solas (`auto_actualizar`). Todo SQL debe correr 2 veces y no perder datos.

## Reglas para cada chat
1. **Ahorrar contexto:** leer SOLO este archivo y el APP.md de los repos que se tocan. PROMPT.md, PLAN.md y MEMORIA.md: solo grep. Sin subagentes. Cada parte deja aquí máx. 10 líneas para la siguiente.
2. **Repos** clonados de verdad en /home/user: centromando (CM + núcleo), despegapyme, reservaki, bicitaller, billetera, estacionamiento. ⛔ Contenido NO se toca. Falta alguno → `add_repo` (CodeFixService, access push) y clonar con `--depth 50`. Enlaces: `cd /home/user; for p in SaaS:centromando saas:centromando Aplicaciones:despegapyme Barberia:reservaki barberia:reservaki Taller:bicitaller taller:bicitaller Emprendedor:billetera emprendedor:billetera Estacionamiento:estacionamiento; do ln -sfn ${p#*:} ${p%%:*}; done`
3. **Ramas** `claude/g225-parteN` en los 6 repos, desde la parte anterior: `git fetch origin <RAMA_ANTERIOR> && git checkout -B claude/g225-parteN FETCH_HEAD`. Empujar los 6 aunque no se toquen.
4. **Núcleo:** se edita solo en `nucleo/` → `python3 centromando/nucleo/sincronizar.py /home/user` → `git checkout icons/badge.png` en cada repo. BiciTaller: schema.sql → `node supabase/generar.mjs`.
5. **Pruebas por parte:** `pruebas/g225pN.js` (máx. 3 verificaciones, que falle con lo viejo) + `node universales.js U1`, `U2`, `U3`, `U4` + las g225 anteriores. U1 y U2 no a la vez; U3 y U4 sí.
6. **Preparar pruebas:** Postgres 16 como en `docs/CADENA-G214.md` regla 6 (y `export PATH=/usr/lib/postgresql/16/bin:$PATH`) · `cd centromando/pruebas && npm i && mkdir -p capturas` · `cd centromando/nucleo && npm i` · `cd /home/user && npm init -y && npm i pg`. g218d y g220a necesitan sus bases hechas antes con `base.sh` (lo dice cada archivo).
7. **Versiones:** solo en la parte 6, después de `git fetch` de main en los 6. Main avanzó → unir sin perder nada (antes `git fetch --unshallow origin main`). Choque en copias del núcleo: resolver `nucleo/` y volver a sincronizar. NUNCA forzar un push.
8. **Permiso bloqueado:** no rodearlo; anotarlo en "Bloqueado" y seguir con lo demás.
9. 320 px, modo oscuro, nunca confirm/alert. Nada de datos personales de Josué en commits ni textos públicos; archivos con su correo (config.js, instalar.sql, schema.sql): cambios puntuales sin imprimirlo.
10. **Duda chica:** decidir lo más simple y anotarlo. Error nuevo: arreglarlo si cabe en la parte; si no, anotarlo en "Encontrado en el camino" con archivo y línea. No decir "listo" sin haberlo visto funcionar.
11. **Al terminar** (partes 1 a 5): commit, push, marcar ✅ y abrir UN solo chat siguiente con `create_session` (mismo entorno, sin source_url), título "CodeFix G225 · Parte N/6" y este prompt:
    `Continúa la CADENA G225. Eres la parte N de 6. Rama anterior: <TU_RAMA>. Si falta algún repo en /home/user, conéctalo con add_repo (CodeFixService, access push) y clónalo. Lee centromando/docs/CADENA-G225.md en esa rama y sigue sus reglas.`
    Si no se puede abrir, darle a Josué ese prompt listo para pegar.
12. Respuestas cortas, en español, pasos fáciles.

## Partes
### 1/6 ⬜ Errores confirmados
- **BiciTaller #23 (color del cliente):** `cliente/index.html` ~l.105 solo respeta el color si hay Premium, pero elegirlo es gratis desde G185 c; al cambiar de menú o recargar vuelve al del taller. Probado en una copia: `App.tema((App.cuenta || yo).color || t.color)`. Revisar también que `requerir` (`shared/app.js` ~l.265) no lo haga parpadear.
- **Reservaki, cupón sin cuenta:** `b/b.js` ~l.272 se come el error de `reserva_cupon`. La hora se reserva igual, pero hay que decirle al cliente que el cupón no se aplicó y por qué. Con cuenta (`cliente/cliente.js` ~l.441) ya avisa: igualar. Mostrar en `r/` el cupón aplicado.
- **Borrar un cupón:** `nucleo/cupones.js:46` usa `confirm()` → `CFX_DIALOGO.confirmar`.
- **Capturador:** Despega `apps/caja/app.js:1278` no avisa (g217p3). BiciTaller `taller/taller.js:2493` (g217p4) vuelve a lanzar el error: si ya avisa quien lo recibe, corregir la prueba y no la app.
- **Push de Estaciona:** su tarea `estaciona-push` llama a `enviar` sin `Authorization`; con "Verify JWT" prendido da 401 cada minuto. Mandar la clave anon pública como hace `bt-push` del CM, y revisar las otras 4 apps. El aviso de Mercado Pago igual necesita "Verify JWT" apagado: ese paso sigue siendo de Josué.
### 2/6 ⬜ Cuentas borradas + pruebas y notas al día
- **Datos sin dueño:** no hay nada que limpie `cfx_giftcards` al eliminar la cuenta de un negocio. Revisar en cada app cómo se elimina una cuenta y qué tablas `cfx_*` del núcleo con `negocio`/`cuenta` quedan sueltas (giftcards, encargos, garantías, fichas, arriendos, ofertas, claves, notas). Que se limpien SOLO al eliminar esa cuenta y como ya se hace con el resto de sus datos. Pagos, boletas y lo que pida la ley: se conserva. Lo que ya quedó suelto en producción NO se borra: solo anotarlo.
- **Pruebas viejas:** g209b y g209d (cargan SQL con `<CHK>` sin reemplazar), g210p1 (espera 12 módulos en espera y hay 10: comprobar si es por G216 antes de cambiar el número), g212p5 (busca un texto que ya no está). También g208, si sigue fallando. Si una muestra un error real, arreglar la app.
- **Notas:** quitar de PROMPT.md, PLAN.md y APP.md los pendientes ya hechos y poner el ESTADO al día. Sacar del repo los `__pycache__` y sumarlos a `.gitignore`.
### 3/6 ⬜ Pulido a fondo: Despega, Reservaki y BiciTaller
- Recorrer TODAS las pantallas (menú, ☰ Más, módulos, ajustes, páginas públicas) con cada tipo de cuenta (dueño, equipo, cliente, sin cuenta), a 320 y 360 px, claro y oscuro. Apoyo: `celular.js`, `recorrido.js`, `barrido.js`, y mirar las capturas.
- Buscar: errores de consola, texto cortado o encimado, botones que no hacen nada o que no se alcanzan, cosas tapadas por el menú, letras que no se leen, pantallas vacías sin explicación, esperas sin aviso y datos escritos que se pierden.
- Flujos completos de verdad: vender y anular (el stock vuelve justo), reservar / mover / cancelar, orden de taller de principio a fin, cupón, pago con comprobante.
### 4/6 ⬜ Pulido a fondo: Billetera, Estaciona y Centro de Mando
- Lo mismo que la parte 3. Flujos: fiado y abono, ingreso y gasto creando una categoría nueva (falla #21: en gastos ya está bien; comprobar en ingresos), abrir y cerrar caja · publicar, reservar y pagar estacionamiento · CM: aprobar un pago, módulos, cupones, mensajes, salud.
### 5/6 ⬜ Lo que se repite en las 6: seguridad, sin internet y fallas en vivo
- **Fallas en vivo:** leer el túnel y clasificar cada error nuevo. Los "Timeout of 5000 ms" de las tareas: ver si basta un `timeout_milliseconds` mayor, sin duplicar envíos. "JWT expired" y "refresh token not found": que la app pida entrar de nuevo con un mensaje claro. "No se pudo instalar la app… sw.js Rejected" (Estaciona): buscar la causa.
- **Seguridad:** con las bases locales, que un negocio no lea ni cambie datos de otro y que sin sesión no se pueda lo que no corresponde. Las funciones que solo sirven con cuenta (p. ej. `cfx_clave_lista` y `cfx_clave_reponer`, que ya se protegen por dentro) → quitar además el permiso a `anon`.
- **Sin internet:** cortar la red al vender, reservar y anotar: nada se pierde ni se duplica.
- Cerrar lo que quede en "Encontrado en el camino".
### 6/6 ⬜ Cierre: unir, probar y publicar en main de los 6
- Regla 7 y todas las pruebas: U1 a U4 · g225p1-p5 · g224 · g223a-d · g221 · g222 · g220a-c · g218a-f · cupon_primera · g217p1-p5 · g216p1-p5 · g215 · g215b · g214p1-p6 · g213p1-p6. Si algo falla, corregir antes de publicar; si no se puede, dejar ESO fuera de main y decirlo.
- Versiones con `versiones.py --subir`, bd en las que cambió el SQL, `corto.ts` si cambió una función. PROMPT.md, PLAN.md y APP.md al día · LANZAMIENTO.md "G225 🎯" con los pasos de Josué.
- **Publicar en main de los 6** (push normal) y comprobar en GitHub que main quedó con las versiones nuevas.
- Después de publicar: `node tunel/fallas.mjs listo` para Billetera #21 y BiciTaller #23, solo si quedaron comprobadas. No cerrarlas: eso lo hace Josué.
- Cerrar con un resumen corto: qué quedó hecho, qué no y sus pasos. No abrir otro chat.

## Encontrado en el camino
(nada aún)

## Fuera de esta cadena
- Borrar tablas viejas (necesita respaldo y un OK propio de Josué) · encender la oferta PRIMERACOMPRA en Portafolio.
- Funciones nuevas: módulos de una app a otra (cupones, antifalta y portafolio → BiciTaller · domicilio → Reservaki · presupuesto y cuentas por pagar → Despega) y pasar al núcleo usados certificados, pasaporte y parte de pago. Van en otra cadena, con esta ya probada.
- Contenido, Portafolio, Reservehub y Capstone.

## Bloqueado
(nada aún)
