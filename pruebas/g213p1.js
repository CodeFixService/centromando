// G213 1/6 · 🪶 Núcleo reducido al sincronizar. FALLA con lo viejo (copias con comentarios). Sin base; usa navegador.
//   1) las 6 apps tienen la copia reducida del núcleo de hoy, y pesa al menos 15 % menos (real: 19 a 22 %) comprimida (lo que baja el teléfono);
//   2) en el navegador la copia ofrece lo mismo que el original: mismos CFX_* y mismas funciones, con su nombre;
//   3) un error en la copia se ubica en el original (minificar.mjs --donde).
// Uso: node g213p1.js
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');
let f = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) f++; };
const H = '/home/user/', N = path.join(__dirname, '../nucleo/');
const APPS = { centromando: ['shared', 'shared'], despegapyme: ['shared', 'shared'], reservaki: ['shared', 'shared'], bicitaller: ['shared', 'shared'], billetera: ['js', 'css'], Estacionamiento: ['js', 'css'] };
(async () => {
  let nuc = null; try { nuc = require('./nucleo'); } catch (e) { /* núcleo viejo: sin minificar.mjs */ }
  if (!nuc) { ok(false, 'no existe nucleo/minificar.mjs'); process.exit(1); }
  const gz = (s) => zlib.gzipSync(s).length, viejas = [], pesos = [];
  for (const [r, [js, css]] of Object.entries(APPS)) {
    let a = 0, b = 0;
    for (const n of nuc.lista()) {
      const p = H + r + '/' + (n === 'tema.css' ? css : js) + '/' + n;
      if (!fs.existsSync(p)) continue;  // módulo opcional que esta app no usa
      if (!nuc.alDia(p)) viejas.push(r + '/' + n);
      a += gz(fs.readFileSync(N + n)); b += gz(fs.readFileSync(p));
    }
    pesos.push([r, a, b]);
  }
  ok(!viejas.length && pesos.every(([, a, b]) => b <= a * 0.85), '🪶 copia reducida al día en las 6 · comprimido: ' + pesos.map(([r, a, b]) => r + ' ' + Math.round(a / 1024) + '→' + Math.round(b / 1024) + ' KB').join(' · ')
    + (viejas.length ? ' · NO al día: ' + viejas.slice(0, 5).join(', ') + ' (' + viejas.length + ')' : ''));

  const b = await chromium.launch(), distintos = [];
  const forma = async (codigo) => {
    const p = await b.newPage(); let err = '';
    p.on('pageerror', (e) => { err = String(e); });
    await p.route('**/*', (x) => x.fulfill({ contentType: 'text/html', body: '<!doctype html><meta charset="utf-8"><body></body>' }));
    await p.goto('http://localhost/'); await p.evaluate(() => { window.antes = new Set(Object.getOwnPropertyNames(window)); });
    await p.addScriptTag({ content: codigo });
    const r = await p.evaluate(() => {
      const ver = (o, n) => (typeof o === 'function' ? 'f:' + o.name + '/' + o.length : o && typeof o === 'object' && n < 3 && !(o instanceof Node) ? Object.keys(o).sort().map((k) => k + '=' + ver(o[k], n + 1)) : typeof o);
      return JSON.stringify(Object.getOwnPropertyNames(window).filter((k) => !window.antes.has(k) && k !== 'antes').sort().map((k) => [k, ver(window[k], 0)]));
    });
    await p.close(); return r + err;
  };
  const js = nuc.lista().filter((n) => /\.js$/.test(n)); let conApi = 0;
  for (const n of js) { const o = await forma(fs.readFileSync(N + n, 'utf8')); if (/CFX_|CodeFix/.test(o)) conApi++; if (o !== await forma(nuc.copia(n))) distintos.push(n); }
  await b.close();
  ok(!distintos.length && conApi > 30, '🧩 los ' + js.length + ' archivos ofrecen lo mismo reducidos (' + conApi + ' con CFX_*)' + (distintos.length ? ' · distintos: ' + distintos.join(', ') : ''));

  const l = nuc.copia('ui.js').split('\n'), i = l.findIndex((x) => x.includes('function flotante(')), c = i < 0 ? 0 : l[i].indexOf('function flotante(');
  const d = execFileSync('node', [N + 'minificar.mjs', '--donde', 'ui.js:' + (i + 1) + ':' + (c + 1)], { encoding: 'utf8' });
  ok(i >= 0 && /^nucleo\/ui\.js:\d+/.test(d) && /function flotante\(/.test(d), '🔎 error en ui.js:' + (i + 1) + ':' + (c + 1) + ' → ' + d.split('\n')[0]);
  console.log(f ? '✗ ' + f + ' fallas' : 'TODO OK'); process.exit(f ? 1 : 0);
})().catch((e) => { console.log('✗ ' + (e.stack || e)); process.exit(1); });
