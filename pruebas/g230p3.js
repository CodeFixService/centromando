// G230 parte 3 · 🧩 CM → Módulos simple. FALLA con lo viejo (9 pestañas, tarjetas largas, sin interruptor ni ⋯ Más). Uso: node g230p3.js
//   1) 200 módulos a 320 px en oscuro: 4 pestañas, filtros con su número, filas por categoría, buscador sin tildes; nada se sale;
//   2) interruptor (apagar, y lo ⏳ en espera se lanza), ficha con lo avanzado plegado que no reenvía lo que no se tocó, y ⋯ Más con todo;
//   3) base (Despega): cfx_modulos_cm().fichas[].lanz = el precio que rige (programado o vencido = null), y conserva "antes" al guardar.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { execSync } = require('child_process'), CM = path.join(__dirname, '..');
let fallas = 0; const ok = (c, m) => { if (!c) fallas++; console.log((c ? '✓ ' : '✗ ') + m); };
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 320, height: 760 }, colorScheme: 'dark', deviceScaleFactor: 2 }), er = []; p.on('pageerror', (e) => er.push(String(e)));
  const css = (fs.readFileSync(CM + '/admin/index.html', 'utf8').match(/<link[^>]+rel="stylesheet"[^>]*>/g) || []).map((l) => /href="([^"?]+)/.exec(l)[1]).filter((h) => !/^http/.test(h));
  await p.setContent('<html class="cfx-oscuro" data-tema="oscuro"><body><main id="z"></main></body></html>');
  for (const h of css) await p.addStyleTag({ content: fs.readFileSync(path.join(CM, 'admin', h), 'utf8') });
  await p.addScriptTag({ path: CM + '/shared/iconos.js' });
  await p.evaluate(() => { const esc = (x) => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); window.CFX_ESC = esc; window.__dijo = [];
    window.App = { esc, toast() {}, confirmar: async (t) => { __dijo.push(t); return true; }, modal(h) { const d = document.createElement('dialog'); d.innerHTML = h; document.body.appendChild(d); d.showModal(); d.querySelectorAll('[data-cerrar]').forEach((x) => { x.onclick = () => d.close(); }); return d; } }; });
  await p.addScriptTag({ path: CM + '/admin/modulos.js' });
  await p.evaluate(() => {
    const dia = (n) => new Date(Date.now() + n * 864e5).toLocaleDateString('en-CA', { timeZone: 'America/Santiago' }), C = ['ventas', 'clientes', 'negocio'];
    const F = Array.from({ length: 200 }, (_, i) => ({ clave: 'm' + i, icono: '', nombre: '📦 Módulo número ' + i, detalle: 'Hace algo útil', estado: 'activo', prendido: i % 2 === 0, cat: C[i % 3], lista: 1500, precio: 1500, oculto: false, origenes: i % 5 ? {} : { pago: 3 }, premium: i % 7 === 0, lanz: null }));
    Object.assign(F[0], { nombre: '💬 Atención por chat', lanzamiento: { precio: 990, hasta: dia(5) }, lanz: { precio: 990, hasta: dia(5) } });
    Object.assign(F[2], { nombre: '🎁 Tarjetas de regalo con un nombre bien largo', lanzamiento: { precio: 500, hasta: dia(-3) } });  // ya terminó
    Object.assign(F[4], { estado: 'espera', prendido: true, nombre: '🚚 Despachos' });
    Object.assign(F[6], { estado: 'espera', prendido: false, nombre: '📅 Agenda', lanzar_el: new Date(Date.now() + 3 * 864e5).toISOString(), lanzamiento: { precio: 700, hasta: dia(20), antes: 'activo' }, precio_prox: 1800, precio_desde: dia(9) });
    F[199].oculto = true;
    window.D = { on: true, registro: 1, config: {}, apagado_respeta: true, lanzamientos: {}, categorias: C.map((k, i) => ({ k, fabrica: k, nombre: ['Ventas', 'Clientes', 'Mi negocio'][i], emoji: ['🛒', '👥', '🏪'][i], detalle: 'x' })), fichas: F }; window.P = [];
    window.rpc = async (f, a) => { if (f !== 'cfx_modulos_cm') P.push([f, a]); const x = a && F.find((y) => y.clave === a.p_clave);
      if (f === 'cfx_modulo_ficha_guardar' && 'prendido' in a.p) x.prendido = a.p.prendido; if (f === 'cfx_modulo_lanzar') Object.assign(x, { estado: 'activo', prendido: true }); if (f === 'cfx_modulos_metricas') return { mes: 'x', ingresos_mes: 0, packs: [], modulos: [] }; return D; };
    ModulosCM.render(document.getElementById('z'), { nombre: 'Despega', rpc, ir: (s) => { window.__ir = s; } });
  });
  await p.waitForTimeout(500);
  const foto = async (n) => { await p.waitForTimeout(400); fs.mkdirSync(__dirname + '/capturas', { recursive: true }); await p.screenshot({ path: __dirname + '/capturas/g230p3-' + n + '.png' }); };
  const mira = () => p.evaluate(() => { const v = (x) => !!x.offsetParent && !x.hidden && (x.matches('details') || x.closest('details').open); return { tabs: [...document.querySelectorAll('#z [data-t]')].map((x) => x.dataset.t).join(), filtros: [...document.querySelectorAll('#z [data-f]')].map((x) => x.dataset.f + ':' + x.querySelector('.cfx-num').textContent).join(),
    filas: [...document.querySelectorAll('#z [data-fila]')].filter(v).length, grupos: [...document.querySelectorAll('#z [data-grupo]')].filter(v).map((g) => g.querySelector('summary').textContent.replace(/[^\wáéíóú ·]/g, '').trim()).join('|'), ancho: document.documentElement.scrollWidth, txt: document.querySelector('#z').innerText }; });
  await foto('lista'); const a = await mira();
  a.caben = await p.evaluate(() => { const t = document.querySelector('.mm-tabs'); return t.scrollWidth <= t.clientWidth + 1; });
  const alto = await p.evaluate(() => Math.max(...[...document.querySelectorAll('#z [data-fila]')].slice(0, 6).map((x) => x.offsetHeight)));
  await p.fill('#mBus', 'ATENCION'); const a2 = await mira(); await p.fill('#mBus', 'zzz'); const a3 = await mira(); await p.fill('#mBus', '');
  await p.click('[data-f=lanz]'); await foto('lanz'); const a4 = await mira(); await p.click('[data-f=todos]');
  ok(a.tabs === 'fichas,lanzar,precios,mas' && a.filtros === 'todos:199,on:98,off:101,lanz:2' && a.filas === 199 && /Ventas · 67\|Clientes · 66\|Mi negocio · 66\|Ocultos/.test(a.grupos) && a.ancho <= 320 && a.caben && a2.filas === 1 && a3.filas === 0 && /Nada con «zzz»/.test(a3.txt) && a4.filas === 2 && /990/.test(a4.txt) && /se lanza el/.test(a4.txt),
    '1) 200 módulos ' + JSON.stringify({ tabs: a.tabs, filtros: a.filtros, filas: a.filas, grupos: a.grupos, ancho: a.ancho, caben: a.caben, alto, busca: [a2.filas, a3.filas, a4.filas] }));

  // 2) interruptor · ficha · ⋯ Más
  await p.click('[data-on=m0]'); await p.waitForTimeout(150); await p.click('[data-on=m4]'); await p.waitForTimeout(150);
  const s = await p.evaluate(() => ({ p: P.splice(0).map((x) => x[0] + JSON.stringify(x[1])), d: __dijo.splice(0), v: ['m0', 'm4'].map((k) => document.querySelector('[data-on=' + k + ']').getAttribute('aria-checked')).join() }));
  await p.click('[data-ficha=m6]'); await foto('ficha');
  const f1 = await p.evaluate(() => { const d = [...document.querySelectorAll('dialog')].pop(); return { on: !!d.querySelector('#fOn'), pleg: !d.querySelector('.mm-av').open && !!d.querySelector('.mm-av #fLp') && !!d.querySelector('.mm-av #fOc'), txt: d.innerText }; });
  await p.click('dialog[open] #fOk'); await p.waitForTimeout(150); await p.click('[data-ficha=m6]'); await p.click('dialog[open] .mm-av summary'); await foto('avanzado'); const anchoD = await p.evaluate(() => { const d = document.querySelector('dialog[open]'); return d.scrollWidth - d.clientWidth; });
  await p.fill('dialog[open] #fLp', '650'); await p.click('dialog[open] #fOk'); await p.waitForTimeout(150);
  const g = await p.evaluate(() => P.splice(0).map((x) => x[1].p));
  await p.click('[data-t=mas]'); await foto('mas'); const ops = await p.evaluate(() => [...document.querySelectorAll('[data-ir]')].map((x) => x.dataset.ir).join()); await p.click('[data-ir=cupones]');
  const pan = {}; for (const k of ['ofertas', 'lote', 'negocio', 'metricas', 'venta']) { await p.click('[data-ir=' + k + ']'); await p.waitForTimeout(80); pan[k] = await p.evaluate(() => document.querySelector('#mCuerpo').innerText.length > 15 && document.documentElement.scrollWidth <= 320); if (k === 'venta') pan.apagar = await p.isVisible('#mVOff'); await p.click('button.small[data-t=mas]'); }
  for (const k of ['lanzar', 'precios']) { await p.click('[data-t=' + k + ']'); pan[k] = await p.evaluate(() => document.querySelector('#mCuerpo').innerText.length > 40); }
  const ir = await p.evaluate(() => window.__ir); await b.close();
  ok(s.p.length === 2 && /ficha_guardar.*m0.*false/.test(s.p[0]) && /cfx_modulo_lanzar\{/.test(s.p[1]) && /Apagar/.test(s.d[0]) && /Lanzar/.test(s.d[1]) && s.v === 'false,true' && !f1.on && f1.pleg && /Se lanza el/.test(f1.txt) && !('lanzamiento' in g[0]) && !('precio_prox' in g[0]) && !('prendido' in g[0]) && g[1].lanzamiento.precio === 650 && g[1].lanzamiento.antes === 'activo' && anchoD <= 0
    && ops === 'ofertas,cupones,lote,negocio,metricas,venta' && ir === 'cupones' && Object.values(pan).every(Boolean) && !er.length, '2) uso ' + JSON.stringify({ s, f1: [f1.on, f1.pleg], g, anchoD, ops, pan, er }));

  // 3) base
  const DB = 'g230p3', PSQL = 'psql -h ' + (process.env.PGHOST || '/var/tmp/pgb') + ' -p ' + (process.env.PGPORT || 54329) + ' -U postgres -tA -v ON_ERROR_STOP=1 -q -d ' + DB;
  const q = (x) => { try { return execSync(PSQL, { input: x, stdio: ['pipe', 'pipe', 'pipe'] }).toString().trim().split('\n').pop() || ''; } catch (e) { return 'ERR ' + String(e.stderr || e.message).slice(0, 300); } };
  execSync(__dirname + '/base.sh /home/user/Aplicaciones ' + DB, { stdio: 'ignore' });
  const dos = (() => { try { execSync(PSQL + ' -f /tmp/instalar_' + DB + '.sql', { stdio: ['ignore', 'ignore', 'pipe'] }); return true; } catch (e) { return String(e.stderr).slice(-300); } })();
  q('create or replace function public.cfx_es_admin() returns void language sql as $$ select $$');
  const def = q(`select count(*) from pg_proc where proname = 'cfx_modulos_cm' and prosrc like '%''lanz''%'`);
  const pone = (x) => q(`update public.cfx_modulos_registro set prendido = true, estado = 'activo', oculto = false, gratis_todos = false, precio = 1000, lanzar_el = null, ${x} where clave = 'sellos'`);
  const lee = () => q(`select coalesce(x ->> 'lanz', 'null') from jsonb_array_elements(public.cfx_modulos_cm() -> 'fichas') x where x ->> 'clave' = 'sellos'`);
  pone(`lanzamiento = jsonb_build_object('precio', 500, 'hasta', public.cfx_modulos_hoy() + 3)`); const r1 = lee();
  pone(`lanzamiento = jsonb_build_object('precio', 500, 'hasta', public.cfx_modulos_hoy() - 1)`); const r2 = lee();
  pone(`lanzamiento = jsonb_build_object('precio', 500, 'hasta', public.cfx_modulos_hoy() + 9)`); q(`update public.cfx_modulos_registro set estado = 'espera', lanzar_el = now() + interval '2 days' where clave = 'sellos'`); const r3 = lee();
  ok(dos === true && def === '1' && /"precio": 500/.test(r1) && r2 === 'null' && r3 === 'null', '3) base ' + JSON.stringify({ dos, def, rige: r1, vencido: r2, programado: r3 }));
  console.log(fallas ? '✗ ' + fallas + ' falla(s)' : 'TODO OK'); process.exit(fallas ? 1 : 0);
})().catch((e) => { console.log('✗ ' + (e && e.stack || e)); process.exit(1); });
