// 🚀 G227 2/6 · Íconos livianos y nada salta al cargar. FALLA con lo de antes (íconos de 164 a 340 KB, saltos de 104 a 850).
//   1) los íconos de las 6 siguen del mismo tamaño en pantalla y pesan poco · 2) saltos (CLS × 1000, sin contar la luz de la guía de la primera vez) < 70 en celular y computador · 3) si barra.js no carga, el pie y el menú aparecen solos.
// Uso: node g227p2.js   (~1 min) · RAIZ=<carpeta> prueba otra copia de las 6
const { execFile } = require('child_process'), fs = require('fs'), RAIZ = process.env.RAIZ || '/home/user';
let f = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) f++; };
const ICONOS = { centromando: 'icon-maskable-512', despegapyme: 'icon-maskable-512', reservaki: 'icon-maskable-512', bicitaller: 'icon-maskable-512', billetera: 'maskable-512', estacionamiento: 'icon-maskable-512' };
const mal = []; for (const r in ICONOS) for (const [n, lado, max] of [['icon-192', 192, r === 'billetera' ? 33 : 16], ['icon-512', 512, 64], [ICONOS[r], 512, 64]]) {
  const b = fs.readFileSync(RAIZ + '/' + r + '/icons/' + n + '.png'); if (b.readUInt32BE(16) !== lado || b.readUInt32BE(20) !== lado || b.length > max * 1024) mal.push(r + '/' + n + ' ' + b.readUInt32BE(16) + ' px ' + Math.round(b.length / 1024) + ' KB'); }
ok(!mal.length, 'íconos: 192 px hasta 16 KB (Billetera 33) y 512 px hasta 64 KB' + (mal.length ? ' → ' + mal.join(' · ') : ''));
const medir = (env, apps) => new Promise((listo) => execFile('node', [__dirname + '/medir.js', RAIZ, '-', apps], { env: { ...process.env, REP: '1', DETALLE: '1', ...env }, timeout: 150000 }, (e, sale) => {
  const v = []; let u = null; String(sale).split('\n').forEach((l) => { const m = /^(\S+ · [^:]+): \{/.exec(l); if (m) v.push(u = { n: m[1], s: 0 }); if (/^\s+↕/.test(l) && u) u.s = l.replace(/^\s+↕ /, '').split(' | ').filter((x) => !/cfx-tour-luz/.test(x)).reduce((a, x) => a + parseInt(x, 10), 0); }); listo(v); }));
(async () => {
  // Las mismas bases de prueba no se comparten entre dos corridas a la vez: cada fila usa apps distintas.
  const a = await Promise.all([medir({ SESION: '1' }, 'despega,estaciona'), medir({ SESION: '1', ANCHO: '1280' }, 'barberia,bicitaller')]);
  const b = await Promise.all([medir({ PUBLICAS: '1' }, 'despega,bicitaller'), medir({ PUBLICAS: '1' }, 'barberia')]), T = [...a, ...b].flat();
  ok(T.length === 7 && T.every((x) => x.s < 70), 'saltos: ' + T.map((x) => x.n + ' ' + x.s).join(' · '));
  const { chromium } = require('playwright'), css = fs.readFileSync(RAIZ + '/reservaki/shared/tema.css', 'utf8'), nav = await chromium.launch(), p = await nav.newPage({ viewport: { width: 1280, height: 800 } });
  await p.setContent('<style>' + css + '</style><main>Hola</main><nav class="tabs"><button>A</button><button>B</button><button>C</button></nav><footer>© CodeFix</footer>');
  const ve = () => p.evaluate(() => ['nav', 'footer'].map((x) => getComputedStyle(document.querySelector(x)).visibility).join()), al = await ve(); await p.waitForTimeout(6300); const fin = await ve(); await nav.close();
  ok(al === 'hidden,hidden' && fin === 'visible,visible', 'sin barra.js, menú y pie: ' + al + ' → ' + fin);
  console.log(f ? '✗ ' + f + ' fallas' : 'TODO OK'); process.exit(f ? 1 : 0);
})();
