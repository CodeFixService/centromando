// G211 parte 1 · 🔴 VITRINA DE DESPEGA SIN PRODUCTOS: tienda.js pisaba window.CFX_FICHA (cargador de 📋 Ficha técnica de ayuda.js)
//   con su objeto de variantes → t/index.html llamaba CFX_FICHA.conFicha → TypeError y el catálogo no se pintaba.
//   Ahora las variantes viven en window.CFX_VARIANTES. FALLA con el código viejo (0 productos y error de página).
// Uso: node g211p1.js
const { abrir } = require('./h');
const { execSync } = require('child_process');
let f = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) f++; };
(async () => {
  execSync(__dirname + '/base.sh /home/user/Aplicaciones p_g211p1', { stdio: 'ignore' });
  const t = await abrir('/home/user/Aplicaciones', 'p_g211p1'); const su = t.sim.su, p = t.page;
  try {
    const u = await t.sim.crearUsuario('tienda@x.cl', 'clave123', { tipo: 'negocio', empresa: 'Tienda Ana' });
    await su('update public.profiles set terms_at = now()');
    await su("update public.profiles set slug = 'ana', telefono = '56912345678' where id = $1", [u.id]);
    await su("insert into public.catalog_items (owner_id, client_key, nombre, precio, categoria, stock) values ($1, 'cafe', 'Café 1 kg', 11900, 'Café', 20)", [u.id]);
    await p.goto(t.base + '/t/?s=ana'); await p.waitForTimeout(3000);
    const r = await p.evaluate(() => ({
      prod: [...document.querySelectorAll('.item:not(.t-sk)')].filter((x) => /Café 1 kg/.test(x.textContent)).length,
      ficha: !!(window.CFX_FICHA && typeof window.CFX_FICHA.conFicha === 'function' && typeof window.CFX_FICHA.publica === 'function'),
      vars: !!(window.CFX_VARIANTES && typeof window.CFX_VARIANTES.cargar === 'function' && typeof window.CFX_VARIANTES.agotada === 'function'),
    }));
    ok(r.prod === 1, '🛍️ La vitrina /t/ muestra el producto (' + r.prod + ')');
    ok(r.ficha && r.vars, '📋 CFX_FICHA sigue siendo la ficha técnica y las variantes viven en CFX_VARIANTES');
    const malos = t.errores.filter((e) => /\[página\]/.test(e));
    ok(!malos.length, 'Sin errores de página ' + malos.join(' | '));
  } catch (e) { ok(false, 'se cortó: ' + e.message); }
  await t.cerrar(); console.log(f ? '✗ ' + f + ' fallaron' : '✓ TODO OK'); process.exit(f ? 1 : 0);
})();
