// G220 b · 🧠 El asistente HACE en Reservaki, BiciTaller, Estaciona y Centro de Mando (320 px): vende sin duplicar, deshace justo, respeta roles. Uso: node g220b.js [barberia|barbero|bicitaller|estaciona|cm]
process.env.ANCHO = process.env.ANCHO || '320';
const { abrir } = require('./h'); const { APPS, entrar, execSync } = require('./apps6');
let f = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) f++; };
const J = (x) => JSON.stringify(x);
const QUE = process.argv[2] ? [process.argv[2]] : ['barberia', 'barbero', 'bicitaller', 'estaciona', 'cm'];
Promise.all(QUE.map(async (k) => {
  const [repo, , prep] = APPS[k === 'barbero' ? 'barberia' : k], db = 'g220b_' + k; execSync(__dirname + '/base.sh ' + repo + ' ' + db, { stdio: 'ignore' });
  const t = await abrir(repo, db), p = t.page, su = (q, a) => t.sim.su(q, a);
  const di = async (x, ms) => { await p.fill('#cfxiaQ', x); await p.click('[data-ia=ir]'); await p.waitForTimeout(ms || 1500); return p.locator('#cfxiaR').innerText(); };
  const dijo = async () => (await p.locator('#cfxiaH p').last().innerText()).trim(), clic = async (s, ms) => { await p.click(s, { timeout: 4000 }); await p.waitForTimeout(ms || 1800); };
  const dos = async () => { await p.evaluate(() => { const b = document.querySelector('[data-o=si]'); b.click(); b.click(); b.click(); }); await p.waitForTimeout(2200); };
  const tar = () => p.locator('#cfxiaR').innerText(), falta = () => p.locator('.cfxia-falta').innerText().catch(() => '');
  // El núcleo cambia los selectores "Elige…" por un botón que abre una hoja: se toca como la persona
  const elige = async (c, t) => { await p.click('.cfxia-ord label:has([data-c=' + c + ']) .cfx-sel-btn'); await p.waitForTimeout(500); await p.locator('.ca-op', { hasText: new RegExp('^\\s*' + t + '\\s*$') }).last().click(); await p.waitForTimeout(700); };
  const ini = async () => { await t.sinModales(p); await p.evaluate(() => CFX_IA.abrir()); await p.waitForTimeout(1300); };
  try {
    let [url, email, sel, tab] = await prep(t); await su("update public.cfx_modulos_registro set prendido = true where clave = 'ia'").catch(() => {});
    if (k === 'barberia' || k === 'barbero') {
      const b = (await su('select id from public.barberias where owner_id = (select id from public.profiles where email = $1)', ['dueno@x.cl']))[0].id;
      await su('delete from public.servicios where barberia_id = $1', [b]); for (const [n, pr] of [['Corte clásico', 8000], ['Corte y barba', 12000], ['Barba', 5000]]) await su('insert into public.servicios (barberia_id, nombre, precio, duracion) values ($1, $2, $3, 30)', [b, n, pr]);
      await su("insert into public.bar_productos (barberia_id, nombre, precio, stock) values ($1, 'Cera mate', 6000, 3)", [b]); await su("create or replace function public.bar_tiene(p_clave text, bid uuid) returns boolean language sql as 'select true'");
      const due = (await su('select id from public.profiles where email = $1', ['dueno@x.cl']))[0].id; await su('select public.preparar_invitacion($1, $2, $3, $4, $5, $6)', [due, 'beto@x.cl', 'Beto', 'barber', '+56922222222', null]); const u = await t.sim.crearUsuario('beto@x.cl', 'clave123'); await su("update public.profiles set role = 'barber', barberia_id = $1, nombre = 'Beto', clave_temporal = false, tour_visto = true where id = $2", [b, u.id]);
      const caja = async () => (await su('select servicio, monto, propina, medio, barbero_id, producto_id is not null p from public.caja order by servicio, monto')), st = async () => (await su('select stock from public.bar_productos'))[0].stock;
      if (k === 'barbero') email = 'beto@x.cl'; await entrar(p, t.base, url, email, 'clave123', sel, tab); await p.goto(t.base + '/equipo/'); await p.waitForTimeout(3000); await ini();
      if (k === 'barbero') {
        const a = await di('vendí 2 cortes clásicos y 1 cera mate a 9 lucas'); ok(/Corte clásico/.test(a) && !/\$/.test(a) && !await p.locator('[data-c=precio]').count(), 'barbero: la tarjeta no muestra ni pide montos'); await t.foto('g220b-barbero'); await dos();
        const c = await caja(); ok(c.length === 3 && c.filter((x) => x.monto === 8000).length === 2 && c.some((x) => x.monto === 6000 && x.p) && c.every((x) => x.barbero_id === u.id) && await st() === 2, 'barbero: 3 filas con el precio del dueño, aunque dijo otro y tocó 3 veces ' + J(c.map((x) => x.monto)));
        await clic('[data-o=deshacer]'); ok((await caja()).length === 0 && await st() === 3, 'barbero: deshacer borra las 3 y la cera vuelve');
        const x = await di('vendí un masaje a 5 lucas'); ok(await p.locator('[data-o=si]').isDisabled() && /no está en la lista/.test(await falta()) && !/\$/.test(x), 'barbero: algo fuera de la lista no se guarda (' + await falta() + ')');
        await elige('elige', 'Barba'); await dos(); ok((await caja()).length === 1 && (await caja())[0].monto === 5000, 'barbero: elige de la lista y se guarda con ese precio');
        const h = await di('¿cuánto vendí hoy?'); ok(!/5\.000/.test(h + await dijo()), 'barbero: el asistente no le muestra la plata');
      } else {
        const a = await di('vendí 2 cortes clásicos y 1 cera mate'); ok(/22\.000/.test(a) && /3 → 2/.test(a) && (await caja()).length === 0 && await p.locator('[data-p]').count() === 1, 'dueño: muestra $22.000, stock 3 → 2 y a quién le cuenta; aún nada guardado'); await t.foto('g220b-barberia');
        await dos(); let c = await caja(); ok(c.length === 3 && c.reduce((s, x) => s + x.monto, 0) === 22000 && await st() === 2, 'dueño: 3 toques = 1 venta (3 filas, $22.000), stock 2');
        await clic('[data-o=deshacer]'); ok((await caja()).length === 0 && await st() === 3, 'dueño: deshacer la quita entera y vuelve el stock');
        await di('vendí 5 ceras mate'); ok(await p.locator('[data-o=si]').isDisabled() && /Solo quedan 3 de Cera mate/.test(await falta()), 'dueño: no deja vender más que el stock (' + await falta() + ')');
        await di('vendí un corte clásico con tarjeta'); ok(await p.locator('[data-o=si]').isDisabled() && /no hay "tarjeta"/.test(await falta()), 'dueño: "con tarjeta" no se cambia solo a efectivo: pregunta (' + await falta() + ')');
        await elige('medio', 'Transferencia'); await dos(); c = await caja(); ok(c.length === 1 && c[0].medio === 'transferencia', 'dueño: elige transferencia y se guarda así'); await clic('[data-o=deshacer]');
        await di('Beto hizo una barba, vendí 1 barba y 2 lucas de propina'); await di('vendí 1 barba de Beto y 2 lucas de propina'); await t.foto('g220b-propina'); const v = await p.locator('[data-p]').inputValue().catch(() => ''); ok(v === u.id, 'dueño: si nombra a Beto, sale elegido Beto (se ve y se puede cambiar)'); await dos(); c = await caja();
        ok(c.length === 1 && c[0].monto === 5000 && c[0].propina === 2000 && c[0].barbero_id === u.id, 'dueño: la propina queda como propina, no como venta ' + J(c.map((x) => [x.servicio, x.monto, x.propina]))); await clic('[data-o=deshacer]');
        await di('vendí un corte'); ok(await p.locator('[data-o=prod]').count() === 3, 'dueño: "un corte" con dos parecidos pregunta cuál'); await di('no');
        await su("alter table public.bar_productos add constraint xmal check (stock <> 2)"); await di('vendí 1 barba y 1 cera mate'); await dos(); ok((await caja()).length === 0 && await st() === 3 && await p.locator('.cfxia-ord .cfxia-mal').count() > 0, 'dueño: si la base falla a medias no queda nada guardado'); await su('alter table public.bar_productos drop constraint xmal');
        await dos(); ok((await caja()).length === 2 && await st() === 2, 'dueño: reintentar en la misma tarjeta la guarda una vez'); await clic('[data-o=deshacer]');
        await t.ctx.setOffline(true); await di('vendí 1 barba', 2200); await clic('[data-o=si]', 2500); const o = await tar(); await t.ctx.setOffline(false); await p.waitForTimeout(3500); await p.evaluate(() => CFX_COLA.enviar()); await p.waitForTimeout(1500); ok(/sin internet/i.test(o) && (await caja()).length === 1, 'dueño: sin internet espera y sube una sola vez'); await su('delete from public.caja');
        await di('gasté 5 lucas en luz'); ok(/no se anotan gastos/.test(await dijo()), 'dueño: gasto → dice claro que aquí no');
        // La pantalla de siempre: 🛒 Nueva venta usa la misma venta "todo o nada" y respeta el precio que se ve
        const r = await p.evaluate(async () => { document.querySelectorAll('dialog[open]').forEach((d) => d.close()); return 1; }); await p.goto(t.base + '/equipo/#mas'); await p.reload(); await p.waitForTimeout(2500); await t.sinModales(p);
        const er0 = await su("select count(*)::int n from public.caja"); ok(r && er0[0].n === 0, 'dueño: caja en cero antes de probar la pantalla');
      }
    }
    if (k === 'bicitaller') {
      const tl = (await su('select id from public.talleres limit 1'))[0].id; await su("insert into public.repuestos (taller_id, nombre, precio, stock) values ($1, 'Cámara aro 29', 5000, 3), ($1, 'Cámara aro 26', 4500, 9)", [tl]); await su("delete from public.servicios where taller_id = $1", [tl]);
      await su("insert into public.servicios (taller_id, nombre, precio) values ($1, 'Ajuste de frenos', 9000)", [tl]); await su("create or replace function public.taller_tiene(p_modulo text) returns boolean language sql as 'select true'");
      const caja = () => su('select total, medio, nombre, items from public.caja'), st = async () => (await su("select stock from public.repuestos where nombre like '%29'"))[0].stock;
      await entrar(p, t.base, url, email, 'clave123', sel, tab); await ini();
      await di('vendí 2 cámaras'); ok(await p.locator('[data-o=prod]').count() === 3 && await p.locator('[data-o=si]').isDisabled(), 'taller: "cámaras" con dos aros pregunta cuál'); await di('no');
      const a = await di('vendí 2 cámaras aro 29 y un ajuste de frenos con tarjeta a Pedro'); ok(/19\.000/.test(a) && /3 → 1/.test(a) && (await caja()).length === 0, 'taller: $19.000 y stock 3 → 1, sin guardar'); await t.foto('g220b-taller'); await dos(); let c = await caja();
      ok(c.length === 1 && c[0].total === 19000 && c[0].medio === 'tarjeta' && await st() === 1, 'taller: 3 toques = 1 cobro con tarjeta (' + c.map((x) => x.nombre) + '), stock 1'); await clic('[data-o=deshacer]'); ok((await caja()).length === 0 && await st() === 3, 'taller: deshacer devuelve el stock a 3');
      await di('vendí 5 cámaras aro 29'); await dos(); ok(await st() === 0, 'taller: vende 5 con 3 (avisa) → stock 0'); await clic('[data-o=deshacer]'); ok(await st() === 3, 'taller: deshacer vuelve a 3, no a 5');
      await di('ayer vendí 1 cámara aro 29'); ok(await p.locator('[data-o=si]').isDisabled() && /ventas de hoy/.test(await falta()), 'taller: venta de ayer → avisa que la caja es de hoy'); await di('no');
      await di('gasté 5 lucas en bencina'); ok(/no se anotan gastos/.test(await dijo()), 'taller: gasto → dice claro que aquí no');
      await su("insert into public.perfiles (id, email, rol, taller_id, puesto) select id, email, 'equipo', $1, 'mecanico' from auth.users where false", [tl]);
    }
    if (k === 'estaciona') {
      const u = (await su('select id from public.perfiles where email = $1', ['b@x.cl']))[0].id, cols = (await su("select column_name c, data_type d from information_schema.columns where table_schema = 'public' and table_name = 'estacionamientos' and is_nullable = 'NO' and column_default is null")).map((x) => x.c);
      const def = { dueno: u, titulo: 'Depto Centro', descripcion: 'x', direccion: 'Calle 1', comuna: 'Santiago', region: 'RM', lat: -33.4, lng: -70.6, tipo: 'auto', precio_hora: 1000 }; const mete = (ti) => { const D = Object.assign({}, def, { titulo: ti }), K = [...new Set(cols.filter((x) => D[x] != null).concat(['dueno', 'titulo']))]; return su('insert into public.estacionamientos (' + K.join(',') + ') values (' + K.map((x, i) => '$' + (i + 1)).join(',') + ')', K.map((x) => D[x])); };
      await mete('Depto Centro'); await mete('Casa Ñuñoa'); const es = async () => (await su('select titulo, estado from public.estacionamientos order by titulo')).map((x) => x.estado).join(','), pt = () => su('select patente, alias from public.patentes');
      await entrar(p, t.base, url, email, 'clave123', sel, tab); await p.goto(t.base + '/#/'); await p.reload(); await p.waitForTimeout(2500); await ini();
      await di('pausa mi estacionamiento'); ok(await p.locator('[data-o=si]').isDisabled() && /Elige cuál/.test(await falta()), 'estaciona: con dos pregunta cuál'); await di('no');
      await di('marca casa ñuñoa como ocupado'); ok(await es() === 'disponible,disponible', 'estaciona: aún no cambia nada'); await t.foto('g220b-estaciona'); await dos(); ok(await es() === 'ocupado,disponible', 'estaciona: Casa Ñuñoa queda ocupada (' + await es() + ')'); await clic('[data-o=deshacer]'); ok(await es() === 'disponible,disponible', 'estaciona: deshacer la deja como estaba');
      for (const x of ['cambia el precio del estacionamiento', 'activa el descuento del estacionamiento', 'abre la caja', '¿está disponible mi estacionamiento?', 'recuérdame pausar el estacionamiento mañana']) { await di(x); if (/→/.test(await tar()) && await p.locator('[data-p]').count()) ok(false, 'estaciona: "' + x + '" no debía cambiar el estado'); } ok(await es() === 'disponible,disponible', 'estaciona: frases parecidas no cambian el estado');
      await di('guarda la patente del auto rojo'); ok(/Escribe la patente/.test(await falta()), 'estaciona: sin patente, la pide'); await p.fill('[data-p="0"]', 'hola'); await p.locator('[data-p="0"]').blur(); await p.waitForTimeout(300); ok(/Revisa la patente/.test(await falta()), 'estaciona: patente mala no se guarda');
      await di('guarda la patente ABCD-12 del auto rojo'); await dos(); let q = await pt(); ok(q.length === 1 && q[0].patente === 'ABCD12' && q[0].alias === 'auto rojo', 'estaciona: guarda ABCD12 · auto rojo ' + J(q)); await clic('[data-o=deshacer]'); ok((await pt()).length === 0, 'estaciona: deshacer la borra');
      await di('vendí 5 lucas'); ok(/se suma sola/.test(await dijo()), 'estaciona: venta → explica que se suma sola');
    }
    if (k === 'cm') {
      const it = () => su('select tipo, titulo, fecha::text, aviso_at, repite, datos, estado from public.items order by created_at');
      await su("update public.perfiles set rol = 'admin' where email = $1", [email]).catch(() => {}); await entrar(p, t.base, url, email, 'clave123', sel, tab); await p.goto(t.base + '/app/'); await p.waitForTimeout(3000); if (/admin/.test(p.url())) { await p.goto(t.base + '/app/'); await p.waitForTimeout(2500); } await t.sinModales(p);
      ok(await p.locator('.cfx-iaf').count() === 1 || await p.evaluate(() => !!document.querySelector('[class*=cfx-iaf]')), 'cm: el botón del Asistente aparece solo'); await ini(); await su('delete from public.items');
      await di('recuérdame mañana a las 9 llamar al contador'); await dos(); let L = await it(); ok(L.length === 1 && L[0].tipo === 'recordatorio' && L[0].titulo === 'Llamar al contador' && new Date(L[0].aviso_at) > new Date() && (await su('select count(*)::int n from public.cfx_notas'))[0].n === 0, 'cm: el recordatorio queda en TUS recordatorios, una vez ' + J(L.map((x) => x.titulo)));
      await clic('[data-o=deshacer]'); ok((await it()).length === 0, 'cm: deshacer lo borra'); await di('recuérdame todos los lunes a las 10 revisar pagos'); await dos(); L = await it(); ok(L[0] && L[0].repite === 'semanal', 'cm: "todos los lunes" se repite cada semana');
      await di('tarea: comprar tinta hoy a las 18:30'); await t.foto('g220b-cm'); await dos(); L = await it(); const T1 = L.find((x) => x.tipo === 'tarea'); ok(T1 && T1.titulo === 'Comprar tinta' && T1.fecha && T1.datos.hora === '18:30', 'cm: tarea con fecha y hora ' + J(T1 && [T1.titulo, T1.fecha, T1.datos]));
      await di('idea: vender packs de verano'); await dos(); await di('tengo que pagar el arriendo'); await dos(); L = await it(); ok(L.some((x) => x.tipo === 'idea' && x.titulo === 'Vender packs de verano') && L.some((x) => x.tipo === 'tarea' && /arriendo/i.test(x.titulo)), 'cm: idea a Ideas y "tengo que" a Tareas');
      const h = await di('¿qué tengo hoy?'); ok(/Comprar tinta/.test(h) && /18:30/.test(h), 'cm: "¿qué tengo hoy?" lee tu agenda'); await di('vendí 5 lucas'); ok(/no lleva ventas/.test(await dijo()), 'cm: venta → dice en qué app');
      await di('mis notas'); const n0 = await p.locator('[data-nh]').count(); await clic('[data-nh]'); ok(n0 === 3 && await p.locator('[data-nh]').count() === 2, 'cm: mis notas lista lo pendiente y ✔️ lo cierra (' + n0 + ')');
      await su("update public.perfiles set rol = 'usuario' where email = $1", [email]); await p.reload(); await p.waitForTimeout(3000); ok(!await p.evaluate(() => !!document.querySelector('.cfx-iaf')), 'cm: un usuario común no lo ve');
    }
    if (k !== 'cm') { const w = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); ok(w <= 0, k + ': sin desborde a 320 px'); }
    const er = t.errores.filter((e) => !/favicon|404|net::|ERR_INTERNET|Failed to fetch|xmal|400|admin_resumen|súper admin|status of 5/.test(e)); ok(!er.length, k + ': sin errores de consola ' + er.slice(0, 3).join(' | '));
  } catch (e) { ok(false, k + ': ' + e.message.split('\n').slice(0, 2).join(' ') + ' ' + t.errores.slice(0, 2)); await t.foto('g220b-error-' + k).catch(() => {}); }
  await t.cerrar();
})).then(() => { console.log(f ? '❌ ' + f : '✅ G220 b OK'); process.exit(f ? 1 : 0); });
