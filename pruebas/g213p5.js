// G213 5/6 · 🪶 Ajustes públicos guardados (CFX_COLA.fresco) + chicos de Reservaki y Estaciona. FALLA con lo viejo. Usa base local y navegador (320 px).
//   1) Estaciona, Reservaki y Despega: al volver a abrir no se piden otra vez; con 20 min se ven los guardados al tiro y se renuevan por detrás (1 pedido);
//      de otra versión de la app o de hace 2 días se piden; sin red sirven los guardados; { forzar } trae lo recién cambiado;
//   2) Reservaki #caja directo, con el núcleo rápido o lento: 🛒 Nueva venta + 🛍️ Vender producto (abre la lista) + 💵 Abrir y cerrar caja, siempre;
//   3) Estaciona #/admin: la base que pide sale de version.json → bd (vieja = avisa con ese número, al día = no avisa, sin red = no inventa).
// Uso: node g213p5.js   (G213_REPOS=/otra/copia/ → contra otra copia de los repos)
const fs = require('fs'), { promisify } = require('util'), { exec } = require('child_process');
const { abrir } = require('./h'), { APPS, entrar } = require('./apps6');
let f = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) f++; };
const H = process.env.G213_REPOS || '/home/user/';
process.env.ANCHO = '320';
const LISTA = { estaciona: ['estacionamiento', 'est:aj', 'ajustes_publicos', 'Api.ajustes', '/', "update public.config set valor = '77' where clave = 'minutos_pago'", (s) => +s.reglas.minutos_pago === 77],
  barberia: ['reservaki', 'barb:ajustes', 'ajustes_publicos', 'Cuenta.ajustes', '/equipo/#hoy', "insert into public.app_settings (key, value) values ('whatsapp_admin', '56977777777') on conflict (key) do update set value = excluded.value", (s) => s.whatsapp_admin === '56977777777'],
  despega: ['despegapyme', 'cfx:ajustes', 'public_settings', 'Cuenta.settings', '/', "insert into public.app_settings (key, value) values ('contact_whatsapp', '56977777777') on conflict (key) do update set value = excluded.value", (s) => s.contact_whatsapp === '56977777777'] };
(async () => {
  const T = {}, mal = [];
  await Promise.all(Object.entries(LISTA).map(async ([app, [repo, clave, rpc, fn, url, cambio, llego]]) => {
    const db = 'g213p5_' + app; await promisify(exec)(__dirname + '/base.sh ' + H + repo + ' ' + db);
    const t = T[app] = await abrir(H + repo, db), p = t.page; let n = 0, cortar = false;
    p.on('request', (x) => { if (x.method() === 'POST' && x.url().endsWith('/rpc/' + rpc)) n++; });
    try {
      const [u, correo, sel, tab] = await APPS[app][2](t); await entrar(p, t.base, u, correo, 'clave123', sel, tab); await t.sinModales();
      const otra = async (hacer) => { if (hacer) await p.evaluate(hacer, clave); n = 0; await p.goto('about:blank'); await p.goto(t.base + url); await p.waitForTimeout(3000); await t.sinModales(); return n; };
      const edad = (ms) => `(() => { const k = '${clave}:t', x = JSON.parse(localStorage.getItem(k) || '[0,""]'); x[0] = Date.now() - ${ms}; localStorage.setItem(k, JSON.stringify(x)); })()`;
      const leer = (forzar) => p.evaluate(`${fn}(${forzar ? 'true' : ''})`), dice = (c, m) => { if (!c) mal.push(app + ': ' + m); };
      await otra();
      const a = await otra(); dice(a === 0, 'volver a abrir los pidió ' + a + ' veces');
      await t.sim.su(cambio);
      dice(llego(await leer(true)), 'forzar no trajo lo recién cambiado');
      const b = await otra(edad(20 * 6e4)); dice(b === 1, 'con 20 min pidió ' + b); dice(await p.evaluate((k) => Date.now() - JSON.parse(localStorage.getItem(k + ':t') || '[0]')[0] < 6e4, clave), 'no se renovaron por detrás');
      dice(await otra(edad(2 * 864e5)) === 1, 'con 2 días no los pidió');
      dice(await otra(`localStorage.setItem('${clave}:t', JSON.stringify([Date.now(), '0.1']))`) === 1, 'de otra versión no los pidió');
      await p.route('**/rpc/' + rpc, (x) => (cortar ? x.abort() : x.fallback())); cortar = true;
      await p.evaluate(edad(2 * 864e5)); dice(llego(await leer(true)), 'sin red no sirvió lo guardado'); cortar = false;
    } catch (e) { mal.push(app + ': ' + e.message.split('\n')[0]); }
  }));
  ok(!mal.length, '🪶 ajustes públicos: volver a abrir = 0 pedidos · se renuevan por detrás · versión nueva, 2 días o forzar = se piden · sin red sirven (3 apps)' + (mal.length ? ' · ' + mal.slice(0, 5).join(' | ') : ''));

  // ---------- 2 ----------
  const mal2 = [];
  try {
    const t = T.barberia, p = t.page; let demora = 0;
    await t.sim.su("insert into public.bar_productos (barberia_id, nombre, precio, stock) select id, 'Pomada', 5000, 4 from public.barberias");
    await p.route(/\/shared\/(ui|ayuda|cierre)\.js/, async (x) => { if (demora) await new Promise((k) => setTimeout(k, demora)); await x.fallback().catch(() => {}); });
    for (const [ms, que] of [[0, 'rápido'], [2500, 'lento']]) {
      demora = ms; await p.goto('about:blank'); await p.goto(t.base + '/equipo/#caja'); await p.waitForTimeout(3500 + ms);
      const v = await p.evaluate(() => ({ venta: (document.querySelector('#bAnotar') || {}).textContent || '', prod: !!(document.querySelector('#bVenderProd') || { getClientRects: () => [] }).getClientRects().length, cierre: !!document.querySelector('#cajaCierre') }));
      if (!/Nueva venta/.test(v.venta) || !v.prod || !v.cierre) mal2.push(que + ' ' + JSON.stringify(v));
      else { await p.evaluate(() => document.querySelector('#bVenderProd').click()); await p.waitForTimeout(1200); if (!/Pomada/.test(await p.evaluate(() => document.body.innerText))) mal2.push(que + ': no abre la lista'); }
      if (!(await t.anchoOk())) mal2.push(que + ': se pasa de 320 px');
    }
  } catch (e) { mal2.push(e.message.split('\n')[0]); }
  ok(!mal2.length, '🛍️ Reservaki #caja directo: Vender producto, Nueva venta y Abrir y cerrar caja salen siempre (núcleo rápido y lento)' + (mal2.length ? ' · ' + mal2.join(' | ') : ''));

  // ---------- 3 ----------
  const q = {}, bd = JSON.parse(fs.readFileSync(H + 'estacionamiento/version.json', 'utf8')).bd;
  try {
    const t = T.estaciona, p = t.page; let sin = false;
    await t.sim.su('update public.perfiles set es_admin = true'); await t.sim.su("insert into public.cfx_socios (email) values ('b@x.cl')");  // socio: el dueño del sistema se va al CM
    await p.route('**/version.json*', (x) => (sin ? x.abort() : x.fallback()));
    const ver = async (v) => { await t.sim.su("update public.config set valor = to_jsonb($1::int) where clave = 'version_bd'", [v]); await p.goto('about:blank'); await p.goto(t.base + '/#/admin/resumen'); await p.waitForTimeout(3000); return p.evaluate(() => (document.querySelector('#adC') || {}).innerText || ''); };
    await ver(bd);  // la 1.ª carga trae la cuenta ya como socio
    const vieja = await ver(bd - 1), aldia = await ver(bd); sin = true; const sinred = await ver(bd - 1);
    q.vieja = vieja.includes('la app espera la ' + bd); q.aldia = /Usuarios/i.test(aldia) && !/la app espera/.test(aldia); q.sinred = /Usuarios/i.test(sinred) && !/la app espera/.test(sinred);
    q.unica = !/\bBD:/.test(fs.readFileSync(H + 'estacionamiento/js/config.js', 'utf8'));
  } catch (e) { q.err = e.message.split('\n')[0]; }
  ok(q.vieja && q.aldia && q.sinred && q.unica && !q.err, '🗄️ Estaciona admin: la base que pide sale de version.json (' + bd + ')' + (q.vieja && q.aldia && q.sinred && q.unica && !q.err ? '' : ' · ' + JSON.stringify(q)));

  const errs = Object.entries(T).flatMap(([a, t]) => t.errores.filter((e) => !/favicon|404|net::|ERR_|reading 'innerHTML'/.test(e)).map((e) => a + ' ' + e)); if (errs.length) console.log('  (consola) ' + [...new Set(errs)].slice(0, 5).join(' | ').slice(0, 900));
  for (const t of Object.values(T)) await t.cerrar();
  console.log(f ? '✗ ' + f + ' fallas' : 'TODO OK'); process.exit(f ? 1 : 0);
})().catch((e) => { console.log('✗ ' + (e.stack || e)); process.exit(1); });
