// 📐 G228 5/6 · Billetera: lo que se arregló sigue parejo. Cada control falla con el diseño anterior.
//   Uso: node g228p5.js   (RAIZ=/otra/carpeta para mirar una copia vieja)
process.env.ANCHO = process.env.ANCHO || '320'; process.env.MOD = '1';
const { execSync } = require('child_process'), { abrir } = require('./h'), { APPS } = require('./pulido'), { medir } = require('./alineado');
const H = process.env.RAIZ || '/home/user', A = H + '/billetera', DB = 'g228p5' + (process.env.RAIZ ? 'v' : '');
(async () => {
  let mal = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) mal++; };
  execSync(__dirname + '/base.sh ' + A + ' ' + DB, { stdio: 'ignore' });
  const t = await abrir(A, DB, { dialogosApp: true }); await APPS.billetera.cuentas(t); const su = t.sim.su;
  const n = (await su('select id from public.negocios limit 1'))[0].id, c = (await su("select id, link_codigo from public.clientes where nombre like 'Maxi%'"))[0];
  execSync('psql -h /var/tmp/pgb -p 54329 -U postgres -q -v ON_ERROR_STOP=1 -d ' + DB, { input: `set session_replication_role=replica;
    update public.negocios set premium_hasta=now()+interval '300 days', meta_ventas=5000000, presupuesto_gastos=300000 where id='${n}';
    update public.clientes set saldo=1899990, prox_venc=current_date-12, atrasado=true, telefono='+56987654321' where id='${c.id}';
    insert into public.movimientos(id,negocio,cliente,tipo,signo,monto,descripcion,fecha,vence,confirmacion) values (gen_random_uuid(),'${n}','${c.id}','cargo',1,1289990,'Mercadería surtida para el negocio de la esquina',now()-interval '3 days',current_date-1,'pendiente');
    insert into public.movimientos(id,negocio,cliente,tipo,signo,monto,medio,fecha) values (gen_random_uuid(),'${n}','${c.id}','abono',-1,150000,'transferencia',now()-interval '1 day');
    insert into public.comprobantes(negocio,cliente,monto,fecha,foto_path,estado) values ('${n}','${c.id}',1289990,current_date,'x/y.jpg','pendiente');` });
  const { page: p } = await t.nuevo(); await p.setViewportSize({ width: +process.env.ANCHO, height: 740 }); await p.emulateMedia({ colorScheme: 'dark' });
  const ir = async (u, espera) => { await p.goto('about:blank'); await p.goto(t.base + u); if (espera) await p.waitForSelector(espera, { timeout: 12000 }).catch(() => {}); await p.waitForTimeout(900); if (!u.startsWith('/c/')) await t.sinModales(p); };
  const lado = (s) => p.evaluate((q) => [...document.querySelectorAll(q)].filter((x) => x.getClientRects().length).map((x) => { const r = x.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height, d: r.right }; }), s);
  const lineas = (s) => p.evaluate((q) => [...document.querySelectorAll(q)].filter((x) => x.getClientRects().length && /\d/.test(x.textContent)).map((x) => { const r = document.createRange(); r.selectNodeContents(x); return new Set([...r.getClientRects()].map((y) => Math.round(y.top / 6))).size; }), s);
  // El blanco sobre el verde espera la decisión de Josué: no cuenta aquí.
  const med = async (tipo) => (await medir(p)).filter((x) => x[0] === tipo && !/#ffffff sobre #(059669|16a34a)/.test(x[2])).map((x) => x[1] + ' ' + x[2]);
  const control = async (nom, f) => { try { await f(); } catch (e) { ok(false, nom + ': ' + e.message.split('\n')[0]); } };
  const una = (l) => l.length && l.every((x) => x === 1);

  await control('Portada', async () => { await ir('/', '.lp-tel'); const l = await med('contraste'), v = await lineas('.lp-tel .kpi .v'); ok(!l.length && una(v), 'Portada: letra legible y montos enteros ' + l.slice(0, 1) + ' (' + v + ')'); });
  await ir('/#ingresar', 'input[type=password]'); await p.fill('input[type=email]:visible', 'dueno@x.cl'); await p.fill('input[type=password]:visible', 'clave123'); await p.press('input[type=password]:visible', 'Enter'); await p.waitForTimeout(3000);
  await control('Inicio', async () => {
    await ir('/app/', '.kpi .v.rojo'); const v = await lineas('.kpi .v, .tarjeta > .grid3 strong'); ok(una(v), 'Inicio: cada monto en una línea (' + v + ')');
    const x = (await med('contraste')).concat(await med('palabra')); ok(!x.length, 'Inicio: letra legible y palabras enteras ' + x.slice(0, 1));
    const m = await lado('.item .nom'); ok(m.length && m.every((y) => y.w > 95), 'Para cobrar hoy: el nombre se lee (' + m.map((y) => Math.round(y.w)) + ' px)');
  });
  await control('Caja', async () => { await ir('/app/#caja', '.grid3 .kpi'); const v = await lineas('.grid3 .kpi .v'), x = (await med('palabra')).concat(await med('chico')); ok(una(v) && !x.length, 'Caja: montos enteros, "Ventas" y "Gastos" sin partir ' + x.slice(0, 1) + ' (' + v + ')'); });
  await control('Cliente', async () => {
    await ir('/app/#cliente/' + c.id, '.acciones .btn'); const a = await lado('.acciones > *'), d = Math.max(...a.map((x) => x.d)), f = Math.max(...a.map((x) => x.y)); ok(a.length === 5 && Math.abs(a[4].d - d) < 2 && a.filter((x) => Math.abs(x.y - f) < 2).length === 2, 'Ficha: 5 acciones sin una suelta');
    await p.evaluate(() => [...document.querySelectorAll('.burbuja')].find((x) => /1\.289\.990/.test(x.textContent)).click()); await p.waitForTimeout(900);
    const b = await lado('.dialogo .botones .btn'); ok(b.length >= 3 && b.every((x) => x.x >= 0 && x.d <= +process.env.ANCHO), 'Movimiento: todos los botones a la vista (' + b.length + ')');
    await ir('/app/#anotar/' + c.id + '/fiado', '.teclado'); const l = await med('palabra'); ok(!l.length, 'Anotar: nombre del cliente sin partir ' + l.slice(0, 1));
  });
  await control('Comprobantes', async () => { await ir('/app/#comprobantes', '.tag.naranjo'); const l = (await med('palabra')).concat(await med('contraste')); ok((await lado('.tag.naranjo')).length && !l.length, 'Comprobantes: "pendiente" entero y legible ' + l.slice(0, 1)); });
  await control('Recurrentes', async () => { await ir('/app/#recurrentes', '.cfx-rc button'); const b = await lado('.cfx-rc > button'); ok(b.length && b.every((x) => x.h >= 39.5), 'Cobros recurrentes: el botón es un botón (' + b.map((x) => Math.round(x.h)) + ' px)'); });
  await control('Link del cliente', async () => {
    await ir('/c/#' + c.link_codigo, '.teclado button'); for (const k of '1234') await p.locator('.teclado button', { hasText: k }).first().click(); await p.waitForSelector('.saldo-gigante', { timeout: 12000 }); await p.waitForTimeout(1200);
    const l = (await med('contraste')).concat(await med('chico')), g = await lado('.copiar-fila:has(> .btn + .btn) > .crece'); ok(g.length && g.every((x) => x.w > 200) && !l.length, 'Link del cliente: cargos a todo el ancho y letra legible ' + l.slice(0, 1) + ' (' + g.map((x) => Math.round(x.w)) + ' px)');
  });
  await t.cerrar(); console.log(mal ? mal + ' con problema' : 'TODO OK'); process.exit(mal ? 1 : 0);
})();
