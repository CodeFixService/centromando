// G218 e · 🧠 Reservaki, BiciTaller y Estaciona: nota guardada, venta: solo se guarda con el Sí (Estaciona explica que se suma sola), sin errores, 320 px. Uso: node g218e.js
process.env.ANCHO = process.env.ANCHO || '320';
const { abrir } = require('./h'); const { APPS, entrar, execSync } = require('./apps6');
let f = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) f++; };
Promise.all((process.argv[2] ? [process.argv[2]] : ['barberia', 'bicitaller', 'estaciona']).map(async (k) => {
  const [repo, , prep] = APPS[k], db = 'g218e_' + k; execSync(__dirname + '/base.sh ' + repo + ' ' + db, { stdio: 'ignore' });
  const t = await abrir(repo, db), p = t.page;
  try {
    const [url, email, sel, tab] = await prep(t); await t.sim.su("update public.cfx_modulos_registro set prendido = true where clave = 'ia'");
    await entrar(p, t.base, url, email, 'clave123', sel, tab); if (k === 'estaciona') { await p.goto(t.base + '/#/'); await p.reload(); await p.waitForTimeout(2500); } await t.sinModales(p); await p.evaluate(() => CFX_IA.abrir()); await p.waitForTimeout(1500);
    const di = async (x) => { await p.fill('#cfxiaQ', x); await p.click('[data-ia=ir]'); await p.waitForTimeout(1800); return p.locator('#cfxiaH').innerText(); };
    await di('recuérdame mañana a las 9 llamar al proveedor'); await p.click('[data-o=si]', { timeout: 4000 }); await p.waitForTimeout(1500); const n = await t.sim.su('select texto from public.cfx_notas');
    const h = await di('vendí 2 cosas a 5 lucas'), si = await p.locator('[data-o=si]').count(), q = await di('¿cuánto vendí hoy?'); await t.foto('g218e-' + k);
    const w = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth), er = t.errores.filter((e) => !/favicon|404|net::/.test(e));
    ok(n.length === 1 && (k === 'estaciona' ? /se suma sola/.test(h) && !si : si === 1) && w <= 0 && !er.length, k + ': nota guardada (' + n.length + '), venta avisada, desborde ' + w + ', errores ' + er.slice(0, 2).join('|') + ' · hoy → ' + q.split('\n').filter(Boolean).pop());
  } catch (e) { ok(false, k + ': ' + e.message.split('\n')[0] + ' ' + t.errores.slice(0, 2)); await t.foto('g218e-' + k).catch(() => {}); } await t.cerrar();
})).then(() => { console.log(f ? '❌ ' + f : '✅ G218 e OK'); process.exit(f ? 1 : 0); });
