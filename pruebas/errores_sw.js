// 🅿️ Estaciona: registrar el service worker no anota fallas que no son de la app (Salud #402 y #412), pero sí las reales.
//   node errores_sw.js [carpeta de estacionamiento]
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(process.argv[2] || path.join(__dirname, '../../estacionamiento'), 'js/app.js'), 'utf8');
const i = src.indexOf('  function registrarSW()'), codigo = src.slice(i, src.indexOf('\n  }\n', i) + 4);
async function correr(register) {
  const notas = [];
  const CFX_ERRORES = { anotar: (...a) => notas.push(a) }, nada = () => {};
  const navigator = { onLine: true, serviceWorker: { register, controller: null, addEventListener: nada } };
  new Function('navigator', 'location', 'window', 'CFX_ERRORES', 'buscarVersion', 'setInterval', 'setTimeout', 'document', 'let swReg;' + codigo + ';registrarSW();')(
    navigator, { protocol: 'https:' }, { CFX_ERRORES }, CFX_ERRORES, nada, nada, (f) => f() /* G227: la primera vez parte 3 s después; aquí al tiro */, { readyState: 'complete', addEventListener: nada });
  await new Promise((r) => setTimeout(r, 20)); return notas;
}
(async () => {
  let mal = 0; const ver = (ok, t, d) => { if (!ok) mal++; console.log((ok ? '✓ ' : '✗ ') + t + (ok ? '' : ' → ' + JSON.stringify(d))); };
  let n = await correr(async () => undefined); ver(!n.length, 'instalación que responde vacío: no anota falla', n);
  n = await correr(async () => { throw new TypeError("Failed to register a ServiceWorker for scope ('x') with script ('x/sw.js'): An unknown error occurred when fetching the script."); });
  ver(n.length === 1 && n[0][0] === 'red', 'corte de señal: queda como conexión', n);
  n = await correr(async () => { throw new TypeError('ServiceWorker script evaluation failed'); });
  ver(n.length === 1 && n[0][0] === 'recurso', 'sw.js roto: se sigue anotando como falla', n);
  let act = 0; n = await correr(async () => ({ update: async () => { act++; } })); ver(!n.length && act === 1, 'instalación normal: se actualiza y no anota nada', n);
  process.exit(mal ? 1 : 0);
})();
