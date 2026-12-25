// G209 · parte 4 · 🛡️ Garantías al núcleo + 📋 Ficha técnica + 📏 Guía de tallas (núcleo garantias.sql / ficha.sql / tallas.sql + .js).
// 3 verificaciones, todas FALLAN con el código viejo (no existen cfx_garantias, cfx_fichas ni cfx_tallas_cfg, ni los .js):
//   1) motor en las 6 bases · fichas APAGADAS donde corresponde (Estaciona solo 📋) · categorías · cargadores, demos y .js;
//   2) 🛡️ BiciTaller: sus garantías viejas pasan al núcleo con el mismo id y token (2 veces sin duplicar; borrada no revive) y /g/ sigue sirviendo
//      + flujo universal en Barbería: dar → link del cliente (sin teléfono) → usar en 1 toque → responder;
//   3) 📋 ficha (Barbería): el dueño elige campos, el equipo la llena, quitar un campo no borra lo escrito · 📏 tallas: la página pública
//      la ve solo con el módulo (BiciTaller, por slug) y CFX_TALLAS.calcular da la talla correcta.
// Uso: node g209p4.js
const { execSync } = require('child_process');
const fs = require('fs'), vm = require('vm');
const PSQL = 'psql -h /var/tmp/pgb -p 54329 -U postgres -tA -v ON_ERROR_STOP=1 -q -d ';
let fallas = 0;
const ok = (c, m) => { if (!c) { fallas++; console.log('✗ ' + m); } else console.log('✓ ' + m); };
// Qué fichas nuevas lleva cada app ('garantias' ya existía en BiciTaller).
const APPS = { Aplicaciones: ['garantias', 'ficha', 'tallas'], Barberia: ['garantias', 'ficha'], Taller: ['ficha', 'tallas'], Emprendedor: ['garantias', 'ficha', 'tallas'], Estacionamiento: ['ficha'], SaaS: [] };
const base = (app) => { const db = 'g209d_' + app.toLowerCase(); execSync(__dirname + '/base.sh /home/user/' + app + ' ' + db, { stdio: 'ignore' }); if (APPS[app].length) require('./fichas')(db, '/home/user/' + app, APPS[app]); return db; };
const Q = (db) => (s) => { try { return execSync(PSQL + db, { input: s, stdio: ['pipe', 'pipe', 'pipe'] }).toString().trim().split('\n').filter((l) => l && !/^(SET|BEGIN|ROLLBACK|COMMIT|INSERT.*|UPDATE.*|DELETE.*|DO|set_config)$/.test(l)).pop() || ''; } catch (e) { return 'ERROR ' + String(e.stderr || e.message).split('\n').find((l) => /ERROR/.test(l)); } };
const J = (t) => { try { return JSON.parse(t); } catch (x) { return {}; } };
const como = (u) => `select set_config('request.jwt.claims', '{"sub":"${u}","role":"authenticated"}', false);`;
const anon = `select set_config('request.jwt.claims', '{"role":"anon"}', false);`;
const DB = {};

// 1) Motor en las 6 · fichas apagadas · categorías · JS
{
  const malos = [];
  for (const app of Object.keys(APPS)) {
    const q = Q(DB[app] = base(app));
    let r = q(`select to_regclass('public.cfx_garantias') is not null and to_regclass('public.cfx_fichas') is not null and to_regclass('public.cfx_tallas_cfg') is not null
      and to_regprocedure('public.cfx_garantia_guardar(jsonb)') is not null and to_regprocedure('public.cfx_garantia_reclamar(text,text)') is not null
      and to_regprocedure('public.cfx_ficha_guardar(text,text,text,jsonb)') is not null and to_regprocedure('public.cfx_tallas_ver(text)') is not null
      and public.cfx_modulo_categoria('garantias') = 'clientes' and public.cfx_modulo_categoria('ficha') in ('operacion', 'negocio') and public.cfx_modulo_categoria('tallas') = 'ventas'`);
    if (r === 't' && APPS[app].length) r = q(`select count(*) = ${APPS[app].length} and bool_and(not prendido) from public.cfx_modulos_registro where clave = any(array[${APPS[app].map((k) => `'${k}'`).join(',')}])`);
    if (r === 't' && app === 'Estacionamiento') r = q(`select not exists (select 1 from public.cfx_modulos_registro where clave in ('garantias', 'tallas'))`);
    if (r !== 't') malos.push(app + ' (' + r + ')');
  }
  const ay = fs.readFileSync(__dirname + '/../nucleo/ayuda.js', 'utf8'), md = fs.readFileSync(__dirname + '/../nucleo/modulos.js', 'utf8');
  if (!/ventas: 'caja encargos tallas /.test(ay) || !/negocio: '[^']* ficha /.test(ay) || !/\['CFX_GARANTIAS', 'garantias\.js'/.test(ay)) malos.push('ayuda.js sin CAT_DE/cargador');
  if (!['garantias', 'ficha', 'tallas'].every((k) => fs.existsSync(__dirname + '/../nucleo/' + k + '.js') && new RegExp('\\n    ' + k + ': \\{ tit:').test(md))) malos.push('faltan .js o demos');
  ok(!malos.length, '1) motor en las 6 · fichas APAGADAS (Estaciona solo 📋) · categorías clientes/operacion/ventas · cargadores y demos' + (malos.length ? ' · mal: ' + malos.join(', ') : ''));
}

// 2) 🛡️ BiciTaller: migración + funciones de siempre sobre el núcleo · Barbería: flujo universal
{
  const malos = [];
  const qt = Q(DB.Taller);
  const OW = 'a1a1a1a1-0000-4000-8000-000000000001', TA = 'b1b1b1b1-0000-4000-8000-000000000001', G1 = 'e1e1e1e1-0000-4000-8000-000000000001', G2 = 'e1e1e1e1-0000-4000-8000-000000000002';
  const TK = 'f'.repeat(32);
  qt(`set session_replication_role = replica;
    insert into auth.users (id) values ('${OW}') on conflict do nothing;
    insert into public.talleres (id, owner_id, nombre, slug) values ('${TA}', '${OW}', 'Bici G209d', 'g209d') on conflict do nothing;
    insert into public.perfiles (id, email, rol, taller_id) values ('${OW}', 'dueno@g209d.cl', 'taller', '${TA}') on conflict do nothing;
    insert into public.garantias (id, taller_id, nombre, telefono, bici, cubre, meses, desde, hasta, token) values
      ('${G1}', '${TA}', 'Pedro Soto', '912345678', 'Trek Marlin 7', 'bici', 6, current_date, current_date + 180, '${TK}'),
      ('${G2}', '${TA}', 'Ana Ruiz', '', 'Specialized', 'trabajo', 3, current_date, current_date + 90, '${'e'.repeat(32)}');
    set session_replication_role = origin;
    update public.cfx_modulos_registro set prendido = true where clave = 'garantias';
    insert into public.cfx_modulos_negocio (negocio, modulo, hasta, origen) values ('${OW}', 'garantias', now() + interval '30 days', 'regalo') on conflict do nothing;`);
  // La migración corre con el instalar (2 veces): borro una del núcleo entre medio → no debe revivir.
  const migrar = () => execSync(`sed -E 's/create extension if not exists (http|pg_cron|pg_net)[^;]*;/create schema if not exists extensions;/I' /home/user/Taller/supabase/instalar.sql | ${PSQL}${DB.Taller}`, { stdio: ['pipe', 'ignore', 'ignore'] });
  try { migrar(); } catch (e) { malos.push('instalar 1'); }
  let r = qt(`select count(*) from public.cfx_garantias where id in ('${G1}', '${G2}') and negocio = '${TA}'`);
  if (r !== '2') malos.push('no migró (' + r + ')');
  qt(`delete from public.cfx_garantias where id = '${G2}'`);
  try { migrar(); } catch (e) { malos.push('instalar 2'); }
  r = qt(`select count(*) || '/' || count(*) filter (where id = '${G2}') || '/' || (select count(*) from public.garantias) from public.cfx_garantias where negocio = '${TA}'`);
  if (r !== '1/0/2') malos.push('2.ª vez: ' + r + ' (esperado 1/0/2: sin duplicar, borrada no revive, tabla vieja intacta)');
  const v = J(qt(`${anon} select public.garantia_ver('${TK}')`));
  if (v.bici !== 'Trek Marlin 7' || v.cubre !== 'bici' || !v.taller || v.telefono) malos.push('/g/ ' + JSON.stringify(v).slice(0, 120));
  const L = J(qt(`${como(OW)} select public.taller_garantias()`));
  if (!L.garantias || L.garantias.length !== 1 || L.garantias[0].token !== TK) malos.push('taller_garantias ' + JSON.stringify(L).slice(0, 120));
  // Barbería: dar → ver → usar → responder (equipo; garantía del servicio de una hora).
  const qb = Q(DB.Barberia);
  const DU = 'c8c8c8c8-0000-4000-8000-000000000001', BB = 'c8c8c8c8-0000-4000-8000-000000000002', BA = 'd8d8d8d8-0000-4000-8000-000000000001';
  qb(`set session_replication_role = replica;
    insert into auth.users (id) values ('${DU}'), ('${BB}') on conflict do nothing;
    insert into public.barberias (id, owner_id, codigo, nombre) values ('${BA}', '${DU}', 'g209d', 'Barbería G209d') on conflict do nothing;
    insert into public.profiles (id, email, nombre, role, barberia_id) values ('${DU}', 'dueno@g209d.cl', 'Dueño', 'owner', '${BA}'), ('${BB}', 'barbero@g209d.cl', 'Barbero', 'barber', '${BA}') on conflict do nothing;
    set session_replication_role = origin;
    update public.cfx_modulos_registro set prendido = true where clave in ('garantias', 'ficha');
    insert into public.cfx_modulos_negocio (negocio, modulo, hasta, origen) values ('${DU}', 'garantias', now() + interval '30 days', 'regalo'), ('${DU}', 'ficha', now() + interval '30 days', 'regalo') on conflict do nothing;`);
  const g = J(qb(`${como(BB)} select public.cfx_garantia_guardar('{"ref_tipo":"reserva","ref_id":"r-1","que":"Alisado","nombre":"Lucía Pérez","tel":"9 8765 4321","cubre":"servicio","meses":"1"}')`));
  if (!/^[0-9a-f]{32}$/.test(g.token || '') || g.meses !== 1) malos.push('dar ' + JSON.stringify(g).slice(0, 120));
  const g2 = J(qb(`${como(BB)} select public.cfx_garantia_guardar('{"ref_tipo":"reserva","ref_id":"r-1","que":"Alisado","nombre":"Lucía Pérez","cubre":"servicio","meses":"2"}')`));
  if (g2.id !== g.id || g2.meses !== 2) malos.push('misma hora = misma garantía');
  const pv = J(qb(`${anon} select public.cfx_garantia_ver('${g.token}')`));
  if (pv.que !== 'Alisado' || pv.telefono || pv.id || pv.negocio !== 'Barbería G209d' || pv.nombre !== 'Lucía') malos.push('link ' + JSON.stringify(pv).slice(0, 120));
  const rc = J(qb(`${anon} select public.cfx_garantia_reclamar('${g.token}', 'Se me fue el liso')`));
  const rc2 = J(qb(`${anon} select public.cfx_garantia_reclamar('${g.token}', 'otra vez')`));
  if (!rc.ok || rc2.ok) malos.push('usar ' + JSON.stringify([rc, rc2]));
  const rs = J(qb(`${como(BB)} select public.cfx_garantia_resolver('${g.id}', 'resuelto', 'Te lo repasamos gratis')`));
  if (rs.reclamo !== 'resuelto') malos.push('responder ' + JSON.stringify(rs).slice(0, 100));
  if (!/Solo el dueño/.test(qb(`${como(BB)} select public.cfx_garantia_borrar('${g.id}')`))) malos.push('el barbero no debe borrar');
  ok(!malos.length, '2) 🛡️ BiciTaller: garantías viejas al núcleo (mismo id y token, 2 veces sin duplicar, borrada no revive) y /g/ sigue · Barbería: dar → link → usar → responder' + (malos.length ? ' · mal: ' + malos.join(' | ') : ''));
}

// 3) 📋 Ficha (Barbería) · 📏 Tallas (BiciTaller + calcular)
{
  const malos = [];
  const qb = Q(DB.Barberia);
  const DU = 'c8c8c8c8-0000-4000-8000-000000000001', BB = 'c8c8c8c8-0000-4000-8000-000000000002';
  if (!/Solo el dueño/.test(qb(`${como(BB)} select public.cfx_ficha_cfg_guardar('cabello', '[{"k":"tipo","t":"Tipo","tipo":"texto"}]')`))) malos.push('barbero no elige campos');
  let c = J(qb(`${como(DU)} select public.cfx_ficha_cfg_guardar('cabello', '[{"k":"tipo","t":"Tipo de pelo","tipo":"opcion","op":["Liso","Rizado"]},{"k":"maquina","t":"N° de máquina","tipo":"numero"},{"k":"alergias","t":"Alergias"},{"k":"x y","t":"malo"}]')`));
  if ((c.campos || []).length !== 3) malos.push('campos ' + JSON.stringify(c).slice(0, 120));
  const f = J(qb(`${como(BB)} select public.cfx_ficha_guardar('cliente', 'tel:987654321', 'Lucía', '{"tipo":"Rizado","maquina":"2","alergias":"<b>Amoníaco</b>","otro":"no va"}')`));
  if (!f.datos || f.datos.tipo !== 'Rizado' || f.datos.alergias !== 'bAmoníaco/b' || 'otro' in f.datos) malos.push('llenar ' + JSON.stringify(f).slice(0, 140));
  qb(`${como(DU)} select public.cfx_ficha_cfg_guardar('cabello', '[{"k":"tipo","t":"Tipo de pelo"}]')`);
  qb(`${como(BB)} select public.cfx_ficha_guardar('cliente', 'tel:987654321', 'Lucía', '{"tipo":"Liso"}')`);
  const vr = J(qb(`${como(BB)} select public.cfx_ficha_ver('cliente', 'tel:987654321')`));
  if (!vr.ficha || vr.ficha.datos.tipo !== 'Liso' || vr.ficha.datos.maquina !== '2' || vr.campos.length !== 1) malos.push('quitar campo borró datos ' + JSON.stringify(vr).slice(0, 140));
  if (qb(`${anon} select coalesce(public.cfx_ficha_publica('g209d', 'tel:987654321')::text, 'NULO')`) !== 'NULO') malos.push('ficha de cliente NO es pública');
  // 📏 BiciTaller por slug: sin el módulo null; con el módulo las 3 de fábrica; la tabla propia se valida.
  const qt = Q(DB.Taller), OW = 'a1a1a1a1-0000-4000-8000-000000000001';
  const sin = qt(`${anon} select coalesce(public.cfx_tallas_ver('g209d')::text, 'NULO')`);
  qt(`update public.cfx_modulos_registro set prendido = true where clave = 'tallas';
    insert into public.cfx_modulos_negocio (negocio, modulo, hasta, origen) values ('${OW}', 'tallas', now() + interval '30 days', 'regalo') on conflict do nothing;`);
  const con = J(qt(`${anon} select public.cfx_tallas_ver('g209d')`));
  const gu = J(qt(`${como(OW)} select public.cfx_tallas_guardar('{"guias":["bici","nada"],"tablas":{"bici_mtb":[["S",150,165],["M",166,"x"]],"otra":[["A",1,2]]},"nota":"Entre dos, la más chica"}')`));
  if (sin !== 'NULO' || JSON.stringify(con.guias) !== '["bici","ropa","zapatos"]' || con.negocio !== 'Bici G209d') malos.push('ver ' + sin + ' ' + JSON.stringify(con).slice(0, 100));
  if (JSON.stringify(gu.guias) !== '["bici"]' || JSON.stringify(gu.tablas) !== '{"bici_mtb":[["S",150,165]]}') malos.push('guardar ' + JSON.stringify(gu).slice(0, 140));
  // calcular (sin red)
  const ctx = { window: {}, document: { getElementById: () => null, createElement: () => ({ style: {} }), head: { appendChild() {} } }, console };
  vm.createContext(ctx); vm.runInContext(fs.readFileSync(__dirname + '/../nucleo/tallas.js', 'utf8'), ctx);
  const T = ctx.window.CFX_TALLAS, k = (g, m, t) => T ? T.calcular(g, m, t) : {};
  const a = k('bici', { tipo: 'mtb', altura: '172', entrepierna: '80' }), b = k('bici', { tipo: 'ruta', altura: '185' }), r = k('ropa', { pecho: '96' }), z = k('zapatos', { pie: '26' });
  const fuera = k('ropa', { pecho: '200' }), propia = k('bici', { tipo: 'mtb', altura: '160' }, { bici_mtb: [['Chica', 150, 165]] });
  if (a.talla !== 'M' || !/18″/.test(a.extra) || b.talla !== 'L (56-58)' || r.talla !== 'M' || z.talla !== '41' || fuera.talla !== null || propia.talla !== 'Chica')
    malos.push('calcular ' + JSON.stringify([a, b, r, z, fuera, propia]));
  ok(!malos.length, '3) 📋 ficha: dueño elige campos, equipo llena (limpio), quitar campo no borra, cliente no es pública · 📏 tallas: solo con módulo, tabla propia validada, talla bien calculada' + (malos.length ? ' · mal: ' + malos.join(' | ') : ''));
}

process.exit(fallas ? 1 : 0);
