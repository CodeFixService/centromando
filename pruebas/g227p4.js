// 🚀 G227 4/6 · Menos pedidos a Supabase al abrir. FALLA con lo de antes (21 a 44 pedidos por apertura, 7 a 9 vueltas en fila, varios repetidos).
//   1) las 6, segunda apertura con sesión: todo lo adelantado se usa (nada de más), ninguna lectura se repite, menos pedidos que antes y Despega no pide lo de Ajustes hasta abrirlo (pestaña u hoja directa)
//   2) lo adelantado nunca cruza cuentas: otra sesión, sesión vencida o sin internet = pedido normal; si la app escribe, se vuelve a preguntar
//   3) CM pide lo mío por dueño y aparte lo que me compartieron, y se ve exactamente lo mismo que deja ver la base; índices nuevos puestos y el SQL corre 2 veces
// Uso: node g227p4.js   (~50 s) · RAIZ=<carpeta> prueba otra copia de las 6
const { promisify } = require('util'), { exec } = require('child_process'), fs = require('fs'), vm = require('vm'), { abrir } = require('./h'), { APPS, entrar } = require('./apps6');
const RAIZ = process.env.RAIZ || '/home/user'; process.env.ANCHO = '320';
let f = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) f++; };
// app: carpeta, página, máximo de pedidos en los primeros 2,5 s
const L = { cm: ['centromando', '/app/#hoy', 18], despega: ['despegapyme', '/', 18], barberia: ['reservaki', '/equipo/#hoy', 20], billetera: ['billetera', '/app/', 17], bicitaller: ['bicitaller', '/taller/#hoy', 25], estaciona: ['estacionamiento', '/#/', 11] };
const mal = [[], [], []], di = (n, c, m) => { if (!c) mal[n - 1].push(m); };

// 2) adelanto.js solo, con un navegador de mentira
async function solo() {
  const src = fs.readFileSync(RAIZ + '/centromando/nucleo/adelanto.js', 'utf8'), B = 'https://x.supabase.co', dormir = (ms) => new Promise((r) => setTimeout(r, ms));
  const armar = (o = {}) => {
    const salio = [], w = { console, URL, Date, JSON, Map, Set, setTimeout: (g, ms) => { const x = setTimeout(g, ms); x.unref(); return x; }, Promise, Object, String, Array, decodeURIComponent, navigator: { onLine: o.red !== false }, sessionStorage: { getItem: () => null },
      localStorage: { getItem: (k) => (k === 's' ? JSON.stringify({ access_token: 'ANA', user: { id: 'ana' }, expires_at: Date.now() / 1000 + (o.queda == null ? 3000 : o.queda) }) : null) },
      CFX_CONFIG: { SUPABASE_URL: B, SUPABASE_ANON_KEY: 'k' }, CFX_ERRORES: { lee: (n) => /^(saldo|cuenta|cfx_)/.test(n), falla() {} },
      CFX_PIDE: { sesion: 's', escribe: { aplicar: (n) => n > 0 }, lista: (id) => ['saldo', ['cuenta', { a: 1, b: 2 }], 'avisos?id=eq.' + id + '*'] },
      fetch: async (u, x) => { const tk = (x.headers.Authorization || '').slice(7); salio.push(tk + ' ' + String(u).slice(B.length + 9)); const n = salio.length; const r = { ok: !(o.falla && n < 4), json: async () => (/aplicar/.test(u) ? o.aplico || 0 : { tk, n }) }; r.clone = () => r; return r; } };
    w.window = w; vm.runInNewContext(src, w); const n0 = salio.length;
    return { salio, n0, pide: async (ruta, tk = 'ANA', cuerpo = '{}') => { const n = salio.length, r = await w.fetch(B + '/rest/v1/' + ruta, ruta.includes('?') ? { headers: { Authorization: 'Bearer ' + tk } } : { method: 'POST', body: cuerpo, headers: { Authorization: 'Bearer ' + tk } }); return { nuevo: salio.length > n, d: await r.json() }; } };
  };
  let a = armar(); di(2, a.n0 >= 6 && a.salio.every((x) => x.startsWith('ANA ')), 'no adelantó con la sesión guardada');
  di(2, !(await a.pide('rpc/saldo')).nuevo, 'no usó lo adelantado'); di(2, (await a.pide('rpc/saldo')).nuevo, 'lo adelantado sirvió 2 veces');
  di(2, !(await a.pide('rpc/cuenta', 'ANA', '{"b":2,"a":1}')).nuevo, 'el orden de los datos cambia el pedido'); di(2, !(await a.pide('avisos?id=eq.ana')).nuevo && !(await a.pide('avisos?id=eq.ana')).nuevo, 'los avisos se piden 2 veces');
  a = armar(); const r = await a.pide('rpc/saldo', 'BETO'); di(2, r.nuevo && r.d.tk === 'BETO', 'Beto recibió lo de Ana'); di(2, (await a.pide('rpc/cuenta', 'ANA', '{"a":9}')).nuevo, 'otros datos y misma respuesta');
  a = armar(); await a.pide('rpc/guardar'); di(2, (await a.pide('rpc/saldo')).nuevo, 'después de escribir siguió lo viejo');
  a = armar({ aplico: 0 }); await a.pide('rpc/aplicar'); di(2, !(await a.pide('rpc/saldo')).nuevo, 'aplicar sin cambios botó lo adelantado');
  a = armar({ aplico: 2 }); await a.pide('rpc/aplicar'); di(2, (await a.pide('rpc/saldo')).nuevo, 'aplicar cambió algo y siguió lo viejo');
  a = armar({ falla: true }); di(2, (await a.pide('rpc/saldo')).nuevo, 'un adelanto con error no se pidió de nuevo');
  di(2, armar({ queda: 60 }).n0 === 0 && armar({ queda: -9 }).n0 === 0, 'adelantó con la sesión vencida'); di(2, armar({ red: false }).n0 === 0, 'adelantó sin internet'); await dormir(1);
}

(async () => {
  await solo().catch((e) => di(2, false, e.message.split('\n')[0]));
  await Promise.all(Object.entries(L).map(async ([app, [repo, url, max]]) => {
    const db = 'g227p4_' + app; await promisify(exec)(__dirname + '/base.sh ' + RAIZ + '/' + repo + ' ' + db);
    const t = await abrir(RAIZ + '/' + repo, db), p = t.page; let ped = [], t0 = 0; const e1 = (c, m) => di(1, c, app + ': ' + m), e3 = (c, m) => di(3, c, m);
    p.on('request', (x) => { const u = x.url(), i = u.indexOf('/rest/v1/'); if (i > 0 && x.method() !== 'OPTIONS') ped.push([x.method() + ' ' + u.slice(i + 9) + ' ' + (x.postData() || ''), Date.now() - t0]); });
    try {
      const [u, correo, sel, tab] = await APPS[app][2](t); await entrar(p, t.base, u, correo, 'clave123', sel, tab); await t.sinModales();
      const ir = async (x) => { await p.goto('about:blank'); ped = []; t0 = Date.now(); await p.goto(t.base + x); await p.waitForTimeout(6500); };
      await ir(url); await ir(url);
      const A = await p.evaluate(() => window.CFX_ADELANTO || null), abre = ped.filter((x) => x[1] < 2500).map((x) => x[0]), veces = {}; abre.forEach((x) => { veces[x] = (veces[x] || 0) + 1; });
      e1(A && A.pedidos.length > 5, 'no adelanta'); e1(!A || !A.pedidos.filter((x) => !A.usados.includes(x)).length, 'adelantado sin usar: ' + (A && A.pedidos.filter((x) => !A.usados.includes(x)).join(' · ')));
      if (process.env.V) console.log(app + '\n  ' + ped.map((x) => x[1] + ' ' + x[0].slice(0, 90)).join('\n  '));
      e1(abre.length <= max, abre.length + ' pedidos (máx. ' + max + ')');
      const rep = Object.keys(veces).filter((x) => veces[x] > 1); e1(!rep.length, 'repetidos ' + rep.join(' · '));
      if (app === 'despega') {
        const aj = /mis_links_pago|mp_estado|boleta_estado|mi_equipo|cfx_redes_mias|mi_despacho/; e1(!abre.some((x) => aj.test(x)), 'pidió Ajustes al abrir');
        await ir('/#ajustes'); const n1 = ped.filter((x) => aj.test(x[0])).length; e1(n1 >= 6, 'Ajustes no pidió lo suyo ' + n1); await ir('/#links'); e1(ped.some((x) => /mis_links_pago/.test(x[0])), 'la hoja directa quedó vacía');
      }
      if (app === 'cm') {
        const s = t.sim.su, yo = (await s('select id from auth.users where email = $1', [correo]))[0].id, otra = (await t.sim.crearUsuario('otra@x.cl', 'clave123')).id;
        await s("insert into public.items (owner, tipo, titulo, estado, created_at) select o, 'nota', n, 'abierto', now() - m * interval '1 day' from (values ($1::uuid, 'mía vieja', 9), ($2::uuid, 'compartida', 5), ($2::uuid, 'ajena', 4), ($1::uuid, 'mía nueva', 1)) v(o, n, m)", [yo, otra]);
        await s("insert into public.compartidos (item, con, de) select id, $1, owner from public.items where titulo = 'compartida'", [yo]);
        await ir(url); const ve = await p.evaluate(() => CM.items.filter((i) => i.tipo === 'nota').map((i) => i.titulo + (CM.ajeno(i) ? '*' : '')).join()); e3(ve === 'mía vieja,compartida*,mía nueva', 'se ve ' + ve);
        const c = await t.sim.pool.connect(); await c.query('begin'); await c.query("select set_config('request.jwt.claim.sub', $1, true)", [yo]); await c.query('set local role authenticated');
        const base = (await c.query('select count(*)::int n from public.items')).rows[0].n; await c.query('rollback'); c.release(); e3(base === await p.evaluate(() => CM.items.length), 'la base deja ver ' + base);
        e3(ped.filter((x) => /^GET items\?/.test(x[0])).every((x) => /owner=eq\.|id=in\./.test(x[0])), 'pide los elementos sin decir de quién');
      }
      const ix = { cm: 'compartidos_de_idx', barberia: 'ofertas_barberia_idx' }[app];
      if (ix) { e3((await t.sim.su('select 1 from pg_indexes where indexname = $1', [ix])).length, 'falta ' + ix);
        const { stdout } = await promisify(exec)('psql -h ' + (process.env.PGHOST || '/var/tmp/pgb') + ' -p ' + (process.env.PGPORT || 54329) + ' -U postgres -d ' + db + ' -q -v ON_ERROR_STOP=1 -f /tmp/instalar_' + db + '.sql 2>&1 | grep "ERROR:" || true'); e3(!stdout, 'el SQL no corre 2 veces: ' + stdout.slice(0, 200)); }
    } catch (e) { di(1, false, app + ': ' + e.message.split('\n')[0]); }
    await t.cerrar();
  }));
  const fin = (n, m) => ok(!mal[n].length, m + (mal[n].length ? ' → ' + mal[n].join(' · ') : ''));
  fin(0, 'las 6 abren con menos pedidos, sin repetir ni pedir de más; Ajustes de Despega pide lo suyo al abrirse');
  fin(1, 'lo adelantado no cruza cuentas, no usa sesiones vencidas y se bota si la app escribe');
  fin(2, 'CM: lo mío y lo compartido, igual que lo que deja ver la base; índices puestos');
  console.log(f ? '✗ ' + f + ' fallas' : 'TODO OK'); process.exit(f ? 1 : 0);
})();
