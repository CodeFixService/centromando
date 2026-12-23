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
### 1/6 ✅ Errores confirmados · rama `claude/g225-parte1` (en los 6)
- BiciTaller #23: el color del cliente manda siempre (`cliente/index.html` cargar) y desde el primer momento (`shared/app.js` requerir), sin parpadeo.
- Reservaki sin cuenta: si el cupón no sirve, `b/b.js` lo deja en `cuponNo` y `/r/` avisa una vez qué cupón y por qué; el aplicado sale en el detalle (`reserva_ver` trae `cupon` y `descuento`).
- Borrar un cupón: CFX_DIALOGO (núcleo `cupones.js`; copiado a Despega, Reservaki y BiciTaller).
- Capturador: Despega Caja ya avisa. BiciTaller estaba bien (avisa la hoja del núcleo): se corrigió g217p4, no la app.
- Push: Estaciona, Despega y Reservaki (tarea + `despertar_enviador`, con `enviar_cabeceras()`) mandan la clave anon pública. CM, BiciTaller y Billetera ya la mandaban.
- Prueba `g225p1.js` (`node g225p1.js 2` corre solo esa). Cambió SQL en Despega, Reservaki y Estaciona: subir bd en la parte 6.
### 2/6 ✅ Cuentas borradas + pruebas y notas al día · rama `claude/g225-parte2` (en los 6)
- Núcleo `sql/cuentas_borradas.sql` (al final de la lista de sincronizar.py): trigger `cfx_cuenta_borrada` en profiles/perfiles y barberias/talleres/negocios → `cfx_cuenta_borrar(id)`. Antes quedaban sueltas entre 21 y 25 tablas por cada id de negocio, en las 6 apps.
- Se conserva: pagos, cobros, suscripciones, boletas, historial de módulos, referidos, legal, registro y soporte. La compra recurrente se apaga; las llaves de Mercado Pago/Flow/OpenFactura se botan (la de Mercado Pago queda si hay una suscripción viva); el dominio andando pasa a "baja" con aviso al CM.
- Si un paso falla, la cuenta se borra igual y queda en CM → Salud ("Cuenta borrada: no se limpió todo").
- Lo ya suelto en producción: no se tocó ni se contó (el túnel solo lee fallas y errores).
- Pruebas viejas, 0 errores reales en las apps: g209b y g209d (sin recargar ia.sql) · g210p1 (10: G216 escondió arriendos y suscripciones) · g212p5 (la descarga cambió en G223) · g208 (faltaba recargar la página) · g195 (usaba la fecha UTC: fallaba de noche en Chile).
- Notas al día y `__pycache__` fuera del repo. Prueba `g225p2.js` (4 s, sin navegador). Cambió SQL en las 6: subir bd en las 6 en la parte 6.
### 3/6 ✅ Pulido a fondo: Despega, Reservaki y BiciTaller · rama `claude/g225-parte3` (en los 6)
- Recorridas todas las cuentas y opciones del ☰ Más: 320 oscuro con todos los módulos y 360 claro en plan gratis (320 claro y 360 oscuro no se repitieron). Quedó en 0 errores de consola.
- Menús por rol: el cliente ya no ve el Asistente (`ia: false`) · el trabajador no ve "Pasar a PRO" (`pro: false`) · un botón que la app esconde a un rol no vuelve en el ☰ Más (mecánico → Clientes no abría) · el vendedor de Despega no tenía ☰ Más (salir, perfil) y veía "Mi tienda".
- "Mi Caja" del cliente gratis (Despega) abría solo la primera vez: `CFX_MENU` con `ir: '#…'` ya abre siempre. Sirve a las 6.
- Reservaki `reserva_cupon`: el abono nunca queda mayor que el total, y lo pagado de más con saldo a favor vuelve. Cambió SQL: subir bd de Reservaki en la parte 6.
- También: tallas mostraba "null", rubro propio de Despega se borraba al guardar, pestañas, horas y avisos cortados a 320 px, letras de poco contraste.
- Flujos bien: vender y anular (g220c, g74a_caja), reservar/mover/anular/cupón (g225p3), orden de taller (g74a_caja), comprobante (g37_comprobante).
- **Para la parte 4:** `pruebas/pulido.js` recorre cada cuenta y opción: agregar ahí Billetera, Estaciona y CM en `APPS` (uso arriba del archivo; `PARTE=1/3` lo reparte). "Tapado por la barra" en ☰ Más es falsa alarma. Prueba `g225p3.js` (17 s).
### 4/6 ✅ Pulido a fondo: Billetera, Estaciona y Centro de Mando · rama `claude/g225-parte4` (en los 6)
- `pulido.js` ya cubre las 6: `billetera`, `estaciona` y `cm` (roles `usuario` y `mando`: cada sección de Control × cada app + cada fila de su 🧭 Panel, con las otras 5 bases conectadas). Recorrido 320 oscuro (Billetera y Estaciona con todos los módulos) y 360 claro en plan gratis. El CM es largo: repartir con `PARTE=1/2`.
- Billetera #21: en "Venta o ingreso" no se podía crear una categoría → opción "➕ Crear o borrar categorías"; queda elegida y no borra el monto. En gastos ya estaba bien (comprobado).
- Núcleo `ui.js` (CFX_VENTA): a 320 px la casilla "Precio" de "Otro" quedaba sin ancho → ahora baja a otra línea. Núcleo `premium.js`: dorado de la barra más oscuro en claro.
- Estaciona: error `_leaflet_pos` al salir rápido de una ficha con mapa (`js/mapa.js`) · título de ventana debajo de la ✕ · etiquetas verde y ámbar que no se leían en claro.
- CM: dos pantallas pidiendo a la vez la llave de una app chocaban (`cm_puente_secreto`) · decía "7 apps" (son 6) y "GitHub → SaaS" (es centromando) · colores de aviso en claro. Cambió SQL solo en el CM: subir bd en la parte 6.
- Flujos bien (prueba `g225p4.js`, 1 min, `node g225p4.js 2` corre solo esa): ingreso, gasto, fiado, abono y caja · publicar, reservar, comprobante, aprobar · CM: pago, mensaje, cupón, módulos, salud.
- Falsas alarmas de `pulido.js`: "Letra más grande no hace nada" (sí cambia), estrellas doradas, `/#/e/0000…` 400 y, en el CM, los 404/401 de `/admin/#resumen` (las otras apps aún sin conectar).
### 5/6 ✅ Lo que se repite en las 6: seguridad, sin internet y fallas en vivo · rama `claude/g225-parte5` (en los 6)
- **Cambió SQL en las 6 y el núcleo** (`errores.js`, `humano.js`, `sql/cola.sql`, `sql/ayuda.sql`, `sql/permisos.sql` nuevo y último en sincronizar.py): subir bd en las 6 en la parte 6.
- Fallas en vivo: tareas con tope de 20 s en vez de 5 (cada función aparta lo suyo: no duplica) · sesión vencida al guardar: se renueva y se repite una vez; si no se puede, "Tu sesión terminó. Vuelve a entrar." · los 1618 "401 Missing authorization" de Estaciona los corrige la parte 1 al publicar · `claim_due_notifications` del CM no se repite desde el 22/12 17:18. Hay otras de versiones viejas sin investigar.
- "sw.js Rejected" (Estaciona): ese texto exacto ya no se anota; creo que es el robot de Google, que no acepta service workers (sin comprobar: la red de este chat no deja abrir la app en vivo).
- Seguridad: `pruebas/intruso.js` llama a todo como otro negocio y sin sesión (~120.000 llamadas): 0 problemas, y encuentra un hoyo puesto a propósito. `anon` pierde 10 funciones que solo sirven con cuenta. Sin fila de ejemplo, o sea sin cubrir: `cfx_equipos`, `cfx_catalogo_propio`, `cfx_fallas`, `cfx_tunel`, `cfx_pruebas_usadas`, conexiones (Billetera), `cm_puentes` y `vinculos` (CM), suscripciones y `ml_vinculos` (Despega).
- CM: cualquiera con cuenta podía escribir en la auditoría (`auditar`) → cerrado. "✅ Confirmar" y "↩️ Deshacer" siempre decían "Repo no válido" (`cm_pruebas` tenía los nombres viejos de los repos) → corregido.
- Sin internet: pedir o reservar sin cuenta y perder la respuesta creaba dos → `cfx_op_invitado` (mismo número de operación). Despega: si quien compró borra su cuenta, el pedido se queda en la tienda.
- Estaciona: dos `mis_links` a la vez chocaban → corregido.
- Pruebas: `g225p5.js` (`node g225p5.js 2` corre solo esa); `h.js` ya no deja que una prueba llegue a producción. Dan falla sin ser de la app: g128b de 21 a 24 h de Chile (usa la fecha UTC) y `central.js` en Despega desde "Vender en redes" (línea 468, prueba atrasada, no revisada más allá).
### 6/6 ✅ Cierre: unir, probar y publicar en main de los 6 · rama `claude/g225-parte6` (en los 6)
- Main no había avanzado en ninguno: no hubo nada que unir. Pasaron las 48 pruebas de la lista. No hubo que corregir ninguna app.
- Versiones: núcleo 4.30 · CM 6.60 bd 5.08 · Despega 7.94 bd 6.35 · Reservaki 4.51 bd 3.65 · Billetera 1.21.205 bd 115 · BiciTaller 3.131 bd 3.12 · Estaciona 2.119 bd 110. Funciones sin cambio (no hay `corto.ts` nuevo).
- Actualización probada como en vivo: bases con datos creadas con el código de main y encima lo nuevo, 2 veces, dentro de un `execute` como `auto_actualizar`: 0 errores y 0 filas perdidas.
- Pruebas en paralelo: cada grupo con su Postgres y su `/tmp` propios (`unshare -m`); U1 y U2 no a la vez; no dejar puesta `TAL` (g217p4 la lee como carpeta).
- Pasos de Josué: LANZAMIENTO.md "G225 🎯".

Lo que se pedía en esta parte:
- Regla 7 y todas las pruebas: U1 a U4 · g225p1-p5 · g224 · g223a-d · g221 · g222 · g220a-c · g218a-f · cupon_primera · g217p1-p5 · g216p1-p5 · g215 · g215b · g214p1-p6 · g213p1-p6. Si algo falla, corregir antes de publicar; si no se puede, dejar ESO fuera de main y decirlo.
- Versiones con `versiones.py --subir`, bd en las que cambió el SQL, `corto.ts` si cambió una función. PROMPT.md, PLAN.md y APP.md al día · LANZAMIENTO.md "G225 🎯" con los pasos de Josué.
- **Publicar en main de los 6** (push normal) y comprobar en GitHub que main quedó con las versiones nuevas.
- Después de publicar: `node tunel/fallas.mjs listo` para Billetera #21 y BiciTaller #23, solo si quedaron comprobadas. No cerrarlas: eso lo hace Josué.
- Cerrar con un resumen corto: qué quedó hecho, qué no y sus pasos. No abrir otro chat.

## Encontrado en el camino
- (parte 3, sin causa hallada) `celular.js barberia` dio una vez "Cannot read properties of undefined (reading 'app_nombre')". Ese texto no existe en Reservaki: solo en CM `index.html:76` y BiciTaller; `pulido.js` no lo repite. Parte 4: no apareció al recorrer el CM completo.

- (parte 4) Reservaki no da `db_version` sin sesión (Despega, BiciTaller y CM sí): el CM muestra "Base de datos —" hasta conectar. Parte 5: ✅ ya lo da.
- (parte 5, sin arreglar) Estaciona: si un conductor borra su cuenta, sus arriendos se borran también para el dueño del estacionamiento (`arriendos.arrendatario` es obligatorio y va en cascada, `supabase/instalar.sql`). Es un cambio más grande: va en otra cadena.

## Fuera de esta cadena
- Borrar tablas viejas (necesita respaldo y un OK propio de Josué) · encender la oferta PRIMERACOMPRA en Portafolio.
- Funciones nuevas: módulos de una app a otra (cupones, antifalta y portafolio → BiciTaller · domicilio → Reservaki · presupuesto y cuentas por pagar → Despega) y pasar al núcleo usados certificados, pasaporte y parte de pago. Van en otra cadena, con esta ya probada.
- Contenido, Portafolio, Reservehub y Capstone.

## Bloqueado
(nada aún)
