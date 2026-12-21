// G214 parte 3 · ¿Qué funciones de la base SOLO LEEN? Revisa las 6 bases (el código de cada función y el de todas las que llama) y lo compara con la
//   lista LEEN de nucleo/errores.js, que es la única que el teléfono puede repetir sola. Una función que escribe NUNCA puede estar ahí.
//   Uso: node lecturas.js            revisa (falla si en LEEN hay una que escribe o que ya no existe)
//        node lecturas.js --lista    imprime la lista al día para pegarla en errores.js
//        node lecturas.js --por-que <funciones>   por qué se considera que escribe
const { execSync, exec } = require('child_process');
const fs = require('fs'), path = require('path');
const { Pool } = require('pg');
const H = '/home/user', BASES = { centromando: 'l_cm', despegapyme: 'l_de', reservaki: 'l_ba', bicitaller: 'l_bi', billetera: 'l_bl', Estacionamiento: 'l_es' };
// Todo lo que cambia algo o sale a internet. Ante la duda (SQL armado con execute, bloqueos) se cuenta como que escribe.
const ESCRIBE = /\b(insert\s+into|update\s+(only\s+)?[\w."]+(\s+(as\s+)?\w+)?\s+set|delete\s+from|merge\s+into|truncate|nextval|setval|pg_notify|notify|execute|for\s+(no\s+key\s+)?update|for\s+share|pg_advisory\w*|create\s+(temp|table)|refresh\s+materialized|alter\s+|drop\s+)|\b(net|cron|http|vault|dblink)\s*\.|\bhttp(_\w+)?\s*\(/i;
// execute 'select …' con texto fijo es una lectura más: se deja su contenido para mirar a qué función llama.
// Revisadas a mano: arman un select con nombre de tabla (no cambian nada) o solo leen la llave guardada.
const SEGURAS = new Set(['_cfx_usado_tabla', 'cfx_secreto']);
// Al leer ponen algo al día (hora de la última visita, liberar lo vencido, crear la fila propia, sumar una vista): es lo mismo que volver a abrir la pantalla.
//   Revisadas una por una el 21/12/2026; no se agrega otra sin mirar su código.
const AL_DIA = new Set(('panel mis_arriendos mis_horas ocupacion ocupacion_publica estacionamiento_detalle mi_estado mi_cuenta mis_links hoy_negocio portal_ver admin_resumen resumen mis_avisos').split(' '));
const pelar = (s) => s.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/--[^\n]*/g, ' ').replace(/\bexecute\s+'(\s*select\b(?:[^']|'')*)'(?!\s*\|\|)/gi, ' $1 ').replace(/'(?:[^']|'')*'/g, "''");

async function analizar(db) {
  const pool = new Pool({ host: process.env.PGHOST || '/var/tmp/pgb', port: +(process.env.PGPORT || 54329), user: 'postgres', database: db, max: 1 });
  const f = (await pool.query(`select p.proname n, coalesce(p.prosrc, '') || ' ' || coalesce(pg_get_function_sqlbody(p.oid), '') src, l.lanname l,
      s.nspname = 'public' and (has_function_privilege('anon', p.oid, 'execute') or has_function_privilege('authenticated', p.oid, 'execute')) pub
    from pg_proc p join pg_namespace s on s.oid = p.pronamespace join pg_language l on l.oid = p.prolang
    where s.nspname not in ('pg_catalog', 'information_schema') and p.prokind in ('f', 'p') and p.prorettype <> 'trigger'::regtype`)).rows;
  await pool.end();
  const m = new Map();
  for (const x of f) { // las que se llaman igual se juntan: si una escribe, el nombre escribe
    const s = pelar(x.src), a = m.get(x.n) || { pub: false, mal: '', usa: new Set() };
    a.pub = a.pub || x.pub;
    const e = s.match(ESCRIBE); if (e && !a.mal && !SEGURAS.has(x.n)) a.mal = e[0].trim(); if (!/^(sql|plpgsql)$/.test(x.l) && !a.mal) a.mal = 'lenguaje ' + x.l;
    a.nombres = (a.nombres || []).concat(s.match(/\b[a-z_][a-z0-9_]*(?=\s*\()/gi) || []); m.set(x.n, a);
  }
  for (const [n, a] of m) a.usa = new Set(a.nombres.map((x) => x.toLowerCase()).filter((x) => x !== n && m.has(x)));
  for (let otra = true; otra;) { otra = false; for (const a of m.values()) if (!a.mal) for (const u of a.usa) if (m.get(u).mal) { a.mal = u + ' → ' + m.get(u).mal; otra = true; break; } }
  return m;
}
// Las 6 bases a la vez (cada una es independiente).
async function calcular() {
  const una = (repo, db) => new Promise((ok, mal) => exec(__dirname + '/base.sh ' + path.join(H, repo) + ' ' + db, { maxBuffer: 1 << 26 }, (e) => (e ? mal(e) : ok()))).then(() => analizar(db)).then((m) => [repo, m]);
  return Object.fromEntries(await Promise.all(Object.entries(BASES).map(([r, d]) => una(r, d))));
}
const lista = () => { const m = fs.readFileSync(path.join(__dirname, '../nucleo/errores.js'), 'utf8').match(/LEEN = new Set\(\(([\s\S]*?)\)\.split/); return m ? (m[1].match(/'[^']*'/g) || []).map((x) => x.slice(1, -1)).join('').split(/\s+/).filter(Boolean) : []; };
// Nombre pedido por el código de la página de cada app (entre comillas) y que en TODAS las bases donde existe solo lee.
function lecturas(todo) {
  const pedidas = new Set();
  for (const repo of Object.keys(BASES)) for (const f of execSync("git ls-files '*.js' '*.html'", { cwd: path.join(H, repo), encoding: 'utf8' }).split('\n')) {
    if (!f || /(^|\/)(pruebas|vendor|supabase|docs|tunel|analisis)\//.test(f)) continue;
    for (const x of fs.readFileSync(path.join(H, repo, f), 'utf8').matchAll(/['"`]([a-z_][a-z0-9_]{2,})['"`]/g)) pedidas.add(x[1]);
  }
  const bases = Object.values(todo);
  return [...pedidas].filter((n) => { const l = bases.map((m) => m.get(n)).filter(Boolean); return !/^invitar_/.test(n) && l.some((a) => a.pub) && (AL_DIA.has(n) || l.every((a) => !a.mal)); }).sort();
}
// Problemas de la lista de errores.js: [] = está bien
function problemas(todo) {
  const bases = Object.values(todo), l = lista();
  if (!l.length) return ['errores.js no tiene la lista LEEN'];
  return l.map((n) => { const x = bases.map((m) => m.get(n)).filter(Boolean), mal = !AL_DIA.has(n) && x.find((a) => a.mal); return !x.length ? n + ': no existe' : mal ? n + ': escribe (' + mal.mal + ')' : ''; }).filter(Boolean);
}
module.exports = { calcular, lecturas, problemas, lista };

if (require.main === module) (async () => {
  const todo = await calcular(), a = process.argv.slice(2);
  if (a[0] === '--lista') { console.log(lecturas(todo).join(' ')); return; }
  if (a[0] === '--por-que') { for (const f of a.slice(1)) for (const [r, m] of Object.entries(todo)) if (m.has(f)) console.log(f + ' · ' + r + ': ' + (m.get(f).mal || 'solo lee')); return; }
  const p = problemas(todo), nuevas = lecturas(todo).filter((n) => !lista().includes(n));
  p.forEach((x) => console.log('✗ ' + x));
  if (nuevas.length) console.log('· sin anotar (no se repiten solas): ' + nuevas.join(' '));
  console.log(p.length ? '✗ ' + p.length + ' fallaron' : '✓ TODO OK'); process.exit(p.length ? 1 : 0);
})();
