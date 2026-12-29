# 🔔 CADENA G235 · Avisos, próximamente y temporadas (6 chats seguidos, cada uno abre el siguiente)

Origen: Josué (29/12/2026). Quiere avisar y vender mejor: módulos nuevos, funcionalidades nuevas y fechas de venta, con tiempos que él configura en el Centro de Mando. Conversó y aprobó la idea completa, y pidió 6 partes con cambio de chat automático; **la parte 6 sube directo a main**.
Punto de partida: main con G234 (núcleo 4.40 en las 6 apps). **Las 6 partes están hechas y en main (29/12).**

## Lo que decidió Josué (no se vuelve a preguntar)
"Aprobó" = lo pidió él o aceptó lo recomendado.

### Avisos
1. **Máximo 3 al día por persona en cada app, sumando todo** (cada app tiene su base). 7 días por aviso · 4 horas entre uno y otro · de 9:00 a 21:00 de Chile. Todo editable: general, por app y por aviso. Botón **Pausar todo**.
2. El primero del día es pop-up; los demás, tarjeta chica. Al teléfono (push) máximo 1 promo al día.
3. **Los avisos de pago SIEMPRE llegan** (cobro fallido, vencimiento, pago aprobado): no cuentan en el máximo, no respetan pausa ni silencio. Las promos tienen tipo propio y la persona puede silenciarlas sin perder los de pago.
4. ✕ = después; a la segunda ✕ no sale más. "No mostrar más" lo quita de inmediato. Quien ya tiene o compró el módulo no lo ve.
5. Prioridad si chocan: último día de oferta → módulo nuevo → temporada → próximamente → funcionalidad nueva → "Tu negocio crece" → feriado. A igual prioridad, primero lo que sirve a su rubro.
6. Módulos: solo negocios. **Precio y botón de compra solo al dueño**; el equipo ve la novedad sin precio. Temporadas: dueños, clientes o ambos. Feriados: informativos, sin venta.
7. **Funcionalidades nuevas:** Josué marca cuáles valen un aviso; varias juntas = un solo aviso, con "Probar ahora". Se une con el aviso de versión nueva (`cfx_avisar_version`): nunca dos por lo mismo.

### Módulos
8. **Próximamente**, 7 días antes de la fecha programada: "Faltan N días", nombre, precio, **Ver demo** y **Avísame cuando salga**; sin comprar aún. El día del lanzamiento pasa solo a "Ya disponible" por 7 días. Últimos 2 días del precio de lanzamiento: "Quedan 2 días a este precio" (reemplaza al otro, no se suma). Cambia la fecha → se corrige solo; se cancela → se retira.
9. El precio anunciado queda bloqueado: el módulo no puede salir más caro que lo anunciado.

### Temporadas
10. Vienen listas para cada año: Año Nuevo, 14 de febrero, vuelta a clases, Día de la Madre, Día del Padre, CyberDay, Día del Niño, 18 de septiembre, Black Friday y Navidad. Las que cambian de fecha las confirma Josué. Cada app parte con las que le sirven (editable).
11. **Nada sale sin el OK de Josué:** 10 días antes le llega "Viene X, ¿la activo?" → Activar · Editar · Este año no.
12. Descuento sugerido: 20 % normal; 30 % en CyberDay, Black Friday y 18 de septiembre. **Tope 30 %.** Antes de activar se ve cuánto recibe por venta. Solo el admin activa descuentos; el socio solo mira.

### 💰 Precio de temporada (reglas finales)
a. Solo módulos sueltos en plan **mensual**. No: packs, equipos extra, Premium/Pro ni anual.
b. Solo quien no haya pagado ese módulo en los últimos 90 días. Módulo con precio de lanzamiento vigente: no entra en temporada.
c. **No se suma con nada** (lanzamiento, Premium, oferta, cantidad, cupón): se calculan los dos caminos y se cobra el más bajo.
d. Sin pago automático: **3 pagos** al precio de temporada, el cuarto es normal. Se cuentan pagos aprobados, no meses. Atraso de más de 7 días → lo pierde.
e. Con pago automático (solo Mercado Pago): mantiene el precio mientras siga activo. No ofrecerlo con transferencia ni Flow.
f. Si lo desactiva: le quedan los pagos que falten para 3; si ya los hizo, el próximo es normal. Si lo reactiva con pagos pendientes de los 3, recupera el precio fijo; si no, paga el normal.
g. **Falló no es desactivó:** cobro fallido, o suscripción pausada o cancelada por falla → conserva módulo y precio 7 días para arreglarlo. Los días de gracia pasan de 3 a **7 para todos** (`gracia_dias`).
h. Vale el precio del momento en que se **pidió** el pago, aunque se apruebe después. La temporada termina 23:59 de Chile. La prueba gratis no reserva precio.
i. Regalos, días gratis y pagos devueltos no cuentan como uno de los 3.
j. Nadie paga más que el precio normal: si Josué lo baja, el CM le avisa qué suscripciones quedaron más caras (el monto en Mercado Pago es fijo).
k. Siempre se muestra el **total final**, con el cargo por pago online.
l. Texto antes de pagar: "Pagas $X al mes por 3 pagos. Con pago automático mantienes $X mientras esté activo. Si lo desactivas después del tercer pago, pagas el precio normal, hoy $Y." Al desactivar: decir qué precio pierde y desde cuándo, y pedir confirmación.
m. A quien ya tiene un precio (congelado o de lanzamiento) no se le cambia nada.

## Lo que ya existe (visto en el código; reusar, no duplicar)
- Pop-up de lanzamiento: `nucleo/sql/lanzamientos.sql` (`cfx_lanzamientos_para_mi`, `cfx_lanzamiento_marcar`) + `nucleo/ayuda.js` (`lanzamiento()`) + `ayuda-mas.js` (`lanzar`). Hoy máx. 2 al día, 4 h, 7 días, fijo.
- "Tu negocio crece": `crece()` en ayuda.js y `cfx_crece_para_mi()`. Anuncios: `anuncios.sql`, `anuncios()` en ayuda.js, `admin/anuncios.js`. **Los tres salen por separado:** hay que juntarlos.
- Programar lanzamiento: `modulos_extras.sql` (`cfx_modulo_lanzar_con`, `cfx_modulo_programar`, cron `cfx-lanzamientos` cada 10 min). Demo: `CFX_MODULOS_TIENDA.demo`.
- Precio: `cfx_modulo_precio_neg` (hoy los descuentos se suman) → `cfx_mp_monto`. Conservar: `precio_lanz`, `cfx_modulo_conserva`, `cfx_modulos_lanz_t` y `cfx_modulos_lanz_pago_t`. Automático: `cfx_mp_subs`, `cfx_modulos_sub_t` (ojo: 'pausada' hoy cuenta como apagada).
- Promos del negocio a sus clientes: módulo `promos` (`cfx_promo_guardar`, `cfx_promos_mias`, `CFX_ANUNCIOS.promos`).
- Push: `push.sql` y el gancho `cfx_avisar` de cada app (hoy manda como aviso de plan: las promos NO pueden ir por ahí).

## Reglas para cada chat
1. **Ahorrar contexto:** leer este archivo, `CLAUDE.md` y lo que toca. PROMPT.md, APP.md, INDUCCION.md y PLAN.md: con grep. Sin subagentes. Dejar aquí máx. 10 líneas de notas para la siguiente parte.
2. **Ramas** en centromando: `claude/g235-parteN` desde la anterior (la 1, desde `claude/g235-plan`). Al empezar, si main avanzó, traer sus cambios sin perder nada de otras sesiones. Partes 1 a 5: no se toca main. **Solo la 6 publica.** Nunca forzar un push.
3. **Núcleo primero:** lo que sirve a las 6 va en `nucleo/`; el CM solo lleva el panel. No repartir con `sincronizar.py` hasta la parte 6. Otro repo solo si hace falta un gancho propio de esa app: rama con el mismo nombre y anotarlo aquí para que la 6 lo publique. `Contenido` NO se toca.
4. SQL re-ejecutable (corre 2 veces). Permisos, topes y precios validados en el servidor. Una app con la base antigua no se rompe: sigue como hoy, y el CM avisa que falta actualizarla.
5. **Nada de lo que existe se pierde.** Nunca frenar un pago: si algo de temporada falla, se cobra como hoy y se anota el error.
6. Nunca confirm/alert de Chrome (CFX_DIALOGO). 320 px y modo oscuro. Botones ≥ 40 px. Textos cortos. Errores → `CFX_ERRORES.falla`. Archivo nuevo → lista de sw.js. Lo pesado se carga recién al usarlo (no engordar el arranque).
7. **🧪 Pruebas (orden de Josué, manda):** partes 1 a 5, solo `node --check` y que el SQL cambiado corra. Nada de pruebas antiguas ni exhaustivas. Las **2 pruebas** van en la parte 6.
8. **No subir versiones** (lo hace la 6). No commitear node_modules ni capturas. Nada de datos personales ni llaves en commits (el repo es público). Archivos con el correo de Josué (config.js, instalar.sql): edición puntual, sin imprimirlo.
9. **Al terminar** (1 a 5): commit, push, marcar ✅ aquí con sus notas y abrir UN chat con `create_session` (mismo entorno; `source_url` https://github.com/CodeFixService/centromando; mirar antes con `list_sessions` que no exista), título "CodeFix G235 · Parte N/6" y este prompt:
   `Continúa la CADENA G235. Eres la parte N de 6. Rama anterior: <TU_RAMA>. Si centromando no está en /home/user, conéctalo con add_repo (CodeFixService, access push) y clónalo. Lee docs/CADENA-G235.md en esa rama y sigue sus reglas.`
   Si no se puede abrir, darle a Josué ese prompt. Si algo quedó roto o un permiso lo bloquea: no rodearlo, no abrir el siguiente y avisarle.
10. Con Josué: respuestas cortas, en español, pasos fáciles. Duda menor → decidir lo más simple y anotarlo aquí. Si una regla de pago no calza con el código → manda lo más seguro para el cliente y se anota.

## Partes
### ✅ 1/6 Motor único de avisos (núcleo)
- SQL nuevo `nucleo/sql/avisos.sql`: configuración (punto 1), una sola función que decide **qué le toca a esta persona ahora y en qué formato** (pop-up o tarjeta) y otra que marca vista, después, no más y clic. Junta lanzamientos, crece y anuncios, con prioridad, máximo, horas, horario, pausa y silencio de promos.
- `ayuda.js`: un solo turno en vez de tres llamadas; si la base es antigua, funciona como hoy. Interruptor "Promos y novedades" en los ajustes de la persona.
- No perder lo que ya se marcó como visto o "No mostrar más". Las promos del negocio a sus clientes siguen funcionando.

**Notas de la parte 1 (rama `claude/g235-parte1`):**
- `nucleo/sql/avisos.sql` (ya en la lista de `sincronizar.py`; sin repartir). Config en `cfx_config` 'avisos': `cfx_avisos_admin()` / `cfx_avisos_guardar(p)` guarda solo lo que viene; excepciones en `tipos.{tipo}` y `avisos."tipo:id"` con {dias, horas, pausa}.
- `cfx_avisos_para_mi(p_crece, p_modulos)` → {horas, crece, aviso: {clave, tipo, formato, dueno, datos}} · `cfx_aviso_marcar(clave, vista|despues|clic|no_mas)`, que también anota en las tablas viejas (métricas intactas).
- Tipo nuevo = 3 lugares en avisos.sql (prioridad, ya reservada · candidatos · marcar) + `avisoTexto`/`avisoIr` en ayuda.js. El pop-up (`lanzar(m, o)`) y la `tarjeta(a, o)` sirven para cualquiera.
- Decidido: el mismo aviso sale máx. 2 veces al día y primero va lo no visto hoy · anuncios de CodeFix van entre novedad y crece; sin fecha de término duran 7 días por persona · promo de un negocio = siempre tarjeta y con sus propias fechas · "Pausar todo" también las pausa.
- El equipo no recibe precio ni botón de compra. Precio del dueño: `cfx_lanzamiento_precio(modulo, negocio)` (la parte 4 lo hereda).
- Interruptor: ☰ Más → 📣 Promos y novedades (`cfx_avisos_pref`); el push de promos (parte 5) debe mirar `cfx_avisos_prefs` y `push_dia`.
- Probado: `node --check`, SQL 2 veces en la base del CM y turno con anuncios. Sin probar (el CM no tiene módulos): lanzamiento y crece dentro del turno → caso en `pruebas/g235.js`. Pantalla no vista en navegador.

### ✅ 2/6 Panel 🔔 Avisos y funcionalidades nuevas (CM)
- CM → Control → 🔔 Avisos (ver primero qué hay hoy en 🔔 para no dejar dos lugares; 📣 Anuncios queda dentro): tiempos generales, por app y por aviso, Pausar todo, calendario con lo que sale cada día y alerta si chocan.
- Vista previa y **Probar solo conmigo**. No deja publicar sin fecha, con precio cero o con demo que no abre. Publicar en varias apps dice cuál falló y permite reintentar.
- Funcionalidades nuevas (punto 7), unidas al aviso de versión.

**Notas de la parte 2 (rama `claude/g235-parte2`):**
- `admin/avisos.js`: pestañas 📅 Calendario · ✨ Novedades · 📣 Anuncios · ⏱️ Tiempos · 📲 Teléfono (claves push). Reemplaza en Control a 📢 Anuncios y 🔔 Notificaciones; sus nombres viejos (`cm-control-secc`) abren su pestaña. 📣 Avisar (mensaje a mano) sigue aparte.
- Para reusar: `AvisosCM.enApps(apps, fn)` + `.resultado(...)` (cuál falló y 🔁 reintentar) · `.previa` · `.probar` · `.linkMalo`.
- Tipo nuevo, además de los 3 lugares de la parte 1: su `union all` en `cfx_avisos_calendario`, su caso en `cfx_aviso_ver` y su nombre en `TIPO` (avisos.js).
- Novedades: `cfx_novedades`. Si la versión no está liberada esperan, y `cfx_avisar_version` las publica: a quien le sale la tarjeta no le llega el aviso de versión (los demás sí). Varias en espera para el mismo público se juntan.
- Se sugieren desde `version.json` → `"novedades": [{t, d, ico, link, publico}]` de cada app (Liberar y ✨ Novedades). **Parte 6: escribirlo** en las apps con algo que valga un aviso.
- 🧪 Probar solo conmigo: queda en `cfx_avisos_prueba` y le sale una vez al administrador al abrir la app (24 h), sin contar vistas. La vista previa y la prueba necesitan el núcleo repartido (parte 6).
- Sin fecha, precio cero o demo vacía: se frena en el CM; en el servidor, solo novedades. **Parte 3: validar precio y demo también en `cfx_modulo_lanzar_con` / `cfx_modulo_programar`.** `#pantalla` no se puede revisar sola: por eso existe Probar.
- Probado: `node --check`, SQL 2 veces en la base del CM y novedades completas (espera, juntar, liberar, turno, silencio, permisos). Pantallas sin ver en navegador. `g93b`, `g145b` y `final_ui` tocan los botones viejos de Control.

### ✅ 3/6 Próximamente y lanzamiento
- Puntos 8 y 9: cuenta regresiva, demo, "Avísame cuando salga" (al lanzar, a esa persona le llega aunque no abra la app), paso automático a "Ya disponible" y "Quedan 2 días". También se ve en 🧩 Módulos como "Próximamente". Días antes: editable en 🔔 Avisos.

**Notas de la parte 3 (rama `claude/g235-parte3`):**
- Todo en `avisos.sql` (sección 🔜): tipos `proximo` y `ultimo`. Los días antes son los "días" del tipo `proximo` (7). Los últimos 2 días son fijos y solo los ve el dueño; reemplazan a `lanzamiento`.
- El cron de 10 min anota lo anunciado en `cfx_modulos_registro.anuncio` {at, precio, hasta, retirado}, 5 min después del último cambio; recién ahí se muestra (deja corregir un error de tipeo).
- 🔒 `cfx_modulo_tope(k)` = máximo por lo anunciado. Lo aplica `cfx_modulo_precio_neg` (**parte 4: conservar esa línea** en los dos caminos) y el CM se frena con `cfx_modulo_anuncio_ok`. Dura hasta la fecha anunciada (sin fecha, 7 días desde que sale). Cancelar no lo salta: sigue 30 días. "Terminar el precio" antes de esa fecha también se frena.
- `cfx_modulo_precio_salida(k)` = precio con que sale, sin descuentos personales. Un módulo con precio de lanzamiento vigente se reconoce con `cfx_modulo_lanzamiento` (regla b).
- 🔔 `cfx_modulo_avisame` → tabla `cfx_modulos_avisame`; al lanzar va por `cfx_avisar` (lo pidió la persona, no es promo: no mira silencio ni máximo). Parte 5: usarla en resultados.
- `cfx_aviso_marcar(clave, 'demo')` anota `cfx_avisos_vistos.demo` sin apagar el aviso (para "demos" de la parte 5). En el pop-up la demo corre sola y no se cuenta.
- La tienda trae `proximos` aparte: una app sin actualizar no los muestra ni los vende.
- Probado: `node --check`, SQL 2 veces en la base del CM y `pruebas/g235_proximo.sql` completo (**parte 6: correrlo dentro de g235.js**). Vistos a 320 px: tienda, hoja, tarjeta y pop-ups. Sin ver: el panel del CM.

### ✅ 4/6 Precio de temporada y pago automático (la parte delicada)
- Reglas a → m en el servidor, y los textos de `pagos.js` y `modulos.js`. Un solo lugar calcula el precio: lo que se ve = lo que se cobra (pago suelto, transferencia, Flow y automático).
- Revisar el estado 'pausada'/'cancelada' por falla (regla g) y el aviso de suscripciones caras (regla j).
- Escribir los casos en `pruebas/g235.js` para la parte 6, sin correr nada más.

**Notas de la parte 4 (rama `claude/g235-parte4`):**
- `nucleo/sql/temporadas.sql` (ya en la lista de `sincronizar.py`). Tablas en `modulos_venta.sql`: `cfx_temporadas` {clave, nombre, desde, hasta, pct ≤ 30, items (null = todos), activa} y `cfx_modulos_temporada` (el precio de cada negocio). **Parte 5: ampliar `cfx_temporadas`, no crear otra.** Interruptor general: `cfx_config` 'temporadas' {"descuentos": false}; apagarlo no le quita el precio a quien ya lo tiene.
- Un solo lugar decide: `cfx_modulo_precio_neg` = el más bajo entre `cfx_modulo_precio_normal` (lo de antes, con el tope anunciado) y la temporada. Devuelve `precio`, `anual`, `normal`, `temporada` {total, pct, hasta, quedan, mia, auto…} y `falla`. La ventana usa `cfx_modulo_cotizar`; si el precio cambió mientras estaba abierta, pregunta antes de cobrar.
- Los 3 pagos se cuentan en `cfx_pagos.temp` (aprobados, no regalo ni `devuelto`): sirve para los resultados de la parte 5, y `cfx_mp_subs.temp` para el automático. Compras de una temporada = `temp` unido a `cfx_modulos_temporada.temporada`.
- Falló ≠ desactivó: `cfx_mp_subs.baja` ('persona' o 'falla') y `falla_hasta`. Una pausa siempre se trata como falla. Sirve también para el automático de siempre, sin temporada.
- `cfx_gracia()` = 7. Quien tenía menos guardado sube a 7 UNA vez (`gracia_v`); después manda el CM. Solo módulos: Premium y equipos extra no tienen gracia, siguen igual.
- Decidido: un regalo se cobra al precio normal · si gana la temporada, el cupón no se gasta · quien tiene pagado un año vigente no entra · si el camino normal sale más bajo, ese pago no cuenta entre los 3 · "devuelto" se marca en CM → Pagos (Mercado Pago se revisa solo cada día) y no quita días.
- El aviso de caras (j) sale en CM → Pagos → 🔁 Renovaciones automáticas y una vez como aviso.
- Pruebas: `node pruebas/g235.js` corre todos los `pruebas/g235_*.sql`. **Parte 6: falta `g235_turno.sql`** (máximo, prioridad, pausa y pago que siempre llega).
- Probado: `node --check`, SQL 2 veces en la base del CM, 41 casos de precio y 30 de la parte 3. Vistas a 320 px la tienda y la ventana de pago. Sin probar: Mercado Pago real (en la prueba es simulado) y sin ver los cambios de CM → Pagos.

### ✅ 5/6 Temporadas, teléfono y resultados
- Calendario de temporadas (10, 11, 12) por app con texto y diseño listos, OK 10 días antes, descuento que parte y termina solo. **Los descuentos parten apagados**, con un interruptor general que recuerda hacer antes la compra real con Mercado Pago.
- Push de promos con tipo propio: 1 al día, dentro del horario, y solo a quien no las silenció. Gancho por app si hace falta (regla 3).
- Resultados por aviso: vistos, demos, clics, compras, $ vendido, cuántos activan pago automático y cuántos siguen después del tercer pago.

**Notas de la parte 5 (rama `claude/g235-parte5` en centromando Y en las otras 5 apps):**
- **Parte 6: publicar esa rama también en despegapyme, billetera, bicitaller, reservaki y estacionamiento.** Solo trae dos ganchos en su SQL: `cfx_avisar_promo` (aviso y push de promo) y `cfx_temporadas_app` (qué temporadas le sirven). En bicitaller va en `schema.sql` y ya corrí `generar.mjs`.
- `nucleo/sql/temporadas_cal.sql` (nuevo, ya en `sincronizar.py`): fechas de cada año, OK 10 días antes, push y resultados. Lo que ve la gente (`cfx_temporadas_vivas`, `cfx_avisos_push`) está en `avisos.sql`; las columnas nuevas de `cfx_temporadas`, en `modulos_venta.sql`.
- CM: `admin/temporadas.js` (nuevo, ya en sw.js) → 🔔 Avisos → 🎉 Temporadas y 📊 Resultados. El aviso "Viene X, ¿la activo?" abre `/admin/#temporadas`; si llega de varias apps el mismo día queda en uno solo.
- Decidido: feriados apagados y sin preguntar (se activan a mano) · el equipo del negocio no ve temporadas · con descuento prendido y nada que ofrecerle a ese dueño, no le sale · con los descuentos apagados sale el saludo sin precio.
- Decidido: al teléfono solo último día, módulo nuevo, temporada y feriado, una vez cada uno y si aún no lo vio en la app; cuenta en el máximo del día. Cron `cfx-promos-push` cada 30 min.
- Resultados: la compra de un módulo cuenta para el último aviso que ese negocio vio (hasta 30 días antes); la de temporada, si pagó su precio.
- Para la parte 6 (Campañas): el push al cliente debe ir por `cfx_avisar_promo` y anotarse en `cfx_avisos_push`.
- Probado: `node --check`, SQL 2 veces en las 6 bases y `pruebas/g235_calendario.sql` (27) + los 71 de antes. Vistos a 320 px en modo oscuro: temporadas, editor, resultados, pop-up y tarjeta. Sin probar: push real en un teléfono y el aviso que une varias apps.

### ✅ 6/6 Módulo para dueños, revisión y a main
- Módulo de pago **Campañas de temporada**, ampliando `promos` (sin quitarle nada a quien ya lo tiene): el dueño elige fecha, su descuento y a qué clientes avisar; diseño listo; ve cuánto vendió; 1 campaña gratis para probar. Su cliente recibe máx. 1 al día por negocio y puede silenciarlo. Solo en apps donde el negocio tenga clientes. Llega **en espera**: Josué pone el precio y lo lanza. Si no alcanza sin apurar los pagos, se deja anotado y se publica lo demás.
- Condiciones de temporada en los términos de cada app.
- Traer main, repasar el cambio completo una vez, repartir el núcleo (`sincronizar.py`) y publicar las ramas de otras apps si hay.
- **Solo 2 pruebas:** 1) `pruebas/g235.js`: los casos de precio (a → k) y el turno de avisos (máximo, prioridad, pausa y pago que siempre llega), con el SQL corriendo 2 veces. 2) `pruebas/universales.js` una pasada. Si algo falla, arreglar y repetir solo eso.
- Versiones con `nucleo/versiones.py --subir`. Notas en version.json por categorías. APP.md, PROMPT.md, PLAN.md y LANZAMIENTO.md "G235 🔔" al día.
- `git push origin HEAD:main` en los 6. Error → `git revert`, nunca forzar.
- Decirle a Josué, en pasos: Cloudflare Listo → Actualizar base → Liberar → 🔔 Avisos: Probar solo conmigo → compra real chica con Mercado Pago (pagar, activar automático, desactivar) → recién ahí prender descuentos. Primera temporada: 14 de febrero, en 1 o 2 apps y con 2 o 3 módulos.

**Notas de la parte 6:**
- Módulo `fechas` 🎉 Campañas de temporada: `nucleo/sql/fechas.sql` + `nucleo/fechas.js`. Es una promo (`cfx_anuncios`) con su ficha en `cfx_fechas_camp`; usa el mismo turno y el mismo push. Sale solo en ☰ Más del dueño (`cfx_modulos()._fechas`).
- Gratis: 1 por negocio, hasta 15 días. Con el módulo: hasta 45 días, 3 activas, 20 guardadas. El módulo 📣 promos sigue igual y aparte.
- Decidido: el descuento de la campaña lo aplica el negocio al cobrar (no cambia precios) · vendido = compras durante la campaña de quienes la vieron o recibieron antes · Billetera no lo lleva (sus clientes no tienen cuenta ligada al negocio).
- 🔕 El cliente silencia a un negocio desde la tarjeta y lo recupera en ☰ Más → 📣 Promos y novedades (`cfx_promo_silencio`).
- El push de CodeFix (módulo nuevo, último día, temporada, feriado) va SOLO a quien dijo que sí en Mis datos y privacidad → Ofertas y novedades de CodeFix (decidió Josué, 29/12; `cfx_acepta(u,'ofertas')`). Dentro de la app siguen saliendo a todos.
- Términos versión 4 (condiciones de temporada), vigentes desde el 13 de enero de 2027 (prometemos avisar con 15 días): todos los aceptan una vez, desde ahora. Las páginas legales de Despega, Billetera y Reservaki también los traen.
- Pruebas: `node pruebas/g235.js` (precio, próximamente, calendario, turno y campañas) y `universales.js`. Sin probar: push real en un teléfono y Mercado Pago real.
