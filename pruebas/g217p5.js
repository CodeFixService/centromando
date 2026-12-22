// G217 5/6 · 🔐 Ingreso confiable (aviso rojo de Google) en Reservaki, BiciTaller, Billetera y Estaciona. 3 verificaciones (320 px, oscuro), todas FALLAN con lo viejo:
//   1) el ingreso dice de qué app es la clave, que es un servicio de CodeFix, que no es la del correo, y enlaza términos y privacidad que abren de verdad (sin desborde);
//   2) robots.txt deja revisar todo el sitio y las pantallas privadas llevan noindex;
//   3) Reservaki en el dominio propio de una tienda lo dice con el nombre de la tienda · BiciTaller legal/ muestra los mismos textos del núcleo.
// Uso: node g217p5.js
const exec = require('util').promisify(require('child_process').exec), fs = require('fs');
const { abrir } = require('./h');
let fallas = 0; const ok = (c, m) => { if (!c) fallas++; console.log((c ? '✓ ' : '✗ ') + m); };
const H = '/home/user/'; process.env.ANCHO = '320';
const APPS = [
  ['reservaki', 'Reservaki', '/', '#cEntrar', 'Clave de Reservaki'],
  ['bicitaller', 'BiciTaller', '/', '#vEntrar', 'Contraseña de BiciTaller'],
  ['billetera', 'Billetera', '/#ingresar', 'form.tarjeta', 'Contraseña de Billetera'],
  ['estacionamiento', 'Estaciona', '/', '#fIn', 'Contraseña de Estaciona']];
(async () => {
  const mal1 = [], mal3 = [];
  await Promise.all(APPS.map(async ([r, n, ruta, caja, clave]) => {  // a la vez: cada app tiene su base
    await exec(__dirname + '/base.sh ' + H + r + ' g217p5_' + r);
    const t = await abrir(H + r, 'g217p5_' + r);
    try {
      const { ctx, page: p } = await t.nuevo(); await p.emulateMedia({ colorScheme: 'dark' });
      await p.goto(t.base + ruta); await p.waitForTimeout(2500);
      if (r === 'estacionamiento') { await p.click('#btnEntrar'); await p.waitForTimeout(500); await p.locator('.tabs button[data-t=in]').click(); }
      const x = await p.locator(caja).first().innerText({ timeout: 5000 }).catch(() => ''), y = x.replace(/\s+/g, ' ');
      const ancho = await p.evaluate(() => document.documentElement.scrollWidth);
      await p.locator(caja).first().screenshot({ path: __dirname + '/capturas/g217p5-' + r + '.png' }).catch(() => {});
      if (!y.includes(clave)) mal1.push(n + ' sin "' + clave + '"');
      if (!y.includes(n + ' es un servicio de CodeFix (Chile)') || !/no la de tu correo/.test(y)) mal1.push(n + ' no dice de quién es');
      if (ancho > 320) mal1.push(n + ' desborda ' + ancho);
      const href = await p.locator(caja).first().locator('a', { hasText: 'Términos y privacidad' }).evaluate((a) => a.href, null, { timeout: 1500 }).catch(() => '');
      let legal = '';
      if (href) { const q = await ctx.newPage(); const res = await q.goto(href); await q.waitForTimeout(1800); legal = res && res.status() !== 200 ? '' : await q.innerText('body'); await q.screenshot({ path: __dirname + '/capturas/g217p5-' + r + '-legal.png' }); if (await q.evaluate(() => document.documentElement.scrollWidth) > 320) mal1.push(n + ' términos desbordan'); }
      if (!/CodeFix/.test(legal) || !/19\.628|privacidad/i.test(legal) || legal.length < 1500) mal1.push(n + ' sin términos (' + (href || 'sin enlace') + ')');
      if (r === 'bicitaller' && !(/Reservas, abono previo y reparaciones/.test(legal) && /Tus derechos/.test(legal))) mal3.push('BiciTaller legal/ sin los textos del núcleo');
      if (r === 'reservaki') {
        await p.route(t.base.replace('localhost', 'reservas.tienda.cl') + '/**', async (z) => { const u = new URL(z.request().url()); u.hostname = 'localhost'; const f = await z.fetch({ url: u.href }); z.fulfill({ response: f }); });
        await p.addInitScript(() => { localStorage.setItem('barb:dom:reservas.tienda.cl', JSON.stringify({ nombre: 'Barbería Don Luis', codigo: 'x', rubro: 'barberia' })); });
        await ctx.route(/rpc\/tienda_por_dominio/, (z) => z.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ nombre: 'Barbería Don Luis', codigo: 'x', rubro: 'barberia' }) }));
        await p.goto(t.base.replace('localhost', 'reservas.tienda.cl') + '/?entrar=1').catch(() => {}); await p.waitForTimeout(2500);
        const z = (await p.locator('#cEntrar').innerText({ timeout: 3000 }).catch(() => '')).replace(/\s+/g, ' ');
        if (!/Clave de Barbería Don Luis/.test(z) || !/Barbería Don Luis es un servicio de CodeFix/.test(z)) mal3.push('Reservaki en dominio propio: ' + z.slice(0, 300));
      }
    } finally { await t.cerrar(); }
  }));
  ok(!mal1.length, '1) El ingreso dice de quién es la cuenta y enlaza sus términos en las 4' + (mal1.length ? ' · ' + mal1.join(' | ') : ''));
  // ---------- 2 ----------
  const mal2 = [];
  for (const r of ['centromando', 'despegapyme', 'reservaki', 'bicitaller', 'billetera', 'estacionamiento']) if (fs.existsSync(H + r + '/robots.txt') && /^Disallow:\s*\S/m.test(fs.readFileSync(H + r + '/robots.txt', 'utf8'))) mal2.push(r + '/robots.txt bloquea');
  for (const f of ['centromando/admin', 'centromando/app', 'reservaki/admin', 'reservaki/equipo', 'reservaki/cliente', 'bicitaller/admin', 'bicitaller/taller', 'bicitaller/cliente', 'bicitaller/g', 'bicitaller/p', 'bicitaller/r', 'billetera/app', 'billetera/c', 'billetera/admin', 'billetera/admin/socio'])
    if (!/<meta name="robots" content="noindex/.test(fs.readFileSync(H + f + '/index.html', 'utf8'))) mal2.push(f + ' sin noindex');
  ok(!mal2.length, '2) Google puede revisar los sitios; las pantallas privadas no salen en el buscador' + (mal2.length ? ' · ' + mal2.join(' | ') : ''));
  ok(!mal3.length, '3) Dominio propio con el nombre de la tienda · BiciTaller legal/ con los textos del núcleo' + (mal3.length ? ' · ' + mal3.join(' | ') : ''));
  console.log(fallas ? '✗ ' + fallas + ' fallas' : '✓ todo bien'); process.exit(fallas ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
