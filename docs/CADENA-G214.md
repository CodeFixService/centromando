# 🛟 CADENA G214 · Capturador universal de errores (6 chats seguidos, cada uno lanza el siguiente)

Pedido de Josué (21/12/2026): en el núcleo, para todas las apps, un capturador que vea TODO error solo, diga qué pasa y cómo se arregla, recupere la app sin que se caiga y lo notifique o solo lo registre. Se prueba primero en **Estaciona**. **Main SOLO en la parte 6**; ahí Josué prueba.
(Se llama G214 porque la CADENA G212 ya reservó G213 para rendimiento.)

## Decidido con Josué (no volver a preguntar)
1. **Usuario**: si se recuperó solo no ve nada; si no, mensaje simple con "Reintentar".
2. **Celular de Josué**: solo lo grave, lo que toca dinero o lo que afecta a varios. El resto, resumen diario.
3. **Solución**: lista fija para los errores conocidos + botón "Analizar con IA" para los raros (solo al tocarlo: controla el costo).
4. **Dueño del negocio NO ve los errores**: solo Josué en CM → Control → 🩺 Salud.
5. **Interruptor por app**: el núcleo llega a las 6, pero APAGADO; se prende solo en Estaciona. Apagado = todo como hoy (monitoreo G8 de carga.js).
6. **Dinero** (pagos, ventas, stock): NUNCA repetir a ciegas; primero verificar si se hizo (cola.js / cfx_op evita el doble).
Dicho a Josué con franqueza: "nunca se cae" no se puede garantizar (Supabase caído, el celular cierra la app); la meta es nunca en blanco, nunca perder datos y siempre una salida. Recuperarse no es corregir el código.

## Reglas para cada chat
1. Lee primero `centromando/PROMPT.md` y este archivo; de los repos que toques, SOLO su APP.md. PLAN.md/MEMORIA.md: grep, no enteros.
2. Repos en /home/user: `centromando` (CM + núcleo), `despegapyme`, `reservaki`, `bicitaller`, `billetera`, `Estacionamiento`. ⛔ `Contenido` NO se toca. Si falta alguno: `add_repo` (owner CodeFixService, access push) y clónalo con `--depth 50`. Symlinks: `cd /home/user; for p in SaaS:centromando saas:centromando Aplicaciones:despegapyme Barberia:reservaki barberia:reservaki Taller:bicitaller taller:bicitaller Emprendedor:billetera emprendedor:billetera estacionamiento:Estacionamiento; do ln -sfn ${p#*:} ${p%%:*}; done`.
3. Rama: en CADA repo `git fetch origin <RAMA_ANTERIOR> && git checkout -B claude/g214-parteN FETCH_HEAD`. Si main avanzó: `git rebase origin/main` (la CADENA G212 va a publicar en main: nada de lo suyo se pierde; en choque de archivos copiados del núcleo, resolver en `nucleo/` y sincronizar). Empuja SOLO a `claude/g214-parteN` (en los 6). **Main SOLO en la parte 6.**
4. Haz SOLO tu parte. Código → prueba `pruebas/g214p<N>.js` (máx. 3 verificaciones, que FALLE con lo viejo) → si tocaste núcleo: `python3 nucleo/sincronizar.py /home/user` + `git checkout icons/badge.png` en cada repo → `cd pruebas && node universales.js U1` … `U4` (U1+U2 a la vez y U3+U4 a la vez) + g214p1…pN (+ `node lecturas.js` si cambió una función de lectura). **NO subas versiones** (parte 6). Commit + push. Marca tu parte ✅ aquí con 1 línea por cosa.
   ⚠️ Tras sincronizar, `git status` en los 6: si cambió un archivo que no tocaste, main de esa app iba más adelante que el núcleo → no lo pises. Pasó en la parte 1 con Despega `shared/ia.js` (arreglo de descargas 7.79); G212 parte 5 trae ese arreglo al núcleo. Hasta que esté en main: `git -C ../despegapyme checkout shared/ia.js`.
5. 🧩 Núcleo primero. Nada de lo que existe se pierde. 320 px y modo oscuro. NUNCA confirm/alert (CFX_DIALOGO). SQL re-ejecutable. Capturar o recuperar NUNCA puede romper la app: todo dentro de try.
6. Pruebas locales: Postgres 16: `useradd postgres; mkdir -p /var/tmp/pgb /var/tmp/pgdata; chown postgres /var/tmp/pgb /var/tmp/pgdata; su postgres -c "/usr/lib/postgresql/16/bin/initdb -D /var/tmp/pgdata -A trust -U postgres"; su postgres -c "/usr/lib/postgresql/16/bin/pg_ctl -D /var/tmp/pgdata -o '-k /var/tmp/pgb -p 54329 -c listen_addresses=' -l /var/tmp/pgdata/log start"`; `cd pruebas && npm i && mkdir -p capturas`. En localhost el capturador solo trabaja con `window.CFX_ERRORES_LOCAL = true`.
7. Al terminar, lanza el siguiente chat con `create_session` (mismo entorno, sin source_url), title "CodeFix G214 · Parte N/6", prompt:
   `Continúa la CADENA G214. Eres la parte N de 6. Rama anterior: <TU_RAMA>. Lee centromando/docs/CADENA-G214.md en esa rama (git fetch origin <TU_RAMA> en /home/user/centromando y checkout) y sigue sus reglas.`
   Si falla, escribe el prompt exacto en tu respuesta final para que Josué lo pegue.
8. Respuestas cortas, en español. Nada de datos personales de Josué en commits ni textos públicos. Archivos con su correo (config.js, instalar.sql, schema.sql): cambios puntuales sin imprimir el correo.

## Partes
- ✅ **1/6 · Capturar** · rama `claude/g214-parte1`
  - ✅ `nucleo/errores.js` (CFX_ERRORES, PRIMERO en el <head> de las páginas con núcleo; sw.js y sincronizar.py al día). 10 tipos: js · promesa · recurso · base · funcion · archivo · sesion · red · blanco · pegada. No anota avisos normales (P0001), PGRST116, clave mal escrita ni lo cancelado al salir.
  - ✅ Agrupa y guarda en el teléfono (localStorage `cfx-err-cola`, máx. 40) hasta que la base confirma: sin internet no se pierde.
  - ✅ Privacidad de entrada: `CFX_ERRORES.limpio` tapa correos, RUT, teléfonos, patentes, claves y códigos; de cada consulta solo queda qué se pidió (ni filtros ni lo enviado).
  - ✅ `nucleo/sql/salud.sql`: columna `cfx_errores.tipo` · `cfx_error_conf()` (¿prendido?) · `cfx_error_interruptor(bool)` (solo admin; guarda en cfx_config 'errores') · `cfx_error_lote(jsonb)` (máx. 20 por envío; apagado no guarda).
  - ✅ `carga.js`: con el nuevo prendido le cede el paso (no se anota dos veces); apagado, igual que siempre. "🐞 Reportar una falla" sigue adjuntando los últimos errores.
  - ✅ Prueba `pruebas/g214p1.js`.
  - Para saber: cada página pregunta `cfx_error_conf` 1 vez por sesión, también en las apps apagadas · una base sin actualizar responde 404 y queda apagado · `contador/`, `legal` y guías no llevan núcleo, así que no capturan · Safari y Firefox no miden "pegada".
- ✅ **2/6 · Clasificar** · rama `claude/g214-parte2` · todo en `nucleo/sql/salud.sql` (se mejora con ⬆️ Actualizar base, sin publicar)
  - ✅ Columnas nuevas en `cfx_errores`: `categoria` (codigo · datos · base_vieja · permiso · sesion · lentitud · servidor · conexion · archivo · limite · pantalla) · `gravedad` (grave/media/leve) · `dinero` · `personas` · `negocios` · `recuperados` · `estado` (nuevo/resuelto/reaparecio) · `resuelto` · `resuelto_version`.
  - ✅ Dinero (`cfx_error_dinero`): ESCRIBIR en pagos, ventas, caja o stock, o un error de la página en una pantalla de cobro. Leer no cuenta. `cfx_op` (bandeja sin internet) siempre cuenta. Gancho `cfx_error_dinero_app(que, pagina)`: Estaciona (Reservas, Premium, extensiones) y Barbería (cortes).
  - ✅ Gravedad: grave = página en blanco o dinero · sube si afecta a 5 personas o 3 negocios (20 personas = dos escalones) · baja uno si siempre se recuperó sola.
  - ✅ A cuántos: solo la cuenta (256 casillas por error, no se puede saber quién). Persona = teléfono (número al azar `cfx-err-yo`) · el negocio sale de la sesión: `errores.js` ahora la manda y, si venció, reenvía sin cuenta.
  - ✅ `cfx_error_resolver(id, resuelto, version)` (solo admin). Reaparece solo si pasa después y en una versión que ya traía el arreglo.
  - ✅ Base + promesa del mismo golpe = 1 fila, con el lugar del código. `cfx_error_limpio` tapa lo privado también en la base (y lo escrito entre comillas en "invalid input…").
  - ✅ Tope de 300: sale lo resuelto o leve; los leves nunca sacan ni dejan fuera a un grave. `cfx_salud()` muestra primero los graves sin resolver y no entrega las casillas.
  - ✅ Prueba `pruebas/g214p2.js`. U1-U4 y g214p1 pasan en las 6.
  - Para la parte 3: mandar en cada error `r` = cuántas de esas veces se recuperó (la base ya lo recibe; falta que `anotar`/`enviar` lo lleven). Para saber si una RPC solo lee: `cfx_error_dinero` mira `provolatile`, pero varias lecturas de las apps no están marcadas `stable` (ej. `ganancias`, `panel`), así que en el teléfono hace falta lista propia.
  - Para la parte 5: `cfx_alertas_revisar()` no se tocó · avisar con `gravedad = 'grave' or dinero` · la pantalla debe pasar `p_version` al resolver.
- ✅ **3/6 · Recuperar** · rama `claude/g214-parte3` · todo en `nucleo/errores.js` y SOLO con el capturador prendido (apagado = igual que hoy)
  - ✅ Lecturas: se repiten hasta 2 veces con espera (red, servidor ocupado, tope de tiempo; máx. 12 por minuto). Solo GET y la lista `LEEN`. Un error de código no se repite.
  - ✅ `pruebas/lecturas.js`: revisa en las 6 bases que nada de `LEEN` escriba (`--lista` la arma, `--por-que f` explica). 14 que al leer ponen algo al día (ej. `mis_arriendos` libera lo vencido) se revisaron a mano: `AL_DIA`.
  - ✅ Sesión vencida: se renueva (una sola vez aunque fallen varias) y repite la lectura; lo que escribe no se repite, pero al tocar de nuevo ya resulta. Terminada de verdad → aviso con "Entrar".
  - ✅ Archivo que no cargó al abrir: mira que el servidor responda → bota la copia guardada (no fotos, ni mapas, ni `cfx-offline`, ni la sesión) → recarga 1 vez cada 10 min. Si sigue, aviso con "Reintentar".
  - ✅ En blanco: repinta → recarga limpia → mensaje a pantalla completa con "Reintentar". Una parte pegada en "cargando" tras un error: repinta y, si no, "Esta parte no cargó · Reintentar".
  - ✅ Con algo a medio llenar o guardándose nunca recarga solo.
  - ✅ Dinero: nunca se repite. Si no se supo si quedó: "No alcanzamos a confirmar si quedó guardado. Revisa antes de hacerlo de nuevo". La bandeja (`cfx_op`) sigue siendo la única que reenvía, sin duplicar.
  - ✅ Cada error viaja con `r` = veces recuperadas; lo que se está intentando arreglar espera hasta 60 s antes de enviarse. `CFX_COLA.cliente()` nuevo.
  - ✅ Prueba `pruebas/g214p3.js` (falla entera con lo viejo). U1-U4, g214p1 y g214p2 pasan; las 6 apps recorridas con el capturador prendido: sin recargas ni avisos falsos. `g214p1.js` ahora espera a que se resuelva la pantalla en blanco.
  - Para saber: función de lectura nueva en una app → `node pruebas/lecturas.js` dice si falta en `LEEN` (si falta, solo no se repite) · las Edge Functions nunca se repiten · un archivo que falla después de abrir solo se anota · en las pruebas el service worker está bloqueado: la limpieza con el sw real se prueba en la parte 6.
- ✅ **4/6 · Servidor** · rama `claude/g214-parte4` · todo respeta el interruptor (apagado no guarda nada)
  - ✅ Tareas cron: `cfx_error_tareas()` (cron `cfx-errores`, cada 5 min) lee las que fallaron (pg_cron) y las llamadas de la base a una función que volvieron con error (pg_net). Tipo nuevo `tarea`. Si la vuelta siguiente resultó = recuperada (leve). Nunca guarda los datos de la fila.
  - ✅ Fallas atajadas dentro de la base: `cfx_error_sql(donde, sqlerrm, sqlstate)`. Puesto donde se perdía plata en silencio: activar lo pagado (MP, Flow, renovación), aviso de pago, módulos al pagar, Premium del pack, recurrentes, caja de arriendos, y `auto_actualizar` (la base no se pudo actualizar) en las 6.
  - ✅ Funciones Edge `enviar` de Estaciona, Despega, Barbería y Billetera: `anotarFalla` (caídas, aviso de pago, claves push que faltan, consultas con error que parecían "nada que enviar") y `anotarPushFallido` (push rechazado, 1 por código). Si el teléfono o pg_net ven el mismo golpe = 1 sola fila.
  - ✅ `sw.js` de las 6: `nucleo/sw-errores.js` (sincronizar.py lo pone al final): push que no se pudo mostrar, notificación tocada que falla, app que no se pudo guardar (dice qué archivo falta).
  - ✅ Catch: `CFX_ERRORES.falla(e, 'dónde')` anota SOLO errores de programación. Puesto en los catch del núcleo que muestran el mensaje y en Estaciona (app, admin, mapa, base). Se quedan vacíos a propósito: storage, portapapeles, vibrar, cerrar diálogos y consultas a la base (esas ya se ven en la consulta).
  - ✅ Prueba `pruebas/g214p4.js` (falla entera con lo viejo). U1-U4, g214p1, p2, p3 y g211p6 pasan.
  - ⬜ PENDIENTE: funciones `servidor` de CM y BiciTaller. No se tocaron: un plugin de privacidad de esa sesión no dejó leerlas (tienen el correo de la cuenta) y no se rodeó. Sus caídas igual llegan por el teléfono (500) y por pg_net; falta lo que esconden por dentro. Se copian `anotarFalla` y `anotarPushFallido` de `Estacionamiento/supabase/functions/enviar/index.ts`.
  - ⬜ PENDIENTE: catch propios de Despega, Barbería, Billetera, BiciTaller y CM (el núcleo ya va en todas). `despegapyme/shared/ia.js` quedó sin `falla` (regla 4: su main va adelante).
  - 📌 PARA EL CIERRE (parte 6): Josué pega el `corto.ts` de las 4 funciones `enviar` (subir versión: Estaciona 1.5, Despega 3.9, Barbería 1.5, Billetera 1.4.3).
  - Para la parte 5: en `cfx_errores` el origen se ve en `navegador`: servidor (Edge) · cron · pg_net · base · service worker. Los errores del servidor no traen versión de la app.
- ✅ **5/6 · Explicar y avisar** · rama `claude/g214-parte5` · `nucleo/sql/salud.sql` + `admin/control.js` (solo CM)
  - ✅ CM → Control → 🩺 Salud: 🛟 Capturador Prender/Apagar por app (la elegida arriba; pide confirmar) · Errores con filtros (Sin resolver · Importantes · Resueltos · Todos), lo importante primero.
  - ✅ Cada error: qué pasó, a cuántos, por qué, cómo se arregla, si se recuperó, y quién lo arregla (✅ solo · 👤 tú · 🔧 corregir la app) · ✅ Resuelto / Volver a abrir · detalle técnico aparte.
  - ✅ Lista fija en la base: `cfx_error_explica(...)` (mejora con ⬆️ Actualizar base, sin publicar). El error raro manda a 🧠.
  - ✅ 🧠 Analizar con IA: $0, SIN API. Arma la pregunta sin datos personales, la copia y abre Claude; Josué la pega.
  - ✅ Avisos (`cfx_alertas_revisar`, solo con el capturador prendido): al tiro lo grave, el dinero o lo que afecta a 5 personas/3 negocios sin recuperarse. 1 vez por error (otra si reaparece) y 1 solo aviso por vuelta de 15 min. El resto: 🩺 Resumen del día desde las 9:00 de Chile, solo si hubo algo. Apagado = igual que siempre.
  - ✅ Al prender, lo viejo no avisa. Columna nueva `cfx_errores.avisado`.
  - ✅ Prueba `pruebas/g214p5.js` (falla con lo viejo).
  - 🧭 DECIDE JOSUÉ (no hecho): IA automática con API. Faltaría una función Edge y una llave con saldo. Estimado por error (~1.500 fichas de entrada y ~1.500 de salida, precios dic 2026): ~US$0,001 con Haiku 5.5 · ~US$0,02 con Sonnet 5.6. Recomendado: seguir gratis hasta ver cuántos errores raros llegan.
  - Para la parte 6: "✅ Resuelto" usa la versión publicada si ya se abrió 🚀 Apps en esa sesión; si no, cuenta desde ese momento · tocar el aviso abre CM → Control (no directo en 🩺 Salud) · con las 6 prendidas llegaría 1 resumen por app: juntar en uno si molesta.
- ✅ **6/6 · Probar y publicar** · rama `claude/g214-parte6` → main en los 6
  - ✅ Rebase sobre main con G212 ya publicada (núcleo 4.16): solo chocaron `tallas.js` (quedan las dos cosas) y el instalador generado de BiciTaller (se generó de nuevo). `ia.js` de Despega ya viene del núcleo.
  - 🐞 Encontrado y arreglado (`nucleo/errores.js`): con la sesión abierta casi nunca se detectaba la pantalla en blanco, porque la campana flotante contaba como contenido. Ahora lo que flota y es chico no cuenta.
  - 🐞 Y si un botón fallaba y vaciaba la pantalla sin cambiar de página, nadie miraba. Ahora se mira tras cada error y al volver a la app.
  - ✅ Las 6 recorridas a 320 px con el capturador prendido y un error en cada pestaña: sin recargas ni avisos falsos; vaciadas a propósito, las 6 vuelven con 1 recarga.
  - ✅ Prueba `pruebas/g214p6.js` (falla con lo viejo): interruptor en las 6 · todo junto · service worker de verdad con un archivo dañado. U1-U4, g214p1…p5 y lecturas pasan.
  - ✅ CIERRE: núcleo 4.17 · CM 6.47 bd 5.02 · Despega 7.82 bd 6.28 enviar 3.10 · Reservaki 4.39 bd 3.58 enviar 1.6 · BiciTaller 3.119 bd 3.04 · Billetera 1.21.193 bd 109 enviar 1.4.4 · Estaciona 2.107 bd 104 enviar 1.6. Pasos de Josué: LANZAMIENTO "G214 🛟".
  - Para saber: un teléfono sabe que está prendido desde la primera vez que abre la app; antes de eso anota, pero no se arregla solo · si la pantalla se vacía sin ningún error, se mira al cambiar de pantalla o al volver a la app.

## Lo que falta
1. 🧪 Josué prueba en Estaciona (LANZAMIENTO "G214 🛟"). Si anda bien unos días → prender las otras de a una; Billetera al final (cobranzas).
2. ⬜ Funciones `servidor` de CM y BiciTaller: sumar `anotarFalla`/`anotarPushFallido` (parte 4).
3. ⬜ `CFX_ERRORES.falla` en los catch propios de Despega, Barbería, Billetera, BiciTaller y CM (parte 4).
4. 🧭 Decide Josué: IA automática con API (parte 5).

## Bloqueado
(nada aún)
