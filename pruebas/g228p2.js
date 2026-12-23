// 📐 G228 2/6 · DespegaPyme: lo que se arregló sigue parejo. Cada control falla con el diseño anterior.
//   Uso: node g228p2.js   (RAIZ=/otra/carpeta para mirar una copia vieja)
process.env.ANCHO = process.env.ANCHO || '320';
const { execSync } = require('child_process'), { abrir } = require('./h'), { APPS } = require('./pulido'), { medir } = require('./alineado');
const H = process.env.RAIZ || '/home/user', A = H + '/despegapyme', TK = 'tok123456789abcdef012345';
(async () => {
  let mal = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) mal++; };
  execSync(__dirname + '/base.sh ' + A + ' g228p2', { stdio: 'ignore' });
  const t = await abrir(A, 'g228p2', { dialogosApp: true }); await APPS.despega.cuentas(t);
  await t.sim.su('update public.pedidos set token=$1', [TK]);
  const { ctx, page: p } = await t.nuevo(); await APPS.despega.antes(ctx); await p.emulateMedia({ colorScheme: 'dark' });
  const ir = async (u, w = 1800) => { await p.goto('about:blank'); await p.goto(t.base + u); await p.waitForTimeout(w); await t.sinModales(p); };
  // El verde de la app con letra blanca espera la decisión de Josué: no cuenta aquí.
  const de = async (k) => (await medir(p)).filter((x) => x[0] === k && !/#ffffff sobre #(16a34a|7c80)/.test(x[2])).map((x) => x[1] + ' ' + x[2]);
  const lado = (s) => p.evaluate((q) => [...document.querySelectorAll(q)].filter((x) => x.getClientRects().length).map((x) => { const r = x.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height, d: r.right, b: r.bottom }; }), s);
  const control = async (n, f) => { try { await f(); } catch (e) { ok(false, n + ': ' + e.message.split('\n')[0]); } };

  await control('Contador', async () => { await ir('/contador/'); const c = await lado('.cfx-ct-no'); ok(c.length === 1 && c[0].x >= 8, 'Contador: "Link no válido" va en una tarjeta'); });
  await control('Tienda', async () => {
    await ir('/t/?s=ana'); let l = await lado('.t-vistas button'); ok(l.length && l.every((x) => x.h >= 40), 'Tienda: botones de vista de 40 px (' + (l[0] || {}).h + ')');
    await p.locator('.item .acc button:visible').filter({ hasText: 'Agregar' }).first().click(); await p.waitForTimeout(500); await p.locator('.seg button[data-t=pedido]').click(); await p.waitForTimeout(600);
    l = await lado('.qty button'); ok(l.length > 1 && l.every((x) => x.h >= 40), 'Tienda, pedido: − y + de 40 px (' + (l[0] || {}).h + ')');
    await ir('/t/?s=ana&p=p1', 2500); const z = (await lado('.cfx-hm-zona'))[0], b = (await lado('.t-barra'))[0]; ok(z.b - b.b < 3, 'Ficha: nada se asoma bajo la barra Agregar (' + Math.round(z.b - b.b) + ' px)');
  });
  await ir('/'); await p.fill('input[type=email]:visible', 'tienda@x.cl'); await p.fill('input[type=password]:visible', 'clave123'); await p.press('input[type=password]:visible', 'Enter'); await p.waitForTimeout(3500); await t.sinModales(p);
  await control('Caja', async () => {
    await ir('/apps/caja/'); let l = await lado('.pago button'); const f = {}; l.forEach((x) => { const k = Math.round(x.y); f[k] = (f[k] || 0) + x.w; }); const a = Object.values(f); ok(l.length && Math.max(...a) - Math.min(...a) < 8, 'Caja: los medios de pago llenan cada fila (' + a.map(Math.round) + ')');
    const toca = (r) => p.evaluate((q) => { const b = [...document.querySelectorAll('button, summary')].find((x) => new RegExp(q).test(x.textContent) && x.offsetParent); if (b) b.click(); }, r);
    await toca('^\\s*Productos y servicios'); await p.waitForTimeout(600); await toca('^\\s*Accesorios'); await p.waitForTimeout(600); await toca('Calcetines'); await p.waitForTimeout(700); await t.sinModales(p);
    l = await lado('.linea .qty button:not(.cn)'); ok(l.length === 2 && l.every((x) => x.h >= 40), 'Caja, venta: − y + de 40 px (' + (l[0] || {}).h + ')');
    await p.locator('#subtabs button').nth(2).click(); await p.waitForTimeout(900); const c = await de('contraste'); ok(!c.length, 'Caja, reporte: letra legible en oscuro ' + c.slice(0, 1));
  });
  await control('Diseños', async () => {
    await ir('/apps/fichas/'); await p.locator('#subtabs button').nth(4).click(); await p.waitForTimeout(900);
    ok(await p.evaluate(() => { const i = document.querySelector('#v-ajustes input[type=file], .view:not(.hidden) input[type=file]'); return ![...document.querySelectorAll('input[type=file]')].some((x) => x.getBoundingClientRect().width > 60 && x.offsetParent && getComputedStyle(x).opacity !== '0') && !!i; }), 'Diseños, ajustes: el logo se elige con "Subir foto", como en el resto');
  });
  await control('Pedidos', async () => {
    await ir('/apps/pedidos/'); await p.locator('button:visible').filter({ hasText: 'Detalle' }).first().click(); await p.waitForTimeout(800);
    const h = await p.evaluate(() => { const s = [...document.querySelectorAll('.cb-f span')].find((x) => x.textContent.trim() === 'Cliente'); const r = document.createRange(); r.selectNodeContents(s); return r.getClientRects().length; }); ok(h === 1, 'Detalle de compra: "Cliente" en una sola línea');
  });
  await control('Plan', async () => { await ir('/#modulos', 3000); const d = await p.evaluate(() => { const h = document.querySelector('.cfxp-oro h3'), i = h.querySelector('.ic-e').getBoundingClientRect(), r = document.createRange(); r.selectNodeContents(h.lastChild); const x = r.getBoundingClientRect(); return Math.abs((i.top + i.height / 2) - (x.top + x.height / 2)); }); ok(d < 3, 'Mi plan: la estrella y "Pro" en la misma línea (' + d.toFixed(1) + ' px)'); });
  await t.cerrar(); console.log(mal ? mal + ' con problema' : 'TODO OK'); process.exit(mal ? 1 : 0);
})();
