// G242 · ⚡ Billetera rápida: Caja, Por mes / Por día y cambiar de billetera, con la demora de un teléfono (180 ms por consulta).
// FALLA con el código viejo (1.21.221). Uso: NODE_PATH=$(npm root -g) node g242.js   (MEDIR=1 solo muestra los tiempos)
const { abrir } = require('./h'); const { APPS, entrar, execSync } = require('./apps6');
let f = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c && !process.env.MEDIR) f++; };
(async () => {
  const REPO = process.env.REPO || '/home/user/emprendedor', DB = 'p_g242', DEMORA = 180;
  execSync(__dirname + '/base.sh ' + REPO + ' ' + DB, { stdio: 'ignore' });
  const t = await abrir(REPO, DB, { dialogosApp: true }), p = t.page, su = t.sim.su;
  let log = [], lento = false, t0 = 0;
  await t.ctx.route(/supabase\.co\/(rest|auth|storage)/, async (r) => { if (r.request().method() !== 'OPTIONS') log.push((Date.now() - t0) + ' ' + r.request().url().replace(/.*\/v1\//, '').slice(0, 46)); if (lento) await new Promise((z) => setTimeout(z, DEMORA)); return r.fallback(); });
  // Milisegundos desde que se toca hasta que se ve `sel`.
  const mide = async (nombre, accion, sel) => { await p.waitForTimeout(1500); log = []; t0 = Date.now(); await accion(); await p.waitForFunction((x) => { const e = document.querySelector(x); return e && e.getClientRects().length; }, sel, { polling: 30, timeout: 20000 }); const ms = Date.now() - t0; const n = log.length; if (process.env.MEDIR) console.log('\n' + nombre + ': ' + ms + ' ms\n  ' + log.slice(0, n).join('\n  ')); return ms; };
  try {
    const [url, correo] = await APPS.billetera[2](t);
    const neg = (await su('select id, dueno from public.negocios'))[0];
    const hoy = (await su("select (now() at time zone 'America/Santiago')::date::text d"))[0].d;
    const ant = (await su("select to_char(date_trunc('month', $1::date) - interval '1 day', 'YYYY-MM') m", [hoy]))[0].m;
    await su("insert into public.caja (id, negocio, tipo, monto, categoria, medio, fecha) select gen_random_uuid(), $1, case when i % 3 = 0 then 'gasto' else 'ingreso' end, 1000 + i, 'Ventas', 'efectivo', ($2 || '-01')::date + (i % 28) * interval '1 day' + interval '15 hours' from generate_series(1, 600) i", [neg.id, ant]);
    await su("insert into public.caja (id, negocio, tipo, monto, categoria, medio, fecha) values (gen_random_uuid(), $1, 'ingreso', 5000, 'Ventas', 'efectivo', now())", [neg.id]);
    const b2 = (await su("insert into public.negocios (nombre, rubro, dueno, de) values ('Feria', 'feria', $1, $2) returning id", [neg.dueno, neg.id]))[0].id;
    await su("insert into public.miembros (negocio, usuario, rol) values ($1, $2, 'dueno') on conflict do nothing", [b2, neg.dueno]);
    await entrar(p, t.base, url, correo, 'clave123'); await p.waitForTimeout(2500); await t.sinModales(p);
    const cdp = await t.ctx.newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 }); lento = true;
    const ir = (h) => () => p.evaluate((x) => { location.hash = x; }, h);
    const m = {};
    m.caja1 = await mide('Entrar a Caja', ir('caja/' + ant), '#cjMovs .dia-mov');
    m.dia1 = await mide('Por día, 1ª vez', () => p.click('#cjModo .chip:has-text("Por día")'), '#cjDiaMovs');
    m.mes2 = await mide('Volver a Por mes', () => p.click('#cjModo .chip:has-text("Por mes")'), '#cjMovs .dia-mov');
    m.dia2 = await mide('Por día, 2ª vez', () => p.click('#cjModo .chip:has-text("Por día")'), '#cjDiaMovs');
    await mide('ir a inicio', ir('inicio'), '.kpi.hero');
    const cambia = (id) => async () => { await p.evaluate(([u, x]) => { const k = 'lc-billetera-' + u; if (x) localStorage.setItem(k, JSON.stringify(x)); else localStorage.removeItem(k); }, [neg.dueno, id]); await p.reload({ waitUntil: 'commit' }); };
    m.bill1 = await mide('Cambiar de billetera, 1ª vez', cambia(b2), '.kpi.hero');
    const de = (x) => Number((log.find((l) => l.includes(x)) || '99999').split(' ')[0]), juntas = de('rpc/tablero') - de('rpc/mi_estado') < 150 && de('rpc/mis_modulos') - de('rpc/mi_estado') < 150;
    m.bill2 = await mide('Volver a la principal', cambia(null), '.kpi.hero');
    console.log(JSON.stringify(m));
    ok(m.mes2 < 450, 'volver a Por mes no espera al servidor: ' + m.mes2 + ' ms');
    ok(m.dia2 < 300, 'volver a Por día no espera al servidor: ' + m.dia2 + ' ms');
    ok(juntas, 'al cambiar de billetera todo se pide junto');
    // Anotar algo bota lo guardado: el total nuevo se ve sin pasar por el viejo.
    await p.evaluate(() => { location.hash = 'caja/' + new Date().toLocaleDateString('en-CA', { timeZone: 'America/Santiago' }).slice(0, 7); }); await p.locator('#cjMovs .dia-mov').first().waitFor();
    const bal = () => p.locator('.kpi.hero .grande').innerText(), antes = await bal();
    await su("insert into public.caja (id, negocio, tipo, monto, categoria, medio, fecha) values (gen_random_uuid(), $1, 'ingreso', 777, 'Ventas', 'efectivo', now())", [neg.id]);
    await p.evaluate(() => { location.hash = 'mas'; }); await p.waitForTimeout(500); await p.evaluate(() => { history.back(); }); await p.waitForTimeout(1800);
    ok(antes !== await bal() && /5\.777/.test(await bal()), 'si algo cambió, se actualiza solo: ' + antes + ' → ' + await bal());
    const err = t.errores.filter((e) => !/net::|fonts|Failed to load|favicon/.test(e)); ok(!err.length, 'sin errores de consola ' + err.slice(0, 2).join(' | '));
  } catch (e) { ok(false, e.stack.split('\n').slice(0, 4).join(' ')); f++; }
  await t.cerrar(); process.exit(f ? 1 : 0);
})();
