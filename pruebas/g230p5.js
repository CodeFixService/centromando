// G230 parte 5 · 🆕 Lo que ve el cliente. FALLA con lo viejo (pop-up 1 vez al día por 30 días y sin precio, sin 🆕 en el ☰ Más, sin decir que el precio se conserva). Uso: node g230p5.js [base | pantalla]
//   1) base (Despega): 7 días, 2 al día con 4 horas entre uno y otro, dos lanzamientos se turnan, precio de lanzamiento, "No mostrar más" y no sale a quien ya lo compró;
//   2) 320 px en oscuro: pop-up con precio, normal tachado y fecha; 🆕 en el ☰ Más solo en el que obtuvo hace menos de 7 días;
//   3) tienda, ficha y ventana de pago: 🆕, normal tachado y "Conservas este precio…"; quien ya lo conserva ve hasta cuándo renovar; con 🎁 regalo se esconde.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { execSync } = require('child_process'), CM = path.join(__dirname, '..');
const DB = 'g230p5', PSQL = 'psql -h ' + (process.env.PGHOST || '/var/tmp/pgb') + ' -p ' + (process.env.PGPORT || 54329) + ' -U postgres -tA -v ON_ERROR_STOP=1 -q -d ';
let fallas = 0; const ok = (c, m) => { if (!c) fallas++; console.log((c ? '✓ ' : '✗ ') + m); };
const q = (s) => { try { return execSync(PSQL + DB, { input: s, stdio: ['pipe', 'pipe', 'pipe'] }).toString().trim().split('\n').pop() || ''; } catch (e) { return 'ERR ' + String(e.stderr || e.message).split('\n').find((l) => /ERROR/.test(l)); } };
const J = (t) => { try { return JSON.parse(t); } catch (x) { return t ? { error: t } : null; } };
const A = 'a2300000-0000-4000-8000-00000000005a', B = 'a2300000-0000-4000-8000-00000000005b';
const como = (u) => `select set_config('request.jwt.claim.sub', '${u}', false); select set_config('request.jwt.claims', '{"sub":"${u}","role":"authenticated"}', false);`;
const llama = (u, f) => J(q(como(u) + `select coalesce((public.${f})::text, 'null')`)), mio = (u) => llama(u, 'cfx_lanzamientos_para_mi()'), marca = (u, k, w) => q(como(u) + `select public.cfx_lanzamiento_marcar('${k}', '${w}')`);
const pasan = (h) => q(`update public.cfx_lanzamiento_vistos set ultima = ultima - interval '${h} hours'`), otroDia = () => q(`update public.cfx_lanzamiento_vistos set ultimo_dia = ultimo_dia - 1, ultima = ultima - interval '24 hours'`);
(async () => {
  const solo = process.argv[2];  // base | pantalla = solo esa parte
  // 1) base
  if (solo !== 'pantalla') {
  execSync(__dirname + '/base.sh /home/user/Aplicaciones ' + DB, { stdio: 'ignore' });
  const dos = (() => { try { execSync(PSQL + DB + ' -f /tmp/instalar_' + DB + '.sql', { stdio: ['ignore', 'ignore', 'pipe'] }); return true; } catch (e) { return String(e.stderr).slice(-300); } })();
  q(`set session_replication_role = replica;` + [A, B].map((u) => `insert into auth.users (id, email) values ('${u}', '${u.slice(-1)}@x.cl') on conflict do nothing; insert into public.profiles (id, email, role) values ('${u}', '${u.slice(-1)}@x.cl', 'user') on conflict (id) do nothing;`).join(''));
  q(`create or replace function public.cfx_negocio_cuenta(p_cuenta uuid) returns uuid language sql as $$ select p_cuenta $$`);
  q(`create or replace function public.cfx_negocio_dueno(p_negocio uuid) returns uuid language sql as $$ select p_negocio $$`);
  q(`create or replace function public.cfx_negocio_premium(p_negocio uuid) returns boolean language sql as $$ select false $$`);
  q(`update public.cfx_modulos_registro set prendido = true, estado = 'activo', oculto = false, gratis_todos = false, gratis_hasta = null, premium = false, precio = 1500, precio_prox = null, lanzamiento = null, lanzado_at = null`);
  q(`update public.cfx_config set valor = valor || '{"activo": true, "descuento_premium": 0, "anual_meses": 10, "gracia_dias": 3, "cantidad": [], "referido_dias": 0}' where clave = 'modulos_venta'`);
  q(`update public.cfx_modulos_registro set lanzado_at = now() - interval '1 day', lanzamiento = jsonb_build_object('precio', 990, 'hasta', public.cfx_modulos_hoy() + 10) where clave = 'sellos'`);
  const hasta = q('select public.cfx_modulos_hoy() + 10'), m = mio(A), r = [];
  marca(A, 'sellos', 'vista'); marca(A, 'sellos', 'ahora_no'); r.push(mio(A)); pasan(3); r.push(mio(A)); pasan(2);
  r.push((mio(A) || {}).clave); marca(A, 'sellos', 'vista'); pasan(5); r.push(mio(A));  // 3.ª del día: no
  otroDia(); r.push((mio(A) || {}).clave);
  q(`update public.cfx_modulos_registro set lanzado_at = now() - interval '2 days' where clave = 'cupones'`); const turno = mio(A); marca(A, turno && turno.clave, 'vista'); r.push(turno && turno.clave, mio(A));  // el otro lanzamiento no sale seguido
  otroDia(); marca(A, 'sellos', 'no_mas'); marca(A, 'cupones', 'no_mas'); r.push(mio(A));
  const veces = q(`select veces from public.cfx_lanzamiento_vistos where cuenta = '${A}' and modulo = 'sellos'`);
  q(`update public.cfx_modulos_registro set lanzado_at = null where clave = 'cupones'`);
  const b1 = (mio(B) || {}).clave; q(`insert into public.cfx_modulos_negocio (negocio, modulo, hasta, origen) values ('${B}', 'sellos', now() + interval '30 days', 'pago')`); const b2 = mio(B), nuevos = Object.keys((llama(B, 'cfx_modulos()') || {})._nuevos || {});
  q(`delete from public.cfx_modulos_negocio; update public.cfx_modulos_registro set lanzado_at = now() - interval '8 days' where clave = 'sellos'`); const viejo = mio(B);
  ok(dos === true && m && m.clave === 'sellos' && m.precio && m.precio.precio === 990 && m.precio.lista === 1500 && m.precio.lanzamiento === true && m.precio.hasta === hasta
    && JSON.stringify(r) === JSON.stringify([null, null, 'sellos', null, 'sellos', 'cupones', null, null]) && veces === '2' && b1 === 'sellos' && b2 === null && nuevos.join() === 'sellos' && viejo === null,
  '1) base ' + JSON.stringify({ dos, precio: m && m.precio, error: m && m.error, r, veces, b1, b2, nuevos, viejo }));
  }
  // 2) y 3) pantallas
  if (solo !== 'base') {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 320, height: 740 }, colorScheme: 'dark', deviceScaleFactor: 2, timezoneId: 'America/Santiago' }), er = []; p.on('pageerror', (e) => er.push(String(e))); p.setDefaultTimeout(6000);
  const foto = async (n) => { await p.waitForTimeout(450); fs.mkdirSync(__dirname + '/capturas', { recursive: true }); await p.screenshot({ path: __dirname + '/capturas/g230p5-' + n + '.png' }); };
  await p.route('http://app.local/**', (rt) => { const u = new URL(rt.request().url()).pathname; const f = path.join(CM, u);
    if (u === '/') return rt.fulfill({ contentType: 'text/html; charset=utf-8', body: '<!doctype html><html class="cfx-oscuro" data-tema="oscuro" lang="es"><head><meta name="viewport" content="width=device-width"><link rel="stylesheet" href="/nucleo/tema.css"></head><body><main id="z"></main></body></html>' });
    return fs.existsSync(f) ? rt.fulfill({ path: f }) : rt.fulfill({ status: 404, body: '' }); });
  await p.goto('http://app.local/');
  for (const f of ['seguro', 'iconos', 'ui', 'pagos', 'ayuda', 'modulos']) await p.addScriptTag({ url: '/nucleo/' + f + '.js' });
  await p.evaluate(() => {
    const dia = (n) => new Date(Date.now() + n * 864e5), d = (n) => dia(n).toLocaleDateString('en-CA', { timeZone: 'America/Santiago' }); window.LZ = { sale: true, marcas: [] };
    const M = (k, nombre, x) => Object.assign({ clave: k, nombre, detalle: 'Tus clientes juntan sellos y vuelven', precio: 1500, lista: 1500, base: 1500, vende: true, activo: false, apagado: false, plan: false, grupo: 'disponible', prueba_usada: true, prueba_dias: 7, categoria: 'clientes', nuevo: false, nuevo_hasta: null, lanzamiento: null, conserva: null }, x);
    window.TIENDA = { activo: true, dueno: true, premium: false, descuento: 0, anual_meses: 10, prueba_dias: 7, ofertas: [], cantidad: [], categorias: [], packs: [], modulos: [
      M('sellos', 'Tarjeta de sellos', { precio: 990, lanzamiento: { precio: 990, hasta: d(10) }, nuevo_hasta: dia(6).toISOString() }), M('cupones', 'Cupones', { nuevo: true }),
      M('agenda', 'Agenda', { activo: true, grupo: 'tuyo', origen: 'pago', precio: 700, hasta: dia(12).toISOString(), conserva: { precio: 700, normal: 1500, hasta: dia(12).toISOString(), limite: dia(15).toISOString() } })] };
    window.rpc = async (f, a) => { if (f === 'cfx_lanzamientos_para_mi') return LZ.sale ? { clave: 'sellos', nombre: 'Tarjeta de sellos', detalle: 'Tus clientes juntan sellos y vuelven', icono: '🎟️', tiene: false, precio: { precio: 990, lista: 1500, lanzamiento: true, hasta: d(10) } } : null;
      if (f === 'cfx_lanzamiento_marcar') { LZ.marcas.push(a.p_que); return true; }
      if (f === 'cfx_modulos_tienda') return TIENDA; if (f === 'cfx_modulos') return { sellos: true, agenda: true, _nuevos: { sellos: dia(6).toISOString(), agenda: dia(-1).toISOString() } };
      if (f === 'cfx_pago_estado') return { config: { comision_pct: 0 }, mp: true, yo: { rol: 'negocio', email: 'a@x.cl' } }; return null; };
    window.CFX_AYUDA.iniciar({ rpc, app: 'orbita' });
  });
  await p.waitForSelector('dialog.cfx-ayuda'); await p.evaluate(() => document.querySelectorAll('dialog.cfx-ayuda').forEach((x) => { x.close(); x.remove(); }));  // términos: el pop-up espera a que se cierren
  await p.waitForSelector('.cfx-lz', { timeout: 12000 }); await foto('popup');
  const pop = await p.evaluate(() => ({ t: document.querySelector('.cfx-lz').innerText.replace(/\s+/g, ' '), s: (document.querySelector('.cfx-lz s') || {}).textContent, w: document.documentElement.scrollWidth, ok: document.querySelector('.cfx-lz > div').scrollWidth <= document.querySelector('.cfx-lz > div').clientWidth }));
  await p.click('.cfx-lz [data-lz=ahora_no]');
  const menu = await p.evaluate(async () => { LZ.sale = false; document.querySelectorAll('dialog').forEach((x) => x.remove()); window.CFX_MENU.montar(document.getElementById('z'), [{ k: 'sellos', ico: '🎟️', t: 'Tarjeta de sellos con nombre largo', d: 'Premia a tus clientes', accion() {} }, { k: 'agenda', ico: '📅', t: 'Agenda', accion() {} }, { k: 'productos', ico: '📦', t: 'Productos', accion() {} }], { categorias: true });
    await new Promise((s) => setTimeout(s, 500)); return { nv: [...document.querySelectorAll('.cfx-fila-nv')].map((x) => x.closest('[data-k]').dataset.k), marcas: LZ.marcas, w: document.documentElement.scrollWidth }; });
  await p.evaluate(() => { const t = [...document.querySelectorAll('.cfx-mm-tab')].find((x) => /Clientes/.test(x.textContent)); if (t) t.click(); }); await foto('mas');
  ok(/Precio de lanzamiento hasta el \d+ de \w+/.test(pop.t) && /\$990\s*\/mes/.test(pop.t) && pop.s === '$1.500' && /Conservas este precio mientras pagues a tiempo\. Con pago automático se mantiene solo\./.test(pop.t) && /No mostrar más/.test(pop.t) && pop.w <= 320 && pop.ok
    && menu.nv.join() === 'sellos' && menu.marcas.join() === 'vista' && menu.w <= 320 && !er.length, '2) pop-up y ☰ Más ' + JSON.stringify({ pop, menu, er }));

  await p.evaluate(async () => { const z = document.getElementById('z'); z.innerHTML = ''; const n = document.createElement('div'); z.replaceWith(n); n.id = 'z'; await window.CFX_MODULOS_TIENDA.montar(n, { rpc }).cargar(); });
  const tx = (s) => p.evaluate((x) => { const e = document.querySelector(x); return e ? e.innerText.replace(/\s+/g, ' ') : ''; }, s);
  await p.evaluate(() => document.querySelector('[data-mod=sellos]').scrollIntoView()); await foto('tienda');
  const t = [await tx('[data-mod=sellos]'), await tx('[data-mod=cupones]'), await tx('[data-mod=agenda]')], w3 = await p.evaluate(() => document.documentElement.scrollWidth);
  await p.click('[data-mod=sellos] [data-probar]'); await p.waitForSelector('.cfxd'); await foto('ficha'); const fi = await tx('.cfxd'); await p.evaluate(() => { const c = document.querySelector('.cfxd > div'); c.scrollTop = c.scrollHeight; }); await foto('ficha2');
  await p.click('.cfxd [data-comprar]'); await p.waitForSelector('.cfx-pago [data-trato]'); await foto('pago'); const pa = await tx('.cfx-pago [data-trato]'); await p.check('#cpRegalo'); const reg = await p.isVisible('.cfx-pago [data-trato]');
  const C = /Conservas este precio mientras pagues a tiempo\. Con pago automático se mantiene solo\. Si se te pasa la fecha, pagas el normal: \$1\.500\/mes/;
  ok(/Nuevo/.test(t[0]) && C.test(t[0]) && !/Nuevo|Conservas/.test(t[1]) && /Conservas tu precio de lanzamiento\. Renueva antes del .+ para no perderlo\..+\$1\.500\/mes/.test(t[2]) && w3 <= 320
    && /Nuevo/.test(fi) && /\$990\/mes\s*\$1\.500/.test(fi) && /hasta el/.test(fi) && C.test(fi) && C.test(pa) && /\$1\.500\/mes/.test(pa) && !reg && !er.length, '3) tienda y pago ' + JSON.stringify({ t, fi, pa, reg, w3, er }));
  await b.close(); }
  console.log(fallas ? '✗ ' + fallas + ' falla(s)' : 'TODO OK'); process.exit(fallas ? 1 : 0);
})().catch((e) => { console.error('✗ ' + (e.stack || e)); process.exit(1); });
