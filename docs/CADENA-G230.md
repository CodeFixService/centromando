# 🚀 CADENA G230 · Módulos y lanzamientos fáciles (6 chats seguidos, cada uno abre el siguiente)

Origen: Josué (25/12/2026): la pantalla CM → Control → 🧩 Módulos "tiene muchas opciones, la encuentro muy poco intuitiva"; la quiere simple, real y escalable. Aprobó la idea y pidió: 6 partes, y **la parte 6 sube directo a main**.
Punto de partida: main con G229 (núcleo 4.35). Estado del código revisado al escribir esto; ninguna parte está hecha.

## Lo que decidió Josué (no se vuelve a preguntar)
1. La pantalla queda en 3: **Módulos** (lista) · **🚀 Lanzar** · **💲 Precios** ("está súper bien": no se rediseña).
2. En Lanzar salen **solo los apagados** (o en espera). Se elige uno → **precio de lanzamiento (lo pone él)** → **hasta qué fecha** → Lanzar, ahora o programado.
3. Al lanzarse se **prende solo** y entra **solo en su categoría** (Ventas · Clientes · Mi negocio); se muestra cuál, y ahí mismo se puede cambiar.
4. Pasada la fecha vuelve solo al **precio normal** (el de Precios) y **sigue prendido**.
5. **🆕 Nuevo 7 días:** a) en 🛒 Adquirir módulos y en el pop-up, desde el lanzamiento; b) en el ☰ Más del cliente, desde que ESE negocio lo obtuvo, "para que entienda que ese fue el que se compró y no se maree".
6. **Pop-up:** los 7 primeros días, **hasta 2 veces al día**, no seguidas; no sale a quien ya lo tiene. "No mostrar más" se mantiene.
7. **Precio conservado:** quien compra a precio de lanzamiento lo mantiene mientras pague a tiempo; con 🔁 pago automático se conserva solo. Si no paga a tiempo o corta el automático y se le vence, paga el normal. Se le **dice claro antes de comprar** y en su módulo.

## Lo que YA existe (reutilizar, no duplicar)
- `nucleo/sql/modulos_extras.sql`: ficha `lanzamiento {precio, hasta, primeros}` y `cfx_modulo_lanzamiento` (pasada la fecha ya vuelve al normal) · `cfx_modulo_precio_neg` = único precio que se ve y se cobra · `cfx_modulo_lanzar_ya`, `cfx_modulo_lanzar`, `cfx_modulo_programar`, cron `cfx_modulos_lanzar_programados` cada 10 min · `cfx_modulos_sub_t` congela `precio_congelado` con el pago automático.
- `nucleo/sql/lanzamientos.sql`: pop-up `cfx_lanzamientos_para_mi` / `cfx_lanzamiento_marcar` (hoy 1 vez al día, máx. 3 días) y métricas. `nucleo/ayuda.js` `lanzamiento()` lo muestra (1 por apertura).
- `cfx_modulo_categoria_de` = categoría automática. `admin/modulos.js` = pantalla del CM. `nucleo/modulos.js` = tienda. G229 en PROMPT.md = reglas de un solo estado por módulo.

## Reglas para cada chat
1. **Ahorrar contexto:** leer solo este archivo, `CLAUDE.md` y lo que toca. PROMPT.md, INDUCCION.md y PLAN.md: con grep. Sin subagentes. Dejar aquí máx. 10 líneas para la siguiente.
2. **Repos** en /home/user: centromando, despegapyme, reservaki, bicitaller, billetera, estacionamiento. Falta alguno → `add_repo` (CodeFixService, access push) y clonar. Enlaces: `cd /home/user; for p in SaaS:centromando saas:centromando Aplicaciones:despegapyme Barberia:reservaki barberia:reservaki Taller:bicitaller taller:bicitaller Emprendedor:billetera emprendedor:billetera Estacionamiento:estacionamiento; do ln -sfn ${p#*:} ${p%%:*}; done`. Partes 1 a 5 trabajan en `centromando`; las apps solo se necesitan para probar (Despega) y en la 6.
3. **Ramas** en centromando: `claude/g230-parteN` desde la anterior (la 1 desde main). Partes 1 a 5: no se toca main, ni las copias del núcleo ya publicadas en las apps (sincronizar para probar está bien, sin commit). **Solo la 6 publica.** Nunca forzar un push.
4. **Núcleo** solo en `nucleo/` → `python3 nucleo/sincronizar.py /home/user` → `git checkout icons/badge.png`. BiciTaller: después, `node supabase/generar.mjs`. SQL re-ejecutable (corre 2 veces); RPC de admin = `perform <CHK>` + revoke/grant. Archivos con el correo de Josué: a mano.
5. Compatibilidad: el CM nuevo puede hablar con una app de base vieja → si falta una función, la opción no sale (nunca error). No borrar datos ni quitar derechos de nadie.
6. Nunca confirm/alert de Chrome. Mirar a 320 px y en oscuro.
7. **🧪 Pruebas (orden de Josué, manda):** partes 1 a 5, solo la prueba propia `pruebas/g230pN.js`, máx. 3 verificaciones. Parte 6, UNA pasada global. Nada de correr las antiguas; el resto lo prueba Josué.
8. Entorno: Postgres 16 local y `pruebas/base.sh` (INDUCCION.md, primeras 45 líneas). No commitear node_modules ni capturas.
9. **Al terminar** (1 a 5): commit, push, marcar ✅ aquí y abrir UN chat con `create_session` (mismo entorno, sin source_url; mirar antes con `list_sessions` que no exista), título "CodeFix G230 · Parte N/6" y este prompt:
   `Continúa la CADENA G230. Eres la parte N de 6. Rama anterior: <TU_RAMA>. Si falta algún repo en /home/user, conéctalo con add_repo (CodeFixService, access push) y clónalo. Lee centromando/docs/CADENA-G230.md en esa rama y sigue sus reglas.`
   Si no se puede abrir, darle a Josué ese prompt. Si algo quedó roto: no abrir el siguiente y avisarle.
10. Con Josué: respuestas cortas, en español, pasos fáciles.

## Partes
### ✅ 1/6 Base: lanzar en un paso
- `cfx_modulo_lanzar_con(p_clave, p jsonb)` con `{precio, hasta, cuando, categoria}`: solo apagados o en espera; precio entre 1 y el normal − 1; `hasta` ≥ hoy (o ≥ `cuando`); guarda la ficha y lanza ya, o deja programado. Que el cron respete lo mismo y que un relanzamiento parta de cero.
- 🆕 calculado, sin tarea aparte: `nuevo_hasta` = lanzado + 7 días (tienda) y por negocio = desde que lo obtuvo + 7 días (en `cfx_modulos()`, para el ☰ Más; una renovación no lo reinicia).
**Notas de la 1 (prueba `g230p1.js`, 3/3 ok):**
- `cfx_modulo_lanzar_con(p_clave, p)`: `precio`, `hasta` AAAA-MM-DD, `cuando` ISO (vacío = ahora), `categoria` (vacía = no cambia). Devuelve `cfx_modulos_cm()`.
- `cfx_modulos_cm()`: `lanzamientos.con` = true si la base la tiene; `fichas[].lanzable` = lo que sale en 🚀 Lanzar (sin ocultos).
- Programado: queda en `espera` con `lanzamiento.antes`, y ese precio NO rige hasta lanzarse. ✕ cancelar = `cfx_modulo_programar(clave, null)`: vuelve a como estaba, sin precio.
- Un módulo 🎁 gratis para todos no se lanza con precio (error claro). Ojo parte 3: `prendido: true` en la ficha no saca de `espera`; para eso, lanzar.
- 🆕 `cfx_modulos_tienda().modulos[].nuevo_hasta` (el `nuevo` viejo de 30 días sigue: la 5 decide quitarlo) y `cfx_modulos()._nuevos` = `{clave: hasta}` para el ☰ Más.
- `cfx_modulos_negocio.obtenido` (trigger): renovar no lo reinicia; comprar tras la prueba, o volver pasada la gracia, sí.
### ✅ 2/6 Base: precio de lanzamiento conservado
- Al aprobarse un pago hecho a precio de lanzamiento, guardar ese precio en el derecho del negocio. `cfx_modulo_precio_neg` lo usa al renovar si está vigente (hasta el vencimiento más los días de gracia que ya existen). Vencido → se borra y paga el normal. Pago automático: `precio_congelado` ya lo hace; unir las dos cosas sin contar doble los descuentos.
- La tienda recibe los datos para decirlo (precio de lanzamiento, hasta cuándo, normal, y si lo está conservando). Revisar mensual y anual, y el aviso de vencimiento: "Renueva antes del … para no perder tu precio".
**Notas de la 2 (prueba `g230p2.js`, 3/3 ok; pagos simulados en base local, sin Mercado Pago real):**
- `cfx_modulos_negocio.precio_lanz` = precio de lanzamiento al mes SIN descuentos (Premium, oferta y cupón van encima, una vez). `precio_congelado` sigue siendo el monto final que cobra 🔁.
- Se anota al PEDIR el pago (`cfx_pagos.lanz`, `cfx_mp_subs.lanz`; 0 = normal) y pasa al derecho al aprobarse: pedido el último día y aprobado después, vale. Regalos, keys y combos no lo dan.
- Vencido + días de gracia → se borra solo y paga el normal. Si hay un lanzamiento más barato que el que conserva, paga el menor.
- Tienda: `modulos[].conserva` = `{precio, normal, hasta, limite}` o null (base sin descuentos; lo que paga es `precio`). Antes de comprar: `lanzamiento {precio, hasta}` y `lista` (normal). Parte 5: "Renueva antes del `hasta`".
- CM: `cfx_modulo_negocio_admin` trae `conserva` en cada derecho (parte 3 puede mostrarlo). El aviso de vencimiento ya lo dice; el de cambio de precio no le llega a quien conserva uno menor.
- Sin tocar: 🎁 regalar un módulo a otro cobra el precio de quien regala (ya era así con Premium), también el conservado.
### ✅ 3/6 CM: pantalla Módulos simple
- Pestañas principales: 🧩 Módulos · 🚀 Lanzar · 💲 Precios. Lo demás (ofertas, cupones, regalos, negocios, métricas, venta) en "⋯ Más", sin perder nada.
- Módulos: buscador, filtros Todos / Prendidos / Apagados / En lanzamiento con su número, y filas agrupadas por categoría: ícono, nombre, precio e interruptor. Tocar = ficha; lo avanzado, plegado. Que aguante 200 módulos.
**Notas de la 3 (prueba `g230p3.js`, 3/3 ok; pantalla mirada a 320 px en oscuro con datos simulados):**
- `admin/modulos.js`: `TABS` = fichas · lanzar · precios · mas; `MAS` = lo de ⋯ Más (botones `data-ir`). Estilos `mm-*` en `app/cm.css`. 🏷️ Cupones salta a Control → Cupones (`o.ir`, REGLA G145).
- Reutilizar en la 4: `vivo(f)`, `lanz(f)` (precio que rige), `partes(f)` = [ícono, nombre], `llano(txt)` para buscar, `corta(fecha, hora)`, `precioDe(f)`.
- Base: `cfx_modulos_cm().fichas[].lanz` = precio de lanzamiento que rige hoy o null (base vieja: se calcula en pantalla).
- `lanzar(c)` sigue como en G210, solo cambió el nombre: la 4 la rehace. El interruptor de un módulo ⏳ en espera pregunta y llama `cfx_modulo_lanzar` (sin precio): la 4 puede llevarlo a los 3 pasos con ese módulo elegido.
- Prender uno apagado desde el interruptor NO avisa a los clientes ni pone 🆕; para eso, 🚀 Lanzar.
- La ficha ya no reenvía el precio de lanzamiento ni el programado si no se tocaron (se perdía `antes` al guardar).
- Parte 6: `LANZAMIENTO.md` y `APP.md` nombran 🧩 Fichas y 🚀 Lanzamientos (ahora Módulos y Lanzar). Pruebas viejas g195, g74b y g81 usan las pestañas antiguas (no correrlas).
### ✅ 4/6 CM: 🚀 Lanzar en 3 pasos
- 1) elegir (solo apagados, con buscador) → 2) precio y fecha, viendo el normal tachado y la categoría → 3) resumen y Lanzar ahora / Programar. Opción de lanzarlo en varias apps a la vez, con el resultado de cada una.
- Debajo: En lanzamiento (días que quedan, precio, cancelar programación, terminar el precio antes) y métricas simples: vieron · tocaron · compraron.
**Notas de la 4 (prueba `g230p4.js`, 3/3 ok; pantalla mirada a 320 px en oscuro con datos simulados, varias apps también simuladas):**
- Solo cambió la pantalla (`admin/modulos.js`, `admin/control.js`, `mm-*` en `app/cm.css`): sin SQL nuevo ni cambios en `nucleo/`.
- `lanzar(c)` → `paso1` / `paso2` / `paso3` / `resultado`; `W` = lo que se está lanzando; `empezar(f)` abre el paso 2 desde cualquier parte (el interruptor de un ⏳ en espera ya lo usa).
- Varias apps: `o.otras()` (control.js) = las conectadas, sin CM ni Cerebro. Las que no se pueden salen con el motivo; 🔁 reintenta solo las que fallaron. Cancelar o terminar se hace app por app.
- ⏹️ Terminar el precio = `cfx_modulo_ficha_guardar {lanzamiento: null}`: sigue prendido y quien compró conserva su precio.
- Base vieja (sin `lanzamientos.con`): lanza o programa solo lo que está en espera, sin precio, y dice que falta actualizar. Lo 🎁 gratis para todos se lanza sin precio.
- Orden ↑↓ y 🧹 quedaron en Lanzar → ⚙️ Más opciones; ↩️ A espera, en ✅ Ya lanzados.
- "Vieron · tocaron · compraron" sale de `metricas.lista` (compras a 30 días). Parte 5: si cambia el conteo del pop-up (2 al día), `vistas` = suma de `veces` y hoy tiene tope 3.
- Parte 6: `sincronizar.py` también cambia `supabase/instalar.sql` del CM (aquí no se subió).
### ✅ 5/6 Lo que ve el cliente
- Pop-up: 7 días, hasta 2 al día con unas 4 horas entre uno y otro, precio de lanzamiento con el normal tachado y "hasta el …". 🆕 en Adquirir módulos y en el ☰ Más. Ficha y ventana de pago: "Conservas este precio mientras pagues a tiempo. Con pago automático se mantiene solo."
**Notas de la 5 (prueba `g230p5.js [base | pantalla]`, 3/3 ok; pantallas miradas a 320 px en oscuro con datos simulados):**
- Pop-up (`lanzamientos.sql`): 7 días, 2 al día y 4 horas contando TODOS los lanzamientos de la cuenta; si hay varios se turnan. Columnas nuevas `veces_dia` y `ultima`; `veces` ahora cuenta cada vista, sin tope.
- "Ver módulo" sigue apagando el pop-up de ese módulo, igual que "No mostrar más" (así era en G210; Josué no pidió cambiarlo).
- Precio en el pop-up: `cfx_lanzamientos_para_mi().precio` = `{precio, lista, lanzamiento, hasta}`; no viene si ya lo usa, es gratis o la venta está apagada.
- App abierta por días en el teléfono: al volver a ella tras 4 horas también revisa.
- 🆕 en ☰ Más: `esNuevo` en `ayuda.js` (por `modulo`, clave o `MOD_ITEM`). Tienda: `nuevo_hasta`; el "nuevo" de 30 días queda solo para bases viejas.
- "Conservas este precio…" lo arma `trato()` en `modulos.js` (tienda, ficha y ventana de pago); al marcar 🎁 para otra cuenta se esconde.
- Parte 6: revisar que en las 5 apps la opción del ☰ Más calce con la clave del módulo (si no, agregarla a `MOD_ITEM`). Las pruebas viejas g210p3 y g210p5 esperan 1 vez al día y máx. 3 (no correrlas).
- Parte 6: el emoji 🆕 se dibuja como ícono. Tras sincronizar cambian `shared/` y `supabase/instalar.sql` del CM (aquí no se subieron).
### ✅ 6/6 Cierre: directo a main
- Unir main, sincronizar las 6, subir versiones (`versiones.py --subir` y `bd`), revisar que las 5 apps muestren 🆕 y el pop-up, PROMPT/PLAN/LANZAMIENTO/APP al día, una pasada `universales.js` + `g230p*.js`. Commit y **push directo a main en las 6**. A Josué: los pasos cortos (Cloudflare → Actualizar base → probar → Liberar).
**Notas de la 6 (universales y `g230p1…p6.js` ok; núcleo 4.36 · CM 6.66 bd 5.12 · Despega 7.100 bd 6.38 · Reservaki 4.56 bd 3.69 · Billetera 1.21.211 bd 118 · BiciTaller 3.136 bd 3.15 · Estaciona 2.125 bd 113):**
- Corregido: en BiciTaller el 🆕 de 📣 Promo destacada salía también en 🏷️ Promociones (misma clave `promos`); 🔔 Recordatorios ahora calza con `mantencion`. En Despega, "Vender en redes" también dice 🆕 si lo nuevo es `webhooks` o `medicion`.
- Con `modulo` en la opción manda ese módulo, no su clave (`esNuevo`, ayuda.js).
- Falta probar con datos reales: pago real de Mercado Pago a precio de lanzamiento y su renovación (aquí fue simulado).

## Bloqueado / encontrado en el camino
(nada todavía)
