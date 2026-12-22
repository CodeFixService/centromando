// G218 f · 🧠 Descargas REALES dentro de la app (sin tapar nada): leer una foto (OCR) y la IA avanzada (~120 MB). Uso: node g218f.js [ocr|ia]
process.env.ANCHO = '320';
const { abrir } = require('./h'); const { APPS, entrar, execSync } = require('./apps6'); const Q = process.argv[2] || 'ocr';
(async () => {
  const [repo, , prep] = APPS.billetera, db = 'g218f_' + Q; execSync(__dirname + '/base.sh ' + repo + ' ' + db, { stdio: 'ignore' });
  const t = await abrir(repo, db), p = t.page; let bien = false; const red = [];
  p.on('requestfailed', (r) => red.push(r.url().slice(0, 90) + ' ' + (r.failure() || {}).errorText));
  try {
    const [url, email] = await prep(t); await entrar(p, t.base, url, email, 'clave123'); await p.goto(t.base + '/app/#inicio'); await p.waitForTimeout(2500);
    const r = await p.evaluate(async (q) => {
      const I = await CFX_IA.listo(), t0 = Date.now();
      if (q === 'ia') { await I.modelo.cargar(); const e = await I.entender('quiero ver cuánta plata entró en el negocio'); return { seg: Math.round((Date.now() - t0) / 1000), avanzada: e.avanzada, int: e.intencion && e.intencion.t, alt: e.alternativas.slice(0, 2).map((x) => x.t) }; }
      const c = document.createElement('canvas'); c.width = 900; c.height = 420; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 900, 420); x.fillStyle = '#000'; x.font = '54px sans-serif'; ['Juan Perez 5.000', 'Rosa Diaz 12.500', 'Pedro Soto 3.000'].forEach((s, i) => x.fillText(s, 40, 100 + i * 110));
      const b = await new Promise((ok) => c.toBlob(ok, 'image/png')); const f = await I.foto(new File([b], 'a.png', { type: 'image/png' })); return { seg: Math.round((Date.now() - t0) / 1000), tipo: f.tipo, lineas: f.lineas };
    }, Q);
    console.log(JSON.stringify(r)); bien = Q === 'ia' ? r.avanzada : r.lineas.length === 3 && r.lineas[1].monto === 12500;
  } catch (e) { console.log(e.message.split('\n')[0]); }
  if (!bien) console.log('red: ' + red.slice(0, 5).join(' | ') + ' · ' + t.errores.slice(0, 4).join(' | '));
  await t.cerrar(); console.log((bien ? '✅' : '❌') + ' G218 f ' + Q); process.exit(bien ? 0 : 1);
})();
