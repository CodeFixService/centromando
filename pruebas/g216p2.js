// G216 parte 2 · 🙈 Despega y Reservaki sin 📋 ficha ni 📅 arriendos. 3 verificaciones, todas FALLAN con lo viejo (instalar.sql sin cfx_modulos_ocultos_fabrica):
//   1) bases: ocultos de fábrica solo esos dos; fuera de la tienda; quien tiene datos lo sigue viendo; re-instalar no pisa lo que Josué eligió en el CM;
//   2) Despega y 3) Reservaki a 320 px oscuro: ☰ Más (ni en Apagados), 🔎 buscador y 🧠 Asistente no los nombran (tampoco si el teléfono los recordaba);
//      con datos guardados la opción vuelve.
// Uso: node g216p2.js
const { execSync } = require('child_process'), fs = require('fs');
const { abrir } = require('./h'), { APPS, entrar } = require('./apps6');
let fallas = 0; const ok = (c, m) => { if (!c) fallas++; console.log((c ? '✓ ' : '✗ ') + m); };
const PSQL = 'psql -h ' + (process.env.PGHOST || '/var/tmp/pgb') + ' -p ' + (process.env.PGPORT || 54329) + ' -U postgres -tA -v ON_ERROR_STOP=1 -q -d ';
const q = (db, s) => { try { return execSync(PSQL + db, { input: s, stdio: ['pipe', 'pipe', 'pipe'] }).toString().trim().split('\n').pop() || ''; } catch (e) { return 'ERR ' + String(e.stderr || e.message).split('\n').find((l) => /ERROR/.test(l)); } };
const NEG = { despega: '(select public.cfx_negocio_cuenta(id) from public.profiles order by created_at desc limit 1)', barberia: "(select public.cfx_negocio_cuenta(id) from public.profiles where email = 'dueno@x.cl')" };
process.env.ANCHO = '320';
(async () => {
  const base = {};
  await Promise.all([['despega', 2], ['barberia', 3]].map(async ([app, num]) => {
    const repo = APPS[app][0], db = 'g216p2_' + app;
    execSync(__dirname + '/base.sh ' + repo + ' ' + db, { stdio: 'ignore' });
    const ocultos = () => q(db, 'select string_agg(clave, \',\' order by clave) from public.cfx_modulos_registro where oculto');
    // La línea de fábrica tal como está en el instalar.sql de la app (así se prueba la que se publica)
    const linea = (fs.readFileSync(repo + '/supabase/instalar.sql', 'utf8').match(/^do \$\$ begin perform public\.cfx_modulos_ocultos_fabrica.*$/m) || [''])[0];
    const antes = ocultos(); q(db, "update public.cfx_modulos_registro set oculto = false where clave = 'ficha'"); q(db, linea || 'select 1');
    const pisa = ocultos(); q(db, "update public.cfx_modulos_registro set oculto = null where clave = 'ficha'"); q(db, linea || 'select 1');
    q(db, "update public.cfx_modulos_registro set prendido = true, estado = 'activo'");

    const t = await abrir(repo, db), p = t.page, [url, correo] = await APPS[app][2](t);
    await p.emulateMedia({ colorScheme: 'dark' });
    // El teléfono recordaba el ☰ Más viejo (antes de esta versión)
    await entrar(p, t.base, url, correo, 'clave123');
    const N = NEG[app], como = `select set_config('request.jwt.claim.sub', (select id::text from public.profiles where email = '${correo}'), false);`;
    const tienda = () => { try { return JSON.parse(q(db, como + 'select public.cfx_modulos_tienda()')).modulos.map((x) => x.clave).filter((k) => /^(ficha|arriendos|garantias)$/.test(k)).sort().join(); } catch (e) { return String(e.message); } };
    const dar = (k) => { if (app === 'despega') q(db, `insert into public.cfx_modulos_negocio (negocio, modulo, hasta, origen) values (${N}, '${k}', now() + interval '30 days', 'pago') on conflict do nothing`); };  // G229: en el Más sale lo que tiene
    dar('garantias');
    const mirar = async () => {
      await p.goto(t.base + (app === 'despega' ? '/' : '/equipo/') + '#mas'); await p.reload(); await p.waitForTimeout(4500);
      const mas = await p.evaluate(() => { const r = {}; document.querySelectorAll('.cfx-mm-pag').forEach((x) => x.querySelectorAll('.cfx-fila').forEach((b) => { if (/^(ficha|arriendos|garantias)$/.test(b.dataset.k)) r[b.dataset.k] = x.dataset.cfxOi; })); return r; });
      const ancho = await p.evaluate(() => document.documentElement.scrollWidth);
      await p.screenshot({ path: __dirname + '/capturas/g216p2-' + app + '.png' });
      const ia = await p.evaluate(async () => { try { if (window.CFX_MODULOS) await CFX_MODULOS.cargar(); for (let i = 0; i < 20 && !(window.CFX_IA && CFX_IA.acciones); i++) await new Promise((r) => setTimeout(r, 200)); return (await CFX_IA.acciones()).map((a) => a.t).filter((x) => /ficha t[eé]cnica|arriendo|garant/i.test(x)); } catch (e) { return ['ERR ' + e.message]; } });
      await p.goto(t.base + (app === 'despega' ? '/' : '/equipo/')); await p.waitForTimeout(3000);
      const busca = async (x) => { const i = p.locator('.cfx-bus-q:visible').first(); await i.fill(x); await p.waitForTimeout(1200); return p.evaluate(() => [...document.querySelectorAll('.cfx-bus-it')].map((b) => b.textContent.trim())); };
      const L = [...await busca('arriendos'), ...await busca('ficha tecnica')].filter((x) => /ficha t[eé]cnica|arriendos/i.test(x) && !/asistente/i.test(x)).length, G = (await busca('garantias')).filter((x) => /garant/i.test(x) && !/asistente/i.test(x)).length;
      return { mas, ancho, ia, busca: L, garantias: G };
    };
    await p.evaluate(() => Object.keys(localStorage).filter((k) => /:menu$/.test(k)).forEach((k) => localStorage.setItem(k, JSON.stringify([{ k: 'arriendos', t: 'Arriendos', d: '', e: '', g: 'Vender más', ic: '' }, { k: 'ficha', t: 'Ficha técnica', d: '', e: '', g: 'Vender más', ic: '' }]))));
    const t1 = tienda(), m1 = await mirar();
    // Un negocio con datos guardados: vuelve a verlo (con candado, como antes)
    const ins = q(db, `insert into public.cfx_fichas_cfg (negocio) values (${N})`); dar('ficha'); const t2 = tienda(), m2 = await mirar();
    base[app] = { antes, pisa, t1, t2, ins };
    const errs = t.errores.filter((e) => !/Failed to load resource|net::ERR_/.test(e));
    ok(m1.mas.garantias && !m1.mas.ficha && !m1.mas.arriendos && m1.ancho <= 320 && !m1.busca && m1.garantias > 0 && m1.ia.some((x) => /garant/i.test(x)) && !m1.ia.some((x) => /ficha|arriendo/i.test(x))
      && m2.mas.ficha && !m2.mas.arriendos && m2.busca > 0 && !errs.length, num + ') ' + app + ' ' + JSON.stringify([m1, m2]) + ' ' + errs.slice(0, 2).join('|'));
    await t.cerrar();
  }));
  ok(Object.values(base).every((b) => b.antes === 'arriendos,ficha' && b.pisa === 'arriendos' && b.t1 === 'garantias' && b.t2 === 'ficha,garantias' && !b.ins), '1) bases ' + JSON.stringify(base));
  console.log(fallas ? '✗ ' + fallas + ' falla(s)' : '✓ g216p2 OK'); process.exit(fallas ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
