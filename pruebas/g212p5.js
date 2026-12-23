// G212 parte 5 · 🧪 pruebas viejas al día. FALLA con lo viejo:
//   1) núcleo ia.js reintenta las descargas cortadas de la IA avanzada (desde G223: por trozos, 8 veces y esperando la red) y las 6 apps tienen la misma copia
//   2) arnés: el simulador devuelve date como texto 'AAAA-MM-DD' (como PostgREST) y h.js no cuenta el túnel bloqueado (*.workers.dev)
//   3) 🐞 falla REAL (la mostró g189): Billetera "cierre" no encontraba nada en el 🔎 del Inicio (el atajo sin extra tapaba la opción del Más)
//      → núcleo buscar.js: la repetida suma sus palabras clave · Billetera: el atajo trae 'cierre de caja'
const fs = require('fs');
const H = '/home/user';
let f = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) f++; };
(async () => {
  const nuc = fs.readFileSync(H + '/SaaS/nucleo/ia.js', 'utf8');
  const copias = [['Aplicaciones', 'shared'], ['Barberia', 'shared'], ['Taller', 'shared'], ['Emprendedor', 'js'], ['Estacionamiento', 'js']]
    .map(([r, d]) => require('./nucleo').alDia(H + '/' + r + '/' + d + '/ia.js'));
  ok(/async function trozo\(/.test(nuc) && /if \(i >= 8\) throw e; await conRed\(\)/.test(nuc) && copias.every(Boolean), '1) núcleo ia.js con el reintento de descargas y las 5 apps con la misma copia ' + JSON.stringify(copias));
  const { types } = require('pg'); require('./sim');
  ok(types.getTypeParser(1082)('2026-12-23') === '2026-12-23' && /ERR_TUNNEL_CONNECTION_FAILED/.test(fs.readFileSync(__dirname + '/h.js', 'utf8')),
    '2) arnés: date llega como texto (sin correrse un día en Chile) y el túnel bloqueado no cuenta como error');
  const bus = fs.readFileSync(H + '/SaaS/nucleo/buscar.js', 'utf8'), bil = fs.readFileSync(H + '/Emprendedor/js/app.js', 'utf8');
  ok(/if \(ya\) \{ if \(x\.extra/.test(bus) && /a\('#cierre', 'Caja: abrir y cerrar', [^)]*'cierre de caja/.test(bil), '3) 🔎 "cierre" encuentra Caja: abrir y cerrar (atajo con extra + núcleo junta las palabras clave)');
  console.log(f ? '✗ ' + f + ' fallas' : '✓ todo bien'); process.exit(f ? 1 : 0);
})();
