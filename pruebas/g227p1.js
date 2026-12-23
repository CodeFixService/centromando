// 🚀 G227 1/6 · El medidor (medir.js) sirve para la cadena. FALLA con el de G213 (no medía segunda visita, páginas públicas, computador ni pedidos en fila).
//   1) primera visita: baja los archivos y cada pedido a Supabase cuesta su espera · 2) segunda visita: lo que la app guardó no se vuelve a bajar · 3) página pública con datos.
// Uso: node g227p1.js   (~1 min; sin otras pruebas corriendo a la vez)
const { execFileSync } = require('child_process');
let f = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) f++; };
const medir = (env) => { try { return Object.fromEntries(execFileSync('node', [__dirname + '/medir.js', process.env.RAIZ || '/home/user', '-', 'despega'], { env: { ...process.env, REP: '1', ...env }, timeout: 120000 }).toString().split('\n').map((l) => /· ([^:]+): (\{.*\})/.exec(l)).filter(Boolean).map((m) => [m[1].split(' ')[0], JSON.parse(m[2])])); } catch (e) { return {}; } };
const a = medir({}), b = medir({ VISTA: 'segunda' }), c = medir({ PUBLICAS: '1' });
ok(a.portada && a.portada.total > 100 && a.con && a.con.supa > 5 && a.con.fila > 0 && a.con.lleno > a.con.ver && a.con.salto >= 0, 'primera visita: ' + JSON.stringify(a.con || a));
ok(b.portada && b.portada.total < 30 && b.portada.ver < a.portada.ver && b.con.supa > 5, 'segunda visita: usa lo guardado ' + JSON.stringify(b.portada || b));
ok(c.tienda && c.tienda.supa > 0 && c.tienda.total > 100, 'tienda pública con datos ' + JSON.stringify(c.tienda || c));
console.log(f ? '✗ ' + f + ' fallas' : 'TODO OK'); process.exit(f ? 1 : 0);
