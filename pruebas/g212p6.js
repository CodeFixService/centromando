// G212 6/6 · 🧪 resto de pruebas viejas + 📘 APP.md + CIERRE. FALLA con lo viejo (sin base ni navegador).
//   1) núcleo ia.js trae el arreglo de Despega 7.79 (descarga por trozos) y las 5 apps lo tienen igual (si no, sincronizar lo borraba).
//   2) APP.md: BiciTaller, Billetera y Estaciona con 🗺️ mapa corto; CM y Despega sin DB_VERSION (ya no existe).
//   3) arnés: las pruebas que leen GitHub mapean los repos con nombre nuevo · núcleo 4.16 en las 6.
// Uso: node g212p6.js
const fs = require('fs');
let f = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) f++; };
const H = '/home/user/', lee = (p) => { try { return fs.readFileSync(H + p, 'utf8'); } catch (e) { return ''; } };
const IA = { despegapyme: 'shared/ia.js', reservaki: 'shared/ia.js', bicitaller: 'shared/ia.js', billetera: 'js/ia.js', Estacionamiento: 'js/ia.js' };
const nia = lee('centromando/nucleo/ia.js');
ok(/trozo/i.test(nia) && Object.entries(IA).every(([r, p]) => require('./nucleo').alDia(H + r + '/' + p)), '🧠 núcleo ia.js con la descarga por trozos (Despega 7.79) e igual en las 5 apps');
const mapa = ['bicitaller', 'billetera', 'Estacionamiento'].every((r) => /🗺️ Mapa corto/.test(lee(r + '/APP.md')) && !/Mapa completo pendiente/.test(lee(r + '/APP.md')));
ok(mapa && !/DB_VERSION l\./.test(lee('despegapyme/APP.md')) && !/VERSION\/DB_VERSION/.test(lee('centromando/APP.md')), '📘 APP.md: mapa corto en BiciTaller, Billetera y Estaciona; CM y Despega sin DB_VERSION');
const arnes = ['g193.js', 'g195.js', 'central.js'].every((p) => /despegapyme/.test(lee('centromando/pruebas/' + p)));
const nuc = ['centromando/nucleo', 'despegapyme', 'reservaki', 'bicitaller', 'billetera', 'Estacionamiento'].every((r) => +(/"4\.(\d+)"/.exec(lee(r + '/nucleo.json')) || [])[1] >= 16);
ok(arnes && nuc, '🧪 arnés con los repos de nombre nuevo · núcleo 4.16 o más nuevo en las 6');
console.log(f ? '✗ ' + f + ' fallas' : 'TODO OK'); process.exit(f ? 1 : 0);
