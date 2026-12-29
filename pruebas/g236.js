// G236 · CM → Control → 🧩 Módulos → ⋯ Más: las opciones van en filas a lo ancho, también con ayuda.js (separarBotones) cargado. FALLA con lo viejo (quedaban de lado, una letra por línea).
// Uso: node g236.js   (no necesita base ni las otras apps)
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..') + '/', leer = (f) => fs.readFileSync(R + f, 'utf8');
(async () => {
  const b = await chromium.launch(); let mal = 0;
  for (const w of [320, 360, 412]) {
    const p = await b.newPage({ viewport: { width: w, height: 800 }, colorScheme: 'dark' });
    await p.setContent('<main><div id="x"></div></main>');
    for (const c of ['shared/app.css', 'app/cm.css', 'shared/tema.css', 'shared/galaxia.css']) await p.addStyleTag({ content: leer(c) });
    await p.evaluate(() => { window.App = { esc: String, toast() {}, modal() {}, confirmar() {} }; });
    for (const s of ['admin/modulos.js', 'shared/iconos.js', 'shared/ui.js', 'shared/ayuda.js']) await p.addScriptTag({ content: leer(s) });
    await p.evaluate(() => window.ModulosCM.render(document.querySelector('#x'), { rpc: async () => ({ on: true, registro: true, fichas: [{ clave: 'a', nombre: 'A', prendido: true, lista: 1000 }], config: {} }), nombre: 'X', ir() {} }));
    await p.click('[data-t=mas]'); await p.waitForTimeout(1500);
    const r = await p.evaluate(() => [...document.querySelectorAll('.mm-op')].map((e) => { const q = e.getBoundingClientRect(); return { x: Math.round(q.x), y: Math.round(q.y), w: Math.round(q.width), h: Math.round(q.height) }; }));
    const ok = r.length === 6 && r.every((q, i) => q.w > w * 0.7 && q.h < 110 && q.x === r[0].x && (!i || q.y >= r[i - 1].y + r[i - 1].h - 1));
    if (!ok) mal++;
    console.log((ok ? '✓ ' : '✗ ') + w + ' px: 6 opciones en filas' + (ok ? '' : ' ' + JSON.stringify(r)));
    if (process.env.FOTO && w === 360) await p.screenshot({ path: process.env.FOTO });
    await p.close();
  }
  await b.close(); process.exit(mal ? 1 : 0);
})();
