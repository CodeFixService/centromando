// G212 parte 2 · 🟠 #8 CM: cupones y referidos estaban en 2 lugares (Control → 🏷️ Cupones / 🎁 Referidos y 🧩 Módulos → 🏷️ Cupones / 💲 Precios).
//   REGLA G145: UN solo lugar por cosa → cupones (Premium + módulos) en Control → 🏷️ Cupones; días de referido (Premium + módulos) en Control → 🎁 Referidos.
//   "🧩 Planes" usaba el mismo emoji que "🧩 Módulos" → 📋 Planes (ícono de línea portapapeles). FALLA con el código viejo. Uso: node g212p2.js
const fs = require('fs');
const { chromium } = require('playwright');
let f = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) f++; };
const R = '/home/user/centromando/';
(async () => {
  const ctl = fs.readFileSync(R + 'admin/control.js', 'utf8'), mod = fs.readFileSync(R + 'admin/modulos.js', 'utf8'), ico = fs.readFileSync(R + 'nucleo/iconos.js', 'utf8');
  const secc = eval(ctl.match(/const SECC = (\[.*?\]\]);/)[1]), emo = secc.map((s) => s[1].split(' ')[0]), plan = secc.find((s) => s[0] === 'planes')[1].split(' ')[0];
  // 1) Íconos: Planes ≠ Módulos y con ícono de línea.
  ok(emo.filter((e) => e === emo[secc.findIndex((s) => s[0] === 'modulos')]).length === 1 && new RegExp("asignar\\('[^']*" + plan.replace(/\uFE0F/g, '') + "[^']*'").test(ico), '📋 Planes ya no repite el 🧩 de Módulos y tiene ícono de línea (' + plan + ')');
  // 2) Control es el único lugar: monta los cupones de módulos y guarda los días de referido de módulos.
  ok(/solo: 'cupones'/.test(ctl) && /cfx_venta_guardar', \{ p: \{ referido_dias/.test(ctl) && !/referido_dias|'pF'/.test(mod.match(/function precios[\s\S]*?\n    }\n/)[0]) &&
     /coalesce\(\(public\.cfx_venta\(\) ->> 'referido_dias'\)::int, 30\)/.test(fs.readFileSync(R + 'nucleo/sql/referidos.sql', 'utf8')), '🎁 Días de referido de módulos y 🏷️ cupones de módulos viven en Control (Precios ya no los tiene)');
  // 3) Módulos sin pestaña 🏷️ Cupones; con solo:'cupones' pinta la lista (sin cabecera ni pestañas).
  const b = await chromium.launch(); const p = await b.newPage();
  try {
    await p.setContent('<div id="a"></div><div id="b"></div>');
    await p.evaluate(() => { const t = document.createElement('div'); window.App = { esc: (s) => (t.textContent = String(s ?? ''), t.innerHTML), toast() {}, modal() {}, confirmar: async () => false }; });
    await p.addScriptTag({ content: mod });
    const r = await p.evaluate(async () => {
      const D = { fichas: [{ clave: 'chat', nombre: 'Chat', prendido: true }], config: {}, registro: true, on: true, cupones: [{ codigo: 'FERIA', tipo: 'pct', valor: 20, usos: 1, activo: true, segmento: 'todos' }] };
      const rpc = async () => D;
      ModulosCM.render(document.getElementById('a'), { rpc, nombre: 'X' }); ModulosCM.render(document.getElementById('b'), { rpc, nombre: 'X', solo: 'cupones' });
      await new Promise((z) => setTimeout(z, 50));
      return { a: document.getElementById('a').textContent, b: document.getElementById('b').textContent };
    });
    ok(!/Cupones/.test(r.a) && /Precios/.test(r.a) && /FERIA/.test(r.b) && !/Venta de módulos/.test(r.b), '🧩 Módulos sin 🏷️ Cupones; ModulosCM solo:"cupones" muestra la lista suelta');
  } catch (e) { ok(false, 'se cortó: ' + e.message); }
  await b.close(); console.log(f ? '✗ ' + f + ' fallaron' : '✓ TODO OK'); process.exit(f ? 1 : 0);
})();
