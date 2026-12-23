// 📐 G228 3/6 · Reservaki: lo que se arregló sigue parejo. Cada control falla con el diseño anterior.
//   Uso: node g228p3.js   (RAIZ=/otra/carpeta para mirar una copia vieja)
process.env.ANCHO = process.env.ANCHO || '320';
const { execSync } = require('child_process'), { abrir } = require('./h'), { APPS } = require('./pulido'), { medir } = require('./alineado');
const H = process.env.RAIZ || '/home/user', A = H + '/reservaki', DB = 'g228p3' + (process.env.RAIZ ? 'v' : ''), TK = 'tokg228aaaaaaaaaaaaaaaaaaaaaaaaaaa';
(async () => {
  let mal = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) mal++; };
  execSync(__dirname + '/base.sh ' + A + ' ' + DB, { stdio: 'ignore' });
  const t = await abrir(A, DB, { dialogosApp: true }); await APPS.reservaki.cuentas(t);
  const b = (await t.sim.su('select id,owner_id,codigo from public.barberias limit 1'))[0], c = (await t.sim.su("select id from public.profiles where role='client' limit 1"))[0].id;
  const hora = (h) => `(date_trunc('day',now() at time zone 'America/Santiago')+interval '${h} hours') at time zone 'America/Santiago'`;
  const res = (h, e, tk) => `insert into public.reservas(barberia_id,barbero_id,cliente_id,cliente_nombre,cliente_tel,inicio,fin,servicios,total,abono,estado,token,expira_at) values('${b.id}','${b.owner_id}','${c}','Ana Pérez','+56912345678',${hora(h)},${hora(h + 0.8)},'[{"id":"x","nombre":"Corte","precio":1189990,"duracion":45}]',1189990,4000,'${e}','${tk}',now()+interval '20 minutes');`;
  execSync('psql -h /var/tmp/pgb -p 54329 -U postgres -q -v ON_ERROR_STOP=1 -d ' + DB, { input: 'set session_replication_role=replica;' + res(10, 'atendida', TK) + res(12, 'por_aprobar', TK + '2') + res(13, 'agendada', TK + '3') +
    `insert into public.caja(barberia_id,barbero_id,servicio,monto,medio,cliente_nombre,propina) values('${b.id}','${b.owner_id}','Corte',9189990,'efectivo','Ana',0);` +
    `insert into public.messages(sender,recipient,body,created_at) values('${c}','${b.owner_id}','Hola',now());` });
  const { page: p } = await t.nuevo(); await p.setViewportSize({ width: +process.env.ANCHO, height: 740 }); await p.emulateMedia({ colorScheme: 'light' });
  const ir = async (u, w = 1800) => { await p.goto('about:blank'); await p.goto(t.base + u); await p.waitForTimeout(w); await t.sinModales(p); };
  const toca = async (s, i = 0, w = 1000) => { await p.locator(s).nth(i).evaluate((x) => x.click(), null, { timeout: 5000 }); await p.waitForTimeout(w); };
  const lado = (s) => p.evaluate((q) => [...document.querySelectorAll(q)].filter((x) => x.getClientRects().length).map((x) => { const r = x.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height, d: r.right, b: r.bottom }; }), s);
  const lineas = (s) => p.evaluate((q) => [...document.querySelectorAll(q)].filter((x) => x.getClientRects().length).map((x) => { const r = document.createRange(); r.selectNodeContents(x); return new Set([...r.getClientRects()].map((y) => Math.round(y.top))).size; }), s);
  // Blanco sobre el dorado o el verde de la app espera la decisión de Josué: no cuenta aquí.
  const letra = async () => (await medir(p)).filter((x) => x[0] === 'contraste' && !/#ffffff sobre #(b07d2b|16a34a)|#f3ecdf sobre/.test(x[2])).map((x) => x[1] + ' ' + x[2]);
  const control = async (n, f) => { try { await f(); } catch (e) { ok(false, n + ': ' + e.message.split('\n')[0]); } };

  await control('Reserva pública', async () => {
    await ir('/b/?b=' + b.codigo); const l = await lineas('.tabla td:first-child'); ok(l.length >= 7 && l.every((x) => x === 1), '/b/ horario: "Miércoles" sin partir (' + l + ')');
    const c = await letra(); ok(!c.length, '/b/: letra legible en claro ' + c.slice(0, 1));
  });
  await control('Tu reserva', async () => { await ir('/r/?t=' + TK); const l = await lado('.estrellas.grande button'), k = (await lado('.estrellas.grande'))[0]; ok(l.length === 5 && l[4].d <= k.d + 1 && l[4].d <= p.viewportSize().width - 16, '/r/: las 5 estrellas caben en la tarjeta (' + Math.round((l[4] || {}).d) + ' px)'); });
  await ir('/'); await p.fill('input[type=email]:visible', 'dueno@x.cl'); await p.fill('input[type=password]:visible', 'clave123'); await p.press('input[type=password]:visible', 'Enter'); await p.waitForTimeout(3000); await t.sinModales(p);
  await control('Aprobar', async () => {
    await ir('/equipo/', 2200); const c = await p.evaluate(() => { const x = [...document.querySelectorAll('button')].find((x) => /Aprobar/.test(x.textContent) && x.offsetParent); return [getComputedStyle(x.querySelector('.ic-e')).color, getComputedStyle(x).color]; });
    ok(c[0] === c[1], 'Inicio: el ✅ de "Aprobar" se ve (' + c[0] + ')');
  });
  await control('Mes', async () => { await ir('/equipo/#agenda'); await toca('[data-vi=mes]'); const l = await lado('.mes .d'), f = {}; l.forEach((x) => (f[Math.round(x.y)] = f[Math.round(x.y)] || []).push(x.h)); const d = Math.max(...Object.values(f).map((x) => Math.max(...x) - Math.min(...x))); ok(l.length >= 28 && d < 1.5 && Object.keys(f).length <= 6, 'Agenda, mes: días parejos (' + d.toFixed(1) + ' px de diferencia)'); });
  await control('Dictado', async () => { await ir('/equipo/#agenda'); await toca('#cNueva'); const a = (await lado('.dictado input'))[0], m = (await lado('.dictado [data-mic]'))[0]; ok(Math.abs(a.h - m.h) < 1.5, 'Agendar: el campo y el micrófono, de la misma altura (' + a.h + ' y ' + m.h + ')'); });
  await control('Caja', async () => { await ir('/equipo/#caja', 2200); const l = await lineas('.stats b'), z = await p.evaluate(() => [...document.querySelectorAll('.stats .card')].filter((x) => x.scrollWidth > x.clientWidth + 1).length), n = await lado('.stats > .card'); const f = {}; n.forEach((x) => { const k = Math.round(x.y); f[k] = (f[k] || 0) + x.w; }); const a = Object.values(f); ok(l.length && l.every((x) => x === 1) && !z && a.length < n.length && Math.max(...a) - Math.min(...a) < 16, 'Caja: montos enteros, dos cifras por fila (' + a.map(Math.round) + ')'); });
  await control('Servicios', async () => { await ir('/equipo/#servicios'); const l = await lado('.serv .orden > button'); ok(l.length > 1 && l.every((x) => Math.abs(x.h - 40) < 1 && Math.abs(x.w - 40) < 1), 'Servicios: ↑ y ✏️ iguales, de 40 px (' + (l[0] || {}).w + '×' + (l[0] || {}).h + ')'); });
  await control('Premium', async () => {
    await ir('/equipo/#equipo'); await toca('li[data-b]', 1); const r = await p.evaluate(() => [...document.querySelectorAll('.panel div.plata:not(.card), .panel label.plata')].filter((x) => x.offsetParent).map((x) => parseFloat(getComputedStyle(x).paddingLeft)));
    ok(r.length && r.every((x) => x >= 10), 'Ficha del barbero: lo 🔒 Premium va en su marco, sin pegarse al borde (' + r + ')');
  });
  await control('Chat', async () => {
    await ir('/equipo/#chat'); await toca('#v-chat li'); const i = (await lado('.chat-input'))[0], n = (await lado('nav.cfx-barra'))[0], e = (await lado('.chat-input button'))[0];
    ok(i.b <= n.y + 1, 'Chat: se escribe a la vista, no detrás de la barra (' + Math.round(n.y - i.b) + ' px)'); ok(e.w >= 40, 'Chat: "Enviar" de 40 px o más (' + Math.round(e.w) + ')');
  });
  await t.cerrar(); console.log(mal ? mal + ' con problema' : 'TODO OK'); process.exit(mal ? 1 : 0);
})();
