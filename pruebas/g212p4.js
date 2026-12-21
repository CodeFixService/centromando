// G212 parte 4 · 🟡 núcleo
//   15 CFX_NUBE.pasarViejas pedía cfx_fotos_viejas/cfx_foto_pasar a Billetera/Estaciona/CM, que no las tienen → núcleo fotos.sql
//      crea unas vacías SOLO si faltan (las de Despega/Reservaki/BiciTaller siguen mandando).
//   22 🔎 buscador: las opciones del Más aceptan extra: 'palabras clave' (núcleo buscar.js) · Billetera "Caja: abrir y cerrar" se
//      encuentra con "cierre de caja".   (18 ❤️ 0x0 en v3 = oculto a propósito por G156 → g144b.js al día.)
//   FALLA con el código viejo. Uso: node g212p4.js   (necesita el Postgres local de INDUCCION §2)
const fs = require('fs');
const { execSync } = require('child_process');
const { Client } = require('/home/user/node_modules/pg');
const { chromium } = require('playwright');
let f = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) f++; };
const H = '/home/user/';
const env = Object.assign({}, process.env, { PATH: '/usr/lib/postgresql/16/bin:' + process.env.PATH });
async function q(bd, sql) {
  const c = new Client({ host: '/var/tmp/pgb', port: 54329, user: 'postgres', database: bd }); await c.connect();
  try { return (await c.query(sql)).rows; } finally { await c.end(); }
}
(async () => {
  try {
    // 1) Billetera y Estaciona (sin fotos base64): las funciones existen, vacías · Despega mantiene la suya.
    const res = [];
    for (const [app, bd] of [['billetera', 'p_g212p4_bil'], ['Estacionamiento', 'p_g212p4_est'], ['despegapyme', 'p_g212p4_des']]) {
      execSync(__dirname + '/base.sh ' + H + app + ' ' + bd, { stdio: 'ignore', env });
      const r = (await q(bd, "select to_regprocedure('public.cfx_fotos_viejas()') is not null v, to_regprocedure('public.cfx_foto_pasar(text,text,int,int,text)') is not null p, " +
        "(select prosrc from pg_proc where oid = to_regprocedure('public.cfx_fotos_viejas()')) src"))[0];
      res.push([app, r]);
    }
    const [bil, est, des] = res.map((x) => x[1]);
    const nV = bil.v ? (await q('p_g212p4_bil', 'select count(*)::int n from public.cfx_fotos_viejas()'))[0].n : -1;
    ok(bil.v && bil.p && est.v && est.p && nV === 0 && /where false/.test(bil.src) && des.v && !/where false/.test(des.src),
      'cfx_fotos_viejas/cfx_foto_pasar: Billetera y Estaciona las tienen (vacías, ' + nV + ' filas) · Despega conserva la suya');
    // 2) CM: igual (su base es otra instalación).
    execSync(__dirname + '/base.sh ' + H + 'centromando p_g212p4_cm', { stdio: 'ignore', env });
    const cm = (await q('p_g212p4_cm', "select to_regprocedure('public.cfx_fotos_viejas()') is not null v, to_regprocedure('public.cfx_foto_pasar(text,text,int,int,text)') is not null p"))[0];
    ok(cm.v && cm.p, 'CM: cfx_fotos_viejas/cfx_foto_pasar existen (CFX_NUBE.pasarViejas ya no pide una función que no está)');
    // 3) 🔎 El buscador encuentra la opción del Más por su extra (Billetera "cierre de caja").
    const app = fs.readFileSync(H + 'billetera/js/app.js', 'utf8');
    const lin = (app.match(/\{ k: 'cierre', ico: '💵'[^\n]*/) || [''])[0], ex = (lin.match(/extra: '([^']*)'/) || [])[1] || '';
    const br = await chromium.launch(), p = await br.newPage();
    await p.setContent('<div id="m"></div>');
    await p.addScriptTag({ content: fs.readFileSync(H + 'billetera/js/buscar.js', 'utf8') });
    const hall = await p.evaluate((ex) => {
      const el = document.getElementById('m');
      window.CFX_BUSCAR_REG.push({ el, menu: true, L: () => [{ k: 'cierre', t: 'Caja: abrir y cerrar', d: 'Cuadra el efectivo de cada turno', extra: ex, grupo: 'Tu negocio' }], abrir: () => {} });
      const P = window.CFX_BUSCAR.norm('cierre de caja').split(' ');
      return window.CFX_BUSCAR._indice({}).filter((x) => P.every((w) => x.n.includes(w))).map((x) => x.t);
    }, ex);
    await br.close();
    ok(hall.includes('Caja: abrir y cerrar'), '🔎 "cierre de caja" encuentra "Caja: abrir y cerrar" en Billetera (extra: "' + ex + '")');
  } catch (e) { ok(false, 'ERROR ' + e.message); }
  console.log(f ? '✗ ' + f + ' fallaron' : '✓ TODO OK'); process.exit(f ? 1 : 0);
})();
