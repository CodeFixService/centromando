// G229 · 🗂️ 3 categorías + Ajustes en Reservaki, Billetera, BiciTaller y Estaciona (Despega: g229.js). Uso: node g229b.js [app]   (sin app: las 4, una por una). FALLA con el código viejo.
//   1) dueño Free a 320 px: Más = Ventas · Clientes · Mi negocio · Ajustes, sin candados ni "Apagados"; lo que se vende y no tiene no sale; 🛒 Adquirir módulos sí;
//   2) la tienda: 3 combos (el último 💎 Pro) y sueltos, sin lo apagado; Mi plan lleva a los combos;
//   3) comprado → sale en el Más; apagado y pagado → sigue; apagado sin pagar → no. Cero errores en pantalla.
const { execSync } = require('child_process');
const { abrir } = require('./h'); const { APPS, entrar } = require('./apps6');
let fallas = 0;
const ok = (c, m) => { if (!c) { fallas++; console.log('✗ ' + m); } else console.log('✓ ' + m); };
// ruta del Más, hoja de módulos, hoja del plan, [módulo de prueba, su opción del Más], módulo que se apaga
const C = {
  barberia: ['equipo/#mas', 'modulos', 'premium', ['giftcards', 'giftcards'], 'portafolio'],
  billetera: ['app/#mas', 'modulos', 'premium', ['gastos_fijos', 'fijos'], 'contador'],
  bicitaller: ['taller/#mas', 'modulos', 'premium', ['pasaporte', 'pasaporte'], 'garantias'],
  estaciona: ['#/mas', 'modulos', 'premium', ['tarifas', 'tarifas'], 'frecuentes'],
};
(async () => {
  for (const app of (process.argv[2] ? [process.argv[2]] : Object.keys(C))) {
    const [repo, , prep] = APPS[app], db = 'g229b_' + app, [mas, kMod, kPlan, [mod, op], off] = C[app];
    execSync(__dirname + '/base.sh ' + repo + ' ' + db, { stdio: 'ignore' }); process.env.ANCHO = '320';
    const t = await abrir(repo, db), p = t.page, su = t.sim.su;
    try {
      const [url, email, sel, tab] = await prep(t);
      const neg = (await su('select public.cfx_negocio_cuenta(id) n from auth.users where email = $1', [email]))[0].n;
      await su("update public.cfx_modulos_registro set prendido = true, estado = 'activo'"); await su('update public.cfx_modulos_registro set prendido = false where clave = $1', [off]);
      await su(`update public.cfx_config set valor = valor || '{"activo": true}' where clave = 'modulos_venta'`);
      await entrar(p, t.base, url, email, 'clave123', sel, tab);
      const ver = async () => { await p.goto(t.base + '/' + mas); await p.reload(); await p.waitForTimeout(4500); await t.sinModales(p).catch(() => {}); };
      const menu = () => p.evaluate(() => ({ tabs: [...document.querySelectorAll('.cfx-mm-tab')].map((b) => b.textContent.trim()), ks: [...document.querySelectorAll('.cfx-mm-pag .cfx-fila')].map((b) => b.dataset.k),
        candado: /🔒|Apagados/.test((document.querySelector('.cfx-mmas') || {}).textContent || '🔒'), ancho: document.documentElement.scrollWidth <= innerWidth + 1 }));
      const abre = async (k) => { await p.evaluate((x) => document.querySelector('.cfx-mm-pag .cfx-fila[data-k="' + x + '"]').click(), k); await p.waitForTimeout(3500); };
      await ver(); const m = await menu(); await t.foto('g229b-' + app + '-menu', p);
      ok(m.tabs.slice(0, 3).join() === 'Ventas,Clientes,Mi negocio' && m.tabs.length === 4 && /Ajustes/.test(m.tabs[3]) && !m.candado && m.ancho && m.ks.includes(kMod) && !m.ks.includes(op), app + ' 1) ' + m.tabs.join(' · ') + ' ' + m.ks.join(','));
      await abre(kMod);
      const T = await p.evaluate(() => { const v = (x) => x.getClientRects().length; return { packs: [...document.querySelectorAll('.cfxm-pack h3')].filter(v).map((x) => x.textContent.trim()), mods: [...document.querySelectorAll('.cfxm [data-mod], [data-mod].cfxm-mod, [data-mod]')].filter(v).map((x) => x.dataset.mod), ancho: document.documentElement.scrollWidth <= innerWidth + 1 }; });
      await p.screenshot({ path: __dirname + '/capturas/g229b-' + app + '-tienda.png' });
      const arriba = await p.evaluate(() => { const a = [...document.querySelectorAll('.cfxm-pack')].find((x) => x.getClientRects().length), e = document.querySelector('.cfxm-eqz'); return !!a && (!e || !e.getClientRects().length || a.getBoundingClientRect().top < e.getBoundingClientRect().top); });
      await ver(); await abre(kPlan);
      const cb = await p.locator('[data-cfxp-combos]:visible').count(), sueltoPlan = await p.locator('.cfxm-pack:visible').count(); if (cb) { await p.locator('[data-cfxp-combos]:visible').first().click(); await p.waitForTimeout(3000); }
      const pk = await p.locator('.cfxm-pack:visible').count();
      ok(T.packs.length === 3 && /Pro$/.test(T.packs[2]) && T.mods.includes(mod) && !T.mods.includes(off) && T.ancho && arriba && cb === 1 && !sueltoPlan && pk === 3, app + ' 2) ' + T.packs.join(' / ') + ' · ' + T.mods.length + ' sueltos · combos arriba ' + arriba + ' · plan → combos ' + JSON.stringify([cb, sueltoPlan, pk]));
      await su('select public.cfx_modulos_dar($1, $2, 30, $3)', [neg, mod, 'pago']); await ver(); const a = (await menu()).ks.includes(op);
      await su('update public.cfx_modulos_registro set prendido = false where clave = $1', [mod]); await ver(); const b = (await menu()).ks.includes(op);
      await su('delete from public.cfx_modulos_negocio'); await su('delete from public.cfx_modulos_historial'); await ver(); const c = (await menu()).ks.includes(op);
      const errs = t.errores.filter((e) => !/Failed to load resource|net::ERR_/.test(e));
      ok(a && b && !c && !errs.length, app + ' 3) ' + mod + ': comprado ' + a + ' · apagado y pagado ' + b + ' · sin pagar ' + c + (errs.length ? ' · errores: ' + errs.slice(0, 3).join(' | ') : ''));
    } catch (e) { ok(false, app + ': ' + (e.stack || e).slice(0, 500)); await p.screenshot({ path: __dirname + '/capturas/g229b-' + app + '-error.png' }).catch(() => {}); }
    await t.cerrar();
  }
  console.log(fallas ? '❌ ' + fallas + ' falla(s)' : '✅ g229b OK'); process.exit(fallas ? 1 : 0);
})().catch((e) => { console.log('✗ ' + (e && e.stack || e)); process.exit(1); });
