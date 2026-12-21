// G211 parte 6 · 🟠 FUNCIONES EDGE: un POST sin "accion" (push, cola, limpieza) lo podía gatillar cualquiera con la llave pública.
//   Ahora solo el cron de la base ({ cron: cfx_cron_clave() }), la clave de servicio o (para el push que las apps empujan) una sesión.
//   Billetera 'limpiar' pide cron o admin; Estaciona solo borra archivos con cron/servicio. FALLA con el código viejo.
//   Sin base ni Deno: transpila las 4 funciones (CM servidor, BiciTaller servidor, Billetera enviar, Estaciona enviar) con supabase de mentira.
// Uso: node g211p6.js
const ts = require(require.resolve('typescript', { paths: ['/opt/node22/lib/node_modules', __dirname] }));
const fs = require('fs'), path = require('path'), os = require('os');
let f = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) f++; };
const R = path.join(__dirname, '../..');
const FN = { CM: 'centromando/supabase/functions/servidor', BiciTaller: 'bicitaller/supabase/functions/servidor', Billetera: 'billetera/supabase/functions/enviar', Estaciona: 'Estacionamiento/supabase/functions/enviar' };
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'g211p6-'));
let trabajo = [];  // lo que la función hizo con la base (aparte de pedir la clave del cron)
globalThis.__sb = () => {
  const cadena = () => new Proxy(function () {}, { get: (t, k) => k === 'then' ? (r) => r({ data: [], error: null }) : cadena(), apply: () => cadena() });
  return {
    rpc: async (n) => { if (n !== 'cfx_cron_clave') trabajo.push(n); return n === 'cfx_cron_clave' ? { data: 'CLAVE-CRON', error: null } : n === 'push_pendientes' ? { data: { envios: [], claves: {} }, error: null } : n === 'srv_es_admin' ? { data: false, error: null } : { data: [], error: null }; },
    from: (t) => { trabajo.push('from:' + t); return cadena(); },
    storage: { from: () => ({ remove: async () => ({}) }) },
    auth: { getUser: async (j) => ({ data: { user: j === 'SESION' ? { id: 'u1' } : null } }), admin: {} },
  };
};
globalThis.__stub = new Proxy({}, { get: () => new Proxy(function () { return {}; }, { get: (t, k) => k === 'then' ? undefined : () => ({}) }) });
const cargar = async (nombre) => {
  let s = fs.readFileSync(path.join(R, FN[nombre], 'index.ts'), 'utf8');
  s = s.replace(/^import\s+(\w+)\s+from\s+'[^']+';/gm, 'const $1 = __stub.$1;')
    .replace(/^import\s+\{([^}]+)\}\s+from\s+'[^']+';/gm, (m, l) => l.split(',').map((x) => x.trim()).filter(Boolean).map((x) => x === 'createClient' ? 'const createClient = () => __sb();' : 'const ' + x + ' = __stub.' + x + ';').join('\n'));
  const js = ts.transpileModule(s, { compilerOptions: { target: 99, module: 99 } }).outputText;
  let h = null;
  globalThis.Deno = { env: { get: (k) => ({ SUPABASE_URL: 'http://x', SUPABASE_SERVICE_ROLE_KEY: 'SERVICIO' })[k] }, serve: (fn) => { h = fn; } };
  const p = path.join(tmp, nombre + '.mjs'); fs.writeFileSync(p, js); await import(p);
  return async (body, jwt) => { trabajo = []; const r = await h(new Request('http://x/', { method: 'POST', headers: { Authorization: 'Bearer ' + (jwt || 'ANON') }, body: JSON.stringify(body) })); return { st: r.status, j: await r.json().catch(() => ({})), hizo: trabajo.slice() }; };
};
(async () => {
  try {
    const H = {}; for (const n of Object.keys(FN)) H[n] = await cargar(n);
    const malo = [], bueno = [];
    for (const n of Object.keys(H)) {
      const a = await H[n]({}, 'ANON'); if (a.st !== 401 || a.hizo.length) malo.push(n + ' (' + a.st + ', ' + a.hizo.slice(0, 2).join('/') + ')');
      const c = await H[n]({ cron: 'CLAVE-CRON' }), sv = await H[n]({}, 'SERVICIO');
      if (c.st !== 200 || !c.hizo.length || sv.st !== 200 || !sv.hizo.length) bueno.push(n + ' (' + c.st + '/' + sv.st + ')');
    }
    ok(!malo.length, '🔒 POST sin acción con la llave pública: 401 y no toca nada en las 4' + (malo.length ? ' → ' + malo.join(', ') : ''));
    ok(!bueno.length, '⏰ con la clave del cron o la clave de servicio: sigue enviando en las 4' + (bueno.length ? ' → ' + bueno.join(', ') : ''));
    const l = await H.Billetera({ accion: 'limpiar' }, 'SESION'), lc = await H.Billetera({ accion: 'limpiar', cron: 'CLAVE-CRON' });
    const e = await H.Estaciona({ accion: 'push' }, 'SESION'), bt = await H.BiciTaller({}, 'SESION');
    ok(!l.hizo.includes('srv_archivos_por_borrar') && lc.hizo.includes('srv_archivos_por_borrar') && e.st === 200 && !e.hizo.includes('srv_por_borrar') && !e.hizo.some((x) => /borrar/.test(x)) && bt.st === 200,
      '🧹 Billetera limpiar solo cron/admin · Estaciona con sesión empuja push sin borrar archivos · BiciTaller con sesión empuja (' + [l.hizo.length, lc.hizo.length, e.st, e.hizo.join('/'), bt.st].join(' · ') + ')');
  } catch (e) { ok(false, 'se cortó: ' + (e.stack || e.message)); }
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(f ? '✗ ' + f + ' fallaron' : '✓ TODO OK'); process.exit(f ? 1 : 0);
})();
