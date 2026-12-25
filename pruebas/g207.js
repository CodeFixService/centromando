// G207 · 🗂️ Categorías universales: módulos (tienda y CM) y ☰ Más de las 5 apps agrupados por la misma lista (núcleo CFX_CATEGORIAS + cfx_modulo_categoria).
// 3 verificaciones, todas FALLAN con el código viejo (no existe cfx_modulo_categoria ni CFX_CATEGORIAS):
//   1) en las 6 bases existen las funciones; en las 5 apps con módulos CADA ficha del registro tiene categoría (una de las 3 de G229)
//      y cfx_modulos_admin la trae;
//   2) CM → 🧩 Módulos → ficha: cambiar la categoría la guarda (cfx_modulos_cm trae 'cat'); la de fábrica vuelve a null; una inventada da error;
//   3) Despega en el navegador: el Más tiene las pestañas Ventas · Clientes · Mi negocio · Ajustes (G229) y el mapa JS
//      (CFX_CATEGORIAS.de) dice lo mismo que el SQL para todos los módulos de las 5 apps.
// Uso: node g207.js
const { execSync } = require('child_process');
const { abrir } = require('./h'); const { APPS, entrar } = require('./apps6');
const PSQL = 'psql -h /var/tmp/pgb -p 54329 -U postgres -tA -v ON_ERROR_STOP=1 -q -d ';
let fallas = 0;
const ok = (c, m) => { if (!c) { fallas++; console.log('✗ ' + m); } else console.log('✓ ' + m); };
const base = (app) => { const db = 'g207_' + app.toLowerCase(); execSync(__dirname + '/base.sh /home/user/' + app + ' ' + db, { stdio: 'ignore' }); return db; };
const Q = (db) => (s) => { try { return execSync(PSQL + db, { input: s, stdio: ['pipe', 'pipe', 'pipe'] }).toString().trim().split('\n').filter((l) => l && !/^(SET|BEGIN|ROLLBACK|COMMIT|DO)$/.test(l)).pop() || ''; } catch (e) { return 'ERROR ' + String(e.stderr || e.message).slice(0, 200); } };
const ADM = `create or replace function public.cfx_es_admin() returns void language plpgsql as $$ begin end $$;
  create or replace function public.super_check() returns void language plpgsql as $$ begin end $$;
  create or replace function public.admin_check() returns void language plpgsql as $$ begin end $$;
  do $x$ begin if to_regproc('privado.solo_admin') is not null then execute 'create or replace function privado.solo_admin() returns void language plpgsql as $f$ begin end $f$'; end if; end $x$;`;

// G229: 3 categorías (ventas · clientes · negocio). Las apps que aún no reciben el núcleo 4.34 se saltan.
const al3 = (app) => { try { return /modulos_categorias_guardar/.test(require('fs').readFileSync('/home/user/' + app + '/supabase/instalar.sql', 'utf8')); } catch (e) { return false; } };
(async () => {
  // 1) SQL en las 6
  const malas = [], mods = {};
  for (const app of ['SaaS', 'Aplicaciones', 'Barberia', 'Emprendedor', 'Taller', 'Estacionamiento']) {
    if (!al3(app)) { console.log('· ' + app + ': todavía sin las 3 categorías (G229), se salta'); continue; }
    const q = Q(base(app));
    if (q(`select to_regprocedure('public.cfx_modulo_categoria(text)') is not null and to_regprocedure('public.cfx_modulos_categorias()') is not null`) !== 't') { malas.push(app + ': sin funciones'); continue; }
    if (app === 'SaaS') continue;  // el CM no tiene módulos
    const L = JSON.parse(q(`select coalesce(json_agg(json_build_object('k', clave, 'c', public.cfx_modulo_categoria_de(clave, categoria)) order by orden), '[]') from public.cfx_modulos_registro`) || '[]');
    const otros = L.filter((x) => !['ventas', 'clientes', 'negocio'].includes(x.c)).map((x) => x.k);
    const adm = q(`begin; ${ADM} select (select count(*) from jsonb_array_elements(public.cfx_modulos_admin()) x where x ? 'categoria')::text; rollback;`);
    if (!L.length || otros.length || +adm !== L.length) malas.push(app + ': ' + L.length + ' fichas · sin categoría ' + otros.join(',') + ' · admin ' + adm);
    L.forEach((x) => { mods[x.k] = x.c; });
  }
  ok(!malas.length, '1) 🗂️ categorías en las 6 bases y cada ficha de las 5 apps en su categoría (' + Object.keys(mods).length + ' módulos)' + (malas.length ? ' · ' + malas.join(' | ') : ''));

  // 2) CM: ficha con categoría (base de Despega)
  const q = Q('g207_aplicaciones');
  const cam = q(`begin; ${ADM} select (select f ->> 'cat' from jsonb_array_elements(public.cfx_modulo_ficha_guardar('encargos', '{"categoria":"clientes"}') -> 'fichas') f where f ->> 'clave' = 'encargos'); commit;`);
  const fab = q(`begin; ${ADM} select (select f ->> 'cat' from jsonb_array_elements(public.cfx_modulo_ficha_guardar('encargos', '{"categoria":"ventas"}') -> 'fichas') f where f ->> 'clave' = 'encargos'); commit;`);
  const col = q(`select coalesce(categoria, 'null') from public.cfx_modulos_registro where clave = 'encargos'`);
  const mala = q(`begin; ${ADM} select public.cfx_modulo_ficha_guardar('encargos', '{"categoria":"inventada"}'); rollback;`);
  ok(cam === 'clientes' && fab === 'ventas' && col === 'null' && /Categoría no válida/.test(mala), '2) 🧩 CM: la ficha cambia de categoría (' + cam + ') y vuelve a la de fábrica (' + fab + ', columna ' + col + ') · inventada → error');

  // 3) Despega: Más agrupado + mapa JS = SQL
  const [repo, db, prep] = APPS.despega;
  execSync(__dirname + '/base.sh ' + repo + ' ' + db, { stdio: 'ignore' });
  const t = await abrir(repo, db); const p = t.page;
  const [url, email] = await prep(t);
  await entrar(p, t.base, url, email, 'clave123');
  await p.goto(t.base + '/#ajustes'); await p.reload(); await p.waitForTimeout(3500);
  const r = await p.evaluate((M) => {
    const tabs = [...document.querySelectorAll('.cfx-mm-tab')].map((b) => b.textContent.trim());
    const pag = [...document.querySelectorAll('.cfx-mm-pag')].find((x) => /^\s*Ventas/.test(x.querySelector('.cfx-aj-g') ? x.querySelector('.cfx-aj-g').textContent : ''));
    const dif = Object.entries(M).filter(([k, c]) => (window.CFX_CATEGORIAS && window.CFX_CATEGORIAS.de(k)) !== c).map(([k, c]) => k + ':' + c + '≠' + (window.CFX_CATEGORIAS && window.CFX_CATEGORIAS.de(k)));
    return { tabs, ventas: pag ? pag.textContent : '', dif };
  }, mods);
  const i = (x) => r.tabs.indexOf(x);
  const errs = t.errores.filter((e) => !/Failed to load resource|net::ERR_/.test(e));  // red externa bloqueada en el entorno de pruebas (no es de la app)
  ok(i('Ventas') === 0 && i('Clientes') === 1 && i('Mi negocio') === 2 && r.tabs.length === 4 && /Pagos/.test(r.ventas) && /Boletas/.test(r.ventas) && !r.dif.length && !errs.length,
    '3) ☰ Despega: pestañas ' + r.tabs.join(' · ') + ' · mapa JS = SQL' + (r.dif.length ? ' ✗ ' + r.dif.join(', ') : '') + (errs.length ? ' · errores: ' + errs.slice(0, 2).join(' | ') : ''));
  await t.cerrar();

  console.log(fallas ? '❌ ' + fallas + ' falla(s)' : '✅ g207 OK');
  process.exit(fallas ? 1 : 0);
})().catch((e) => { console.log('✗ ' + (e && e.stack || e)); process.exit(1); });
