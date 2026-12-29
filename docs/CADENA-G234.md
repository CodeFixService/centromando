# 🛸 CADENA G234 · Centro de Mando práctico (6 chats seguidos, cada uno abre el siguiente)

Origen: Josué (29/12/2026): la app personal (`/app/`) "está como muy desordenada, tiene muchas cosas que no tienen sentido"; la quiere precisa y práctica para el día a día. Aprobó la idea completa, las 6 funciones, y pidió 6 partes con cambio de chat automático; **la parte 6 sube directo a main**.
Punto de partida: main con G233 (CM 6.69 · bd 5.12 · núcleo 4.39). Al escribir esto ninguna parte está hecha.

## Lo que decidió Josué (no se vuelve a preguntar)
1. **El Panel (`/admin/`) NO se toca.** Única excepción: los permisos del socio (parte 1).
2. **Pedidos y las notas rápidas están bien:** Pedidos queda igual.
3. El CM **no tiene Plan Pro, pagos propios ni módulos**: es una pura aplicación, todo abierto para quien tenga cuenta.
4. **Solo entran cuentas que crea Josué.** Fuera "Crear cuenta", el QR y el link de invitación. Los **socios solo crean negocios** en las apps; no crean cuentas del CM.
5. Fuera: metas, hábitos, diario, logros, ánimo, Aterrizar, consejos, gráficos, y avisos de pausa y descanso. **Los datos NO se borran:** siguen en la base y en "Descargar mis datos". (Esto manda sobre la regla "nada se oculta", solo para esta lista.)
6. **Las áreas (espacios) quedan como están:** él las edita. No crear, renombrar ni borrar ninguna.
7. Cuentas que ya existen: no borrar ni suspender ninguna; él decide desde Panel → Usuarios.

## Cómo queda
Barra: **Hoy · Pedidos · ＋ Anotar · Pendientes · Más**
- **Hoy** = solo el día: caja rápida (escribir o dictar) → Atrasado (✓ Listo · Hoy · Mañana) → Hoy por hora, con entregas de pedidos → 1 línea con lo de mañana → avisos de CodeFix (solo admin).
- **＋** = Tarea, Nota o Pedido, igual desde cualquier parte. Muestra qué entendió y se corrige con un toque.
- **Pendientes** = reemplaza al Tablero: Tareas sin fecha por área · Notas (ideas y problemas viejos salen aquí, con etiqueta) · Checklists.
- **Más** = buscar, Asistente, áreas, avisos, cuentas vinculadas, mis datos, instalar, reparar.

## Reglas para cada chat
1. **Ahorrar contexto:** leer este archivo, `CLAUDE.md` y lo que toca. PROMPT.md, APP.md, INDUCCION.md y PLAN.md: con grep. Sin subagentes. Dejar aquí máx. 10 líneas de notas para la siguiente parte.
2. **Ramas** en centromando: `claude/g234-parteN` desde la anterior (la 1, desde `claude/g234-plan`). Al empezar, si main avanzó, traer sus cambios sin perder nada de otras sesiones. Partes 1 a 5: no se toca main. **Solo la 6 publica.** Nunca forzar un push.
3. Otros repos solo si la parte lo exige de verdad (ver parte 1). `Contenido` NO se toca.
4. Núcleo solo en `nucleo/`, y solo si no hay otra forma: esto es del CM (`app/`, `index.html`, `supabase/`, `sw.js`). Archivo nuevo → `ARCHIVOS` de sw.js.
5. SQL re-ejecutable (corre 2 veces). Seguridad validada en el servidor, no solo escondida en pantalla. Archivos con el correo de Josué (config.js, instalar.sql): edición puntual, sin imprimirlo.
6. Nunca confirm/alert de Chrome (CFX_DIALOGO). 320 px y modo oscuro. Botones ≥ 40 px. Textos cortos. Errores → `CFX_ERRORES.falla`.
7. Si cambian `CM.TABS` o los íconos → cambiar también la barra escrita en `app/index.html`. Si cambia lo que se pide al abrir → `CFX_PIDE`. Direcciones viejas (`#tablero`, `#metas`, `#cerebro`, `#diario`, `#panel`) deben llevar a un lugar que exista.
8. **🧪 Pruebas (orden de Josué, manda):** partes 1 a 5, solo `node --check` de lo cambiado y una mirada rápida a lo nuevo. Nada de correr pruebas antiguas. Las **3 pruebas generales** van en la parte 6.
9. **No subir versiones** (lo hace la 6). No commitear node_modules ni capturas. Nada de datos personales en commits ni archivos (el repo es público).
10. **Al terminar** (1 a 5): commit, push, marcar ✅ aquí con sus notas y abrir UN chat con `create_session` (mismo entorno; `source_url` https://github.com/CodeFixService/centromando; mirar antes con `list_sessions` que no exista), título "CodeFix G234 · Parte N/6" y este prompt:
   `Continúa la CADENA G234. Eres la parte N de 6. Rama anterior: <TU_RAMA>. Si centromando no está en /home/user, conéctalo con add_repo (CodeFixService, access push) y clónalo. Lee docs/CADENA-G234.md en esa rama y sigue sus reglas.`
   Si no se puede abrir, darle a Josué ese prompt. Si algo quedó roto o un permiso lo bloquea: no rodearlo, no abrir el siguiente y avisarle.
11. Con Josué: respuestas cortas, en español, pasos fáciles. Duda menor → decidir lo más simple y anotarlo aquí.

## Partes
### ✅ 1/6 Acceso cerrado y socios
**Notas de la parte 1** (rama `claude/g234-parte1`; mirado con base local + 320 px oscuro):
- CM: `handle_new_user` rechaza sin invitación; `preparar_cuenta`, `admin_check`, `edit_check` y `agrega_check` son solo del admin. El socio ve `admin/socio.js` (＋ Nuevo negocio + los suyos).
- Núcleo (`socios.sql`): `cfx_es_socio()` ahora responde siempre NO (así deja de ser administrador en Billetera, Despega y Estaciona); `cfx_socio_uid(uid)` y `cfx_socio_mios()` nuevas. El de las otras apps se reparte con `sincronizar.py` (falta: parte 6).
- `optimizar.sql`: borrar la cuenta de un socio ya no borra los negocios que creó.
- **La parte 6 publica también** la rama `claude/g234-parte1` de `billetera`, `despegapyme` y `bicitaller` (SQL: el socio puede crear, máx. 30 al día, y se guarda quién fue) + subir su bd. Reservaki ya lo hacía: solo núcleo.
- **Billetera:** cambió la función `enviar` → subir su VERSION, el commit de `corto.ts`, y Josué la pega en Supabase. Sin eso, ahí el socio no puede crear.
- Ojo 6: `db_version()` del CM ya decía 5.13 y version.json 5.12 antes de esta parte: calzarlos al subir.
- Decidido simple: el panel propio de socio en Reservaki (permisos que marca Josué) y BiciTaller (ve y cambia con motivo) quedó igual; preguntarle a Josué al cierre si también se cierra.
- `index.html`: fuera la pestaña "Crear cuenta", `#vRegistro` y `?registro`. `shared/app.js`: fuera `registrar`. `app/m-panel.js`: fuera el QR y el link.
- **Servidor:** `handle_new_user` (instalar.sql) rechaza todo correo que no sea el admin ni tenga fila vigente en `invitaciones`. El alta desde el Panel ya pasa por `preparar_cuenta` → invitación → `createUser`: debe seguir funcionando igual.
- `preparar_cuenta`: solo admin (hoy el socio también puede).
- **Socio:** en `/admin/` ve solo "＋ Nuevo negocio" (el flujo `CREAR` que ya existe, sin Centro de Mando) y los negocios que él creó. Nada de usuarios, pagos, mensajes, analítica, control ni ajustes. Revisar las RPC que hoy aceptan socio (`agrega_check`, `cfx_es_socio`, rol 'socio') y cerrar en el servidor lo que no sea eso.
- Mirar primero con qué permiso crea negocios el socio en las otras bases, y si se guarda quién lo creó. Si hace falta tocar las apps, que sea lo mínimo por núcleo, y anotarlo aquí para que la 6 lo publique. Si no se guarda quién lo creó, se anota desde ahora; los negocios antiguos no se le muestran.
- El admin no pierde nada: su Panel queda idéntico.

### ✅ 2/6 ＋ Anotar y entender bien
**Notas de la parte 2** (rama `claude/g234-parte2`; 59 frases bien y mirado a 320 px oscuro con base local):
- Todo vive en `app/anotar.js` (nuevo): `CM.entender`, `CM.separar`, `CM.anotar({ texto, tipo, fecha, hora, voz })`, `CM.guardarAnotado`, `CM.crear` (id del teléfono, no duplica). La caja = `CM.cajaAnotar(tipo)`: ponerla igual en Pendientes (parte 3); cualquier botón con `data-anota` abre la ventana.
- Repetir: `datos.rep` = días [1..7] o `datos.mes` = día del mes (31 = último). Usar siempre `CM.seRepite`, `CM.proxima` y `CM.repTxt` (partes 3 y 5).
- Ya no se crean recordatorios, ideas ni problemas: "recuérdame" = tarea con hora; "idea: …" = nota con etiqueta `Idea` o `Problema`. Los viejos siguen igual.
- Una tarea sin fecha queda SIN fecha (antes la caja la ponía para hoy): hoy se ve en el Tablero; la parte 3 la muestra en Pendientes.
- SQL `tareas_periodicas`: la tarea con hora también avisa justo a la hora ("Ahora: …"); sin eso se perdía el aviso exacto del recordatorio. **La parte 4 debe conservarlo.**
- Ojo 3: `CM.conectarIA` se salta las cuentas con rol `usuario` (viene de antes): decidir si se abre a todos. El texto de la guía (`CM.tour`) sigue siendo el antiguo.
- Ojo 6: `node pruebas/g234.js` corre solo las frases; las cuentas de prueba necesitan antes su fila en `invitaciones (email, rol)`.
- `CM.entender` (cm.js), errores conocidos: "hoy en la mañana llamar a Juan" queda para mañana · no entiende "el 15 de enero", "15/1", "en 2 horas", "en 3 días", "en la tarde/noche" · decidir bien am/pm.
- **Función 1, varias de una:** "mañana llamar a Juan, el viernes entregar el pedido de Ana, comprar tinta" → lista de 3 tarjetas para revisar, corregir o quitar, y guardar todas. No partir una frase normal con coma ("comprar tinta, papel y clips"): ante la duda, una sola, con botón "Separar".
- Una sola ventana de anotar para la caja de Hoy, el ＋ y Pendientes, con dictado. Tipos: Tarea · Nota · Pedido. Tarea con hora = avisa (reemplaza a "Recordar"). Repetir: días de la semana, cada mes.
- Recordatorios viejos siguen funcionando y se ven como tareas. El Asistente (`CM.conectarIA`) guarda con las mismas reglas.
- Dejar los casos de frases en `pruebas/g234.js` para la parte 6.

### ✅ 3/6 Hoy, Pendientes y Más; fuera lo que sobra
**Notas de la parte 3** (rama `claude/g234-parte3`; mirado como usuario y como admin a 320 px oscuro con base local; SQL 2 veces):
- Filas compartidas en `cm.js`: `CM.fila`, `CM.tocarFila`, `CM.pasarA(it, fecha)`, `CM.abierto`, `CM.haciendo`, `CM.dia`, `CM.hora`. Usarlas en las partes 4 y 5 (el botón de WhatsApp y "+2 días" van en `CM.fila`).
- **Parte 4:** su lugar en Hoy es `<div id="hAvisos">` (solo admin, `m-hoy.js`). La hoja Avisos de Más sigue con las opciones viejas; el aviso de las 21:00 aún va a `#diario` (hoy lleva a Hoy).
- **Parte 5:** `CM.mod.checklist.abrir(id)` abre una checklist desde cualquier parte.
- Decidido simple: Hoy junta todas las áreas (el filtro queda en Pendientes). Lo que tiene fecha después de mañana se ve en Pendientes → "Con fecha". "Espacios" ahora se llama "Áreas" en pantalla. Asistente abierto para todas las cuentas. Ya no se crean proyectos nuevos (una tarea lleva pasos); los viejos siguen.
- "Pasar a tarea" convierte la misma nota (no la copia). Las lecciones viejas también salen en Notas.
- Se quitó `limpiarAnimo`, que borraba registros viejos, y "Limpiar antiguos" ya no toca hábitos. Se arregló Buscar (la parte 2 lo dejó sin `sinTilde`).
- SQL: sin topes por plan (`limite` eliminada), sin `uso_latido`, `uso_evento` ni avisos de Pro por vencer. En el Panel, los topes de Planes del CM ya no hacen nada.
- **Ojo 6:** cambió el núcleo (`nucleo/ayuda.js`: `plan: false` esconde FREE/PRO; copia ya puesta en `shared/`). Repartirlo con `sincronizar.py`. Pruebas viejas que miran Tablero, Metas o Cerebro ya no aplican. Quedan estilos sin uso en `cm.css`.
- `m-hoy.js` nuevo según "Cómo queda". Error conocido: una tarea con fecha en "En revisión" desaparece de Hoy (`ABIERTO.tarea`) → todo lo no terminado se ve. Los avisos de CodeFix los completa la parte 4: dejar el lugar.
- Pendientes: tareas y proyectos sin fecha agrupados por área, tachar, poner fecha con un toque, y estado (Pendiente / Haciendo) en la ficha. "En revisión" cuenta como Haciendo. Notas con buscador y "Pasar a tarea". Checklists = `m-checklist.js` tal cual. El filtro por área se mantiene.
- Fuera (pantallas, opciones, avisos en la app y código que quede sin uso): lista del punto 5, la medición de uso con pausas (`latido`), Plan Pro, pagar, verificar identidad y todo límite de plan. `cfx_pago_estado` y `CFX_PAGOS.revisar` ya no se piden en `/app/`. Que ninguna cuenta quede con tope por ser "gratis".
- Actualizar la guía (`CM.tour`), el buscador (DIC si aplica), `manifest` (descripción) y ARCHIVOS de sw.js. La 🎬 Estudio cuelga de Cerebro (solo admin): **no se pierde**, pasa a Más.

### ✅ 4/6 Clientes, avisos a tarea y dos avisos al día
**Notas de la parte 4** (rama `claude/g234-parte4`; mirado a 320 px oscuro como admin con base local; SQL 2 veces y los avisos de un día simulados):
- Ficha de tarea: bloque "Cliente" (`datos.cliente`, `datos.tel`). La fila muestra "Escribirle" y, si ya tocaba, "No respondió: +2 días". `CM.completar` los pasa a la próxima; **la parte 5 debe sumar ahí su checklist**. `CM.telVer` quedó en `cm.js` (Pedidos usa esa).
- `app/m-avisos.js` (nuevo, ya en ARCHIVOS): pagos, soporte y fallas en Hoy, máx. cada 5 min. Usa `admin/apps.js` y las sesiones conectadas en el Panel; una app sin conectar no se cuenta. Pagos de Mercado Pago y Flow no cuentan: se aprueban solos. La tarea lleva `datos.cf`.
- SQL: `pendientes_al` (interna, nadie puede llamarla desde la app) decide qué queda. 20:30 no cuenta lo de hoy que aún no llega a su hora. `notif_accion('manana')` + botón en `sw.js` (url `#hoy?manana`).
- Interruptores de Avisos: `resumen_manana` y `cierre_noche` (ya existían; quien apagó antes el cierre del día parte con el de 20:30 apagado). El iPhone no muestra botones en las notificaciones: ahí se abre Hoy.
- **Ojo 6:** el botón "Pasar a mañana" necesita la base nueva y la app liberada. No se probó con una notificación real ni con otra app conectada de verdad: que Josué lo mire en su teléfono.
- **Función 2, seguimiento:** una tarea puede llevar nombre y WhatsApp (`datos.cliente`, `datos.tel`; reutilizar el formato de teléfono de Pedidos), botón para escribirle, y "No respondió → +2 días".
- **Función 3, aviso a tarea:** en Hoy, solo admin: pagos por aprobar, soporte y fallas, con su número. Tocar = va al Panel; "＋ Tarea" lo deja para hoy, sin duplicar. Solo leer con las RPC que el Panel ya usa; que no frene la carga de Hoy y, si una app no responde, no muestre error.
- **Función 6, avisos** (`tareas_periodicas`): quedan solo dos generales: 08:00 lo de hoy (con atrasados) y 20:30 lo que quedó, con acción "Pasar a mañana". Si no hay nada, no se manda. Se van: "¿Algo que anotar?", lo de mañana a las 08:00, plan de la semana, inicio y fin de horario, y cierre del día. **Los avisos por hora (1 hora antes, insistir) quedan igual.** Ajustar la hoja Avisos de Más a esto.

### ✅ 5/6 Compartir hacia la app y rutinas
**Notas de la parte 5** (rama `claude/g234-parte5`; mirado a 320 px oscuro con base local y el service worker real; SQL 2 veces):
- Compartir: `sw.js` recibe el POST a `app/compartir` y lo deja en la caché `cfx-compartido` → `#compartido` → `CM.traerCompartido` abre Anotar (parte en Nota). Sin sesión espera ahí y se retoma al entrar. Máx. 6 fotos.
- Fotos en notas y tareas: `datos.fotos` = ids de `CM.fotos`; solo están en ese teléfono (en otro, la ficha lo dice). `CM.soltarFotos` borra las que ya nadie usa.
- Rutinas: la checklist va en la misma tarea (`datos.p`, `ok`, `det`). Tocarla abre los pasos; "Editar" abre la ficha. Tachar todos los pasos no la cierra: se cierra con "Listo".
- "Repetir cada…" convierte esa checklist en la rutina (no la copia); sale en Checklists → "Se repiten".
- La próxima tiene un id fijo que sale de la anterior (`CM.completar` = `rutina_siguiente` en SQL): si cambia una, cambiar la otra.
- Se arregló algo de antes: "✓ Listo" desde el aviso, o marcado por alguien con quien se compartió, cortaba la repetición. Ahora la base deja la próxima, a nombre del dueño.
- **Ojo 6:** cambió `manifest.webmanifest`: en Android puede haber que reinstalar para que salga en "Compartir". En iPhone no existe. No se probó desde el menú Compartir de un teléfono real: que Josué lo mire. Si una prueba pide base local: `pruebas/base.sh`, con Postgres en `/var/tmp/pgb`, puerto 54329.
- **Función 4, compartir:** `share_target` en el manifest (texto, link y foto; la foto por POST la recibe sw.js y queda en el teléfono con `CM.fotos`, como en Pedidos) → abre Anotar con eso puesto, para elegir Nota, Tarea o Pedido. Sin sesión: no se pierde, se retoma al entrar.
- **Función 5, rutinas con pasos:** una tarea que se repite puede llevar una checklist; cada vez que toca, nace con los pasos sin marcar. Reutilizar `m-checklist.js` y `CM.completar`. Se crea desde la ficha de la tarea y desde Checklists ("Repetir cada…"). No debe crear repetidas.

### ✅ 6/6 Revisión y a main
**Notas de la parte 6** (EN MAIN; núcleo 4.40 · CM 6.70 bd 5.14 · Despega 7.104 bd 6.40 · Reservaki 4.60 bd 3.71 · Billetera 1.21.215 bd 120 · BiciTaller 3.140 bd 3.17 · Estaciona 2.129 bd 115):
- `pruebas/g234.js` = las 3 generales (≈1 min; `node g234.js frases` = solo frases). También pasaron U1 a U4 y actualizar desde la base publicada en las 6.
- `sincronizar.py` volvía a poner pagos, verificar y premium en `/app/`: ahora los salta (`SIN`).
- G233 dejó `version.json` → `bd` un número atrás en las 6: quedó calzado con la base.
- Sin probar en un teléfono real: Compartir (Android), el botón "Pasar a mañana" y los avisos de CodeFix con otra app conectada.
- Por decidir (Josué): cerrar o no el panel propio del socio en Reservaki y BiciTaller.
- Traer main y repasar el cambio completo una vez. SQL de instalar corre 2 veces.
- **Solo 3 pruebas generales** (`pruebas/g234.js`): **1) Acceso:** un correo no creado por el admin se rechaza en el servidor; una cuenta creada desde el Panel entra; el socio no puede leer usuarios ni pagos. **2) Un día completo:** frases difíciles y 3 cosas de una → se ven en Hoy y Pendientes → Listo, Mañana, pedido y rutina. **3) Recorrido:** cada pantalla de `/app/` y el Panel del admin a 320 px en oscuro, sin errores. Si algo falla, arreglar y repetir solo eso.
- Versiones con `nucleo/versiones.py --subir` (app y bd; función solo si cambió). Notas en version.json por categorías. APP.md, PROMPT.md, PLAN.md y LANZAMIENTO.md "G234 🛸" al día.
- `git push origin HEAD:main`. Error → `git revert`, nunca forzar.
- Decirle a Josué, en pasos: Cloudflare Listo → Actualizar base → Liberar → Panel → Usuarios: revisar qué cuentas viejas quedan → opcional: Supabase → Authentication → apagar "Allow new users to sign up" → si "Compartir" no sale en Android, reinstalar la app.
