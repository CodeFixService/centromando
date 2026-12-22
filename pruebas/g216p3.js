// G216 parte 3 · 🙈 Billetera sin 📋 ficha, 📏 tallas, 💬 ofertas, 📅 arriendos ni 🛡️ garantías; Estaciona con UNA forma de arriendo mensual (la de la reserva:
//   sin 📅 arriendos ni 🔁 suscripciones). 3 verificaciones, todas FALLAN con lo viejo (instalar.sql sin cfx_modulos_ocultos_fabrica):
//   1) bases: ocultos de fábrica solo esos; fuera de la tienda; quien tiene datos lo sigue viendo; re-instalar no pisa lo que Josué eligió en el CM;
//   2) Billetera y 3) Estaciona a 320 px oscuro: ☰ Más (ni en Apagados), 🔎 buscador y 🧠 Asistente no los nombran; con datos guardados la opción vuelve.
// Uso: node g216p3.js
const { execSync } = require('child_process'), fs = require('fs');
const { abrir } = require('./h'), { APPS, entrar } = require('./apps6');
let fallas = 0; const ok = (c, m) => { if (!c) fallas++; console.log((c ? '✓ ' : '✗ ') + m); };
const PSQL = 'psql -h ' + (process.env.PGHOST || '/var/tmp/pgb') + ' -p ' + (process.env.PGPORT || 54329) + ' -U postgres -tA -v ON_ERROR_STOP=1 -q -d ';
const q = (db, s) => { try { return execSync(PSQL + db, { input: s, stdio: ['pipe', 'pipe', 'pipe'] }).toString().trim().split('\n').pop() || ''; } catch (e) { return 'ERR ' + String(e.stderr || e.message).split('\n').find((l) => /ERROR/.test(l)); } };
// lista de fábrica · opción del Más de cada una · cómo se llama en la app · la que se queda (clave, opción, nombre) · la que Josué muestra · la que vuelve con datos
const CASOS = {
  billetera: { num: 2, ruta: '/app/', mas: '#mas', ocultos: ['arriendos', 'ficha', 'garantias', 'ofertas', 'tallas'], ops: ['arriendos', 'ficha', 'garantias', 'ofertas', 'tallas'],
    re: /^\W*(arriendos$|arriendos\W*arrienda|ficha t[eé]cnica|garant[ií]as|ofertas de clientes|gu[ií]a de tallas)/i, buscar: ['arriendos', 'ficha tecnica', 'garantias', 'ofertas', 'tallas'],
    queda: ['encargos', 'encargos', /encargos/i], muestra: 'ficha', vuelve: ['tallas', 'tallas', 'tallas'], neg: '(select id from public.negocios limit 1)', datos: (n) => `insert into public.cfx_tallas_cfg (negocio) values (${n})` },
  estaciona: { num: 3, ruta: '/', mas: '#/mas', ocultos: ['arriendos', 'suscripciones'], ops: ['arriendos', 'recurrentes'],
    re: /arriendos (mensuales|recurrentes)/i, buscar: ['arriendos mensuales', 'arriendos recurrentes'],
    queda: ['ficha', 'ficha', /ficha t[eé]cnica/i], muestra: 'suscripciones', vuelve: ['arriendos', 'arriendos', 'arriendos mensuales'], neg: "(select id from public.perfiles where email = 'b@x.cl')", datos: (n) => `insert into public.cfx_arr_conf (negocio) values (${n})` },
};
process.env.ANCHO = '320';
(async () => {
  const base = {};
  await Promise.all(Object.keys(CASOS).map(async (app) => {
    const C = CASOS[app], repo = APPS[app][0], db = 'g216p3_' + app;
    execSync(__dirname + '/base.sh ' + repo + ' ' + db, { stdio: 'ignore' });
    const ocultos = () => q(db, "select string_agg(clave, ',' order by clave) from public.cfx_modulos_registro where oculto");
    // La línea de fábrica tal como está en el instalar.sql de la app (así se prueba la que se publica)
    const linea = (fs.readFileSync(repo + '/supabase/instalar.sql', 'utf8').match(/^do \$\$ begin perform public\.cfx_modulos_ocultos_fabrica.*$/m) || [''])[0];
    const antes = ocultos(); q(db, `update public.cfx_modulos_registro set oculto = false where clave = '${C.muestra}'`); q(db, linea || 'select 1');
    const pisa = ocultos(); q(db, `update public.cfx_modulos_registro set oculto = null where clave = '${C.muestra}'`); q(db, linea || 'select 1');
    q(db, "update public.cfx_modulos_registro set prendido = true, estado = 'activo'");
    q(db, `update public.cfx_config set valor = valor || '{"activo": true}' where clave = 'modulos_venta'`);

    const t = await abrir(repo, db), p = t.page, [url, correo, sel, tab] = await APPS[app][2](t);
    await p.emulateMedia({ colorScheme: 'dark' });
    await entrar(p, t.base, url, correo, 'clave123', sel, tab);
    const como = `select set_config('request.jwt.claim.sub', (select id::text from auth.users where email = '${correo}'), false);`;
    const tienda = () => { try { return JSON.parse(q(db, como + 'select public.cfx_modulos_tienda()')).modulos.map((x) => x.clave).filter((k) => [...C.ocultos, C.queda[0]].includes(k)).sort().join(); } catch (e) { return String(e.message); } };
    const busca = async (x) => { const i = p.locator(app === 'estaciona' ? '#qBuscar' : '.cfx-bus-q:visible').first(); await i.fill(x); await p.waitForTimeout(900); return p.evaluate(() => [...document.querySelectorAll('.cfx-bus-it')].map((b) => b.textContent.trim())); };
    const buscaTodo = async () => { const L = []; for (const x of C.buscar) L.push(...(await busca(x)).filter((y) => C.re.test(y) && !/asistente/i.test(y))); return L; };
    const mirar = async () => {
      await p.goto(t.base + C.ruta + C.mas); await p.reload(); await p.waitForTimeout(4500);
      const mas = await p.evaluate((ks) => { const r = {}; document.querySelectorAll('.cfx-mm-pag').forEach((x) => x.querySelectorAll('.cfx-fila').forEach((b) => { if (ks.includes(b.dataset.k)) r[b.dataset.k] = x.dataset.cfxOi; })); return r; }, [...C.ops, C.queda[1]]);
      const ancho = await p.evaluate(() => document.documentElement.scrollWidth);
      await p.screenshot({ path: __dirname + '/capturas/g216p3-' + app + '.png' });
      const ia = await p.evaluate(async () => { try { if (window.CFX_MODULOS) await CFX_MODULOS.cargar(); for (let i = 0; i < 20 && !(window.CFX_IA && CFX_IA.acciones); i++) await new Promise((r) => setTimeout(r, 200)); return (await CFX_IA.acciones()).map((a) => a.t); } catch (e) { return ['ERR ' + e.message]; } });
      await p.goto(t.base + C.ruta); await p.waitForTimeout(3000);
      const L = await buscaTodo(), Q = (await busca(C.queda[1])).filter((y) => C.queda[2].test(y) && !/asistente/i.test(y)).length;
      return { mas, ancho, busca: L, queda: Q, ia: ia.filter((x) => C.re.test(x) || /^ERR/.test(x)), iaQueda: ia.some((x) => C.queda[2].test(x)) };
    };
    // El teléfono recordaba el ☰ Más de antes (con los módulos en Apagados) y todavía no lo abre: el buscador tampoco los nombra
    await p.goto(t.base + C.ruta); await p.waitForTimeout(2500);
    await p.evaluate((L) => localStorage.setItem('cfx-bus:' + location.pathname + ':menu', JSON.stringify(L)), C.ops.map((k) => ({ k, t: { arriendos: app === 'estaciona' ? 'Arriendos mensuales' : 'Arriendos', recurrentes: 'Arriendos recurrentes', ficha: 'Ficha técnica', garantias: 'Garantías', ofertas: 'Ofertas de clientes', tallas: 'Guía de tallas' }[k], d: '', e: '', g: 'Apagados', ic: '' })));
    await p.reload(); await p.waitForTimeout(3000);
    const viejo = await buscaTodo();
    const t1 = tienda(), m1 = await mirar();
    const ins = q(db, C.datos(C.neg)), t2 = tienda(), m2 = await mirar();  // con datos guardados vuelve a verlo
    base[app] = { antes, pisa, t1, t2, ins };
    const errs = t.errores.filter((e) => !/Failed to load resource|net::ERR_/.test(e)), solo = (m) => C.ops.filter((k) => m.mas[k]).join();
    ok(!viejo.length && m1.mas[C.queda[1]] && !solo(m1) && m1.ancho <= 320 && !m1.busca.length && m1.queda > 0 && !m1.ia.length && m1.iaQueda
      && solo(m2) === C.vuelve[1] && m2.busca.length > 0 && m2.busca.every((x) => x.toLowerCase().includes(C.vuelve[2])) && !errs.length, C.num + ') ' + app + ' ' + JSON.stringify([viejo, m1, m2]) + ' ' + errs.slice(0, 2).join('|'));
    await t.cerrar();
  }));
  ok(Object.entries(base).every(([a, b]) => { const C = CASOS[a]; return b.antes === C.ocultos.join() && b.pisa === C.ocultos.filter((k) => k !== C.muestra).join() && b.t1 === C.queda[0] && b.t2 === [C.queda[0], C.vuelve[0]].sort().join() && !b.ins; }), '1) bases ' + JSON.stringify(base));
  console.log(fallas ? '✗ ' + fallas + ' falla(s)' : '✓ g216p3 OK'); process.exit(fallas ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
