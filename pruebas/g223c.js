// G223 c · 🧠 El Asistente conoce TODO el ☰ Más aunque se abra desde el botón flotante sin haber pasado por el Más. Uso: node g223c.js <app>
//   Falla con lo viejo: conocía 3 o 4 opciones. 1) conoce 8 o más, la hoja sigue abierta y la pantalla de atrás es la misma; 2) tras recargar, abre una opción del Más.
process.env.ANCHO = process.env.ANCHO || '320';
const { abrir } = require('./h'); const { APPS, entrar, execSync } = require('./apps6');
const INI = { cm: '/app/', barberia: '/equipo/', billetera: '/app/', bicitaller: '/taller/', estaciona: '/', despega: '/' };
let f = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) f++; };
(async () => { const k = process.argv[2] || 'billetera', [repo, , prep] = APPS[k], db = 'g223c_' + k; execSync(__dirname + '/base.sh ' + repo + ' ' + db, { stdio: 'ignore' }); const t = await abrir(repo, db), p = t.page;
  try {
    const [u, e, s, tab] = await prep(t); await t.sim.su("update public.cfx_modulos_registro set prendido = true where clave = 'ia'").catch(() => {}); await entrar(p, t.base, u, e, 'clave123', s, tab);
    await p.goto(t.base + INI[k]); await p.reload(); await p.waitForTimeout(3000); await t.sinModales(p);
    const est = () => p.evaluate(() => { const b = [...document.querySelectorAll('nav.cfx-barra > button, nav.cfx-barra > a')].find((x) => x.matches('.on, .active, .activo, .sel, [aria-current], [aria-selected=true]')); return location.pathname + location.hash + ' ' + (b ? b.textContent.trim() : '?'); });
    const a = await est(); await p.evaluate(async () => { await CFX_IA.listo(); CFX_IA.abrir(); }); await p.waitForTimeout(3800);
    const n = await p.evaluate(() => CFX_IA.acciones().length), z = await est(), viva = await p.locator('#cfxiaQ').isVisible(); await t.foto('g223c-' + k);
    ok(n >= 8 && viva && a.split(' ').pop() === z.split(' ').pop(), '1) ' + k + ': conoce ' + n + ' opciones · asistente abierto ' + viva + ' · ' + a + ' → ' + z);
    await p.goto(t.base + INI[k]); await p.reload(); await p.waitForTimeout(2500); await t.sinModales(p);
    const r = await p.evaluate(async () => { await CFX_IA.listo(); const x = CFX_IA.acciones().filter((y) => y.origen === 'menu'); const y = x.find((q) => /ajustes|cuenta|horario|estad/i.test(q.t)) || x[0]; const n0 = document.querySelectorAll('.cfx-hoja-m, dialog[open]').length, h = location.href; if (y) await CFX_IA.hacer(y.k, {}); await new Promise((o) => setTimeout(o, 2500)); return [x.length, y && y.t, document.querySelectorAll('.cfx-hoja-m, dialog[open]').length > n0 || location.href !== h]; }).catch((x) => (/navigation/.test(x.message) ? [99, 'otra página', true] : Promise.reject(x)));
    ok(r[0] >= 4 && r[2], '2) recargada conoce ' + r[0] + ' del Más y abre «' + r[1] + '»');
    const er = t.errores.filter((x) => !/favicon|404|net::|Failed to fetch/.test(x)); ok(!er.length, 'sin errores ' + er.slice(0, 2).join(' | '));
  } catch (x) { ok(false, k + ' ' + x.message.split('\n')[0]); }
  await t.cerrar(); process.exit(f ? 1 : 0); })();
