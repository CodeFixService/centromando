// G217 1/6 · 🚦 CM sin falsa alarma de versiones + Estaciona navAdmin. 3 verificaciones (320 px, oscuro), FALLAN con lo viejo:
//   1) la caché de GitHub da version.json y código distintos pero el commit calza → sin ⛔ y con 🚀 Liberar; commit más viejo que lo visto o GitHub caído → ⏳ y sin Liberar;
//   2) desfase real (el mismo commit trae dos versiones) → ⛔ y sin Liberar;
//   3) Estaciona: entra un socio → cero errores de consola, los 4 botones llevan al administrador y al salir vuelven a lo de siempre.
// Uso: node g217p1.js   (CM=/otra/copia EST=/otra/copia para comparar con lo viejo)
const { execSync } = require('child_process'), fs = require('fs');
const { abrir } = require('./h'), { APPS, entrar } = require('./apps6');
let fallas = 0; const ok = (c, m) => { if (!c) fallas++; console.log((c ? '✓ ' : '✗ ') + m); };
const H = '/home/user/', CM = process.env.CM || H + 'centromando', EST = process.env.EST || H + 'estacionamiento';
const ADM = (fs.readFileSync(__dirname + '/g34_panel2.js', 'utf8').match(/ADM = '([^']+)'/) || [])[1], SHA = 'a'.repeat(40);
process.env.ANCHO = '320';
(async () => {
  let t;
  try {
    execSync(__dirname + '/base.sh ' + H + 'centromando g217p1_cm', { stdio: 'ignore' });
    t = await abrir(CM, 'g217p1_cm'); const p = t.page; await p.emulateMedia({ colorScheme: 'dark' });
    // G = lo que contesta GitHub para el CM: main (caché) y el commit; [version.json, código]
    let G = { main: ['9.02', '9.01'], commit: ['9.02', '9.02'], api: true }, sueltos = 0;
    await t.ctx.route(/raw\.githubusercontent\.com\//, (r) => {
      const [, , repo, rama, ...x] = new URL(r.request().url()).pathname.split('/'), ruta = x.join('/');
      if (repo !== 'centromando') return r.fulfill({ status: 404, body: '' });
      const [v, c] = rama === SHA ? G.commit : G.main; if (rama === SHA) sueltos++;
      return r.fulfill({ status: 200, headers: { 'Access-Control-Allow-Origin': '*' }, body: ruta === 'version.json' ? JSON.stringify({ version: v, notas: '' }) : ruta === 'shared/config.js' ? "VERSION: '" + c + "'" : '{}' });
    });
    await t.ctx.route(/api\.github\.com\//, (r) => (G.api ? r.fulfill({ status: 200, headers: { 'Access-Control-Allow-Origin': '*' }, body: SHA }) : r.fulfill({ status: 403, headers: { 'Access-Control-Allow-Origin': '*' }, body: '{}' })));
    await t.sim.crearUsuario(ADM, 'admin123');
    await p.goto(t.base + '/'); await p.fill('input[type=email]', ADM); await p.fill('input[type=password]', 'admin123'); await p.press('input[type=password]', 'Enter'); await p.waitForURL(/admin/); await p.waitForTimeout(800);
    const ver = async (g) => { G = g; sueltos = 0; await p.goto('about:blank'); await p.goto(t.base + '/admin/#apps'); await p.waitForTimeout(3500); await t.sinModales();
      const c = p.locator('[data-app=cm]'), b = c.locator('[data-a=lib]'); await p.screenshot({ path: __dirname + '/capturas/g217p1-' + (g.n || 'x') + '.png' });
      return { tx: (await c.innerText()).replace(/\s+/g, ' '), lib: (await b.count()) > 0 && await b.isEnabled(), sueltos, ancho: await p.evaluate(() => document.documentElement.scrollWidth) }; };
    const falsa = await ver({ n: 'falsa', main: ['9.02', '9.01'], commit: ['9.02', '9.02'], api: true });
    const atras = await ver({ n: 'atras', main: ['9.02', '9.01'], commit: ['9.01', '9.01'], api: true });
    const caida = await ver({ n: 'caida', main: ['9.02', '9.01'], commit: ['9.02', '9.02'], api: false });
    const bien = await ver({ n: 'bien', main: ['9.02', '9.02'], commit: ['1', '1'], api: true });
    const duda = (x) => /GitHub se está actualizando/.test(x.tx) && !/mal publicada/.test(x.tx) && !x.lib;
    ok(!/mal publicada|GitHub se está/.test(falsa.tx) && falsa.lib && duda(atras) && duda(caida) && bien.lib && bien.sueltos === 0 && [falsa, atras, caida].every((x) => x.ancho <= 320),
      '1) caché dispareja → Liberar ' + falsa.lib + ' · commit viejo ⏳ ' + duda(atras) + ' · GitHub caído ⏳ ' + duda(caida) + ' · si calza no relee ' + (bien.sueltos === 0));
    const real = await ver({ n: 'real', main: ['9.02', '9.01'], commit: ['9.02', '9.01'], api: true });
    ok(/v9\.02 mal publicada: el código dice v9\.01/.test(real.tx) && !real.lib && real.sueltos === 2, '2) desfase real: ⛔ ' + /mal publicada/.test(real.tx) + ' · Liberar ' + real.lib + ' · releyó el commit ' + real.sueltos + '/2');
  } catch (e) { fallas++; console.log('✗ CM: ' + e.message.split('\n')[0]); }
  if (t) await t.cerrar();
  try {
    execSync(__dirname + '/base.sh ' + H + 'estacionamiento g217p1_est', { stdio: 'ignore' });
    t = await abrir(EST, 'g217p1_est'); const p = t.page; await p.emulateMedia({ colorScheme: 'dark' });
    const [u, correo, sel, tab] = await APPS.estaciona[2](t);
    await t.sim.su('update public.perfiles set es_admin = true'); await t.sim.su("insert into public.cfx_socios (email) values ('b@x.cl')");
    const nav = () => p.evaluate(() => [...document.querySelectorAll('#nav > a:not(.nav-mas)')].map((a) => a.getAttribute('href')).sort().join(' '));
    await p.goto(t.base + '/'); await p.waitForTimeout(2500); const antes = await nav();
    await entrar(p, t.base, u, correo, 'clave123', sel, tab); await t.sinModales(); const socio = await nav(), mas = await p.evaluate(() => { const b = document.querySelector('#nav [data-r0=mas]'); return b ? b.textContent.trim() : ''; });
    await p.screenshot({ path: __dirname + '/capturas/g217p1-estaciona.png' });
    await p.evaluate(() => { Api.cuenta = null; }).catch(() => {}); await t.sim.su('update public.perfiles set es_admin = false'); await t.sim.su('delete from public.cfx_socios');
    await p.goto('about:blank'); await p.goto(t.base + '/'); await p.waitForTimeout(3000); const luego = await nav();
    const errs = t.errores.filter((e) => !/Failed to load resource|ERR_|favicon|Solo el administrador/.test(e));  // Solo el administrador = la recarga con el rol recién quitado (lo hace esta prueba)
    ok(!errs.length && ['resumen', 'estacionamientos', 'usuarios', 'ajustes'].every((x) => socio.includes('#/admin/' + x)) && mas === 'Más' && antes === luego && !/admin/.test(luego), '3) Estaciona socio: ' + socio + ' · «' + mas + '» · sin admin igual que antes ' + (antes === luego) + ' ' + errs.slice(0, 2).join('|'));
  } catch (e) { fallas++; console.log('✗ Estaciona: ' + e.message.split('\n')[0]); }
  await t.cerrar();
  console.log(fallas ? '✗ ' + fallas + ' falla(s)' : '✓ g217p1 OK'); process.exit(fallas ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
