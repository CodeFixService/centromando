// G217 4/6 · 🛟 Catch propios de Billetera, BiciTaller y CM + funciones "servidor" (CM y BiciTaller): 3 verificaciones, FALLAN con lo viejo:
//   1) código: ningún catch propio que muestra el error queda sin avisar (directo con CFX_ERRORES.falla o por error(e) de Billetera, que ya avisa);
//   2) las 3 apps abiertas (320 px, oscuro): un error de programación atajado se ve igual que antes y queda anotado 1 vez; un aviso normal NO se anota;
//   3) las 2 funciones corren de verdad con servicios simulados: anotan push rechazado, claves que faltan, pago y acción que falla; un celular dado de baja (410) no se anota, y si anotar falla la función responde igual.
// Uso: node --experimental-strip-types g217p4.js   (BIL=/copia TAL=/copia CM=/copia para comparar con lo viejo)
const { execSync, exec } = require('child_process'), fs = require('fs'), path = require('path'), os = require('os');
const { abrir } = require('./h'), { APPS, entrar } = require('./apps6');
let fallas = 0; const ok = (c, m, x) => { if (!c) fallas++; console.log((c ? '✓ ' : '✗ ') + m + (c || !x ? '' : '\n  ' + JSON.stringify(x).slice(0, 1200))); };
const H = '/home/user/', R = { billetera: process.env.BIL || H + 'billetera', bicitaller: process.env.TAL || H + 'bicitaller', cm: process.env.CM || H + 'centromando' };
process.env.ANCHO = '320';
const nucleo = new Set(fs.readdirSync(__dirname + '/../nucleo'));
// A propósito sin avisar: vuelven a lanzar el mismo error (avisa quien lo recibe).
const LANZA = /^\{\s*if \((!\/Sin conexión\/\.test\(\w+\.message\)|\w+\.message !== SIN_RED|!\w+\.cola|navigator\.onLine)\) throw \w+;/;
// Lo mismo al final del catch (asistente de BiciTaller: la hoja del núcleo ia.js recibe el error y ahí se avisa).
const LANZA_FIN = /^\{\s*if \((\w+)\.cola\) return \{ cola: true \}; throw [^;]*: \1; \}$/;
const sinFalla = (raiz, app) => {
  const mal = []; let n = 0;
  const core = app === 'billetera' && /function error\(e\) \{\s*window\.CFX_ERRORES && CFX_ERRORES\.falla\(/.test(fs.readFileSync(raiz + '/js/core.js', 'utf8'));
  for (const f of execSync('git ls-files', { cwd: raiz }).toString().split('\n').filter((x) => /\.(js|html)$/.test(x) && !/vendor|^supabase|^sw\.js|^worker\.js|^contador|legal|\.min\.js|^nucleo|^pruebas|^tunel|^docs/.test(x) && !nucleo.has(path.basename(x)))) {
    const s = fs.readFileSync(path.join(raiz, f), 'utf8'), re = /catch\s*\((?:\(?)(\w+)\)?(?:\)\s*|\s*=>\s*)/g; let m;
    while ((m = re.exec(s))) {
      let i = re.lastIndex, k = i; if (s[i] === '{') { let p = 0; do { if (s[k] === '{') p++; if (s[k] === '}') p--; k++; } while (p && k < s.length); } else k = s.indexOf('\n', i);
      const c = s.slice(i, k), e = m[1], muestra = c.includes(e + '.message') || new RegExp('\\b(nf|err|error|traducir)\\(' + e + '\\)|\\bfallo\\(.*, ' + e + '\\)').test(c);
      if (!muestra || LANZA.test(c) || LANZA_FIN.test(c) || /taller_ingreso_nueva\|function/.test(c)) continue;
      n++; if (!c.includes('CFX_ERRORES.falla(') && !(core && new RegExp('\\berror\\(' + e + '\\)').test(c))) mal.push(f + ':' + s.slice(0, i).split('\n').length);
    }
  }
  return { n, mal };
};
// [app, consulta que se rompe, #pantalla, qué tocar al abrirla]
const PANT = [['billetera', 'resumen_caja', '#caja'], ['bicitaller', 'taller_clientes', '#clientes'], ['cm', 'vinculo_codigo', '#mas', 'Cuentas vinculadas']];
async function pantallas() {
  return Promise.all(PANT.map(async ([app, fn, hash, tocar]) => {
    let t; const o = { app };
    try {
      const db = 'g217p4_' + app; await new Promise((si, no) => exec(__dirname + '/base.sh ' + R[app] + ' ' + db, { maxBuffer: 1 << 28 }, (e) => (e ? no(e) : si())));
      t = await abrir(R[app], db); const p = t.page; await p.emulateMedia({ colorScheme: 'dark' });
      await t.sim.su(`insert into public.cfx_config values ('errores', '{"activo":true}') on conflict (clave) do update set valor = excluded.valor`);
      // La consulta elegida se rompe según localStorage g217 = [tipo, mensaje]; se cambia al crear LC/App, antes de que la use la app.
      await p.addInitScript((f) => {
        window.CFX_ERRORES_LOCAL = true; localStorage.setItem('cfx-err-on', '1'); const x = JSON.parse(localStorage.getItem('g217') || 'null');
        for (const g of ['LC', 'App']) { let C; Object.defineProperty(window, g, { configurable: true, get: () => C, set: (v) => { const r = v && v.rpc; if (x && r) v.rpc = function (n) { return n === f ? Promise.reject(new window[x[0]](x[1])) : r.apply(v, arguments); }; C = v; } }); }
      }, fn);
      const [u, correo, sel, tab] = await APPS[app][2](t); await entrar(p, t.base, u, correo, 'clave123', sel, tab); await t.sinModales();
      const donde0 = await p.evaluate(() => location.pathname); o.ruta = donde0;
      const prueba = async (tipo, msg) => {
        await p.evaluate((x) => localStorage.setItem('g217', JSON.stringify(x)), [tipo, msg]); await p.goto('about:blank'); await p.goto(t.base + donde0 + hash);
        if (tocar) await p.getByText(tocar, { exact: true }).first().click({ timeout: 9000 });
        const ve = await p.waitForFunction((ms) => document.body && document.body.innerText.includes(ms), msg, { timeout: 9000 }).then(() => true, () => false);
        let an = []; for (let k = 0; k < (tipo === 'Error' ? 8 : 32) && !an.length; k++) { await p.waitForTimeout(250); an = (await t.sim.pool.query('select tipo, mensaje, donde from public.cfx_errores where mensaje like $1', ['%' + msg + '%'])).rows; }
        return { ve, an: an.map((a) => a.tipo + ' · ' + a.donde.split('\n')[0]), ancho: await p.evaluate(() => document.documentElement.scrollWidth) };
      };
      o.aviso = await prueba('Error', 'g217 aviso normal'); o.roto = await prueba('TypeError', 'g217 roto');
      await p.screenshot({ path: __dirname + '/capturas/g217p4-' + app + '.png' });
      o.ok = o.aviso.ve && !o.aviso.an.length && o.roto.ve && o.roto.an.length === 1 && /^js/.test(o.roto.an[0]) && o.roto.ancho <= 320;
    } catch (e) { o.error = e.message.split('\n')[0]; }
    if (t) await t.cerrar(); return o;
  }));
}
// Corre index.ts en Node: los import de fuera se cambian por simulados y Deno.serve entrega el manejador.
async function funcion(app) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'g217p4-')), src = R[app] + '/supabase/functions/servidor/';
  const S = globalThis.__g217 = { lotes: [], push: [], rpc: {}, caido: false };
  const stub = `const S = globalThis.__g217;
    export const createClient = () => ({ rpc: async (f, a) => { if (f === 'cfx_error_lote') { if (S.caido) throw new Error('base caída'); S.lotes.push(...a.p_lote); return { data: 1 }; } const r = S.rpc[f]; return r ? r(a) : { data: null, error: null }; },
      auth: { getUser: async () => { throw new Error('g217 auth caída'); }, admin: {} }, from: () => ({}) });
    export default { setVapidDetails() {}, sendNotification: async (x) => { const c = S.push.shift(); if (c) throw Object.assign(new Error('rechazado'), { statusCode: c }); } };
    export const INSTALAR = '', DB_VERSION = '0'; export const dominio = 0, dominioNegocio = 0, hostNegocio = 0, estadoNegocio = 0, turnstileDominio = 0, zonaDe = 0;`;
  fs.writeFileSync(d + '/stub.mjs', stub);
  fs.writeFileSync(d + '/f.ts', fs.readFileSync(src + 'index.ts', 'utf8').replace(/from '(npm:|\.\/)[^']+'/g, "from './stub.mjs'").replace('createClient, SupabaseClient', 'createClient'));
  let h; globalThis.Deno = { env: { get: (k) => (k === 'SUPABASE_SERVICE_ROLE_KEY' ? 'srv' : k === 'SUPABASE_URL' ? 'http://x' : '') }, serve: (f) => { h = f; } };
  await import(d + '/f.ts'); fs.rmSync(d, { recursive: true });
  const pedir = async (body, q) => { S.lotes.length = 0; const r = await h(new Request('http://x/' + (q || ''), { method: 'POST', headers: { Authorization: 'Bearer srv' }, body: JSON.stringify(body || {}) })); return { st: r.status, t: await r.text(), an: S.lotes.map((x) => [x.t, x.b, x.m, x.d.split('\n')[0], x.n, x.r].join(' | ')) }; };
  const env = (n) => Array.from({ length: n }, (_, i) => ({ id: i, endpoint: 'e' + i, p256dh: 'p', auth: 'a', titulo: 't', cuerpo: 'c' })), o = {};
  S.rpc.push_pendientes = async () => ({ data: { envios: env(4), claves: { publica: 'a', privada: 'b' } } }); S.push = [403, 429, 410, 0]; o.push = await pedir();
  S.rpc.push_pendientes = async () => ({ data: { envios: env(1), claves: {} } }); o.claves = await pedir();
  S.rpc.cfx_mp_aviso = async () => ({ error: { code: 'XX000', message: 'g217 pago' } }); o.pago = await pedir({}, '?cfx_mp=abc');
  o.accion = await pedir({ accion: 'crear_cuenta' });
  S.caido = true; S.rpc.push_pendientes = async () => ({ error: new Error('g217 base') }); o.caida = await pedir();
  S.caido = false; o.version = JSON.parse((await pedir({ accion: 'ping' })).t).version; o.pub = JSON.parse(fs.readFileSync(R[app] + '/version.json', 'utf8')).funcion;
  const tiene = (r, ...l) => r.an.length === l.length && l.every((x) => r.an.some((a) => a.includes(x)));
  o.ok = tiene(o.push, '403 · El servicio de push no aceptó el aviso | función servidor · push | 1 | 0', '429 · El servicio de push no aceptó el aviso | función servidor · push | 1 | 1') && JSON.parse(o.push.t).enviados === 1
    && tiene(o.claves, 'Faltan las claves push') && tiene(o.pago, 'g217 pago | función servidor · aviso de pago') && o.pago.st === 200 && tiene(o.accion, 'g217 auth caída | función servidor · crear_cuenta') && /g217 auth/.test(o.accion.t)
    && o.caida.st === 500 && /g217 base/.test(o.caida.t) && o.version === o.pub;
  return o;
}
(async () => {
  const c = Object.keys(R).map((a) => [a, sinFalla(R[a], a)]);
  ok(c.every(([, x]) => x.n > 60 && !x.mal.length), '1) catch con mensaje: ' + c.map(([a, x]) => a + ' ' + x.n + ' (sin avisar ' + x.mal.length + ')').join(' · '), c.map(([a, x]) => [a, x.mal.slice(0, 15)]));
  const p = await pantallas(); ok(p.every((x) => x.ok), '2) pantallas: ' + p.map((x) => x.app + (x.ok ? ' bien' : ' MAL')).join(' · '), p);
  const f = []; for (const a of ['cm', 'bicitaller']) { try { f.push([a, await funcion(a)]); } catch (e) { f.push([a, { error: e.message }]); } }
  ok(f.every(([, x]) => x.ok), '3) función servidor: ' + f.map(([a, x]) => a + ' ' + (x.version || '?') + (x.ok ? ' bien' : ' MAL')).join(' · '), f);
  console.log(fallas ? '✗ ' + fallas + ' falla(s)' : '✓ g217p4 OK'); process.exit(fallas ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
