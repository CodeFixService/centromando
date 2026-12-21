// G212 parte 1 · 🟠 #7 Estaciona "Mi perfil" decía FREE en la prueba Premium (base.js no pasaba `pro` a CFX_AYUDA; Billetera sí).
//   🟠 #9 Guía de tallas partía siempre en "🚲 Bici": ahora parte en la guía del rubro (CFX_TALLAS.guiaDe / { guia }) o en la 1.ª útil (ropa).
//   FALLA con el código viejo. Uso: node g212p1.js
const fs = require('fs');
const { chromium } = require('playwright');
let f = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) f++; };
(async () => {
  // 1) Estaciona: en prueba (plan_origen 'prueba') la insignia y "Mi perfil" dicen PRO.
  const base = fs.readFileSync('/home/user/Estacionamiento/js/base.js', 'utf8');
  ok(/pro:\s*!!c\.premium\b/.test(base), '🅿️ Estaciona pasa pro: !!c.premium a CFX_AYUDA (prueba Premium = PRO en Mi perfil)');
  // 2) y 3) Tallas: sin rubro parte en ropa; con guia 'bici' (BiciTaller) parte en bici; Billetera pasa la guía del rubro.
  const b = await chromium.launch(); const p = await b.newPage();
  try {
    await p.setContent('<div id="z"></div><div id="y"></div>');
    await p.addScriptTag({ content: fs.readFileSync('/home/user/billetera/js/tallas.js', 'utf8') });
    const r = await p.evaluate(async () => {
      const rpc = async () => ({ activo: true, dueno: false, guias: ['bici', 'ropa', 'zapatos'], tablas: {}, nota: '' });
      await CFX_TALLAS.panel(document.getElementById('z'), { rpc });
      await CFX_TALLAS.panel(document.getElementById('y'), { rpc, guia: 'bici' });
      return { sin: document.getElementById('z').textContent, bici: document.getElementById('y').textContent,
        g: typeof CFX_TALLAS.guiaDe === 'function' && CFX_TALLAS.guiaDe('Zapatería Ana') === 'zapatos' && CFX_TALLAS.guiaDe('catalogo') === null };
    });
    ok(/Contorno de pecho/.test(r.sin) && !/Tipo de bici/.test(r.sin) && /Tipo de bici/.test(r.bici), '📏 Sin rubro parte en 👕 Ropa; con guia "bici" parte en 🚲');
    const app = fs.readFileSync('/home/user/billetera/js/app.js', 'utf8'), tal = fs.readFileSync('/home/user/bicitaller/taller/taller.js', 'utf8');
    ok(r.g && /CFX_TALLAS\.panel\(z, .*guia: CFX_TALLAS\.guiaDe\(/.test(app) && /CFX_TALLAS\.panel\(body\(\), \{[^}]*guia: 'bici'/.test(tal), '🧭 guiaDe por rubro: Billetera lo usa y BiciTaller pide bici');
  } catch (e) { ok(false, 'se cortó: ' + e.message); }
  await b.close(); console.log(f ? '✗ ' + f + ' fallaron' : '✓ TODO OK'); process.exit(f ? 1 : 0);
})();
