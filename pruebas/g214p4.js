// G214 parte 4 · 🛟 SERVIDOR: funciones Edge, tareas cron, sw.js y lo que los catch escondían → cfx_errores (Estaciona = app piloto; Edge en 4 apps y sw.js en las 6).
//   FALLA con lo viejo (nada de esto quedaba anotado).   Uso: node g214p4.js
const { execSync } = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm'), http = require('http');
const ts = require(require.resolve('typescript', { paths: ['/opt/node22/lib/node_modules', __dirname] }));
const { Pool } = require('pg');
const { abrir } = require('./h');
const R = path.join(__dirname, '../..'), REPO = path.join(R, 'Estacionamiento'), DB = 'g214p4';
let f = 0; const ok = (c, m, x) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) { f++; console.log('  ' + JSON.stringify(x)); } };
(async () => {
  execSync(__dirname + '/base.sh ' + REPO + ' ' + DB, { stdio: 'ignore' });
  const pool = new Pool({ host: process.env.PGHOST || '/var/tmp/pgb', port: +(process.env.PGPORT || 54329), user: 'postgres', database: DB, max: 2 });
  const q = async (s, a) => (await pool.query(s, a)).rows, filas = () => q('select * from cfx_errores order by id');
  const prender = (si) => q(`insert into cfx_config values ('errores', $1) on conflict (clave) do update set valor = excluded.valor`, [JSON.stringify({ activo: si })]);
  await prender(true);

  // 1) Funciones Edge de 4 apps (transpiladas, con supabase de mentira): push rechazado (403), aviso de pago que falla, y una caída. Lo anotado va a la base de verdad.
  const edge = async () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'g214p4-')), res = {}; let lotes = [], roto = null;
    const sub = { endpoint: 'https://push.x/1', p256dh: 'a', auth: 'b' };
    const rpc = async (n, a) => {
      if (n === 'cfx_error_lote') { lotes.push(...a.p_lote); await q('select public.cfx_error_lote($1)', [JSON.stringify(a.p_lote)]); return { data: 1, error: null }; }
      if (n === roto || n === 'cfx_mp_aviso') return { data: null, error: { message: 'g4 falla en ' + n, code: 'XX000' } };
      const D = { cfx_cron_clave: 'CLAVE', secretos: { vapid_public: 'x', vapid_private: 'y' }, srv_secretos: { vapid_public: 'x', vapid_private: 'y' }, get_secrets: { vapid_public: 'x', vapid_private: 'y' },
        tomar_push: [{ id: '1', titulo: 't', cuerpo: '', url: '', tipo: 'x', subs: [sub] }], srv_cola_tomar: [{ id: 1, titulo: 't', cuerpo: '', ...sub }], notification_targets: [sub],
        claim_due_notifications: [{ id: 'n1', title: 't', body: '', channels: ['push'], audience: '' }] };
      const una = ['tomar_push', 'srv_cola_tomar'].includes(n); if (una && rpc.ya) return { data: [], error: null }; if (una) rpc.ya = true;
      return { data: D[n] === undefined ? null : D[n], error: null };
    };
    const T = { notificaciones: [{ id: 1, usuario: 'u', titulo: 't', cuerpo: '', url: '' }], ajustes: [{ clave: 'vapid_public', valor: 'x' }, { clave: 'vapid_private', valor: 'y' }], push_subs: [{ ...sub, usuario: 'u' }] };
    const tabla = (t) => { const p = new Proxy(function () {}, { get: (o, k) => k === 'then' ? (r) => r(t === roto ? { data: null, error: { message: 'g4 falla en ' + t, code: 'XX000' } } : { data: T[t] || [], error: null }) : p, apply: () => p }); return p; };
    globalThis.__sb4 = () => ({ rpc, from: tabla, storage: { from: () => ({ remove: async () => ({}) }) }, auth: { getUser: async () => ({ data: { user: null } }), admin: {} } });
    globalThis.__push4 = { setVapidDetails() {}, sendNotification: async () => { throw Object.assign(new Error('Received unexpected response code'), { statusCode: 403 }); } };
    for (const [app, rompe] of [['Estacionamiento', 'notificaciones'], ['reservaki', 'secretos'], ['billetera', 'srv_secretos'], ['despegapyme', 'claim_due_notifications']]) {
      let s = fs.readFileSync(path.join(R, app, 'supabase/functions/enviar/index.ts'), 'utf8');
      s = s.replace(/^import\s+webpush\s+from\s+'[^']+';/gm, 'const webpush = __push4;').replace(/^import\s+(\w+)\s+from\s+'[^']+';/gm, 'const $1 = {};')
        .replace(/^import\s+\{([^}]+)\}\s+from\s+'[^']+';/gm, (m, l) => l.split(',').map((x) => x.trim()).map((x) => 'const ' + x + (x === 'createClient' ? ' = () => __sb4();' : ' = {};')).join('\n'));
      let h; globalThis.Deno = { env: { get: (k) => ({ SUPABASE_URL: 'http://x', SUPABASE_SERVICE_ROLE_KEY: 'SERVICIO' })[k] }, serve: (fn) => { h = fn; } };
      const p = path.join(tmp, app + '.mjs'); fs.writeFileSync(p, ts.transpileModule(s, { compilerOptions: { target: 99, module: 99 } }).outputText); await import(p);
      const pide = async (url) => { lotes = []; rpc.ya = false; const r = await h(new Request(url || 'http://x/', { method: 'POST', headers: { Authorization: 'Bearer SERVICIO' }, body: '{}' })); return { st: r.status, l: lotes.map((x) => x.m + ' | ' + x.d.split('\n')[0]) }; };
      roto = null; const push = await pide(), pago = await pide('http://x/?cfx_mp=p1'); roto = rompe; const cae = await pide();
      res[app] = push.st === 200 && push.l.length === 1 && /^403 · .*\| .* · push$/.test(push.l[0]) && pago.st === 200 && pago.l.length === 1 && /cfx_mp_aviso\)$/.test(pago.l[0]) && cae.st === 500 && cae.l.some((x) => x.includes('g4 falla en ' + rompe)) || { push, pago, cae };
    }
    fs.rmSync(tmp, { recursive: true, force: true });
    // El teléfono ve el mismo 500 de la función: 1 sola fila y suma a la persona.
    await q('delete from cfx_errores');
    await q('select public.cfx_error_lote($1)', [JSON.stringify([{ t: 'funcion', b: 'servidor', m: '500 · XX000 · g4 mismo golpe', d: 'función enviar · push' }])]);
    await q('select public.cfx_error_lote($1)', [JSON.stringify([{ t: 'funcion', b: 'Android', m: '500 · g4 mismo golpe', d: 'POST functions/enviar', p: '/#/mapa', y: 'telefono12345' }])]);
    const u = await filas();
    ok(Object.values(res).every((x) => x === true) && u.length === 1 && u[0].veces === 1 && u[0].personas === 1 && u[0].pagina === '/#/mapa' && /push/.test(u[0].donde),
      'funciones de 4 apps: push rechazado, aviso de pago y caída quedan anotados; lo mismo visto por el teléfono es 1 sola fila', { res, u });
  };

  // 2) Base: cron que falla (y el que se arregló en la vuelta siguiente), función que respondió 401, y un pago cobrado que no se pudo activar. Apagado: nada.
  const base = async () => {
    await q(`delete from cfx_errores; delete from cfx_salud where clave = 'tareas';
      create table if not exists net._http_response (id bigint, status_code int, content_type text, headers jsonb, content text, timed_out boolean, error_msg text, created timestamptz default now());
      delete from cron.job_run_details; delete from net._http_response;
      insert into cron.job_run_details (jobid, status, return_message, start_time, end_time)
        select jobid, 'failed', E'ERROR:  function public.g4() does not exist\\nDETAIL:  Key (nombre)=(Ana Soto)\\nCONTEXT:  PL/pgSQL function x() line 3', now() - interval '10 minutes', now() - interval '10 minutes' from cron.job where jobname = 'cfx-mp'
        union all select jobid, 'failed', 'ERROR:  g4 deadlock detected', now() - interval '9 minutes', now() - interval '9 minutes' from cron.job where jobname = 'cfx-equipos'
        union all select jobid, 'succeeded', '1 row', now() - interval '5 minutes', now() - interval '5 minutes' from cron.job where jobname = 'cfx-equipos';
      insert into net._http_response (status_code, content, created) values (401, '{"ok":false,"error":"g4 No autorizado"}', now() - interval '8 minutes'), (200, '{}', now() - interval '3 minutes');
      create or replace function public.cfx_mp_on() returns boolean language sql as 'select true';
      create or replace function public.cfx_mp_confirmar(p_id uuid) returns text language plpgsql as $$ begin perform 1 / 0; return ''; end $$;`);
    const col = await q(`select column_name c from information_schema.columns where table_schema = 'public' and table_name = 'cfx_pagos'`); if (!col.length) throw new Error('sin cfx_pagos');
    await q(`insert into auth.users (id, email) values ('00000000-0000-4000-8000-0000000000a4', 'g4@x.cl') on conflict do nothing`);
    await q(`insert into cfx_pagos (cuenta, email, nombre, rol, periodo, monto, medio) values ('00000000-0000-4000-8000-0000000000a4', 'g4@x.cl', 'G4', 'negocio', 'mensual', 1000, 'mp')`);
    await prender(false); await q('select public.cfx_mp_revisar_pendientes()'); await q('select public.cfx_error_tareas()'); const apagado = (await filas()).length;
    await prender(true); await q('select public.cfx_mp_revisar_pendientes()'); await q('select public.cfx_error_tareas()'); await q('select public.cfx_error_tareas()');
    const l = await filas(), de = (x) => l.find((r) => (r.mensaje + r.donde).includes(x)) || {}, a = de('cfx-mp'), b = de('deadlock'), c = de('g4 No autorizado'), d = de('cfx_mp_revisar_pendientes · ') .id ? de('cfx_mp_revisar_pendientes · ') : l.find((r) => r.donde === 'base cfx_mp_revisar_pendientes') || {};
    const prog = await q(`select 1 from cron.job where jobname = 'cfx-errores'`);
    ok(apagado === 0 && l.length === 4 && a.categoria === 'base_vieja' && a.dinero && a.gravedad === 'grave' && a.veces === 1 && /line 3/.test(a.donde) && !JSON.stringify(l).includes('Ana Soto') &&
      b.gravedad === 'leve' && b.recuperados === 1 && c.categoria === 'permiso' && c.gravedad === 'media' && d.dinero && d.gravedad === 'grave' && d.categoria === 'datos' && prog.length === 1,
    'base: cron que falla (grave si es de pagos, leve si la vuelta siguiente resultó), función que no respondió y pago que falló en silencio; apagado, nada', { apagado, l: l.map((r) => [r.tipo, r.mensaje, r.donde, r.categoria, r.gravedad, r.dinero, r.veces, r.recuperados]) });
  };

  // 3) sw.js de las 6 apps: push que no se pudo mostrar con la app cerrada → directo a la base; con una página abierta → se lo pasa. Y en Estaciona de verdad: un archivo que falta al instalar y un error de programación que el catch tapaba.
  const telefono = async () => {
    const mal = [];
    for (const app of ['centromando', 'despegapyme', 'reservaki', 'bicitaller', 'billetera', 'Estacionamiento']) for (const abierta of [false, true]) {
      const oye = {}, idas = [], msgs = []; class ExtendableEvent { constructor(t, x) { this.type = t; Object.assign(this, x); this.p = []; } waitUntil(p) { this.p.push(Promise.resolve(p)); } }
      const cache = { match: async () => null, put: async () => {}, addAll: async () => {}, keys: async () => [] };
      const g = { ExtendableEvent, URL, Response, Request, console, setTimeout, location: new URL('https://x.cl/sw.js'), navigator: { onLine: true }, importScripts() {}, caches: { open: async () => cache, keys: async () => [], match: async () => null, delete: async () => true },
        fetch: async (u, o) => { idas.push([String(u), o && o.body]); return new Response('{}'); }, addEventListener: (t, fn) => { (oye[t] = oye[t] || []).push(fn); }, skipWaiting: async () => {},
        clients: { matchAll: async () => (abierta ? [{ postMessage: (m) => msgs.push(m) }] : []), claim: async () => {} }, registration: { scope: 'https://x.cl/', showNotification: async () => { throw new TypeError('g4 sin permiso'); } } };
      g.self = g; vm.runInNewContext(fs.readFileSync(path.join(R, app, 'sw.js'), 'utf8'), g);
      const e = new ExtendableEvent('push', { data: { json: () => ({ title: 't', ack: 'g', ackUrl: 'https://b.supabase.co/rest/v1/rpc/cfx_push_recibido', ackKey: 'k' }), text: () => '' } });
      (oye.push || []).forEach((fn) => fn(e)); await Promise.allSettled(e.p); await new Promise((s) => setTimeout(s, 20));
      const directo = idas.filter((x) => /cfx_error_lote$/.test(x[0]) && /g4 sin permiso/.test(x[1])).length, paso = msgs.filter((m) => m.cfxFalla && m.cfxFalla.m === 'g4 sin permiso').length;
      if (directo !== (abierta ? 0 : 1) || paso !== (abierta ? 1 : 0)) mal.push([app, abierta, directo, paso]);
    }
    await q('delete from cfx_errores');
    const t = await abrir(REPO, DB);
    // Servidor propio delante: a voz.js le responde 404 solo cuando lo pide el service worker al instalarse (cache: reload) o la revisión (HEAD).
    const falta = http.createServer((req, res) => {
      if (/\/js\/voz\.js/.test(req.url) && (req.method === 'HEAD' || req.headers['service-worker'] || !req.headers.referer || /sw\.js/.test(req.headers.referer))) { res.writeHead(404); return res.end(); }
      http.get(t.base + req.url, (r) => { res.writeHead(r.statusCode, r.headers); r.pipe(res); });
    });
    await new Promise((s) => falta.listen(0, s)); const b = 'http://localhost:' + falta.address().port;
    const ctx = await t.browser.newContext({ viewport: { width: 320, height: 640 }, serviceWorkers: 'allow' }); await t.sim.conectar(ctx);
    await ctx.addInitScript(() => { window.CFX_ERRORES_LOCAL = true; window.CFX_SIN_HOLA = true; window.CFX_SIN_OBLIGAR = true; localStorage.setItem('cfx-err-on', '1'); });
    const p = await ctx.newPage(); await p.goto(b + '/index.html'); await p.waitForTimeout(3000);
    const amable = await p.evaluate(() => { const { CFX_ERRORES: E } = window; const n = E.pendientes().length;
      E.falla(new Error('Ya existe esa patente'), 'x'); E.falla(new TypeError('Failed to fetch'), 'x'); const antes = E.pendientes().length;
      try { null.g4; } catch (e) { E.falla(e, 'app'); } try { JSON.parse('Ana Soto debe'); } catch (e) { E.falla(e, 'app'); } return antes - n; });
    let l = []; for (let i = 0; i < 80 && !(l.some((x) => /voz\.js/.test(x.mensaje)) && l.some((x) => /g4/.test(x.mensaje))); i++) { await new Promise((s) => setTimeout(s, 250)); l = await filas(); }
    ok(!mal.length && amable === 0 && l.some((x) => x.tipo === 'recurso' && /no se pudo guardar.*js\/voz\.js \(404\)/.test(x.mensaje) && /sw\.js/.test(x.donde)) && l.some((x) => x.tipo === 'js' && /g4/.test(x.mensaje) && /^app\n/.test(x.donde)) && !JSON.stringify(l).includes('Ana Soto'),
      'teléfono: fallas del service worker en las 6 apps y errores que un catch tapaba; los avisos normales no se anotan', { mal, amable, l: l.map((x) => [x.tipo, x.mensaje, x.donde]) });
    await ctx.close(); falta.close(); await t.cerrar();
  };
  for (const [n, fn] of [['edge', edge], ['base', base], ['telefono', telefono]]) try { await fn(); } catch (e) { ok(false, n + ' se cortó: ' + (e.stack || e.message)); }
  await pool.end(); console.log(f ? '✗ ' + f + ' fallaron' : '✓ TODO OK'); process.exit(f ? 1 : 0);
})();
