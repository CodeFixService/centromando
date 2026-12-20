// G209 c · 📦 Encargos con abono (módulo núcleo 'encargos', categoría ventas) → Despega, Barbería, BiciTaller y Billetera (Estaciona sin ficha).
// 3 verificaciones, todas FALLAN con el código viejo (no existía cfx_encargos ni sus funciones, ni la ficha, ni los ganchos):
//   1) motor en las 6 bases + ficha 'encargos' APAGADA (como producción) en las 4 apps, sin ficha en Estaciona, categoría 'ventas' (SQL y ayuda.js);
//   2) Barbería: el dueño anota un encargo con abono → caja · encargado → llegó (avisa a la cuenta del cliente) → entregado cobrando el saldo → caja;
//      otro encargo anulado devuelve el abono y el barbero (no dueño) no puede anular;
//   3) página pública: con el link (código de la barbería) y sin cuenta pide un encargo → token → el cliente lo ve sin teléfono; sin el módulo, cerrado.
// Uso: node g209p3.js
const { execSync } = require('child_process');
const fs = require('fs');
const PSQL = 'psql -h /var/tmp/pgb -p 54329 -U postgres -tA -v ON_ERROR_STOP=1 -q -d ';
let fallas = 0;
const ok = (c, m) => { if (!c) { fallas++; console.log('✗ ' + m); } else console.log('✓ ' + m); };
const APPS = { Aplicaciones: true, Barberia: true, Taller: true, Emprendedor: true, Estacionamiento: false, SaaS: null };
const base = (app) => { const db = 'g209c_' + app.toLowerCase(); execSync(__dirname + '/base.sh /home/user/' + app + ' ' + db, { stdio: 'ignore' }); if (APPS[app]) require('./fichas')(db, '/home/user/' + app, ['encargos']); return db; };
const Q = (db) => (s) => { try { return execSync(PSQL + db, { input: s, stdio: ['pipe', 'pipe', 'pipe'] }).toString().trim().split('\n').filter((l) => l && !/^(SET|BEGIN|ROLLBACK|COMMIT|INSERT.*|UPDATE.*|DO|set_config)$/.test(l)).pop() || ''; } catch (e) { return 'ERR ' + String(e.stderr || e.message).split('\n').find((l) => /ERROR/.test(l)); } };
const J = (t) => { try { return JSON.parse(t); } catch (x) { return {}; } };
const como = (u) => `select set_config('request.jwt.claims', '{"sub":"${u}","role":"authenticated"}', false);`;
const anon = `select set_config('request.jwt.claims', '{"role":"anon"}', false);`;
const DB = {};

// 1) Motor en las 6 · ficha apagada en las 4 · Estaciona sin ficha · categoría ventas
{
  const malos = [];
  for (const app of Object.keys(APPS)) {
    const q = Q(DB[app] = base(app));
    let r = q(`select to_regclass('public.cfx_encargos') is not null and to_regprocedure('public.cfx_encargo_guardar(jsonb)') is not null
      and to_regprocedure('public.cfx_encargo_estado(uuid,text,int,text,text)') is not null and to_regprocedure('public.cfx_encargo_pedir(text,jsonb,text)') is not null
      and to_regprocedure('public.cfx_encargo_ver(text)') is not null and public.cfx_modulo_categoria('encargos') = 'ventas'`);
    if (r === 't' && APPS[app] === true) r = q(`select (select not prendido from public.cfx_modulos_registro where clave = 'encargos') and to_regprocedure('public.cfx_encargos_caja_app(uuid,integer,text,text)') is not null`);
    if (r === 't' && APPS[app] === false) r = q(`select not exists (select 1 from public.cfx_modulos_registro where clave = 'encargos')`);
    if (r !== 't') malos.push(app + ' (' + r + ')');
  }
  const ay = fs.readFileSync(__dirname + '/../nucleo/ayuda.js', 'utf8');
  if (!/ventas: 'caja encargos /.test(ay) || !/window\.CFX_ENCARGOS = \{/.test(ay)) malos.push('ayuda.js sin CAT_DE/cargador');
  if (!fs.existsSync(__dirname + '/../nucleo/encargos.js') || !/encargos:\s*\{ tit:/.test(fs.readFileSync(__dirname + '/../nucleo/modulos.js', 'utf8'))) malos.push('falta encargos.js o la demo');
  ok(!malos.length, '1) 📦 motor en las 6 · ficha APAGADA en Despega/Barbería/BiciTaller/Billetera · Estaciona sin ficha · categoría ventas' + (malos.length ? ' · mal: ' + malos.join(', ') : ''));
}

// Barbería de prueba: dueño, barbero y un cliente con cuenta
const DU = 'c9c9c9c9-0000-4000-8000-000000000001', BB = 'c9c9c9c9-0000-4000-8000-000000000002', CL = 'c9c9c9c9-0000-4000-8000-000000000003', BA = 'd9d9d9d9-0000-4000-8000-000000000001';
const qb = Q(DB.Barberia);
qb(`set session_replication_role = replica;
  insert into auth.users (id) values ('${DU}'), ('${BB}'), ('${CL}') on conflict do nothing;
  insert into public.barberias (id, owner_id, codigo, nombre) values ('${BA}', '${DU}', 'g209c', 'Barbería G209c') on conflict do nothing;
  insert into public.profiles (id, email, nombre, role, barberia_id) values ('${DU}', 'dueno@g209c.cl', 'Dueño', 'owner', '${BA}'),
    ('${BB}', 'barbero@g209c.cl', 'Barbero', 'barber', '${BA}'), ('${CL}', 'cli@g209c.cl', 'Lucía Pérez', 'client', '${BA}') on conflict do nothing;
  set session_replication_role = origin;`);
const darMod = () => qb(`update public.cfx_modulos_registro set prendido = true where clave = 'encargos';
  insert into public.cfx_modulos_negocio (negocio, modulo, hasta, origen) values ('${DU}', 'encargos', now() + interval '30 days', 'regalo') on conflict do nothing;`);

// 3a) sin el módulo: la página pública lo ve cerrado
const cerrado = qb(`${anon} select public.cfx_encargos_abierto('g209c')`);
darMod();

// 2) Flujo completo en Barbería
{
  const malos = [];
  const e = J(qb(`${como(DU)} select public.cfx_encargo_guardar('{"que":"Pomada mate 100g","nombre":"Pedro Soto","tel":"912345678","precio":"25000","abono":"10000","medio":"transferencia"}')`));
  if (!/^EN[0-9A-F]{6}$/.test(e.codigo || '') || e.abono !== 10000 || e.saldo !== 15000) malos.push('anotar ' + JSON.stringify(e).slice(0, 160));
  let r = qb(`select count(*) from public.caja where barberia_id = '${BA}' and monto = 10000 and medio = 'transferencia' and servicio like '📦 Abono encargo ${e.codigo}%'`);
  if (r !== '1') malos.push('abono no entró a la caja (' + r + ')');
  // pedido con cuenta del cliente (para el aviso)
  const p = J(qb(`${como(CL)} select public.cfx_encargo_pedir('g209c', '{"que":"Cera roja","nombre":"Lucía Pérez","tel":"+56987654321"}')`));
  const idP = qb(`select id from public.cfx_encargos where token = '${p.token || ''}' and cliente_uid = '${CL}'`);
  qb(`${como(BB)} select public.cfx_encargo_estado('${idP}', 'encargado')`);
  const l = J(qb(`${como(BB)} select public.cfx_encargo_estado('${idP}', 'llego')`));
  if (l.estado !== 'llego' || l.avisado !== true || !l.avisado_at) malos.push('llegó sin aviso ' + JSON.stringify(l).slice(0, 160));
  r = qb(`${como(BB)} select public.cfx_encargo_estado('${idP}', 'anulado')`);
  if (!/Solo el dueño/.test(r)) malos.push('el barbero pudo anular: ' + r);
  qb(`${como(DU)} select public.cfx_encargo_estado('${e.id}', 'llego')`);
  const en = J(qb(`${como(DU)} select public.cfx_encargo_estado('${e.id}', 'entregado', 15000, 'efectivo')`));
  r = qb(`select count(*) from public.caja where barberia_id = '${BA}' and monto = 15000 and servicio like '📦 Encargo ${e.codigo}%'`);
  if (en.estado !== 'entregado' || en.saldo !== 0 || en.pagado !== 15000 || r !== '1') malos.push('entregar ' + JSON.stringify(en).slice(0, 120) + ' caja=' + r);
  const a = J(qb(`${como(DU)} select public.cfx_encargo_guardar('{"que":"Peine","nombre":"Ana","abono":"3000"}')`));
  const an = J(qb(`${como(DU)} select public.cfx_encargo_estado('${a.id}', 'anulado')`));
  if (an.estado !== 'anulado' || an.devuelto !== 3000 || an.abono !== 0) malos.push('anular ' + JSON.stringify(an).slice(0, 120));
  const li = J(qb(`${como(DU)} select public.cfx_encargo_lista()`));
  if (!li.activo || (li.cuenta || {}).entregado !== 1 || (li.cuenta || {}).llego !== 1 || (li.lista || []).length !== 3) malos.push('lista ' + JSON.stringify(li.cuenta));
  ok(!malos.length, '2) 💈 Barbería: abono → caja · encargado → llegó (aviso) → entregado cobrando saldo → caja · anular devuelve (solo dueño)' + (malos.length ? ' · mal: ' + malos.join(', ') : ''));
}

// 3) Página pública sin cuenta
{
  const malos = [];
  if (cerrado !== 'f') malos.push('sin módulo debía estar cerrado (' + cerrado + ')');
  const ab = qb(`${anon} select public.cfx_encargos_abierto('g209c')`);
  const r = J(qb(`${anon} select public.cfx_encargo_pedir('g209c', '{"que":"Navaja clásica","cant":"2","nombre":"Diego Rojas","tel":"9 1111 2222"}')`));
  const v = J(qb(`${anon} select public.cfx_encargo_ver('${r.token || ''}')`));
  if (ab !== 't' || !/^[0-9a-f]{32}$/.test(r.token || '') || v.estado !== 'pedido' || v.cant !== 2 || v.nombre !== 'Diego' || 'tel' in v || v.id || v.negocio !== 'Barbería G209c') malos.push('pedir/ver ' + JSON.stringify(v).slice(0, 200));
  const malo = qb(`${anon} select public.cfx_encargo_pedir('no-existe', '{"que":"x y","nombre":"Ana","tel":"912345678"}')`);
  if (!/no recibe encargos/.test(malo)) malos.push('link malo → ' + malo);
  const orig = qb(`select origen || ' ' || negocio from public.cfx_encargos where token = '${r.token || ''}'`);
  if (orig !== 'publico ' + BA) malos.push('origen/negocio ' + orig);
  ok(!malos.length, '3) 🌐 página pública: link de la barbería sin cuenta → encargo → el cliente lo ve (sin teléfono) · sin módulo, cerrado' + (malos.length ? ' · mal: ' + malos.join(', ') : ''));
}
process.exit(fallas ? 1 : 0);
