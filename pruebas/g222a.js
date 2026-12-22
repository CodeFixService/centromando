// G222 a · 🧠 IA avanzada propia: baja sin huggingface.co, sigue donde se cortó y entiende. Uso: node g222a.js
//   1) con el 1.er sitio caído y la red cortada a la mitad, avisa claro y guarda lo bajado; al seguir (página nueva) pide SOLO lo que faltaba;
//   2) piezas y vectores iguales a los de Python (ia222.json) y una frase sin palabras en común elige Fiados; 3) nada se pide a huggingface.co.
const http = require('http'), fs = require('fs'), path = require('path'); const { chromium } = require('playwright');
const R = path.join(__dirname, '..'); let f = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) f++; };
const CAB = {}; fs.readFileSync(R + '/nucleo/_headers', 'utf8').split('\n/sw.js')[0].split('\n').forEach((l) => { const m = l.match(/^ {2}([\w-]+): (.*)/); if (m) CAB[m[1]] = m[2]; });
(async () => {
  const s = http.createServer((q, r) => { if (q.url === '/ia.js') { r.writeHead(200, { ...CAB, 'content-type': 'text/javascript' }); return r.end(fs.readFileSync(R + '/nucleo/ia.js')); } r.writeHead(200, { ...CAB, 'content-type': 'text/html' }); r.end('<!doctype html><meta charset=utf-8><script src=/ia.js></script>'); }).listen(0);
  const b = await chromium.launch(), x = await b.newContext(), U = 'http://localhost:' + s.address().port + '/'; let corta = true, L = [], fuera = [];
  await x.route(/^https:/, (r) => { const u = r.request().url();
    if (!/ia-modelo\/v1\//.test(u)) { fuera.push(u); return r.abort(); } if (/workers\.dev/.test(u)) return r.abort();   // 1.er sitio caído
    const n = u.split('/').pop(); if (corta && L.length >= 7) return r.abort(); L.push(n); r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(R + '/ia-modelo/v1/' + n) }); });
  let p = await x.newPage(); const er = []; const oye = (q) => { q.on('pageerror', (e) => er.push(e.message)); q.on('console', (m) => { if (m.type() === 'error' && !/ERR_FAILED/.test(m.text())) er.push(m.text()); }); }; oye(p);
  await p.addInitScript(() => { const t = window.setTimeout; window.setTimeout = (g, ms, ...a) => t(g, ms >= 600 && ms <= 8000 ? 20 : ms, ...a); });  // reintentos rápidos
  await p.goto(U); const e1 = await p.evaluate(() => CFX_IA.modelo.cargar().then(() => '', (e) => e.message)); const n1 = L.length;
  corta = false; await p.close(); p = await x.newPage(); oye(p); await p.goto(U); const t0 = Date.now();
  const e2 = await p.evaluate(() => CFX_IA.modelo.cargar().then(() => '', (e) => e.message)); const seg = (Date.now() - t0) / 1000;
  ok(/se cortó en el \d+ %/.test(e1) && !e2 && new Set(L).size === L.length && n1 === 7 && L.length === 16, '1) corta en ' + n1 + '/16 archivos, sigue y baja solo los que faltan (total ' + L.length + ', ' + seg.toFixed(1) + ' s) ' + e1 + ' ' + e2);
  const E = JSON.parse(fs.readFileSync(__dirname + '/ia222.json')); const r = await p.evaluate(async (E) => { const F = await CFX_IA.modelo.cargar(), o = []; for (const y of E) { const v = await F(y.t); o.push(Math.max(...y.e.map((z, i) => Math.abs(z - v[i])))); }
    const A = [{ k: 'fiados', t: 'Fiados', d: 'Clientes con deuda' }, { k: 'horario', t: 'Horario', d: 'Días y horas de atención' }, { k: 'est', t: 'Estadísticas', d: 'Ventas del mes' }]; return { o, k: ((await CFX_IA.entender('personas que no han cancelado lo que se llevaron', { acciones: A })).alternativas[0] || {}).k }; }, E);
  // Piezas: exactas. Vectores: hasta 0.03, porque int8 redondea distinto en cada procesador.
  const src = fs.readFileSync(R + '/nucleo/ia.js', 'utf8'), P = new Function(src.slice(src.indexOf('  function piezas(voc)'), src.indexOf('  const modelo = {')) + ';return piezas')()(JSON.parse(require('zlib').gunzipSync(fs.readFileSync(R + '/ia-modelo/v1/p03.bin'))).v);
  const dist = E.filter((y) => JSON.stringify(P(y.t)) !== JSON.stringify(y.ids)).length, mal = r.o.filter((d) => d > 0.03).length; ok(!dist && !mal && r.k === 'fiados', '2) ' + (E.length - dist) + '/' + E.length + ' frases con las piezas exactas y vectores iguales (diferencia máx. ' + Math.max(...r.o).toFixed(4) + ') · entiende: ' + r.k);
  ok(!fuera.length && !er.length, '3) nada a sitios ajenos y sin errores ' + fuera.concat(er).slice(0, 3).join(' | '));
  await b.close(); s.close(); console.log(f ? '❌ ' + f + ' fallas' : '✅ G222 a OK'); process.exit(f ? 1 : 0);
})();
