# 🔎 CADENA G226 · Revisión completa: dejar todo impecable (6 chats seguidos, cada uno abre el siguiente)

Origen: Josué (23/12/2026) pidió textual: "Hace también una revisión completa de todo (…) si hay errores, cualquier cosa, para dejarlo impeque. (…) Dividirlo en 6 pasos, y en el último paso, en el sexto, una vez terminado la tarea, pasa directo al main." Se entiende "todo" como las 6 apps y el núcleo, igual que en G225. Rama anterior de la parte 1: `claude/g226-plan` en centromando; `main` en los otros 5 (núcleo 4.30).

## Punto de partida (23/12, 07:40 UTC)
- G225 está en main y en vivo en las 6 (visto en `version.json` de cada una). G225 recorrió pantallas, menús, permisos y uso sin internet. **Esta cadena no repite eso: lee el código y la lógica** (plata, fechas, dos personas a la vez, datos que se pierden, errores que nadie ve).
- 🔴 Estaciona sigue con "401 Missing authorization header" en vivo: 2009 veces, la última el 23/12 07:33 UTC, ya con la 2.119 publicada. No se sabe si la base no se actualizó (bd 110) o si el arreglo de G225 no basta.
- Fallas abiertas: solo #21 (Billetera) y #23 (BiciTaller), en "listo"; las cierra Josué.
- Conocido sin arreglar: Estaciona, si un conductor borra su cuenta se borran sus arriendos también para el dueño (`arriendos.arrendatario` en cascada).

## Límites (no se pasan aunque parezca útil)
- **Main solo en la parte 6.** Ningún chat libera versiones, publica funciones Edge ni cambia ajustes de Supabase o Cloudflare: son pasos de Josué y van en LANZAMIENTO.md "G226 🔎".
- **No se borran datos ni tablas** de producción. Las bases en vivo solo se leen, por el túnel (`node tunel/fallas.mjs` y `errores`). Excepción única: `listo` en la parte 6. No llamar a las funciones Edge: hacen correr el envío de avisos pendientes.
- Apps en vivo (`https://<repo>.codefixservice.workers.dev`): solo abrir y mirar, sin iniciar sesión, crear cuentas ni reservas.
- Al publicar en main las bases se actualizan solas (`auto_actualizar`). Todo SQL debe correr 2 veces y no perder datos.
- **Sin funciones nuevas, sin rediseño y sin reescribir lo que funciona.** Cada cambio corrige un error que se pudo mostrar. La velocidad va aparte: Josué la pidió en otro chat y todavía no la confirma.

## Reglas para cada chat
1. **Ahorrar contexto:** leer SOLO este archivo y el APP.md de los repos que se tocan. PROMPT.md, PLAN.md, MEMORIA.md y CADENA-G225.md: solo grep. Sin subagentes. Cada parte deja aquí máx. 10 líneas para la siguiente.
2. **Repos** clonados de verdad en /home/user: centromando (CM + núcleo), despegapyme, reservaki, bicitaller, billetera, estacionamiento (en GitHub es `Estacionamiento`). ⛔ Contenido NO se toca. Falta alguno → `add_repo` (CodeFixService, access push) y clonar con `--depth 50`. Enlaces: `cd /home/user; for p in SaaS:centromando saas:centromando Aplicaciones:despegapyme Barberia:reservaki barberia:reservaki Taller:bicitaller taller:bicitaller Emprendedor:billetera emprendedor:billetera Estacionamiento:estacionamiento; do ln -sfn ${p#*:} ${p%%:*}; done`
3. **Ramas** `claude/g226-parteN` en los 6 repos, desde la parte anterior: `git fetch origin <RAMA_ANTERIOR> && git checkout -B claude/g226-parteN FETCH_HEAD`. Empujar los 6 aunque no se toquen.
4. **Núcleo:** se edita solo en `nucleo/` → `python3 centromando/nucleo/sincronizar.py /home/user` → `git checkout icons/badge.png` en cada repo. BiciTaller: schema.sql → `node supabase/generar.mjs`.
5. **Un error cuenta solo si se reproduce** (prueba, consulta en Postgres local o navegador). Lo que solo parece raro al leerlo se anota como sospecha, no se "arregla".
6. **Pruebas por parte:** `pruebas/g226pN.js` (una verificación por error corregido, que falle con lo viejo) + `node universales.js U1`, `U2`, `U3`, `U4` + las g226 anteriores + las viejas del tema tocado. U1 y U2 no a la vez; U3 y U4 sí.
7. **Preparar pruebas:** Postgres 16 como en `docs/CADENA-G214.md` regla 6 (y `export PATH=/usr/lib/postgresql/16/bin:$PATH`) · `cd centromando/pruebas && npm i && mkdir -p capturas` · `cd centromando/nucleo && npm i` · `cd /home/user && npm init -y && npm i pg`. g218d y g220a necesitan sus bases hechas antes con `base.sh` (lo dice cada archivo). En paralelo: cada grupo con su Postgres y su `/tmp` propios (`unshare -m`).
8. **Versiones:** solo en la parte 6, después de `git fetch` de main en los 6. Main avanzó → unir sin perder nada (antes `git fetch --unshallow origin main`). Choque en copias del núcleo: resolver `nucleo/` y volver a sincronizar. NUNCA forzar un push.
9. **Permiso bloqueado:** no rodearlo; anotarlo en "Bloqueado", decírselo a Josué y seguir con lo demás.
10. 320 px, modo oscuro, nunca confirm/alert. Nada de datos personales de Josué en commits ni textos públicos; archivos con su correo (config.js, instalar.sql, schema.sql): cambios puntuales sin imprimirlo. Los repos son públicos: un hoyo de seguridad se describe aquí solo cuando ya está corregido, y sin el paso a paso para usarlo.
11. **Duda chica:** decidir lo más simple y anotarlo. Error de otra parte: anotarlo en "Encontrado en el camino" con archivo y línea. No decir "listo" sin haberlo visto funcionar.
12. **Al terminar** (partes 1 a 5): commit, push, marcar ✅ y abrir UN solo chat siguiente con `create_session` (mismo entorno, sin source_url), título "CodeFix G226 · Parte N/6" y este prompt:
    `Continúa la CADENA G226. Eres la parte N de 6. Rama anterior: <TU_RAMA>. Si falta algún repo en /home/user, conéctalo con add_repo (CodeFixService, access push) y clónalo. Lee centromando/docs/CADENA-G226.md en esa rama y sigue sus reglas.`
    Antes de abrirlo, mirar con `list_sessions` que no exista ya. Si no se puede abrir, darle a Josué ese prompt listo para pegar. Si las pruebas de la parte no pasan y no se logra corregir, sacar ese cambio, anotarlo y seguir.
13. Respuestas cortas, en español, pasos fáciles.

## Partes
### ✅ 1/6 Lo que falla en vivo + lo conocido sin arreglar
**Resultado (rama `claude/g226-parte1`):**
- 🅿️ Conductor que borra su cuenta: el dueño conserva los arriendos con plata, sin datos de la persona (trigger `perfil_arrendatario`, se quitó la llave foránea `arriendos_arrendatario_fkey`; "Cuenta eliminada" en pantalla). Lo activo se cierra sin devolución, el pago automático se apaga y se avisa al dueño. Lo que se borró antes no vuelve.
- 🔴 401 de Estaciona, **causa sin confirmar**: la base en vivo YA tiene la bd 110 y el SQL de G225 sí cambia la tarea (probado con pg_cron real, 109 → 110 desde una tarea). Sigue llegando 1 por minuto: lo más probable es una tarea o webhook creado a mano en Supabase, que el repo no conoce. Arreglo por SQL que sale con G226: `instalar.sql` pausa (no borra) toda otra tarea que llame a `enviar` sin permiso. No cubre un webhook ni una tarea que llame a otra función: para eso, el paso de Josué en LANZAMIENTO "G226 🔎".
- 🩺 Núcleo `salud.sql`: ese 401 ahora dice qué tarea llama sin permiso ("sin permiso: tarea X") y las demoras de pg_net se juntan en 1 error (antes, uno distinto por cada milisegundo). Parte 6: mirar `errores` unos 10 min después de publicar.
- Errores en vivo ya corregidos en versiones nuevas: `reading 'k'` de pagos.js (Reservaki #5, BiciTaller #2, Estaciona #1: faltaba el caso sin precio) · "g214 sin red" (pruebas que se escapaban) · `claim_due_notifications` del CM. Reservaki #1 a #4 son avisos normales de la v3.7x.
- Pruebas: `g226p1.js` (10 ✓) · g128b con fecha de Chile · `central.js` al día (los links de "Vender en redes" son del módulo) y con `SOLO=<app>`; antes: `./base.sh /home/user/barberia barberia_prueba`.
- Cambió SQL en las 6: subir bd en las 6 en la parte 6.
- Estaciona 401: encontrar la causa real (¿qué tarea o trigger llama sin cabecera?, ¿la base en vivo ya tiene la bd 110?, ¿queda otro camino que no usa `enviar_cabeceras()`?). Buscar lo mismo en las otras 5. Si depende de un ajuste de Supabase, dejar el paso exacto para Josué.
- `node tunel/fallas.mjs errores`: revisar las 6, separando lo de versiones viejas ya corregido de lo que sigue (js/codigo de Reservaki, BiciTaller #2, Estaciona #1 `js/pagos.js:249`, CM "se congeló más de 3 segundos").
- Estaciona: al borrar su cuenta un conductor, el dueño conserva el historial de arriendos sin los datos personales del conductor.
- Pruebas que fallan sin ser de la app: g128b (fecha UTC) y `central.js` en Despega (línea 468).
### ✅ 2/6 Bases de datos de las 6 y núcleo SQL
**Resultado (rama `claude/g226-parte2`):** 39 verificaciones que fallan con el código viejo y pasan con el nuevo.
- 👥 Dos personas a la vez: Despega (última unidad, stock movido 2 veces, gift card usada en 2 pedidos, pedido cancelado que revivía) · Reservaki (saldo) · BiciTaller (cancelar y reagendar) · Billetera (saldo tras 2 anulaciones, fiado cobrado 2 veces) · Estaciona (misma hora para 2 personas) · núcleo (pago y cupón de meses con doble toque).
- 📅 Hora de Chile: cupones, garantías, gift cards, ofertas, espera, mantención, recordatorios, topes e ingresos del mes · Estaciona suma días y meses en hora de Chile · cuenta mensual del día 31 de Billetera.
- 🗑️ Estaciona: no se borra un lugar con reservas pagadas o devoluciones pendientes · Billetera: si el negocio conectado se borra, queda avisado el saldo.
- 🔴 Despega: `instalar.sql` fallaba al actualizar si la base tenía alguna cuenta de equipo (línea 35, regla de roles vieja). Parte 6: comprobar que la base en vivo de Despega sí quede en la bd nueva.
- 🕵️ `intruso.js` tiene fila en todas las tablas que faltaban: 0 problemas en las 6 y encuentra el hoyo puesto a propósito. Consultas sin límite: nada que falle.
- Cambió SQL en las 6 (subir bd en la parte 6). Parte 3 a 5: hay 2 mensajes nuevos: al borrar un lugar con reservas (Estaciona, `js/app.js:630`) y al cobrar de más en un encargo (núcleo).
- Pruebas: `g226p2.js` (6 apps a la vez, ~10 s; `node g226p2.js <app>` para una). Pasan U1 a U4, `g226p1` y 41 pruebas viejas del tema (las g59, g65, g74c, g84 y g91 necesitan su base hecha antes con `base.sh`; g53b, con `reservaki/supabase/pruebas/correr.sh`).
- Plata y stock: totales, abonos, descuentos, redondeo, anular dos veces, montos negativos o nulos, cobros repetidos.
- Dos personas a la vez: misma hora, mismo cupo, último producto, doble toque.
- Fechas: día y mes en hora de Chile, no UTC (también cambio de horario y fin de mes).
- Permisos: agregar filas de ejemplo a lo que `pruebas/intruso.js` no cubre (lista en CADENA-G225, parte 5) y correrlo. Consultas sin límite y borrados en cascada que pierdan datos de otro.
### ✅ 3/6 Código de Despega y Reservaki, archivo por archivo
**Resultado (rama `claude/g226-parte3`):** 37 errores que fallan con el código viejo y pasan con el nuevo. Sin cambios de SQL ni de núcleo.
- 🔗 Links públicos sin señal (`/r/`, `/t/`, `/b/`): decían "no encontrado" o mostraban horas tomadas como libres; ahora avisan y cargan solos. `/r/` ya no consulta sin parar con el tiempo en 0 ni cierra los datos de transferencia; la foto del comprobante se conserva si falla el envío.
- 📴 Sin internet y con la sesión de más de 1 hora, las dos apps quedaban en blanco: ahora abren con lo guardado (`sesion()` en `shared/cuenta.js`). **Parte 4 y 5: mirar lo mismo en BiciTaller, Billetera, Estaciona y CM.**
- 👆 Doble toque: producto, mover stock, cobro con gift card. 📦 Editar un producto no pisa el stock vendido mientras tanto (las dos apps).
- 🤫 Errores tragados que ahora se dicen: guardar o borrar producto sin señal, borrar movimiento, bloquear contacto, suspender, abrir una hora. La Boleta SII desde la caja de Reservaki no funcionaba (`ev.currentTarget` después de un `await`): **buscar ese patrón en las otras apps.**
- 💬 Respuestas atrasadas de otro chat o bandeja, y textos a medio escribir que se borraban.
- Prueba: `g226p3.js` (6 grupos, 4 a la vez, ~1,5 min; `node g226p3.js <grupo>` para uno). Pasan U1 a U4, g226p1, g226p2 y las viejas del tema. No corrió `g199a` (Estaciona): pide historial de git que el clon no trae.
### ✅ 4/6 Código de BiciTaller y Billetera, archivo por archivo
**Resultado (rama `claude/g226-parte4`):** errores corregidos con 42 pruebas que fallan con el código viejo y pasan con el nuevo. Sin cambios de núcleo. **BiciTaller cambió SQL (`taller_trabajo`): subir su bd en la parte 6.**
- 📴 Las dos abren sin internet con lo guardado, y "Cerrar sesión" sin internet ahora sí cierra (antes al volver entraba sola). **Parte 5: mirar las dos cosas en Estaciona y CM.**
- 🔗 Links públicos sin señal cargan solos; `/r/` no consulta sin parar con el plazo en 0; si la dirección a domicilio no se guarda, lo dice.
- 👆 Doble toque y sin señal: comprobante del cliente, bici, calificar, repuestos y venta de mostrador quedan una sola vez.
- 💸 Editar un producto o repuesto no pisa el stock; el balance no esconde cobros si falla la consulta; meses con más de 500 movimientos y más de 1000 clientes se ven completos (**buscar en la parte 5: el servidor entrega de a 1000**); cuotas que parten el 31.
- ✍️ No se borra lo escrito al cambiar el estado de la orden, al volver a la app o si el servidor rechaza. El sí/no del cliente al presupuesto no se pisa.
- Prueba: `g226p4.js` (7 grupos, 4 a la vez, ~2 min; `node g226p4.js <grupo>`). Pasan U1 a U4, g226p1-p3 y ~160 viejas. Fallan igual con el código de antes: g112, g164b, g173, g185b, g196f, g198b, g34_panel, g44b, g61_ui, g93b · g33_dominio (solo CM, 2 ✗: mirar en la parte 5). Las viejas de a una por base: varias comparten `p_g66_*` y chocan si corren juntas.
### ✅ 5/6 Código de Estaciona, Centro de Mando, núcleo JS, `sw.js` y funciones Edge
**Resultado (rama `claude/g226-parte5`):** 48 verificaciones, 47 fallan con el código viejo y todas pasan con el nuevo. Sin cambios de SQL. **Cambió el núcleo (`ayuda-mas`, `cupones`, `ia`), los 6 repos y la función `enviar` de Estaciona.**
- 📴 Estaciona y CM: sin señal y con la sesión de más de 1 hora ya no sacan de la cuenta ni quedan en blanco; "Cerrar sesión" sin internet ahora cierra.
- 🅿️ Estaciona: respuestas atrasadas que tapaban otra pantalla, toques dobles (aprobar, calificar, chat, identidad), meses que parten el 31, foto de perfil que se perdía. `sw.js` conserva la versión guardada hasta tocar "Actualizar".
- 🎯 CM: con más de 1000 anotaciones lo último no se veía ni iba en el respaldo; lo anotado durante una carga desaparecía; aterrizar y pedidos perdían datos si fallaba el guardado; F29 con el mes en hora de Chile y aviso si una app no contesta.
- 🌙 Núcleo y paneles: después de las 21:00 usaban la fecha de mañana (cupones, promos, "vence hoy"). Asistente: "el 31" en febrero daba 3 de marzo. BiciTaller decía "Se subió lo anotado sin internet" con internet.
- ⚙️ `enviar` de Estaciona: avisos repetidos o perdidos, y fotos que no se borraban. **Parte 6: subir `VERSION` a 1.7 (index.ts y `version.json` → `funcion`) y generar `corto.ts`**; el paso para pegarla está en LANZAMIENTO "G226 🔎".
- Prueba: `node g226p5.js` (10 grupos, ~1,5 min; `node g226p5.js <grupo>`; `edge` solo necesita `node --experimental-strip-types`). Pasan U1 a U4, g226p1-p4 y ~50 viejas (las cm_*, est_* y g84* necesitan antes su base con `base.sh`). Fallan igual con lo de antes: cm_p5, cm_pagos y final_cm (este además se corta a los 170 s). g33_dominio pasa entera con una base recién hecha. No se leyeron línea por línea: `admin/control.js`, `modulos.js`, `apps.js` y los paneles (se buscaron los errores ya conocidos).
- Lo mismo, más: paso de una versión vieja a la nueva sin quedar pegado, caché, Asistente, pagos. Funciones Edge: se corrigen en el repo y se deja el paso para que Josué las pegue; decir cuál, dónde y por qué.
### 6/6 ✅ Cierre: unir, probar y publicar en main de los 6 · rama `claude/g226-parte6` (en los 6)
**Resultado:**
- Main no había avanzado en ninguno: no hubo nada que unir. Pasaron las 56 pruebas de la lista (U1 a U4, g226p1-p6, g225p1-p5 y las de G225).
- Versiones: núcleo 4.31 · CM 6.61 bd 5.09 · Despega 7.95 bd 6.36 · Reservaki 4.52 bd 3.66 · Billetera 1.21.206 bd 116 · BiciTaller 3.132 bd 3.13 · Estaciona 2.120 bd 111, `enviar` 1.7 con su `corto.ts`.
- Error nuevo visto en vivo y corregido: CM `uso_latido` fallaba cada minuto porque "Avisos de descanso" está guardado como número en los planes (60 y 30). Prueba `g226p6.js`.
- `g226p4` fallaba 1 de cada 4 veces: era la prueba (escribía antes de que la ventana pusiera el cursor), no la app. Corregida.
- Actualización como en vivo: bases con datos hechas con el código de main y encima lo nuevo, 2 veces, dentro de un `execute`: 0 errores y 0 filas perdidas en las 6.
- Pasos de Josué: LANZAMIENTO.md "G226 🔎".

Lo que se pedía en esta parte:
- Regla 8 y todas las pruebas: U1 a U4 · g226p1-p5 · g225p1-p5 · y la lista de "Lo que se pedía en esta parte" de CADENA-G225, parte 6. Si algo falla, corregir antes de publicar; si no se puede, dejar ESO fuera de main y decirlo.
- Repetir la actualización como en vivo: bases con datos creadas con el código de main y encima lo nuevo, 2 veces: 0 errores y 0 filas perdidas.
- Versiones con `versiones.py --subir`, bd en las que cambió el SQL, `corto.ts` si cambió una función. PROMPT.md, PLAN.md y APP.md al día · LANZAMIENTO.md "G226 🔎" con los pasos de Josué.
- **Publicar en main de los 6** (push normal; Josué lo pidió, ver Origen) y comprobar en GitHub que main quedó con las versiones nuevas. Si el permiso se bloquea: regla 9, y pedirle a Josué que lo apruebe en ese chat.
- Mirar que las 6 apps en vivo abran con la versión nueva, y `errores` por si aparece algo nuevo.
- Cerrar con un resumen corto: qué quedó hecho, qué no y sus pasos. No abrir otro chat.

## Encontrado en el camino
- ⚠️ **Otras cadenas a la vez:** G227 (velocidad) y G228 (revisión visual) corren en los mismos 6 repos y también publican en main. No tocar sus ramas ni sus chats. Cambios chicos y puntuales, sin reordenar ni reformatear archivos. Al empezar cada parte, `git fetch` de main en los 6 y unir si avanzó. Parte 6: antes de publicar, mirar con `list_sessions` si la parte 6 de otra cadena está trabajando; si lo está, esperar con `send_later` (cada 20 min), unir y probar todo de nuevo. `git fetch` otra vez justo antes del push.
- Sospecha (sin reproducir): Reservaki tuvo demoras "Timeout of 5000 ms" a las 05:00 y 07:00 UTC del 23/12, y todas sus llamadas ya usan 20 s. Puede que su base no se haya actualizado a la 3.65 o que tenga otra tarea a mano.
- Sospecha (sin reproducir): CM "se congeló más de 3 segundos" (#89 y #90), 1 persona, 1 solo momento, justo al pasar de 6.58 a 6.59. Es de velocidad: va en el otro chat.

- `billetera/supabase/pruebas/pruebas.sql` línea 38 ("prueba gratis") falla igual con el código de antes: prueba desactualizada, no es de la app.
- Sospecha 2/6 (sin corregir): membresías de Reservaki y planes de BiciTaller mensuales que parten un 31 se quedan en el 28 después de febrero · Billetera: anular en la caja el gasto de una cuenta por pagar la deja "pagada" · Billetera: se puede cerrar una conexión con saldo distinto de 0 · BiciTaller: pasar de completada a cancelada no devuelve el stock · núcleo: a un encargo se le puede bajar el precio por debajo de lo ya pagado.
- Sospecha 5/6 (sin corregir): `cfx_pagos_lista` entrega 200 pagos como máximo: el F29 quedaría corto con más de 200 aprobados por app · `enviar` de Estaciona: si faltan las claves push, los avisos se dan por enviados · CM: guardar sin señal con la sesión vencida puede tardar ~30 s en avisar.

## Fuera de esta cadena
- Velocidad y rendimiento (otro chat, falta que Josué confirme) · borrar tablas viejas · oferta PRIMERACOMPRA · funciones nuevas o mover módulos entre apps · Contenido, Portafolio, Reservehub y Capstone.

## Bloqueado
(nada aún)
- Sospechas de la parte 3 (sin reproducir, no tocadas). Despega: anular en Caja una venta pagada con gift card no devuelve el saldo · si el servidor rechaza una venta de la Caja, `subirReg(...).catch(()=>{})` no lo dice · "Repetir" del catálogo reemplaza el carrito sin preguntar · se acepta precio negativo en productos. Reservaki: "Caja de hoy $0" si falla `ver_caja` · foto del chat "(imagen vencida)" cuando solo no hay señal. Las dos: con wifi pero sin internet real, una acción puede esperar ~30 s.
- Sospechas de la parte 4 (sin reproducir, no tocadas). BiciTaller: el chat minimizado cuenta mensajes de otros clientes · `/t/`: si se pierde la respuesta de `reservar`, el reintento dice "ya no está disponible". Billetera: comprobante del portal con la respuesta perdida y reintentado puede quedar 2 veces · una sección que falla sin señal deja a la vista la anterior · `admin.js` (`feriados`, `fichaNegocio`) cierra la primera ventana que encuentra, no la suya · `cargarReclamados` y Datos no dicen si la consulta falla.
- `celular.js` en Despega y Reservaki (visual, no comparado con el código de antes; le toca a G228): en ☰ Más del barbero, "Clientes y fidelidad" y "Ordenar categorías" salen encimados a 320 px · el botón + tapa "No entrar en este equipo" · el Asistente flotante tapa botones en Inicio y Pedidos de Despega.
