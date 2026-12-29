// G235 🔔 Avisos, próximamente y precio de temporada. Uso: node g235.js   (base local como en base.sh; necesita el núcleo ya repartido en supabase/instalar.sql)
//   Pone el SQL 2 veces en la base del Centro de Mando y corre cada pruebas/g235_*.sql: cada línea que falla dice cuál. Parte 6: falta g235_turno.sql (máximo, prioridad, pausa y pago que siempre llega).
const { execSync, spawnSync } = require('child_process'), fs = require('fs'), path = require('path'), CM = process.argv[2] || path.join(__dirname, '..'), DB = 'g235';
const P = ['-h', process.env.PGHOST || '/var/tmp/pgb', '-p', process.env.PGPORT || '54329', '-U', 'postgres', '-v', 'ON_ERROR_STOP=1', '-q', '-d', DB, '-f'];
let mal = 0; const ok = (c, m) => { if (!c) mal++; console.log((c ? '✓ ' : '✗ ') + m); };
const corre = (f) => { const r = spawnSync('psql', [...P, f], { encoding: 'utf8', maxBuffer: 1e8 }); return { bien: r.status === 0, casos: (r.stderr.match(/✅/g) || []).length, error: (r.stderr.match(/ERROR:.*/) || [''])[0] }; };
execSync('bash ' + path.join(__dirname, 'base.sh') + ' ' + CM + ' ' + DB, { stdio: 'ignore' });
const dos = corre('/tmp/instalar_' + DB + '.sql'); ok(dos.bien, 'el SQL corre 2 veces ' + dos.error);
fs.readdirSync(__dirname).filter((f) => /^g235_.*\.sql$/.test(f)).sort().forEach((f) => { const r = corre(path.join(__dirname, f)); ok(r.bien && r.casos > 0, f + ': ' + r.casos + ' casos ' + r.error); });
console.log(mal ? '✗ ' + mal + ' falla(s)' : '✓ G235 bien'); process.exit(mal ? 1 : 0);
