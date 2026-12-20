// G209 e · 💬 Chat: CFX_IA.conversar() (ia.js) → conversación con contexto, historial y "¿qué puedes hacer?".
// 3 verificaciones, todas FALLAN con el código viejo (no existe CFX_IA.conversar):
//   1) 2 turnos con contexto: "anotar fiado de Juan 5 lucas" → fiado; "y a Pedro también" → misma intención, nombre Pedro, monto 5000 se mantiene.
//   2) "lo mismo mañana" → misma intención con fecha de mañana; historial() guarda los turnos (sessionStorage) y olvidar() lo borra.
//   3) "¿qué puedes hacer?" → tipo 'capacidades' con ejemplos de las acciones de ESTA app.
// Uso: node g209e.js (sin navegador)
const fs = require('fs'), vm = require('vm');
let fallas = 0;
const ok = (c, m) => { if (!c) { fallas++; console.log('✗ ' + m); } else console.log('✓ ' + m); };

(async () => {
  const mem = {}, ses = {};
  const st = (o) => ({ getItem: (k) => (k in o ? o[k] : null), setItem: (k, v) => { o[k] = String(v); }, removeItem: (k) => { delete o[k]; } });
  const doc = { createElement: () => ({ style: {} }), head: { appendChild() {} }, querySelector: () => null, querySelectorAll: () => [] };
  const ctx = { window: {}, document: doc, localStorage: st(mem), sessionStorage: st(ses), console, setTimeout: () => 0, URL, Image: function () {} };
  vm.createContext(ctx); vm.runInContext(fs.readFileSync(__dirname + '/../nucleo/ia.js', 'utf8'), ctx);
  const I = ctx.window.CFX_IA;
  const A = [{ k: 'fiado', t: 'Anotar fiado', d: 'Cuentas de clientes', frases: ['anotar fiado', 'fiar'], origen: 'modulo' },
    { k: 'caja', t: 'Abrir caja', d: 'Efectivo del día', frases: ['abrir caja'], origen: 'modulo' }, { k: 'm:promos', t: 'Promociones', d: 'Descuentos', origen: 'menu' }];
  const o = { acciones: A, fuentes: [], resumen: null, hoy: new Date(2026, 11, 20) };
  try {
    const a = await I.conversar('anotar fiado de Juan 5 lucas', o);
    const b = await I.conversar('y a Pedro también', o);
    ok(a.tipo === 'accion' && a.entender.intencion.k === 'fiado' && b.tipo === 'accion' && b.seguido && b.entender.intencion.k === 'fiado' &&
      b.entender.datos.nombre === 'Pedro' && b.entender.datos.monto === 5000, 'conversar: "y a Pedro también" reusa la intención y cambia solo el nombre');
  } catch (e) { ok(false, 'conversar contexto: ' + (e.message || e)); }
  try {
    if (!I.historial) throw new Error('sin historial()');
    I.historial().forEach(() => {}); const c = await I.conversar('lo mismo mañana', o);
    const h1 = JSON.parse(ses['cfx-ia-chat'] || 'null');
    ok(c.entender.intencion.k === 'fiado' && c.entender.datos.fecha === '2026-12-21' && c.entender.datos.nombre === 'Pedro' && h1 && h1.c && h1.c.int.k === 'fiado' &&
      (I.olvidar(), I.historial().length === 0 && !ses['cfx-ia-chat']), '"lo mismo mañana" → misma intención con fecha; contexto en sessionStorage; olvidar() limpia');
  } catch (e) { ok(false, 'lo mismo mañana: ' + (e.message || e)); }
  try {
    const c = await I.conversar('¿qué puedes hacer?', o);
    ok(c.tipo === 'capacidades' && c.filas.some((f) => f.k === 'fiado' && /anotar fiado/.test(f.d)) && c.filas.some((f) => f.k === 'caja'), '"¿qué puedes hacer?" → ejemplos de las acciones de esta app');
  } catch (e) { ok(false, 'capacidades: ' + (e.message || e)); }
  console.log(fallas ? '❌ ' + fallas + ' falla(s)' : '✅ G209 e OK');
  process.exit(fallas ? 1 : 0);
})();
