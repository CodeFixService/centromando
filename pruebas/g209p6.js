// G209 · parte 6 · 💬 Ofertas con plazo (módulo núcleo 'ofertas', categoría ventas · nucleo/sql/ofertas.sql + nucleo/ofertas.js).
// 3 verificaciones, todas FALLAN con el código viejo (no existen cfx_ofertas, cfx_oferta_* ni ofertas.js):
//   1) motor en las 6 bases · ficha APAGADA solo en Despega, BiciTaller y Billetera · categoría ventas · CAT_DE, cargador, demo ▶️, humano y FILES de sw.js
//      · ganchos de pantalla en las 3 (Más, tienda/portal, ficha de la usada en BiciTaller);
//   2) BiciTaller página pública por slug: sin módulo no recibe · oferta ≥ precio se rechaza · 🔁 contraoferta del taller → el cliente la acepta con su link
//      (precio final = contraoferta) · su link no trae teléfono · sin respuesta en 3 días VENCE SOLA (cron) y ya no se puede responder;
//   3) equipo: anota una oferta y ✅ acepta (final = oferta) · ❌ rechaza otra · contraoferta menor que la oferta no se acepta · anónimo sin permiso · JS carga (panel/publico/boton).
// Uso: node g209p6.js
const { execSync } = require('child_process');
const fs = require('fs'), vm = require('vm');
const PSQL = 'psql -h /var/tmp/pgb -p 54329 -U postgres -tA -v ON_ERROR_STOP=1 -q -d ';
let fallas = 0;
const ok = (c, m) => { if (!c) { fallas++; console.log('✗ ' + m); } else console.log('✓ ' + m); };
const APPS = { Aplicaciones: ['ofertas'], Barberia: [], Taller: ['ofertas'], Emprendedor: ['ofertas'], Estacionamiento: [], SaaS: [] };
const SW = { Aplicaciones: 'shared', Taller: 'shared', Emprendedor: 'js' };
const base = (app) => { const db = 'g209f_' + app.toLowerCase(); execSync(__dirname + '/base.sh /home/user/' + app + ' ' + db, { stdio: 'ignore' }); if (APPS[app].length) require('./fichas')(db, '/home/user/' + app, APPS[app]); return db; };
const Q = (db) => (s) => { try { return execSync(PSQL + db, { input: s, stdio: ['pipe', 'pipe', 'pipe'] }).toString().trim().split('\n').filter((l) => l && !/^(SET|BEGIN|ROLLBACK|COMMIT|INSERT.*|UPDATE.*|DELETE.*|DO|set_config)$/.test(l)).pop() || ''; } catch (e) { return 'ERROR ' + String(e.stderr || e.message).split('\n').find((l) => /ERROR/.test(l)); } };
const J = (t) => { try { return JSON.parse(t); } catch (x) { return {}; } };
const como = (u) => `select set_config('request.jwt.claims', '{"sub":"${u}","role":"authenticated"}', false);`;
const anon = `select set_config('request.jwt.claims', '{"role":"anon"}', false);`;
const lee = (p) => { try { return fs.readFileSync('/home/user/' + p, 'utf8'); } catch (e) { return ''; } };
const DB = {};

// 1) Motor en las 6 · fichas apagadas donde corresponde · categoría · JS · ganchos de pantalla
{
  const malos = [];
  for (const app of Object.keys(APPS)) {
    const q = Q(DB[app] = base(app));
    let r = q(`select to_regclass('public.cfx_ofertas') is not null and to_regprocedure('public.cfx_oferta_pedir(text,jsonb,text)') is not null
      and to_regprocedure('public.cfx_oferta_responder(uuid,text,integer,text)') is not null and to_regprocedure('public.cfx_oferta_revisar()') is not null
      and public.cfx_modulo_categoria('ofertas') = 'ventas'`);
    if (r === 't' && app !== 'SaaS') r = q(`select count(*) = ${APPS[app].length ? 1 : 0} and coalesce(bool_and(not prendido), true) from public.cfx_modulos_registro where clave = 'ofertas'`);
    if (r !== 't') malos.push(app + ' (' + r + ')');
    if (SW[app] && !lee(app + '/sw.js').includes("'" + SW[app] + "/ofertas.js'")) malos.push(app + ' sw.js');
  }
  const ay = fs.readFileSync(__dirname + '/../nucleo/ayuda.js', 'utf8'), md = fs.readFileSync(__dirname + '/../nucleo/modulos.js', 'utf8'), hu = fs.readFileSync(__dirname + '/../nucleo/humano.js', 'utf8');
  if (!/ventas: '[^']*ofertas[^']*'/.test(ay) || !/\['CFX_OFERTAS', 'ofertas\.js'/.test(ay)) malos.push('ayuda.js sin CAT_DE/cargador');
  if (!/\n    ofertas: \{ tit:/.test(md) || !fs.existsSync(__dirname + '/../nucleo/ofertas.js')) malos.push('falta demo o ofertas.js');
  if (!/cfx_oferta_pedir/.test(hu)) malos.push('humano.js no cubre la oferta sin cuenta');
  if (!/k: 'ofertas'/.test(lee('Aplicaciones/index.html')) || !/CFX_OFERTAS\.publico/.test(lee('Aplicaciones/t/index.html'))) malos.push('Despega sin Más/tienda');
  if (!/data-m="ofertas"/.test(lee('Taller/taller/index.html')) || !/CFX_OFERTAS\.panel/.test(lee('Taller/taller/taller.js')) || !/CFX_OFERTAS\.boton/.test(lee('Taller/u/index.html')) || !/CFX_OFERTAS\.publico/.test(lee('Taller/t/index.html'))) malos.push('BiciTaller sin Más/u/t');
  if (!/k: 'ofertas'/.test(lee('Emprendedor/js/app.js')) || !/CFX_OFERTAS\.publico/.test(lee('Emprendedor/js/portal.js'))) malos.push('Billetera sin Más/portal');
  ok(!malos.length, '1) motor en las 6 · ficha 💬 APAGADA en Despega, BiciTaller y Billetera · categoría ventas · cargador, demo, humano, sw.js y pantallas' + (malos.length ? ' · mal: ' + malos.join(', ') : ''));
}

const q = Q(DB.Taller);
const OW = 'a6a6a6a6-0000-4000-8000-000000000001', TA = 'b6b6b6b6-0000-4000-8000-000000000001';
q(`set session_replication_role = replica;
  insert into auth.users (id) values ('${OW}') on conflict do nothing;
  insert into public.talleres (id, owner_id, nombre, slug) values ('${TA}', '${OW}', 'Bici G209f', 'g209f') on conflict do nothing;
  insert into public.perfiles (id, email, rol, taller_id) values ('${OW}', 'dueno@g209f.cl', 'taller', '${TA}') on conflict do nothing;
  set session_replication_role = origin;`);

// 2) Página pública: ofrecer → contraoferta → acepta el cliente · vence sola
{
  const malos = [];
  const P = (tel, oferta, extra) => q(`${anon} select public.cfx_oferta_pedir('g209f', jsonb_build_object('que', 'Bici usada Trek M', 'ref', 'usada:abc', 'precio', '450000', 'oferta', '${oferta}', 'nombre', 'Diego Rojas', 'tel', '${tel}'${extra || ''}))`);
  const sin = [q(`${anon} select public.cfx_ofertas_abierto('g209f')`), P('912345678', 380000)];
  q(`update public.cfx_modulos_registro set prendido = true where clave = 'ofertas';
    insert into public.cfx_modulos_negocio (negocio, modulo, hasta, origen) values ('${OW}', 'ofertas', now() + interval '30 days', 'regalo') on conflict do nothing;`);
  if (sin[0] !== 'f' || !/no recibe ofertas/.test(sin[1])) malos.push('sin módulo ' + sin.join(' / ').slice(0, 90));
  const alta = P('912345678', 450000);
  const o1 = J(P('912345678', '$380.000'));
  const dup = P('912345678', 390000);
  if (!/cómpralo directo/.test(alta) || !/^OF[0-9A-F]{6}$/.test(o1.codigo || '') || !/esperando respuesta/.test(dup)) malos.push('pedir ' + [alta, dup].map((x) => x.slice(0, 50)).join(' / ') + ' ' + JSON.stringify(o1));
  const id1 = q(`select id from public.cfx_ofertas where token = '${o1.token}'`);
  const ct = J(q(`${como(OW)} select public.cfx_oferta_responder('${id1}', 'contra', 420000, 'Incluye revisión')`));
  const ve = J(q(`${anon} select public.cfx_oferta_ver('${o1.token}')`));
  const ac = J(q(`${anon} select public.cfx_oferta_cliente('${o1.token}', 'aceptar')`));
  const otra = q(`${anon} select public.cfx_oferta_cliente('${o1.token}', 'rechazar')`);
  if (ct.estado !== 'contra' || ct.contra !== 420000 || ve.estado !== 'contra' || ve.tel || ve.id || ve.nombre !== 'Diego' || ve.negocio !== 'Bici G209f' || ac.estado !== 'aceptada' || ac.final !== 420000 || !/No hay una contraoferta/.test(otra))
    malos.push('contraoferta ' + JSON.stringify([ct.estado, ct.contra, ve, ac.estado, ac.final]).slice(0, 220) + ' ' + otra.slice(0, 40));
  // Otra oferta sin respuesta: pasan los 3 días → el cron la vence (1 vez) y ya no se responde.
  const o2 = J(P('987654321', 300000, ", 'ref', 'usada:zzz'"));
  const id2 = q(`select id from public.cfx_ofertas where token = '${o2.token}'`);
  q(`update public.cfx_ofertas set vence_at = now() - interval '1 minute' where id = '${id2}'`);
  const r1 = q(`select public.cfx_oferta_revisar()`), r2 = q(`select public.cfx_oferta_revisar()`);
  const tarde = q(`${como(OW)} select public.cfx_oferta_responder('${id2}', 'aceptar')`);
  const v2 = J(q(`${anon} select public.cfx_oferta_ver('${o2.token}')`));
  if (r1 !== '1' || r2 !== '0' || !/cerrada/.test(tarde) || v2.estado !== 'vencida') malos.push('vence ' + [r1, r2, tarde.slice(0, 50), v2.estado].join(' / '));
  ok(!malos.length, '2) BiciTaller público: sin módulo no recibe · oferta ≥ precio y duplicada no · contraoferta → el cliente acepta con su link (sin teléfono) · vence sola a los 3 días' + (malos.length ? ' · mal: ' + malos.join(' | ') : ''));
}

// 3) Equipo: anotar, aceptar, rechazar, contraoferta inválida, sin permiso · JS
{
  const malos = [];
  const g = J(q(`${como(OW)} select public.cfx_oferta_guardar('{"que":"Casco Giro","precio":"60000","oferta":"45000","nombre":"Marta","tel":"9 5555 1111"}')`));
  const ac = J(q(`${como(OW)} select public.cfx_oferta_responder('${g.id}', 'aceptar')`));
  const g2 = J(q(`${como(OW)} select public.cfx_oferta_guardar('{"que":"Luces","oferta":"10000","nombre":"Pablo"}')`));
  const baja = q(`${como(OW)} select public.cfx_oferta_responder('${g2.id}', 'contra', 9000)`);
  const re = J(q(`${como(OW)} select public.cfx_oferta_responder('${g2.id}', 'rechazar', null, 'Ya no quedan')`));
  const nadie = q(`${anon} select public.cfx_oferta_lista()`);
  const L = J(q(`${como(OW)} select public.cfx_oferta_lista()`));
  if (g.origen !== 'negocio' || ac.estado !== 'aceptada' || ac.final !== 45000 || !/mayor que la oferta/.test(baja) || re.estado !== 'rechazada' || re.respuesta !== 'Ya no quedan') malos.push('equipo ' + JSON.stringify([g.origen, ac.estado, ac.final, re.estado]) + ' ' + baja.slice(0, 50));
  if (!/Sin permiso/.test(nadie) || L.activo !== true || (L.lista || []).length !== 4 || L.aceptado !== 465000) malos.push('lista ' + nadie.slice(0, 30) + ' ' + JSON.stringify([L.activo, (L.lista || []).length, L.aceptado]));
  const ctx = { window: {}, document: { getElementById: () => null, createElement: () => ({ style: {} }), head: { appendChild() {} } }, console, location: { hash: '', search: '', origin: '', pathname: '/' } };
  vm.createContext(ctx); vm.runInContext(fs.readFileSync(__dirname + '/../nucleo/ofertas.js', 'utf8'), ctx);
  const O = ctx.window.CFX_OFERTAS;
  if (!O || ['panel', 'publico', 'boton'].some((f) => typeof O[f] !== 'function')) malos.push('ofertas.js no carga');
  ok(!malos.length, '3) equipo: anota y acepta (final = oferta) · contraoferta menor no · rechaza con nota · anónimo sin permiso · lista y total aceptado · JS carga' + (malos.length ? ' · mal: ' + malos.join(' | ') : ''));
}

process.exit(fallas ? 1 : 0);
