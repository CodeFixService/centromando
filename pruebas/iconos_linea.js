// 🎨 Íconos de línea (núcleo 4.18): los emojis de la interfaz que salían a color ya tienen dibujo propio.
//   1) cada emoji de la lista se cambia por un svg con dibujo y no queda texto a color (FALLA con el iconos.js de la 4.17);
//   2) todo lo que asignar() nombra existe en el catálogo, y las 6 apps tienen la misma copia del núcleo;
//   3) un selector de emojis (6 o más botones, contenido del cliente) queda igual.
// Uso: node iconos_linea.js
const fs = require('fs'); const { chromium } = require('playwright');
const H = '/home/user/', NUC = H + 'centromando/nucleo/iconos.js';
const LISTA = ['🔀 Prender', '💔 Bajas', '🧺 Por cantidad', '⏹️ Terminar', '👛 Billetera', '🅿️ Estaciona', '💼 Negocio', '🎒 Mochila', '🏙️ Edificios', '🏭 Fábrica', '🛞 Rueda', '🪑 Sillín',
  '📴 Sin internet', '🛎️ Garantía', '👟 Zapatos', '🧰 Más cálculos', '☢️ Vaciar', '🗃️ Historial', '↕️ Orden', '🛁 Corporal', '🪷 Terapias', '💆 Masajes', '🧖 Faciales', '🧑‍🔧 Mecánico'];
let fallas = 0; const ok = (c, m) => { if (!c) fallas++; console.log((c ? '✓ ' : '✗ ') + m); };
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  await p.setContent('<div id="z"></div><div id="s"></div>'); await p.addScriptTag({ content: fs.readFileSync(NUC, 'utf8') });
  const r = await p.evaluate(async (L) => {
    document.getElementById('z').innerHTML = L.map((t) => '<p>' + t + '</p>').join('');
    document.getElementById('s').innerHTML = ['👛', '💼', '👟', '🎒', '🧺', '🛁'].map((e) => '<button>' + e + '</button>').join('');
    await new Promise((f) => setTimeout(f, 300));
    return { mal: [...document.querySelectorAll('#z p')].filter((e) => !e.querySelector('svg > *') || /\p{Extended_Pictographic}/u.test(e.textContent)).map((e) => e.textContent), sel: document.querySelectorAll('#s svg').length };
  }, LISTA);
  await b.close();
  ok(!r.mal.length, '1) ' + LISTA.length + ' emojis con ícono de línea' + (r.mal.length ? ' · a color: ' + r.mal.join(', ') : ''));
  const s = fs.readFileSync(NUC, 'utf8'), P = new Set([...s.matchAll(/^\s{4}([a-zA-Z]+): '</gm)].map((m) => m[1]));
  for (const m of s.matchAll(/[,{] ([a-zA-Z]+): '</g)) P.add(m[1]);
  const sin = [...new Set([...s.matchAll(/asignar\('[^']+', '([a-zA-Z]+)'/g)].map((m) => m[1]).filter((n) => !P.has(n)))];
  const otras = ['centromando/shared', 'despegapyme/shared', 'reservaki/shared', 'bicitaller/shared', 'billetera/js', 'Estacionamiento/js'].filter((d) => fs.readFileSync(H + d + '/iconos.js', 'utf8') !== s);
  ok(!sin.length && !otras.length, '2) catálogo completo y misma copia en las 6' + (sin.length ? ' · sin dibujo: ' + sin.join(', ') : '') + (otras.length ? ' · distinta en ' + otras.join(', ') : ''));
  ok(r.sel === 0, '3) el selector de emojis queda igual');
  process.exit(fallas ? 1 : 0);
})();
