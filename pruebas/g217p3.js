// G217 3/6 · 🛟 Catch propios de Despega y Reservaki: 3 verificaciones (320 px, oscuro), FALLAN con lo viejo:
//   1) código: ningún catch propio que muestra el mensaje queda sin CFX_ERRORES.falla (lo del núcleo va aparte);
//   2) Despega y 3) Reservaki: con la sesión abierta, un error de programación atajado queda anotado y la pantalla muestra lo mismo de antes; un aviso normal NO se anota.
// Uso: node g217p3.js   (DES=/otra/copia RES=/otra/copia para comparar con lo viejo)
const { execSync } = require('child_process'), fs = require('fs'), path = require('path');
const { abrir } = require('./h'), { APPS, entrar } = require('./apps6');
let fallas = 0; const ok = (c, m, x) => { if (!c) fallas++; console.log((c ? '✓ ' : '✗ ') + m + (c || !x ? '' : '\n  ' + JSON.stringify(x).slice(0, 900))); };
const H = '/home/user/', R = { despega: process.env.DES || H + 'despegapyme', barberia: process.env.RES || H + 'reservaki' };
process.env.ANCHO = '320';
const nucleo = new Set(fs.readdirSync(__dirname + '/../nucleo'));
// Catch con llaves (try…catch y .catch((e) => {…})) y flechas sin llaves: cuerpo, y si muestra x.message sin avisar al capturador.
const sinFalla = (raiz) => {
  const mal = []; let n = 0;
  for (const f of execSync('git ls-files', { cwd: raiz }).toString().split('\n').filter((x) => /\.(js|html)$/.test(x) && !/vendor|^supabase|^sw\.js|^worker\.js|^contador|legal/.test(x) && !nucleo.has(path.basename(x)))) {
    const s = fs.readFileSync(path.join(raiz, f), 'utf8'), re = /catch\s*\((?:\(?)(\w+)\)?(?:\)\s*|\s*=>\s*)/g; let m;
    while ((m = re.exec(s))) {
      let i = re.lastIndex, k = i; if (s[i] === '{') { let p = 0; do { if (s[k] === '{') p++; if (s[k] === '}') p--; k++; } while (p && k < s.length); } else k = s.indexOf('\n', i);
      const c = s.slice(i, k), e = m[1]; if (!c.includes(e + '.message') || !/toast|innerHTML|textContent|error/i.test(c)) continue;
      n++; if (!c.includes('CFX_ERRORES.falla(')) mal.push(f + ':' + s.slice(0, i).split('\n').length);
    }
  }
  return { n, mal };
};
(async () => {
  const d = sinFalla(R.despega), r = sinFalla(R.barberia);
  ok(d.n > 90 && r.n > 45 && !d.mal.length && !r.mal.length, '1) catch con mensaje: Despega ' + d.n + ' (sin avisar ' + d.mal.length + ') · Reservaki ' + r.n + ' (sin avisar ' + r.mal.length + ')', d.mal.concat(r.mal));
  // [app, nombre, consulta que se rompe, cómo abrir la pantalla, dónde se ve el mensaje, 'dónde' que se anota]
  for (const [i, app, nombre, fn, hash, z, donde] of [[2, 'despega', 'Despega', 'mis_links_pago', '#links', '#linksBody', 'inicio'], [3, 'barberia', 'Reservaki', 'chat_lista', '#chat', '[data-l]', 'chat']]) {
    let t;
    try {
      const db = 'g217p3_' + app; execSync(__dirname + '/base.sh ' + R[app] + ' ' + db, { stdio: 'ignore' });
      t = await abrir(R[app], db); const p = t.page; await p.emulateMedia({ colorScheme: 'dark' });
      await t.sim.su(`insert into public.cfx_config values ('errores', '{"activo":true}') on conflict (clave) do update set valor = excluded.valor`);
      // La consulta elegida se rompe según localStorage g217 = [tipo, mensaje] (se pone al crear Cuenta, antes de que la use la app).
      await p.addInitScript((f) => {
        window.CFX_ERRORES_LOCAL = true; localStorage.setItem('cfx-err-on', '1'); let C; const x = JSON.parse(localStorage.getItem('g217') || 'null');
        Object.defineProperty(window, 'Cuenta', { configurable: true, get: () => C, set: (v) => { const r = v.rpc; if (x) v.rpc = function (n) { return n === f ? Promise.reject(new window[x[0]](x[1])) : r.apply(v, arguments); }; C = v; } });
      }, fn);
      const [u, correo, sel, tab] = await APPS[app][2](t); await entrar(p, t.base, u, correo, 'clave123', sel, tab); await t.sinModales();
      const donde0 = await p.evaluate(() => location.pathname);
      const prueba = async (tipo, msg) => {
        await p.evaluate((x) => localStorage.setItem('g217', JSON.stringify(x)), [tipo, msg]); await p.goto('about:blank'); await p.goto(t.base + donde0 + hash);
        const ve = await p.waitForFunction(([q, ms]) => [...document.querySelectorAll(q)].some((x) => x.textContent.includes(ms)), [z, msg], { timeout: 8000 }).then(() => true, () => false);
        let an = []; for (let k = 0; k < (tipo === 'Error' ? 8 : 32) && !an.length; k++) { await p.waitForTimeout(250); an = (await t.sim.pool.query('select tipo, mensaje, donde from public.cfx_errores where mensaje like $1', ['%' + msg + '%'])).rows; }
        return { ve, an, ancho: await p.evaluate(() => document.documentElement.scrollWidth) };
      };
      const aviso = await prueba('Error', 'g217 aviso normal'), roto = await prueba('TypeError', 'g217 roto');
      await p.screenshot({ path: __dirname + '/capturas/g217p3-' + app + '.png' });
      ok(aviso.ve && !aviso.an.length && roto.ve && roto.an.length === 1 && roto.an[0].tipo === 'js' && roto.an[0].donde.startsWith(donde + '\n') && roto.ancho <= 320, i + ') ' + nombre + ': el error se ve ' + roto.ve + ' y se anota ' + roto.an.length + ' · el aviso normal se ve ' + aviso.ve + ' y se anota ' + aviso.an.length, { aviso, roto });
    } catch (e) { ok(false, i + ') ' + nombre + ': ' + e.message.split('\n')[0]); }
    if (t) await t.cerrar();
  }
  console.log(fallas ? '✗ ' + fallas + ' falla(s)' : '✓ g217p3 OK'); process.exit(fallas ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
