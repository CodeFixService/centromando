// G209 c · ☀️ Coach nocturno: analisis.py calcula coach(neg) y lo guarda en negocios[n].coach.
// 3 verificaciones, todas FALLAN con el código viejo (no existe coach()):
//   1) Datos sintéticos → coach trae 'riesgo' (con tel solo dígitos y wa listo), 'acaba' y 'quietos'; máx. 5, ordenados (riesgo antes que quietos).
//   2) analizar_negocios(...)[n] trae 'coach' igual a coach(neg).
//   3) Sin ventas ni productos → coach({}) y coach(None) = [] sin error.
// Uso: node g209c.js (sin navegador ni base; solo python3)
const { execFileSync } = require('child_process');
let fallas = 0;
const ok = (c, m) => { if (!c) { fallas++; console.log('✗ ' + m); } else console.log('✓ ' + m); };
const py = `
import sys, json; sys.path.insert(0, sys.argv[1]); import analisis as A
from datetime import date, timedelta
hoy = date(2026, 12, 18)
f = lambda d: (hoy - timedelta(days=d)).isoformat()
d = {'app': {'ventas': [
  {'n': 'N', 'c': 'c1', 'f': f(100), 'm': 5000, 'l': [['p1', 1]]}, {'n': 'N', 'c': 'c1', 'f': f(90), 'm': 5000, 'l': [['p1', 1]]},
  {'n': 'N', 'c': 'c1', 'f': f(80), 'm': 5000, 'l': []},
  {'n': 'N', 'c': 'c2', 'f': f(2), 'm': 20000, 'l': [['p2', 3]]}, {'n': 'N', 'c': 'c2', 'f': f(9), 'm': 20000, 'l': [['p2', 3]]}],
  'clientes': {'c1': {'nombre': 'Juan Pérez', 'tel': '+56 9 1234 5678'}},
  'productos': [{'n': 'N', 'k': 'p1', 'nombre': 'Pan', 'stock': 5, 'creado': f(200)}, {'n': 'N', 'k': 'p2', 'nombre': 'Queso', 'stock': 2, 'creado': f(200)}]},
  'previo': {}}
neg = A.analizar_negocios(d, hoy)['N']
print(json.dumps({'coach': A.coach(neg), 'guardado': neg.get('coach'), 'vacio': [A.coach({}), A.coach(None)]}, ensure_ascii=False))
`;
let r = null;
try { r = JSON.parse(execFileSync('python3', ['-I', '-c', py, __dirname + '/../analisis']).toString()); }
catch (e) { console.log('python: ' + String(e.message || e).split('\n')[0]); }
const c = (r && r.coach) || [], ks = c.map((x) => x.k), ri = c.find((x) => x.k === 'riesgo') || {};
ok(c.length <= 5 && ks.includes('acaba') && ks.includes('quietos') && ri.tel === '56912345678' && /Juan/.test(ri.wa || '') &&
   ks.indexOf('riesgo') < ks.indexOf('quietos') && c.every((x) => x.ico && x.t && x.d && x.accion), 'coach: riesgo (tel + wa), acaba, quietos, ordenados');
ok(!!r && JSON.stringify(r.guardado) === JSON.stringify(r.coach), 'analizar_negocios guarda coach en el negocio');
ok(!!r && JSON.stringify(r.vacio) === '[[],[]]', 'sin datos → lista vacía sin error');
console.log(fallas ? '✗ ' + fallas + ' falla(s)' : '✓ g209c OK');
process.exit(fallas ? 1 : 0);
