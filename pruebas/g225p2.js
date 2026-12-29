// G225 2/6 · 🧹 Cuentas borradas: 3 verificaciones (en la base, sin navegador), FALLAN con lo viejo:
//   1) en las 6 apps, al eliminar un negocio por el camino real de la app, las tablas cfx_* suyas quedan vacías (por id de cuenta y por id de local);
//   2) lo que debe quedar, queda: pagos, cobros, boletas e historial; lo del OTRO negocio, entero; borrar la cuenta de quien compró no toca lo que dejó en un negocio;
//      el dominio andando pasa a "baja", la compra recurrente se apaga y la llave de Mercado Pago solo queda si hay una suscripción viva;
//   3) instalar.sql de nuevo (como ⬆️ Actualizar base) no borra nada, tampoco lo que ya estaba suelto; y si un paso falla, la cuenta se borra igual y queda anotado.
// Uso: node g225p2.js   (RAIZ=/carpeta/con/los/repos/viejos para comparar)
const { exec } = require('child_process'), { Client } = require('/home/user/node_modules/pg');
const H = (process.env.RAIZ || '/home/user') + '/';
let fallas = 0; const ok = (c, m, x) => { if (!c) fallas++; console.log((c ? '✓ ' : '✗ ') + m + (c ? '' : '\n  ' + JSON.stringify(x).slice(0, 1800))); };
const sh = (o) => new Promise((si, no) => exec(o, { maxBuffer: 1 << 28 }, (e, a, b) => (e ? no(new Error(b.slice(-400))) : si(a))));
const X = '00000000-0000-4000-8000-0000000000';

// Una fila en cada tabla. n = negocio (cuenta o local), k = marca única de 2 letras.
const BORRAR = {
  cfx_encargos: ['negocio, codigo, que, cliente_nombre', "$1, 'E'||$2, 'Zapatos', 'Pepe'"], cfx_garantias: ['negocio, que', "$1, 'Freno '||$2"],
  cfx_fichas: ['negocio, ref_id', '$1, $2'], cfx_fichas_cfg: ['negocio', '$1'], cfx_arr_conf: ['negocio', '$1'], cfx_arr_items: ['negocio, nombre', "$1, 'Taladro '||$2"],
  cfx_arriendos: ['negocio, item_id, codigo, desde, hasta', "$1, (select id from public.cfx_arr_items where negocio = $1), 'A'||$2, now(), now() + interval '1 day'"],
  cfx_ofertas: ['negocio, codigo, que, oferta, cliente_nombre', "$1, 'O'||$2, 'Bici', 1000, 'Pepe'"], cfx_claves: ['negocio, clave', "$1, 'CLAVE-'||$2"],
  cfx_giftcards: ['negocio, codigo, monto, saldo, vence', "$1, 'GC'||$2, 5000, 5000, current_date + 30"], cfx_notas: ['id, cuenta, texto', "gen_random_uuid(), $1, 'Llamar '||$2"],
  cfx_crece_vistos: ['cuenta, clave', '$1, $2'],  // G233
  cfx_ia_frases: ['negocio, frase', "$1, 'vende un pan '||$2"], cfx_catalogo_propio: ['negocio, lista, valor', "$1, 'marcas', 'Marca '||$2"], cfx_tallas_cfg: ['negocio', '$1'],
  cfx_redes: ['negocio', '$1'], cfx_resenas: ['negocio', '$1'], cfx_estudio: ['negocio, tipo, titulo', "$1, 'idea', $2"], cfx_caja_turnos: ['negocio, nota', '$1, $2'],
  cfx_contador: ['negocio, token', "$1, rpad('tok'||$2, 24, 'x')"], cfx_equipos: ['sesion, usuario, dispositivo', "gen_random_uuid(), $1, 'aparato-'||$2"],
  cfx_descuentos: ['owner_id, codigo, porcentaje', "$1, 'CUPON'||$2, 10"], cfx_sellos_cfg: ['owner_id, meta', '$1, 5'],
  cfx_calificaciones: ['ref, de_negocio, negocio_id, estrellas', "'r'||$2, false, $1, 5"], cfx_modulos_negocio: ['negocio, modulo, hasta, origen', "$1, 'giftcards', now() + interval '9 days', 'pago'"],
  cfx_flow_negocio: ['negocio, apikey, secret', "$1, 'k'||$2, 's'"], cfx_mp_negocio: ['negocio, token', "$1, 't'||$2"]
};
const QUEDA = {
  cfx_pagos: ['cuenta, rol, periodo, monto, medio', "$1, 'negocio', 'mensual', 4990, 'mp'", 'cuenta'], cfx_boletas: ['negocio_id, ref, folio', "$1, 'venta-'||$2, '77'", 'negocio_id'],
  cfx_mp_neg_cobros: ['negocio, ref, monto', "$1, 'c'||$2, 1000", 'negocio'], cfx_recurrente_cobros: ['rec, negocio, fecha', 'gen_random_uuid(), $1, current_date', 'negocio'],
  cfx_boleta_cuentas: ['negocio_id, rut, razon, giro, direccion, comuna, modo, apikey', "$1, '1-9', 'Ana', 'Venta', 'Calle 1', 'Talca', 'openfactura', 'llave'", 'negocio_id'],
  cfx_recurrentes: ['negocio, nombre, proxima', "$1, 'Pan '||$2, current_date + 9", 'negocio']
};
const col = (t) => ({ cfx_notas: 'cuenta', cfx_crece_vistos: 'cuenta', cfx_equipos: 'usuario', cfx_descuentos: 'owner_id', cfx_sellos_cfg: 'owner_id', cfx_calificaciones: 'negocio_id' })[t] || 'negocio';

// Cada app: crea dos negocios (a borrar y otro) y dice cómo se elimina de verdad. ids = todos los id con que esa app guarda "negocio".
const APPS = {
  centromando: { datos: () => ({}), borrar: (q, u) => q('delete from auth.users where id = $1', [u]) },  // función servidor: auth.admin.deleteUser
  despegapyme: { datos: (n) => ({ tipo: 'negocio', empresa: n }), borrar: (q, u) => q("select set_config('request.jwt.claim.sub', $1, false)", [u]).then(() => q('select public.delete_my_account()')) },
  reservaki: { datos: (n) => ({ rol: 'barberia', barberia: n, nombre: 'Ana', telefono: '+569' + ({ Uno: '11112222', Dos: '33334444' }[n] || '77778888') }), local: ['barberias', 'owner_id'],
    admin: async (q) => (await q("insert into auth.users (email, raw_user_meta_data) select public.admin_email(), '{}' returning id"))[0].id,
    borrar: async (q, u, n, adm) => { await q("select set_config('request.jwt.claim.sub', $1, false)", [adm]); await q('select public.eliminar_cuenta($1, $2)', [u, n]); } },
  bicitaller: { datos: (n) => ({ rol: 'taller', taller_nombre: n, nombre: 'Ana' }), local: ['talleres', 'owner_id'],  // función servidor: borra las cuentas y luego borrar_taller
    borrar: async (q, u, n, adm, local) => { await q('delete from auth.users where id in (select id from public.perfiles where taller_id = $1)', [local]); await q('select public.borrar_taller($1)', [local]); } },
  billetera: { datos: () => ({}), local: ['negocios', 'dueno'],  // a los 30 días la tarea horaria borra el local y la cuenta
    crearLocal: (q, u, n) => q('insert into public.negocios (dueno, nombre) values ($1, $2)', [u, n]),
    borrar: async (q, u, n) => { await q("select set_config('request.jwt.claim.sub', $1, false)", [u]); await q('select public.borrar_mi_cuenta($1)', [n]); await q("update public.negocios set eliminar_desde = now() - interval '1 day' where dueno = $1", [u]);
      await q('delete from privado.tareas_hechas'); await q('select privado.tarea_horaria()'); } },
  estacionamiento: { datos: () => ({}), borrar: (q, u) => q('delete from auth.users where id = $1', [u]) }  // función enviar: auth.admin.deleteUser
};

async function app(repo) {
  const A = APPS[repo], db = 'g225p2_' + repo, o = { repo, sueltas: [], perdidas: [], mal: [] };
  await sh(__dirname + '/base.sh ' + H + repo + ' ' + db);
  const c = new Client({ host: '/var/tmp/pgb', port: 54329, user: 'postgres', database: db }); c.on('error', () => {}); await c.connect();
  const q = async (s, v) => (await c.query(s, v)).rows, n1 = async (s, v) => +(await q(s, v))[0].n;
  try {
    const crear = async (mail, n) => {
      const u = (await q('insert into auth.users (email, raw_user_meta_data) values ($1, $2) returning id', [mail, JSON.stringify(A.datos(n))]))[0].id;
      if (A.crearLocal && !(await n1('select count(*) n from public.' + A.local[0] + ' where ' + A.local[1] + ' = $1', [u]))) await A.crearLocal(q, u, n);
      const l = A.local ? (await q('select id from public.' + A.local[0] + ' where ' + A.local[1] + ' = $1', [u]))[0].id : null; return { u, l, ids: l ? [u, l] : [u] };
    };
    const uno = await crear('uno@x.cl', 'Uno'), dos = await crear('dos@x.cl', 'Dos'), adm = A.admin ? await A.admin(q) : null;
    const cli = (await crear('cli@x.cl', 'Cliente')).u, suelto = X + '99';
    let k = 10; const poner = async (T, id) => { for (const t in T) await q(`insert into public.${t} (${T[t][0]}) select ${T[t][1]} from (select $1::uuid a, $2::text b) z`, [id, 'K' + k++]); };
    for (const id of [...uno.ids, ...dos.ids, suelto]) { await poner(BORRAR, id); await poner(QUEDA, id); }
    await q("insert into public.cfx_giftcard_usos (giftcard, monto) select id, 100 from public.cfx_giftcards");
    await q("insert into public.cfx_dominios (negocio, dueno, host, estado) values ($1, $2, 'www.uno.cl', 'activo'), ('viejo', $2, 'www.pedido.cl', 'pedido'), ($3, $4, 'www.dos.cl', 'activo')", [uno.ids[uno.ids.length - 1], uno.u, dos.ids[dos.ids.length - 1], dos.u]);
    await q("insert into public.cfx_encargos (negocio, codigo, que, cliente_nombre, cliente_uid) values ($1, 'ECLI', 'Casco', 'Cli', $2)", [dos.u, cli]);
    const cuenta = async (id) => { const r = {}; for (const t in BORRAR) r[t] = await n1(`select count(*) n from public.${t} where ${col(t)} = $1`, [id]); for (const t in QUEDA) r[t] = await n1(`select count(*) n from public.${t} where ${QUEDA[t][2]} = $1`, [id]); return JSON.stringify(r); };
    const foto = async () => { const r = []; for (const id of [...dos.ids, suelto]) r.push(await cuenta(id)); return r; }, antes = await foto();

    // 3a) actualizar la base con datos adentro (y con algo ya suelto): nada cambia.
    const todo = async () => { const r = []; for (const id of [...uno.ids, ...dos.ids, suelto]) r.push(await cuenta(id)); return r.join(); }, t0 = await todo();
    await sh(`psql -h /var/tmp/pgb -p 54329 -U postgres -v ON_ERROR_STOP=1 -q -d ${db} -f /tmp/instalar_${db}.sql`); o.dosVeces = (await todo()) === t0;

    // Una suscripción viva en Mercado Pago solo en el id de la cuenta: su llave se conserva (la del local, no).
    await q("insert into public.cfx_mp_neg_subs (negocio, ref, monto, estado) values ($1, 'viva', 1000, 'activa')", [uno.u]);
    // 3b) un paso que falla no impide borrar la cuenta.
    await q("update public.cfx_config set valor = '{\"activo\": true}' where clave = 'errores'"); await q("create function public.g225_no() returns trigger language plpgsql as $$ begin raise exception 'no se puede'; end $$");
    await q('create trigger g225_no before delete on public.cfx_tallas_cfg for each row execute function public.g225_no()');
    await A.borrar(q, uno.u, 'Uno', adm, uno.l); await q("select set_config('request.jwt.claim.sub', '', false)");
    o.borrada = !(await n1('select count(*) n from auth.users where id = $1', [uno.u])) && (!A.local || !(await n1('select count(*) n from public.' + A.local[0] + ' where id = $1', [uno.l])));
    o.anotado = await n1("select count(*) n from public.cfx_errores where mensaje like 'Cuenta borrada%'");

    for (const id of uno.ids) {
      for (const t in BORRAR) if (t !== 'cfx_tallas_cfg' && !(t === 'cfx_mp_negocio' && id === uno.u) && await n1(`select count(*) n from public.${t} where ${col(t)} = $1`, [id])) o.sueltas.push(t + (id === uno.l ? ' (local)' : ''));
      for (const t in QUEDA) if (await n1(`select count(*) n from public.${t} where ${QUEDA[t][2]} = $1`, [id]) !== 1) o.perdidas.push(t);
      if (!(await n1("select count(*) n from public.cfx_modulos_historial where negocio = $1 and accion = 'quita'", [id]))) o.perdidas.push('historial');
    }
    if (await n1('select count(*) n from public.cfx_giftcard_usos') !== dos.ids.length + 1) o.sueltas.push('cfx_giftcard_usos');
    if (await n1('select count(*) n from public.cfx_mp_negocio where negocio = $1', [uno.u]) !== 1) o.mal.push('llave MP con suscripción viva');
    if (await n1('select count(*) n from public.cfx_recurrentes where activa and negocio = any($1)', [uno.ids])) o.mal.push('recurrente sigue activa');
    if (await n1('select count(*) n from public.cfx_boleta_cuentas where apikey is not null and negocio_id = any($1)', [uno.ids])) o.mal.push('llave de boletas');
    o.dominios = (await q('select host, estado from public.cfx_dominios order by host')).map((d) => d.host + ' ' + d.estado).join();
    if (o.dominios !== 'www.dos.cl activo,www.uno.cl baja') o.mal.push('dominios');
    await q('delete from auth.users where id = $1', [cli]);
    if (await n1("select count(*) n from public.cfx_encargos where codigo = 'ECLI'") !== 1) o.mal.push('encargo del cliente borrado');
    await q("delete from public.cfx_encargos where codigo = 'ECLI'"); const fin = await foto(), a = antes.map((x) => JSON.parse(x)); a[0].cfx_encargos--;
    if (JSON.stringify(a.map((x) => JSON.stringify(x))) !== JSON.stringify(fin)) o.mal.push('se tocó otro negocio o lo ya suelto');
  } catch (e) { o.mal.push(e.message); o.error = true; }
  await c.end(); return o;
}
if (require.main !== module) module.exports = { APPS }; else (async () => {
  const r = await Promise.all(Object.keys(APPS).map(app)), n = (f) => r.map((o) => o.repo + ' ' + f(o)).join(' · ');
  ok(r.every((o) => o.borrada && !o.sueltas.length), '1) Cuenta eliminada → tablas que quedaron sueltas: ' + n((o) => (o.error ? 'ERROR' : o.sueltas.length)), r);
  ok(r.every((o) => !o.perdidas.length && !o.mal.length), '2) Se conserva lo de plata y lo de los demás: ' + n((o) => (o.perdidas.length + o.mal.length ? 'MAL' : 'bien')), r);
  ok(r.every((o) => o.dosVeces && o.borrada && o.anotado === 1), '3) Actualizar la base no borra nada · un paso que falla queda anotado y la cuenta se borra igual: ' + n((o) => [o.dosVeces, o.borrada, o.anotado].join('/')), r);
  console.log(fallas ? '❌ ' + fallas + ' falla(s)' : '✅ g225p2 OK'); process.exit(fallas ? 1 : 0);
})().catch((e) => { console.log('✗ ' + (e && e.stack || e)); process.exit(1); });
