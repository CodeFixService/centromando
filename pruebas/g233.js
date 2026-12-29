// G233 · 💰 Free y Pro sin módulos · 🧹 planes listos · los módulos quedan APAGADOS y se lanzan uno a uno. Uso: node g233.js [app…]   (FALLA con el código viejo)
//   Por cada app: vista previa → aplicar → Free solo con los gratis → Pro conserva lo suyo hasta su vencimiento → lanzar 1 → sale en la tienda →
//   precio Free / Pro (−20 %) → pago aprobado → activo → vence → se apaga → renovar · combos fuera de la venta · deshacer. Luego 1 vista del CM (celular).
const { execSync } = require('child_process');
const { abrir } = require('./h'); const { APPS, entrar } = require('./apps6');
let fallas = 0; const ok = (c, m) => { if (!c) fallas++; console.log((c ? '✓ ' : '✗ ') + m); };
const GRATIS = { despega: ['calificaciones', 'chat', 'contador'], barberia: ['contador', 'portafolio', 'resenas'], billetera: ['acuerdo', 'contador'], bicitaller: ['contador', 'pasaporte', 'resenas'], estaciona: ['avisame', 'contador'] };
// Cómo dejar Premium (20 días) a la cuenta, y un módulo que hoy viene con su plan.
const PRO = { despega: ["update public.profiles set plan = 'pro', pro_until = $2 where id = $1", 'cupones'], barberia: ["update public.profiles set plan = 'premium', premium_until = $2 where id = $1", 'sellos'],
  billetera: ['update public.negocios set premium_hasta = $2, en_prueba = false, prueba_hasta = null where id = $1', 'cierre_caja'], bicitaller: ['update public.talleres set premium_hasta = $2 where owner_id = $1', 'mantencion'],
  estaciona: ['update public.perfiles set premium_hasta = $2 where id = $1', 'destacar'] };
(async () => {
  const cuales = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(GRATIS);
  for (const app of cuales) {
    const [repo, db, prep] = APPS[app];
    const inst = execSync(__dirname + '/base.sh ' + repo + ' ' + db + ' 2>&1').toString(); if (/ERROR/.test(inst)) { ok(false, app + ' instala: ' + inst.slice(0, 400)); continue; }
    const t = await abrir(repo, db), su = t.sim.su;
    try {
      const [, email] = await prep(t); const uno = async (q, a) => Object.values((await su(q, a))[0] || {})[0];
      const cta = await uno('select id from auth.users where email = $1', [email]);
      const admin = async () => { for (const f of ['public.cfx_es_admin()', 'public.admin_check()', 'privado.solo_admin()']) if (await uno('select to_regprocedure($1)::text', [f])) {
        const ret = await uno('select pg_get_function_result(to_regprocedure($1))', [f]); await su(`create or replace function ${f} returns ${ret} language plpgsql as $$ begin ${ret === 'void' ? '' : 'return ' + (ret === 'boolean' ? 'true' : 'null') + ';'} end $$`);
      } }; await admin();
      const n = await uno('select public.cfx_negocio_cuenta($1)', [cta]);
      const como = async (q, a) => { const c = await t.sim.pool.connect(); try { await c.query("select set_config('request.jwt.claim.sub', $1, false)", [cta]); return Object.values((await c.query(q, a)).rows[0] || {})[0]; } finally { await c.query("select set_config('request.jwt.claim.sub', '', false)"); c.release(); } };
      // Como en producción: venta prendida y todo lanzado.
      await su(`update public.cfx_config set valor = valor || '{"activo": true, "prueba_dias": 0}' where clave = 'modulos_venta'`);
      await su("update public.cfx_modulos_registro set prendido = true, estado = 'activo'");
      await su("update public.cfx_modulos_registro set gratis_todos = true where clave = 'estudio'");  // algo que Josué regala fuera de la lista
      const hasta = new Date(Date.now() + 20 * 864e5).toISOString(), k = PRO[app][1];
      await su(PRO[app][0], [n, hasta]);
      const de = (m, x) => uno('select public.cfx_modulo_de($1, $2)', [m, x || n]);
      const usa = app === 'bicitaller' ? () => uno("select public.taller_recordar_puede((select id from public.talleres where owner_id = $1))", [n]) : app === 'estaciona' ? () => uno('select public._destaca(p) from public.perfiles p where id = $1', [n])
        : app === 'barberia' ? () => uno("select public.bar_tiene('sellos', (select id from public.barberias where owner_id = $1))", [n]) : () => de(k);

      const P = await uno('select public.cfx_modulos_plan_propuesta()'), S = (x) => P.modulos.filter((m) => m.sugerida === x).map((m) => m.clave).sort();
      ok(P.version === 233 && S('free').join() === GRATIS[app].join() && S('premio').length === 0 && P.modulos.find((m) => m.clave === 'estudio').sugerida === 'igual' && P.combos.length === 3,
        app + ' 1) vista previa: gratis ' + S('free').join(', ') + ' · apagados ' + S('espera').length + ' · "estudio" que regala él: igual · combos que salen ' + P.combos.length);
      if (app === 'despega') ok(['courier', 'dominio', 'mercadolibre', 'sucursales'].every((x) => P.modulos.find((m) => m.clave === x).precio_nuevo === 1990), app + ' 1b) los 4 grandes a $1.990');
      const antes = await su('select clave, estado, prendido, gratis_todos, premium, precio from public.cfx_modulos_registro order by clave');
      const teniaPlan = app === 'despega' || app === 'billetera' ? (await su('update public.cfx_modulos_registro set premium = true where clave = $1', [k]), true) : false;
      const u0 = await usa();
      await su('select public.cfx_modulos_plan_aplicar()');
      const d1 = await uno('select hasta from public.cfx_modulos_negocio where negocio = $1 and modulo = $2', [n, k]);
      ok(u0 && await usa() && d1 && Math.abs(new Date(d1) - new Date(hasta)) < 5 * 864e5, app + ' 2) Pro con ' + k + ' de antes: lo sigue usando hasta que vence su plan (' + (d1 && new Date(d1).toISOString().slice(0, 10)) + ')');
      // Otro sin nada = cuenta nueva: se simula borrando lo suyo y el plan.
      await su('delete from public.cfx_modulos_negocio where negocio = $1', [n]); await su('delete from public.cfx_modulos_historial where negocio = $1', [n]); await su(PRO[app][0], [n, null]);
      if (app === 'despega') await su("update public.profiles set plan = 'free' where id = $1", [n]); if (app === 'barberia') await su("update public.profiles set plan = 'free' where id = $1", [n]);
      const mios = async () => (await su('select clave from public.cfx_modulos_registro where public.cfx_modulo_de(clave, $1) order by clave', [n])).map((x) => x.clave);
      const f1 = (await mios()).filter((x) => x !== 'estudio');
      const T1 = await como('select public.cfx_modulos_tienda()');
      const enT = (T, m) => (T.modulos || []).some((x) => x.clave === m);
      ok(f1.join() === GRATIS[app].join() && !(await usa()) && !(T1.packs || []).length && !enT(T1, k), app + ' 3) Free nuevo: solo ' + f1.join(', ') + ' · tienda: sin combos ni ' + k);
      await su(PRO[app][0], [n, hasta]);
      const f2 = (await mios()).filter((x) => x !== 'estudio');
      ok(f2.join() === GRATIS[app].join() && !(await usa()), app + ' 4) Pro nuevo: ningún módulo incluido (' + f2.join(', ') + ')');
      // Lanzar uno
      await su('select public.cfx_modulo_lanzar($1)', [k]);
      const T2 = await como('select public.cfx_modulos_tienda()'), pp = await uno('select public.cfx_modulo_precio_neg($1, $2)', [k, n]);
      const otros = (T2.modulos || []).filter((x) => !GRATIS[app].concat('estudio').includes(x.clave)).map((x) => x.clave);
      ok(enT(T2, k) && otros.join() === k && !(await usa()), app + ' 5) al lanzar ' + k + ': sale solo ese en la tienda (' + otros.join() + ') y sigue con candado');
      await su(PRO[app][0], [n, null]); if (app === 'despega' || app === 'barberia') await su("update public.profiles set plan = 'free' where id = $1", [n]);
      const pf = await uno('select public.cfx_modulo_precio_neg($1, $2)', [k, n]);
      const num = (x) => typeof x === 'object' && x ? (x.precio ?? x.total) : +x;
      ok(num(pf) === 990 && num(pp) === 792, app + ' 6) precio: Free $' + num(pf) + ' · Pro $' + num(pp));
      const cr = await uno('select public.cfx_crece_app($1)', [n]); const cm = await como('select public.cfx_crece_para_mi()');
      ok(cr && Array.isArray(cr.uso) && Array.isArray(cr.senales) && !(cm && cm.error), app + ' 7) 📈 crece: ' + JSON.stringify(cr.uso.map((x) => x.t + ' ' + x.n + '/' + x.de)));
      // Comprar → activo → vence → apagado → renovar
      const paga = async (que) => { const id = await uno("insert into public.cfx_pagos (cuenta, email, rol, periodo, monto, medio, producto, meses) values ($1, 'a@x.cl', 'negocio', 'mensual', 990, 'transferencia', $2, 1) returning id", [cta, que]); return uno('select public.cfx_pago_aprobar($1, 30)', [id]); };
      const pg = await paga(k); const c1 = await usa() && pg.estado === 'aprobado';
      await su("update public.cfx_modulos_negocio set hasta = now() - interval '1 day' where negocio = $1", [n]); const c2 = await usa();
      await su('select public.cfx_modulos_dar($1, $2, 30, $3)', [n, k, 'pago']); const c3 = await usa();
      ok(c1 && !c2 && c3, app + ' 8) pagado: activo ' + c1 + ' · vencido: ' + c2 + ' · renovado: ' + c3);
      const nom = 'basico', antesB = (await mios()).length, vende = await uno('select public.cfx_venta_item_ok($1)', [nom]).catch((e) => e.message), pb = await paga(nom);
      ok(vende === false && pb.estado === 'aprobado' && (await mios()).length > antesB, app + ' 8b) combo retirado: ya no se compra, pero un pago que venía en camino se aprueba (' + antesB + ' → ' + (await mios()).length + ' módulos)');
      await su('delete from public.cfx_modulos_negocio where negocio = $1', [n]);
      // Reinstalar no revive nada
      execSync(`psql -h ${process.env.PGHOST || '/var/tmp/pgb'} -p ${process.env.PGPORT || 54329} -U postgres -v ON_ERROR_STOP=1 -q -d ${db} -f /tmp/instalar_${db}.sql 2>&1`, { maxBuffer: 1 << 28 });
      const T3 = await como('select public.cfx_modulos_tienda()');
      ok(!(T3.packs || []).length && await uno("select estado from public.cfx_modulos_registro where clave = 'ia'") === 'espera', app + ' 9) actualizar la base otra vez: combos siguen fuera y lo apagado sigue apagado');
      await admin(); await su('select public.cfx_modulos_plan_deshacer()').catch((e) => console.log(e.message));
      const des = await su('select clave, estado, prendido, gratis_todos, premium, precio from public.cfx_modulos_registro order by clave');
      const dif = des.filter((x, i) => JSON.stringify({ ...x, premium: teniaPlan && x.clave === k ? antes[i].premium : x.premium }) !== JSON.stringify(antes[i])).map((x) => x.clave);
      const T4 = await como('select public.cfx_modulos_tienda()');
      ok(!dif.length && (T4.packs || []).length === 3, app + ' 10) ↩️ deshacer: todo como antes' + (dif.length ? ' ✗ ' + dif : '') + ' · combos ' + (T4.packs || []).length);
      const er = await su("select * from public.cfx_errores where mensaje ilike '%sql%' or true order by 1 desc limit 3").catch(() => []); if (er.length) console.log('   errores anotados:', JSON.stringify(er).slice(0, 500));
    } catch (e) { ok(false, app + ' se cortó: ' + e.message + ' ' + String(e.where || '').slice(0, 300)); } finally { await t.cerrar(); }
  }
  // Pantallas: vista previa del CM y 📈 en la app (320 px, oscuro) con la propuesta real de Reservaki.
  {
    const { chromium } = require('playwright'), path = require('path'), CM = path.join(__dirname, '..'), fs = require('fs');
    const psql = (q) => execSync(`psql -h ${process.env.PGHOST || '/var/tmp/pgb'} -p ${process.env.PGPORT || 54329} -U postgres -tA -q -d ${APPS.barberia[1]}`, { input: q }).toString().trim();
    const PR = psql("create or replace function public.cfx_es_admin() returns void language plpgsql as $$ begin end $$; select public.cfx_modulos_plan_propuesta()").split('\n').pop(), CMJ = psql('select public.cfx_modulos_cm()');
    const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 320, height: 740 }, colorScheme: 'dark', deviceScaleFactor: 2 }), er = []; p.on('pageerror', (e) => er.push(String(e))); p.setDefaultTimeout(6000);
    await p.setContent('<html class="cfx-oscuro" data-tema="oscuro"><body><main id="z"></main></body></html>');
    for (const f of ['nucleo/tema.css', 'shared/styles.css']) if (fs.existsSync(CM + '/' + f)) await p.addStyleTag({ path: CM + '/' + f });
    await p.evaluate(() => { window.App = { esc: (x) => String(x ?? '').replace(/[&<>"]/g, (c) => '&#' + c.charCodeAt(0) + ';'), toast: (x) => { window.T = x; }, modal: () => {}, confirmar: async (x) => { window.Q = x; return true; } }; });
    await p.addScriptTag({ path: CM + '/admin/modulos.js' });
    await p.evaluate(([PR, C]) => { window.LL = []; ModulosCM.render(document.getElementById('z'), { nombre: 'Reservaki', rpc: async (f, a) => { LL.push([f, a]); return f === 'cfx_modulos_plan_propuesta' ? PR : C; } }); }, [JSON.parse(PR), JSON.parse(CMJ)]);
    await p.waitForTimeout(500); await p.click('text=🚀 Lanzar'); await p.click('#lzMas > summary'); await p.click('#lzVer'); await p.waitForSelector('#lzOk');
    const v = await p.evaluate(() => ({ t: document.querySelector('#lzPrev').innerText.replace(/\s+/g, ' '), w: document.documentElement.scrollWidth, dud: document.querySelectorAll('#lzPrev > label select').length }));
    fs.mkdirSync(__dirname + '/capturas', { recursive: true }); await p.locator('#lzPrev').screenshot({ path: __dirname + '/capturas/g233-cm.png' });
    await p.click('#lzOk'); await p.waitForTimeout(300);
    const w = await p.evaluate(() => ({ q: window.Q, l: LL.filter((x) => x[0] === 'cfx_modulos_plan_aplicar').map((x) => x[1]) }));
    await p.click('text=💲 Precios'); await p.waitForTimeout(300); const pv = await p.locator('[data-pventa]').count(); await p.screenshot({ path: __dirname + '/capturas/g233-precios.png', fullPage: true });
    ok(/Gratis para todos · 3/.test(v.t) && /Apagados/.test(v.t) && /Sin módulos incluidos/.test(v.t) && /Decide tú · 1/.test(v.t) && v.dud === 1 && /combos/.test(v.t) && v.w <= 320 && w.l.length === 1 && w.l[0].p_elecciones.estudio === 'igual' && pv === 3 && !er.length,
      'CM) vista previa y precios a 320 px ' + JSON.stringify({ ...v, q: w.q, pv, er }).slice(0, 900));
    await b.close();
  }
  console.log(fallas ? '\n✗ ' + fallas + ' falla(s)' : '\n✅ G233 OK'); process.exit(fallas ? 1 : 0);
})();
