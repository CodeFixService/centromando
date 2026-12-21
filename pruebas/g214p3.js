// G214 parte 3 · 🛟 RECUPERAR en Estaciona (app piloto): la app se arregla sola o deja una salida, sin repetir dinero ni recargar sin fin.
//   FALLA con lo viejo (nada se repite, nada se recarga y no hay mensaje).   Uso: node g214p3.js
const { execSync } = require('child_process');
const { Pool } = require('pg');
const { abrir } = require('./h');
const REPO = '/home/user/Estacionamiento', DB = 'g214p3';
let f = 0; const ok = (c, m, x) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) { f++; console.log('  ' + JSON.stringify(x)); } };
(async () => {
  execSync(__dirname + '/base.sh ' + REPO + ' ' + DB, { stdio: 'ignore' });
  const pool = new Pool({ host: process.env.PGHOST || '/var/tmp/pgb', port: +(process.env.PGPORT || 54329), user: 'postgres', database: DB, max: 3 });
  const q = async (s, a) => (await pool.query(s, a)).rows;
  await q(`insert into cfx_config values ('errores', '{"activo":true}') on conflict (clave) do update set valor = excluded.valor`);
  const t = await abrir(REPO, DB), CORS = { 'access-control-allow-origin': '*' };
  await t.sim.crearUsuario('b@x.cl', 'clave123'); await t.sim.su("update public.perfiles set acepto_terminos = now(), verificado = true, nombre = 'Beto'");
  const hasta = async (fn, ms) => { const h = Date.now(); let r; while (Date.now() - h < ms) { r = await fn(); if (r) return r; await new Promise((s) => setTimeout(s, 250)); } return r; };
  const fila = (como, extra) => hasta(async () => (await q('select tipo, mensaje, veces, recuperados from cfx_errores where mensaje like $1 or donde like $1', [como])).find(extra || (() => true)), 25000);
  // Un teléfono con el capturador ya prendido; cuenta cuántas veces abre la página.
  const telefono = async (prendido = true) => {
    const { ctx, page } = await t.nuevo(); await page.close();
    await ctx.addInitScript((on) => { window.CFX_ERRORES_LOCAL = true; if (on) localStorage.setItem('cfx-err-on', '1'); }, prendido);
    const p = await ctx.newPage(); p.veces = 0; p.on('domcontentloaded', () => { p.veces++; });
    return { ctx, p };
  };
  try {
    // 1) Consultas: la lectura se repite y resulta; la sesión vencida se renueva; el dinero va UNA vez y avisa; un error de código no se repite.
    const consultas = async () => {
      const { ctx, p } = await telefono(), n = {};
      await p.goto(t.base + '/index.html'); await p.waitForTimeout(3000);
      const falla = (fn, veces, st, body) => ctx.route('**/rest/v1/rpc/' + fn, (r) => { if (r.request().method() === 'OPTIONS') return r.fallback(); n[fn] = (n[fn] || 0) + 1; return n[fn] <= veces ? r.fulfill({ status: st, headers: CORS, contentType: 'application/json', body: body || '' }) : r.fallback(); });
      await p.evaluate(async () => { await Api.ingresar('b@x.cl', 'clave123'); await Api.refrescar(); });
      await falla('mis_patentes', 2, 503); await falla('mis_favoritos', 1, 401, '{"code":"PGRST303","message":"JWT expired"}');
      await falla('cerrar_arriendo', 9, 504); await falla('frecuentes', 9, 500, '{"code":"22012","message":"division by zero"}');
      const r = await p.evaluate(async () => {
        const antes = JSON.parse(localStorage.getItem('est-auth')).refresh_token, va = async (f, x) => { const { error } = await Api.sb.rpc(f, x || {}); return error ? 'error' : 'ok'; };
        const o = { lee: await va('mis_patentes'), sesion: await va('mis_favoritos'), codigo: await va('frecuentes'), plata: await va('cerrar_arriendo', { p_id: '00000000-0000-4000-8000-000000000000', p_accion: 'cancelar' }) };
        await new Promise((s) => setTimeout(s, 800)); const b = document.getElementById('cfxRec');
        o.aviso = !!b && /Revisa antes/.test(b.textContent) && b.getBoundingClientRect().right <= innerWidth; o.huboSesion = !!antes; return o;
      });
      const a = await fila('%rpc/mis_patentes%'), b = await fila('%rpc/cerrar_arriendo%'), c = await fila('%rpc/mis_favoritos%');
      ok(r.lee === 'ok' && n.mis_patentes === 3 && a && a.veces === 1 && a.recuperados === 1 && r.sesion === 'ok' && n.mis_favoritos === 2 && c && c.recuperados === 1 &&
        r.plata === 'error' && n.cerrar_arriendo === 1 && r.aviso && b && b.recuperados === 0 && r.codigo === 'error' && n.frecuentes === 1,
      'consultas: la lectura se repite y resulta, la sesión se renueva, el dinero nunca se repite (avisa que revise)', { r, n, a, b, c });
      await ctx.close();
    };

    // 2) Archivo que no carga: 1 recarga limpia y queda bien, sin tocar 'cfx-offline' · roto de verdad: 1 sola recarga y "Reintentar" · apagado: nada · con algo escrito no se recarga.
    const archivos = async () => {
      const caso = async (veces, prendido) => {
        const { ctx, p } = await telefono(prendido); let n = 0;
        await ctx.route('**/js/voz.js*', (r) => (++n <= veces ? r.abort() : r.fallback()));
        await ctx.addInitScript(() => { if (sessionStorage.getItem('sembrado')) return; sessionStorage.setItem('sembrado', '1'); localStorage.setItem('mio', 'sigue'); caches.open('estaciona-vieja').then((c) => c.put('/x', new Response('x')));
          const r = indexedDB.open('cfx-offline', 1); r.onupgradeneeded = () => { r.result.createObjectStore('ops', { keyPath: 'op_id' }).put({ op_id: 'z', rpc: 'x', estado: 'error', creado: 1 }); r.result.createObjectStore('lecturas', { keyPath: 'k' }); }; });
        await p.goto(t.base + '/index.html').catch(() => {}); await p.waitForTimeout(7000);
        const r = await p.evaluate(async () => ({ aviso: (document.getElementById('cfxRec') || {}).textContent || '', mio: localStorage.getItem('mio'), vieja: (await caches.keys()).includes('estaciona-vieja'), cola: window.CFX_COLA ? (await CFX_COLA.pendientes()).length : -1 }));
        r.abrio = p.veces; await ctx.close(); return r;
      };
      const [una, siempre, apagado] = await Promise.all([caso(1, true), caso(99, true), caso(1, false)]);
      const a = await fila('No cargó%voz.js', (x) => x.recuperados > 0);
      const { ctx, p } = await telefono(); await p.goto(t.base + '/index.html'); await p.waitForTimeout(2500);
      const escrito = await p.evaluate(async () => { document.getElementById('btnEntrar').click(); await new Promise((s) => setTimeout(s, 300)); const x = document.querySelector('#rNombre'); x.value = 'Camila'; x.dispatchEvent(new Event('input', { bubbles: true }));
        document.getElementById('mapaVista').remove(); document.querySelector('main').innerHTML = '<div class="spin"></div>'; document.querySelector('main').hidden = false; window.dispatchEvent(new ErrorEvent('error', { message: 'g214 parte', filename: 'x.js' }));
        for (let i = 0; i < 72 && !/Esta parte no cargó/.test(document.body.innerText); i++) await new Promise((s) => setTimeout(s, 250)); return { nombre: x.isConnected && x.value, boton: /Esta parte no cargó/.test(document.body.innerText) }; });
      const quieto = p.veces === 1; await ctx.close();
      ok(una.abrio === 2 && !una.aviso && una.mio === 'sigue' && !una.vieja && una.cola === 1 && a && siempre.abrio === 2 && /Reintentar/.test(siempre.aviso) && apagado.abrio === 1 && !apagado.aviso && quieto && escrito.nombre === 'Camila' && escrito.boton,
        'archivo o parte caída: 1 sola recarga limpia, la bandeja sin internet y lo que se está escribiendo no se pierden; si no, "Reintentar"', { una, siempre, apagado, a, quieto, escrito });
    };

    // 3) En blanco: si se puede, vuelve sola; si no, 1 recarga y mensaje con "Reintentar" que sí arregla.
    const blanco = async () => {
      const { ctx, p } = await telefono();
      await ctx.addInitScript(() => { if (localStorage.getItem('romper')) new MutationObserver(() => { if (localStorage.getItem('romper') && document.body && document.body.firstChild) document.body.innerHTML = ''; }).observe(document, { childList: true, subtree: true }); });
      await p.goto(t.base + '/index.html'); await p.waitForTimeout(2500);
      await p.evaluate(() => { localStorage.setItem('romper', '1'); location.reload(); });
      const sale = await p.waitForSelector('#cfxRecP button', { timeout: 40000 }).then(() => true, () => false), abrio = p.veces;
      if (process.env.FOTO) await p.screenshot({ path: __dirname + '/capturas/g214p3-blanco.png' });
      await p.waitForTimeout(3000); const quieta = p.veces === abrio; // ya no recarga sola
      await p.evaluate(() => localStorage.removeItem('romper')); if (sale) await p.click('#cfxRecP button');
      const volvio = await hasta(() => p.evaluate(() => !document.getElementById('cfxRecP') && !!document.querySelector('#nav')).catch(() => false), 9000);
      const a = await fila('La página quedó en blanco');
      ok(sale && abrio === 3 && quieta && volvio && a, 'en blanco: 1 sola recarga, mensaje con "Reintentar" y al tocarlo vuelve', { sale, abrio, quieta, volvio, a });
      await ctx.close();
    };
    await Promise.all([consultas(), archivos(), blanco()]); // cada una en sus propios teléfonos
  } catch (e) { ok(false, 'se cortó: ' + e.message); }
  await t.cerrar(); await pool.end(); console.log(f ? '✗ ' + f + ' fallaron' : '✓ TODO OK'); process.exit(f ? 1 : 0);
})();
