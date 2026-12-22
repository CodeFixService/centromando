// G216 parte 5 · 🧭 Lo que tenían los /admin/ de Reservaki, BiciTaller y Billetera y le faltaba al CM. 3 verificaciones (320 px, oscuro), todas FALLAN con lo viejo:
//   1) Billetera → 👛 Billeteras: filtro por rubro y orden "Más clientes" / "Uso más reciente";
//   2) Reservaki y BiciTaller: filtros Cobra abono / Referida / Invitado, y NADA promete días de Premium de regalo al crear (desde G95 no existen);
//   3) Control → 📜 Registro de Reservaki se filtra por 🤝 Socios y 🗑️ Borrados · los 3 paneles siguen en su app (Billetera: G217 en admin/socio/, para sus socios).
// Uso: node g216p5.js
const { execSync } = require('child_process'), fs = require('fs');
const { abrir } = require('./h'), { crear } = require('./sim');
let fallas = 0; const ok = (c, m) => { if (!c) fallas++; console.log((c ? '✓ ' : '✗ ') + m); };
const H = '/home/user/', ADM = (fs.readFileSync(__dirname + '/g34_panel2.js', 'utf8').match(/ADM = '([^']+)'/) || [])[1];
process.env.ANCHO = '320'; const BD = process.env.BD || 'g216p5_';  // CM=/otra/copia BD=otra_ para comparar con lo viejo
(async () => {
  for (const [r, d] of [['centromando', 'cm'], ['reservaki', 'bar'], ['bicitaller', 'tal'], ['billetera', 'emp']]) execSync(__dirname + '/base.sh ' + H + r + ' ' + BD + d, { stdio: 'ignore' });
  const t = await abrir(process.env.CM || H + 'centromando', BD + 'cm'), p = t.page, log = (m) => t.errores.push(m), f = () => ({ ok: true, version: '9', servicio: true });
  const bar = crear({ db: BD + 'bar', funciones: { enviar: f }, log }), tal = crear({ db: BD + 'tal', funciones: { servidor: f }, log }), emp = crear({ db: BD + 'emp', funciones: { enviar: f }, log });
  try {
    p.setDefaultTimeout(9000); await p.emulateMedia({ colorScheme: 'dark' });
    await t.ctx.route(/raw\.githubusercontent\.com\//, (r) => { const [, , repo, , ...x] = new URL(r.request().url()).pathname.split('/'), a = H + repo + '/' + x.join('/'); return r.fulfill(fs.existsSync(a) ? { status: 200, body: fs.readFileSync(a) } : { status: 404, body: '' }); });
    await bar.conectar(t.ctx, /https:\/\/gxlabxuttnxvzkucckef\.supabase\.co\//); await tal.conectar(t.ctx, /https:\/\/iwvjthcmufirbnotgixi\.supabase\.co\//); await emp.conectar(t.ctx, /https:\/\/zbgfvxsqajtixjzxoxeu\.supabase\.co\//);
    await t.sim.crearUsuario(ADM, 'admin123');
    // Reservaki: Ana (referida por Beto) y un registro de socio
    const adm = await bar.crearUsuario(ADM, 'admin123');
    for (const [c, b] of [['ana@x.cl', 'Barbería Ana'], ['beto@x.cl', 'Barbería Beto']]) { await bar.su("insert into public.user_invites (email, nombre, role, extra) values ($1, 'Dueño', 'owner', $2)", [c, JSON.stringify({ barberia: b })]); await bar.crearUsuario(c, 'clave123'); }
    await bar.su("update public.barberias set referida_por = (select id from public.barberias where nombre = 'Barbería Beto') where nombre = 'Barbería Ana'");
    await bar.su("insert into public.user_invites (email, nombre, role) values ('soc@x.cl', 'Socio Uno', 'socio')");
    const soc = await bar.crearUsuario('soc@x.cl', 'clave123'); await bar.su("update public.profiles set role = 'socio' where id = $1", [soc.id]);
    await bar.su("insert into public.auditoria (quien, accion, detalle) values ($1, 'Regalar días', 'uno del socio'), ($2, 'Eliminar cuenta', 'uno borrado'), ($2, 'Cambiar reglas', 'uno normal')", [soc.id, adm.id]);
    // BiciTaller: Ana invitada por Beto
    await tal.crearUsuario(ADM, 'admin123');
    for (const n of ['Ana', 'Beto']) await tal.crearUsuario(n.toLowerCase() + '@x.cl', 'clave123', { rol: 'taller', taller_nombre: 'Bici ' + n, nombre: n });
    await tal.su("update public.talleres set referido_por = (select id from public.talleres where nombre = 'Bici Beto') where nombre = 'Bici Ana'");
    // Billetera: un almacén con uso viejo y una feria con uso de hoy
    await emp.crearUsuario(ADM, 'admin123'); await emp.su('select privado.fijar_admin()');
    for (const [n, r, d] of [['Almacén Ana', 'almacen', 20], ['Feria Beto', 'feria', 0]]) {
      const u = await emp.crearUsuario(r + '@x.cl', 'clave123'), c = await emp.pool.connect(); await c.query("select set_config('request.jwt.claim.sub', $1, false)", [u.id]);
      await c.query('select public.aceptar_terminos()'); const id = (await c.query("select public.crear_negocio($1, $2, true) ->> 'id' as id", [n, r])).rows[0].id; c.release();
      await emp.su("update public.negocios set ultimo_uso = now() - make_interval(days => $2) where id = $1", [id, d]);
    }

    await p.goto(t.base + '/'); await p.fill('input[type=email]', ADM); await p.fill('input[type=password]', 'admin123'); await p.press('input[type=password]', 'Enter'); await p.waitForURL(/admin/); await p.waitForTimeout(800);
    const limpio = async () => { await t.sinModales(); await p.evaluate(() => document.querySelectorAll('.cfx-hoja-m').forEach((x) => x.remove())); };
    const panel = async (id) => { await limpio(); await p.goto('about:blank'); await p.goto(t.base + '/admin/#apps'); await p.waitForTimeout(3000); await t.sinModales(); const c = p.locator('[data-app=' + id + ']'); await c.locator('[data-a=con]').click(); await p.waitForTimeout(400);
      await p.fill('dialog #ce', ADM); await p.fill('dialog #cp', 'admin123'); await p.click('dialog #cok'); await p.waitForTimeout(2500); await t.sinModales(); await c.locator('[data-a=panel]').click(); await p.waitForTimeout(1500); };
    const hoja = async (k) => { await limpio(); await p.click('.cfx-aj [data-k=' + k + ']'); await p.waitForTimeout(1800); };
    const chip = async (tx) => { const Z = '.cfx-hm-zona '; if (!(await p.locator(Z + '.cfx-fx-pan').isVisible().catch(() => false))) await p.click(Z + '.cfx-fx-btn'); await p.waitForTimeout(200);
      const c = p.locator(Z + '.cfx-fx-chip', { hasText: new RegExp('^' + tx + '$') }); if (!(await c.count())) return false; await c.first().click(); await p.waitForTimeout(700); return true; };
    const nombres = (re) => p.evaluate((s) => [...document.querySelectorAll('.cfx-hm-zona b')].map((x) => x.textContent.trim()).filter((x) => new RegExp(s).test(x)).map((x) => x.replace(/^\W+/, '')).join(','), re);
    const ancho = [], mide = async (n) => { ancho.push(await p.evaluate(() => document.documentElement.scrollWidth)); await p.screenshot({ path: __dirname + '/capturas/g216p5-' + n + '.png' }); };

    await panel('billetera'); await hoja('negocios');
    const todas = await nombres('Ana|Beto'), hayR = await chip('Feria'), soloF = await nombres('Ana|Beto'); await mide('billetera');
    await hoja('negocios'); await chip('Feria'); const hayO = await chip('Uso más reciente'), uso = await nombres('Ana|Beto'), hayC = await chip('Más clientes');
    ok(todas.split(',').length === 2 && hayR && soloF === 'Feria Beto' && hayO && hayC && /^Feria Beto/.test(uso), '1) Billetera: todas ' + todas + ' · Feria → ' + soloF + ' · por uso → ' + uso);

    const textos = [], REG = /días de (Premium|Pro) de regalo|con regalo/;
    const lee = async (k, clic) => { await hoja(k); if (clic) { await p.click(clic); await p.waitForTimeout(300); } textos.push(await p.innerText('.cfx-hm-zona')); };
    await panel('barberia'); textos.push(await p.innerText('.cfx-aj')); await lee('registro_abierto'); await lee('barberias', '#bbMas');
    const b1 = await chip('Referida'), b1n = await nombres('^Barbería (Ana|Beto)'); await mide('reservaki'); const b2 = await chip('No'), b2n = await nombres('^Barbería (Ana|Beto)');
    // 3) registro (misma app elegida en Control)
    await limpio(); await p.click('[data-s=registro]'); await p.waitForTimeout(2500);
    const lin = () => p.evaluate(() => (document.querySelector('#rgPanel') || document.body).innerText), r0 = await lin(), hayF = await p.locator('#rgPanel [data-f]').count() === 3;
    let r1 = '', r2 = ''; if (hayF) { await p.click('#rgPanel [data-f=socios]'); r1 = await lin(); await p.click('#rgPanel [data-f=borrados]'); r2 = await lin(); await mide('registro'); }
    await panel('bicitaller'); await lee('registro_abierto'); await lee('talleres', '#taMas');
    const t1 = await chip('Invitado por otro taller'), t1n = await nombres('Bici (Ana|Beto)'); await mide('bicitaller');
    ok(b1 && b1n === 'Barbería Ana' && b2 && b2n === 'Barbería Ana' && t1 && t1n === 'Bici Ana' && !textos.some((x) => REG.test(x)) && textos.filter((x) => /pr(ueb|ob)ar?[^.]* Premium/i.test(x)).length >= 4,
      '2) Referida → ' + b1n + ' · sin abono → ' + b2n + ' · Invitado → ' + t1n + ' · promete regalo: ' + textos.filter((x) => REG.test(x)).length + ' · dicen 🎁: ' + textos.filter((x) => /pr(ueb|ob)ar?[^.]* Premium/i.test(x)).length);
    const vivos = ['reservaki/admin/admin.js', 'bicitaller/admin/admin.js', 'billetera/js/admin.js', 'billetera/admin/socio/index.html'].every((x) => fs.existsSync(H + x));
    const errs = t.errores.filter((e) => !/Failed to load resource|ERR_|favicon|rpc\/db_version: permission denied/.test(e));
    ok(hayF && /uno normal/.test(r0) && /uno del socio/.test(r1) && !/uno (normal|borrado)/.test(r1) && /uno borrado/.test(r2) && !/uno (normal|del socio)/.test(r2) && vivos && ancho.every((w) => w <= 320) && !errs.length,
      '3) registro filtrado ' + hayF + ' · /admin/ siguen ' + vivos + ' · ancho ' + ancho + ' ' + errs.slice(0, 2).join('|'));
  } catch (e) { fallas++; console.log('✗ ' + e.message); await p.screenshot({ path: __dirname + '/capturas/g216p5-error.png' }); }
  for (const s of [bar, tal, emp]) await s.cerrar(); await t.cerrar();
  console.log(fallas ? '✗ ' + fallas + ' falla(s)' : '✓ g216p5 OK'); process.exit(fallas ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
