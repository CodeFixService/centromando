// G213 4/6 · 🪶 CM /admin/ a pedido + Despega apps/admin/ solo desvía. FALLA con lo viejo. Usa base local y navegador (320 px).
//   1) /admin/ al abrir baja solo apps.js, admin.js y dinero.js; cada pestaña y cada sección de Control baja lo suyo al tocarla, se ve, y no lo baja 2 veces;
//      el 🧭 Panel de Despega baja panel.js + panel-despega.js (no los de las otras apps);
//   2) sin red: avisa con 🔄 Reintentar y el toque siguiente abre (pestaña y sección de Control) · cambiar de sección mientras baja no pinta encima;
//   3) Despega apps/admin/: 0 archivos aparte del HTML y llega al CM (Workers, prueba local y dominio propio de CodeFix).
// Uso: node g213p4.js   (G213_REPOS=/otra/copia/ → contra otra copia de los repos)
const fs = require('fs'), { execSync } = require('child_process');
const { abrir } = require('./h'), { crear } = require('./sim');
let f = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) f++; };
const H = process.env.G213_REPOS || '/home/user/';
process.env.ANCHO = '320';
const RP = { centromando: H + 'centromando', despegapyme: H + 'despegapyme', reservaki: '/home/user/reservaki', billetera: '/home/user/billetera', bicitaller: '/home/user/bicitaller', estacionamiento: '/home/user/estacionamiento' };
(async () => {
  execSync(__dirname + '/base.sh ' + H + 'centromando g213p4_cm', { stdio: 'ignore' }); execSync(__dirname + '/base.sh ' + H + 'despegapyme g213p4_apl', { stdio: 'ignore' });
  const t = await abrir(H + 'centromando', 'g213p4_cm'), ap = crear({ db: 'g213p4_apl', funciones: { enviar: () => ({ ok: true }) }, log: (m) => t.errores.push(m) });
  const p = t.page, js = [];
  // El correo del administrador es el de la base (no se escribe aquí).
  const ADM = /ADMIN_EMAIL[^'"]*['"]([^'"]+@[^'"]+)['"]/.exec(fs.readFileSync(H + 'centromando/shared/config.js', 'utf8'));
  const correo = ADM ? ADM[1] : (/['"]([\w.+-]+@gmail\.com)['"]/.exec(fs.readFileSync(H + 'centromando/supabase/instalar.sql', 'utf8')) || [])[1];
  p.on('request', (x) => { const m = /\/(?:admin|shared)\/([\w-]+)\.js/.exec(x.url()); if (m && (/\/admin\//.test(x.url()) || /^(comprobante|impresora)$/.test(m[1]))) js.push(m[1]); });
  const nuevos = async (hacer, ms) => { const n = js.length; await hacer(); await p.waitForTimeout(ms || 1500); await t.sinModales(); return js.slice(n).sort().join(' '); };
  const texto = (s) => p.evaluate((x) => { const e = document.querySelector(x); return e ? e.innerText.trim() : ''; }, s);
  const mal = [], debe = (que, tiene, quiere) => { if (tiene !== quiere) mal.push(que + ': bajó [' + tiene + '] en vez de [' + quiere + ']'); };
  const tab = (v) => () => p.evaluate((x) => document.querySelector('nav.tabs button[data-v="' + x + '"]').click(), v), sec = (s) => () => p.evaluate((x) => document.querySelector('#v-control [data-s="' + x + '"]').click(), s);
  try {
    await t.ctx.route(/raw\.githubusercontent\.com\/CodeFixService\//, (r) => { const [, , repo, , ...ruta] = new URL(r.request().url()).pathname.split('/'), fi = (RP[repo] || '') + '/' + ruta.join('/');
      return fs.existsSync(fi) ? r.fulfill({ status: 200, body: fs.readFileSync(fi) }) : r.fulfill({ status: 404, body: '' }); });
    await ap.conectar(t.ctx, /https:\/\/gilsamacgappycibcqhq\.supabase\.co\//);
    await t.sim.crearUsuario(correo, 'admin123').catch(() => {}); await ap.crearUsuario(correo, 'admin123').catch(() => {});
    await t.sim.su('update public.profiles set terms_at = now()').catch(() => {}); await ap.su('update public.profiles set terms_at = now()').catch(() => {});
    await p.goto(t.base + '/'); await p.fill('input[type=email]', correo); await p.fill('input[type=password]', 'admin123'); await p.press('input[type=password]', 'Enter');
    await p.waitForURL(/admin/); await p.waitForTimeout(3500); await t.sinModales();
    // ---------- 1 ----------
    debe('al abrir', [...new Set(js)].sort().join(' '), 'admin apps dinero');
    if (!/Dinero/.test(await texto('#rDin')) || /Cargando|Revisando/.test(await texto('#rDin'))) mal.push('💰 Dinero no se pintó');
    debe('Pagos', await nuevos(tab('pagos'), 2500), 'comprobante impresora pagos'); if ((await texto('#v-pagos')).length < 60) mal.push('Pagos vacío');
    debe('Analítica', await nuevos(tab('analitica')), 'analitica'); if ((await texto('#v-analitica')).length < 40) mal.push('Analítica vacía');
    debe('Control', await nuevos(tab('control'), 2500), 'control'); if (!(await p.locator('#ctlCuerpo').count())) mal.push('Control vacío');
    for (const [s, a] of [['modulos', 'modulos'], ['anuncios', 'anuncios'], ['optimizar', 'optimizar'], ['cupones', ''], ['modulos', '']]) {
      debe('Control → ' + s, await nuevos(sec(s)), a); const x = await texto('#ctlCuerpo'); if (x.length < 30 || /^Cargando…$/.test(x)) mal.push('Control → ' + s + ' vacío');
    }
    await nuevos(tab('apps'), 2500); const card = p.locator('[data-app=aplicaciones]');
    await card.locator('[data-a=con]').click(); await p.waitForTimeout(400); await p.fill('dialog #ce', correo); await p.fill('dialog #cp', 'admin123'); await p.click('dialog #cok'); await p.waitForTimeout(2500);
    debe('🧭 Panel de Despega', await nuevos(() => card.locator('[data-a=panel]').click(), 3000), 'panel panel-despega');
    if (!(await p.locator('#ctlCuerpo .cfx-aj [data-k=negocios]').count())) mal.push('🧭 Panel no se pintó');
    ok(!mal.length, '🪶 /admin/ abre con 3 archivos suyos (antes 18) y cada pantalla baja lo propio una sola vez' + (mal.length ? ' · ' + mal.slice(0, 4).join(' | ') : ''));

    // ---------- 2 ----------
    const q = {}; let cortar = true;
    await p.route(/\/admin\/(mensajes|optimizar)\.js/, (x) => (cortar ? x.abort() : x.continue()));
    await p.reload(); await p.waitForTimeout(3000); await t.sinModales();
    await tab('mensajes')(); await p.waitForTimeout(900); q.avisa = /Revisa tu conexión/.test(await texto('#v-mensajes'));
    await tab('control')(); await p.waitForTimeout(2500); await t.sinModales(); await sec('optimizar')(); await p.waitForTimeout(1200); q.avisa2 = /Revisa tu conexión/.test(await texto('#ctlCuerpo'));
    cortar = false;
    await p.evaluate(() => document.querySelector('#ctlCuerpo button').click()); await p.waitForTimeout(1500); q.abre2 = (await texto('#ctlCuerpo')).length > 60 && !/Revisa tu conexión/.test(await texto('#ctlCuerpo'));
    await tab('mensajes')(); await p.waitForTimeout(2500); q.abre = (await texto('#v-mensajes')).length > 30 && !/Revisa tu conexión/.test(await texto('#v-mensajes'));
    // Sección lenta: me cambio antes de que llegue → manda la última que toqué.
    await p.route(/\/admin\/anuncios\.js/, async (x) => { await new Promise((k) => setTimeout(k, 2500)); await x.continue().catch(() => {}); });
    await tab('control')(); await p.waitForTimeout(1500); await sec('anuncios')(); await p.waitForTimeout(700); await sec('optimizar')(); await p.waitForTimeout(1000);
    const antes = await texto('#ctlCuerpo'); await p.waitForTimeout(3000); q.encima = antes.length > 60 && antes === await texto('#ctlCuerpo');
    const errs = t.errores.filter((e) => !/favicon|404|net::|ERR_FAILED/.test(e)); if (errs.length) q.errores = errs.slice(0, 3);
    ok(q.avisa && q.avisa2 && q.abre && q.abre2 && q.encima && !errs.length, '📴 sin red avisa y 🔄 Reintentar abre · cambiar de sección a medio bajar no pinta encima · sin errores' + (q.avisa && q.avisa2 && q.abre && q.abre2 && q.encima && !errs.length ? '' : ' · ' + JSON.stringify(q)));
  } catch (e) { ok(false, e.message.split('\n')[0] + (mal.length ? ' · ' + mal.slice(0, 3).join(' | ') : '')); }

  // ---------- 3 ----------
  const html = fs.readFileSync(H + 'despegapyme/apps/admin/index.html', 'utf8'), r3 = [];
  for (const [de, sitio, a] of [['https://despegapyme.codefixservice.workers.dev', null, 'https://centromando.codefixservice.workers.dev/admin/'], ['http://localhost:9', null, 'https://centromando.codefixservice.workers.dev/admin/'],
    ['https://despega.ejemplo.cl', { activo: true, dominio: 'ejemplo.cl' }, 'https://cm.ejemplo.cl/admin/']]) {
    const c = await t.browser.newContext({ serviceWorkers: 'block' }), x = await c.newPage(), pide = [];
    if (sitio) await x.addInitScript((s) => { try { localStorage.setItem('cfx:sitio', s); } catch (e) { /* nada */ } }, JSON.stringify(sitio));
    await c.route('**/*', (r) => { const u = r.request().url(); if (!/favicon/.test(u)) pide.push(u); return u === de + '/apps/admin/' ? r.fulfill({ status: 200, contentType: 'text/html', body: html }) : /\/admin\/$/.test(u) ? r.fulfill({ status: 200, contentType: 'text/html', body: 'CM' }) : r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }); });
    await x.goto(de + '/apps/admin/').catch(() => {}); await x.waitForTimeout(500);
    if (pide.length !== 2 || x.url() !== a) r3.push(de + ' pidió ' + pide.length + ' y quedó en ' + x.url());
    await c.close();
  }
  ok(!r3.length, '↪️ Despega apps/admin/ desvía al CM sin bajar nada más (antes 24 archivos), también con dominio propio' + (r3.length ? ' · ' + r3.join(' | ') : ''));
  await t.cerrar(); if (ap.cerrar) await ap.cerrar();
  console.log(f ? '✗ ' + f + ' fallas' : 'TODO OK'); process.exit(f ? 1 : 0);
})().catch((e) => { console.log('✗ ' + (e.stack || e)); process.exit(1); });
