// G221 · 🩺 Salud legible y contador de 24 h real + 🔧 errores por el túnel. FALLA con lo viejo.   Uso: node g221.js
const { execSync } = require('child_process');
const crypto = require('crypto');
const { Pool } = require('pg');
const { abrir } = require('./h');
let f = 0; const ok = (c, m, x) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) { f++; if (x) console.log('  ' + JSON.stringify(x)); } };
(async () => {
  const D = 'g221'; execSync(__dirname + '/base.sh /home/user/centromando ' + D, { stdio: 'ignore' });
  process.env.ANCHO = '320'; const t = await abrir('/home/user/centromando', D), pool = new Pool({ host: process.env.PGHOST || '/var/tmp/pgb', port: +(process.env.PGPORT || 54329), user: 'postgres', database: D, max: 1 });
  const q = async (s, a) => (await pool.query(s, a)).rows;
  try {
    const [{ adm }] = await q('select public.admin_email() adm'); await t.sim.crearUsuario(adm, 'clave123');
    await q(`insert into cfx_config values ('errores', '{"activo":true}') on conflict (clave) do update set valor = excluded.valor`);
    const lote = (n, u) => q('select public.cfx_error_lote($1)', [JSON.stringify([{ t: 'red', m: 'g221 viejo', d: 'GET rest/x', n, u: String(u) }])]);
    await lote(1000, Date.now() - 3 * 864e5); await lote(2, Date.now());
    await q(`insert into cfx_cargas (pagina, veces, ms, lcp, con_lcp, lentas, cache) values ('/admin/', 91, 145600, 282100, 91, 4, 91), ('/', 17, 18700, 20400, 17, 1, 8)`);
    // Túnel: sin llave nada; con llave entrega el error sin firma ni huellas.
    const k = 'cfx_' + 'a'.repeat(64), pide = async (h) => { try { await q(`select set_config('request.headers', $1, false)`, [JSON.stringify(h ? { 'x-tunel-key': h } : {})]); return (await q('select public.cfx_tunel_errores() r'))[0].r; } catch (e) { return e.message; } };
    await q('insert into public.cfx_tunel (id, hash) values (1, $1) on conflict (id) do update set hash = excluded.hash', [crypto.createHash('sha256').update(k).digest('hex')]);
    const sin = await pide(''), mala = await pide('cfx_' + 'b'.repeat(64)), con = await pide(k), e = (con.errores || [])[0] || {};
    ok(sin === 'Sin permiso' && mala === 'Sin permiso' && e.veces === 1002 && e.en_24h === 2 && !('firma' in e) && !('huella_p' in e), '🔧 túnel de errores: solo con la llave, sin huellas', { sin, mala, con });
    const { page: p } = await t.nuevo(); p.setDefaultTimeout(8000);
    await p.goto(t.base + '/'); await p.fill('input[type=email]', adm); await p.fill('input[type=password]', 'clave123'); await p.press('input[type=password]', 'Enter');
    await p.waitForURL(/admin/); await p.goto(t.base + '/admin/#control'); await p.waitForSelector('[data-s=salud]', { state: 'attached' }); await p.waitForTimeout(1500);
    await p.evaluate(() => { document.querySelectorAll('dialog[open]').forEach((d) => d.close()); document.querySelector('[data-s=salud]').click(); }); await p.waitForTimeout(1500);
    const tx = await p.locator('#ctlCuerpo').innerText();
    ok(/2 errores en las últimas 24 h · 1 distinto/.test(tx), 'el contador cuenta solo lo de 24 h (no los 1.002 de siempre)', tx.slice(0, 400));
    const alto = await p.evaluate(() => { const c = [...document.querySelectorAll('#ctlCuerpo .card')].find((x) => /Carga/.test(x.innerText)); return [...c.children].filter((x) => /guardada/.test(x.innerText) && x.tagName === 'DIV').map((x) => Math.round(x.getBoundingClientRect().height)); });
    ok(alto.length === 2 && alto.every((h) => h < 90), '⚡ Carga: cada página en 2-3 líneas a 320 px, sin letras apiladas', alto);
  } catch (e) { ok(false, 'se cortó: ' + e.message); } finally { await t.cerrar(); await pool.end(); }
  console.log(f ? '✗ ' + f + ' fallaron' : '✓ TODO OK'); process.exit(f ? 1 : 0);
})();
