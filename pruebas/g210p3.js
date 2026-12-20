// G210 parte 3 · 🚀 Pop-up de lanzamiento en las 5 apps (núcleo lanzamientos.sql + ayuda.js).
// 3 verificaciones, todas FALLAN con el código viejo (no existían cfx_lanzamiento_vistos, cfx_lanzamientos_para_mi/_marcar, el gancho
// cfx_lanzamiento_aviso, el cron cfx-lanzamientos ni el pop-up):
//   1) Estaciona: al lanzar sale para el negocio (no para quien no inició sesión); 1 vez por día; máx. 3 días distintos; "Ver módulo" o
//      "No mostrar más" lo apagan; el más nuevo primero; si vuelve a espera y se relanza parte de cero; queda en el historial (gancho).
//   2) Despega: solo dueños/equipo (un cliente nunca lo ve) · las 6 bases lo tienen y corren 2 veces sin error · cron en el SQL.
//   3) Navegador a 320 px y oscuro: el pop-up sale solo al abrir (CFX_AYUDA.iniciar), con nombre, para qué sirve, demo ▶️ y los 3 botones;
//      "No mostrar más" lo marca; nunca al admin; sin confirm/alert de Chrome.
// Uso: node g210p3.js
const { execSync } = require('child_process');
const fs = require('fs');
const PSQL = 'psql -h /var/tmp/pgb -p 54329 -U postgres -tA -v ON_ERROR_STOP=1 -q -d ';
let fallas = 0;
const ok = (c, m) => { if (!c) { fallas++; console.log('✗ ' + m); } else console.log('✓ ' + m); };
const base = (app) => { const db = 'g210p3_' + app.toLowerCase(); execSync(__dirname + '/base.sh /home/user/' + app + ' ' + db, { stdio: 'ignore' }); return db; };
const Q = (db) => (s) => { try { return execSync(PSQL + db, { input: s, stdio: ['pipe', 'pipe', 'pipe'] }).toString().trim().split('\n').filter((l) => l && !/^(SET|BEGIN|ROLLBACK|COMMIT|INSERT.*|UPDATE.*|DELETE.*|DO|set_config)$/.test(l)).pop() || ''; } catch (e) { return 'ERR ' + String(e.stderr || e.message).split('\n').find((l) => /ERROR/.test(l)); } };
const J = (t) => { try { return JSON.parse(t); } catch (x) { return null; } };
const como = (u) => `select set_config('request.jwt.claim.sub', '${u}', false); select set_config('request.jwt.claims', '{"sub":"${u}","role":"authenticated"}', false);`;
const anon = `select set_config('request.jwt.claim.sub', '', false); select set_config('request.jwt.claims', '{"role":"anon"}', false);`;
const AD = 'a2100000-0000-4000-8000-0000000003ad', A = 'a2100000-0000-4000-8000-00000000030a', C = 'a2100000-0000-4000-8000-00000000030c';

(async () => {
// 1) Estaciona
{
  const q = Q(base('Estacionamiento'));
  q(`set session_replication_role = replica;
     insert into auth.users (id) values ('${A}'), ('${AD}') on conflict do nothing;
     insert into public.perfiles (id, email, nombre) values ('${A}', 'a@x.cl', 'A'), ('${AD}', 'ad@x.cl', 'Admin') on conflict (id) do nothing;
     update public.perfiles set es_admin = true where id = '${AD}';
     set session_replication_role = origin;`);
  q(como(AD) + `select public.cfx_modulos_plan_aplicar('{}')`);
  const yo = () => (J(q(como(A) + `select public.cfx_lanzamientos_para_mi()`)) || {}).clave || '-';
  const antes = yo();
  q(como(AD) + `select public.cfx_modulo_lanzar('destacar')`);
  const r = [antes, yo(), q(anon + `select coalesce(public.cfx_lanzamientos_para_mi()::text, '-')`), q(`select count(*) from public.cfx_lanzamientos where modulo = 'destacar'`)];
  q(como(A) + `select public.cfx_lanzamiento_marcar('destacar', 'vista')`);
  r.push(yo());  // mismo día: no
  const ayer = () => q(`update public.cfx_lanzamiento_vistos set ultimo_dia = ultimo_dia - 1 where cuenta = '${A}'`);
  ayer(); r.push(yo()); q(como(A) + `select public.cfx_lanzamiento_marcar('destacar', 'ahora_no')`);
  ayer(); q(como(A) + `select public.cfx_lanzamiento_marcar('destacar', 'vista')`);
  ayer(); r.push(yo(), q(`select veces from public.cfx_lanzamiento_vistos where cuenta = '${A}' and modulo = 'destacar'`));  // 3 días: no más
  q(`update public.cfx_modulos_registro set lanzado_at = lanzado_at - interval '1 hour' where clave = 'destacar'; update public.cfx_lanzamiento_vistos set lanzado_at = lanzado_at - interval '1 hour' where modulo = 'destacar';`);  // el más nuevo primero
  q(como(AD) + `select public.cfx_modulo_lanzar('tarifas')`);
  r.push(yo()); q(como(A) + `select public.cfx_lanzamiento_marcar('tarifas', 'no_mas')`); ayer(); r.push(yo());
  q(como(AD) + `select public.cfx_modulo_a_espera('tarifas')`); q(como(AD) + `select public.cfx_modulo_lanzar('tarifas')`);
  r.push(yo()); q(como(A) + `select public.cfx_lanzamiento_marcar('tarifas', 'clic')`); ayer(); r.push(yo());
  r.push(q(`select count(*) from public.cfx_lanzamientos where modulo = 'tarifas'`), /ERR/.test(q(como(A) + `select public.cfx_lanzamiento_marcar('tarifas', 'borrar')`)));
  ok(r.join() === '-,destacar,-,1,-,destacar,-,3,tarifas,-,tarifas,-,2,true',
    '1) Estaciona: sale al lanzar (anon no) · 1 por día · máx. 3 días · el más nuevo · No mostrar más / Ver lo apagan · relanzar parte de cero · historial · ' + r.join());
}

// 2) Despega solo dueños/equipo + las 6 bases
{
  const malos = [];
  const q = Q(base('Aplicaciones'));
  q(`set session_replication_role = replica;
     insert into auth.users (id, email) values ('${A}', 'a3@x.cl'), ('${C}', 'c3@x.cl') on conflict do nothing;
     insert into public.profiles (id, email, role) values ('${A}', 'a3@x.cl', 'user'), ('${C}', 'c3@x.cl', 'client') on conflict (id) do update set role = excluded.role;
     set session_replication_role = origin;
     update public.cfx_modulos_registro set prendido = true, estado = 'activo', lanzado_at = now() where clave = 'sellos';
     select public.cfx_lanzamiento_aviso('sellos');`);
  const dueno = (J(q(como(A) + `select public.cfx_lanzamientos_para_mi()`)) || {}).clave, cli = q(como(C) + `select coalesce(public.cfx_lanzamientos_para_mi()::text, '-')`);
  if (dueno !== 'sellos' || cli !== '-') malos.push('Despega dueño=' + dueno + ' cliente=' + cli);
  for (const app of ['SaaS', 'Aplicaciones', 'Barberia', 'Taller', 'Emprendedor', 'Estacionamiento']) {
    const db = app === 'Aplicaciones' ? 'g210p3_aplicaciones' : app === 'Estacionamiento' ? 'g210p3_estacionamiento' : base(app), qq = Q(db);
    const r = qq(`select count(*) from pg_proc where proname in ('cfx_lanzamiento_aviso', 'cfx_lanzamientos_para_mi', 'cfx_lanzamiento_marcar')`) + qq(`select count(*) from pg_class where relname in ('cfx_lanzamiento_vistos', 'cfx_lanzamientos')`);
    if (r !== '32') malos.push(app + ' ' + r);
    const again = execSync('sed -E "s/create extension if not exists (http|pg_cron|pg_net)[^;]*;/select 1;/I" /home/user/' + app + '/supabase/instalar.sql | ' + PSQL + db + ' 2>&1 || true').toString();
    if (/ERROR/.test(again)) malos.push(app + ' 2.ª vez: ' + again.split('\n').find((l) => /ERROR/.test(l)));
    if (!fs.readFileSync('/home/user/' + app + '/supabase/instalar.sql', 'utf8').includes("cron.schedule('cfx-lanzamientos', '*/10 * * * *', 'select public.cfx_modulos_lanzar_programados()')")) malos.push(app + ' sin cron');
  }
  ok(!malos.length, '2) Despega: dueño sí, cliente no · las 6 bases con tablas y funciones (2 veces sin error) · cron cfx-lanzamientos cada 10 min' + (malos.length ? ' · mal: ' + malos.join(' | ') : ''));
}

// 3) Navegador: el pop-up
{
  const malos = [];
  const N = __dirname + '/../nucleo/';
  const js = fs.readFileSync(N + 'ayuda.js', 'utf8');
  const tramo = js.slice(js.indexOf('G210 🚀 Pop-up de lanzamiento'), js.indexOf('G96 b 📣 Promos del negocio'));
  if (!tramo || /[^.\w](confirm|alert|prompt)\(/.test(tramo)) malos.push('sin pop-up o con diálogos de Chrome');
  const { chromium } = require('playwright');
  const b = await chromium.launch();
  const html = '<!doctype html><html><head><meta name="viewport" content="width=device-width"><style>:root{color-scheme:dark;--cfx-tarjeta:#1f2937;--cfx-texto:#f9fafb}body{background:#111827;margin:0}</style></head><body></body></html>';
  const correr = async (admin, dos) => {
    const p = await b.newPage({ viewport: { width: 320, height: 640 }, colorScheme: 'dark' });
    const errores = []; p.on('pageerror', (e) => errores.push(e.message)); p.on('dialog', (d) => { errores.push('diálogo de Chrome'); d.dismiss(); });
    await p.route('**/*', (r) => { const u = r.request().url(); const f = u.replace(/^.*\/nucleo\//, ''); if (/\/nucleo\//.test(u) && fs.existsSync(N + f)) return r.fulfill({ body: fs.readFileSync(N + f), contentType: 'application/javascript; charset=utf-8' }); if (/index\.html$/.test(u)) return r.fulfill({ body: html, contentType: 'text/html; charset=utf-8' }); return r.fulfill({ status: 404, body: '' }); });
    await p.goto('http://cfx.local/nucleo/index.html');
    for (const f of ['seguro.js', 'iconos.js', 'ui.js', 'ayuda.js']) await p.addScriptTag({ url: 'http://cfx.local/nucleo/' + f });
    await p.evaluate((admin) => {
      window.LLAMADAS = []; window.CFX_SIN_HOLA = true;  // sin la ventana de términos (legal_ui.js la prueba)
      const rpc = async (f, a) => { window.LLAMADAS.push(f + (a ? ':' + (a.p_que || '') : '')); if (f === 'cfx_lanzamientos_para_mi') return { clave: 'reservas_web', nombre: '📅 Agenda online', detalle: 'Tus clientes reservan solos, sin llamarte', icono: '📅', tiene: false }; if (f === 'cfx_lanzamiento_marcar') return true; return null; };
      window.CFX_AYUDA.iniciar({ rpc, app: 'estaciona', admin, nombre: 'Ana' });
    }, admin);
    await p.waitForTimeout(4500);
    const r = await p.evaluate(() => { const d = document.querySelector('dialog.cfx-lz[open]'); if (!d) return null; const c = d.firstElementChild.getBoundingClientRect();
      return { w: Math.round(c.width), der: Math.round(c.right), t: d.innerText, btn: d.querySelectorAll('[data-lz]').length, demo: !!d.querySelector('.cfx-lz-demo .cfxd-p'), fondo: getComputedStyle(d.firstElementChild).backgroundColor }; });
    let fin = null;
    if (r && !admin) {
      await p.click('[data-lz="no_mas"]'); await p.waitForTimeout(300);
      fin = { cerrado: !(await p.$('dialog.cfx-lz')), llamadas: await p.evaluate(() => window.LLAMADAS.filter((x) => /lanzamiento/.test(x)).join(' ')) };
      if (dos) { await p.evaluate(() => window.CFX_AYUDA.iniciar({ rpc: async () => ({ clave: 'otro', nombre: 'Otro' }), app: 'estaciona' })); }
    }
    await p.close();
    return { r, fin, errores };
  };
  const D = await correr(false, true), Ad = await correr(true);
  const r = D.r || {};
  if (!D.r) malos.push('no salió el pop-up');
  else {
    if (r.w > 320 || r.der > 320) malos.push('ancho ' + r.w);
    if (!/Agenda online/.test(r.t) || !/reservan solos/.test(r.t) || !/Ver módulo/.test(r.t) || !/Ahora no/.test(r.t) || !/No mostrar más/.test(r.t) || r.btn !== 3) malos.push('contenido: ' + r.t.replace(/\s+/g, ' '));
    if (!r.demo) malos.push('sin demo ▶️');
    if (/255, 255, 255/.test(r.fondo)) malos.push('no respeta modo oscuro');
    if (!D.fin || !D.fin.cerrado || D.fin.llamadas !== 'cfx_lanzamientos_para_mi cfx_lanzamiento_marcar:vista cfx_lanzamiento_marcar:no_mas') malos.push('marcar: ' + JSON.stringify(D.fin));
  }
  if (Ad.r) malos.push('salió al admin');
  if (D.errores.length || Ad.errores.length) malos.push('errores: ' + D.errores.concat(Ad.errores).join(' | '));
  if (!/demo: escena/.test(fs.readFileSync(N + 'modulos.js', 'utf8'))) malos.push('modulos.js sin demo');
  await b.close();
  ok(!malos.length, '3) pop-up a 320 px oscuro: sale solo al abrir con nombre, para qué sirve, demo ▶️ y 3 botones · No mostrar más lo marca · nunca al admin · sin diálogos de Chrome' + (malos.length ? ' · mal: ' + malos.join(' | ') : ''));
}
console.log(fallas ? '❌ ' + fallas + ' falla(s)' : '✅ g210p3 OK');
process.exit(fallas ? 1 : 0);
})();
