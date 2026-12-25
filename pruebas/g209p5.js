// G209 · parte 5 · 📅 Arriendos (módulo núcleo 'arriendos', categoría operacion · nucleo/sql/arriendos.sql + nucleo/arriendos.js).
// 3 verificaciones, todas FALLAN con el código viejo (no existen cfx_arriendos, cfx_arriendo_* ni arriendos.js):
//   1) motor en las 6 bases · ficha APAGADA en las 5 apps · categoría operacion · CAT_DE, cargador, demo ▶️, humano (pedido sin cuenta) y FILES de sw.js;
//   2) Barbería (equipo): el dueño arma el ítem (por hora, tramo, depósito, recargo) · reserva sin choques · cobro a la caja (el depósito NO) ·
//      firma con el dedo (1 vez) · entrega con fotos · atraso → aviso UNA vez (cron) · devolución con recargo calculado y depósito devuelto;
//   3) BiciTaller página pública por slug: sin el módulo nada · con el módulo solo ítems públicos y ocupación sin nombres · pedir exige firma
//      y respeta los choques · el link del cliente no trae teléfono ni la imagen de la firma · el JS carga (panel/publico).
// Uso: node g209p5.js
const { execSync } = require('child_process');
const fs = require('fs'), vm = require('vm');
const PSQL = 'psql -h /var/tmp/pgb -p 54329 -U postgres -tA -v ON_ERROR_STOP=1 -q -d ';
let fallas = 0;
const ok = (c, m) => { if (!c) { fallas++; console.log('✗ ' + m); } else console.log('✓ ' + m); };
const APPS = { Aplicaciones: ['arriendos'], Barberia: ['arriendos'], Taller: ['arriendos'], Emprendedor: ['arriendos'], Estacionamiento: ['arriendos'], SaaS: [] };
const SW = { Aplicaciones: 'shared', Barberia: 'shared', Taller: 'shared', Emprendedor: 'js', Estacionamiento: 'js' };
const base = (app) => { const db = 'g209e_' + app.toLowerCase(); execSync(__dirname + '/base.sh /home/user/' + app + ' ' + db, { stdio: 'ignore' }); if (APPS[app].length) require('./fichas')(db, '/home/user/' + app, APPS[app]); return db; };
const Q = (db) => (s) => { try { return execSync(PSQL + db, { input: s, stdio: ['pipe', 'pipe', 'pipe'] }).toString().trim().split('\n').filter((l) => l && !/^(SET|BEGIN|ROLLBACK|COMMIT|INSERT.*|UPDATE.*|DELETE.*|DO|set_config)$/.test(l)).pop() || ''; } catch (e) { return 'ERROR ' + String(e.stderr || e.message).split('\n').find((l) => /ERROR/.test(l)); } };
const J = (t) => { try { return JSON.parse(t); } catch (x) { return {}; } };
const como = (u) => `select set_config('request.jwt.claims', '{"sub":"${u}","role":"authenticated"}', false);`;
const anon = `select set_config('request.jwt.claims', '{"role":"anon"}', false);`;
const FIRMA = 'data:image/png;base64,' + 'iVBORw0KGgo'.repeat(30);
const DB = {};

// 1) Motor en las 6 · fichas apagadas · categoría · JS
{
  const malos = [];
  for (const app of Object.keys(APPS)) {
    const q = Q(DB[app] = base(app));
    let r = q(`select to_regclass('public.cfx_arriendos') is not null and to_regclass('public.cfx_arr_items') is not null
      and to_regprocedure('public.cfx_arriendo_guardar(jsonb)') is not null and to_regprocedure('public.cfx_arriendo_pedir(text,jsonb,text)') is not null
      and to_regprocedure('public.cfx_arriendo_revisar()') is not null and public.cfx_modulo_categoria('arriendos') in ('operacion', 'negocio')`);
    if (r === 't' && APPS[app].length) r = q(`select count(*) = 1 and bool_and(not prendido) from public.cfx_modulos_registro where clave = 'arriendos'`);
    if (r !== 't') malos.push(app + ' (' + r + ')');
    if (SW[app] && !fs.readFileSync('/home/user/' + app + '/sw.js', 'utf8').includes("'" + SW[app] + "/arriendos.js'")) malos.push(app + ' sw.js');
  }
  const ay = fs.readFileSync(__dirname + '/../nucleo/ayuda.js', 'utf8'), md = fs.readFileSync(__dirname + '/../nucleo/modulos.js', 'utf8'), hu = fs.readFileSync(__dirname + '/../nucleo/humano.js', 'utf8');
  if (!/negocio: '[^']*arriendos[^']*'/.test(ay) || !/\['CFX_ARRIENDOS', 'arriendos\.js'/.test(ay)) malos.push('ayuda.js sin CAT_DE/cargador');
  if (!/\n    arriendos: \{ tit:/.test(md) || !fs.existsSync(__dirname + '/../nucleo/arriendos.js')) malos.push('falta demo o arriendos.js');
  if (!/cfx_arriendo_pedir/.test(hu)) malos.push('humano.js no cubre el pedido sin cuenta');
  ok(!malos.length, '1) motor en las 6 · ficha 📅 APAGADA en las 5 apps · categoría operacion · cargador, demo, humano y sw.js' + (malos.length ? ' · mal: ' + malos.join(', ') : ''));
}

// 2) Barbería: flujo completo del equipo
{
  const malos = [];
  const q = Q(DB.Barberia);
  const DU = 'c9c9c9c9-0000-4000-8000-000000000001', BB = 'c9c9c9c9-0000-4000-8000-000000000002', BA = 'd9d9d9d9-0000-4000-8000-000000000001';
  q(`set session_replication_role = replica;
    insert into auth.users (id) values ('${DU}'), ('${BB}') on conflict do nothing;
    insert into public.barberias (id, owner_id, codigo, nombre) values ('${BA}', '${DU}', 'g209e', 'Barbería G209e') on conflict do nothing;
    insert into public.profiles (id, email, nombre, role, barberia_id) values ('${DU}', 'dueno@g209e.cl', 'Dueño', 'owner', '${BA}'), ('${BB}', 'barbero@g209e.cl', 'Barbero', 'barber', '${BA}') on conflict do nothing;
    set session_replication_role = origin;`);
  const sin = q(`${como(BB)} select public.cfx_arriendo_panel()::text`);
  q(`update public.cfx_modulos_registro set prendido = true where clave = 'arriendos';
    insert into public.cfx_modulos_negocio (negocio, modulo, hasta, origen) values ('${DU}', 'arriendos', now() + interval '30 days', 'regalo') on conflict do nothing;`);
  if (!/"activo": false/.test(sin)) malos.push('sin módulo ' + sin.slice(0, 80));
  if (!/Solo el dueño/.test(q(`${como(BB)} select public.cfx_arriendo_item_guardar('{"nombre":"Sillón 2","unidad":"hora","precio":"5000"}')`))) malos.push('el barbero no arma ítems');
  const it = J(q(`${como(DU)} select public.cfx_arriendo_item_guardar('{"nombre":"Sillón 2","unidad":"hora","precio":"$5.000","deposito":"20000","recargo":"3000","tramos":[{"desde":"4","precio":"4000"},{"desde":"1","precio":"1"},{"desde":"x"}]}')`));
  if (!it.id || it.precio !== 5000 || JSON.stringify(it.tramos) !== '[{"desde":4,"precio":4000}]') malos.push('ítem ' + JSON.stringify(it).slice(0, 140));
  // Reserva de 4 horas mañana → tramo $4.000 × 4.
  const D1 = `to_char((now() at time zone 'America/Santiago')::date + 1, 'YYYY-MM-DD')`;
  const a = J(q(`${como(BB)} select public.cfx_arriendo_guardar(jsonb_build_object('item_id', '${it.id}', 'desde', ${D1} || 'T10:00', 'hasta', ${D1} || 'T14:00', 'nombre', 'Pedro Soto', 'tel', '9 1234 5678'))`));
  if (a.estado !== 'reservado' || a.precio !== 16000 || a.unidades !== 4 || !/^AR[0-9A-F]{6}$/.test(a.codigo || '')) malos.push('reserva ' + JSON.stringify(a).slice(0, 160));
  const choque = q(`${como(BB)} select public.cfx_arriendo_guardar(jsonb_build_object('item_id', '${it.id}', 'desde', ${D1} || 'T13:00', 'hasta', ${D1} || 'T15:00', 'nombre', 'Otro'))`);
  const lado = J(q(`${como(BB)} select public.cfx_arriendo_cotizar('${it.id}', ${D1} || 'T14:00', ${D1} || 'T15:00')`));
  if (!/ya está arrendado/.test(choque) || lado.libre !== true || lado.precio !== 5000) malos.push('choques ' + choque.slice(0, 60) + ' ' + JSON.stringify(lado));
  // Cobro → caja de la barbería; depósito → NO a la caja.
  q(`${como(BB)} select public.cfx_arriendo_cobrar('${a.id}', 16000, 'efectivo', 'arriendo'); select public.cfx_arriendo_cobrar('${a.id}', 20000, 'efectivo', 'deposito')`);
  const caja = q(`select count(*) || '/' || coalesce(sum(monto), 0) from public.caja where barberia_id = '${BA}' and servicio like '📅 Arriendo%'`);
  if (caja !== '1/16000') malos.push('caja ' + caja);
  const f1 = J(q(`${anon} select public.cfx_arriendo_firmar('${a.token}', '${FIRMA}', 'Pedro Soto')`)), f2 = J(q(`${anon} select public.cfx_arriendo_firmar('${a.token}', '${FIRMA}', 'Pedro Soto')`));
  if (!f1.ok || f2.ok) malos.push('firma ' + JSON.stringify([f1, f2]));
  const en = J(q(`${como(BB)} select public.cfx_arriendo_estado('${a.id}', 'entregado', '{"fotos":["data:image/webp;base64,AAAA","javascript:alert(1)"],"nota":"con capa"}')`));
  if (en.estado !== 'entregado' || (en.fotos_entrega || []).length !== 1) malos.push('entrega ' + JSON.stringify(en).slice(0, 120));
  // Atraso: venció hace 2 h 30 (gracia 60 min → 1 h 30 = 2 horas) → aviso una vez; al devolver, recargo = 2 × $3.000.
  q(`update public.cfx_arriendos set desde = now() - interval '6 hours', hasta = now() - interval '150 minutes' where id = '${a.id}'`);
  const r1 = q(`select public.cfx_arriendo_revisar()`), r2 = q(`select public.cfx_arriendo_revisar()`);
  const dv = J(q(`${como(BB)} select public.cfx_arriendo_estado('${a.id}', 'devuelto', '{"fotos":[],"devolver":"15000"}')`));
  if (r1 !== '1' || r2 !== '0' || dv.estado !== 'devuelto' || dv.recargo !== 6000 || dv.saldo !== 6000 || dv.deposito_est !== 'retenido' || dv.deposito_dev !== 15000)
    malos.push('atraso/devolución ' + r1 + r2 + ' ' + JSON.stringify(dv).slice(0, 200));
  if (!/Solo el dueño/.test(q(`${como(BB)} select public.cfx_arriendo_estado('${a.id}', 'anulado', '{}')`)) && !/Un arriendo entregado/.test(q(`${como(DU)} select public.cfx_arriendo_estado('${a.id}', 'anulado', '{}')`))) malos.push('anular');
  ok(!malos.length, '2) Barbería: ítem (dueño, tramos limpios) · reserva sin choques · caja sin depósito · firma 1 vez · entrega con fotos válidas · atraso avisado 1 vez · recargo y depósito al devolver' + (malos.length ? ' · mal: ' + malos.join(' | ') : ''));
}

// 3) BiciTaller: página pública
{
  const malos = [];
  const q = Q(DB.Taller);
  const OW = 'a2a2a2a2-0000-4000-8000-000000000001', TA = 'b2b2b2b2-0000-4000-8000-000000000001';
  q(`set session_replication_role = replica;
    insert into auth.users (id) values ('${OW}') on conflict do nothing;
    insert into public.talleres (id, owner_id, nombre, slug) values ('${TA}', '${OW}', 'Bici G209e', 'g209e') on conflict do nothing;
    insert into public.perfiles (id, email, rol, taller_id) values ('${OW}', 'dueno@g209e.cl', 'taller', '${TA}') on conflict do nothing;
    set session_replication_role = origin;`);
  const sin = q(`${anon} select coalesce(public.cfx_arriendos_publico('g209e')::text, 'NULO')`);
  q(`update public.cfx_modulos_registro set prendido = true where clave = 'arriendos';
    insert into public.cfx_modulos_negocio (negocio, modulo, hasta, origen) values ('${OW}', 'arriendos', now() + interval '30 days', 'regalo') on conflict do nothing;`);
  const pub = J(q(`${como(OW)} select public.cfx_arriendo_item_guardar('{"nombre":"Bici ruta M","unidad":"dia","precio":"15000","deposito":"50000"}')`));
  q(`${como(OW)} select public.cfx_arriendo_item_guardar('{"nombre":"Bici interna","unidad":"dia","precio":"1","publico":false}')`);
  const D = (n) => `to_char((now() at time zone 'America/Santiago')::date + ${n}, 'YYYY-MM-DD')`;
  q(`${como(OW)} select public.cfx_arriendo_guardar(jsonb_build_object('item_id', '${pub.id}', 'desde', ${D(2)}, 'hasta', ${D(4)}, 'nombre', 'Ana Secreta', 'tel', '987654321'))`);
  const P = J(q(`${anon} select public.cfx_arriendos_publico('g209e')`));
  if (sin !== 'NULO' || P.negocio !== 'Bici G209e' || (P.items || []).length !== 1 || (P.ocupado || []).length !== 1 || /Secreta|987654321/.test(JSON.stringify(P)) || !P.contrato)
    malos.push('catálogo ' + sin.slice(0, 20) + ' ' + JSON.stringify(P).slice(0, 160));
  const sinFirma = q(`${anon} select public.cfx_arriendo_pedir('g209e', jsonb_build_object('item_id', '${pub.id}', 'desde', ${D(6)}, 'hasta', ${D(8)}, 'nombre', 'Luis', 'tel', '911112222'))`);
  const choca = q(`${anon} select public.cfx_arriendo_pedir('g209e', jsonb_build_object('item_id', '${pub.id}', 'desde', ${D(3)}, 'hasta', ${D(5)}, 'nombre', 'Luis', 'tel', '911112222', 'firma', '${FIRMA}'))`);
  const pe = J(q(`${anon} select public.cfx_arriendo_pedir('g209e', jsonb_build_object('item_id', '${pub.id}', 'desde', ${D(6)}, 'hasta', ${D(8)}, 'nombre', 'Luis Pérez', 'tel', '911112222', 'firma', '${FIRMA}'))`));
  const ve = J(q(`${anon} select public.cfx_arriendo_ver('${pe.token}')`));
  if (!/Firma el contrato/.test(sinFirma) || !/Ya está arrendado/.test(choca) || !/^[0-9a-f]{32}$/.test(pe.token || '')) malos.push('pedir ' + [sinFirma, choca].map((x) => x.slice(0, 50)).join(' / ') + ' ' + JSON.stringify(pe));
  if (ve.estado !== 'pedido' || !ve.firmado || ve.telefono || ve.firma || ve.nombre !== 'Luis' || ve.precio !== 30000 || ve.negocio !== 'Bici G209e') malos.push('ver ' + JSON.stringify(ve).slice(0, 160));
  // JS: carga sin red y expone panel/publico.
  const ctx = { window: {}, document: { getElementById: () => null, createElement: () => ({ style: {} }), head: { appendChild() {} } }, console, location: { hash: '', search: '', origin: '', pathname: '/' } };
  vm.createContext(ctx); vm.runInContext(fs.readFileSync(__dirname + '/../nucleo/arriendos.js', 'utf8'), ctx);
  if (!ctx.window.CFX_ARRIENDOS || typeof ctx.window.CFX_ARRIENDOS.panel !== 'function' || typeof ctx.window.CFX_ARRIENDOS.publico !== 'function') malos.push('arriendos.js no carga');
  ok(!malos.length, '3) BiciTaller público: nada sin módulo · solo ítems públicos y ocupación sin datos · pedir exige firma y respeta choques · link sin teléfono ni firma · JS carga' + (malos.length ? ' · mal: ' + malos.join(' | ') : ''));
}

process.exit(fallas ? 1 : 0);
