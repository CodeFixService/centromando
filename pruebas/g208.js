// G208 · 🧠 CFX_IA bloques 1-3: acciones universales, entender texto y foto → datos (núcleo ia.js + módulo 'ia').
// 3 verificaciones, todas FALLAN con el código viejo (no existe ia.js, ni el módulo 'ia', ni la categoría Inteligencia):
//   1) en las 5 apps con módulos la ficha 'ia' existe, llega APAGADA y cae en la categoría 'inteligencia' (cfx_modulos_categorias la trae);
//   2) motor puro (sin navegador): extraer() saca fecha/hora/monto/nombre/RUT/patente del español de Chile, entender() elige la opción
//      correcta y leerTexto() arma el cuaderno de fiados y la boleta;
//   3) Billetera en el navegador: con 'ia' apagado no sale en el Más; al prenderlo aparece 🧠 Asistente IA (pestaña Inteligencia),
//      CFX_IA.acciones() junta SOLAS las opciones del Más y la barra, y el asistente lleva "cerrar la caja" a 💵 Caja.
// Uso: node g208.js
const { execSync } = require('child_process');
const fs = require('fs'), vm = require('vm');
const { abrir } = require('./h'); const { APPS, entrar } = require('./apps6');
const PSQL = 'psql -h /var/tmp/pgb -p 54329 -U postgres -tA -v ON_ERROR_STOP=1 -q -d ';
let fallas = 0;
const ok = (c, m) => { if (!c) { fallas++; console.log('✗ ' + m); } else console.log('✓ ' + m); };
const Q = (db) => (s) => { try { return execSync(PSQL + db, { input: s, stdio: ['pipe', 'pipe', 'pipe'] }).toString().trim().split('\n').filter((l) => l && !/^(SET|BEGIN|ROLLBACK|COMMIT|DO|UPDATE \d+)$/.test(l)).pop() || ''; } catch (e) { return 'ERROR ' + String(e.stderr || e.message).slice(0, 200); } };

(async () => {
  // 1) Ficha 'ia' en las 5
  const malas = [];
  for (const app of ['Aplicaciones', 'Barberia', 'Emprendedor', 'Taller', 'Estacionamiento']) {
    const db = 'g208_' + app.toLowerCase(); execSync(__dirname + '/base.sh /home/user/' + app + ' ' + db, { stdio: 'ignore' });
    // Como en producción (registro ya migrado): la ficha se vuelve a registrar y debe llegar APAGADA.
    const r = Q(db)(`begin; delete from public.cfx_modulos_registro where clave = 'ia'; select public.cfx_modulos_fichas(array['ia']);
      select concat_ws('|', (select prendido::text from public.cfx_modulos_registro where clave = 'ia'), public.cfx_modulo_categoria('ia'),
      (select count(*) from jsonb_array_elements(public.cfx_modulos_categorias()) c where c ->> 'k' = 'inteligencia')); rollback;`);
    if (r !== 'false|inteligencia|1' && r !== 'false|negocio|0')  // G229: Mi negocio (la app sin núcleo 4.34 sigue en Inteligencia)
      malas.push(app + ': ' + r);
  }
  ok(!malas.length, '1) 🧠 ficha ia en las 5 apps: llega apagada y en Inteligencia' + (malas.length ? ' · ' + malas.join(' | ') : ''));

  // 2) Motor puro
  const doc = { createElement: () => ({ style: {} }), head: { appendChild() {} }, querySelector: () => null, querySelectorAll: () => [] };
  const ctx = { window: {}, document: doc, localStorage: { getItem: () => null }, console, setTimeout: () => 0, URL, Image: function () {} };
  vm.createContext(ctx); vm.runInContext(fs.readFileSync(__dirname + '/../nucleo/ia.js', 'utf8'), ctx);
  const I = ctx.window.CFX_IA, H = '2026-12-19T10:00:00', J = (x) => JSON.stringify(x);
  const e1 = I.extraer('Agenda a Pedro el viernes 10:30 $12.500', H), e2 = I.extraer('anotar fiado de Juan 5 lucas mañana a las 5', H);
  const e3 = I.extraer('rut 12.345.678-5 patente BB CL 23 +56 9 8765 4321', H), e4 = I.extraer('rut 12.345.678-9', H);
  const A = [{ k: 'caja', t: 'Caja', d: 'Abrir y cerrar caja' }, { k: 'clientes', t: 'Clientes', d: 'Tus clientes y lo que deben' }, { k: 'promos', t: 'Promo destacada', d: 'Ofertas' },
    { k: 'est', t: 'Estadísticas', d: 'Ventas del mes' }, { k: 'horario', t: 'Horario', d: 'Días y horas de atención' }, { k: 'reservas', t: 'Reservas', d: 'Pantalla' }];
  const ks = [];
  for (const t of ['quiero cuadrar la caja', 'cuanto gané este mes', 'quien me debe plata', 'hacer una oferta', 'agendar hora mañana', 'xyz qwe']) { const r = await I.entender(t, { acciones: A, hoy: H }); ks.push(r.intencion ? r.intencion.k : null); }
  const cu = I.leerTexto('Juan Pérez 5.000\nMaría 12.500\nabono Juan 2000\nPedro: 3 lucas'), bo = I.leerTexto('SUPER X\nRUT 76.123.456-0\nBOLETA N° 12345\nSUBTOTAL 10.000\nTOTAL $11.900');
  const espera = J(['caja', 'est', 'clientes', 'promos', 'reservas', null]);
  const bien = e1.fecha === '2026-12-25' && e1.hora === '10:30' && e1.monto === 12500 && e1.nombre === 'Pedro' && e2.monto === 5000 && e2.nombre === 'Juan' && e2.fecha === '2026-12-20' && e2.hora === '17:00' &&
    e3.rut === '12.345.678-5' && e3.patente === 'BBCL23' && e3.telefono === '+56987654321' && !e4.rut && J(ks) === espera &&
    cu.tipo === 'cuaderno' && cu.lineas.length === 4 && cu.total === 18500 && bo.tipo === 'boleta' && bo.total === 11900 && bo.datos.folio === 12345;
  ok(bien, '2) 💬 extraer/entender/leer: ' + J(ks) + (bien ? '' : ' · ' + J({ e1, e2, e3, e4, cu: [cu.tipo, cu.lineas.length, cu.total], bo: [bo.tipo, bo.total, bo.datos.folio] })));

  // 3) Billetera en el navegador
  const [repo, db, prep] = APPS.billetera;
  execSync(__dirname + '/base.sh ' + repo + ' ' + db, { stdio: 'ignore' });
  const t = await abrir(repo, db); const p = t.page;
  const [url, email] = await prep(t);
  await entrar(p, t.base, url, email, 'clave123');
  const enMas = () => p.evaluate(() => (window.CFX_BUSCAR_REG || []).filter((r) => r.menu && r.el.isConnected).some((r) => r.L().some((s) => s.k === 'ia')));
  Q(db)(`update public.cfx_modulos_registro set prendido = false where clave = 'ia'`);
  await p.goto(t.base + '/app/#mas'); await p.reload(); await p.waitForTimeout(3000);  // reload: solo cambiar el # deja en memoria los módulos de antes
  const antes = await enMas();
  Q(db)(`update public.cfx_modulos_registro set prendido = true where clave = 'ia'`);
  await p.goto(t.base + '/app/?x=1#mas'); await p.reload(); await p.waitForTimeout(3000);
  const despues = await enMas();
  const tab = await p.evaluate(() => [...document.querySelectorAll('.cfx-mm-tab')].map((b) => b.textContent.trim()).join(' · '));
  const r = await p.evaluate(async () => {
    const I = await window.CFX_IA.listo(); const A = I.acciones();
    const z = I.abrir({ texto: 'quiero cerrar la caja' }); await new Promise((ok) => setTimeout(ok, 800));
    const op = z.zona.querySelector('.cfxia-op'); const res = { n: A.length, menu: A.filter((a) => a.origen === 'menu').length, barra: A.filter((a) => a.origen === 'barra').length, op: op ? op.textContent : '' };
    z.cerrar(); return res;
  });
  const errs = t.errores.filter((e) => !/Failed to load resource|net::ERR_/.test(e));
  ok(!antes && despues && /Inteligencia/.test(tab) && r.menu >= 8 && r.barra >= 2 && /Caja/.test(r.op) && !errs.length,
    '3) ☰ Billetera: apagado ' + (antes ? 'SALE ✗' : 'no sale') + ' · prendido ' + (despues ? 'sale' : 'NO sale ✗') + ' (' + tab + ') · acciones ' + r.n + ' (Más ' + r.menu + ', barra ' + r.barra + ') · "cerrar la caja" → ' + r.op.trim().slice(0, 40) + (errs.length ? ' · errores: ' + errs.slice(0, 2).join(' | ') : ''));
  await t.cerrar();

  console.log(fallas ? '❌ ' + fallas + ' falla(s)' : '✅ g208 OK');
  process.exit(fallas ? 1 : 0);
})().catch((e) => { console.log('✗ ' + (e && e.stack || e)); process.exit(1); });
