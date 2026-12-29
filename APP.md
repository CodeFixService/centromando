# APP.md · 🛸 Centro de Mando (CM)

Leer esto antes que el código (G42j). Repo `centromando` (carpeta SaaS) · id `mando` · Supabase vqevujjraisrcoirswuq.
⛔ El CM es de Josué: NO lleva 🧩 módulos ni candados. Aquí vive el **núcleo original** (`nucleo/`).

## Qué hace
1. **Administración de las 6 apps** (`/admin/`, solo admin y socio): liberar versiones, usuarios, pagos, soporte, analítica, control y el panel propio de cada app.
2. **App personal de Josué** (`/app/`): Hoy · Pedidos · ＋ Anotar · Pendientes · Más (+ 🎬 Estudio, solo admin). G234: sin Plan Pro, pagos, módulos ni topes; las cuentas las crea solo el administrador.

## Pantallas
| URL | Qué es |
|---|---|
| `/` | Entrada (logo con 2 órbitas 🌌). Admin/socio → `/admin/`, el resto → `/app/` |
| `/admin/#resumen` | Resumen · Empresas · 🧹 Limpiar |
| `/admin/#apps` | Una tarjeta por app: versión, bd, 🚀 Liberar, ↗ Abrir app, 🧭 Panel (G193: acceso directo a Control → 🧭 Panel de esa app) · 🧩 venta de módulos de ESA app (precios, packs, 🎁 Campaña de lanzamiento G74 b, 🎁 Regalar) |
| `/admin/#usuarios` `#pagos` `#mensajes` `#analitica` | Usuarios, pagos, soporte (💬 chat + 🐞 Fallas reportadas con 🎁 15 días, G55) y análisis nocturno de las 6 apps |
| `/admin/#control` | Secciones (admin/control.js SECC): 🧭 Panel (G193: el ÚNICO lugar del panel; ControlApps.ir(app, 'panel', {seccion, boton})) · 🧩 Módulos · 🏪 Negocios · 📣 Avisar · 📢 Anuncios · 📋 Planes · ✏️ Textos · 🔑 Keys · 🎁 Pruebas · 🏷️ Cupones (G212: ÚNICO lugar; ⭐ Premium + 🧩 módulos) · 🪪 Verificaciones · 🤖 Humano · 📱 Equipos · 🌐 Dominio · 🔔 Notificaciones · ✉️ Correo · 🛒 Mercado Libre · 🎁 Referidos (G212: ÚNICO lugar; días de Premium + días de módulo) · 🤝 Socios · 🔒 Datos · 🛡️ Seguridad · 🩺 Salud · ⚡ Optimizar · 📜 Registro de CodeFix (tiendas: solo mirar), 🛒 app ML de CodeFix · G145: UN solo lugar por cosa · ⚡ Optimizar (G200, admin/optimizar.js: peso, borrar avisos/registros/fotos viejas en todas o una app, cuenta, vaciar, 🌙 automático, 🗃️ historial; solo admin) |
| `/admin/#ajustes` | Versión, Ajustes generales, Mi cuenta (`#versiones` → Versión · `#registro` → Control → 📜) |
| `/app/#hoy` `#pedidos` `#pendientes` `#estudio` `#mas` (las viejas `#tablero` `#metas` `#cerebro` `#diario` `#panel` llevan a la que corresponde) | App personal (CM.ir(hash)) |

## Archivos clave
- `admin/admin.js` (rutas y permisos), `apps.js` (liberar), `control.js`, `pagos.js`, `mensajes.js`, `analitica.js`.
- `admin/panel.js` + `panel-<app>.js`: panel de cada app (solo lo propio, G42f). G193: se muestra en Control → 🧭 Panel (PanelApps.abrir con { dentro: true }); MisApps.abrirPanel solo redirige ahí. Prueba g193.js. Panel nuevo → `PANEL` en admin/control.js + ARCHIVOS de sw.js.
- G213: `/admin/` enlaza solo apps.js y admin.js; el resto se baja al abrir su pantalla (`CM_TRAER` y `PEREZOSOS` en admin.js · `pantalla()` en control.js). Archivo nuevo en admin/ → ahí + ARCHIVOS de sw.js, sin `<script>` en index.html. Prueba g213p4.js.
- `app/cm.js` (núcleo de la app personal), `app/m-*.js` (una pantalla cada uno), `app/estilo.js`.
- `shared/app.js` (conexión, sesión, push), `shared/config.js` (VERSION; G212: sin DB_VERSION, la bd esperada se lee de version.json → bd; ⚠️ tiene el correo: solo Edit).
- `shared/galaxia.css` 🌌 SOLO CM (después de tema.css): estrellas en oscuro, órbitas, degradados. Se apaga con 🎨 fondo propio y con reduced-motion.
- `nucleo/` = original del núcleo (JS, tema.css, sql/, vendor/). `nucleo/sincronizar.py <carpeta padre>` lo copia REDUCIDO (`minificar.mjs`, G213) a las 6 apps (NUNCA a Contenido). Versión en `nucleo/nucleo.json`. Páginas públicas (/t/, /r/, /b/, /c/…): lista corta en `PUBLICAS`, el resto lo trae `publica.js` (G213).
- `supabase/instalar.sql` (bd; db_version l.147) · `supabase/functions/servidor` (versión "funcion" en version.json).
- `analisis/analisis.py` + `.github/workflows/` (análisis, respaldo y salud nocturnos).
- `pruebas/`: central.js (132 ok), celular.js (`node celular.js saas`), g4x_*.js por punto, base.sh, h.js.

## Tablas propias (además de las cfx_* del núcleo)
perfiles, espacios, items, pedidos/pagos, planes, config, textos, notificaciones, push_subs, secretos, invitaciones, vinculos, compartidos, compartido_log, cm_puentes, uso_dia, auditoria.

## Versiones
SIEMPRE con `python3 nucleo/versiones.py --subir <apps>` · `shared/config.js` VERSION + `version.json` (notas = SOLO categorías G44b) + `instalar.sql` l.147.
Ahora: ver `version.json` (al cierre de G220: app 6.55 · bd 5.05 · función 3.13 · núcleo 4.25).

## Reglas propias
- Bootstrap: solo utilidades (`vendor/`), nunca el completo (choca .btn/.card/.modal/.row/.toast). tema.css mapea --bs-* → --cfx-*.
- El título de cabecera (`.cfx-cab-h h1`) no se adorna.
- Colores nuevos con var(--cfx-*)/var(--brand) (respetan 🎨 Colores a tu gusto).
- G146 (núcleo 3.41): 🛒 CFX_CARRITO en ui.js (montar/poner/mostrar): carrito flotante redondo sobre el menú + ✕ → 🛒 chico en la cabecera; ↑ y barras [data-cfx-sobre-menu] usan --cfx-carro-b (alto real del menú).
- G85: CM → Control elige la app con la 🗂️ caja de apps (MisApps.cajaApps, imágenes en config 'apps_imagenes'). G113: la caja es del núcleo (CFX_CAJA en ui.js, CSS .ca en tema.css); también el filtro de espacios de /app/ (CM.alSelectorEspacio) y el de 🎬 Estudio. CM → Pagos = un solo pago general (link abierto + transferencia) + ⚡ Mercado Pago automático (token en cada app, cfx_mp_*) + 🏷️ Cupones.

- G87 A: Control → Negocios usa cfx_negocios (núcleo) → cfx_cuentas_app(rol, q) + cfx_quitar_premium(uuid) que define CADA app (las 6 + CM ya la tienen). El menú de secciones de Control lleva data-cfx-pestanas (deslizar la página cambia de sección). Tiras con mouse: ayuda.js tiraMouse(). Prueba: pruebas/g87a.js.
- G89 (G87 E/C/J): Apps → 🧹 Respaldo y limpieza → ↺ Ingresos de prueba (cfx_ingresos_cero; no borra pagos). SOCIO = solo agrega: edit_check lo rechaza, agrega_check (avisos con motivo), preparar_borrado no lo deja borrar. Usuarios → Nueva cuenta (WhatsApp +56 9 con CFX_CL.tel, clave temporal, 💬 Enviar por WhatsApp) y 🔑 Clave (función servidor accion 'restablecer', solo admin). Clave temporal = núcleo cfx_clave_temporal + ventana obligatoria en qr.js. Pruebas: g87e.js, g87c.js, g87j.js.
- G131 b: Apps → 🧹 Respaldo y limpieza → 🖼️ Fotos de cuentas borradas (núcleo cfx_fotos_sin_cuenta; el Borrar va por la API de Storage, no por cfx_limpiar). Prueba: g131b.js + cm_apps.js.
- G90: Resumen → 💰 Dinero (admin/dinero.js, núcleo cfx_dinero en cada app; morosos → WhatsApp) · 🔔 cfx_alertas_revisar cada 15 min (negocio nuevo, errores) · Usuarios → + Cuenta elige la app (otras → PanelApps.abrir con { seccion, boton }) · window.CM_SOCIO oculta Liberar/Ajustes/Planes/Textos/imágenes/Dinero · Pagos muestra 🎁/🔑 key_regalo. Pruebas: g90.js, g90b.js, g90c.js.
- G93 (G87 D): Tablero → ✅ Checklists (app/m-checklist.js; items tipo 'checklist' { p, ok, rubro, base } y 'plantilla'; rubro en prefs.rubro; plantillas de fábrica por rubro en FAB, editar = tu copia, ↺ vuelve a fábrica). Control → 📢 Anuncios (admin/anuncios.js; tabla cm_campanas + cm_campana_guardar/publicada/borrar; publica con núcleo cfx_anuncios_publicar en cada app; la tarjeta con ✕ la pone ayuda.js). Ojo: un botón cuyo aria-label EMPIEZA con "volver"/"atrás" hace history.back() (núcleo, G114) → usar otro texto o data-sin-atras. Pruebas: g93a.js, g93b.js.
- G196 (CM #2): checklist → datos.det { '<texto del paso>': { color, cant, precio, nota } } (＋ detalle opcional por paso) → 🧾 Crear pedido con lo marcado = CM.pedido(null, { items, nota }) (m-pedidos form acepta ini.items/ini.nota). CM #1: nucleo/estudio.js subirHistorial actualiza por red+fecha+texto (no duplica), 📅 Mes a mes, ⬇️ Bajar reporte, 🧹 Limpiar historial. Prueba: g196f.js.

- G95 (4.53): 🎁 prueba 7 días por botón en el núcleo (pagos.sql cfx_pruebas_usadas por hash de correo, cfx_pro_probar; modulos_venta cfx_negocio_dueno) · Control → 🎁 Pruebas (cfx_pruebas_admin). Prueba: pruebas/g95.js.
- G99 a (5.40 · bd 4.57 · función 3.5 · núcleo 3.07): ⚡ aviso instantáneo de Mercado Pago (núcleo cfx_mp_notif/cfx_mp_aviso; gancho cfx_mp_aviso_url_app en instalar.sql; servidor atiende ?cfx_mp=). Prueba: pruebas/g99.js.
- G108 (5.49 · bd 4.65 · núcleo 3.16): 🔁 Premium/módulos con renovación automática (núcleo pagos.sql cfx_mp_suscribir/cfx_mp_sub_*, preapproval de MP con el token de CodeFix; pagos.js casilla 🔁 Renovar solo). CM → Pagos → ⚡ Mercado Pago → 🔁 Renovaciones automáticas (cfx_mp_subs_admin en las 7). Prueba: pruebas/g108.js.

## 🎬 Estudio (G94, bd 4.52)
- App → Más → 🎬 Estudio (solo rol admin): app/m-estudio.js (+ app/est-motor.js y app/est-importador.js, copias de Contenido/app; cargan a pedido). items est_conf / est_base / est_idea (constraint items_tipo_check). Prueba: pruebas/g94a.js.
- Núcleo: catálogo de módulos +8 (Billetera: acuerdo, contador, escalonado, gastos_fijos · Estaciona: destacar, acceso, descuentos, ganancias) en nucleo/sql/modulos_venta.sql + demos en nucleo/modulos.js.
- 🎬 G112 d · est-motor.js y est-importador.js pasaron al núcleo (shared/): el 🎬 Estudio del CM (app/m-estudio.js) los carga de ../shared/. Los negocios de las 5 apps tienen el mismo motor como módulo 'estudio' (núcleo estudio.js + sql/estudio.sql).
- G140 (núcleo 3.36): Mi perfil → 🎨 Personalizar (ex Color y modo): temas listos, barra de abajo (tipo/tamaño/nombres), ↩️ de fábrica; se guarda en public.cfx_personal (nucleo/sql/personal.sql). Prueba: SaaS/pruebas/g140.js.
- 📱 G141 (núcleo 3.37): 🔗 Mis redes (CodeFixVitrina.redes + nucleo/sql/redes.sql, gancho cfx_redes_llave_app en instalar/schema) y 🎬 Estudio por link + 📸 pantallazo + 📊 gráficos + 💡 ideas sin base (nucleo/est-links.js). Pruebas: SaaS/pruebas/g141.js, g141b.js.
- 🛡️ G144 (núcleo 3.40): sin fila "Panel de administración" ni limpieza/respaldo dentro de la app (todo en CM → Apps) · .cfx-num/.cfx-redondo (círculo perfecto) · 🎤/⬜ = íconos de línea · 💬 WhatsApp del registro → Mis redes (cfx_redes_con_wa; gancho cfx_whatsapp_app donde aplica; uno solo, el botón antiguo se oculta con redes.unWa) · .assetsignore: notas, SQL y pruebas NO se publican.
- 🙂 G148 (5.77, núcleo 3.43): perfiles sin ícono → foto o la letra del nombre (el ícono guardado se conserva, no se muestra).
- 📱 G164 b (6.08 · bd 4.83, núcleo 3.83): ✏️ nombre de cada equipo + 📱 equipos extra a la venta por cantidad ('equipos_N', CFX_EQUIPOS.tienda en 🧩 Módulos y Mis equipos) · Control → 📱 Equipos: 💲 precio por equipo y venta sí/no. El CM no vende equipos (sin módulos).
- 📱 G164 (5.96 · bd 4.82, núcleo 3.62): nucleo/equipos.js (CABEZA) + nucleo/sql/equipos.sql (máx. equipos por cuenta en las 6) · Control → 📱 Equipos (tope por app + ➕ extra por correo) · Mi perfil → Avanzado → 📱 Mis equipos. Prueba g164.js.
- 🔁 G162 (5.91 · bd 4.80, núcleo 3.56): nucleo/recurrente.js + nucleo/sql/recurrente.sql (🔁 Compras recurrentes de las 5 apps; el CM no lo muestra: sin módulos). mp_negocio.sql: cfx_mp_neg_suscribir_cada (días) + cfx_mp_neg_tk (gancho cfx_mp_neg_token_app). Pruebas g162.js + g162b.js.
- G189 (6.15 · núcleo 3.92): 🔎 buscador universal (CFX_BUSCAR) arriba del Resumen (admin.js buscador(): usuarios por admin_usuarios → Usuarios filtrado; atajos a Control/Mensajes/Pagos/Apps; Ajustes armados con preparar). Prueba: pruebas/g189.js cm.

## 🧩 G195 CM → Control → 🧩 Módulos
admin/modulos.js (ModulosCM.render; G230): 🧩 Módulos · 🚀 Lanzar · 💲 Precios · ⋯ Más (ofertas, regalos, por negocio + historial, métricas, venta 🔀). G212: los 🏷️ cupones de módulos se ven en Control → 🏷️ Cupones (`ModulosCM.render(…, { solo: 'cupones' })`) y los días de módulo por referido en Control → 🎁 Referidos. Apps → 🧩 = ControlApps.ir(app, "modulos"). El CM no tiene módulos.
- G198 (6.28 · núcleo 4.04): 🤝 días por invitar SOLO en Control → 🎁 Referidos (admin/control.js referidos(); núcleo referidos.sql + gancho cfx_ref_dias_app de Barbería/BiciTaller/Billetera; quitado de panel-barberia/bicitaller/billetera). Núcleo ayuda.js: window.CFX_INVITAR (la app abre su propia invitación). Prueba: pruebas/g198f.js.

## G206 · 🌐 Dominio propio de los negocios (núcleo 4.07 · función servidor 3.9)
- Para TODOS (Gratis y Premium), en las 5 apps: dueño → Más → Cuenta y ayuda → 🌐 Mi dominio (núcleo `midominio.js`; Despega Ajustes y Reservaki Equipo usan el mismo panel).
- Flujo: pide → ⏳ pedido (aviso al CM) → CM → Control → 🌐 Dominio → 🏪 Dominios de los negocios → ✅ Activar (servidor `dominio_negocio`: Custom Hostname + ruta `<host>/*` → Worker de ESA app) → 🔧 el dueño pone CNAME `<host>` → `tiendas.<dominio CodeFix>` → 🔄 Revisar → ✅ activo. 🗑️ Quitar saca ruta y hostname.
- SQL: `nucleo/sql/dominio_negocio.sql` (tabla cfx_dominios en la base de cada app; host y negocio únicos) + gancho `cfx_dominio_negocio_app()` de cada app (Despega t/?s=, Reservaki b/?b=, BiciTaller t/?s=, Billetera app/, Estaciona #/u/<id>) y `cfx_dominio_app_aplicar` (Despega profiles.dominio, Reservaki barberias.dominio).
- En el dominio: ayuda.js pregunta `cfx_dominio_por_host` (solo ✅ activos), lleva la raíz a la página del negocio y pone marca blanca. Despega además lo hace en su worker.js.
- Requisito: dominio de CodeFix armado arriba con Cloudflare for SaaS. Pruebas: pruebas/g206.sql (11), g206.js, g206b.js.
- Punto 1 (CM 6.36): la pantalla vieja de Despega/Reservaki solo PIDE (pasa por cfx_dominio_pedir); el token de Cloudflare ya no se copia a Despega. Prueba g206c.sql.
- Punto 2 (CM 6.38 · bd 4.95 · función 3.10): 🔒 registro central `cfx_dominios_registro` en la base del CM (clave = dominio sin www). Un dominio vive en UNA sola app: el servidor lo revisa antes de tocar Cloudflare (✅ Activar rechaza si es de otra app; 🗑️ Quitar desde otra app no toca Cloudflare). Lo escribe solo el servidor; los activos de antes se anotan solos al abrir la lista (op `registrar`). Prueba g206d.sql.

- G209 · 1 (sin versión aún): de fábrica el dueño pega **2 servidores DNS** (modo `ns`): ✅ Activar crea la zona del dominio en Cloudflare + Workers Custom Domain (raíz y www) → Worker de la app; `cfx_dominios.modo/ns`, `cfx_dominio_modo`, `cfx_dominio_ns`; midominio.js detecta el proveedor y muestra sus pasos. CNAME = "avanzado" (filas viejas siguen en cname). Pruebas g209p1.js / g209p1.sql.
- G209 · 2 (sin versión aún): 🔄 revisión sola (cron `cfx-dominios` en cada app → servidor `dominio_estado` con la clave del puente → Cloudflare; activo = aviso al dueño y al CM; `cfx_registro_activo`) · 🤖 dominio al widget de Turnstile (`turnstileDominio`) · 📧 correos vuelven al dominio propio si está en Redirect URLs. Pruebas g209p2.js / g209p2.sql.
## G209 · 🧠 CFX_IA bloques 4-6 (núcleo 4.10 · 6.40 bd 4.97)
- Núcleo ia.js: buscar(texto) (CFX_BUSCAR.fuentes()) · responder(texto) (SQL nucleo/sql/ia.sql cfx_ia_resumen) · coach() (cfx_ia_coach; consejos de analisis.py out['coach']) · conversar(texto)/historial()/olvidar() · hoja 🧠 Asistente = chat + tarjeta ☀️ Tu día. Pruebas: pruebas/g209a…e.js.

## G208 · 🧠 CFX_IA bloques 1-3 (núcleo 4.09)
- Núcleo: nucleo/ia.js (acciones universales + entender/extraer + foto → datos; IA avanzada opcional) · stub CFX_IA en ayuda.js · ajustes() → sumar() · CFX_MENU.montar suma 🧠 Asistente IA si cfx_modulos().ia === true · SQL: ficha 'ia' (modulos_venta) + categoría 'inteligencia'. Prueba: pruebas/g208.js.
- Para que un módulo haga más que abrir: CFX_IA.registrar({ k, t, frases, hacer(datos) }) · fotos: CFX_IA.al('foto:cuaderno', fn).

## G207 · 🗂️ Categorías universales (núcleo 4.08)
- Núcleo: sql/modulos.sql (cfx_modulos_categorias, cfx_modulo_categoria, cfx_modulo_categoria_de, columna cfx_modulos_registro.categoria) · modulos_venta.sql (tienda: categoria + categorias) · modulos_extras.sql (cfx_modulos_cm: cat + categorias; ficha_guardar acepta categoria) · ayuda.js CFX_CATEGORIAS + CFX_MENU.montar { categorias, nombres } · modulos.js tienda agrupada.
- CM: admin/modulos.js → Fichas por categoría + 🗂️ Categoría en cada ficha. Prueba: pruebas/g207.js.
- REGLA: opción nueva del Más o módulo nuevo → su clave en CAT_DE (ayuda.js) y en cfx_modulo_categoria (calzan; g207 lo revisa).

## ⛓️ G209 dominio + módulos universales (6.41 · bd 4.98 · función 3.11, núcleo 4.11)
- Dominio: servidores DNS (modo ns) + revisión sola + Turnstile (ver G209 · 1/2 arriba); función servidor 3.11 (corto.ts al commit). Núcleo nuevo: encargos.sql/js, garantias.sql/js (+ ayudantes _cfx_loc_*), ficha, tallas, arriendos, ofertas (sql + js). Fichas de catálogo en modulos_venta.sql y categorías en modulos.sql. El CM no lleva módulos. Pruebas g209p1…p6. Detalle: SaaS/CADENA.md. Prueba: SaaS/pruebas/g209p1…p6.

## ⛓️ G211 🛠️ arreglos de la revisión de las 6 apps (6.44 · bd 5.00 · función 3.12, núcleo 4.14)
- Núcleo: CFX_VARIANTES (tienda.js), `marca` legal y IA sin parpadeo (ayuda.js), cfx_modulo_rubros_fabrica + recomendado por rubro (modulos.sql/modulos_venta.sql), _cfx_loc_aviso → gancho cfx_aviso_cliente_app (garantias.sql), cfx_cron_clave (push.sql). CM: ficha de módulo con 🧭 Rubros donde calza; función servidor 3.12 = POST sin acción solo cron/servicio/sesión (cron bt-push manda la clave). Pruebas g211p1…p6. Detalle: docs/CADENA-G211.md (en el CM).

## ⛓️ G210 🚀 lanzamiento de módulos uno a uno (6.42 · bd 4.99, núcleo 4.12)
- Núcleo: estado espera + regla de oro (modulos.sql, modulos_venta.sql), propuesta/🧹 aplicar/deshacer/lanzar/programar (modulos_extras.sql), nucleo/sql/lanzamientos.sql (historial, vistos, pop-up, métricas, cron cfx-lanzamientos), pop-up en ayuda.js. CM: admin/modulos.js → pestaña 🚀 Lanzamientos. Pruebas g210p1…p5. Detalle: docs/CADENA-G210.md.

## ⛓️ G212 lo que quedó de la revisión (6.46 · bd 5.01, núcleo 4.16)
- Control: 🏷️ Cupones y 🎁 Referidos = un solo lugar cada uno (salieron de 🧩 Módulos y 💲 Precios) · "📋 Planes" (antes 🧩, chocaba con Módulos) · DB_VERSION fuera (apps.js lee version.json → bd) · CEREBRO fuera de analisis.yml/respaldo.yml.
- Núcleo: tallas.js `{ guia }` + `CFX_TALLAS.guiaDe` · sql/fotos.sql crea cfx_fotos_viejas/cfx_foto_pasar vacías si faltan · buscar.js `extra` (palabras clave) y la opción repetida junta sus palabras · ia.js con los arreglos de Despega 7.78-7.79 (reintenta y descarga por trozos).
- Pruebas al día con la app de hoy: g160 g163 g101 g142a g168 g116 g53 g167 g190d g193 g195 central (+ las 26 de la parte 5). El arnés mapea los repos con nombre nuevo (centromando, despegapyme, reservaki, billetera, bicitaller) al leer GitHub.
- 🎨 Íconos (6.48 · núcleo 4.18 · bd y función sin cambio): emoji de la interfaz sin dibujo → se agrega en centromando/nucleo/iconos.js (catálogo P + asignar) y se sincroniza; nunca a mano en la app. Avatares y selectores de emojis quedan a color (contenido).
- 🛟 G214 (6.47 · bd 5.02 · núcleo 4.17 · función sin cambio): capturador universal de errores = nucleo/errores.js + nucleo/sw-errores.js + nucleo/sql/salud.sql. Llega APAGADO. Se prende por app en CM → Control → 🩺 Salud. Error que un catch esconde → CFX_ERRORES.falla(e, 'dónde'). Función nueva que solo lee → node SaaS/pruebas/lecturas.js. Detalle: SaaS/docs/CADENA-G214.md.
- 🧠 G218 (6.53 · bd 5.04 · núcleo 4.23): nucleo/ia.js secciones 7 ÓRDENES (orden, falta, ejecutor), 8 NÚMEROS EN VIVO y predicción, 9 TARJETA · nucleo/sql/ia.sql cfx_notas, cfx_notas_avisar (cron cada minuto), cfx_ia_datos; ganchos por app: cfx_ia_datos_app(n, u) y cfx_nota_aviso_app(u, texto).
- 🎓 G223 (6.58 · bd 5.07 · núcleo 4.28): ia-modelo/ (IA avanzada para las 6; ver LEEME.md; sw.js no la guarda) · admin/mensajes.js preguntasIA/ensenar · nucleo/ia.js 6b Aprende · nucleo/sql/ia.sql cfx_ia_frases, cfx_ia_anotar, cfx_ia_aprendido, cfx_ia_ensenar.
- 🧠 G220 (6.55 · núcleo 4.25): app/cm.js `CM.conectarIA` (admin y socio; tareas, ideas, recordatorios y notas en `items`, id de la tarjeta) · ejecutor de nucleo/ia.js con opciones sinMontos, stockJusto, soloHoy, campos, preguntas, responde, notas y propias · CFX_MENU.montar(..., { ia: true }) y CFX_MENU.asistente().
- 🧹 G217 (6.52 · bd 5.03 · núcleo 4.22 · función 3.13): admin/apps.js `mismoCommit` relee version.json y código del mismo commit antes de decir "mal publicada" · CFX_ERRORES.falla en los catch · `servidor` anota sus fallas (anotarFalla, anotarPushFallido). Detalle: SaaS/docs/CADENA-G217.md.
- 🙈 G216 (6.51 · bd 5.03 · núcleo 4.21 · función sin cambio): ocultar o mostrar un módulo por app = CM → 🧩 Módulos (admin/modulos.js, cfx_modulo_ocultar; interruptor `oculto` de cfx_modulos_registro). Los filtros que solo tenían los /admin/ de Reservaki, BiciTaller y Billetera ya están en admin/panel-*.js. Detalle: SaaS/docs/CADENA-G216.md.
- G225 2/6 🧹 (sale con G225): núcleo sql/cuentas_borradas.sql → al borrarse la fila de profiles/perfiles o de barberias/talleres/negocios, trigger cfx_cuenta_borrada → cfx_cuenta_borrar(id) limpia las cfx_* de ese id (giftcards, encargos, garantías, fichas, arriendos, ofertas, claves, notas…). Se conservan pagos, cobros, boletas, historial, referidos, legal y soporte. Dominio andando → 'baja' + aviso al CM. Prueba: g225p2.js.
- G225 3/6 (sale con G225): núcleo `CFX_MENU.montar` acepta `ia: false` (menú de un cliente) y `pro: false` (menú de un trabajador); lo que la app esconde en la barra (`hidden`) no sale en el ☰ Más; `ir: '#x'` abre aunque ya se esté en #x. `pruebas/pulido.js` recorre cada cuenta y opción; prueba g225p3.js.
- G226 5/6: `CM.todos()` trae los items por tandas de 1000 (usarla para cargar o respaldar) · `CM.add` junta los toques dobles · `CM.del` devuelve true/false: avisar "borrado" solo con true · `refrescar()` de shared/app.js sin red no saca de la cuenta.
- G225 🎯 Ajuste fino (6.60 · bd 5.08 · núcleo 4.30 · función sin cambio): admin/*: colores de aviso en claro, "6 apps", `cm_puente_secreto` sin choque entre pantallas · `cm_pruebas` con los nombres nuevos de los repos (✅ Confirmar y ↩️ Deshacer fallaban siempre) · `auditar` ya no se puede llamar con una cuenta cualquiera · núcleo: errores.js/humano.js (sesión vencida: renueva y repite una vez), sql/cola.sql `cfx_op_invitado`, sql/permisos.sql (último en sincronizar.py), tareas con tope de 20 s, CFX_VENTA a 320 px. `pruebas/pulido.js` (recorre todo) y `pruebas/intruso.js` (llama a todo como otro negocio). Pruebas g225p1…p5.
- G228 1/6 📐: `pruebas/alineado.js` (medidor de orden, usa el recorrido de pulido.js) · núcleo tema.css "G228 📐" con `--cfx-marca-tx`, `--cfx-mal-tx`, `--cfx-ok-tx`, `--cfx-aviso-tx` (color para LETRA legible) y `--cfx-marca-osc`. Prueba g228p1.js. Detalle: docs/CADENA-G228.md.
- G226 2/6: núcleo SQL: cupones, garantías, gift cards y series en hora de Chile (`(now() at time zone 'America/Santiago')::date`, nunca `current_date`; mes = `date_trunc('month', now(), 'America/Santiago')`) · doble toque en `cfx_pago_pedir` y `cfx_modulo_cupon_usar` · un encargo no se entrega cobrando más que el precio. `pruebas/g226p2.js` (2 conexiones de verdad) e `intruso.js` con fila en todas las tablas.
- G226 🔎 Revisión completa (6.61 · bd 5.09 · núcleo 4.31 · función sin cambio): lo de cada parte está en las líneas "G226 N/6" de este archivo; detalle en centromando/docs/CADENA-G226.md. `uso_latido` acepta "Avisos de descanso" como número (prueba g226p6.js).
- G227 🚀 Velocidad (6.62 · bd 5.10 · núcleo 4.32 · función sin cambio): `/app/`: cabecera y barra están escritas en index.html (si cambian CM.TABS o los íconos, cambiar también ahí) · `CM.cargar` pide lo mío por dueño y aparte lo compartido. `nucleo/adelanto.js` (`window.CFX_PIDE` en el `<head>`: lo que el Inicio pide siempre; si cambia un pedido, cambiarlo ahí) · `nucleo/tarde.js` (pagos, vitrina, respaldo y modulos llegan después: `CFX_TARDE.traer('…')`) · sw.js sin íconos de 512 ni letras que no se usan. Detalle en centromando/docs/CADENA-G227.md.
- G228 🎨 Todo cuadradito (6.63 · bd 5.10 · núcleo 4.33 · base y función sin cambio): solo aspecto, al final de `shared/app.css` y `app/cm.css` ("G228 📐") y de `nucleo/tema.css`. Letra de color → `--cfx-marca-tx`, `--cfx-mal-tx`, `--cfx-ok-tx` (nunca de fondo) · fila de botones y campos = misma altura · botón que se toca ≥ 40 px · montos nunca partidos. Antes de publicar algo visual: `pruebas/alineado.js`. Detalle en centromando/docs/CADENA-G228.md.
- G229 🗂️ Módulos simples (6.64 · bd 5.11 · núcleo 4.34): `admin/modulos.js`: ✏️ nombres de las 3 categorías (`cfx_modulos_categorias_guardar`), y al apagar avisa que quien pagó lo conserva. `nucleo/sql/modulos_venta.sql`: `cfx_modulo_pagado`, `cfx_modulos_pendientes` (lo que un combo trae y hoy está apagado). Prueba g229.js.
- G230 🚀 Módulos y lanzamientos fáciles (6.66 · bd 5.12 · núcleo 4.36 · función sin cambio): `admin/modulos.js`: `TABS`/`MAS`, Lanzar en 3 pasos (`paso1`…`resultado`, `W`), varias apps con `o.otras()` (control.js); estilos `mm-*` en `app/cm.css`. Detalle: docs/CADENA-G230.md.

- 🚪 G231 Portada universal: la primera página para quien no ha entrado viene del núcleo (`nucleo/portada.py` textos por negocio · `portada.css` · `portada-entrada.js`), entre las marcas `CFX portada` del index.html: no editar ahí. `#entrar` (Billetera `#ingresar`) = ingreso directo. Prueba: SaaS/pruebas/portada.js.
  El CM no la lleva: solo retoque visual de su ingreso (fondo y dos columnas en computador).
- 💰 G233 Planes sin módulos (6.69 · bd 5.13 · núcleo 4.39): `admin/modulos.js` `vista()` = vista previa del 🧹 (usa `sugerida`, `precio_nuevo`, `combos` de `cfx_modulos_plan_propuesta`; pide base nueva si no trae `version`) · 💲 Precios: casilla 🛒 A la venta por combo.
- 🛸 G234 Centro de Mando práctico (6.70 · bd 5.14 · núcleo 4.40 · función sin cambio; docs/CADENA-G234.md; prueba g234.js):
  Archivos: `app/anotar.js` (`CM.entender`, `CM.separar`, `CM.anotar`, `CM.guardarAnotado`, `CM.crear`), `m-hoy.js`, `m-pendientes.js`, `m-avisos.js` (CodeFix en Hoy, solo admin), `m-checklist.js` (rutinas), `admin/socio.js` (lo único que ve el socio). Filas iguales en todas partes: `CM.fila` / `CM.tocarFila`.
  Repetir: `datos.rep` [1..7] o `datos.mes`; pasos en `datos.p/ok/det`. La próxima tiene id fijo: `CM.completar` = `rutina_siguiente` (SQL): si cambia una, cambiar la otra.
  Servidor: `handle_new_user` rechaza correo sin invitación; `admin_check`, `edit_check`, `agrega_check` y `preparar_cuenta` = solo admin. `tareas_periodicas`: 08:00 y 20:30 (botón "Pasar a mañana") + avisos por hora. Fuera `limite`, `uso_latido`, `uso_evento`.
  Metas, hábitos y diario viejos siguen en la base y en "Descargar mis datos", sin pantalla.
- G237 📊 (29/12; CM 6.74, sin bd ni núcleo) Falla #10: Resumen → Empresas muestra los MISMOS 4 en las 6 (Cobrado este mes · Cuentas · Pro · Pagos por revisar; `kpis4` en admin/apps.js traduce el nombre de cada base). Prueba g237.js.
- G236 🐞 (29/12; CM 6.73, sin bd ni núcleo) Control → 🧩 Módulos → ⋯ Más salía en columnas de una letra: `separarBotones` (ayuda.js) agrupa de lado los botones hijos directos de `.card`. Lista de botones en filas → dentro de un `div` propio (`mm-elige`). Prueba g236.js.
- 🔔 G235 Avisos, próximamente, temporadas y campañas (6.72 · bd 5.16 · núcleo 4.42 · función sin cambio; docs/CADENA-G235.md; prueba g235.js):
  CM → Control → 🔔 Avisos = `admin/avisos.js` (calendario, novedades, anuncios, tiempos, teléfono) + `admin/temporadas.js` (🎉 Temporadas y 📊 Resultados).
  SQL del núcleo: `avisos.sql` (turno único, próximamente) · `temporadas.sql` (precio y pago automático) · `temporadas_cal.sql` (calendario, push, resultados) · `fechas.sql` (campañas del negocio; pantalla `nucleo/fechas.js`).
