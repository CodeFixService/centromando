// G229 · 🗂️ 3 categorías + Ajustes · lo apagado no aparece · 🛒 Adquirir módulos · combos. Uso: node g229.js   (Despega; FALLA con el código viejo)
//   1) base: apagado → solo lo usa quien lo PAGÓ (ni regalo ni prueba), hasta que vence; el combo no nombra lo apagado, lo anota y entra solo al prenderse;
//      nombres de categorías (guardar, repetido y "Ajustes" = error); el pop-up no le sale a quien ya lo tiene;
//   2) ☰ Más del dueño: exactamente Ventas · Clientes · Mi negocio · Ajustes, sin candados; lo que se vende solo en Adquirir módulos; lo apagado en ninguna parte;
//   4) CM → Módulos → Fichas → ✏️ Nombres de las 3 categorías, a 320 px oscuro;
//   3) comprado → sale en su categoría · nombre y categoría cambiados en el CM → se ven en la app.
const { execSync } = require('child_process');
const { abrir } = require('./h'); const { APPS, entrar } = require('./apps6');
let fallas = 0;
const ok = (c, m) => { if (!c) { fallas++; console.log('✗ ' + m); } else console.log('✓ ' + m); };
(async () => {
  const [repo, db, prep] = APPS.despega;
  execSync(__dirname + '/base.sh ' + repo + ' ' + db, { stdio: 'ignore' });
  const t = await abrir(repo, db), p = t.page, su = t.sim.su;
  const [url, email] = await prep(t);
  const uno = async (q, a) => Object.values((await su(q, a))[0] || {})[0];
  const id = await uno('select id from public.profiles where email = $1', [email]);
  await su('create or replace function public.cfx_es_admin() returns void language plpgsql as $$ begin end $$');
  await su("update public.cfx_modulos_registro set prendido = true, estado = 'activo', oculto = false");
  await su(`update public.cfx_config set valor = valor || '{"activo": true}' where clave = 'modulos_venta'`);
  const on = (k, v) => su('select public.cfx_modulo_ficha_guardar($1, $2)', [k, JSON.stringify({ prendido: v })]);
  const de = (k) => uno('select public.cfx_modulo_de($1, $2)', [k, id]);
  const da = (k, d, o) => su('select public.cfx_modulos_dar($1, $2, $3, $4)', [id, k, d, o]);

  // ---------- 1) base ----------
  await da('sellos', 30, 'pago'); await da('chat', 30, 'prueba'); await on('sellos', false); await on('chat', false);
  const a1 = [await de('sellos'), await de('chat')];
  await su("update public.cfx_modulos_negocio set hasta = now() - interval '1 day' where negocio = $1", [id]);
  const a2 = await de('sellos');
  ok(a1[0] === true && a1[1] === false && a2 === false, '1a) apagado: quien lo pagó sigue (' + a1[0] + '), la prueba no (' + a1[1] + '), vencido no (' + a2 + ')');
  await su('delete from public.cfx_modulos_negocio'); await su('delete from public.cfx_modulos_historial');
  await da('basico', 30, 'pago');
  const b1 = [await de('cupones'), await de('sellos')]; await on('sellos', true); const b2 = await de('sellos');
  const quedan = await uno('select count(*)::int from public.cfx_modulos_pendientes');
  ok(b1[0] && !b1[1] && b2 && quedan === 0, '1b) combo Básico con Sellos apagado: cupones ' + b1[0] + ', sellos ' + b1[1] + ' → al prenderlo entra solo: ' + b2);
  const err = async (x) => { try { await su('select public.cfx_modulos_categorias_guardar($1)', [JSON.stringify(x)]); return ''; } catch (e) { return e.message; } };
  const e1 = await err({ ventas: 'Clientes' }), e2 = await err({ ventas: 'Ajustes' }), e3 = await err({ ventas: 'Vender' }); await err({});
  ok(/distinto/.test(e1) && /distinto/.test(e2) && !e3, '1c) nombres: repetido y "Ajustes" dan error, uno nuevo se guarda');
  const pop = async () => { const c = await t.sim.pool.connect(); try { await c.query("select set_config('request.jwt.claim.sub', $1, false)", [id]); return (await c.query('select public.cfx_lanzamientos_para_mi() r')).rows[0].r; } finally { await c.query("select set_config('request.jwt.claim.sub', '', false)"); c.release(); } };
  await su("update public.cfx_modulos_registro set lanzado_at = now() where clave = 'cupones'"); const p1 = await pop();
  await su("update public.cfx_modulos_registro set lanzado_at = null where clave = 'cupones'"); await su("update public.cfx_modulos_registro set lanzado_at = now() where clave = 'encargos'"); const p2 = await pop();
  await su('update public.cfx_modulos_registro set lanzado_at = null');
  ok(!p1 && p2 && p2.clave === 'encargos', '1d) pop-up: no sale de lo que ya tiene; sí de lo que no (' + (p2 && p2.clave) + ')');
  await su('delete from public.cfx_modulos_negocio'); await su('delete from public.cfx_modulos_historial');

  // ---------- 2) menú y tienda ----------
  await on('courier', false); await on('sellos', false);
  await entrar(p, t.base, url, email, 'clave123');
  const ver = async (h) => { await p.goto(t.base + '/' + h); await p.reload(); await p.waitForTimeout(3500); await t.sinModales().catch(() => {}); };
  const menu = () => p.evaluate(() => ({ tabs: [...document.querySelectorAll('.cfx-mm-tab')].map((b) => b.textContent.trim()), candado: /🔒|Apagados/.test(document.querySelector('#miPerfil').textContent),
    m: Object.fromEntries([...document.querySelectorAll('.cfx-mm-pag')].map((x) => [x.dataset.cfxOi, [...x.querySelectorAll('.cfx-fila')].map((b) => b.dataset.k)])), suelta: [...document.querySelectorAll('#cEquipo, #cPlan, #cModulos')].some((x) => x.offsetParent), ancho: document.documentElement.scrollWidth <= innerWidth + 1 }));
  await ver('#ajustes'); const m1 = await menu(); await t.foto('g229-menu');
  const ks = Object.values(m1.m).flat();
  ok(m1.tabs.length === 4 && /^Ventas$/.test(m1.tabs[0]) && m1.tabs[1] === 'Clientes' && m1.tabs[2] === 'Mi negocio' && /Ajustes/.test(m1.tabs[3]) && !m1.candado && !m1.suelta && m1.ancho && ks.includes('modulos')
    && !['giftcards', 'courier', 'encargos', 'n-ticket'].some((k) => ks.includes(k)), '2a) ☰ Más: ' + m1.tabs.join(' · ') + ' ' + JSON.stringify(m1.m));
  await ver('#modulos'); await p.waitForTimeout(1500);
  const T = await p.evaluate(() => { const z = document.querySelector('#modTienda'); return { vis: !!z.offsetParent, packs: [...z.querySelectorAll('.cfxm-pack h3')].map((x) => x.textContent.trim()), mods: [...z.querySelectorAll('[data-mod]')].map((x) => x.dataset.mod),
    cats: [...z.querySelectorAll('.cfxm-cat')].map((x) => x.textContent.trim()), txt: z.textContent }; });
  await t.foto('g229-adquirir');
  ok(T.vis && T.packs.length === 3 && /Pro$/.test(T.packs[2]) && T.mods.includes('giftcards') && !T.mods.includes('courier') && !T.mods.includes('sellos') && !/Chilexpress|sellos/i.test(T.txt) && T.cats.length === 3,
    '2b) Adquirir módulos: ' + T.packs.join(' / ') + ' · ' + T.mods.length + ' sueltos · ' + T.cats.join(', '));
  await ver('#plan'); await p.waitForTimeout(1500); await t.foto('g229-plan');
  const cb = p.locator('[data-cfxp-combos]'); const hay = await cb.count() === 1 && await p.locator('[data-cfxp-pagar]').count() === 0;
  if (hay) { await cb.click(); await p.waitForTimeout(1500); }
  ok(hay && await p.evaluate(() => !!document.querySelector('#modTienda').offsetParent), '2c) Mi plan: Pro lleva a los combos (ya no se vende aparte)');
  await ver('#courier'); const c1 = await p.evaluate(() => ({ dlg: !!document.querySelector('dialog[open]'), t: document.body.innerText }));
  ok(!c1.dlg && !/soporte por|Escríbenos por/.test(c1.t), '2d) link viejo a un módulo apagado: sin ventana ni "escribe a soporte"');

  // ---------- 3) comprado y personalizado ----------
  await da('giftcards', 30, 'pago'); await su('select public.cfx_modulos_categorias_guardar($1)', ['{"ventas":"Vender"}']); await su('select public.cfx_modulo_ficha_guardar($1, $2)', ['giftcards', '{"categoria":"ventas"}']);
  await ver('#ajustes'); const m2 = await menu();
  ok(m2.tabs[0] === 'Vender' && m2.tabs.length === 4 && (m2.m.Vender || []).includes('giftcards'), '3) comprado → en su categoría, con el nombre y lugar del CM: ' + m2.tabs.join(' · '));
  const errs = t.errores.filter((e) => !/Failed to load resource|net::ERR_/.test(e)); ok(!errs.length, 'sin errores en pantalla' + (errs.length ? ': ' + errs.slice(0, 4).join(' | ') : ''));
  await t.cerrar();

  // ---------- 4) CM: ✏️ nombres de las categorías (página real del panel, sin base) ----------
  const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), CM = path.join(__dirname, '..');
  const b = await chromium.launch(), q = await b.newPage({ viewport: { width: 320, height: 760 }, colorScheme: 'dark' }), er = []; q.on('pageerror', (e) => er.push(String(e)));
  const css = (fs.readFileSync(CM + '/admin/index.html', 'utf8').match(/<link[^>]+rel="stylesheet"[^>]*>/g) || []).map((l) => /href="([^"?]+)/.exec(l)[1]).filter((h) => !/^http/.test(h));
  await q.setContent('<html class="cfx-oscuro" data-tema="oscuro"><body><main id="z"></main></body></html>');
  for (const h of css) await q.addStyleTag({ content: fs.readFileSync(path.join(CM, 'admin', h), 'utf8') });
  await q.addScriptTag({ path: CM + '/shared/iconos.js' });
  await q.evaluate(() => { const esc = (x) => String(x).replace(/</g, '&lt;'); window.CFX_ESC = esc;
    window.App = { esc, toast() {}, confirmar: async () => true, modal(h) { const d = document.createElement('dialog'); d.innerHTML = h; document.body.appendChild(d); d.showModal(); return d; } }; });
  await q.addScriptTag({ path: CM + '/admin/modulos.js' });
  const cm = await q.evaluate(async () => {
    const C = (n) => [['ventas', 'Ventas'], ['clientes', 'Clientes'], ['negocio', 'Mi negocio']].map(([k, f]) => ({ k, fabrica: f, nombre: (n || {})[k] || f, emoji: '🏪', detalle: 'x', ico: 'tienda' }));
    let D = { on: true, registro: 1, config: {}, apagado_respeta: true, categorias: C(), fichas: [{ clave: 'chat', icono: '💬', nombre: 'Chat', estado: 'activo', prendido: true, cat: 'ventas' }] }; const pedidos = [];
    ModulosCM.render(document.getElementById('z'), { nombre: 'Despega', rpc: async (f, a) => { if (f === 'cfx_modulos_categorias_guardar') { pedidos.push(a.p); D = Object.assign({}, D, { categorias: C(a.p) }); } return D; } });
    const esp = (ms) => new Promise((r) => setTimeout(r, ms)); await esp(400);
    let x = document.querySelector('#mCats'); if (!x) { const f = document.querySelector('[data-t=fichas]'); if (f) f.click(); await esp(400); x = document.querySelector('#mCats'); }
    if (!x) return { falta: document.body.innerText.slice(0, 200) };
    x.click(); await esp(300); const I = [...document.querySelectorAll('[data-cat-n]')]; I[0].value = 'Vender';
    window.__p = pedidos; return { n: I.length, ancho: document.documentElement.scrollWidth };
  });
  await q.screenshot({ path: __dirname + '/capturas/g229-cm.png' });
  if (cm.n) { await q.click('#cOk'); await q.waitForTimeout(400); }
  const g = await q.evaluate(() => ({ p: (window.__p || [])[0], cab: /Vender/.test(document.querySelector('#z').textContent) }));
  await b.close();
  ok(cm.n === 3 && cm.ancho <= 320 && g.p && g.p.ventas === 'Vender' && g.cab && !er.length, '4) CM a 320 px: ✏️ 3 nombres, guarda y se ve ' + JSON.stringify([cm, g, er]));
  console.log(fallas ? '❌ ' + fallas + ' falla(s)' : '✅ g229 OK'); process.exit(fallas ? 1 : 0);
})().catch((e) => { console.log('✗ ' + (e && e.stack || e)); process.exit(1); });
