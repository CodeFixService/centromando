# ⛓️ CADENA G209 · 🧠 CFX_IA bloques 4, 5 y 6 (6 chats seguidos)

Pedido de Josué (19/12/2026): "sigue con los bloques 4, 5 y 6, directo a main", dividido en 6 chats que se lanzan solos; **el paso 6 sube directo a main**. Ahorrar contexto.
Estado al empezar: main = G208 (núcleo 4.09; CM 6.39 bd 4.96 · Despega 7.70 bd 6.22 · Barbería 4.31 bd 3.52 · Billetera 1.21.185 bd 103 · BiciTaller 3.111 bd 2.98 · Estaciona 2.99 bd 98).
Base: `SaaS/nucleo/ia.js` (CFX_IA: acciones, entender, extraer, hacer, foto, abrir; módulo 'ia', categoría 'inteligencia'), stub en `nucleo/ayuda.js` (busca "G208 🧠 CFX_IA"), prueba `pruebas/g208.js`. Formato/lecciones: `docs/CADENA-G205.md`.

## Decisiones ya tomadas (no volver a preguntar)
- 💸 Todo GRATIS, sin servicios de pago ni cuentas nuevas. Corre en el teléfono (ia.js) o en GitHub Actions (analisis.py, ya existe). **Sin pgvector ni Edge Functions** (no hay en local y obligaría a Josué a desplegar): lo "semántico" es el modelo opcional del teléfono que ya tiene ia.js (`CFX_IA.modelo`).
- 🧩 Todo dentro del módulo 'ia' (ya existe, llega APAGADO). No hay fichas nuevas. Acceso en SQL SOLO con `cfx_modulo_de('ia', n)`.
- 🛡️ Nada se guarda solo: el asistente abre, llena y sugiere; la persona guarda. Nada de lo que existe se esconde ni cambia de clave.
- 🧪 Pasos 1–5: sin navegador. Solo `node --check`, `git diff --check`, sin `<<<<<<<`, y SQL tocado 2 veces en base local. Cada paso deja su `pruebas/g209<letra>.js` (máx. 3 verificaciones que FALLEN con lo viejo) **sin correrlo** (las corre el paso 6 dentro de U5).
- 🗄️ SQL solo en base local. **NUNCA** en los Supabase de producción.
- 🔢 Versiones UNA vez, en el paso 5: `python3 SaaS/nucleo/versiones.py <dir> --subir` (las 6) + `bd` en las 6 (Edit puntual de la línea db_version: CM instalar.sql `select 'x'::text`, Despega idem, Barbería idem, BiciTaller schema.sql idem + `node supabase/generar.mjs`, Billetera `('version_bd', 'N')`, Estaciona `values ('version_bd', 'N')`) + version.json (bd + notas).
- Archivos con el correo de Josué (config.js, instalar.sql, schema.sql): Edit puntual a mano, sin scripts ni diffs.
- Lo que no cabe en su paso: dejarlo funcionando, anotar en "Pendiente" y seguir.

## Entorno de pruebas (cada chat nuevo)
- Postgres: si `/var/tmp/pgdata` no existe → seguir INDUCCION §2. Si existe y está apagado: `su postgres -c "/usr/lib/postgresql/16/bin/pg_ctl -D /var/tmp/pgdata -o '-k /var/tmp/pgb -p 54329' -l /var/tmp/pg.log start"`.
- Base: `SaaS/pruebas/base.sh /home/user/<Repo> <bd>`. Pruebas de navegador (solo paso 6): `cd SaaS/pruebas && npm ci` si falta node_modules.

## Reglas para cada chat (cortas)
1. Lee SOLO este archivo y lo que necesites de `SaaS/PROMPT.md` con grep. Busca con grep, no leas archivos enteros (ia.js tiene ~400 líneas: lee por partes).
2. Repos en /home/user: SaaS (centromando), Aplicaciones (despegapyme), Barberia (reservaki), Emprendedor (billetera), Taller (bicitaller), Estacionamiento (estacionamiento). Pasos 1–5 tocan SOLO SaaS (núcleo + pruebas + este archivo). Paso 6 necesita las 6: si falta una, `add_repo` (owner CodeFixService, access push) y `git clone --depth 30` en /home/user/<Nombre>.
3. Rama: `git fetch origin <RAMA_ANTERIOR> && git checkout -B claude/g209-pasoN FETCH_HEAD` en SaaS. Empuja SOLO a tu rama. **Main SOLO en el paso 6.**
4. Si un permiso bloquea o algo no se entiende sin preguntar: NO rodearlo; anotar en "Bloqueado" y seguir.
5. Marca tu paso ✅ aquí abajo con tu rama y 1 línea por cosa hecha. Commit (con las líneas de atribución de la sesión) + push.
6. Al terminar, lanza el siguiente con `create_session` (mismo entorno, sin source_url), title "CodeFix G209 · Paso N/6", prompt:
   `Continúa la CADENA G209 (CFX_IA bloques 4-6). Eres el paso N de 6. Rama anterior: <TU_RAMA>. Clona o actualiza CodeFixService/centromando en /home/user/SaaS, haz git fetch origin <TU_RAMA> y checkout, lee docs/CADENA-G209.md y sigue sus reglas.`
   Si create_session falla, deja ese prompt en tu respuesta final para que Josué lo pegue.
7. Respuestas cortas, en español. Nada de datos personales de Josué (correo incluido) en commits ni en el repo (es público).

## Pasos
- ✅ **0 · Plan** · rama `claude/g209-cadena` (solo SaaS): este archivo.
- ✅ **1/6 · Bloque 4a 🔎 Busca en tus datos** · rama `claude/g209-paso1`:
  - buscar.js: `CFX_BUSCAR.fuentes()` (barras montadas + extras, únicas por k, sin 'ia'; `cfg.fuentes` puede ser función).
  - ia.js: `CFX_IA.buscar(texto, { fuentes?, max? })` (nombre o palabras útiles sin paradas/números/sinónimos de intención; reintento raíz · sin tildes · sin última letra · letras cambiadas; máx. 5 por fuente; reordena con el modelo si está listo).
  - Hoja 🧠 Asistente: bloque "🔎 En tus datos" bajo las opciones (fila → `ir`/`accion`). Stub ayuda.js reenvía 'buscar'.
  - `pruebas/g209a.js` (vm, sin correr).
- Plan original del paso 1:
  - `nucleo/buscar.js`: `CFX_BUSCAR.fuentes()` → fuentes únicas de las barras montadas (`BARRAS[i].cfg.fuentes`, puede ser función) + `extras.fuentes`, sin la `k: 'ia'`. Nada más cambia.
  - `nucleo/ia.js`: `CFX_IA.buscar(texto, o)` → palabras útiles (sin paradas ni números; usa `extraer().nombre` si hay) → llama `f.buscar(q, norm)` de cada fuente (respeta `f.min`); si una palabra no trae nada, reintenta con su raíz / sin tildes / sin la última letra → `[{ fuente, t, d, ico, img, ir, accion }]` (máx. 5 por fuente). Con `CFX_IA.modelo.listo` reordena por parecido (como `entender`).
  - Hoja 🧠 Asistente: bajo las opciones, bloque "En tus datos" (fila tocable → `ir`/`accion`). Stub de ayuda.js: sumar 'buscar' a la lista de funciones que reenvía.
  - `pruebas/g209a.js` (vm, sin navegador): fuentes falsas → buscar("cuánto me debe Juan") encuentra a Juan; "jaun" (1 letra) también; fuente con min 3 no se llama con "ab".
- ✅ **2/6 · Bloque 4b ❓ Preguntas con respuesta** · rama `claude/g209-paso2`:
  - `nucleo/sql/ia.sql` (+ en sincronizar.py): `cfx_ia_resumen()` (null sin negocio / 'ia' apagado / sin fila; sin 'mov'). Probado 2 veces en base local.
  - ia.js: `CFX_IA.responder(texto, { rpc?, fuentes?, resumen? })` → temas debe · acaba · riesgo · semana · ventas; sin datos → "se calculan cada noche"; `accion` = texto para `entender` (botón Abrir).
  - Asistente: tarjeta de respuesta arriba de las opciones. ayuda.js: stub reenvía 'responder' y `CFX_AYUDA.rpc(f, a)` (lo usa responder).
  - `pruebas/g209b.js` (SQL en base g209b + vm, sin correr).
- Plan original del paso 2:
  - SQL nuevo `nucleo/sql/ia.sql` (+ en el SQL común de `sincronizar.py`): `cfx_ia_resumen()` (authenticated; negocio con `cfx_analisis_negocio(auth.uid())` vía `to_regprocedure`; null si no hay o `not cfx_modulo_de('ia', n)`) → de `cfx_analisis` del negocio: `resumen`, `semana`, `acaba`, `riesgo`, `quietos`, `calculado`. Re-ejecutable.
  - `ia.js`: `CFX_IA.responder(texto)` → si `pregunta` y calza un tema (vendí/ventas/gané · se acaba/stock · clientes que no vuelven · semana/próxima semana · quién me debe/cuánto me debe X) → `{ titulo, texto, filas, accion }` con números de `cfx_ia_resumen` (rpc de `CFX_AYUDA_PEND`/el que ya use ayuda.js) y/o de `buscar()` (ej. la fila de Juan dice "Debe $5.000"). Sin datos → "Aún no hay números: se calculan cada noche".
  - Asistente: si hay respuesta, tarjeta arriba de las opciones. Stub: sumar 'responder'.
  - `pruebas/g209b.js`: SQL (apagado → null; prendido + fila en cfx_analisis → resumen) + responder() con rpc falso.
- ✅ **3/6 · Bloque 5a ☀️ Coach nocturno** · rama `claude/g209-paso3`:
  - analisis.py: `coach(neg)` (+ `plata()`) → hasta 5 consejos ordenados: acaba (≤3 días primero) · riesgo (tel solo dígitos + wa con el nombre) · ventas 30d (📉 sube de prioridad) · quietos (accion 'promos') · semana. `out[n]['coach']`; nada más cambia.
  - acciones usadas: 'ver productos' · 'ver clientes' · 'ver ventas' · 'promos' (el paso 4 las pasa a `entender`).
  - `pruebas/g209c.js` (python3 con datos sintéticos, sin correr el .js).
- Plan original del paso 3:
  - `analisis/analisis.py`: función pura `coach(neg)` sobre lo que ya calcula `analizar_negocios` (riesgo, acaba, quietos, semana, resumen, segmentos) → hasta 5 consejos ordenados por importancia `{k, ico, t, d, accion, tel?, wa?}`: escríbeles a N clientes en riesgo (wa = mensaje listo, sin datos inventados) · repón X (se acaba en N días) · liquida lo quieto (accion 'promos') · tu semana estimada y mejor día · ventas 30 días ↑/↓ vs antes. Se guarda en `out[n]['coach']`. Nada más cambia en la salida.
  - `pruebas/g209c.js`: corre `python3 -c` importando analisis.py con datos sintéticos → coach trae los consejos esperados; sin ventas → lista vacía sin error.
- ✅ **4/6 · Bloque 5b ☀️ Coach en la app** · rama `claude/g209-paso4`:
  - ia.sql: `cfx_ia_coach()` → `{ coach (datos.coach o []), calculado }` (mismo control que cfx_ia_resumen). Probado 2 veces en base local.
  - ia.js: `CFX_IA.coach({ rpc?, datos?, todos? })` → `{ consejos, calculado }` o null; `CFX_IA.coach.listo(k)` oculta ese consejo hasta mañana (localStorage 'cfx-ia-coach' por fecha).
  - Asistente sin texto: tarjeta "☀️ Tu día" (`#cfxiaC`) con Abrir (`entender(accion)` + `hacer`; si no calza, muestra opciones) · 💬 WhatsApp (`wa.me/<tel>?text=`) · ✔️ Listo. Se limpia al escribir. Stub reenvía 'coach'.
  - `pruebas/g209d.js` (SQL en base g209d + vm; la tarjeta en DOM real queda para U5 del paso 6).
- Plan original del paso 4:
  - `ia.sql`: `cfx_ia_coach()` (mismo control que cfx_ia_resumen) → `datos -> 'coach'` + `calculado`.
  - `ia.js`: `CFX_IA.coach()`; al abrir el asistente sin texto, tarjeta "☀️ Tu día" con los consejos: botón Abrir (`accion` → `entender(accion)` + `hacer`), botón WhatsApp (`https://wa.me/<tel>?text=` con `wa`), "Listo" lo oculta hasta mañana (localStorage, por fecha). Stub: sumar 'coach'.
  - `pruebas/g209d.js`: SQL apagado/prendido + tarjeta en vm/DOM mínimo (o dejar la parte DOM para U5 del paso 6).
- ✅ **5/6 · Bloque 6 💬 Chat + versiones** · rama `claude/g209-paso5` (solo SaaS):
  - ia.js: `CFX_IA.conversar(texto, o)` → turno con contexto: "¿qué puedes hacer?" (ejemplos de `acciones()`) · seguimiento ("y a Pedro también", "lo mismo mañana", "¿y Pedro?" tras ¿cuánto me debe Juan?) · `responder` → `entender` + `buscar` → ayuda. `CFX_IA.historial()` / `olvidar()`; contexto + últimos 20 en sessionStorage 'cfx-ia-chat'.
  - Hoja 🧠 Asistente = conversación: burbujas tú/asistente (`#cfxiaH`) sobre la caja, tarjeta del último turno debajo (sin repetir responder/buscar), botón 🗑️ Nueva conversación. Foto, 🎤, coach y `abrir({ texto })` siguen igual. Stub reenvía 'conversar'.
  - Versiones: SOLO CM (6.40, bd 4.97, version.json con notas) + `nucleo/nucleo.json` 4.10. Las otras 5 → paso 6 (ver Pendiente).
  - `pruebas/g209e.js` (vm, sin correr).
- ✅ **6/6 · Cierre → MAIN** (rama `claude/g209-paso6`, las 6) · EN MAIN 20/12:
  - SaaS rebase sobre main (main solo había cambiado CADENA.md/PLAN.md/CADENA-G198.md, sin conflictos). Despega ya estaba en 7.71 → 7.72.
  - Versiones: Despega 7.72 bd 6.23 · Barbería 4.32 bd 3.53 · Billetera 1.21.186 bd 104 · BiciTaller 3.112 bd 2.99 (generar.mjs) · Estaciona 2.100 bd 99 + version.json (notas del CM). Sync núcleo 4.10 en las 6.
  - U5 (g209a…e, g208, g207): 1 falla real en g209b → arreglada en ia.js (la caché de 5 min de cfx_ia_resumen ignoraba un `rpc` propio) → todo ✓.
  - Docs: PROMPT.md, PLAN.md, LANZAMIENTO.md "G209 🧠", APP.md de las 6. Nota: existe otra cadena "G209" en CADENA.md (dominio automático); esta es "G209 🧠".
- Plan original del paso 6:
  - Clonar/actualizar los 6 repos; en cada uno `git checkout -B claude/g209-paso6 origin/main`; en SaaS traer los cambios de `claude/g209-paso5` (si main avanzó, rebase; conflictos de versión → versión mayor +1 a mano).
  - **Versiones de las 5 apps (el paso 5 no pudo)**: `python3 SaaS/nucleo/versiones.py /home/user --subir Aplicaciones barberia emprendedor taller estacionamiento` + `bd` +1 en esas 5 (ver Decisiones) + version.json (bd + notas como las del CM). CM ya quedó en 6.40 / bd 4.97.
- Sync (`python3 SaaS/nucleo/sincronizar.py /home/user` con los nombres de carpeta de la regla 2; luego `git checkout icons/badge.png` en cada repo). ia.js ya está en OPCIONAL y sw.js.
  - `node SaaS/pruebas/universales.js g209a.js g209b.js g209c.js g209d.js g209e.js g208.js g207.js` → todo ✓ (si algo falla: arreglar solo eso y repetir esa prueba).
  - Docs: PROMPT.md (ESTADO, HECHO G209, PENDIENTE DE JOSUÉ), PLAN.md ✅ G209, LANZAMIENTO.md "## G209" (pasos para Josué: Listo en las 6, Actualizar base en las 6, prender 🧠 Asistente IA, probar preguntas/coach/chat; el coach aparece tras la noche del Análisis nocturno), APP.md de los 6.
  - `git push origin HEAD:main` en los 6 (`-c push.negotiate=true`, hasta 4 reintentos; si main avanzó: rebase, nunca force-push). Verificar remoto = local. Marcar ✅ aquí (en main).

## Pendiente
- (paso 5) Versiones + bd de Despega, Barbería, Billetera, BiciTaller y Estaciona: quedan para el paso 6 (paso 5 tocó solo SaaS; sin push a reservaki). SQL: solo cambió el literal de db_version del CM (no se corrió en base local).
## Bloqueado
- (paso 5) `add_repo` reservaki (push) denegado por permisos en esta sesión → por eso las versiones de las 5 apps pasan al paso 6.
