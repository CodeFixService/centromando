// G217 2/6 · Decisiones: 🚲 BiciTaller sin 🔁 suscripciones a la vista · 📒 Billetera /admin/ desvía al CM. 3 verificaciones (320 px, oscuro), todas FALLAN con lo viejo:
//   1) billetera/admin/index.html solo desvía (1 archivo) al CM, también con dominio propio, y los avisos #pagos / #soporte/… caen en su pestaña;
//   2) Billetera de verdad: el admin que entra llega al CM; el 🤝 socio (el CM no lo deja entrar) llega a admin/socio/ y trabaja ahí;
//   3) BiciTaller: 🔁 oculta de fábrica; el taller nuevo no la ve; quien ya la usa la ve, y su cobro automático corre igual; re-instalar no pisa lo que se eligió en el CM.
// Uso: node g217p2.js
const { execSync } = require('child_process'), fs = require('fs');
const { abrir } = require('./h');
let fallas = 0; const ok = (c, m) => { if (!c) fallas++; console.log((c ? '✓ ' : '✗ ') + m); };
const H = '/home/user/', CMW = 'https://centromando.codefixservice.workers.dev/admin/', ADM = (fs.readFileSync(__dirname + '/g34_panel2.js', 'utf8').match(/ADM = '([^']+)'/) || [])[1];
process.env.ANCHO = '320';
const reales = (t) => t.errores.filter((e) => !/Failed to load resource|net::ERR_|favicon/.test(e));
const base = (r, d) => execSync(__dirname + '/base.sh ' + H + r + ' ' + d, { stdio: 'ignore' });
(async () => {
  base('billetera', 'g217p2_emp'); base('bicitaller', 'g217p2_tal');
  const t = await abrir(H + 'billetera', 'g217p2_emp');
  try {
    // ---------- 1 ----------
    const html = fs.readFileSync(H + 'billetera/admin/index.html', 'utf8'), mal = [];
    for (const [de, sitio, a] of [['https://billetera.codefixservice.workers.dev/admin/', null, CMW], ['http://localhost:9/admin/#negocios/abc', null, CMW + '#apps'],
      ['https://billetera.codefixservice.workers.dev/admin/#pagos', null, CMW + '#pagos'], ['https://billetera.codefixservice.workers.dev/admin/#soporte/abc', null, CMW + '#mensajes'],
      ['https://billetera.ejemplo.cl/admin/', { activo: true, dominio: 'ejemplo.cl' }, 'https://cm.ejemplo.cl/admin/']]) {
      const c = await t.browser.newContext({ serviceWorkers: 'block' }), x = await c.newPage(), pide = [];
      if (sitio) await x.addInitScript((s) => { try { localStorage.setItem('cfx:sitio', s); } catch (e) { /* nada */ } }, JSON.stringify(sitio));
      await c.route('**/*', (r) => { const u = r.request().url(); if (!/favicon/.test(u)) pide.push(u); return r.fulfill(u === de.split('#')[0] ? { status: 200, contentType: 'text/html', body: html } : /\/admin\/$/.test(u) ? { status: 200, contentType: 'text/html', body: 'CM' } : { status: 200, contentType: 'application/javascript', body: '' }); });
      await x.goto(de).catch(() => {}); await x.waitForTimeout(500);
      if (pide.length !== 2 || x.url() !== a) mal.push(de + ' pidió ' + pide.length + ' y quedó en ' + x.url());
      await c.close();
    }
    ok(!mal.length, '1) /admin/ desvía al CM sin bajar nada más' + (mal.length ? ' · ' + mal.join(' | ') : ''));

    // ---------- 2 ----------
    await t.sim.crearUsuario(ADM, 'admin123'); await t.sim.su('select privado.fijar_admin()');
    await t.sim.su("insert into public.cfx_socios (email, nombre) values ('socio@x.cl', 'Socio Uno')"); await t.sim.crearUsuario('socio@x.cl', 'clave123');
    const entra = async (correo, clave) => {
      const { ctx, page: p } = await t.nuevo(); await p.emulateMedia({ colorScheme: 'dark' });
      await ctx.route(/centromando\.codefixservice\.workers\.dev/, (r) => r.fulfill({ status: 200, contentType: 'text/html', body: 'CM' }));
      await p.goto(t.base + '/#ingresar'); await p.waitForTimeout(1500);
      await p.fill('input[type=email]:visible', correo); await p.fill('input[type=password]:visible', clave); await p.press('input[type=password]:visible', 'Enter'); await p.waitForTimeout(6000);
      const r = { url: p.url(), texto: (await p.textContent('body')).replace(/\s+/g, ' '), ancho: await p.evaluate(() => document.documentElement.scrollWidth) };
      if (/socio/.test(r.url)) { await p.goto(t.base + '/admin/socio/#negocios'); await p.waitForTimeout(2500); r.neg = p.url(); r.lista = await p.innerText('#vista'); await p.screenshot({ path: __dirname + '/capturas/g217p2-socio.png' }); }
      await ctx.close(); return r;
    };
    const a = await entra(ADM, 'admin123'), s = await entra('socio@x.cl', 'clave123'), e2 = reales(t);
    ok(a.url === CMW && s.url.startsWith(t.base + '/admin/socio/') && /SOCIO/.test(s.texto) && s.ancho <= 320 && s.neg === t.base + '/admin/socio/#negocios' && /billetera/i.test(s.lista) && !e2.length,
      '2) admin → ' + a.url + ' · socio → ' + s.url.replace(t.base, '') + ' ' + /SOCIO/.test(s.texto) + ' ancho ' + s.ancho + ' ' + e2.slice(0, 3).join(' | '));
  } catch (e) { ok(false, 'Billetera: ' + e.message.split('\n')[0]); }
  await t.cerrar();

  // ---------- 3 ----------
  const b = await abrir(H + 'bicitaller', 'g217p2_tal'), su = b.sim.su, p = b.page;
  try {
    const oculto = async () => (await su("select oculto from public.cfx_modulos_registro where clave = 'suscripciones'"))[0].oculto;
    const fabrica = await oculto(), linea = (fs.readFileSync(H + 'bicitaller/supabase/instalar.sql', 'utf8').match(/^do \$\$ begin perform public\.cfx_modulos_ocultos_fabrica.*$/m) || ['select 1'])[0];
    await su("update public.cfx_modulos_registro set oculto = false where clave = 'suscripciones'"); await su(linea); const pisa = await oculto();
    await su("update public.cfx_modulos_registro set oculto = null where clave = 'suscripciones'"); await su(linea);
    for (const [c, n] of [['usa@x.cl', 'Bici Usa'], ['nuevo@x.cl', 'Bici Nueva']]) await b.sim.crearUsuario(c, 'clave123', { rol: 'taller', taller_nombre: n, nombre: 'Ana' });
    await su('update public.perfiles set terminos_at = now()').catch(() => {});
    await su("update public.cfx_modulos_registro set prendido = true, estado = 'activo'"); await su(`update public.cfx_config set valor = valor || '{"activo": true}' where clave = 'modulos_venta'`);
    // "usa" la tenía de antes: su derecho vigente y una compra recurrente que toca hoy
    await su("insert into public.cfx_modulos_negocio (negocio, modulo, hasta, origen) select public.cfx_negocio_cuenta(id), 'suscripciones', now() + interval '30 days', 'pago' from auth.users where email = 'usa@x.cl'");
    const g = (await su("select public.cfx_recurrente_guardar($1::jsonb) as r from (select set_config('request.jwt.claim.sub', (select id::text from auth.users where email = 'usa@x.cl'), true)) x", [JSON.stringify({ nombre: 'Pepe', whatsapp: '912345678', items: [{ nombre: 'Mantención', precio: 30000, cant: 1 }], cada: 30, aviso: 1 })]))[0].r;
    await su("update public.cfx_recurrentes set proxima = (now() at time zone 'America/Santiago')::date"); await su('select public.cfx_recurrentes_correr()');
    const cobro = (await su('select estado, monto from public.cfx_recurrente_cobros'))[0] || {};
    const ve = async (correo) => {
      const { ctx, page: q } = await b.nuevo(); await q.emulateMedia({ colorScheme: 'dark' });
      await q.goto(b.base + '/'); await q.waitForTimeout(1500); await q.fill('input[type=email]:visible', correo); await q.fill('input[type=password]:visible', 'clave123'); await q.press('input[type=password]:visible', 'Enter'); await q.waitForTimeout(3500);
      await q.goto(b.base + '/taller/#mas'); await q.reload(); await q.waitForTimeout(4500);
      const r = await q.evaluate(() => { const k = [...document.querySelectorAll('.cfx-mm-pag .cfx-fila')].map((x) => x.dataset.k); return { rec: k.includes('recurrentes'), plan: k.includes('planes'), ancho: document.documentElement.scrollWidth }; });
      await q.screenshot({ path: __dirname + '/capturas/g217p2-' + correo.split('@')[0] + '.png' }); await ctx.close(); return r;
    };
    const u = await ve('usa@x.cl'), n = await ve('nuevo@x.cl'), e3 = reales(b);
    ok(fabrica === true && pisa === false && g.ok && cobro.estado === 'pendiente' && Number(cobro.monto) === 30000 && u.rec && u.plan && !n.rec && n.plan && Math.max(u.ancho, n.ancho) <= 320 && !e3.length,
      '3) BiciTaller ' + JSON.stringify({ fabrica, pisa, guarda: g.ok, cobro, usa: u, nuevo: n }) + ' ' + e3.slice(0, 3).join(' | '));
  } catch (e) { ok(false, 'BiciTaller: ' + e.message.split('\n')[0]); }
  await b.cerrar();
  console.log(fallas ? '✗ ' + fallas + ' falla(s)' : '✓ g217p2 OK'); process.exit(fallas ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
