// 📐 G228 4/6 · BiciTaller: lo que se arregló sigue parejo. Cada control falla con el diseño anterior.
//   Uso: node g228p4.js   (RAIZ=/otra/carpeta para mirar una copia vieja)
process.env.ANCHO = process.env.ANCHO || '320'; process.env.MOD = '1';
const { execSync } = require('child_process'), { abrir } = require('./h'), { APPS } = require('./pulido'), { medir } = require('./alineado');
const H = process.env.RAIZ || '/home/user', A = H + '/bicitaller', DB = 'g228p4' + (process.env.RAIZ ? 'v' : ''), TK = 'tokg228bbbbbbbbbbbbbbbbbbbbbbbbb';
(async () => {
  let mal = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) mal++; };
  execSync(__dirname + '/base.sh ' + A + ' ' + DB, { stdio: 'ignore' });
  const t = await abrir(A, DB, { dialogosApp: true }); await APPS.bicitaller.cuentas(t);
  const b = (await t.sim.su('select id from public.talleres limit 1'))[0].id, c = (await t.sim.su("select id from public.perfiles where email='ciclista@x.cl'"))[0].id;
  const res = (h, e, ab) => `insert into public.reservas(taller_id,servicio_nombre,precio,fecha,hora,hora_fin,nombre,telefono,bici,cliente_id,origen,estado,abono_monto,abono_estado,total,token) values('${b}','Mantención completa con desarme',1189990,(now() at time zone 'America/Santiago')::date,'${h}:00','${h + 1}:00','Maximiliano Contreras Valenzuela','+56912345678','Trek Marlin 7 Gen 3 aro 29 negra','${c}','cliente','${e}',150000,'${ab}',1204990,'${TK}${h}');`;
  execSync('psql -h /var/tmp/pgb -p 54329 -U postgres -q -v ON_ERROR_STOP=1 -d ' + DB, { input: 'set session_replication_role=replica;' + res(10, 'en_revision', 'en_revision') + res(12, 'esperando_repuesto', 'pagado') + res(14, 'cancelada', 'devolver') +
    `insert into public.repuestos(taller_id,nombre,precio,stock,minimo) values('${b}','Cadena Shimano XT 12 velocidades 126 eslabones',1045990,2,3);` });
  const { page: p } = await t.nuevo(); await p.setViewportSize({ width: +process.env.ANCHO, height: 740 }); await p.emulateMedia({ colorScheme: 'light' });
  const ir = async (u, w = 1800) => { await p.goto('about:blank'); await p.goto(t.base + u); await p.waitForTimeout(w); await t.sinModales(p); };
  const entrar = async (m) => { await ir('/'); await p.fill('input[type=email]:visible', m); await p.fill('input[type=password]:visible', 'clave123'); await p.press('input[type=password]:visible', 'Enter'); await p.waitForTimeout(3000); await t.sinModales(p); };
  const sec = async (k) => { await ir('/taller/'); await p.locator('nav.tabs > button', { hasText: 'Más' }).first().evaluate((x) => x.click()); await p.waitForTimeout(700); await p.evaluate((x) => document.querySelector('#mSeg [data-m="' + x + '"]').click(), k); await p.waitForTimeout(1500); };
  const lado = (s) => p.evaluate((q) => [...document.querySelectorAll(q)].filter((x) => x.getClientRects().length).map((x) => { const r = x.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height, d: r.right }; }), s);
  // El blanco sobre el verde espera la decisión de Josué: no cuenta aquí.
  const med = async (tipo) => (await medir(p)).filter((x) => x[0] === tipo && !/#ffffff sobre #16a34a/.test(x[2])).map((x) => x[1] + ' ' + x[2]);
  const control = async (n, f) => { try { await f(); } catch (e) { ok(false, n + ': ' + e.message.split('\n')[0]); } };
  const icono = (re) => p.evaluate((q) => { const x = [...document.querySelectorAll('button')].find((y) => new RegExp(q).test(y.textContent) && y.offsetParent && y.querySelector('.ic-e')); return [getComputedStyle(x.querySelector('.ic-e')).color, getComputedStyle(x).color]; }, re);

  await control('Tu reserva', async () => { await ir('/r/?t=' + TK + '14'); const l = await med('contraste'); ok(!l.length, '/r/: letra legible en claro ' + l.slice(0, 1)); });
  await entrar('taller@x.cl');
  await control('Hoy', async () => {
    await ir('/taller/', 2300); const w = await p.evaluate(() => Math.min(...[...document.querySelectorAll('.card.clic .sub')].filter((x) => x.getClientRects().length).map((x) => x.getBoundingClientRect().width / x.closest('.card').clientWidth))); ok(w > 0.8, 'Hoy: los datos de la reserva usan todo el ancho (' + Math.round(w * 100) + ' %)');
    const g = await icono('Activar Premium'); ok(g[0] === g[1], 'Hoy: la ⭐ de "Activar Premium" se ve');
    const x = await med('contraste'); ok(!x.length, 'Hoy: letra legible en claro ' + x.slice(0, 1)); const m = await lado('.tj .btns button, #hMecs button'); ok(m.length && m.every((y) => y.h >= 39.5), 'Tablero: botones de 40 px (' + Math.min(...m.map((y) => y.h)) + ')');
  });
  await control('Agenda', async () => { await ir('/taller/#agenda'); await p.locator('nav.tabs > button', { hasText: 'Agenda' }).first().evaluate((x) => x.click()); await p.waitForTimeout(900); const l = await lado('#v-agenda > .row > *'), h = l.map((x) => Math.round(x.h)); ok(h.length > 1 && Math.max(...h) - Math.min(...h) <= 1, 'Agenda: fecha y botones de la misma altura (' + h + ')'); });
  await control('Órdenes', async () => { await sec('ordenes'); const l = await med('palabra'), q = await med('contraste'), f = await lado('.fila-o'); ok(f.length && !l.length && !q.length, 'Órdenes: nombre sin partir y datos legibles ' + l.concat(q).slice(0, 1)); });
  await control('Repuestos', async () => { await sec('stock'); const g = await lado('li[data-rp] > .grow'), k = await lado('li[data-rp] > button'); ok(g.length && g.every((x) => x.w > 150) && new Set(k.slice(0, 3).map((x) => Math.round(x.y))).size === 1, 'Repuestos: el nombre cabe y los 3 botones van juntos (' + g.map((x) => Math.round(x.w)) + ' px)'); });
  await control('Puntos', async () => { await sec('puntos'); const l = await med('altura'); ok(!l.length, 'Puntos: ✕ de la altura del campo ' + l.slice(0, 1)); });
  await control('Perfil', async () => { await sec('perfil'); const l = await med('palabra'); ok(!l.length, 'Perfil: "Aparecer en el directorio" de corrido ' + l.slice(0, 1)); });
  await control('Recibir bici', async () => { await ir('/taller/', 2000); await p.locator('#hOrden').evaluate((x) => x.click()); await p.waitForTimeout(1300); const d = (await lado('dialog[open]'))[0], l = await lado('dialog[open] .cfxi input, dialog[open] .cfxi textarea, dialog[open] .cfxi-firma'); const m = Math.max(...l.map((x) => x.d)); ok(l.length > 5 && m <= d.d - 8, 'Recibir bici: el ingreso cabe en la ventana (' + Math.round(m) + ' de ' + Math.round(d.d) + ' px)'); });
  await ir('/'); await p.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
  await control('Cliente', async () => { await entrar('ciclista@x.cl'); await ir('/cliente/', 2200); const l = await med('palabra'); ok((await lado('#activas .card')).length && !l.length, 'Inicio del ciclista: fecha de la reserva sin partir ' + l.slice(0, 1)); });
  await t.cerrar(); console.log(mal ? mal + ' con problema' : 'TODO OK'); process.exit(mal ? 1 : 0);
})();
