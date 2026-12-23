// G226 6/6 · CM: el latido de uso funciona aunque "Avisos de descanso" esté guardado como número en los planes (así estaba en vivo). FALLA con lo viejo.
// Uso: node g226p6.js   (RAIZ=/carpeta/con/los/repos/viejos para comparar)
const { execSync, spawnSync } = require('child_process');
const DB = 'g226p6' + (process.env.RAIZ ? 'v' : ''), U = '00000000-0000-4000-8000-0000000000a1';
execSync(__dirname + '/base.sh ' + (process.env.RAIZ || '/home/user') + '/centromando ' + DB, { stdio: 'ignore' });
const latido = (valor) => { // con el día ya pasado del límite: si el plan dice que sí, tiene que avisar
  const r = spawnSync('psql', ['-h', '/var/tmp/pgb', '-p', '54329', '-U', 'postgres', '-Atq', '-v', 'ON_ERROR_STOP=1', '-d', DB], { encoding: 'utf8', input: `begin;
    insert into auth.users (id, email) values ('${U}', 'a@x.cl'); update public.planes set limites = limites || '{"descanso": ${valor}}';
    select set_config('request.jwt.claim.sub', '${U}', true); select public.uso_latido(1); update public.uso_dia set app_min = 500;
    select '#' || coalesce(public.uso_latido(1) ->> 'aviso', 'sin aviso'); rollback;` });
  return r.status ? r.stderr.split('\n')[0] : (r.stdout.match(/^#(.*)$/m) || [])[1]; };
let f = 0; const ok = (c, m, x) => { if (!c) f++; console.log((c ? '✓ ' : '✗ ') + m + (c ? '' : '\n  ' + JSON.stringify(x))); };
const si = ['60', '"30"', 'true'].map(latido), no = ['false', '0', '""', 'null'].map(latido);
ok(si.every((x) => /^Llevas/.test(x)) && no.every((x) => x === 'sin aviso'), '⏱️ el tiempo de uso se cuenta y avisa con el plan en número, texto o sí/no', { si, no });
console.log(f ? '❌ hay fallas' : '✅ G226 p6'); process.exit(f ? 1 : 0);
