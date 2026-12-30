// 🏦 G238 · Despega: tienda recién creada (Free) configura cómo le pagan en UNA pantalla (Más → Pagos), como las otras apps.
//   Falla con lo viejo: la transferencia estaba en Mi tienda, el link nuevo quedaba apagado y sin https:// no se guardaba.
//   Uso: node g238.js
process.env.ANCHO = process.env.ANCHO || '320';
const { abrir } = require('./h'), { execSync } = require('child_process');
(async () => {
  let mal = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) mal++; };
  execSync(__dirname + '/base.sh /home/user/Aplicaciones p_g238', { stdio: 'ignore' });
  const t = await abrir('/home/user/Aplicaciones', 'p_g238', { dialogosApp: true }), p = t.page, su = t.sim.su;
  try {
    await t.sim.crearUsuario('nueva@x.cl', 'clave123', { tipo: 'negocio', empresa: 'Tienda Nueva', telefono: '+56912345678' });
    await su("update public.profiles set terms_at = now(), horario = 'Lun a Vie 9:00–18:00 · Sáb y Dom cerrado', abierto = false where role = 'user'");
    await p.goto(t.base + '/#entrar'); await p.waitForTimeout(1500);
    await p.fill('input[type=email]:visible', 'nueva@x.cl'); await p.fill('input[type=password]:visible', 'clave123'); await p.press('input[type=password]:visible', 'Enter');
    await p.waitForTimeout(3500); await t.sinModales(p); await p.evaluate(() => document.querySelectorAll('.cfx-tour').forEach((x) => x.remove()));
    t.errores.length = 0;
    // 1) La guía "Configura cómo te pagan" lleva a los campos del banco; guardar no toca horario ni abierto.
    await p.locator('#hoyFaltaL button[data-g]').filter({ hasText: 'Configura c' }).click(); await p.waitForTimeout(3000);
    await p.screenshot({ path: __dirname + '/capturas/g238-guia.png' });
    await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === 'Entendido'); if (b) b.click(); });
    const c = (k) => '#cLinks .fo-tr [data-t=' + k + ']';
    await p.selectOption(c('banco'), 'BancoEstado'); await p.selectOption(c('tipo'), 'Cuenta Vista'); await p.fill(c('numero'), '12345678'); await p.fill(c('rut'), '12345678-4');
    await p.click('#bTransf'); await p.waitForTimeout(800);
    const antes = (await su("select datos_pago from public.profiles where role = 'user'"))[0].datos_pago;
    await p.fill(c('rut'), '12345678-5'); await p.click('#bTransf'); await p.waitForTimeout(1500);
    const f = (await su("select id, datos_pago, horario, abierto, plan from public.profiles where role = 'user'"))[0];
    const l = (await su("select public.link_activo($1, 'pedido') l", [f.id]))[0].l;
    ok(!antes && /BancoEstado[\s\S]*12\.345\.678-5/.test(f.datos_pago || '') && /Lun a Vie/.test(f.horario) && f.abierto === false && f.plan !== 'pro' && l && l.transferencia, 'Free: guarda su transferencia en Pagos (RUT malo no pasa; horario y abierto intactos)');
    // 2) Link pegado sin https:// y sin tocar la casilla → queda guardado y en uso.
    await p.fill('#lkU1', 'mpago.la/abc'); await p.click('[data-gl="1"]'); await p.waitForTimeout(1500);
    const k = (await su('select url, activo from public.links_pago where slot = 1'))[0];
    ok(k && k.url === 'https://mpago.la/abc' && k.activo, 'Link nuevo: queda en uso y con https:// (' + JSON.stringify(k) + ')');
    await p.locator('#cLinks').screenshot({ path: __dirname + '/capturas/g238-pagos.png' });
    // 3) Guardar Mi tienda no borra la transferencia; nada se sale del ancho ni da error.
    await p.goto(t.base + '/#tienda'); await p.waitForTimeout(1500); await p.click('#bTienda'); await p.waitForTimeout(2500);
    const d = (await su("select datos_pago from public.profiles where role = 'user'"))[0].datos_pago;
    ok(d === f.datos_pago && await t.anchoOk(p) && !t.errores.length, 'Guardar Mi tienda conserva la transferencia, sin errores ' + t.errores.slice(0, 2).join(' | '));
  } catch (e) { ok(false, e.message.split('\n').slice(0, 3).join(' ')); await p.screenshot({ path: __dirname + '/capturas/g238-error.png' }); }
  await t.cerrar(); console.log(mal ? mal + ' con problema' : 'TODO OK'); process.exit(mal ? 1 : 0);
})();
