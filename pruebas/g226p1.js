// G226 1/6 · 🅿️ Estaciona: si quien arrendó elimina su cuenta, el dueño conserva su historial. FALLA con lo viejo (los arriendos se borraban en cascada).
//   1) base: los arriendos con plata quedan sin datos de la persona, lo activo se cierra, el lugar se libera, lo sin plata se va y lo de otros no se toca;
//   2) nadie más puede ver ni tocar esos arriendos, y el dueño ya no puede calificarlos;
//   3) pantalla del dueño a 320 px: la reserva abre con "Cuenta eliminada", sin chat ni errores;
//   4) 🩺 Salud: un 401 por llamar sin permiso dice qué tarea fue, y las demoras se juntan en 1 solo error;
//   5) instalar.sql otra vez: nada cambia.
// Uso: node g226p1.js   (RAIZ=/carpeta/con/los/repos/viejos para comparar)
const { abrir } = require('./h'), { execSync } = require('child_process');
const R = (process.env.RAIZ || '/home/user') + '/estacionamiento', DB = 'g226p1' + (process.env.RAIZ ? 'v' : '');
let f = 0; const ok = (c, m, x) => { if (!c) f++; console.log((c ? '✓ ' : '✗ ') + m + (c ? '' : '\n  ' + JSON.stringify(x === undefined ? null : x).slice(0, 900))); };
const falla = async (fn) => { try { await fn(); return ''; } catch (e) { return e.message || String(e); } };
(async () => {
  process.env.ANCHO = '320';
  execSync(__dirname + '/base.sh ' + R + ' ' + DB, { stdio: 'ignore' });
  const t = await abrir(R, DB), su = t.sim.su;
  const como = async (u, expr, args) => (await su('select ' + expr + " as r from (select set_config('request.jwt.claim.sub', '" + u + "', true)) x", args))[0].r;
  try {
    const d = (await t.sim.crearUsuario('dueno@x.cl', 'clave123')).id, c = (await t.sim.crearUsuario('conductor@x.cl', 'clave123')).id, o = (await t.sim.crearUsuario('otro@x.cl', 'clave123')).id;
    await su("update public.perfiles set acepto_terminos = now(), verificado = true, nombre = initcap(split_part(email, '@', 1))");
    const est = (await su("insert into public.estacionamientos (dueno, titulo, direccion, lat, lng, precio_hora, precio_mes, estado) values ($1,'Est G226','Calle 1',-33.44,-70.65,1000,60000,'ocupado') returning id", [d]))[0].id;
    const poner = async (quien, estado, pago, ini, fin, mod, monto) => (await su(`insert into public.arriendos (estacionamiento, dueno, arrendatario, modalidad, estado, pago_estado, inicio, fin, total, monto_pagar, patente, nota, comprobante)
      values ($1, $2, $3::uuid, $4, $5, $6, now() + $7::interval, now() + $8::interval, $9::int, $9::int, 'ABCD12', 'Soy Conductor', ($3::uuid)::text || '/c.webp') returning id`, [est, d, quien, mod, estado, pago, ini, fin, monto]))[0].id;
    const viejo = await poner(c, 'finalizado', 'pagado', '-9 days', '-8 days', 'dia', 5000), curso = await poner(c, 'aceptado', 'pagado', '-3 days', '27 days', 'mes', 60000),
      futuro = await poner(c, 'aceptado', 'pagado', '40 days', '41 days', 'dia', 7000), nada = await poner(c, 'por_pagar', 'pendiente', '50 days', '51 days', 'dia', 8000),
      ajeno = await poner(o, 'finalizado', 'pagado', '-20 days', '-19 days', 'dia', 9000);
    const antes = JSON.stringify((await su('select * from public.arriendos where id = $1', [ajeno]))[0]);
    const e0 = await falla(() => su('delete from auth.users where id = $1', [c]));
    const A = Object.fromEntries((await su('select *, fin <= now() as termino from public.arriendos')).map((x) => [x.id, x]));
    const limpio = (x) => x && x.arrendatario !== c && !x.patente && !x.nota && !x.comprobante;
    ok(!e0 && [viejo, curso, futuro].every((i) => limpio(A[i])) && !A[nada], '🧾 base: lo pagado queda sin datos de la persona y lo sin plata se va', [e0, A]);
    ok(A[viejo] && A[viejo].estado === 'finalizado' && A[viejo].total === 5000 && A[curso] && A[curso].estado === 'finalizado' && A[curso].termino && A[futuro].estado === 'cancelado', '🧾 lo activo se cierra y los montos quedan', A);
    ok((await su('select estado from public.estacionamientos where id = $1', [est]))[0].estado === 'disponible', '🅿️ el lugar vuelve a estar disponible');
    ok(JSON.stringify((await su('select * from public.arriendos where id = $1', [ajeno]))[0]) === antes, '👤 el arriendo de otra persona queda igual');
    ok((await como(o, 'public.mis_arriendos()')).length === 1 && /no encontrada/i.test(await falla(() => como(o, 'public.cerrar_arriendo($1, $2)', [curso, 'cancelar']))), '🔒 otra cuenta no los ve ni los toca');
    ok(/eliminó su cuenta/.test(await falla(() => como(d, 'public.calificar($1, 5, null)', [viejo]))), '⭐ no se puede calificar a quien ya no está');
    await su('select public.liberar_vencidas()'); await su('select public.limpieza()');
    const { page: p } = await t.nuevo();
    await p.goto(t.base + '/#/avisos'); await p.waitForTimeout(1500); await p.click('button[data-t=in]'); await p.fill('#lEmail', 'dueno@x.cl'); await p.fill('#lClave', 'clave123');
    await p.press('#lClave', 'Enter'); await p.waitForTimeout(3000);
    await t.sinModales(p); await p.goto(t.base + '/#/r/' + viejo); await p.waitForTimeout(2500); await t.sinModales(p);
    const v = await p.evaluate(() => ({ t: document.body.innerText, chat: !!document.getElementById('rChat'), cal: !!document.getElementById('rCalif'), cabe: document.documentElement.scrollWidth <= innerWidth + 1 }));
    await p.screenshot({ path: __dirname + '/capturas/g226p1.png', fullPage: true });
    ok(/Cuenta eliminada/.test(v.t) && /5\.000/.test(v.t) && !v.chat && !v.cal && v.cabe, '📱 el dueño abre la reserva a 320 px', v);
    const errs = t.errores.filter((m) => !/favicon|404|status of 400/.test(m)); ok(!errs.length, '📱 sin errores en la consola', errs);
    await su("create table if not exists net._http_response (id bigint, status_code int, content text, error_msg text, created timestamptz)");
    await su("select cron.schedule('hecha-a-mano', '* * * * *', 'select net.http_post(url := ''https://x.supabase.co/functions/v1/otra'')')");
    await su(`insert into net._http_response values (1, 401, '{"message":"Missing authorization header"}', null, now() - interval '5 minutes'),
      (2, null, null, 'Timeout of 5000 ms reached. Total time: 5001.5 ms (DNS time: 1 ms)', now() - interval '6 minutes'), (3, null, null, 'Timeout of 5000 ms reached. Total time: 5012.7 ms (DNS time: 2 ms)', now() - interval '7 minutes')`);
    const conf = await falla(() => su("insert into public.cfx_config (clave, valor) values ('errores', '{\"activo\":true}') on conflict (clave) do update set valor = public.cfx_config.valor || excluded.valor"));
    await su("delete from public.cfx_salud where clave = 'tareas'"); await su('select public.cfx_error_tareas()');
    const E = await su("select mensaje, donde, veces from public.cfx_errores where tipo = 'tarea' order by mensaje");
    ok(E.length === 2 && /sin permiso: tarea hecha-a-mano/.test(E[0].donde) && !/estaciona-push/.test(E[0].donde) && E[1].veces === 2, '🩺 el 401 nombra la tarea y las demoras se juntan', [conf, E]);
    await su("select cron.schedule('push-viejo', '* * * * *', 'select net.http_post(url := ''https://wphxtspicejywwzlbuux.supabase.co/functions/v1/enviar'')')");
    const foto = async () => JSON.stringify(await su('select * from public.arriendos order by id')), f0 = await foto();
    execSync(`psql -h /var/tmp/pgb -p 54329 -U postgres -v ON_ERROR_STOP=1 -q -d ${DB} -f /tmp/instalar_${DB}.sql`, { stdio: ['ignore', 'ignore', 'pipe'] });
    const J = Object.fromEntries((await su('select jobname, active from cron.job')).map((x) => [x.jobname, x.active]));
    ok(J['push-viejo'] === false && J['estaciona-push'] === true && J['hecha-a-mano'] === true, '⏸️ la tarea repetida sin permiso queda en pausa (no se borra) y las demás siguen', J);
    ok(await foto() === f0 && f0.length > 9, '🔁 instalar.sql otra vez no cambia nada');
  } catch (e) { ok(false, 'error: ' + (e.stack || e)); }
  await t.cerrar();
  console.log(f ? '❌ ' + f + ' fallas' : '✅ G226 p1'); process.exit(f ? 1 : 0);
})();
