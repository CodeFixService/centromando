// G212 parte 3 · 🟠 #10 Reservaki: el bloque 🌐 viejo de supabase/pruebas/prueba.sql (dominio guardado directo) cortaba la suite;
//   hoy el dueño PIDE el dominio y el CM lo activa (G206/G209) → la prueba sigue ese flujo y la suite llega al final.
//   🟡 13 DB_VERSION muertos (Despega core.js/index.html '5.2' fijo → aviso "Falta actualizar la base" siempre; CM y BiciTaller config.js) → la base pedida vive solo en version.json → bd.
//   🟡 14 Estaciona "v4 instalada" → la versión real · 🟡 11 CEREBRO (retirado) fuera de analisis.yml y respaldo.yml.
//   FALLA con el código viejo. Uso: node g212p3.js   (necesita el Postgres local de INDUCCION §2)
const fs = require('fs');
const { execSync } = require('child_process');
let f = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) f++; };
const H = '/home/user/', L = (p) => fs.readFileSync(H + p, 'utf8');
// 1) Reservaki: la suite completa pasa (antes se cortaba en el bloque 🌐).
let sal = '';
try {
  sal = execSync('bash ' + H + 'reservaki/supabase/pruebas/correr.sh 2>&1', { encoding: 'utf8', maxBuffer: 64 << 20,
    env: Object.assign({ PGHOST: '/var/tmp/pgb', PGPORT: '54329', PGUSER: 'postgres' }, process.env, { PATH: '/usr/lib/postgresql/16/bin:' + process.env.PATH }) });
} catch (e) { sal = String(e.stdout || '') + String(e.message || ''); }
ok(/TODAS LAS PRUEBAS PASARON/.test(sal) && /OK: el dueño pide su dominio/.test(sal) && /OK: activo: mi_cuenta trae el dominio/.test(sal),
  'Reservaki prueba.sql llega al final con el flujo 🌐 de hoy (pedir → CM activa)' + (/ERROR/.test(sal) ? ' · ' + (sal.match(/ERROR:.*/) || [''])[0] : ''));
// 2) Sin DB_VERSION muertos: la base pedida sale de version.json → bd.
const idx = L('despegapyme/index.html');
ok(!/DB_VERSION/.test(L('despegapyme/shared/core.js') + idx + L('centromando/shared/config.js') + L('bicitaller/shared/config.js') + L('centromando/admin/apps.js')) &&
   /function revisarBase[\s\S]{0,300}version\.json[\s\S]{0,120}\.bd/.test(idx), 'DB_VERSION fuera de Despega/CM/BiciTaller; el aviso de base de Despega compara con version.json → bd');
// 3) Estaciona dice la versión real al instalar · CEREBRO fuera de los workflows del CM.
const est = L('Estacionamiento/supabase/instalar.sql'), wf = L('centromando/.github/workflows/analisis.yml') + L('centromando/.github/workflows/respaldo.yml');
ok(!/v4 instalada/.test(est) && /instalada ✅ versión ' \|\| coalesce\(\(select valor #>> '\{\}' from public\.config where clave = 'version_bd'\)/.test(est) &&
   !/,\s*CEREBRO\]/.test(wf), 'Estaciona "instalada ✅ versión <bd>" · 🧠 CEREBRO fuera de analisis.yml y respaldo.yml');
console.log(f ? '✗ ' + f + ' fallaron' : '✓ TODO OK'); process.exit(f ? 1 : 0);
