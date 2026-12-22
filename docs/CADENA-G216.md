# 🙈 CADENA G216 · Cada app con lo suyo (6 chats seguidos, cada uno abre el siguiente)

Origen: "🧭 Josué decide" de `docs/CADENA-G212.md` / `G213`. Josué autorizó que la **parte 6 publique directo en main de los 6 repos** (push normal, nunca forzado) sin volver a preguntar. Rama anterior de la parte 1: `main` (núcleo 4.20).

## Lo que decidió Josué
- **A) Módulos:** cada app muestra solo los que le corresponden. Los que no calzan se OCULTAN, no se borran. Quien ya tiene o usa uno lo sigue viendo con sus datos. Se revierte en CM → 🧩 Módulos. Lista base: Despega: ficha, arriendos · Reservaki: ficha, arriendos · Billetera: ficha, tallas, ofertas, arriendos, garantias · Estaciona: 3 formas de arriendo mensual → queda la más completa a la vista, las otras se ocultan sin perder datos · BiciTaller: revisar y PROPONER; no ocultar nada sin su OK.
- **B) El nombre es "Billetera"** en todo lo que ve la gente (hoy también dice "Libreta de Cobros" o "emprendedor"). NO cambiar repo, Supabase, dirección web, claves guardadas en el teléfono ni nombres internos (se perderían sesiones o datos).
- **C) Pantallas /admin/** de Reservaki, BiciTaller y Billetera: solo comparar con el CM. NO borrar.
- **D) Tablas viejas:** NO tocar.

## Reglas para cada chat
1. **Ahorrar contexto:** las partes 2 a 6 leen SOLO este archivo y el APP.md de los repos que tocan. PROMPT.md, PLAN.md y MEMORIA.md: solo grep. Sin subagentes. No releer ni imprimir archivos enteros. Cada parte deja aquí máx. 10 líneas con lo que la siguiente necesita.
2. **Repos** en /home/user: centromando (CM + núcleo), despegapyme, reservaki, bicitaller, billetera, estacionamiento. ⛔ Contenido NO se toca. Falta alguno → `add_repo` (CodeFixService, access push) y clonar con `--depth 50`. Enlaces (los usan sincronizar.py y las pruebas): `cd /home/user; for p in SaaS:centromando saas:centromando Aplicaciones:despegapyme Barberia:reservaki barberia:reservaki Taller:bicitaller taller:bicitaller Emprendedor:billetera emprendedor:billetera Estacionamiento:estacionamiento; do ln -sfn ${p#*:} ${p%%:*}; done`
3. **Ramas** `claude/g216-parteN` en los 6 repos, desde la parte anterior: `git fetch origin <RAMA_ANTERIOR> && git checkout -B claude/g216-parteN FETCH_HEAD`. Empujar los 6 aunque no se toquen. **Main solo en la parte 6.**
4. **Núcleo:** se edita solo en `nucleo/` → `python3 centromando/nucleo/sincronizar.py /home/user` → `git checkout icons/badge.png` en cada repo. SQL re-ejecutable; si cambia, subir bd en las 6 (en la parte 6).
5. **Pruebas por parte:** `pruebas/g216pN.js` (máx. 3 verificaciones, que falle con lo viejo) + `node universales.js U1 U2` y luego `U3 U4` + las g216 anteriores. Parte 6 además: g213p1-p6, g214p1-p6, g215 y g215b. En paralelo solo si no comparten base (g215* y U4 comparten las de apps6.js).
6. **Preparar pruebas:** Postgres 16 como en `docs/CADENA-G214.md` regla 6 (y `export PATH=/usr/lib/postgresql/16/bin:$PATH`) · `cd centromando/pruebas && npm i && mkdir -p capturas` · `cd /home/user && npm init -y && npm i pg`.
7. **Versiones:** solo en la parte 6 y DESPUÉS de `git fetch` de main en los 6 (otro chat puede haber usado los mismos números). Main avanzó → unir sin perder nada (el clon es corto: antes `git fetch --unshallow origin main`). Choque en copias del núcleo: resolver `nucleo/` y volver a sincronizar. Hubo rebase → subir a una rama nueva: NUNCA forzar un push.
8. **Permiso bloqueado:** no rodearlo; anotarlo en "Bloqueado" y seguir con lo demás.
9. 320 px, modo oscuro, nunca confirm/alert. Nada de datos personales de Josué en commits ni textos públicos; archivos con su correo (config.js, instalar.sql, schema.sql): cambios puntuales sin imprimirlo.
10. **Duda chica:** decidir lo más simple y anotarlo. No frenar la cadena.
11. **Al terminar:** commit, push, marcar ✅ y abrir el siguiente chat con `create_session` (mismo entorno, sin source_url), título "CodeFix G216 · Parte N/6" y este prompt:
    `Continúa la CADENA G216. Eres la parte N de 6. Rama anterior: <TU_RAMA>. Si falta algún repo en /home/user, conéctalo con add_repo (CodeFixService, access push) y clónalo. Lee centromando/docs/CADENA-G216.md en esa rama y sigue sus reglas.`
    Si no se puede abrir, darle a Josué ese prompt listo para pegar.
12. Respuestas cortas, en español, pasos fáciles.

## Partes
### 1/6 ✅ Plan, inventario y mecanismo en el núcleo (rama `claude/g216-parte1`)
- Interruptor nuevo `cfx_modulos_registro.oculto` (null = nadie decidió · true · false = Josué dijo mostrar), aparte de prendido/espera: al mostrarlo vuelve tal como estaba. Regla de siempre `cfx_modulo_ve`: quien tiene derecho, plan o datos lo sigue viendo.
- Sale de: tienda, recomendados, packs, prueba, regalos en pack, regalo de bienvenida, 🚀 lanzamientos (lista, cron, pop-up, "siguiente"), ☰ Más y Apagados.
- **Para aplicarlo en una app (partes 2 y 3), 1 línea** en su instalar.sql justo después de `cfx_modulos_fichas(...)`: `do $$ begin perform public.cfx_modulos_ocultos_fabrica(array['ficha', 'arriendos']); end $$;` (BiciTaller: schema.sql + `node supabase/generar.mjs`). No pisa lo que Josué cambie en el CM.
- ☰ Más: `cfx_modulos()` trae `_ocultos` y ayuda.js saca solo las opciones con `apagado: true`. Reconoce la opción por su `k`, por el mapa MOD_ITEM o por `modulo: 'clave'` (ponerlo si la clave es otra).
- CM → 🧩 Módulos: 👁️ Mostrar en la lista, 🙈 Ocultar dentro de la ficha, filtro 🙈 Ocultos (`cfx_modulo_ocultar`). Nada quedó oculto todavía: eso es de las partes 2 y 3.
- Prueba `g216p1.js` (falla con lo viejo) + U1 a U4 + g210p1-p5 + g215 + g215b: OK.

### 2/6 ✅ Aplicado en Despega y Reservaki (rama `claude/g216-parte2`)
- `instalar.sql` de las dos: 1 línea `cfx_modulos_ocultos_fabrica(array['ficha', 'arriendos'])` tras `cfx_modulos_fichas(...)`. No hizo falta tocar el JS: las claves calzan y el 🔎 buscador y el 🧠 Asistente leen el mismo ☰ Más. Ningún otro texto de la app los nombra.
- Las páginas públicas (tienda `t/`, link `b/`) ya salían vacías sin el módulo; quien lo tiene las sigue mostrando.
- Prueba `g216p2.js` (~35 s) (falla con lo viejo): sirve de molde para Billetera y Estaciona (lista de fábrica, Más, buscador, Asistente y "con datos vuelve"). Con la venta apagada (así viene la base local), Reservaki muestra los prendidos sin candado: es lo de siempre.
- `g215b.js`: Reservaki ya no espera ver arriendos (6.º dato de CASOS = lo que debe estar oculto). **Parte 3:** ahí mismo y en `g216p1.js` (usa Estaciona y Billetera) ajustar solo lo que se oculte.
- OK: U1 a U4, g216p1, g216p2, g215, g215b, g205b, g209p4, g209p5, g210p4, g211p1, g211p4, g211p5, g214p2.
### 3/6 ✅ Aplicado en Billetera y Estaciona; propuesta para BiciTaller (rama `claude/g216-parte3`)
- `instalar.sql`: Billetera oculta ficha, tallas, ofertas, arriendos y garantias · Estaciona oculta arriendos y suscripciones (ficha se queda).
- **Estaciona, por qué queda la (1) precio Mensual de la reserva:** es la única con pago en línea del arrendatario (MP/Webpay), renovación, pago automático, patente, chat y mapa. Lo que solo tenían las otras: contrato firmado, depósito y recargo por atraso (2) y cobrar a alguien sin cuenta en la app (3). Si Josué lo quiere → CM → 🧩 Módulos → 👁️ Mostrar.
- Núcleo: `cfx_modulo_usado` ahora también cuenta a quien solo escribió su contrato (`cfx_arr_conf`); el resto de los módulos ocultos ya estaba cubierto.
- 🐞 Núcleo `ayuda.js`/`buscar.js`: el 🔎 buscador recordaba el ☰ Más de antes y seguía nombrando lo oculto. Corregido en las 6 (sirve también para Despega y Reservaki).
- Prueba `g216p3.js` (~45 s, falla con lo viejo). Ajustadas: g215b, g211p4 y g162b (en Estaciona "muestran" el módulo antes de probarlo).
- OK: U1 a U4, g216p1-p3, g215, g215b, g162b, g189, g209p4, g209p5, g210p4, g211p4. `g212p5` falla en su punto 1 (exige que las copias de ia.js sean idénticas al núcleo, y desde G213 van reducidas): no es de esta cadena ni está en la lista de la parte 6.
#### 🚲 BiciTaller: propuesta (NO aplicada, falta el OK de Josué)
- **Ocultar solo 1: 🔁 suscripciones (Compras recurrentes)**, porque se confunde con 🔁 Plan de mantención (`plan_mant`), que es el hecho para talleres: visitas incluidas, descuento y se usa desde la orden. Ojo: el cobro automático con tarjeta solo lo tiene suscripciones.
- **Dejar todo lo demás:** ficha, tallas, arriendos, ofertas y garantias calzan con un taller que también vende y arrienda bicis.
- Con el OK, 1 línea en `schema.sql` tras `cfx_modulos_fichas(...)`: `do $$ begin perform public.cfx_modulos_ocultos_fabrica(array['suscripciones']); end $$;` + `node supabase/generar.mjs` y ajustar `recurrentes!` de bicitaller en g215b y g162b. También lo puede hacer Josué solo: CM → 🧩 Módulos → 🙈 Ocultar.
### 4/6 ✅ Nombre Billetera (rama `claude/g216-parte4`)
- Cambiado "Libreta de Cobros"/"libreta" → **Billetera**: app (portada, registro, app, link del cliente, /admin/, legal, instalación, WhatsApp, PDF e imagen, nombre de los respaldos), avisos push, mensajes de `instalar.sql`, núcleo (legal en `ayuda.js`/`ayuda-mas.js`, copiado a las 6), CM (Apps, 🧭 Panel, Estudio) y `docs/catalogo.html`.
- **NO cambió:** id de instalación, web, Supabase `libreta-cobros`, claves `lc-*`, `window.LC`, carpeta/clave interna "emprendedor". "Para almacenes, ferias y emprendedores" se queda: habla de personas. Tampoco el contacto técnico de push (`index.ts`, nadie lo ve) ni el commit fijo de `corto.ts` (solo cambió su comentario: no hay que volver a publicar la función).
- El texto legal solo cambió de nombre: misma versión y fecha, no pide aceptar de nuevo.
- Parte 6: `instalar.sql` de Billetera cambió (mensajes) → bd sube, como ya estaba previsto.
- Prueba `g216p4.js` (~50 s, falla con lo viejo). OK: U1 a U4, g216p1-p4. `g34_panel2` falla en BiciTaller (+30 días) también sin estos cambios: no es de esta cadena, y por eso no llega a probar el panel de Billetera.
- 🧭 **Solo Josué:** (1) Supabase → proyecto de Billetera → Authentication → Emails → SMTP Settings → *Sender name* = `Billetera` → Save; (2) ahí mismo, *Templates*: si algún correo dice "Libreta", cambiarlo; (3) iPhone con la app ya instalada: el nombre bajo el ícono cambia al borrarla e instalarla de nuevo (Android suele cambiarlo solo). No se pudo mirar desde aquí si (1) y (2) hacen falta.
### 5/6 ✅ Las 3 pantallas /admin/ comparadas con el CM (rama `claude/g216-parte5`)
Solo cambió el CM (`admin/panel-*.js` y `admin/control.js`) y sus pruebas; las otras 5 ramas van igual que la parte 4. Sin SQL ni núcleo. **No se borró ninguna pantalla.**

| Pantalla | Le faltaba al CM → ya sumado | Sigue solo en /admin/ | ¿Conviene borrarla? |
|---|---|---|---|
| **Reservaki** | filtros Cobra abono y Referida · 📜 Registro por 🤝 Socios / 🗑️ Borrados (quedó para todas las apps) | la entrada de los **socios** · cambiar claves push ya creadas · Mi perfil | **No**: tus socios trabajan ahí (el CM no los deja entrar) |
| **BiciTaller** | filtro Invitado por otro taller · orden Sin entrar hace más tiempo | la entrada de los **socios** (con motivo) · afiche con QR (el CM baja solo el QR) · cambiar claves push · Mi perfil | **No**: igual que Reservaki |
| **Billetera** | filtro por rubro y fecha · orden por clientes, movimientos o uso (el CSV sale filtrado) | abrir la ficha tocando el nombre en Resumen · cambiar claves push · Mi perfil | **Se puede**: no tiene socios. Mejor dejarla como desvío al CM (como Despega) que borrarla |
- 🐞 Corregido en el CM: seguía ofreciendo "X días de Premium de regalo" al crear cuentas (también en el WhatsApp de BiciTaller y los links para invitar), pero desde G95 no se regalan: ahora dice que se prueba con el botón 🎁. También en Despega y Estaciona.
- Prueba `g216p5.js` (~50 s, falla con lo viejo; `CM=` y `BD=` sirven para compararla con otra copia). `g34_panel2` puesta al día (pedía el regalo viejo y la dirección vieja del CM): ahora pasa entera (~140 s).
- OK: U1 a U4, g216p1-p5, g34_panel2.
- 🧭 **Josué decide:** ¿el /admin/ de Billetera pasa a desviar al CM? Sin su OK, no tocar.
### 6/6 ✅ Cierre: unido, probado y publicado (rama `claude/g216-parte6` → main de los 6)
- main no avanzó desde la parte 1: nada que unir. Versiones: núcleo 4.21 · CM 6.51 bd 5.03 · Despega 7.86 bd 6.29 · Reservaki 4.43 bd 3.59 · Billetera 1.21.197 bd 110 · BiciTaller 3.123 bd 3.05 · Estaciona 2.111 bd 105. Funciones (Edge) sin cambio.
- OK: U1 a U4 · g216p1-p5 · g213p1-p6 · g214p1-p6 · g215 · g215b.
- Pasos para el teléfono: LANZAMIENTO.md "G216 🙈".
- Cloudflare: la 1.ª publicación del CM (e9a259e) falló sin decir por qué (el motivo solo se ve en el panel de Cloudflare). `npx wrangler deploy --dry-run` arma bien y la configuración no cambió; se reintentó con este commit.
#### 🧭 Josué decide (nada de esto se hizo)
1. BiciTaller: ¿ocultar 🔁 Compras recurrentes? (detalle en la parte 3)
2. Billetera: ¿su /admin/ lleva directo al CM? (detalle en la parte 5)
3. Tablas viejas: siguen sin tocar.

## Inventario (módulo × app)
Solo los módulos en duda; el resto de cada app se queda. — = esa app no lo tiene.

| Módulo | Despega | Reservaki | Billetera | Estaciona | BiciTaller (propuesta en la 3) |
|---|---|---|---|---|---|
| 📋 ficha | 🙈 vende productos, ya tienen su detalle | 🙈 atiende personas | 🙈 es cobranza | ✅ datos de cada auto | ✅ datos de la bici |
| 📅 arriendos | 🙈 es tienda, no arrienda | 🙈 trabaja por hora agendada | 🙈 es cobranza | 🙈 queda la reserva Mensual | ✅ arrienda bicis |
| 📏 tallas | ✅ ropa y calzado | — | 🙈 no vende por talla | — | ✅ talla de bici |
| 💬 ofertas | ✅ regateo de productos | — | 🙈 es cobranza | — | ✅ bicis usadas |
| 🛡️ garantias | ✅ lo que vende | ✅ se queda (no está en la lista) | 🙈 es cobranza | — | ✅ trabajos del taller |
| 🔁 suscripciones | ✅ | ✅ | ✅ | 🙈 queda la reserva Mensual | 🧭 propuesta: ocultar (se parece a `plan_mant`) |

## Decisiones chicas
- Premium que trae el módulo en su plan cuenta como "ya lo tiene" (hoy ninguno de la lista base viene en Premium).
- Josué puede regalar un módulo oculto suelto (CM → 🏪 Por negocio): ese negocio lo ve. Un pack no lo regala.

## Bloqueado
- Nada.
