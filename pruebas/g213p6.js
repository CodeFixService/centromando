// G213 6/6 · 🪶 Lo que apareció al medir (medir.js): con defer solo, Chrome baja los archivos con prioridad baja y los datos salían más tarde. FALLA con lo viejo.
//   1) todas las páginas con defer piden sus archivos con prioridad alta;
//   2) Reservaki: el Inicio con sesión muestra los datos sin esperar a que llegue el último archivo del núcleo.
// Uso: node g213p6.js   (G213_REPOS=/otra/copia/ → contra otra copia de los repos)
const fs = require('fs'), path = require('path'), { execSync } = require('child_process');
const { abrir } = require('./h'), { APPS, entrar } = require('./apps6');
let f = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) f++; };
const H = process.env.G213_REPOS || '/home/user/';
(async () => {
  let n = 0; const malas = [];
  const ver = (d) => { for (const x of fs.readdirSync(d, { withFileTypes: true })) { if (/^(\.|node_modules|pruebas|supabase|docs)/.test(x.name)) continue; const r = path.join(d, x.name);
    if (x.isDirectory()) ver(r); else if (/\.html$/.test(x.name)) { const t = fs.readFileSync(r, 'utf8').match(/<script [^>]*\bdefer\b[^>]*>/g); if (t) { n++; if (t.some((e) => !/fetchpriority="high"/.test(e))) malas.push(r.replace(H, '')); } } } };
  for (const r of ['centromando', 'despegapyme', 'reservaki', 'bicitaller', 'billetera', 'estacionamiento']) ver(H + r);
  ok(n >= 30 && !malas.length, '🪶 ' + n + ' páginas piden sus archivos con prioridad alta' + (malas.length ? ' · faltan ' + malas.length + ': ' + malas.slice(0, 3).join(', ') : ''));

  process.env.ANCHO = '320'; execSync(__dirname + '/base.sh ' + H + 'reservaki g213p6_bar', { stdio: 'ignore' });
  const t = await abrir(H + 'reservaki', 'g213p6_bar'), p = t.page; let m = '';
  try {
    const [u, correo, sel, tab] = await APPS.barberia[2](t); await entrar(p, t.base, u, correo, 'clave123', sel, tab); await t.sinModales();
    await p.route('**/shared/empresa.js*', async (x) => { await new Promise((k) => setTimeout(k, 6000)); await x.fallback().catch(() => {}); });
    await p.goto('about:blank'); await p.goto(t.base + '/equipo/', { waitUntil: 'commit' }); const t0 = Date.now();
    await p.waitForFunction(() => /Caja de hoy/.test((document.querySelector('#v-hoy') || {}).textContent || ''), null, { timeout: 12000 });
    const ms = Date.now() - t0; if (ms > 5000) m = 'tardó ' + ms + ' ms';
    if (!m && !(await t.anchoOk())) m = 'se pasa de 320 px';
  } catch (e) { m = e.message.split('\n')[0]; }
  ok(!m, '💈 Reservaki: el Inicio muestra los datos sin esperar al último archivo' + (m ? ' · ' + m : ''));
  await t.cerrar(); console.log(f ? '✗ ' + f + ' fallas' : 'TODO OK'); process.exit(f ? 1 : 0);
})().catch((e) => { console.log('✗ ' + (e.stack || e)); process.exit(1); });
