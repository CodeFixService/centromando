// G211 parte 5 · 📲 Avisos automáticos al cliente SIN cuenta ligada: núcleo _cfx_loc_aviso + gancho cfx_aviso_cliente_app en las 5
// (la cuenta del cliente por su teléfono, o el push del portal en Billetera, con el link a su página). 3 verificaciones, todas FALLAN con lo viejo:
//   1) Despega 💬 oferta aceptada (sin cliente_uid; el teléfono es de un cliente de la tienda) → push con t/?s=<slug>#oferta=…;
//   2) BiciTaller 📅 arriendo confirmado (sin cliente_uid; el teléfono es de un cliente) → aviso con /t/?s=<slug>#arriendo=…;
//   3) Billetera (cliente del portal, sin cuenta, con push) → cola_push al cliente con c/?garantia=… · sin push → false (el panel ofrece el WhatsApp).
// Uso: node g211p5.js
const { execSync } = require('child_process');
const PSQL = 'psql -h /var/tmp/pgb -p 54329 -U postgres -tA -v ON_ERROR_STOP=1 -q -d ';
let fallas = 0;
const ok = (c, m) => { if (!c) { fallas++; console.log('✗ ' + m); } else console.log('✓ ' + m); };
const base = (app) => { const db = 'g211p5_' + app.toLowerCase(); execSync(__dirname + '/base.sh /home/user/' + app + ' ' + db, { stdio: 'ignore' }); return db; };
const Q = (db) => (s) => { try { return execSync(PSQL + db, { input: s, stdio: ['pipe', 'pipe', 'pipe'] }).toString().trim().split('\n').filter((l) => l && !/^(SET|BEGIN|ROLLBACK|COMMIT|INSERT.*|UPDATE.*|DELETE.*|DO|set_config)$/.test(l)).pop() || ''; } catch (e) { return 'ERR ' + String(e.stderr || e.message).split('\n').find((l) => /ERROR/.test(l)); } };
const N = 'a2115000-0000-4000-8000-0000000000b1', C = 'a2115000-0000-4000-8000-0000000000c1';

// 1) Despega: oferta aceptada → cliente de la tienda por teléfono
{
  const q = Q(base('Aplicaciones'));
  const r = q(`set session_replication_role = replica;
    insert into auth.users (id, email) values ('${N}', 'n-g211p5@x.cl'), ('${C}', 'c-g211p5@x.cl') on conflict do nothing;
    insert into public.profiles (id, email, empresa, role, slug) values ('${N}', 'n@x.cl', 'Tienda', 'user', 'tienda-g211') on conflict (id) do nothing;
    insert into public.profiles (id, email, role, negocio_id, telefono) values ('${C}', 'c@x.cl', 'client', '${N}', '+56 9 8765 4321') on conflict (id) do nothing;
    set session_replication_role = origin;
    insert into public.cfx_ofertas (negocio, codigo, token, que, oferta, final, estado, cliente_nombre, cliente_tel) values ('${N}', 'OF-G211', 'tk0f', 'Bici', 1000, 1000, 'aceptada', 'Pedro', '987654321');
    select public._cfx_of_avisar(o, 'aceptada') from public.cfx_ofertas o where codigo = 'OF-G211';
    select (select count(*) from public.notifications where target_id = '${C}' and url = 't/?s=tienda-g211#oferta=tk0f')`);
  ok(r === '1', '1) 💬 Despega: oferta aceptada llega a la cuenta del cliente por su teléfono, con su link · ' + r);
}

// 2) BiciTaller: arriendo confirmado → cliente por teléfono
{
  const q = Q(base('Taller'));
  const r = q(`set session_replication_role = replica;
    insert into auth.users (id, email) values ('${N}', 'n-g211p5@x.cl'), ('${C}', 'c-g211p5@x.cl') on conflict do nothing;
    insert into public.perfiles (id, email, nombre, rol) values ('${N}', 'n@x.cl', 'Dueño', 'taller') on conflict (id) do nothing;
    insert into public.perfiles (id, email, nombre, rol, telefono) values ('${C}', 'c@x.cl', 'Ana', 'cliente', '9 8765 4321') on conflict (id) do nothing;
    insert into public.talleres (id, owner_id, nombre, slug) values ('${N}', '${N}', 'Taller G211', 'taller-g211') on conflict (id) do nothing;
    set session_replication_role = origin;
    insert into public.cfx_arr_items (id, negocio, nombre) values ('${C}', '${N}', 'Bici de paseo') on conflict do nothing;
    insert into public.cfx_arriendos (negocio, item_id, codigo, token, nombre, telefono, desde, hasta) values ('${N}', '${C}', 'AR-G211', 'tkar', 'Ana', '+56987654321', now(), now() + interval '1 day');
    select public._cfx_arr_avisar(a, 'confirmado') from public.cfx_arriendos a where codigo = 'AR-G211';
    select (select count(*) from public.notificaciones where para = '${C}' and url = '/t/?s=taller-g211#arriendo=tkar')`);
  ok(r === '1', '2) 📅 BiciTaller: arriendo confirmado llega a la cuenta del cliente por su teléfono, con su link · ' + r);
}

// 3) Billetera: cliente del portal (sin cuenta) con push → cola_push; sin push → false
{
  const q = Q(base('Emprendedor'));
  const r = q(`insert into auth.users (id) values ('${N}') on conflict do nothing;
    insert into public.negocios (id, dueno, nombre) values ('${N}', '${N}', 'Feria') on conflict (id) do nothing;
    insert into public.clientes (id, negocio, nombre, nombre_norm, telefono, link_codigo) values ('${C}', '${N}', 'Rosa', 'rosa', '+56 9 8765 4321', 'G211P5LINK') on conflict (id) do nothing;
    create temp table t_r as select public._cfx_loc_aviso('${N}', null, '987654321', 'x', 'y', 'garantia=tkga') as av;
    select (select av from t_r)::text || ',' || (select count(*) from public.cola_push where cliente = '${C}')::text`);
  const r2 = q(`insert into public.push_subs (endpoint, p256dh, auth, cliente) values ('https://push.x/g211p5', 'p', 'a', '${C}') on conflict do nothing;
    create temp table t_r as select public._cfx_loc_aviso('${N}', null, '987654321', 'x', 'y', 'garantia=tkga') as av;
    select (select av from t_r)::text || ',' || (select count(*) from public.cola_push where cliente = '${C}' and url = 'c/?garantia=tkga')::text`);
  ok(r === 'false,0' && r2 === 'true,1', '3) 📲 Billetera: cliente del portal sin cuenta recibe el push con su link (sin push: false → WhatsApp) · ' + r + ' · ' + r2);
}
console.log(fallas ? '❌ ' + fallas + ' falla(s)' : '✅ g211p5 OK');
process.exit(fallas ? 1 : 0);
