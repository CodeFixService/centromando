// G221 · ✨ El botón flotante del Asistente vuelve solo al abrir la app, sin pasar por ☰ Más. Uso: node g221.js [app]
process.env.ANCHO = process.env.ANCHO || '320';
const { abrir } = require('./h'); const { APPS, entrar, execSync } = require('./apps6');
let f = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) f++; };
const QUE = process.argv[2] ? [process.argv[2]] : Object.keys(APPS);
const INICIO = { cm: '/app/', barberia: '/equipo/', billetera: '/app/', bicitaller: '/taller/', estaciona: '/', despega: '/' };
(async () => { for (const k of QUE) {
  const [repo, , prep] = APPS[k], db = 'g221_' + k; execSync(__dirname + '/base.sh ' + repo + ' ' + db, { stdio: 'ignore' });
  const t = await abrir(repo, db), su = (q, a) => t.sim.su(q, a);
  // Cerrar la app y volver a entrar = página nueva con la misma sesión guardada
  const reabrir = async (p0) => { const p = await t.ctx.newPage(); if (p0) await p0.close(); if (k === 'cm') await p.addInitScript(() => sessionStorage.setItem('cm-abierto', '1'));  /* el admin parte en /admin/, que no lleva Asistente */ await p.goto(t.base + INICIO[k]); await p.waitForTimeout(4500); await t.sinModales(p); await p.waitForTimeout(900); return p; };
  const ve = (p) => p.evaluate(() => { const b = document.querySelector('.cfx-iaf'); return !!b && !b.hidden && getComputedStyle(b).display !== 'none'; });
  try {
    const [url, email, sel, tab] = await prep(t);
    await su("update public.cfx_modulos_registro set prendido = true where clave = 'ia'").catch(() => {});
    if (k === 'cm') await su("update public.perfiles set rol = 'admin' where email = $1", [email]);
    ok(!await (async () => { await t.page.goto(t.base + url); await t.page.waitForTimeout(1500); return ve(t.page); })(), k + ': sin sesión no aparece');
    await entrar(t.page, t.base, url, email, 'clave123', sel, tab);
    let p = await reabrir(t.page); ok(await ve(p), k + ': al reabrir la app aparece solo, sin entrar a ☰ Más (' + p.url().replace(t.base, '') + ')'); await t.foto('g221-' + k, p);
    await p.evaluate(() => localStorage.setItem('cfx-ia-flot', JSON.stringify({ off: true, n: 2 }))); p = await reabrir(p); ok(!await ve(p), k + ': si la persona lo quitó, sigue quitado');
    await p.evaluate(() => localStorage.removeItem('cfx-ia-flot'));
    if (k !== 'cm') { await su("update public.cfx_modulos_registro set prendido = false where clave = 'ia'"); p = await reabrir(p); ok(!await ve(p), k + ': con el módulo apagado no aparece'); }
    if (t.errores.length) console.log('  errores ' + k + ': ' + [...new Set(t.errores)].slice(0, 5).join(' | '));
  } catch (e) { ok(false, k + ': ' + e.message.split('\n')[0]); }
  await t.cerrar();
} console.log(f ? '✗ ' + f + ' fallas' : '✓ todo bien'); process.exit(f ? 1 : 0); })();
