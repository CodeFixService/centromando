// G215 b · Pestaña "Apagados" y ✕ de la demo en Billetera, Reservaki, BiciTaller y Estaciona. Uso: node g215b.js [app]
// 1 verificación por app, FALLA con el código viejo: Free con la venta prendida → los módulos sin encender van con 🔒 a "Apagados" y no en su categoría;
// con el derecho, ese módulo vuelve solo a su categoría; con la venta apagada no queda ninguno 🔒; la ✕ de la demo es un círculo de 40×40 sin anillo.
const { execSync } = require('child_process');
const { abrir } = require('./h'); const { APPS, entrar } = require('./apps6');
let fallas = 0;
const ok = (c, m) => { if (!c) fallas++; console.log((c ? '✓ ' : '✗ ') + m); };
const menu = (p) => p.evaluate(() => { const r = {}; document.querySelectorAll('.cfx-mm-pag').forEach((x) => { r[x.dataset.cfxOi] = [...x.querySelectorAll('.cfx-fila')].map((b) => b.dataset.k + ((d) => (!d || !(/🔒/.test(d.textContent) || d.querySelector('svg')) ? '' : /PRO/.test(d.textContent) ? '*' : '!'))(b.querySelector('.cfx-fila-dato'))); }); return r; });
// app → [ruta del Más, opción que se enciende, su módulo, algunas que deben estar apagadas, algunas que nunca]
const CASOS = {
  billetera: ['/app/#mas', 'encargos', 'encargos', ['encargos!', 'fijos!', 'contador!', 'pagar!', 'recurrentes!', 'cobranza*'], ['comprobantes', 'productos', 'reportes', 'modulos', 'ajustes'], ['ficha', 'tallas', 'ofertas', 'arriendos', 'garantias']],  // G216
  barberia: ['/equipo/#mas', 'estudio', 'estudio', ['estudio!', 'promos!', 'recurrentes!', 'encargos!', 'giftcards!', 'redes!', 'estadisticas*'], ['caja', 'equipo', 'servicios', 'modulos'], ['ficha', 'arriendos']],  // G216: ocultos en Reservaki
  bicitaller: ['/taller/#mas', 'planes', 'plan_mant', ['planes!', 'usadas!', 'stock!', 'puntos!', 'promoapp!', 'stats*'], ['caja', 'servicios', 'ordenes', 'equipo', 'modulos'], ['recurrentes']],  // G217: oculto en BiciTaller
  estaciona: ['/#/mas', 'caja', 'cierre_caja', ['caja!', 'acceso!', 'tarifas!', 'promoapp!', 'avisame!', 'estadisticas*'], ['estacionamientos', 'links', 'favoritos', 'patentes', 'modulos'], ['arriendos', 'recurrentes']],  // G216
};
(async () => {
  for (const app of process.argv[2] ? [process.argv[2]] : Object.keys(CASOS)) {
    const [repo, db, prep] = APPS[app], [ruta, op, mod, si, no, oc = []] = CASOS[app];
    execSync(__dirname + '/base.sh ' + repo + ' ' + db, { stdio: 'ignore' });
    const t = await abrir(repo, db), p = t.page, [url, email, sel, tab] = await prep(t);
    const venta = (v) => t.sim.su(`update public.cfx_config set valor = valor || '{"activo": ${v}}' where clave = 'modulos_venta'`);
    await t.sim.su(`update public.cfx_modulos_registro set prendido = true, estado = 'activo'`); await venta(true);
    await entrar(p, t.base, url, email, 'clave123', sel, tab);
    const ver = async () => { await p.goto(t.base + ruta); await p.reload(); await p.waitForTimeout(4000); if (t.sinModales) await t.sinModales().catch(() => {}); return menu(p); };
    const m1 = await ver();
    await p.evaluate(() => { const b = [...document.querySelectorAll('.cfx-mm-tab')].find((x) => /Apagados/.test(x.textContent)); if (b) b.click(); }); await p.waitForTimeout(800);
    await t.foto('g215b-' + app);
    await t.sim.su(`insert into public.cfx_modulos_negocio (negocio, modulo, hasta, origen) select public.cfx_negocio_cuenta(id), '${mod}', now() + interval '30 days', 'regalo' from auth.users where email = '${email}'`);
    const m2 = await ver(); await venta(false); const m3 = await ver(); await venta(true);
    await p.evaluate(() => { CFX_MODULOS_TIENDA.probar('contador', { rpc: async (f, a) => { const c = window.Cuenta || window.Api || window.LC || window.App; return c.rpc(f, a); } }).catch(() => {}); }).catch(() => {});
    await p.waitForTimeout(2500);
    const x = await p.evaluate(() => { const b = document.querySelector('.cfxd-x'); if (!b) return null; const r = b.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height), getComputedStyle(b).outlineStyle].join(' '); });
    await t.foto('g215b-' + app + '-demo');
    const A = (m) => m.Apagados || [], resto = (m) => Object.entries(m).filter(([g]) => g !== 'Apagados').flatMap(([, l]) => l);
    const errs = t.errores.filter((e) => !/Failed to load resource|net::ERR_/.test(e));
    const mal = [si.filter((k) => !A(m1).includes(k)).map((k) => 'falta ' + k), no.filter((k) => !resto(m1).includes(k)).map((k) => 'perdido ' + k), oc.filter((k) => [...A(m1), ...resto(m1)].some((y) => y.replace(/[!*]$/, '') === k)).map((k) => 'debía estar oculto ' + k), resto(m1).filter((k) => /[!*]$/.test(k)).map((k) => 'candado fuera ' + k),
      A(m2).some((k) => k.startsWith(op)) || !resto(m2).includes(op) ? ['no volvió ' + op] : [], A(m3).filter((k) => /!$/.test(k)).map((k) => 'venta apagada y ' + k), x === '40 40 none' ? [] : ['✕ ' + x], errs.slice(0, 3)].flat();
    ok(!mal.length, app + ' · Apagados: ' + A(m1).join(' ') + ' · venta apagada: ' + (A(m3).join(' ') || '—') + (mal.length ? '\n   ' + mal.join(' | ') + '\n   ' + JSON.stringify(m1) : ''));
    if (t.cerrar) await t.cerrar();
  }
  console.log(fallas ? '✗ ' + fallas + ' falla(s)' : '✓ g215b OK'); process.exit(fallas ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
