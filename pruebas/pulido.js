// 🎯 G225 3/6 y 4/6 · Pulido: entra con CADA cuenta de las 6 apps, abre cada pestaña y CADA opción del ☰ Más (todas las categorías y Apagados)
// y las páginas públicas, con datos de ejemplo. En cada pantalla revisa: errores de consola o de la base, se sale del ancho, cortado, encimado o tapado
// (auditoria.js + celular.js), letra que no se lee (contraste < 3), pantalla vacía o que se quedó "Cargando", y opciones que no hacen nada.
//   (Revisa solo pantallas; los flujos completos van en g225p3.js.)
// Uso: ANCHO=320 TEMA=dark [MOD=1 = todos los módulos encendidos] node pulido.js despega|reservaki|bicitaller|billetera|estaciona|cm [rol]
//   cm → roles publico, usuario (app personal) y mando (Centro de Mando con las otras 5 apps conectadas: cada sección de Control × cada app + cada fila de su 🧭 Panel)
//   → capturas/pulido/<app>-<ancho>-<tema>-<mod>/ y el informe al final de la salida.
process.env.ANCHO = process.env.ANCHO || '320';
const { execSync } = require('child_process'), fs = require('fs');
const { abrir } = require('./h'), { crear } = require('./sim'), { revisar } = require('./auditoria'), { cortes, ADM, APPS: CEL } = require('./celular');
const ANCHO = process.env.ANCHO, TEMA = process.env.TEMA || 'dark', MOD = !!process.env.MOD, H = process.env.RAIZ || '/home/user';
const EXTRA = process.env.ALINEADO ? require('./alineado').medir : null;  // G228: alineado.js usa este mismo recorrido y mide además si todo calza
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

const encender = async (su, dueno) => {
  await su("update public.cfx_config set valor = valor || '{\"activo\": true}' where clave = 'modulos_venta'");
  if (!MOD) return;
  await su('update public.cfx_modulos_registro set prendido = true');
  await su("insert into public.cfx_modulos_negocio (negocio, modulo, hasta, origen) select $1, clave, now() + interval '60 days', 'regalo' from public.cfx_modulos_registro on conflict do nothing", [dueno]);
};

const APPS = {
  despega: { repo: 'despegapyme', cuentas: async (t) => {
    const r = await CEL.Aplicaciones.cuentas(t), su = t.sim.su, u = (await su("select id from public.profiles where email = 'tienda@x.cl'"))[0].id;
    await encender(su, u);
    await su("insert into public.user_invites (email, nombre, role, negocio_id) values ('equipo@x.cl','Marta Vendedora con Apellido Largo','equipo',$1)", [u]).catch((e) => console.log('equipo', e.message));
    await t.sim.crearUsuario('equipo@x.cl', 'clave123'); await su('update public.profiles set terms_at = now()');
    return r.concat([{ rol: 'equipo', url: '/', email: 'equipo@x.cl', pass: 'clave123' }]);
  }, PAGINAS: { ...CEL.Aplicaciones.PAGINAS, equipo: ['/', '/apps/caja/', '/apps/caja/#productos', '/apps/pedidos/', '/apps/fichas/', '/apps/mensajes/', '/apps/contactos/'] }, antes: CEL.Aplicaciones.antes },
  reservaki: { repo: 'reservaki', cuentas: async (t) => {
    const r = await CEL.barberia.cuentas(t), su = t.sim.su, b = (await su('select id, owner_id from public.barberias limit 1'))[0];
    await encender(su, b.owner_id); await su('update public.profiles set terms_at = now()').catch(() => {});
    return r;
  }, PAGINAS: CEL.barberia.PAGINAS },
  bicitaller: { repo: 'bicitaller', cuentas: async (t) => {
    const su = t.sim.su;
    await t.sim.crearUsuario('taller@x.cl', 'clave123', { rol: 'taller', taller_nombre: 'Taller de Bicicletas Los Hermanos del Sur', nombre: 'Ana María Valenzuela Fuentealba' });
    const a = (await su('select id, owner_id, slug from public.talleres limit 1'))[0]; t.slug = a.slug;
    await su("insert into public.invitaciones (email, nombre, rol, taller_id) values ('ciclista@x.cl','Pepe Ciclista con Nombre Largo','cliente',$1)", [a.id]);
    await t.sim.crearUsuario('ciclista@x.cl', 'clave123');
    await su("insert into public.invitaciones (email, nombre, rol, taller_id) values ('mecanico@x.cl','Maximiliano Contreras','equipo',$1)", [a.id]).then(() => t.sim.crearUsuario('mecanico@x.cl', 'clave123')).catch((x) => console.log('mecanico', x.message));
    await su("update public.perfiles set puesto = 'mecanico' where email = 'mecanico@x.cl'");
    await su('update public.perfiles set terminos_at = now()').catch(() => {});
    await su("update public.talleres set direccion = 'Av. Libertador Bernardo O''Higgins 1234, Santiago', telefono = '+56911111111' where id = $1", [a.id]).catch((x) => console.log(x.message));
    await encender(su, a.owner_id);
    return [{ rol: 'publico', url: null }, { rol: 'negocio', url: '/', email: 'taller@x.cl', pass: 'clave123' }, { rol: 'mecanico', url: '/', email: 'mecanico@x.cl', pass: 'clave123' }, { rol: 'cliente', url: '/', email: 'ciclista@x.cl', pass: 'clave123' }];
  }, PAGINAS: { publico: ['/', '/t/?s=$SLUG', '/t/?s=noexiste', '/r/?t=noexiste', '/d/', '/n/', '/p/?t=noexiste', '/g/?t=noexiste', '/u/?t=noexiste'], negocio: ['/taller/'], mecanico: ['/taller/'], cliente: ['/cliente/'] } },
  billetera: { repo: 'billetera', cuentas: async (t) => {
    const su = t.sim.su; await t.sim.crearUsuario(ADM, 'admin123'); await su('select privado.fijar_admin()');
    const u = await t.sim.crearUsuario('dueno@x.cl', 'clave123'), c = await t.sim.pool.connect();
    await c.query("select set_config('request.jwt.claim.sub', $1, false)", [u.id]); await c.query('select public.aceptar_terminos()');
    const neg = (await c.query("select public.crear_negocio('Almacén y Verdulería Los Tres Hermanos','almacen',true) ->> 'id' as id")).rows[0].id, cl = [];
    for (const [n, a, sal] of [['Maximiliano Alejandro Fuenzalida Undurraga', 'Don Max', 1899990], ['Ana', '', 0], ['Pedro Soto', 'El vecino del 14', 35000]]) await c.query("select public.crear_cliente($1, $2, null, null, 'Paga los viernes', null, '1234', $3, true, true)", [n, a, sal]).catch((e) => console.log('cliente', e.message));
    for (const x of await su('select id, nombre from public.clientes where negocio = $1 order by nombre desc', [neg])) cl.push(x.id);
    await c.query("select public.crear_venta_cuotas(gen_random_uuid(), $1, 'Refrigerador de dos puertas con dispensador', 1250000, 100000, 6, 'mensual', current_date + 20, true)", [cl[1]]).catch((e) => console.log('cuotas', e.message));
    for (const [n, pr, st] of [['Bebida 3 litros retornable', 2990, 3], ['Pan', 1200, null], ['Arriendo de carretilla', 1189990, 0]]) await su('insert into public.productos (negocio, nombre, precio, stock) values ($1,$2,$3,$4)', [neg, n, pr, st]);
    for (const [tp, m, ca, d] of [['ingreso', 1250000, 'Ventas', 'Venta grande del sábado con despacho a domicilio'], ['gasto', 389990, 'Proveedores', null], ['gasto', 4500, 'Bencina y peajes varios', 'Ida a la feria']]) await su("insert into public.caja (id, negocio, tipo, monto, categoria, descripcion) values (gen_random_uuid(),$1,$2,$3,$4,$5)", [neg, tp, m, ca, d]);
    c.release(); await encender(su, neg);  // aquí el negocio de los módulos es la billetera, no la cuenta
    t.cli = cl[0]; t.codigo = (await su('select link_codigo as codigo from public.clientes where id = $1', [cl[0]]).catch(() => [{}]))[0].codigo || 'x';
    return [{ rol: 'publico', url: null }, { rol: 'negocio', url: '/#ingresar', email: 'dueno@x.cl', pass: 'clave123' }];
  }, PAGINAS: { publico: ['/', '/#ingresar', '/#crear', '/c/', '/c/#$CODIGO', '/c/#noexiste1', '/legal/', '/c/?garantia=00000000000000000000aa', '/c/?arriendo=00000000000000000000000000000000'],
    negocio: ['/app/', '/app/#cliente/$CLI', '/app/#anotar', '/app/#anotar/$CLI', '/app/#comprobantes', '/app/#reportes', '/app/#productos', '/app/#pendientes', '/app/#plan', '/app/#cuenta', '/app/#avisos', '/app/#cobranza', '/app/#fijos', '/app/#pagar', '/app/#cierre', '/app/#encargos', '/app/#noexiste'] } },
  estaciona: { repo: 'estacionamiento', cuentas: async (t) => {
    const su = t.sim.su, a = await t.sim.crearUsuario(ADM, 'admin123'), d = await t.sim.crearUsuario('dueno@x.cl', 'clave123'), c = await t.sim.crearUsuario('conductor@x.cl', 'clave123'); await t.sim.crearUsuario('nuevo@x.cl', 'clave123');
    await su("update public.perfiles set acepto_terminos = now(), verificado = true, nombre = 'Maximiliano Fuenzalida Undurraga' where id = $1", [d.id]); await su("update public.perfiles set acepto_terminos = now(), verificado = true, nombre = 'Carla Conductora' where id = $1", [c.id]);
    await su("update public.perfiles set acepto_terminos = now(), nombre = 'Nico Nuevo' where nombre is null or nombre = '' or id in (select id from auth.users where email = 'nuevo@x.cl')"); await su('update public.perfiles set es_admin = true where id = $1', [a.id]);
    const e = []; for (const [ti, h, m, la] of [['Estacionamiento techado con portón eléctrico a pasos del metro', 1500, 89990, -33.44], ['Patio', 800, null, -33.45], ['Subterráneo', null, 1189990, -33.46]]) e.push((await su("insert into public.estacionamientos (dueno, titulo, descripcion, direccion, comuna, lat, lng, precio_hora, precio_dia, precio_mes, techado, camara) values ($1,$2,'Espacio amplio, entrada por el pasaje, preguntar por el conserje.','Av. Libertador Bernardo O''Higgins 1234, depto 56','Santiago',$3,-70.65,$4,$5,$6,true,true) returning id", [d.id, ti, la, h, h && h * 8, m]))[0].id);
    const arr = async (es, mod, est, pag, tot, ini, fin) => (await su("insert into public.arriendos (estacionamiento, dueno, arrendatario, modalidad, estado, pago_estado, cantidad, total, monto_pagar, inicio, fin, patente) values ($1,$2,$3,$4,$5,$6,1,$7,$7,now() + $8::interval,now() + $9::interval,'BBCL23') returning id", [es, d.id, c.id, mod, est, pag, tot, ini, fin]).catch((x) => { console.log('arriendo', x.message); return [{}]; }))[0].id;
    t.r1 = await arr(e[0], 'mes', 'aceptado', 'pagado', 89990, '-10 days', '20 days'); t.r2 = await arr(e[1], 'hora', 'pendiente', 'sin_pago', 800, '1 hour', '2 hours'); await arr(e[1], 'hora', 'finalizado', 'pagado', 1600, '-2 days', '-46 hours');
    const cv = (await su('insert into public.conversaciones (a, b) values (least($1::uuid,$2::uuid), greatest($1::uuid,$2::uuid)) returning id', [d.id, c.id]))[0].id; await su("insert into public.mensajes (conv, autor, texto) values ($1,$2,'Hola, ¿el portón se abre con control o hay que llamar al conserje al llegar?'),($1,$3,'Con control')", [cv, c.id, d.id]);
    await su("insert into public.patentes (usuario, patente, alias) values ($1,'BBCL23','Auto de la familia')", [c.id]).catch((x) => console.log('patente', x.message));
    t.est = e[0]; t.conv = cv; t.dueno = d.id; await encender(su, d.id); if (MOD) await su("insert into public.cfx_modulos_negocio (negocio, modulo, hasta, origen) select $1, clave, now() + interval '60 days', 'regalo' from public.cfx_modulos_registro on conflict do nothing", [c.id]);
    const L = { url: '/#/mas', tab: 'button[data-t=in]', pass: 'clave123' };
    return [{ rol: 'publico', url: null }, { rol: 'dueno', email: 'dueno@x.cl', ...L }, { rol: 'conductor', email: 'conductor@x.cl', ...L }, { rol: 'nuevo', email: 'nuevo@x.cl', ...L }];
  }, PAGINAS: { publico: ['/', '/#/e/$EST', '/#/publicar', '/#/reservas', '/#/premium', '/#/legal', '/#/e/00000000-0000-0000-0000-000000000000'],
    dueno: ['/', '/#/e/$EST', '/#/editar/$EST', '/#/r/$R1', '/#/r/$R2', '/#/reservas/revisar', '/#/reservas/mias', '/#/chat/$CONV', '/#/verificar', '/#/premium', '/#/avisos', '/#/mas/estacionamientos', '/#/mas/cuenta', '/#/mas/perfil', '/#/admin'],
    conductor: ['/', '/#/e/$EST', '/#/r/$R1', '/#/r/$R2', '/#/reservas/mias', '/#/u/$DUENO', '/#/chat/$CONV', '/#/mas/favoritos'], nuevo: ['/', '/#/e/$EST', '/#/publicar', '/#/reservas', '/#/chat', '/#/verificar'] } },
  cm: { repo: 'centromando', cuentas: async (t) => {
    await CEL.saas.cuentas(t); await t.sim.su("update public.profiles set nombre = 'Ana María' where email = 'socio@x.cl'").catch(() => {});
    return [{ rol: 'publico', url: null }, { rol: 'usuario', url: '/', email: 'socio@x.cl', pass: 'clave123' }, { rol: 'mando', url: '/', email: ADM, pass: 'admin123' }];
  }, PAGINAS: { publico: ['/'], usuario: CEL.saas.PAGINAS.usuario, mando: CEL.saas.PAGINAS.admin } },
};

// 🛸 CM con las otras 5 apps de verdad detrás (cada una con su base y sus datos de ejemplo). Devuelve las simulaciones para cerrarlas.
const CONECTA = { aplicaciones: ['despega', 'gilsamacgappycibcqhq'], barberia: ['reservaki', 'gxlabxuttnxvzkucckef'], bicitaller: ['bicitaller', 'iwvjthcmufirbnotgixi'], billetera: ['billetera', 'zbgfvxsqajtixjzxoxeu'], estaciona: ['estaciona', 'wphxtspicejywwzlbuux'] };
const RAIZ_REPO = (r) => H + '/' + r.toLowerCase();
async function conectar5(t, ctx, marca) {
  const sims = {};
  await ctx.route(/raw\.githubusercontent\.com\/CodeFixService\//, (r) => {
    const [, , repo, , ...ruta] = new URL(r.request().url()).pathname.split('/'), f = RAIZ_REPO(repo) + '/' + ruta.join('/');
    if (fs.existsSync(f)) return r.fulfill({ status: 200, body: fs.readFileSync(f) }); t.errores.push('[404 github] ' + r.request().url()); return r.fulfill({ status: 404, body: '' });
  });
  await Promise.all(Object.entries(CONECTA).map(async ([id, [app, ref]]) => {
    const db = 'pulcm_' + app + '_' + marca; await new Promise((ok, mal) => require('child_process').execFile(__dirname + '/base.sh', [H + '/' + APPS[app].repo, db], (e) => (e ? mal(e) : ok())));
    const s = crear({ db, funciones: { enviar: () => ({ ok: true, version: '9', servicio: true }) }, log: (m) => t.errores.push('[' + app + '] ' + m) });
    await APPS[app].cuentas({ sim: s }); await s.crearUsuario(ADM, 'admin123').catch(() => {}); await s.su('update public.profiles set terms_at = now()').catch(() => {});
    await s.conectar(ctx, new RegExp('https://' + ref + '\\.supabase\\.co/')); sims[id] = s;
  }));
  return sims;
}
const entrarApps = (p) => p.evaluate(async (adm) => { const M = window.MisApps, mal = []; await M.preparar(); for (const a of M.APPS) { if (a.propia) continue; const c = M.cliente(a); if (!c) { mal.push(a.id + ': sin cliente'); continue; } const r = await c.auth.signInWithPassword({ email: adm, password: 'admin123' }); if (r.error) mal.push(a.id + ': ' + r.error.message); } return mal; }, ADM);

// Letra que no se lee (contraste < 3 sobre un fondo liso), pantalla que se quedó cargando.
const letra = (p, donde) => p.evaluate((donde) => {
  const out = [], C = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const rgb = (c) => { C.clearRect(0, 0, 1, 1); C.fillStyle = '#000'; C.fillStyle = c; C.fillRect(0, 0, 1, 1); const d = C.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const lum = (c) => { const f = c.slice(0, 3).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2]; };
  const sobre = (a, b) => a.slice(0, 3).map((v, i) => v * a[3] + b[i] * (1 - a[3])).concat(1);
  const hoja = [...document.querySelectorAll('dialog[open], .cfx-hoja-m')].pop(), raiz = hoja || document.body, w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT), ya = new Set();
  while (w.nextNode()) {
    const e = w.currentNode.parentElement, tx = w.currentNode.textContent.trim(); if (tx.length < 2 || ya.has(e) || e.closest('.cfx-oc,[hidden],script,style,option,svg,:disabled,[aria-disabled=true]')) continue; ya.add(e);
    const r = e.getBoundingClientRect(), s = getComputedStyle(e); if (r.width < 3 || r.height < 3 || s.visibility === 'hidden') continue;
    let op = 1, capas = [], liso = true;
    for (let x = e; x; x = x.parentElement) { const q = getComputedStyle(x); op *= +q.opacity; if (q.backgroundImage !== 'none' || q.webkitTextFillColor === 'rgba(0, 0, 0, 0)') { liso = false; break; } const b = rgb(q.backgroundColor); if (b[3] > 0) { capas.push(b); if (b[3] > 0.98) break; } }
    if (!liso || op < 0.5) continue;
    let f = [255, 255, 255, 1]; for (const b of capas.reverse()) f = sobre(b, f);
    const t = sobre(rgb(s.color), f), a = lum(t), b = lum(f), c = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    if (c < 3) out.push(['medio', donde + ': casi no se lee (' + c.toFixed(1) + '): "' + tx.slice(0, 40) + '"']);
  }
  const zona = (raiz.querySelector('.cfx-hm-zona') || raiz).innerText.trim();
  if (hoja && zona.length < 4 && !hoja.querySelector('.cfx-hm-zona input,.cfx-hm-zona img,.cfx-hm-zona canvas,.cfx-hm-zona iframe')) out.push(['grave', donde + ': hoja vacía']);
  const car = zona.match(/(^|\n)\s*(Cargando[^\n]{0,30}|Espera[^\n]{0,20}…)\s*(\n|$)/); if (car) out.push(['grave', donde + ': se quedó en "' + car[2].trim() + '"']);
  const raro = zona.match(/[^\n]{0,20}(undefined|\bNaN\b|\[object|Invalid Date|\bnull\b)[^\n]{0,20}/); if (raro) out.push(['grave', donde + ': texto raro "' + raro[0].trim() + '"']);
  return out;
}, donde);

const FILAS = '.cfx-aj-w .cfx-aj > .cfx-fila', [PN, PT] = (process.env.PARTE || '1/1').split('/').map(Number);  // PARTE=2/3 → reparte las opciones entre procesos
if (require.main !== module) module.exports = { APPS }; else (async () => {
  const app = process.argv[2], solo = process.argv[3], A = APPS[app], db = ['pul', app, ANCHO, TEMA, MOD ? 'm' : 'f', solo || '', PN].join('_');
  execSync(__dirname + '/base.sh ' + H + '/' + A.repo + ' ' + db, { stdio: 'ignore' });
  const t = await abrir(H + '/' + A.repo, db, { dialogosApp: true }), dir = __dirname + '/capturas/pulido/' + [app, ANCHO, TEMA, MOD ? 'mod' : 'free'].join('-'); fs.mkdirSync(dir, { recursive: true });
  const informe = [], vistos = new Set();
  const cuentas = await A.cuentas(t);
  for (const c of cuentas) {
    if (c.rol === 'admin' || (solo && c.rol !== solo)) continue;
    const { ctx, page: p } = await t.nuevo(); if (A.antes) await A.antes(ctx); await p.emulateMedia({ colorScheme: TEMA });
    let n = 0, e0 = t.errores.length, nativo = 0; p.on('dialog', () => { nativo++; });
    const mirar = async (donde) => {
      // La hoja de abajo se queda; solo se cierran los avisos de una vez (notificaciones, bienvenida).
      const conHoja = await p.locator('dialog[open], .cfx-hoja-m, .velo, #modal:not([hidden])').count();  // lo de atrás de una hoja no cuenta
      const h = [...await letra(p, donde), ...await revisar(p, donde).catch((e) => [['grave', donde + ': ' + e.message]]), ...await cortes(p, donde)].filter((x) => x[0] !== 'bajo' && !/Ordenar categorías|flotante "Asistente IA/.test(x[1]) && !(conHoja && /tapado por|encimados/.test(x[1])));
      if (!(await t.anchoOk(p))) h.push(['grave', donde + ': se sale del ancho (' + await p.evaluate(() => document.documentElement.scrollWidth) + ' px)']);
      if (EXTRA) for (const x of await EXTRA(p).catch((e) => [['medidor', '', e.message.split('\n')[0]]])) console.log('@@' + JSON.stringify([c.rol + ' ' + donde, ...x]));
      await p.evaluate(() => { scrollTo(0, 0); document.querySelectorAll('.cfx-hm-zona').forEach((z) => { z.scrollTop = 0; }); });
      await p.screenshot({ path: dir + '/' + c.rol + '-' + PN + String(++n).padStart(3, '0') + '-' + donde.replace(/[^\p{L}\p{N}]+/gu, '_').slice(-48) + '.png' });
      for (const e of [...new Set(t.errores.slice(e0))]) if (!/TUNNEL|ERR_NAME|ERR_INTERNET|ERR_CONNECTION/.test(e)) h.push(['ERROR', donde + ': ' + e.slice(0, 260)]);
      if (nativo) h.push(['grave', donde + ': ventana del navegador (alert/confirm)']); nativo = 0; e0 = t.errores.length;
      for (const [nv, tx] of h) { const k = c.rol + tx.replace(/^[^:]*:/, ''); if (vistos.has(k)) continue; vistos.add(k); informe.push('  ' + nv + ' · ' + c.rol + ' · ' + tx); console.log(informe[informe.length - 1]); }
    };
    try {
      if (c.url) { await p.goto(t.base + c.url); await p.waitForTimeout(1200); if (c.tab) { await p.click(c.tab); await p.waitForTimeout(300); } await p.fill('input[type=email]:visible', c.email); await p.fill('input[type=password]:visible', c.pass); await p.press('input[type=password]:visible', 'Enter'); await p.waitForTimeout(3500); await t.sinModales(p); }
      const PG = A.PAGINAS[c.rol].map((x) => x.replace('$SLUG', t.slug).replace('$CLI', t.cli).replace('$CODIGO', t.codigo).replace('$EST', t.est).replace('$R1', t.r1).replace('$R2', t.r2).replace('$CONV', t.conv).replace('$DUENO', t.dueno));
      if (c.rol === 'mando') { t.sims = await conectar5(t, ctx, ANCHO + TEMA + PN); await p.goto(t.base + '/admin/#apps'); await p.waitForTimeout(2500); const mal = await entrarApps(p); if (mal.length) informe.push('  AVISO · sin conectar: ' + mal.join(' · ')); }
      for (const pg of PG) {
        if (pg !== PG[0] && PG.indexOf(pg) % PT !== PN - 1) continue;
        await p.goto('about:blank'); await p.goto(t.base + pg); await p.waitForTimeout(2200); await t.sinModales(p); await mirar(pg);
        if (c.rol === 'mando' || pg !== PG[0] || !c.url) { continue; }
        const TAB = 'nav.cfx-barra > :not(.cfx-menu):not(.cfx-mas), nav.tabs:not(.sub):not(.cfx-barra) > *', nt = await p.locator(TAB).count();
        for (let i = 0; i < nt; i++) {
          const ir = async () => { await p.goto('about:blank'); await p.goto(t.base + pg); await p.waitForTimeout(1800); await t.sinModales(p); await p.locator(TAB).nth(i).evaluate((x) => x.click()); await p.waitForTimeout(1600); await t.sinModales(p); };
          await ir(); const tab = ((await p.locator(TAB).nth(i).textContent().catch(() => '')) || 'b' + i).trim().replace(/[^\p{L}]+/gu, ''); await mirar(pg + '›' + tab);
          const cuantas = await p.locator(FILAS).evaluateAll((L) => (L.some((x) => x.offsetParent && x.closest('.cfx-aj-w').getClientRects().length) ? L.length : 0)); if (!cuantas) continue;
          for (let j = 0; j < cuantas; j++) {
            if (j % PT !== PN - 1) continue;
            if (await p.locator(FILAS).count() !== cuantas) { await ir(); }
            const f = p.locator(FILAS).nth(j); const nom = await f.evaluate((x) => (x.querySelector('.cfx-fila-t b') || x).textContent.trim()).catch(() => '');
            if (!nom || /cerrar sesi|salir|eliminar mi cuenta/i.test(nom)) continue;
            const huella = () => p.evaluate(() => [location.href, document.querySelectorAll('.cfx-hoja-m').length, document.querySelectorAll('dialog[open]').length, document.body.innerText.length].join('|')).catch(() => 'nav');
            const a = await huella(); let popup = 0; const oy = () => { popup++; }; ctx.on('page', oy);
            await f.evaluate((x) => x.click()); await p.waitForTimeout(1600); const b = await huella();
            if (a === b && !popup) informe.push('  grave · ' + c.rol + ' · ' + tab + '›' + nom + ': no hace nada al tocar');
            await mirar(tab + '›' + nom); ctx.off('page', oy); for (const x of ctx.pages()) if (x !== p) await x.close();
            const hojas = await p.locator('.cfx-hoja-m, dialog[open]').count();
            if (new URL(p.url()).href.split('#')[0] !== new URL(t.base + pg).href.split('#')[0] || !hojas) { await ir(); continue; }
            for (let k = 0; k < 4 && await p.locator('.cfx-hoja-m .cfx-hm-x').count(); k++) { await p.locator('.cfx-hoja-m .cfx-hm-x').last().evaluate((x) => x.click()); await p.waitForTimeout(350); }
            await t.sinModales(p);
            if (await p.locator('.cfx-hoja-m, dialog[open]').count()) await ir();
          }
        }
      }
      if (c.rol === 'mando') {
        const cerrarHojas = async () => { for (let k = 0; k < 4 && await p.locator('.cfx-hoja-m .cfx-hm-x').count(); k++) { await p.locator('.cfx-hoja-m .cfx-hm-x').last().evaluate((x) => x.click()); await p.waitForTimeout(300); } await t.sinModales(p); };
        const ctl = async (id, k) => { await p.evaluate(([a, b]) => ControlApps.ir(a, b), [id, k]); await p.waitForTimeout(1500); await t.sinModales(p); };
        await p.goto('about:blank'); await p.goto(t.base + '/admin/#control'); await p.waitForTimeout(2500); await t.sinModales(p);
        const secc = await p.locator('[data-s]').evaluateAll((L) => L.map((x) => [x.dataset.s, x.textContent.trim()])); let nn = 0;
        for (const id of ['cm', ...Object.keys(CONECTA)]) for (const [k, nom] of secc) {
          if (nn++ % PT !== PN - 1) continue;
          await ctl(id, k); await mirar(id + '›' + nom);
          if (k !== 'panel') continue;
          const cu = await p.locator('#ctlCuerpo .cfx-aj .cfx-fila').count();
          for (let j = 0; j < cu; j++) {
            const f = p.locator('#ctlCuerpo .cfx-aj .cfx-fila').nth(j); if (!await f.count()) { await ctl(id, k); }
            const fn = await f.evaluate((x) => (x.querySelector('.cfx-fila-t b') || x).textContent.trim()).catch(() => ''); if (!fn) continue;
            await f.evaluate((x) => x.click()); await p.waitForTimeout(1500); await mirar(id + '›Panel›' + fn);
            for (const x of ctx.pages()) if (x !== p) await x.close(); await cerrarHojas(); if (!/admin\//.test(p.url())) { await p.goto(t.base + '/admin/#control'); await p.waitForTimeout(2000); await ctl(id, k); }
          }
        }
        for (const x of Object.values(t.sims)) await x.cerrar().catch(() => {});
      }
    } catch (e) { informe.push('  FALLA · ' + c.rol + ' · ' + e.message.split('\n').slice(0, 2).join(' ')); await p.screenshot({ path: dir + '/' + c.rol + '-error.png' }).catch(() => {}); }
    informe.push(app + ' ' + c.rol + ': ' + n + ' pantallas'); await ctx.close();
  }
  await t.cerrar();
  fs.writeFileSync(dir + '/informe-' + (solo || 'todos') + PN + '.txt', informe.join('\n') + '\n'); console.log('=== ' + dir + '\n' + informe.join('\n')); process.exit(0);
})();
