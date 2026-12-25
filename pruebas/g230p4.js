// G230 parte 4 · 🚀 CM → Lanzar en 3 pasos. FALLA con lo viejo (sin pasos, sin precio ni fecha, una app a la vez). Uso: node g230p4.js
//   1) 320 px en oscuro: solo salen los apagados, buscador, precio y fecha con el normal tachado, errores claros, resumen y lanzar / programar;
//   2) varias apps con el resultado de cada una y 🔁 solo la que falló; en lanzamiento: ✕ cancelar, terminar el precio, métricas; base vieja sin precio;
//   3) base (Despega): terminar el precio deja el módulo prendido a precio normal; lanzar, programar y ✕ cancelar con lo mismo que manda la pantalla.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { execSync } = require('child_process'), CM = path.join(__dirname, '..');
let fallas = 0; const ok = (c, m) => { if (!c) fallas++; console.log((c ? '✓ ' : '✗ ') + m); };
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 320, height: 760 }, colorScheme: 'dark', deviceScaleFactor: 2, timezoneId: 'America/Santiago' }), er = []; p.on('pageerror', (e) => er.push(String(e))); p.setDefaultTimeout(5000);
  const css = (fs.readFileSync(CM + '/admin/index.html', 'utf8').match(/<link[^>]+rel="stylesheet"[^>]*>/g) || []).map((l) => /href="([^"?]+)/.exec(l)[1]).filter((h) => !/^http/.test(h));
  await p.setContent('<html class="cfx-oscuro" data-tema="oscuro"><body><main id="z"></main></body></html>');
  for (const h of css) await p.addStyleTag({ content: fs.readFileSync(path.join(CM, 'admin', h), 'utf8') });
  await p.addScriptTag({ path: CM + '/shared/iconos.js' });
  await p.evaluate(() => { const esc = (x) => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); window.CFX_ESC = esc; window.__dijo = []; window.App = { esc, toast(t) { __dijo.push('T ' + t); }, confirmar: async (t) => { __dijo.push(t); return true; }, modal() {} }; });
  await p.addScriptTag({ path: CM + '/admin/modulos.js' });
  await p.evaluate(() => {
    window.dia = (n) => new Date(Date.now() + n * 864e5).toLocaleDateString('en-CA', { timeZone: 'America/Santiago' }); const C = ['ventas', 'clientes', 'negocio'];
    const base = (con) => { const F = Array.from({ length: 40 }, (_, i) => ({ clave: 'm' + i, icono: '', nombre: '📦 Módulo número ' + i, detalle: 'Hace algo útil', estado: 'activo', prendido: i >= 20, lanzable: i < 20, cat: C[i % 3], lista: 1500, precio: 1500, oculto: false, origenes: {}, lanz: null }));
      Object.assign(F[1], { nombre: '💬 Atención por chat con un nombre largo', estado: 'espera', prendido: true, orden_lanzamiento: 1 });
      Object.assign(F[2], { nombre: '📅 Agenda', estado: 'espera', lanzar_el: new Date(Date.now() + 3 * 864e5).toISOString(), lanzamiento: { precio: 700, hasta: dia(20), antes: 'activo' } });
      Object.assign(F[30], { nombre: '🎁 Tarjetas', lanzado_at: new Date(Date.now() - 2 * 864e5).toISOString(), lanzamiento: { precio: 990, hasta: dia(5) }, lanz: { precio: 990, hasta: dia(5) } });
      Object.assign(F[31], { lanzado_at: new Date(Date.now() - 40 * 864e5).toISOString() });
      return { on: true, registro: 1, config: {}, lanzamientos: { con, gancho: true, metricas: { lista: [{ modulo: 'm30', vigente: true, dias: 2, vieron: 12, vistas: 20, clics: 5, no_mas: 1, pruebas_7: 2, pruebas_30: 2, compras_7: 3, compras_30: 3, compras_popup: 2 }], avisos: [] } }, categorias: C.map((k, i) => ({ k, fabrica: k, nombre: ['Ventas', 'Clientes', 'Mi negocio'][i], emoji: ['🛒', '👥', '🏪'][i] })), fichas: F }; };
    window.P = []; window.falla = { bici: 1 };
    const haz = (id, D) => async (f, a) => { if (f !== 'cfx_modulos_cm') P.push([id, f, a]); const x = a && D.fichas.find((y) => y.clave === a.p_clave);
      if (falla[id] && f === 'cfx_modulo_lanzar_con') { falla[id]--; throw new Error('Sin conexión'); }
      if (f === 'cfx_modulo_lanzar_con') { const l = { precio: a.p.precio, hasta: a.p.hasta }; Object.assign(x, a.p.cuando ? { estado: 'espera', lanzar_el: a.p.cuando, lanzamiento: l } : { estado: 'activo', prendido: true, lanzable: false, lanzado_at: new Date().toISOString(), lanzamiento: l, lanz: l }); }
      if (f === 'cfx_modulo_programar') Object.assign(x, { estado: 'activo', lanzar_el: null, lanzamiento: null }); if (f === 'cfx_modulo_ficha_guardar') Object.assign(x, { lanzamiento: null, lanz: null }); if (f === 'cfx_modulo_lanzar') Object.assign(x, { estado: 'activo', prendido: true });
      return D; };
    const otra = (id, nombre, con, t) => { const D = base(con); if (t) t(D); return { id, nombre, rpc: haz(id, D) }; };
    const OT = [otra('res', 'Reservaki', true), otra('bici', 'BiciTaller', true), otra('bil', 'Billetera', false), otra('est', 'Estaciona', true, (D) => { D.fichas[5].lanzable = false; })];
    window.monta = (con) => ModulosCM.render(document.getElementById('z'), { nombre: 'Despega', rpc: haz('des', base(con)), otras: () => OT }); monta(true);
  });
  const foto = async (n) => { await p.waitForTimeout(350); fs.mkdirSync(__dirname + '/capturas', { recursive: true }); await p.screenshot({ path: __dirname + '/capturas/g230p4-' + n + '.png', fullPage: true }); };
  const txt = () => p.evaluate(() => document.querySelector('#mCuerpo').innerText), ancho = []; const mide = async () => ancho.push(await p.evaluate(() => document.documentElement.scrollWidth));
  const saca = () => p.evaluate(() => ({ p: P.splice(0), d: __dijo.splice(0) })), err = () => p.innerText('#lzE');
  await p.click('[data-t=lanzar]'); await foto('1'); await mide(); const e1 = await p.$$eval('#lzL [data-el]', (L) => L.map((x) => x.dataset.el)); await p.click('#lzTodos'); const e2 = await p.$$eval('#lzL [data-el]', (L) => L.length);
  await p.fill('#lzBus', 'ATENCION'); const e3 = await p.$$eval('#lzL [data-el]', (L) => L.map((x) => x.dataset.el).join()); await p.click('#lzL [data-el=m1]');
  await p.click('#lzS'); const m1 = await err(); await p.fill('#lzP', '1500'); await p.click('#lzS'); const m2 = await err(); await p.fill('#lzP', '990'); await p.click('[data-d="15"]'); await p.selectOption('#lzC', 'ventas'); const v = await p.innerText('#lzV'); await foto('2'); await mide(); await p.click('#lzS');
  await foto('3'); await mide(); const r3 = await txt(); await p.click('#lzOk'); await p.waitForTimeout(150); const L1 = await saca(), t1 = await txt();
  await p.click('#lzL [data-el=m3]'); await p.fill('#lzP', '800'); await p.click('#lzS'); await p.click('[data-pr="1"]');
  await p.fill('#lzF', await p.evaluate(() => dia(9) + 'T10:00')); await p.click('#lzOk'); const m3 = await err(); const cu = await p.evaluate(() => dia(4) + 'T10:30'); await p.fill('#lzF', cu); await foto('3prog'); await mide(); await p.click('#lzOk'); await p.waitForTimeout(150); const L2 = await saca();
  const d15 = await p.evaluate(() => dia(15)), a1 = L1.p[0] || [], a2 = L2.p[0] || [];
  ok(e1.length === 8 && e1[0] === 'm1' && e2 === 19 && e3 === 'm1' && /Escribe/.test(m1) && /menos que el normal/.test(m2) && /1\.500.*990.*34 %/s.test(v) && /1\.500.*990/s.test(r3) && /Ventas/.test(r3) && L1.p.length === 1 && a1[1] === 'cfx_modulo_lanzar_con' && a1[2].p.precio === 990 && a1[2].p.hasta === d15 && a1[2].p.categoria === 'ventas' && a1[2].p.cuando === ''
    && /Atención[\s\S]*quedan 15 días/.test(t1) && /ya terminó el precio/.test(m3) && a2[2] && a2[2].p.categoria === '' && new Date(a2[2].p.cuando).getTime() === await p.evaluate((x) => new Date(x).getTime(), cu) && ancho.every((x) => x <= 320) && !er.length, '1) 3 pasos ' + JSON.stringify({ e1: e1.length, e2, e3, m1, m2, m3, v, L1, L2, ancho, er }));

  // 2) varias apps · en lanzamiento · base vieja
  await p.click('#lzL [data-el=m5]'); await p.fill('#lzP', '500'); await p.click('#lzS'); await p.click('#lzO'); await p.waitForSelector('[data-app=res]'); const ap = await p.$$eval('[data-app]', (L) => L.map((x) => x.dataset.app + (x.disabled ? ':' + x.parentNode.querySelector('.sub').textContent : '')).join('|'));
  await p.check('[data-app=res]'); await p.check('[data-app=bici]'); await foto('apps'); await mide(); const bo = await p.innerText('#lzOk'); await p.click('#lzOk'); await p.waitForSelector('#lzRe'); await foto('res'); await mide(); const R1 = await p.innerText('#lzR'), q1 = (await saca()).p.map((x) => x[0]).join(); await p.click('#lzRe'); await p.waitForSelector('#lzRe', { state: 'detached' }); const R2 = await txt(), q2 = (await saca()).p.map((x) => x[0]).join(); await p.click('#lzFin');
  await foto('marcha'); const met = (await txt()).match(/12 vieron[\s\S]*5 tocaron[\s\S]*3\s+compraron/); await p.click('[data-px=m2]'); await p.waitForTimeout(100); await p.click('[data-fin=m30]'); await p.waitForTimeout(100); const L3 = await saca(), t3 = await p.$$eval('[data-px=m2],[data-fin=m30]', (L) => L.length);
  await p.evaluate(() => monta(false)); await p.waitForSelector('#lzL'); const vj = await p.$$eval('#lzL [data-el]', (L) => L.map((x) => x.dataset.el).join()); await p.click('#lzL [data-el=m1]'); const sinP = !(await p.$('#lzP')); await p.click('#lzS'); await p.click('#lzOk'); await p.waitForTimeout(100); const L4 = await saca();
  await p.evaluate(() => { window.CM_SOCIO = true; monta(true); }); await p.waitForTimeout(100); const soc = await p.evaluate(() => document.querySelectorAll('#mCuerpo button').length); await b.close();
  ok(ap === 'res|bici|bil:falta actualizar su base|est:ya está prendido' && /en 3 apps/.test(bo) && q1 === 'des,res,bici' && /BiciTaller\s+Sin conexión/.test(R1) && q2 === 'bici' && /en 3 de 3 apps/.test(R2) && met && L3.p.map((x) => x[1]).join() === 'cfx_modulo_programar,cfx_modulo_ficha_guardar' && L3.p[1][2].p.lanzamiento === null && /conserva/.test(L3.d.join()) && t3 === 0 && vj === 'm1' && sinP && L4.p.length === 1 && L4.p[0][1] === 'cfx_modulo_lanzar' && soc === 0 && ancho.every((x) => x <= 320) && !er.length,
    '2) varias apps ' + JSON.stringify({ ap, bo, q1, R1, q2, met: !!met, L3: L3.p, t3, vj, sinP, L4: L4.p, soc, ancho, er }));

  // 3) base
  const DB = 'g230p4', PSQL = 'psql -h ' + (process.env.PGHOST || '/var/tmp/pgb') + ' -p ' + (process.env.PGPORT || 54329) + ' -U postgres -tA -v ON_ERROR_STOP=1 -q -d ' + DB;
  const q = (x) => { try { return execSync(PSQL, { input: x, stdio: ['pipe', 'pipe', 'pipe'] }).toString().trim().split('\n').pop() || ''; } catch (e) { return 'ERR ' + String(e.stderr || e.message).slice(0, 300); } };
  execSync(__dirname + '/base.sh /home/user/Aplicaciones ' + DB, { stdio: 'ignore' });
  q('create or replace function public.cfx_es_admin() returns void language sql as $$ select $$');
  q(`update public.cfx_modulos_registro set prendido = false, estado = 'activo', oculto = false, gratis_todos = false, precio = 1000, precio_prox = null, lanzamiento = null, lanzar_el = null where clave = 'sellos'`); q(`update public.cfx_config set valor = '{}' where clave = 'modulos'`);
  const lee = (x) => q(`select concat_ws('/', x ->> 'lanzable', x ->> 'prendido', x ->> 'estado', coalesce(x #>> '{lanz,precio}', '-'), x ->> 'lista', x ->> 'lanzar_el' is not null) from jsonb_array_elements(${x} -> 'fichas') x where x ->> 'clave' = 'sellos'`);
  const con = (c) => `public.cfx_modulo_lanzar_con('sellos', '${JSON.stringify({ precio: 500, hasta: new Date(Date.now() + 9 * 864e5).toISOString().slice(0, 10), cuando: c, categoria: '' })}')`;
  const s = [lee('public.cfx_modulos_cm()'), lee(con(new Date(Date.now() + 2 * 864e5).toISOString())), lee(`public.cfx_modulo_programar('sellos', null)`), lee(con('')), lee(`public.cfx_modulo_ficha_guardar('sellos', '{"lanzamiento": null}')`)];
  ok(s.join(' ') === 'true/false/activo/-/1000/f true/false/espera/-/1000/t true/false/activo/-/1000/f false/true/activo/500/1000/f false/true/activo/-/1000/f', '3) base ' + JSON.stringify(s));
  console.log(fallas ? '✗ ' + fallas + ' falla(s)' : 'TODO OK'); process.exit(fallas ? 1 : 0);
})().catch((e) => { console.log('✗ ' + (e && e.stack || e)); process.exit(1); });
