// G218 b · 🧠 Billetera: el asistente GUARDA (con tu Sí) venta, gasto, fiado y abono, deshace, no duplica y avisa. Navegador 320 px + base local.
// FALLA con lo viejo: solo abría pantallas. Uso: node g218b.js
process.env.ANCHO = process.env.ANCHO || '320';
const { abrir } = require('./h'); const { APPS, entrar, execSync } = require('./apps6');
let f = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) f++; };
(async () => {
  const [repo] = APPS.billetera, db = 'g218b_bil';
  execSync(__dirname + '/base.sh ' + repo + ' ' + db, { stdio: 'ignore' });
  const t = await abrir(repo, db), p = t.page, su = (q, a) => t.sim.su(q, a);
  const di = async (x, ms) => { await p.fill('#cfxiaQ', x); await p.click('[data-ia=ir]'); await p.waitForTimeout(ms || 1500); };
  const tar = () => p.locator('#cfxiaR').innerText().catch(() => '');
  const fallo = () => p.locator('#cfxiaR .cfxia-falta').innerText().catch(() => '');
  const si = async (ms) => { await p.click('[data-o=si]', { timeout: 3000 }); await p.waitForTimeout(ms || 1800); };
  const caja = () => su('select tipo, monto, producto is not null prod, cantidad, medio, categoria, descripcion, anulado_at is not null anu from public.caja order by creado_at, monto');
  const stock = async (n) => (await su('select stock from public.productos where nombre = $1', [n]))[0].stock;
  try {
    const u = await t.sim.crearUsuario('dueno@x.cl', 'clave123'), c = await t.sim.pool.connect();
    await c.query("select set_config('request.jwt.claim.sub', $1, false)", [u.id]); await c.query('select public.aceptar_terminos()'); await c.query("select public.crear_negocio('Almacén Ana','almacen',true)");
    for (const n of ['Juan Pérez', 'Juan Soto', 'Rosa Díaz']) await c.query('select public.crear_cliente($1, null, null, null, null, null, null, 0, false, true)', [n]); c.release();
    const neg = (await su('select id from public.negocios limit 1'))[0].id;
    for (const [n, pr, s] of [['Bebida', 1500, 10], ['Pan', 200, null], ['Coca Cola lata', 900, 8], ['Coca Cola 1.5 litros', 2200, 5]]) await su('insert into public.productos (negocio, nombre, precio, stock) values ($1, $2, $3, $4)', [neg, n, pr, s]);
    await su("update public.cfx_modulos_registro set prendido = true where clave = 'ia'");
    // Historia: 8 semanas de ventas ($10.000 los días normales, $30.000 los sábados), siempre antes de hoy
    await su(`insert into public.caja (id, negocio, tipo, monto, categoria, medio, fecha, creado_por, creado_at) select gen_random_uuid(), $1, 'ingreso', case when extract(dow from d) = 6 then 30000 else 10000 end, 'Ventas', 'efectivo', (d + time '12:00') at time zone 'America/Santiago', $2, now() - interval '1 day'
      from generate_series((now() at time zone 'America/Santiago')::date - 56, (now() at time zone 'America/Santiago')::date - 1, interval '1 day') d`, [neg, u.id]);
    const base0 = (await caja()).length, nuevas = async () => (await su('select tipo, monto, cantidad, medio, categoria, descripcion, anulado_at is not null anu, producto is not null prod from public.caja where creado_at > now() - interval \'20 minutes\' order by creado_at, monto'));
    await entrar(p, t.base, '/#ingresar', 'dueno@x.cl', 'clave123'); await p.goto(t.base + '/app/#inicio'); await p.reload(); await p.waitForTimeout(3500); await t.sinModales(p);
    await p.evaluate(() => CFX_IA.abrir()); await p.waitForTimeout(1500);

    await di('vendí 2 bebidas y 1 pan con transferencia', 2500); const antes = await nuevas(), t1 = await tar(); await t.foto('g218b-venta');
    ok(antes.length === 0 && /Aún no se guarda/i.test(t1) && /3\.200/.test(t1) && /10 → 8/.test(t1), '1) venta: muestra el resumen y NO guarda nada antes del Sí');
    await p.evaluate(() => { const b = document.querySelector('[data-o=si]'); b.click(); b.click(); b.click(); }); await p.waitForTimeout(2500);
    let k = await nuevas(); ok(k.length === 2 && k.reduce((s, x) => s + x.monto, 0) === 3200 && k.every((x) => x.medio === 'transferencia') && await stock('Bebida') === 8, '2) triple toque en "Sí" guarda UNA vez ($3.200, 2 líneas) y baja el stock a 8');
    await t.foto('g218b-guardado');
    await p.click('[data-o=deshacer]'); await p.waitForTimeout(2500); k = await nuevas();
    ok(k.every((x) => x.anu) && await stock('Bebida') === 10, '3) Deshacer anula las 2 líneas y devuelve el stock a 10');

    await di('vendí 1 bebida'); await di('no'); ok((await nuevas()).length === 2 && /No guardé nada/.test(await p.locator('#cfxiaH').innerText()), '4) decir "no" no guarda nada');
    await di('vendí 1 bebida'); await di('sí', 2500); ok((await nuevas()).filter((x) => !x.anu).length === 1 && await stock('Bebida') === 9, '5) decir "sí" guarda');
    await di('vendí 1 bebida'); await si(); const dup = await tar(), n5 = (await nuevas()).filter((x) => !x.anu).length; await si(2200);
    ok(/Hace menos de un minuto/.test(dup) && n5 === 1 && (await nuevas()).filter((x) => !x.anu).length === 2, '6) la misma venta en menos de 1 minuto: pregunta "¿es otra?" y solo entonces guarda');

    await di('vendí 1 coca cola'); const dis = await p.locator('[data-o=si]').isDisabled(), f1 = await fallo(); await t.foto('g218b-duda');
    await p.click('[data-o=prod]:has-text("lata")'); await p.waitForTimeout(300);
    ok(dis && /Elige cuál/.test(f1) && !await p.locator('[data-o=si]').isDisabled() && /900/.test(await tar()), '7) dos Coca Cola: no adivina, bloquea "Sí" hasta que eliges');
    await di('no');

    await di('vendí 2 bebidas y 1 pan en total 3.000'); const b7 = await p.locator('[data-o=si]').isDisabled(); await p.click('[data-o=total][data-v=t]'); await p.waitForTimeout(300); const f7 = await fallo(), b7b = await p.locator('[data-o=si]').isDisabled();
    await p.fill('[data-i="0"] [data-c=precio]', '1400'); await p.press('[data-i="0"] [data-c=precio]', 'Tab'); await p.waitForTimeout(300);
    ok(b7 && b7b && /suma \$3\.200/.test(f7) && !await p.locator('[data-o=si]').isDisabled() && /3\.000/.test(await p.locator('.cfxia-tot').innerText()), '7b) total que no calza con la lista: pregunta, avisa y no guarda hasta ajustar'); await di('no');
    await di('Juan me pagó 10 lucas'); ok(await p.locator('[data-o=si]').isDisabled() && await p.locator('[data-o=cli]').count() === 2, '8) dos Juanes: pregunta cuál (2 opciones) y no deja guardar');
    await di('fiado a Juan Soto 5 lucas'); ok(/anterior no se guardó/.test(await p.locator('#cfxiaH').innerText()), '9) si dices otra cosa, avisa que lo anterior no se guardó');
    await si(2500); let sal = (await su("select nombre, saldo::int saldo from public.clientes order by nombre")); ok(sal.find((x) => x.nombre === 'Juan Soto').saldo === 5000 && sal.find((x) => x.nombre === 'Juan Pérez').saldo === 0, '10) fiado $5.000 a Juan Soto (y nada a Juan Pérez)');
    await di('Juan Soto me pagó 2 lucas con transferencia'); const t11 = await tar(); await si(2500); sal = await su("select saldo::int saldo from public.clientes where nombre = 'Juan Soto'");
    ok(/quedará en \$3\.000/.test(t11) && sal[0].saldo === 3000, '11) abono $2.000: avisa y queda debiendo $3.000');
    await p.click('[data-o=deshacer]'); await p.waitForTimeout(2200); ok((await su("select saldo::int saldo from public.clientes where nombre = 'Juan Soto'"))[0].saldo === 5000, '12) deshacer el abono lo devuelve a $5.000');
    await di('gasté 3 lucas en bencina'); const cat = await p.locator('[data-c=categoria]').inputValue(); await si(2200); k = (await nuevas()).filter((x) => x.tipo === 'gasto');
    ok(cat === 'Transporte' && k.length === 1 && k[0].monto === 3000 && k[0].categoria === 'Transporte' && k[0].descripcion === 'Bencina', '13) gasto $3.000 en Transporte · Bencina');

    // Venta a medias: la 2.ª línea la rechaza el servidor → no queda nada y el stock vuelve
    await su("create or replace function public.t_falla() returns trigger language plpgsql as $$ begin if new.descripcion like '%Pan%' then raise exception 'corte de prueba'; end if; return new; end $$; create trigger t_falla before insert on public.caja for each row execute function public.t_falla()");
    const s0 = await stock('Bebida'), v0 = (await nuevas()).filter((x) => !x.anu).length; await di('vendí 3 bebidas y 2 panes'); await si(3000); const t14 = await tar();
    ok(await stock('Bebida') === s0 && (await nuevas()).filter((x) => !x.anu).length === v0 && /No se guardó nada/.test(t14), '14) si falla la 2.ª línea: se anula la 1.ª, vuelve el stock y avisa');
    await su('drop trigger t_falla on public.caja'); await si(3000);
    ok(await stock('Bebida') === s0 - 3 && (await nuevas()).filter((x) => !x.anu).length === v0 + 2, '15) reintentar con "Sí" la guarda completa, una vez');

    // Sin internet
    const s16 = await stock('Bebida'), v16 = (await nuevas()).filter((x) => !x.anu).length;
    await t.ctx.setOffline(true); await di('vendí 1 bebida y 1 coca cola lata', 2500); await si(2500); const t16 = await tar(), med = (await nuevas()).filter((x) => !x.anu).length;
    await t.ctx.setOffline(false); await p.waitForTimeout(5000); await p.evaluate(() => CFX_COLA.enviar()); await p.waitForTimeout(1500);
    ok(/sin internet/i.test(t16) && med === v16 && (await nuevas()).filter((x) => !x.anu).length === v16 + 2 && await stock('Bebida') === s16 - 1, '16) sin internet queda ⏳ y al volver sube una sola vez');

    // Recordatorio + push
    await di('recuérdame mañana a las 9 llamar al proveedor'); await si(2500); const nt = (await su('select texto, cuando, avisada from public.cfx_notas'))[0]; await t.foto('g218b-nota');
    await su("update public.cfx_notas set cuando = now() - interval '10 seconds'"); await su('select public.cfx_notas_avisar()'); await su('select public.cfx_notas_avisar()');
    const av = await su("select titulo, cuerpo, url from public.notificaciones where titulo like '%Recordatorio%'");
    ok(nt && nt.texto === 'Llamar al proveedor' && av.length === 1 && av[0].cuerpo === 'Llamar al proveedor', '17) recordatorio guardado y avisa UNA vez (' + av.length + ')');
    await p.click('[data-ia=notas]'); await p.waitForTimeout(1200); const ln = await tar(); await p.click('[data-nh]'); await p.waitForTimeout(1000); ok(/Llamar al proveedor/.test(ln) && (await su('select hecha from public.cfx_notas'))[0].hecha !== false && /nada pendiente/.test(await tar()), '18) Mis notas la muestra y se marca lista');

    // Preguntas: el número del asistente = la suma real de la base
    const hoyT = (await su("select coalesce(sum(monto),0)::int n from public.caja where tipo='ingreso' and anulado_at is null and (fecha at time zone 'America/Santiago')::date = (now() at time zone 'America/Santiago')::date"))[0].n;
    const plata = (n) => '$' + n.toLocaleString('es-CL'); await p.waitForTimeout(100);
    await p.evaluate(() => { document.querySelector('#cfxiaR').innerHTML = ''; }); await di('¿cuánto vendí hoy?', 2000); const r19 = await tar(); ok(r19.includes(plata(hoyT)), '19) "¿cuánto vendí hoy?" = la base (' + plata(hoyT) + ')'); await t.foto('g218b-hoy');
    await di('¿quién me debe?', 1500); ok(/Juan Soto/.test(await tar()) && /5\.000/.test(await tar()), '20) "¿quién me debe?" → Juan Soto $5.000');
    await di('¿cuánto voy a vender la próxima semana?', 1500); const r21 = await tar(); ok(/90\.000/.test(r21) && /sábado/.test(r21), '21) próxima semana: $90.000 (6 × 10.000 + 30.000) y mejor día el sábado'); await t.foto('g218b-prediccion');
    await di('¿cuántas bebidas me quedan?', 1500); ok((await tar()).includes('Quedan ' + await stock('Bebida') + ' de Bebida'), '22) stock al momento');
    // Foto del cuaderno (OCR real): cada línea pasa por la tarjeta
    const png = await p.evaluate(() => { const c = document.createElement('canvas'); c.width = 900; c.height = 300; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 900, 300); x.fillStyle = '#000'; x.font = '54px sans-serif'; ['Rosa Diaz 4.000', 'Juan Perez 1.000'].forEach((s, i) => x.fillText(s, 40, 100 + i * 110)); return c.toDataURL('image/png').split(',')[1]; });
    await p.setInputFiles('#cfxiaF', { name: 'a.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') }); await p.waitForSelector('[data-ff]', { timeout: 40000 }); const nf = await p.locator('[data-ff]').count(); await t.foto('g218b-foto');
    await p.click('[data-ff="0"]'); await p.waitForTimeout(1500); await si(2500); await p.click('[data-ia=volver]'); await p.waitForTimeout(400); const he = await p.locator('[data-ff="0"]').isDisabled();
    ok(nf === 2 && he && (await su("select saldo::int saldo from public.clientes where nombre = 'Rosa Díaz'"))[0].saldo === 4000, '22b) foto del cuaderno (OCR real): 2 líneas, se anota una con Sí y queda marcada');
    const anc = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); ok(anc <= 0, '23) 320 px sin desborde (' + anc + ')');
    await p.emulateMedia({ colorScheme: 'dark' }); await p.evaluate(() => { document.documentElement.classList.add('dark'); document.documentElement.dataset.tema = 'oscuro'; document.documentElement.dataset.theme = 'dark'; }); await di('Juan me debe 20 lucas'); await t.foto('g218b-oscuro');
    const er = t.errores.filter((e) => !/favicon|404|net::|corte de prueba|ERR_INTERNET|Failed to fetch|status of 400/.test(e)); ok(!er.length, '24) sin errores de consola ' + er.slice(0, 3).join(' | '));
  } catch (e) { ok(false, e.message.split('\n').slice(0, 3).join(' ')); await t.foto('g218b-error').catch(() => {}); }
  await t.cerrar(); console.log(f ? '❌ ' + f + ' fallas' : '✅ G218 b OK'); process.exit(f ? 1 : 0);
})();
