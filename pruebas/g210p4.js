// G210 parte 4 · Aplicar la clasificación en las 5 apps: gancho "ya lo usó" (cfx_modulo_usado_app + núcleo), notas de fábrica en la ficha del CM,
// y lo que daba acceso sin mirar "en espera" (Despega pro_o_modulo/sellos, Reservaki bar_tiene, cupones del núcleo).
// 3 verificaciones, todas FALLAN con el código viejo (no existían cfx_modulo_usado_app, cfx_modulo_usado_nucleo, _cfx_usado_tabla ni cfx_modulos_plan_notas):
//   1) Despega: con 'proveedores' y 'encargos' EN ESPERA, el negocio que ya tiene proveedores/encargos los sigue viendo (🛡️ regla de oro: cfx_modulo_ve
//      y pro_o_modulo de un Premium); otro Premium que nunca los usó, no. Con todo activo, nada cambia.
//   2) Las 5 apps: el gancho existe y responde (sin error) para TODAS sus fichas · cada ficha en exactamente una lista del plan · ningún FREE ni PREMIO
//      bloqueado por cfx_modulo_listo_app · Billetera trae sus 4 notas en cfx_modulos_cm().lanzamientos.notas y el CM las muestra (📝).
//   3) Datos propios de cada app cuentan: Reservaki lista de espera · BiciTaller repuestos (stock) · Billetera gastos fijos · Estaciona descuentos.
// Uso: node g210p4.js
const { execSync } = require('child_process');
const fs = require('fs');
const PSQL = 'psql -h /var/tmp/pgb -p 54329 -U postgres -tA -v ON_ERROR_STOP=1 -q -d ';
let fallas = 0;
const ok = (c, m) => { if (!c) { fallas++; console.log('✗ ' + m); } else console.log('✓ ' + m); };
const base = (app) => { const db = 'g210p4_' + app.toLowerCase(); execSync(__dirname + '/base.sh /home/user/' + app + ' ' + db, { stdio: 'ignore' }); return db; };
const Q = (db) => (s) => { try { return execSync(PSQL + db, { input: s, stdio: ['pipe', 'pipe', 'pipe'] }).toString().trim().split('\n').filter((l) => l && !/^(SET|BEGIN|ROLLBACK|COMMIT|INSERT.*|UPDATE.*|DELETE.*|DO|set_config)$/.test(l)).pop() || ''; } catch (e) { return 'ERR ' + String(e.stderr || e.message).split('\n').find((l) => /ERROR/.test(l)); } };
const J = (t) => { try { return JSON.parse(t); } catch (x) { return null; } };
const N = 'a2100000-0000-4000-8000-00000000040a', M = 'a2100000-0000-4000-8000-00000000040b';
const APPS = { Aplicaciones: 'despegapyme', Barberia: 'reservaki', Taller: 'bicitaller', Emprendedor: 'billetera', Estacionamiento: 'Estacionamiento' };
const DB = {};

// 1) Despega
{
  const q = Q(DB.Aplicaciones = base('Aplicaciones'));
  q(`set session_replication_role = replica;
     insert into auth.users (id) values ('${N}'), ('${M}') on conflict do nothing;
     insert into public.profiles (id, email, role, plan) values ('${N}', 'n4@x.cl', 'user', 'pro'), ('${M}', 'm4@x.cl', 'user', 'pro') on conflict (id) do update set plan = 'pro';
     insert into public.proveedores (negocio_id, nombre) values ('${N}', 'Distribuidora');
     insert into public.cfx_encargos (negocio, codigo, que, cliente_nombre) values ('${N}', 'E1', 'Pedido', 'Ana');
     set session_replication_role = origin;`);
  const ve = () => q(`select string_agg(k || '=' || public.cfx_modulo_ve(k, '${N}') || '/' || public.cfx_modulo_ve(k, '${M}') || '/' || public.pro_o_modulo('${N}', k) || '/' || public.pro_o_modulo('${M}', k), ' ' order by k)
                      from unnest(array['encargos', 'proveedores']) k`);
  const antes = ve();
  q(`update public.cfx_modulos_registro set estado = 'espera' where clave in ('proveedores', 'encargos')`);
  const despues = ve();
  ok(antes === 'encargos=true/true/true/true proveedores=true/true/true/true' && despues === 'encargos=true/false/true/false proveedores=true/false/true/false',
    '1) Despega en espera: quien ya tiene proveedores/encargos los sigue viendo (también por Premium); otro Premium que nunca los usó, no · antes: ' + antes + ' · después: ' + despues);
}

// 2) Las 5 apps
{
  const malos = [];
  for (const app of Object.keys(APPS)) {
    const q = Q(DB[app] || (DB[app] = base(app)));
    const r = J(q(`select jsonb_build_object(
        'gancho', to_regprocedure('public.cfx_modulo_usado_app(text,uuid)') is not null,
        'responde', (select count(*) from public.cfx_modulos_registro g where public.cfx_modulo_usado_app(g.clave, gen_random_uuid()) is not null
                       and public.cfx_modulo_usado_nucleo(g.clave, gen_random_uuid()) is not null),
        'fichas', (select count(*) from public.cfx_modulos_registro),
        'una_lista', (select count(*) from public.cfx_modulos_registro g, public.cfx_modulos_plan_app() p
                       where ((p -> 'free') ? g.clave)::int + ((p -> 'premio') ? g.clave)::int + ((p -> 'espera') ? g.clave)::int = 1),
        'bloqueados', (select coalesce(jsonb_agg(k), '[]') from public.cfx_modulos_plan_app() p, jsonb_array_elements_text((p -> 'free') || (p -> 'premio')) k
                       where public.cfx_modulo_nota(k) is not null),
        'notas', public.cfx_modulos_plan_notas())`)) || {};
    if (!r.gancho || r.responde !== r.fichas || r.una_lista !== r.fichas || (r.bloqueados || []).length) malos.push(app + ' ' + JSON.stringify(r).slice(0, 160));
    if (app === 'Emprendedor' && Object.keys(r.notas || {}).sort().join() !== 'arriendos,ficha,ofertas,tallas') malos.push('Billetera notas ' + JSON.stringify(r.notas));
  }
  const cm = fs.readFileSync('/home/user/centromando/admin/modulos.js', 'utf8'), ext = fs.readFileSync('/home/user/centromando/nucleo/sql/modulos_extras.sql', 'utf8');
  if (!/lanzamientos\.notas/.test(cm) || !/📝/.test(cm) || !/'notas', public\.cfx_modulos_plan_notas\(\)/.test(ext)) malos.push('CM no muestra las notas de fábrica');
  ok(!malos.length, '2) Las 5 apps: gancho responde para todas sus fichas · cada ficha en una lista · ningún free/premio bloqueado · notas de Billetera en el CM' + (malos.length ? ' · mal: ' + malos.join(' | ') : ''));
}

// 3) Datos propios de cada app
{
  const r = [];
  { const q = Q(DB.Barberia);
    q(`set session_replication_role = replica; insert into auth.users (id) values ('${N}') on conflict do nothing;
       insert into public.profiles (id, email) values ('${N}', 'n4@x.cl') on conflict (id) do nothing;
       insert into public.barberias (id, codigo, owner_id) values ('${M}', 'G210P4', '${N}') on conflict do nothing;
       insert into public.lista_espera (barberia_id, cliente_id, fecha) values ('${M}', '${N}', current_date); set session_replication_role = origin;`);
    r.push('reservaki:' + q(`select public.cfx_modulo_usado('espera', '${N}') || '/' || public.cfx_modulo_usado('espera', gen_random_uuid())`)); }
  { const q = Q(DB.Taller);
    q(`set session_replication_role = replica; insert into public.talleres (id, owner_id, nombre, slug) values ('${M}', '${N}', 'T', 'g210p4') on conflict do nothing;
       insert into public.repuestos (taller_id, nombre) values ('${M}', 'Cadena'); set session_replication_role = origin;`);
    r.push('bicitaller:' + q(`select public.cfx_modulo_usado('stock', '${N}') || '/' || public.cfx_modulo_usado('stock', gen_random_uuid())`)); }
  { const q = Q(DB.Emprendedor);
    q(`set session_replication_role = replica; insert into public.gastos_fijos (negocio, categoria, monto, dia) values ('${N}', 'Arriendo', 1000, 5); set session_replication_role = origin;`);
    r.push('billetera:' + q(`select public.cfx_modulo_usado('gastos_fijos', '${N}') || '/' || public.cfx_modulo_usado('gastos_fijos', gen_random_uuid())`)); }
  { const q = Q(DB.Estacionamiento);
    q(`set session_replication_role = replica; insert into public.estacionamientos (dueno, titulo, direccion, lat, lng, desc_pct, desc_desde) values ('${N}', 'E', 'Calle 1', -33.4, -70.6, 10, 3); set session_replication_role = origin;`);
    r.push('estaciona:' + q(`select public.cfx_modulo_usado('descuentos', '${N}') || '/' || public.cfx_modulo_usado('descuentos', gen_random_uuid())`)); }
  ok(r.every((x) => /:true\/false$/.test(x)), '3) Datos propios cuentan como "ya lo usó" (Reservaki espera · BiciTaller stock · Billetera gastos fijos · Estaciona descuentos): ' + r.join(' '));
}
console.log(fallas ? '❌ ' + fallas + ' falla(s)' : '✅ g210p4 OK');
process.exit(fallas ? 1 : 0);
