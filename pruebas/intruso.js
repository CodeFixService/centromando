// 🕵️ G225 5/6 · Intruso: en una base local con datos de un negocio A (cuentas, clientes, trabajadores y 1 fila en cada tabla), el dueño de OTRO negocio (B)
// y alguien sin sesión llaman a TODAS las funciones que pueden usar, y leen/cambian TODAS las tablas, con los id y códigos de A.
// Anota: "cambia" = una fila de A cambió o se borró · "lee" = la respuesta trae datos privados de A (los textos de A dicen ZZA).
// Uso: node intruso.js despegapyme|reservaki|bicitaller|billetera|estacionamiento|centromando [función]     (cada llamada se deshace)
process.env.MOD = '1';
const { execSync } = require('child_process'), { crear } = require('./sim');
const { APPS: PUL } = require('./pulido'), { APPS: P2 } = require('./g225p2');
const H = (process.env.RAIZ || '/home/user') + '/', CLAVE = { despegapyme: 'despega', reservaki: 'reservaki', bicitaller: 'bicitaller', billetera: 'billetera', estacionamiento: 'estaciona', centromando: 'cm' };
const PNG = 'data:image/png;base64,iVBORw0KGgo=', FIJOS = [[/^(imagen|foto|firma|logo)$/, /^text$/, PNG], [/^(url|host|link)$/, /^text$/, 'https://x.cl/a'], [/^sesion$/, /^text$/, 'a'.repeat(20)], [/monto|saldo|precio|total/, /int|numeric/, 5000], [/^(meses|slot|slots|estrellas)$/, /int/, 1], [/^clave$|codigo/, /^text$/, 'ZZAK7777'],
  [/^desde$|^inicio$/, /timestamp|date/, new Date(Date.now() + 864e5)], [/^hasta$|^fin$|vence/, /timestamp|date/, new Date(Date.now() + 9e7 * 3)], [/^rut$/, /text/, '11111111-1'], [/mail/, /text/, 'zza@x.cl']];
const LIT = /'([a-z0-9_ñáéíóú]{2,24})'/g;
async function intruso(repo, solo) {
  const db = 'intr_' + (process.env.HOYO ? 'h_' : '') + repo; execSync(__dirname + '/base.sh ' + H + repo + ' ' + db, { stdio: 'ignore' });
  const sim = crear({ db, log: () => {} }), su = sim.su, t = { sim }, salida = { cambia: [], lee: [], tablas: [], llamadas: 0, funciones: 0, anon: [] };
  await PUL[CLAVE[repo]].cuentas(t);
  const adm = (await su("select id from auth.users where email like '%@gmail.com'")).map((x) => x.id);
  const A = (await su('select id from auth.users')).map((x) => x.id).filter((x) => !adm.includes(x));
  const dueno = (await su("select id from auth.users where email in ('tienda@x.cl','dueno@x.cl','taller@x.cl','socio@x.cl') limit 1"))[0].id;
  const crearB = async (mail, nom) => { const u = (await sim.crearUsuario(mail, 'clave123', P2[repo].datos(nom))).id; if (P2[repo].crearLocal) await P2[repo].crearLocal(su, u, nom); return u; };
  const B = await crearB('intruso@x.cl', 'Dos'), yo = process.env.COMO === 'dueno' ? dueno : process.env.COMO === 'cliente' ? (await su("select id from auth.users where email in ('cli@x.cl','ciclista@x.cl','conductor@x.cl') limit 1"))[0].id : B; // COMO=dueno: control, lo que SÍ puede hacer A con lo suyo
  for (const c of ['terms_at', 'acepto_terminos', 'terminos_at']) for (const p of ['profiles', 'perfiles']) await su(`update public.${p} set ${c} = now()`).catch(() => {});
  await su("insert into public.cfx_modulos_negocio (negocio, modulo, hasta, origen) select $1, clave, now() + interval '60 days', 'regalo' from public.cfx_modulos_registro on conflict do nothing", [B]);
  // --- 1 fila de A en cada tabla vacía (sin disparadores ni llaves foráneas: solo importa de quién es)
  const c = await sim.pool.connect(), q = async (s, v) => (await c.query(s, v)).rows;
  const cols = await q(`select c.relname t, n.nspname s, a.attname col, format_type(a.atttypid, null) ty, a.attnotnull nn, a.atthasdef def, a.attgenerated <> '' or a.attidentity <> '' gen,
      (select format('%I.%I', fn.nspname, fc.relname) from pg_constraint k join pg_class fc on fc.oid = k.confrelid join pg_namespace fn on fn.oid = fc.relnamespace where k.contype = 'f' and k.conrelid = c.oid and k.conkey = array[a.attnum] limit 1) fk,
      (select string_agg(pg_get_constraintdef(k.oid), ' ') from pg_constraint k where k.contype = 'c' and k.conrelid = c.oid and a.attnum = any(k.conkey)) chk
    from pg_class c join pg_namespace n on n.oid = c.relnamespace join pg_attribute a on a.attrelid = c.oid where c.relkind = 'r' and n.nspname in ('public', 'privado') and a.attnum > 0 and not a.attisdropped order by c.oid, a.attnum`);
  const T = {}; for (const x of cols) (T[x.s + '.' + x.t] = T[x.s + '.' + x.t] || []).push(x);
  const patron = () => ids.join('|'); let ids = [...A];
  const global_ = /cfx_config|cfx_modulos_registro|app_settings|app_secrets|\.config$|\.ajustes|\.planes$|textos|feriados|versiones|cfx_secretos|cfx_lanz|cfx_socios|reglas/;
  await c.query("set session_replication_role = replica");
  const juntar = async () => { for (const n in T) { if (global_.test(n) || !T[n].some((x) => x.col === 'id' && x.ty === 'uuid')) continue; for (const r of await q(`select id from ${n} x where to_jsonb(x)::text ~ $1 and to_jsonb(x)::text !~ $2 limit 40`, [patron(), B]).catch(() => [])) if (!ids.includes(r.id)) ids.push(r.id); } };
  await juntar(); const sin = [];
  // G226 2/6: tablas con reglas que los datos de relleno no cumplen → su fila de ejemplo a mano.
  const HASH = require('crypto').createHash('sha256').update('ZZA' + dueno).digest('hex'), otroA = A.find((x) => x !== dueno) || dueno, MENOR = [dueno, otroA === dueno ? 'ffffffff-0000-4000-8000-000000000000' : otroA].sort(), neg = repo === 'billetera' ? (await q('select id from public.negocios where dueno = $1', [dueno]))[0].id : dueno;
  const FILAS = { 'public.cfx_pruebas_usadas': { hash: HASH, item: 'zza' }, 'public.cfx_fallas': { cuenta: dueno, texto: 'ZZA no me funciona la caja', email: 'zza@x.cl' }, 'public.cfx_tunel': { id: 1, hash: HASH }, 'public.cfx_catalogo_propio': { negocio: neg, lista: 'marcas', valor: 'ZZA marca' },
    'public.cfx_equipos': { sesion: require('crypto').randomUUID(), usuario: dueno, dispositivo: 'ZZA-equipo-0001', nombre: 'ZZA teléfono' }, 'public.suscripciones': { negocio_id: dueno, cliente_id: otroA, items: '[{"clave":"p1","cant":1}]', cada: 30, entrega: 'retiro', direccion: 'ZZA 123' },
    'public.ml_vinculos': { negocio_id: dueno, item_id: 'MLC123456', clave: 'p1', titulo: 'ZZA polera' }, 'public.cm_puentes': { app: 'zza', secreto: 'ZZA' + HASH }, 'public.vinculos': { a: MENOR[0], b: MENOR[1] },
    'public.conexiones': { a: neg, b: 'ffffffff-0000-4000-8000-000000000000', solicitada_por: 'ffffffff-0000-4000-8000-000000000000' }, 'public.conexion_movs': { autor: 'ffffffff-0000-4000-8000-000000000000', tipo: 'presto', monto: 5000, descripcion: 'ZZA préstamo' },
    'public.recordatorios_cliente': { tel_norm: '911110000', nombre: 'ZZA Ana', telefono: '+56911110000' } };
  ids.push(HASH);
  for (let vuelta = 0; vuelta < 3; vuelta++) {
    for (const n in T) {
      if (global_.test(n) || (await q(`select 1 from ${n} x where to_jsonb(x)::text ~ $1 and to_jsonb(x)::text !~ $2 limit 1`, [patron(), B])).length) continue;
      const nom = [], val = []; let falta = '';
      for (const x of T[n]) {
        if (x.gen) continue; let v; const fila = (FILAS[n] || {})[x.col]; if (fila !== undefined) { nom.push('"' + x.col + '"'); val.push(fila); continue; }
        const fijo = FIJOS.find(([re, ty]) => re.test(x.col) && ty.test(x.ty));
        const lits = x.chk ? [...x.chk.matchAll(/'([^']+)'::text/g)].map((m) => m[1]).filter((l) => /^[\wáéíóúñ -]+$/.test(l)) : [];
        if (x.fk) { const r = await q(`select id from ${x.fk} z where id::text = any($1) order by id::text = $2 desc limit 1`, [ids, dueno]).catch(() => []); if (r.length) v = r[0].id; else { const r2 = await q(`select id from ${x.fk} z where to_jsonb(z)::text ~ $1 limit 1`, [patron()]).catch(() => []); if (r2.length) v = r2[0].id; } }
        else if (x.ty === 'uuid' && !(x.col === 'id' && x.def)) v = x.col === 'id' ? require('crypto').randomUUID() : dueno;
        else if (fijo && (x.nn || !/estado/.test(x.col))) v = fijo[2];
        else if (!x.nn || x.def) { if (x.ty === 'text' && !x.def && !lits.length && !/token|clave|codigo/.test(x.col)) v = 'ZZA'; else continue; }
        else if (/^(text|character)/.test(x.ty)) v = lits[0] || (/token/.test(x.col) ? require('crypto').randomBytes(16).toString('hex') : 'ZZA' + nom.length);
        else if (/int|numeric|double|real/.test(x.ty)) v = 5; else if (/bool/.test(x.ty)) v = true; else if (/json/.test(x.ty)) v = '{}'; else if (/date|timestamp/.test(x.ty)) v = new Date(Date.now() + 864e5 * (1 + nom.length)); else if (/\[\]$/.test(x.ty)) v = '{}'; else if (/^time/.test(x.ty)) v = '10:00';
        if (v === undefined) { if (x.nn && !x.def) falta = x.col; continue; } nom.push('"' + x.col + '"'); val.push(v);
      }
      for (let i = 0; i < 12; i++) try { const r = (await q(`insert into ${n} as z (${nom}) values (${val.map((_, j) => '$' + (j + 1))}) returning to_jsonb(z) j`, val))[0].j; if (/^[0-9a-f-]{36}$/.test(r.id || '')) ids.push(r.id); break; }
      catch (e) { const k = nom.indexOf('"' + (e.column || '') + '"'), m = /violates check constraint "(.*?)"/.exec(e.message); // un texto libre que no calza: se saca
        const j = m ? nom.findIndex((z, a) => val[a] === 'ZZA' && m[1].includes(z.replace(/"/g, ''))) : k; if (j < 0 && m) { const o = nom.findIndex((z, a) => { const y = T[n].find((w) => '"' + w.col + '"' === z); return (!y.nn || y.def) && !ids.includes(val[a]); }); if (o >= 0) { nom.splice(o, 1); val.splice(o, 1); continue; } }
        if (j < 0) { if (vuelta === 2) sin.push(n + ' (' + (falta || e.message.slice(0, 70)) + ')'); break; } nom.splice(j, 1); val.splice(j, 1); }
    }
    await juntar();
  }
  salida.sin = sin;
  // Los textos libres de A quedan marcados, para reconocerlos en una respuesta.
  for (const n in T) { if (global_.test(n)) continue; for (const x of T[n]) if (/^text$/.test(x.ty) && !x.gen && !/estado|tipo|rol|plan|slug|codigo|token|clave|modulo|url|host|color|^mod|origen|medio|periodo|endpoint|p256|auth|puesto|id$|_ref|^ref/.test(x.col))
    await q(`update ${n} x set "${x.col}" = left('ZZA ' || "${x.col}", 60) where to_jsonb(x)::text ~ $1 and to_jsonb(x)::text !~ $2 and coalesce("${x.col}", '') <> '' and "${x.col}" !~ '^(ZZA|data:)'`, [patron(), B]).catch(() => {}); }
  await c.query('set session_replication_role = origin');
  // --- Vigía: cualquier cambio a una fila de A queda anotado
  await c.query(`create schema vigia; create table vigia.a (id text primary key); create table vigia.log (t text, op text, v text, n text); grant usage on schema vigia to public;
    create function vigia.mira() returns trigger language plpgsql security definer as $$ declare o text := case when tg_op <> 'INSERT' then to_jsonb(old)::text end; n text := case when tg_op <> 'DELETE' then to_jsonb(new)::text end;
      begin if o is distinct from n and coalesce(o, n) ~ (select string_agg(id, '|') from vigia.a) then insert into vigia.log values (tg_table_name, tg_op, left(o, 600), left(n, 600)); end if; return null; end $$`);
  await q('insert into vigia.a select unnest($1::text[])', [ids]);
  for (const n in T) await c.query(`create trigger zz_vigia after insert or update or delete on ${n} for each row execute function vigia.mira()`);
  if (process.env.HOYO) await c.query(process.env.HOYO); // control: un hoyo a propósito, para ver que lo encuentra
  // --- Con qué se prueba: 2 id por tabla de A, y los códigos públicos
  const cand = [...new Set([dueno, ...A])], num = new Set([1]), cods = new Set();
  for (const n in T) { const tid = T[n].find((x) => x.col === 'id'); if (global_.test(n) || !tid) continue;
    for (const r of await q(`select to_jsonb(x) j from ${n} x where to_jsonb(x)::text ~ $1 and to_jsonb(x)::text !~ $2 limit 2`, [patron(), B])) { if (tid.ty === 'uuid') { if (!cand.includes(r.j.id)) cand.push(r.j.id); } else if (/int/.test(tid.ty)) num.add(r.j.id); for (const k of ['slug', 'codigo']) if (r.j[k] && typeof r.j[k] === 'string') cods.add(r.j[k]); } }
  const F = await q(`select p.oid, p.proname f, p.oid::regprocedure::text firma, (select array_agg(format_type(x, null) order by o) from unnest(p.proargtypes) with ordinality z(x, o)) tipos, p.proargnames noms, p.prosrc src, p.proretset, has_function_privilege('anon', p.oid, 'execute') an
    from pg_proc p where p.pronamespace = 'public'::regnamespace and p.prokind = 'f' and p.prorettype <> 'trigger'::regtype and has_function_privilege('authenticated', p.oid, 'execute') order by 2`);
  const jw = (u) => JSON.stringify(u ? { sub: u, role: 'authenticated', email: 'intruso@x.cl' } : { role: 'anon' });
  const correr = async (u, sql, v) => {
    await c.query('begin'); let r = null, err = null, log = [];
    try { await c.query(`select set_config('request.jwt.claim.sub', $1, true), set_config('request.jwt.claims', $2, true), set_config('request.jwt.claim.role', $3, true)`, [u || '', jw(u), u ? 'authenticated' : 'anon']);
      await c.query(`set local statement_timeout = 4000; set local role ${u ? 'authenticated' : 'anon'}`); r = await c.query(sql, v); await c.query('reset role'); log = (await c.query('select * from vigia.log')).rows; } catch (e) { err = e.message; }
    await c.query('rollback'); salida.llamadas++; return { r, err, log };
  };
  const ya = new Set(), nota = (lista, k, x) => { if (ya.has(k)) return; ya.add(k); lista.push(x); };
  for (const f of F) {
    if (/^cfx_op$|^cfx_tunel|^cfx_error/.test(f.f) || (solo && f.f !== solo)) continue; salida.funciones++;
    const tp = f.tipos || [], tieneId = tp.some((x) => /uuid|bigint/.test(x)) || tp.some((x) => /json/.test(x));
    const lits = tp.map((x, i) => { if (x !== 'text') return [null]; const nm = f.noms && f.noms[i], L = []; if (nm) for (const m of f.src.matchAll(new RegExp('(?:coalesce\\()?\\b' + nm + "\\b[^;\\n]{0,24}?(?:=|<>|in)\\s*\\(?((?:'[^']*'(?:,\\s*)?)+)", 'g'))) for (const l of m[1].matchAll(LIT)) L.push(l[1]); return [...new Set(L)].slice(0, 6); });
    const textos = tp.map((x, i) => (x === 'text' ? (lits[i].length ? lits[i] : null) : null));
    const base = tieneId ? (tp.some((x) => /uuid|json/.test(x)) ? cand : [...num]) : (tp.includes('text') ? [...cand.slice(0, 40), ...cods] : [null]);
    const nAc = Math.max(1, ...textos.map((x) => (x ? x.length : 1)));
    for (const [quien, u] of [['B', yo], ...(f.an ? [['nadie', null]] : [])]) for (const id of base) for (let ac = 0; ac < nAc; ac++) {
      const dos = tp.filter((x) => x === 'uuid').length > 1 ? [id, dueno] : [id];
      for (const otro of [...new Set(dos)]) {
        let pri = true; const v = tp.map((x, i) => { if (x === 'uuid') { const y = pri ? id : otro; pri = false; return y; } if (x === 'bigint') return /uuid/.test(tp.join()) ? [...num].pop() : (tieneId ? id : 1); if (x === 'text') return textos[i] ? textos[i][ac % textos[i].length] : (tieneId ? 'hola' : id);
          if (/json/.test(x)) return JSON.stringify({ id, negocio: id, cliente: id, cliente_id: id, nombre: 'hola', titulo: 'hola', texto: 'hola' }); if (/int|numeric|double|real/.test(x)) return 5; if (x === 'boolean') return true; if (x === 'date') return new Date(Date.now() + 864e5).toISOString().slice(0, 10); if (/timestamp/.test(x)) return new Date(Date.now() + 864e5).toISOString();
          if (/^time/.test(x)) return '10:00'; if (x === 'uuid[]') return [id]; if (/\[\]$/.test(x)) return /text/.test(x) ? ['hola'] : [1]; return null; });
        const { r, log } = await correr(u, `select to_jsonb(z) j from public.${f.f}(${v.map((_, i) => '$' + (i + 1) + '::' + tp[i])}) z limit 50`, v);
        if (!r) continue; const tx = JSON.stringify(r.rows);
        for (const l of log) if (l.op !== 'INSERT') nota(salida.cambia, quien + f.firma + l.t + l.op, { quien, f: f.firma, t: l.t, op: l.op, v: v.map(String).join(',').slice(0, 90), antes: l.v, despues: l.n });
          else nota(salida.cambia, quien + f.firma + l.t + l.op, { quien, f: f.firma, t: l.t, op: 'INSERT', v: v.map(String).join(',').slice(0, 90), despues: l.n });
        if (/ZZA/.test(tx)) nota(salida.lee, quien + f.firma, { quien, f: f.firma, v: v.map(String).join(',').slice(0, 90), trae: tx.slice(0, 700) });
      }
    }
  }
  // --- Tablas directo (RLS)
  if (!solo) for (const n in T) for (const [quien, u] of [['B', yo], ['nadie', null]]) {
    const { r } = await correr(u, `select to_jsonb(x) j from ${n} x where to_jsonb(x)::text ~ $1 limit 3`, [patron()]); if (r && r.rows.length) salida.tablas.push({ quien, t: n, op: 'select', trae: JSON.stringify(r.rows[0].j).slice(0, 400) });
    const x = T[n].find((y) => !y.gen && y.col !== 'id'); if (!x) continue;
    for (const s of [`update ${n} x set "${x.col}" = "${x.col}" where to_jsonb(x)::text ~ $1`, `delete from ${n} x where to_jsonb(x)::text ~ $1`]) { const z = await correr(u, s, [patron()]); if (z.r && z.r.rowCount) salida.tablas.push({ quien, t: n, op: s.slice(0, 6), n: z.r.rowCount }); }
  }
  c.release(); await sim.cerrar(); return salida;
}
if (require.main !== module) module.exports = { intruso }; else intruso(process.argv[2], process.argv[3] === '--json' ? '' : process.argv[3]).then((o) => {
  if (process.argv[3] === '--json') { process.stdout.write(JSON.stringify(o), () => process.exit(0)); return; }
  console.log(`${process.argv[2]}: ${o.funciones} funciones, ${o.llamadas} llamadas · tablas sin fila de A: ${o.sin.join(', ') || 'ninguna'}`);
  for (const k of ['cambia', 'lee', 'tablas']) { console.log('\n== ' + k + ' ' + o[k].length); for (const x of o[k]) console.log(JSON.stringify(x)); } process.exit(0);
}).catch((e) => { console.log(e.stack); process.exit(1); });
