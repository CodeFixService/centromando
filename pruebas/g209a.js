// G209 a · 🔎 CFX_IA.buscar: el asistente busca en TUS datos con las mismas fuentes del 🔎 buscador (núcleo ia.js + buscar.js).
// 3 verificaciones, todas FALLAN con el código viejo (no existe CFX_IA.buscar):
//   1) "cuánto me debe Juan" encuentra a Juan (usa el nombre) en una fuente falsa de clientes;
//   2) "jaun" (1 letra cambiada) también lo encuentra;
//   3) una fuente con min 3 nunca se llama con "ab" (y la de min 2 sí).
// Uso: node g209a.js (sin navegador)
const fs = require('fs'), vm = require('vm');
let fallas = 0;
const ok = (c, m) => { if (!c) { fallas++; console.log('✗ ' + m); } else console.log('✓ ' + m); };

(async () => {
  const doc = { createElement: () => ({ style: {} }), head: { appendChild() {} }, querySelector: () => null, querySelectorAll: () => [] };
  const ctx = { window: {}, document: doc, localStorage: { getItem: () => null }, console, setTimeout: () => 0, URL, Image: function () {} };
  vm.createContext(ctx); vm.runInContext(fs.readFileSync(__dirname + '/../nucleo/ia.js', 'utf8'), ctx);
  const I = ctx.window.CFX_IA;
  const CLI = [{ t: 'Juan Pérez', d: 'Debe $5.000' }, { t: 'Ana Soto', d: 'Al día' }];
  const pedidos = [];
  const clientes = { k: 'clientes', t: 'Clientes', min: 2, buscar: async (q, norm) => { pedidos.push(['c', q]); return CLI.filter((x) => norm(x.t).includes(norm(q))); } };
  const largo = { k: 'productos', t: 'Productos', min: 3, buscar: async (q) => { pedidos.push(['p', q]); return []; } };
  const tiene = (L) => Array.isArray(L) && L.some((x) => x.t === 'Juan Pérez' && x.fuente === 'Clientes' && x.d === 'Debe $5.000');

  let r1 = null, r2 = null;
  try { r1 = await I.buscar('cuánto me debe Juan', { fuentes: [clientes, largo] }); } catch (e) { r1 = String(e); }
  ok(tiene(r1), '1) "cuánto me debe Juan" encuentra a Juan en Clientes · ' + JSON.stringify(r1));
  try { r2 = await I.buscar('jaun', { fuentes: [clientes] }); } catch (e) { r2 = String(e); }
  ok(tiene(r2), '2) "jaun" (1 letra) también encuentra a Juan · ' + JSON.stringify(r2));
  pedidos.length = 0;
  try { await I.buscar('ab', { fuentes: [clientes, largo] }); } catch (e) { pedidos.push(['error', String(e)]); }
  ok(pedidos.length && pedidos.every((p) => p[0] === 'c'), '3) fuente con min 3 no se llama con "ab" · ' + JSON.stringify(pedidos));

  console.log(fallas ? '❌ ' + fallas + ' falla(s)' : '✅ G209 a OK');
  process.exitCode = fallas ? 1 : 0;
})();
