// G215 · Módulos: candados claros en Despega y la lista "En espera" del CM en el teléfono. Uso: node g215.js
// 3 verificaciones, todas FALLAN con el código viejo:
//   1) Despega Free con la venta prendida: los módulos sin comprar van juntos en la pestaña "Apagados" (con candado) y NO en su categoría; "Vender en redes"
//      muestra el candado; al tener el derecho pasa solo a "Atraer clientes" y se abre;
//   2) la demo del módulo: ✕ redondo (40×40), sin anillo al abrir, sin tapar el texto, y dice por qué ya lo tiene;
//   3) CM → Lanzamientos a 360 px: nombres sin cortar letra a letra, ícono sin repetir, botones redondos iguales y aviso si la venta está apagada.
const { execSync } = require('child_process');
const { abrir } = require('./h'); const { APPS, entrar } = require('./apps6');
let fallas = 0;
const ok = (c, m) => { if (!c) { fallas++; console.log('✗ ' + m); } else console.log('✓ ' + m); };
const menu = (p) => p.evaluate(() => { const r = {}; document.querySelectorAll('.cfx-mm-pag').forEach((x) => { r[x.dataset.cfxOi] = [...x.querySelectorAll('.cfx-fila')].map((b) => b.dataset.k); }); return r; });
(async () => {
  const [repo, db, prep] = APPS.despega;
  execSync(__dirname + '/base.sh ' + repo + ' ' + db, { stdio: 'ignore' });
  const t = await abrir(repo, db), p = t.page;
  const [url, email] = await prep(t);
  await t.sim.su(`update public.cfx_modulos_registro set prendido = true, estado = 'activo'`);
  await t.sim.su(`update public.cfx_config set valor = valor || '{"activo": true}' where clave = 'modulos_venta'`);
  await entrar(p, t.base, url, email, 'clave123');
  const ver = async (h) => { await p.goto(t.base + '/' + h); await p.reload(); await p.waitForTimeout(3500); if (t.sinModales) await t.sinModales().catch(() => {}); };
  await ver('#ajustes');
  const m1 = await menu(p); await p.evaluate(() => { const b = [...document.querySelectorAll('.cfx-mm-tab')].find((x) => /Apagados/.test(x.textContent)); if (b) b.click(); }); await p.waitForTimeout(900);
  await t.foto('g215-apagados');
  await ver('#redes'); const r1 = await p.evaluate(() => document.querySelector('#redesBody').textContent); await t.foto('g215-redes');
  await t.sim.su(`insert into public.cfx_modulos_negocio (negocio, modulo, hasta, origen) select id, 'redes', now() + interval '30 days', 'transicion' from public.profiles where email = '${email}'`);
  await ver('#ajustes'); const m2 = await menu(p);
  await ver('#redes'); const r2 = await p.evaluate(() => document.querySelector('#redesBody').textContent);
  const ap = m1.Apagados || [], otros = Object.entries(m1).filter(([g]) => g !== 'Apagados').flatMap(([, l]) => l);
  ok(['giftcards', 'carritos', 'equipo', 'redes', 'encargos', 'n-ticket', 'n-grafico'].every((k) => ap.includes(k) && !otros.includes(k)) && /módulo/.test(r1) && !/Mensaje de bienvenida/.test(r1)
    && !(m2.Apagados || []).includes('redes') && (m2['Atraer clientes'] || []).includes('redes') && /Mensaje de bienvenida/.test(r2), '1) Apagados: ' + ap.join(',') + ' · con derecho: ' + Object.entries(m2).find(([, l]) => l.includes('redes'))?.[0]);

  await ver(''); // demo de un módulo que ya tiene, con el color lima de la captura
  await p.evaluate(() => { const s = document.documentElement.style; s.setProperty('--brand', '#c8ec6c'); s.setProperty('--brand-ink', '#0f172a');
    return CFX_MODULOS_TIENDA.probar('redes', { rpc: (f, a) => Cuenta.rpc(f, a) }); });
  await p.waitForTimeout(3500);
  const d = await p.evaluate(() => { const x = document.querySelector('.cfxd-x'), s = document.querySelector('dialog.cfxd .cfxd-sub'), b = x.getBoundingClientRect(), R = document.createRange(); R.selectNodeContents(s);
    const choca = [...R.getClientRects()].some((q) => q.right > b.left && q.left < b.right && q.bottom > b.top && q.top < b.bottom);
    return { w: Math.round(b.width), h: Math.round(b.height), anillo: getComputedStyle(x).outlineStyle, choca, esta: (document.querySelector('.cfxd-esta') || {}).textContent || '' }; });
  await p.screenshot({ path: __dirname + '/capturas/g215-demo.png' });
  ok(d.w === 40 && d.h === 40 && d.anillo === 'none' && !d.choca && /regalo de bienvenida/.test(d.esta), '2) demo ' + JSON.stringify(d));
  const errs = t.errores.filter((e) => !/Failed to load resource|net::ERR_/.test(e)); if (errs.length) ok(false, 'errores: ' + errs.slice(0, 4).join(' | '));
  if (t.cerrar) await t.cerrar();

  // 3) CM con datos de ejemplo (sin base): la página real del panel con sus estilos
  const { chromium } = require('playwright'), fs = require('fs'), CM = require('path').join(__dirname, '..');
  const b = await chromium.launch(), q = await b.newPage({ viewport: { width: 360, height: 800 }, colorScheme: 'dark' });
  const css = (fs.readFileSync(CM + '/admin/index.html', 'utf8').match(/<link[^>]+rel="stylesheet"[^>]*>/g) || []).map((l) => /href="([^"?]+)/.exec(l)[1]).filter((h) => !/^http/.test(h));
  await q.setContent('<html class="cfx-oscuro" data-tema="oscuro"><body><main id="z"></main></body></html>');
  for (const h of css) await q.addStyleTag({ content: fs.readFileSync(require('path').join(CM, 'admin', h), 'utf8') });
  await q.addScriptTag({ path: CM + '/shared/iconos.js' });
  await q.evaluate(() => { const esc = (s) => String(s).replace(/</g, '&lt;'); window.CFX_ESC = esc; window.App = { esc, toast() {}, modal() {}, confirmar: async () => true }; });
  await q.addScriptTag({ path: CM + '/admin/modulos.js' });
  await q.evaluate(async () => {
    const f = (clave, icono, nombre, i) => ({ clave, icono, nombre, estado: 'espera', prendido: true, orden_lanzamiento: i });
    ModulosCM.render(document.getElementById('z'), { nombre: 'Despega', rpc: async () => ({ on: false, registro: 5, config: {}, lanzamientos: { aviso: true }, fichas: [f('carrito', '🛒', '🛒 Recordar carrito', 1), f('sellos', '🏷️', '🏷️ Tarjeta de sellos', 2),
      f('promos', '📣', '📣 Promo destacada', 3), Object.assign(f('proveedores', '📦', 'Stock mínimo y proveedores', 4), { lanzar_el: '2027-01-05T15:00:00Z' }), { clave: 'x', nombre: 'Chat', estado: 'activo', prendido: true, gratis: true, lanzado_at: '2026-12-20T15:00:00Z' }] }) });
    await new Promise((r) => setTimeout(r, 300)); document.querySelector('[data-t=lanzar]').click(); await new Promise((r) => setTimeout(r, 500));
  });
  const c = await q.evaluate(() => { const F = [...document.querySelectorAll('.lz-esp')]; return { n: F.length, altos: F.map((x) => { const e = x.querySelector('b'), R = document.createRange(); R.selectNodeContents(e); return new Set([...R.getClientRects()].map((r) => Math.round(r.bottom / 12))).size; }),
    red: [...document.querySelectorAll('.lz-esp .cfx-redondo')].every((x) => { const r = x.getBoundingClientRect(); return Math.round(r.width) === 44 && Math.round(r.height) === 44; }),
    doble: F.some((x) => /(🛒.*🛒|🏷.*🏷|📣.*📣)/u.test(x.querySelector('b').textContent) || x.querySelectorAll('b svg').length > 1), ancho: document.documentElement.scrollWidth, venta: /La venta de módulos está apagada/.test(document.body.textContent) }; });
  await q.screenshot({ path: __dirname + '/capturas/g215-espera.png', fullPage: true }); await b.close();
  ok(c.n === 4 && c.altos.every((x) => x <= 2) && c.red && !c.doble && c.ancho <= 360 && c.venta, '3) En espera ' + JSON.stringify(c));
  console.log(fallas ? '✗ ' + fallas + ' falla(s)' : '✓ g215 OK'); process.exit(fallas ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
