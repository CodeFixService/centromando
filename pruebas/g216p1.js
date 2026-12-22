// G216 parte 1 · 🙈 Ocultar un módulo por app (núcleo). 3 verificaciones, todas FALLAN con lo viejo (sin columna oculto, cfx_modulo_ocultar ni "_ocultos"):
//   1) base (Estaciona): oculto = fuera de tienda, recomendados, packs, regalo de bienvenida, prueba y 🚀 lanzamientos; quien lo usó lo conserva; solo admin;
//      👁️ mostrar lo devuelve y la lista de fábrica no lo vuelve a ocultar;
//   2) Billetera a 320 px: el ☰ Más no lo muestra ni en Apagados; el negocio que ya lo usa lo sigue viendo;
//   3) CM → 🧩 Módulos a 320 px oscuro: 🙈 Ocultar / 👁️ Mostrar, filtro Ocultos y fuera de "En espera".
// Uso: node g216p1.js
const { execSync } = require('child_process'), fs = require('fs'), path = require('path');
const { abrir } = require('./h'), { APPS, entrar } = require('./apps6');
const PSQL = 'psql -h ' + (process.env.PGHOST || '/var/tmp/pgb') + ' -p ' + (process.env.PGPORT || 54329) + ' -U postgres -tA -v ON_ERROR_STOP=1 -q -d ';
let fallas = 0; const ok = (c, m) => { if (!c) fallas++; console.log((c ? '✓ ' : '✗ ') + m); };
const q = (s) => { try { return execSync(PSQL + 'g216p1_est', { input: s, stdio: ['pipe', 'pipe', 'pipe'] }).toString().trim().split('\n').pop() || ''; } catch (e) { return 'ERR ' + String(e.stderr || e.message).split('\n').find((l) => /ERROR/.test(l)); } };
const J = (t) => { try { return JSON.parse(t); } catch (x) { return {}; } };
const como = (u) => `select set_config('request.jwt.claim.sub', '${u}', false); select set_config('request.jwt.claims', '{"sub":"${u}","role":"authenticated"}', false);`;
const AD = 'a2160000-0000-4000-8000-0000000000ad', A = 'a2160000-0000-4000-8000-00000000000a', C = 'a2160000-0000-4000-8000-00000000000c';
(async () => {
  // 1) base
  execSync(__dirname + '/base.sh /home/user/estacionamiento g216p1_est', { stdio: 'ignore' });
  q(`set session_replication_role = replica;
    insert into auth.users (id, email) values ('${A}', 'a@x.cl'), ('${C}', 'c@x.cl'), ('${AD}', 'ad@x.cl') on conflict do nothing;
    insert into public.perfiles (id, email, nombre) values ('${A}', 'a@x.cl', 'A'), ('${C}', 'c@x.cl', 'C'), ('${AD}', 'ad@x.cl', 'Admin') on conflict (id) do nothing;
    update public.perfiles set es_admin = true where id = '${AD}';
    insert into public.cfx_modulos_negocio (negocio, modulo, hasta, origen) values ('${A}', 'ficha', now() - interval '9 days', 'pago');
    update public.cfx_modulos_registro set prendido = true, estado = 'activo', recomendado = clave = 'ficha', rubros = null where clave in ('ficha', 'destacar', 'acceso');
    update public.cfx_modulos_registro set oculto = null where clave = 'ficha';
    update public.cfx_config set valor = valor || '{"packs": {"todo": {"nombre": "Todo", "precio": 5000, "modulos": "*"}}}' where clave = 'modulos_venta';`);
  const noAdm = q(como(A) + `select public.cfx_modulo_ocultar('ficha', true)`);
  const cm = J(q(como(AD) + `select public.cfx_modulo_ocultar('ficha', true)`));
  q(como(AD) + `select public.cfx_modulos_transicion(true, 2)`);
  const ver = (u) => { const t = J(q(como(u) + 'select public.cfx_modulos_tienda()')), m = J(q(como(u) + 'select public.cfx_modulos()'));
    return { tienda: (t.modulos || []).some((x) => x.clave === 'ficha'), otro: (t.modulos || []).some((x) => x.clave === 'destacar'), pack: ((t.packs || [])[0] || { modulos: [] }).modulos.includes('ficha'), oc: (m._ocultos || []).includes('ficha') }; };
  const c = ver(C), a = ver(A), regalo = q(`select count(*) from public.cfx_modulos_negocio where modulo = 'ficha' and negocio = '${C}'`);
  const probar = q(como(C) + `select public.cfx_modulo_probar('ficha')`);
  q(`update public.cfx_modulos_registro set estado = 'espera', lanzar_el = now() - interval '1 hour' where clave = 'ficha'`);
  const cron = q('select public.cfx_modulos_lanzar_programados()'), lanzar = q(como(AD) + `select public.cfx_modulo_lanzar('ficha')`);
  q(`update public.cfx_modulos_registro set estado = 'activo' where clave = 'ficha'`);
  q(como(AD) + `select public.cfx_modulo_ocultar('ficha', false)`); q(`select public.cfx_modulos_ocultos_fabrica(array['ficha'])`); const v = ver(C);
  ok(/ERR/.test(noAdm) && (cm.fichas || []).some((f) => f.clave === 'ficha' && f.oculto) && !c.tienda && c.otro && !c.pack && c.oc && a.tienda && a.pack && !a.oc && regalo === '0' && /ERR.*no es para esta app/.test(probar)
    && cron === '0' && /ERR.*oculto/.test(lanzar) && v.tienda && v.pack && !v.oc, '1) base ' + JSON.stringify({ c, a, regalo, probar, cron, lanzar, v }));

  // 2) Billetera de verdad
  process.env.ANCHO = '320'; const DB = 'g216p1_bil'; execSync(__dirname + '/base.sh ' + APPS.billetera[0] + ' ' + DB, { stdio: 'ignore' });
  const t = await abrir(APPS.billetera[0], DB), p = t.page, [url, correo] = await APPS.billetera[2](t);
  await t.sim.su("update public.cfx_modulos_registro set oculto = null, prendido = clave <> 'garantias'");
  await t.sim.su("select public.cfx_modulos_ocultos_fabrica(array['arriendos', 'tallas'])").catch(() => {});
  await entrar(p, t.base, url, correo, 'clave123');
  const menu = async () => { await p.goto(t.base + '/app/#mas'); await p.reload(); await p.waitForTimeout(3500); return p.evaluate(() => { const r = {}; document.querySelectorAll('.cfx-mm-pag').forEach((x) => x.querySelectorAll('.cfx-fila').forEach((b) => { r[b.dataset.k] = x.dataset.cfxOi; })); return r; }); };
  const m1 = await menu();
  await t.sim.su("insert into public.cfx_modulos_negocio (negocio, modulo, hasta, origen) select id, 'arriendos', now() + interval '30 days', 'regalo' from public.negocios");
  const m2 = await menu(), errs = t.errores.filter((e) => !/Failed to load resource|net::ERR_/.test(e));
  ok(m1.garantias === 'Apagados' && !m1.arriendos && !m1.tallas && m2.arriendos && m2.arriendos !== 'Apagados' && !m2.tallas && !errs.length,
    '2) Más: antes ' + JSON.stringify([m1.garantias, m1.arriendos, m1.tallas]) + ' · con derecho ' + JSON.stringify([m2.arriendos, m2.tallas]) + ' ' + errs.slice(0, 2).join('|'));
  await t.cerrar();

  // 3) CM con datos de ejemplo
  const { chromium } = require('playwright'), CM = path.join(__dirname, '..');
  const b = await chromium.launch(), w = await b.newPage({ viewport: { width: 320, height: 800 }, colorScheme: 'dark' });
  const css = (fs.readFileSync(CM + '/admin/index.html', 'utf8').match(/<link[^>]+rel="stylesheet"[^>]*>/g) || []).map((l) => /href="([^"?]+)/.exec(l)[1]).filter((h) => !/^http/.test(h));
  await w.setContent('<html class="cfx-oscuro" data-tema="oscuro"><body><main id="z"></main></body></html>');
  for (const h of css) await w.addStyleTag({ content: fs.readFileSync(path.join(CM, 'admin', h), 'utf8') });
  await w.addScriptTag({ path: CM + '/shared/iconos.js' });
  await w.evaluate(() => { const esc = (s) => String(s).replace(/</g, '&lt;'); window.CFX_ESC = esc; window.LLAMA = [];
    window.App = { esc, toast() {}, confirmar: async () => true, modal: (h) => { const d = document.createElement('dialog'); d.innerHTML = h; document.body.append(d); d.showModal(); return d; } }; });
  await w.addScriptTag({ path: CM + '/admin/modulos.js' });
  const r = await w.evaluate(async () => {
    const z = document.getElementById('z'), esp = () => new Promise((s) => setTimeout(s, 250)), F = [{ clave: 'ficha', nombre: '📋 Ficha técnica', estado: 'espera', prendido: true, oculto: true }, { clave: 'arriendos', nombre: '📅 Arriendos por hora, día o mes', estado: 'espera', prendido: true, oculto: null }];
    const D = () => ({ on: true, registro: 2, config: {}, lanzamientos: { aviso: true, ocultos: F.filter((f) => f.oculto).length }, fichas: F.map((f) => ({ ...f })) });
    ModulosCM.render(z, { nombre: 'Despega', rpc: async (f, x) => { if (f !== 'cfx_modulos_cm') window.LLAMA.push(f + ':' + x.p_clave + ':' + x.p_oculto); if (f === 'cfx_modulo_ocultar') F.find((y) => y.clave === x.p_clave).oculto = x.p_oculto; return D(); } });
    await esp(); const pill = /oculto aquí/.test(z.textContent), ancho = document.documentElement.scrollWidth;
    z.querySelector('[data-t=lanzar]').click(); await esp(); const espera = [...z.querySelectorAll('.lz-esp b')].map((x) => x.textContent.trim()), nota = /1 oculto/.test(z.textContent);
    z.querySelector('[data-t=fichas]').click(); await esp(); const bo = z.querySelector('[data-oc=ficha]'); if (bo) bo.click(); await esp();
    z.querySelector('[data-ficha=arriendos] b').click(); await esp(); const oc = document.querySelector('dialog #fOc'), anchoM = oc ? oc.closest('dialog').scrollWidth : 999; if (oc) oc.click(); await esp();
    const fo = z.querySelector('[data-f=oculto]'); if (fo) fo.click(); await esp();
    return { pill, ancho, espera, nota, anchoM, llama: window.LLAMA, filtro: [...z.querySelectorAll('[data-ficha]')].map((x) => x.dataset.ficha) };
  });
  await w.screenshot({ path: __dirname + '/capturas/g216p1-cm.png' }); await b.close();
  ok(r.pill && r.ancho <= 320 && r.espera.length === 1 && /Arriendos/.test(r.espera[0]) && r.nota && r.anchoM <= 320 && r.llama.join() === 'cfx_modulo_ocultar:ficha:false,cfx_modulo_ocultar:arriendos:true' && r.filtro.join() === 'arriendos', '3) CM ' + JSON.stringify(r));
  console.log(fallas ? '✗ ' + fallas + ' falla(s)' : '✓ g216p1 OK'); process.exit(fallas ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
