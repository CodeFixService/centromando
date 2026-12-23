// G225 5/6 · 🔒📴 Lo que se repite en las 6: 3 verificaciones. FALLAN con lo viejo:
//   1) Seguridad: otro negocio y alguien sin sesión llaman a TODAS las funciones y tablas con los datos de un negocio (intruso.js): no cambian nada y solo ven lo público.
//      Lo que solo sirve con cuenta ya no lo puede llamar anon. Si se abre un hoyo a propósito, el intruso lo encuentra.
//   2) Sin internet: el servidor hizo el pedido o la reserva pero la respuesta no llegó → al repetir es el MISMO (1 fila, mismo link) en Despega, Reservaki y BiciTaller;
//      si no llega ninguna de las dos, el toque siguiente trae el mismo. Escribir con la sesión vencida: se renueva y se guarda 1 vez.
//   3) Base: nada de lo que la base llama se corta a los 5 s · en Despega, si quien compró borra su cuenta, el pedido se queda en la tienda · instalar 2 veces sin perder datos.
// Uso: node g225p5.js [1|2|3]   (RAIZ=/carpeta/con/los/repos/viejos para comparar)
const { execFile } = require('child_process'), fs = require('fs'), { Client } = require('/home/user/node_modules/pg');
const H = (process.env.RAIZ || '/home/user') + '/', REPOS = ['centromando', 'despegapyme', 'reservaki', 'bicitaller', 'billetera', 'estacionamiento'], SOLO = process.argv[2];
let fallas = 0; const ok = (c, m, x) => { if (!c) fallas++; console.log((c ? '✓ ' : '✗ ') + m + (c ? '' : '\n  ' + JSON.stringify(x).slice(0, 2500))); };
const sh = (f, a, env) => new Promise((si, no) => execFile(f, a, { maxBuffer: 1 << 28, env: { ...process.env, ...env } }, (e, o, b) => (e ? no(new Error(String(b || o).slice(-500))) : si(o))));
const base = async (repo, db) => { await sh(__dirname + '/base.sh', [H + repo, db]); const c = new Client({ host: '/var/tmp/pgb', port: 54329, user: 'postgres', database: db }); c.on('error', () => {}); await c.connect(); return { c, q: async (s, v) => (await c.query(s, v)).rows }; };

// Lo que sí puede verse o cambiar desde afuera, revisado a mano: páginas públicas, confirmar un push (id secreto), entrar con QR (código que se muestra) y contar visitas.
const CAMBIA = /^(cfx_push_recibido|cfx_push_abri|cfx_qr_aprobar|cfx_anuncio_marcar|estacionamiento_detalle)\(/;
const LEE = /^(barberia_publica|vista_publica|catalogo_codigos|variantes_de|negocio_publico|cfx_arriendos_publico|cfx_tallas_ver|estacionamiento_detalle|perfil_publico|registro_info|planes_publicos|cfx_qr_ver|cfx_modulo_cupon_ver)\(/;
const SUYO = /^(cfx_caja_abrir|cfx_sellos_guardar|crear_negocio|guardar_patente|nombre_corto|update_my_company)\(/; // devuelven el texto que B mismo escribió
const SIN_ANON = ['cfx_clave_lista', 'cfx_clave_reponer', 'cfx_ingresos_desde', 'cfx_boleta_dte', '_cfx_rec_hoy', '_cfx_rec_plata', 'cfx_es_admin', 'admin_email', 'borrar_avisos', 'soporte_borrar', 'cfx_op', 'cfx_op_tomar', 'cfx_op_guardar'];
async function seguridad() {
  const r = await Promise.all(REPOS.map(async (repo) => {
    const o = JSON.parse((await sh('node', [__dirname + '/intruso.js', repo, '--json'])).split('\n').pop());
    const { c, q } = await base(repo, 'g225p5a_' + repo), anon = (await q("select distinct proname n from pg_proc where pronamespace = 'public'::regnamespace and proname = any($1) and has_function_privilege('anon', oid, 'execute')", [SIN_ANON])).map((x) => x.n); await c.end();
    return { repo, llamadas: o.llamadas, anon, malo: [...o.cambia.filter((x) => x.op !== 'INSERT' && !CAMBIA.test(x.f)), ...o.lee.filter((x) => !LEE.test(x.f) && !SUYO.test(x.f)), ...o.tablas] };
  }));
  const hoyo = JSON.parse((await sh('node', [__dirname + '/intruso.js', 'billetera', '--json'], { HOYO: "create function public.g225_hoyo(p_id uuid) returns void language sql security definer set search_path = '' as 'delete from public.clientes where id = p_id'" })).split('\n').pop());
  const vio = hoyo.cambia.some((x) => /^g225_hoyo/.test(x.f) && x.op === 'DELETE');
  ok(r.every((x) => !x.malo.length && !x.anon.length && x.llamadas > 5000) && vio, '1) Seguridad: ' + r.map((x) => x.repo + ' ' + x.llamadas + ' llamadas, ' + (x.malo.length + x.anon.length) + ' problemas').join(' · ') + ' · hoyo de prueba ' + (vio ? 'encontrado' : 'NO visto'), r.filter((x) => x.malo.length || x.anon.length));
}

async function sinRed() {
  const { abrir } = require('./h'), { APPS } = require('./pulido');
  const CASOS = [
    { repo: 'despegapyme', clave: 'despega', url: () => '/t/?s=ana', fn: 'crear_pedido_invitado', tabla: 'pedidos', cli: 'Cuenta', prep: async () => ({}),
      args: async () => ({ p_slug: 'ana', p_nombre: 'Rosa', p_tel: '56987654321', p_items: [{ clave: 'p2', cant: 1, opcion: null }], p_entrega: 'retiro', p_direccion: '', p_nota: '', p_cobro: 'ahora' }) },
    { repo: 'reservaki', clave: 'reservaki', url: () => '/b/?b=hermanos', fn: 'reservar_invitado', tabla: 'reservas', cli: 'Cuenta',
      args: async (su) => { const b = (await su("select id from public.profiles where email = 'barbero@x.cl'"))[0].id, s = (await su("select id from public.servicios where nombre = 'Corte'"))[0].id;
        const d = new Date(Date.now() + 864e5 * 2); while (d.getUTCDay() !== 3) d.setUTCDate(d.getUTCDate() + 1); d.setUTCHours(15, 0, 0, 0);
        return { p_codigo: 'hermanos', p_barbero: b, p_inicio: d.toISOString(), p_servicios: [s], p_nombre: 'Rosa', p_telefono: '+56987654321' }; } },
    { repo: 'bicitaller', clave: 'bicitaller', url: (t) => '/t/?t=' + t.slug, fn: 'reservar', tabla: 'reservas', cli: 'App',
      args: async (su) => { const t = (await su('select id from public.talleres limit 1'))[0].id; await su("insert into public.links_pago (taller_id, tipo, slot, monto, url, texto, banco, activo) values ($1, 'abono', 1, 1000, 'https://x.cl/pagar', '', '', true)", [t]);
        const d = new Date(Date.now() + 864e5 * 2); while (d.getUTCDay() !== 3) d.setUTCDate(d.getUTCDate() + 1); const f = d.toISOString().slice(0, 10);
        const h = (await su('select h from public.horas_libres($1, $2, 30) h limit 1', [t, f]))[0].h;
        return { p_taller: t, p_servicio: null, p_fecha: f, p_hora: h, p_nombre: 'Rosa', p_telefono: '+56987654321', p_email: '', p_bici: 'Roja', p_nota: '', p_extras: [] }; } }];
  const r = await Promise.all(CASOS.map(async (k) => {
    const o = { repo: k.repo }; let t;
    try {
      const db = 'g225p5b_' + k.repo; await sh(__dirname + '/base.sh', [H + k.repo, db]); t = await abrir(H + k.repo, db); const su = t.sim.su; await APPS[k.clave].cuentas(t); await su('delete from public.' + k.tabla);
      const args = await k.args(su), { ctx, page: p } = await t.nuevo(); let corta = 0, van = 0;
      // La respuesta se pierde: la petición llega a la base (se hace) y al teléfono no le contesta nadie.
      await ctx.route(new RegExp('/rest/v1/rpc/(' + k.fn + '|cfx_op_invitado)$'), async (x) => { if (x.request().method() === 'OPTIONS') return x.fallback(); van++;
        if (corta-- <= 0) return x.fallback();
        const cu = x.request().postDataJSON(), f = x.request().url().split('/').pop(), v = Object.entries(cu);
        await su(`select public.${f}(${v.map(([n], i) => n + ' => $' + (i + 1)).join(', ')})`, v.map(([n, y]) => (y && typeof y === 'object' && !(Array.isArray(y) && /servicios|extras/.test(n)) ? JSON.stringify(y) : y))).catch((e) => { o.sim = e.message; }); return x.abort('connectionreset'); });
      await p.goto(t.base + k.url(t)); await p.waitForFunction((c) => { try { return !!(0, eval)(c); } catch (e) { return false; } }, k.cli, { timeout: 20000 });
      const pedir = (a) => p.evaluate(async ([c, fn, a]) => { try { const x = await (0, eval)(c).rpc(fn, a); return x && (x.token || x.error) || JSON.stringify(x); } catch (e) { return 'ERR ' + e.message; } }, [k.cli, k.fn, a]);
      const filas = async () => +(await su('select count(*) n from public.' + k.tabla))[0].n, tok = async () => (await su('select token from public.' + k.tabla)).map((x) => x.token);
      corta = 1; o.una = await pedir(args); o.n1 = await filas(); o.mismo1 = (await tok()).includes(o.una);
      await su('delete from public.' + k.tabla); await p.evaluate(() => sessionStorage.removeItem('cfx-op-inv')); corta = 2; o.dos = await pedir(args); o.tres = await pedir(args); o.n2 = await filas(); o.mismo2 = (await tok()).includes(o.tres);
      o.bien = o.n1 === 1 && o.mismo1 && /^ERR/.test(o.dos) && o.n2 === 1 && o.mismo2; o.van = van;
    } catch (e) { o.error = e.message; }
    if (t) await t.cerrar(); return o;
  }));
  // Sesión vencida al escribir (Estaciona): la base la rechaza antes de hacer nada → se renueva y se guarda 1 vez.
  const s = {}; { const db = 'g225p5b_est'; await sh(__dirname + '/base.sh', [H + 'estacionamiento', db]); const t = await abrir(H + 'estacionamiento', db), su = t.sim.su;
    try { await su("insert into public.cfx_config values ('errores', '{\"activo\":true}') on conflict (clave) do update set valor = excluded.valor");
      await t.sim.crearUsuario('b@x.cl', 'clave123'); await su("update public.perfiles set acepto_terminos = now(), verificado = true, nombre = 'Beto'");
      const { ctx, page } = await t.nuevo(); await page.close(); await ctx.addInitScript(() => { window.CFX_ERRORES_LOCAL = true; localStorage.setItem('cfx-err-on', '1'); }); const p = await ctx.newPage(); let n = 0;
      await p.goto(t.base + '/index.html'); await p.waitForTimeout(3000); await p.evaluate(async () => { await Api.ingresar('b@x.cl', 'clave123'); await Api.refrescar(); });
      await ctx.route('**/rest/v1/rpc/guardar_patente', (x) => { if (x.request().method() === 'OPTIONS') return x.fallback(); return ++n === 1 ? x.fulfill({ status: 401, headers: { 'access-control-allow-origin': '*' }, contentType: 'application/json', body: '{"code":"PGRST303","message":"JWT expired"}' }) : x.fallback(); });
      s.err = await p.evaluate(async () => { const { error } = await Api.sb.rpc('guardar_patente', { p_patente: 'BBCL23', p_alias: 'Auto' }); return error ? error.message : ''; }); s.van = n; s.filas = +(await su('select count(*) n from public.patentes'))[0].n;
    } catch (e) { s.err = e.message; } await t.cerrar(); }
  ok(r.every((x) => x.bien) && !s.err && s.van === 2 && s.filas === 1, '2) Se corta la respuesta: ' + r.map((x) => x.repo + ' ' + x.n1 + '/' + x.n2 + ' fila').join(' · ') + ' · sesión vencida al escribir: ' + (s.err || 'se guardó ' + s.filas + ' vez'), { r, s });
}

async function enBase() {
  const r = await Promise.all(REPOS.map(async (repo) => {
    const sql = fs.readFileSync(H + repo + '/supabase/instalar.sql', 'utf8'), cortos = [...sql.matchAll(/net\.http_post\(/g)].filter((m) => !/timeout_milliseconds := \d{5}/.test(sql.slice(m.index, m.index + 900))).length;
    const db = 'g225p5c_' + repo, { c, q } = await base(repo, db), o = { repo, cortos };
    if (repo === 'despegapyme') {
      const nuevo = async (mail, d) => (await q('insert into auth.users (email, raw_user_meta_data) values ($1, $2) returning id', [mail, JSON.stringify(d)]))[0].id;
      const n = await nuevo('t@x.cl', { tipo: 'negocio', empresa: 'Tienda' }); await q("insert into public.user_invites (email, nombre, role, negocio_id) values ('c@x.cl', 'Pepe', 'client', $1)", [n]); const cl = await nuevo('c@x.cl', {});
      await q("update public.profiles set telefono = '56911112222' where id = $1", [cl]);
      for (const e of ['entregado', 'preparando']) await q("insert into public.pedidos (negocio_id, cliente_id, lineas, subtotal, total, entrega, estado) values ($1, $2, '[]', 9000, 9000, 'retiro', $3)", [n, cl, e]);
      await q("select set_config('request.jwt.claim.sub', $1, false)", [cl]); await q('select public.delete_my_account()'); await q("select set_config('request.jwt.claim.sub', '', false)");
      o.pedidos = JSON.stringify(await q('select estado, total::int, cliente_id c, invitado_nombre n, invitado_tel t from public.pedidos order by estado')); o.cuenta = +(await q('select count(*) n from auth.users where id = $1', [cl]))[0].n;
      await sh('psql', ['-h', '/var/tmp/pgb', '-p', '54329', '-U', 'postgres', '-v', 'ON_ERROR_STOP=1', '-q', '-d', db, '-f', '/tmp/instalar_' + db + '.sql']); o.despues = +(await q('select count(*) n from public.pedidos'))[0].n;
      o.bien = o.cuenta === 0 && o.despues === 2 && o.pedidos === '[{"estado":"entregado","total":9000,"c":null,"n":"Pepe","t":null},{"estado":"preparando","total":9000,"c":null,"n":"Pepe","t":"56911112222"}]';
    } else o.bien = true;
    await c.end(); return o;
  }));
  ok(r.every((x) => !x.cortos && x.bien), '3) Llamadas con tope de 5 s: ' + r.map((x) => x.repo + ' ' + x.cortos).join(' · ') + ' · pedidos que quedan al borrar la cuenta de quien compró: ' + r.find((x) => x.pedidos).despues, r);
}
(async () => {
  await Promise.all([[1, seguridad], [2, sinRed], [3, enBase]].filter(([n]) => !SOLO || +SOLO === n).map(([, f]) => f().catch((e) => ok(false, f.name + ' se cortó: ' + e.message, {}))));
  console.log(fallas ? '❌ ' + fallas + ' falla(s)' : '✅ g225p5 OK'); process.exit(fallas ? 1 : 0);
})();
