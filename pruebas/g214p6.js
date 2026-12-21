// G214 parte 6 · 🛟 TODO JUNTO en Estaciona (app piloto), como lo va a probar Josué: interruptor, muchos errores a la vez y el service worker DE VERDAD.
//   FALLA con lo viejo (no hay interruptor, nada se clasifica y la copia dañada deja la app coja).   Uso: node g214p6.js
const { execSync, exec } = require('child_process');
const { Pool } = require('pg');
const { abrir } = require('./h');
const REPO = '/home/user/Estacionamiento', DB = 'g214p6';
const OTRAS = ['centromando', 'despegapyme', 'reservaki', 'bicitaller', 'billetera'];
let f = 0; const ok = (c, m, x) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) { f++; console.log('  ' + JSON.stringify(x)); } };
const base = (db) => { const pool = new Pool({ host: process.env.PGHOST || '/var/tmp/pgb', port: +(process.env.PGPORT || 54329), user: 'postgres', database: db, max: 2 }); return { pool, q: async (s, a) => (await pool.query(s, a)).rows }; };
const crear = (repo, db) => new Promise((si, no) => exec(__dirname + '/base.sh ' + repo + ' ' + db, (e) => (e ? no(e) : si())));
const duerme = (ms) => new Promise((s) => setTimeout(s, ms));
const hasta = async (fn, ms) => { const h = Date.now(); let r; while (Date.now() - h < ms) { r = await fn(); if (r) return r; await duerme(250); } return r; };

(async () => {
  await Promise.all([crear(REPO, DB), ...OTRAS.map((r) => crear('/home/user/' + r, DB + r))]);
  const { pool, q } = base(DB), t = await abrir(REPO, DB), CORS = { 'access-control-allow-origin': '*' };
  try {
    // 1) Interruptor: las 6 llegan apagadas; solo un administrador lo mueve; apagado no guarda nada y prendido sí.
    const llegan = []; for (const r of OTRAS) { const b = base(DB + r); llegan.push((await b.q('select public.cfx_error_conf() c'))[0].c.activo); await b.pool.end(); }
    llegan.push((await q('select public.cfx_error_conf() c'))[0].c.activo);
    await t.sim.crearUsuario('jefe@x.cl', 'clave123'); await t.sim.crearUsuario('b@x.cl', 'clave123');
    await t.sim.su("update public.perfiles set acepto_terminos = now(), verificado = true, nombre = 'Beto'");
    await t.sim.su("update public.perfiles set es_admin = true where id = (select id from auth.users where email = 'jefe@x.cl')");
    const mover = async (correo, v) => { const c = await pool.connect(); try {
      const { rows: [u] } = await c.query('select id from auth.users where email = $1', [correo]);
      await c.query('begin'); await c.query("select set_config('request.jwt.claims', $1, true), set_config('request.jwt.claim.sub', $2, true)", [JSON.stringify({ sub: u.id, email: correo, role: 'authenticated' }), u.id]);
      await c.query('set local role authenticated'); const { rows: [r] } = await c.query('select public.cfx_error_interruptor($1) r', [v]); await c.query('commit'); return r.r;
    } catch (e) { await c.query('rollback'); return 'no'; } finally { c.release(); } };
    const manda = async (m) => (await q('select public.cfx_error_lote($1) n', [JSON.stringify([{ t: 'js', m, d: 'a.js:1', y: 'telefono1001' }])]))[0].n;
    const cuenta = async (m) => (await q('select count(*)::int n from cfx_errores where mensaje = $1', [m]))[0].n;
    const ajeno = await mover('b@x.cl', true), off = (await manda('g6 apagado'), await cuenta('g6 apagado')), on = await mover('jefe@x.cl', true), con = (await manda('g6 prendido'), await cuenta('g6 prendido'));
    await mover('jefe@x.cl', false); await manda('g6 otra vez'); const vuelve = await cuenta('g6 otra vez'); await mover('jefe@x.cl', true);
    ok(llegan.length === 6 && llegan.every((x) => x === false) && ajeno === 'no' && off === 0 && on === true && con === 1 && vuelve === 0,
      'interruptor: las 6 apps llegan apagadas, solo un administrador lo mueve, apagado no guarda nada', { llegan, ajeno, off, on, con, vuelve });
    await q('delete from cfx_errores');

    const telefono = async (sw) => {
      const ctx = await t.browser.newContext({ viewport: { width: 320, height: 640 }, serviceWorkers: sw ? 'allow' : 'block', locale: 'es-CL', timezoneId: 'America/Santiago' }); await t.sim.conectar(ctx);
      await ctx.addInitScript(() => { window.CFX_ERRORES_LOCAL = true; window.CFX_SIN_HOLA = true; window.CFX_SIN_OBLIGAR = true; });
      const p = await ctx.newPage(); p.veces = 0; p.on('domcontentloaded', () => { p.veces++; }); return { ctx, p };
    };

    // 2) Todo al mismo tiempo, con la sesión abierta: cada cosa queda 1 vez y bien clasificada, el dinero va UNA vez y la app sigue andando.
    const junto = async () => {
      const { ctx, p } = await telefono(false), n = {};
      await p.goto(t.base + '/index.html'); await hasta(() => p.evaluate(() => window.CFX_ERRORES && CFX_ERRORES.activo()), 10000);
      await p.evaluate(async () => { await Api.ingresar('b@x.cl', 'clave123'); await Api.refrescar(); });
      const url = await p.evaluate(() => window.EST_CONFIG.SUPABASE_URL);
      const falla = (ruta, k, veces, st, body) => ctx.route(ruta, (r) => { if (r.request().method() === 'OPTIONS') return r.fallback(); n[k] = (n[k] || 0) + 1; return n[k] <= veces ? r.fulfill({ status: st, headers: CORS, contentType: 'application/json', body: body || '{}' }) : r.fallback(); });
      await falla('**/rest/v1/rpc/mis_patentes', 'lee', 2, 503); await falla('**/rest/v1/rpc/mis_favoritos', 'sesion', 1, 401, '{"code":"PGRST303","message":"JWT expired"}');
      await falla('**/rest/v1/rpc/cerrar_arriendo', 'plata', 9, 504); await falla(url + '/functions/v1/g6', 'edge', 9, 500, '{"error":"g6 se cayó"}');
      const r = await p.evaluate(async (u) => {
        for (let i = 0; i < 3; i++) setTimeout(() => { throw new Error('g6 js de ana@correo.cl'); }, i * 20);
        Promise.reject(new Error('g6 promesa'));
        const va = async (f, x) => { const { error } = await Api.sb.rpc(f, x || {}); return error ? 'error' : 'ok'; };
        const [lee, sesion, plata] = await Promise.all([va('mis_patentes'), va('mis_favoritos'), va('cerrar_arriendo', { p_id: '00000000-0000-4000-8000-000000000000', p_accion: 'cancelar' }), fetch(u + '/functions/v1/g6', { method: 'POST', body: '{}' })]);
        return { lee, sesion, plata };
      }, url);
      const filas = () => q("select tipo, gravedad, dinero, veces, recuperados, mensaje, donde from cfx_errores where mensaje like '%g6 %' or donde ~ 'mis_patentes|mis_favoritos|cerrar_arriendo|v1/g6|functions/g6|función g6|funcion/g6' order by id");
      const l = await hasta(async () => { const x = await filas(); return x.length >= 6 && x; }, 30000) || await filas();
      const uno = (re) => { const x = l.filter((e) => re.test(e.mensaje + ' ' + e.donde)); return x.length === 1 ? x[0] : {}; };
      const js = uno(/g6 js/), pr = uno(/g6 promesa/), le = uno(/mis_patentes/), se = uno(/mis_favoritos/), pl = uno(/cerrar_arriendo/);
      // Sigue andando: se recorren las pestañas de abajo y ninguna queda vacía; una sola carga de página.
      const nav = await p.evaluate(async () => { const v = []; for (const b of document.querySelectorAll('#nav a, #nav button')) { if (!b.offsetWidth) continue; b.click(); await new Promise((s) => setTimeout(s, 500)); v.push(document.body.innerText.trim().length); document.querySelectorAll('dialog[open]').forEach((d) => d.close()); } return v; });
      // Un botón que falla y vacía la pantalla, sin cambiar de página: 1 recarga limpia y vuelve.
      const antes = p.veces; await p.evaluate(() => { setTimeout(() => { document.body.innerHTML = ''; throw new Error('g6 vacía'); }, 0); });
      await duerme(1000); const volvio = await hasta(() => p.evaluate(() => !!document.querySelector('#nav') && document.body.innerText.trim().length > 20).catch(() => false), 25000);
      const bl = await hasta(async () => (await q("select gravedad, recuperados from cfx_errores where tipo = 'blanco'"))[0], 15000);
      const otra = p.veces - antes;  // se cuenta al final: '#nav' se ve antes de que termine de cargar la página (G213: fallaba a ratos)
      return { bien: volvio && otra === 1 && bl && bl.recuperados === 1 && r.lee === 'ok' && n.lee === 3 && r.sesion === 'ok' && n.sesion === 2 && r.plata === 'error' && n.plata === 1 && js.veces === 3 && js.gravedad && pr.veces === 1 && le.gravedad === 'leve' && le.recuperados === 1 && se.recuperados === 1 &&
        pl.dinero === true && pl.gravedad === 'grave' && l.some((e) => e.tipo === 'funcion') && !/ana@/.test(JSON.stringify(l)) && nav.length > 2 && nav.every((x) => x > 20) && antes === 1, ver: { r, n, nav, antes, volvio, otra, bl, l }, ctx };
    };

    //    (El teléfono sabe que está prendido desde la primera apertura: por eso se espera 'cfx-err-on' antes de dañar la copia.)
    // 3) Service worker de verdad con la copia guardada de un archivo dañada: 1 recarga, queda bien y no se pierden la sesión, las fotos ni la bandeja sin internet.
    const copia = async () => {
      const { ctx, p } = await telefono(true);
      await p.goto(t.base + '/index.html');
      const lista = await hasta(() => p.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); return !!(r && r.active) && !!navigator.serviceWorker.controller && localStorage.getItem('cfx-err-on') === '1' && document.readyState === 'complete'; }).catch(() => false), 20000);
      await p.evaluate(async () => { await Api.ingresar('b@x.cl', 'clave123');
        const app = (await caches.keys()).find((k) => /^est-\d/.test(k)), c = await caches.open(app), u = (await c.keys()).find((r) => /\/js\/voz\.js/.test(r.url));
        await c.put(u, new Response('', { status: 404 })); await (await caches.open('est-fotos')).put('/foto-1', new Response('x'));
        await new Promise((s, e) => { const r = indexedDB.open('cfx-offline', 1); r.onupgradeneeded = () => { r.result.createObjectStore('ops', { keyPath: 'op_id' }); r.result.createObjectStore('lecturas', { keyPath: 'k' }); };
          r.onerror = e; r.onsuccess = () => { const x = r.result.transaction('ops', 'readwrite'); x.objectStore('ops').put({ op_id: 'g6', rpc: 'x', estado: 'error', creado: 1 }); x.oncomplete = () => { r.result.close(); s(); }; }; }); });
      const antes = p.veces; await p.reload();
      const volvio = await hasta(() => p.evaluate(() => !!window.CodeFixVoz && document.readyState === 'complete').catch(() => false), 20000); await p.waitForTimeout(2500);
      const v = await p.evaluate(async () => ({ aviso: !!document.getElementById('cfxRec') || !!document.getElementById('cfxRecP'), fotos: (await caches.keys()).includes('est-fotos'), sesion: !!localStorage.getItem('est-auth'), cola: window.CFX_COLA ? (await CFX_COLA.pendientes()).length : -1 }));
      const abrio = p.veces - antes, fila = await hasta(async () => (await q("select tipo, gravedad, veces, recuperados from cfx_errores where mensaje like 'No cargó%voz.js' or donde like '%voz.js%'"))[0], 20000);
      await ctx.close();
      ok(lista && volvio && abrio === 2 && !v.aviso && v.fotos && v.sesion && v.cola === 1 && fila && fila.recuperados === 1 && fila.gravedad !== 'grave',
        'service worker de verdad con un archivo dañado en la copia: 1 recarga limpia y queda bien, sin perder sesión, fotos ni la bandeja sin internet', { lista, volvio, abrio, v, fila });
    };
    const [j] = await Promise.all([junto(), copia()]);
    ok(j.bien, 'todo junto: cada error 1 vez y bien clasificado, lecturas y sesión se arreglan solas, el dinero va UNA vez, la app sigue andando y una pantalla vaciada por un botón vuelve sola', j.ver);
    await j.ctx.close();
  } catch (e) { ok(false, 'se cortó: ' + (e.stack || e.message)); }
  await t.cerrar(); await pool.end(); console.log(f ? '✗ ' + f + ' fallaron' : '✓ TODO OK'); process.exit(f ? 1 : 0);
})();
