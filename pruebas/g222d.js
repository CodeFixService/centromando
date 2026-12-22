// G222 d · 🎓 CM → Mensajes: lista lo que el Asistente no sabe y Josué le enseña desde ahí. El Asistente del CM también anota. Uso: node g222d.js
process.env.ANCHO = process.env.ANCHO || '320';
const { abrir } = require('./h'); const { execSync } = require('./apps6'); let f = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) f++; };
(async () => { const repo = '/home/user/saas', db = 'g222d_cm'; execSync(__dirname + '/base.sh ' + repo + ' ' + db, { stdio: 'ignore' }); const t = await abrir(repo, db), p = t.page, su = (q, a) => t.sim.su(q, a);
  try {
    const em = (await su('select public.admin_email() e'))[0].e; await t.sim.crearUsuario(em, 'admin123'); await su('update public.perfiles set terminos_at = now()').catch(() => {});
    await p.goto(t.base + '/'); await p.waitForTimeout(1000); await p.fill('input[type=email]:visible', em); await p.fill('input[type=password]:visible', 'admin123'); await p.press('input[type=password]:visible', 'Enter'); await p.waitForTimeout(3500);
    await p.goto(t.base + '/app/#hoy'); await p.reload(); await p.waitForTimeout(3500); await t.sinModales(p); await p.evaluate(async () => { await CFX_IA.listo(); return void CFX_IA.abrir(); }); await p.waitForTimeout(3500);
    await p.fill('#cfxiaQ', 'zapatea la galaxia morada'); await p.click('[data-ia=ir]'); await p.waitForTimeout(1500); const L = await su('select frase, estado from public.cfx_ia_frases'); await t.foto('g222d-entrena');
    ok(/en entrenamiento/.test(await p.locator('#cfxiaH').innerText()) && L.length === 1, '1) el Asistente del CM también anota: ' + JSON.stringify(L));
    if (!L.length) await su("insert into public.cfx_ia_frases (negocio, frase) values (gen_random_uuid(), 'zapatea la galaxia morada')");
    await p.goto(t.base + '/admin/#mensajes'); await p.waitForTimeout(3500); await t.sinModales(p); const b = p.locator('[data-ia-p]').first(); await b.scrollIntoViewIfNeeded(); await t.foto('g222d-lista'); const an = await t.anchoOk();
    await b.click(); await p.waitForTimeout(600); await p.locator('dialog[open] [data-r]').fill('Eso se hace en Tablero'); await t.foto('g222d-ensenar'); await p.locator('dialog[open] [data-si]').click(); await p.waitForTimeout(2500);
    const r = await su("select respuesta, estado, negocio from public.cfx_ia_frases"); ok(an && r.length === 1 && r[0].respuesta === 'Eso se hace en Tablero' && r[0].negocio === null && await p.locator('[data-ia-p]').count() === 0, '2) enseñado desde el CM y sale de pendientes ' + JSON.stringify(r));
    const er = t.errores.filter((x) => !/favicon|404|net::|Failed to fetch/.test(x)); ok(!er.length, '3) sin errores ' + er.slice(0, 2).join(' | '));
  } catch (x) { ok(false, x.message.split('\n').slice(0, 2).join(' ')); await t.foto('g222d-error').catch(() => {}); }
  await t.cerrar(); console.log(f ? '❌ ' + f + ' fallas' : '✅ G222 d OK'); process.exit(f ? 1 : 0); })();
