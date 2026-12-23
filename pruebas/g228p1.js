// 📐 G228 1/6 · Base común y Centro de Mando: lo que se arregló sigue parejo. Cada control falla con el diseño anterior.
//   Uso: node g228p1.js   (RAIZ=/otra/carpeta para mirar una copia vieja)
process.env.ANCHO = process.env.ANCHO || '320';
const { execSync } = require('child_process'), { abrir } = require('./h'), { APPS } = require('./pulido'), { medir } = require('./alineado');
const H = process.env.RAIZ || '/home/user', ADM = 'juanjosuecastilloloyola@gmail.com';
(async () => {
  let mal = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) mal++; };
  execSync(__dirname + '/base.sh ' + H + '/centromando g228p1', { stdio: 'ignore' });
  const t = await abrir(H + '/centromando', 'g228p1', { dialogosApp: true }); await APPS.cm.cuentas(t);
  const { page: p } = await t.nuevo(); await p.emulateMedia({ colorScheme: 'dark' });
  await p.goto(t.base + '/'); await p.waitForTimeout(1000); await p.fill('input[type=email]:visible', ADM); await p.fill('input[type=password]:visible', 'admin123'); await p.press('input[type=password]:visible', 'Enter'); await p.waitForTimeout(3500);
  await p.goto(t.base + '/admin/#usuarios'); await p.waitForTimeout(2500); await t.sinModales(p);
  const f = await p.evaluate(() => { const c = (s) => { const r = document.querySelector(s).getBoundingClientRect(); return r.top + r.height / 2; }; return Math.abs(c('.cfx-fx-caja input') - c('.cfx-fx-btn')); }); ok(f < 1, 'buscador y Filtros en la misma línea (' + f + ' px)');
  let m = await medir(p); const de = (k) => m.filter((x) => x[0] === k).map((x) => x[1] + ' ' + x[2]);
  ok(!de('chico').length, 'Usuarios: botones de 40 px o más ' + de('chico').slice(0, 2)); ok(!de('contraste').length, 'Usuarios: letra legible en oscuro ' + de('contraste').slice(0, 2));
  const ctl = async (k) => { await p.evaluate((x) => ControlApps.ir('cm', x), k); await p.waitForTimeout(1500); await t.sinModales(p); m = await medir(p); };
  await p.goto(t.base + '/admin/#control'); await p.waitForTimeout(2500);
  await ctl('referidos'); ok(!de('altura').length, 'Referidos: campo y Guardar de la misma altura ' + de('altura').slice(0, 1));
  await ctl('keys'); ok(!de('contraste').length, 'Keys: chip elegido legible ' + de('contraste').slice(0, 1));
  await ctl('optimizar'); ok(!de('palabra').length, 'Optimizar: palabras enteras ' + de('palabra').slice(0, 1));
  await ctl('textos'); const h = await p.evaluate(() => { const c = document.querySelector('#ctlCuerpo .card'), l = c.firstElementChild; return l.getBoundingClientRect().top - c.getBoundingClientRect().top; }); ok(h <= 18, 'Textos: la tarjeta parte sin hueco arriba (' + h + ' px)');
  await t.cerrar(); console.log(mal ? mal + ' con problema' : 'TODO OK'); process.exit(mal ? 1 : 0);
})();
