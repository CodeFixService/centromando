// ⚡ G227 5/6 · Copia guardada en el teléfono (service worker de verdad, 6 apps a la vez). FALLA con lo de antes (BiciTaller pregunta 35 archivos en cada apertura; las 6 bajan al instalar letras e íconos que no usan).
//   1) de la versión publicada antes de G227 a la nueva: BiciTaller cambia sola, las otras conservan la suya hasta "Actualizar"; una actualización cortada no rompe nada; sin internet abre
//   2) la letra elegida sigue sin internet y al cambiar de versión; la primera vez no se baja nada de más ni antes de que cargue la página
//   3) BiciTaller: la segunda apertura no pregunta archivos, y la versión nueva llega con "🔄 Actualizar" solo cuando se libera
// Uso: node g227p5.js [app]   (~40 s) · RAIZ=<carpeta> prueba otra copia como "nueva"
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto'), { execFileSync, exec } = require('child_process'), { promisify } = require('util');
const { chromium } = require('playwright'), { crear } = require('./sim');
const RAIZ = process.env.RAIZ || '/home/user', HOY = '/tmp/g227p5_hoy';
// app: [carpeta, commit de main antes de G227, archivo con la versión]
const L = { cm: ['centromando', 'ac0c818', 'shared/config.js'], despega: ['despegapyme', 'd2e0306', 'shared/core.js'], barberia: ['reservaki', 'e4f116a', 'shared/core.js'], billetera: ['billetera', 'b18927e', 'js/core.js'], bicitaller: ['bicitaller', '9816b10', 'shared/config.js'], estaciona: ['estacionamiento', '1a59895', 'js/config.js'] };
const TIPO = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };
let f = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) f++; }, dormir = (ms) => new Promise((r) => setTimeout(r, ms));
const mal = [[], [], []], mas = (v) => v.replace(/\d+$/, (n) => +n + 1);
const hasta = async (fn, ms = 20000) => { const fin = Date.now() + ms; for (;;) { const r = await fn().catch(() => null); if (r || Date.now() > fin) return r; await dormir(200); } };
// Como Cloudflare: etag, 304, no-cache y index.html → carpeta. est: { raiz, v (versión que dice lo publicado), corta (archivo que falla) }
const servir = (est, arch) => new Promise((si) => { const s = http.createServer((q, r) => {
  const p = decodeURIComponent(new URL(q.url, 'http://x').pathname); let a = path.join(est.raiz, p);
  if (p.endsWith('/index.html')) { r.writeHead(307, { location: p.slice(0, -10) }); return r.end(); }
  if (fs.existsSync(a) && fs.statSync(a).isDirectory()) a = path.join(a, 'index.html');
  if (est.corta && p.endsWith(est.corta)) { r.writeHead(503); return r.end(); }
  if (!fs.existsSync(a)) { r.writeHead(404); return r.end(); }
  let b = fs.readFileSync(a); if (est.v && (p === '/' + arch || p === '/version.json')) b = Buffer.from(b.toString().replace(est.de, est.v));
  const e = '"' + crypto.createHash('md5').update(b).digest('hex') + '"', igual = q.headers['if-none-match'] === e; est.ped.push([p, igual ? 0 : b.length, Date.now()]);
  r.writeHead(igual ? 304 : 200, { 'content-type': TIPO[path.extname(a)] || 'application/octet-stream', etag: e, 'cache-control': p === '/version.json' ? 'no-store' : 'no-cache' }); r.end(igual ? '' : b);
}); s.listen(0, () => si(s)); });

async function una(app) {
  const [repo, commit, arch] = L[app], viejo = HOY + '/' + repo, nuevo = RAIZ + '/' + repo, di = (n, c, m) => { if (!c) mal[n - 1].push(app + ': ' + m); };
  if (!fs.existsSync(viejo + '/sw.js')) { const g = '/home/user/' + repo; fs.mkdirSync(viejo, { recursive: true });
    try { execFileSync('git', ['-C', g, 'cat-file', '-e', commit], { stdio: 'ignore' }); } catch (e) { throw new Error('falta la historia: git -C ' + g + ' fetch --unshallow origin main'); }
    execFileSync('bash', ['-c', 'git -C "$0" archive "$1" | tar x -C "$2"', g, commit, viejo]); }
  const db = 'g227p5_' + app; await promisify(exec)(__dirname + '/base.sh ' + nuevo + ' ' + db);
  const vHoy = JSON.parse(fs.readFileSync(viejo + '/version.json')).version, vN = JSON.parse(fs.readFileSync(nuevo + '/version.json')).version, v1 = mas(vN), v2 = mas(v1);
  const est = { raiz: viejo, ped: [], de: vN }, s = await servir(est, arch), base = 'http://localhost:' + s.address().port, sim = crear({ db }), nav = await chromium.launch({ args: ['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost'] });
  const ctxNuevo = async (simula = true) => { const c = await nav.newContext({ viewport: { width: 320, height: 640 }, serviceWorkers: 'allow', locale: 'es-CL', timezoneId: 'America/Santiago' }); if (simula) await sim.conectar(c); /* al simular Supabase, Playwright apaga la caché de Chrome: para contar lo que se baja va sin él */ await c.addInitScript(() => { window.CFX_SIN_HOLA = true; window.CFX_SIN_OBLIGAR = true; }); return c; };
  // Versión que ve la página (lo que entrega el service worker) · cuántos archivos guardó
  const version = (p) => p.evaluate(async (a) => ((await (await fetch(a)).text()).match(/VERSION(?::| =)\s*'([\d.]+)'/) || [])[1], '/' + arch);
  const lista = (p) => hasta(() => p.evaluate(async (ini) => { if (!navigator.serviceWorker.controller) return 0; for (const k of await caches.keys()) { if (/meta|foto|tesela|imagen/.test(k)) { const m = /meta/.test(k) && await (await caches.open(k)).match('/actual'); if (m) window.__v = await m.text(); continue; } const n = (await (await caches.open(k)).keys()).length; if (n > 40) return n; } return 0; }));
  const abre = async (p, u = '/') => { await p.goto(base + u, { waitUntil: 'load', timeout: 12000 }).catch((e) => { if (!/ERR_ABORTED|interrupted/.test(e.message)) throw e; /* CM se recarga solo al actualizarse */ }); await hasta(() => p.evaluate(() => !!window.CFX_LETRA && document.body.innerText.trim().length > 60)); };
  // "Actualizar" como lo hace cada app
  const actualizar = async (p) => { if (app === 'estaciona') { await p.evaluate(() => { App.actualizarAhora(); }).catch(() => {}); await dormir(2500); await hasta(() => p.evaluate(() => !!window.CFX_LETRA)); await lista(p); return true; }
    return p.evaluate(() => new Promise((si) => { const c = new MessageChannel(); c.port1.onmessage = (e) => si(e.data.ok); navigator.serviceWorker.controller.postMessage({ tipo: 'actualizar' }, [c.port2]); setTimeout(() => si(null), 20000); })); };
  const sinRed = async (c, p, que) => { // con el servidor apagado de verdad: setOffline no frena al service worker
    est.raiz = '/no-existe'; est.fuera = true; const e = []; const g = (r) => { if (r.url().startsWith(base) && r.status() >= 400 && !/version\.json|sw\.js|favicon/.test(r.url())) e.push(new URL(r.url()).pathname); }; p.on('response', g); await c.setOffline(true);
    for (const u of ['/', '/index.html']) { await abre(p, u).catch((x) => di(1, false, que + ' sin internet no abre ' + u + ' ' + x.message.split('\n')[0])); di(1, await p.evaluate(() => !!window.CFX_LETRA).catch(() => 0), que + ' sin internet no parte ' + u); }
    await dormir(500); p.off('response', g); di(1, !e.length, que + ' sin internet faltan ' + e.slice(0, 5).join(' ')); };
  const conRed = async (c, raiz) => { est.raiz = raiz; await c.setOffline(false); };
  try {
    // --- 1) desde lo publicado hoy ---
    const c = await ctxNuevo(); let p = await c.newPage(); const cerrarYabrir = async () => { await dormir(800); await p.close(); await dormir(1200); p = await c.newPage(); }; await abre(p); di(1, await lista(p), 'lo de hoy no se guardó');
    est.raiz = nuevo; est.v = v1; await abre(p); await dormir(1500);
    di(1, await hasta(() => p.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); return !!r.waiting; })), 'el sw.js nuevo no espera a que se cierre la app');
    if (app === 'bicitaller') { di(1, await version(p) === v1, 'antes de cerrar quedó en ' + await version(p)); await cerrarYabrir(); await abre(p); di(1, await hasta(async () => (await p.evaluate(async () => (await caches.keys()).sort().join())) === 'bt-app-' + v1 + ',bt-meta'), 'la copia de antes sigue: ' + await p.evaluate(async () => (await caches.keys()).join())); await abre(p); di(1, await version(p) === v1, 'quedó en ' + await version(p)); }
    else if (app === 'cm') { di(1, await hasta(async () => (await version(p)) === v1), 'el CM no se actualizó solo'); await dormir(1500); await cerrarYabrir(); await abre(p); }
    else { await abre(p); await dormir(1000); const v = await version(p); di(1, v === vHoy, 'cambió sola a ' + v); await cerrarYabrir(); await abre(p); di(1, await version(p) === vHoy, 'al cerrar y abrir cambió sola'); di(1, await actualizar(p), 'no actualizó'); await abre(p); di(1, await version(p) === v1, 'después de Actualizar sigue en ' + await version(p)); }
    // --- 2) letra elegida ---
    await p.evaluate(() => { const l = CFX_LETRA.leer(); l.f = 'roboto'; CFX_LETRA.guardar(l, true); CFX_LETRA.pintar(); }); await abre(p); await p.evaluate(() => document.fonts.ready); await dormir(700);
    const letra = () => p.evaluate(async () => { const l = await document.fonts.load('16px "CFX Roboto"').catch(() => []); return l.length > 0 && /Roboto/.test(getComputedStyle(document.documentElement).getPropertyValue('--cfx-letra')); }).catch(() => false);
    await sinRed(c, p, 'v1'); di(2, await letra(), 'sin internet se pierde la letra elegida'); await conRed(c, nuevo); await abre(p);
    // --- actualización cortada a la mitad, y después completa ---
    est.v = v2;
    if (app !== 'estaciona') { est.corta = 'tema.css'; di(1, await actualizar(p) === false, 'una descarga cortada dijo que sí'); est.corta = ''; await abre(p); di(1, await version(p) === v1, 'la descarga cortada dejó ' + await version(p)); }
    di(1, await actualizar(p), 'no pasó a la siguiente');
    await abre(p); di(1, await version(p) === v2, 'quedó en ' + await version(p));
    if (app === 'estaciona') { await p.evaluate(() => document.fonts.ready); await dormir(500); }
    await sinRed(c, p, 'v2'); di(2, await letra(), 'al cambiar de versión se pierde la letra'); await conRed(c, nuevo); await c.close();
    // --- teléfono nuevo ---
    est.ped = []; const c2 = await ctxNuevo(false), q = await c2.newPage(); await abre(q); const t1 = Date.now(); di(2, await lista(q), 'teléfono nuevo: no se guardó'); await dormir(500);
    const sw = est.ped.find((x) => x[0] === '/sw.js'); di(2, sw && sw[2] - t1 > 1500, 'la descarga completa parte junto con la página');
    const demas = est.ped.filter((x) => /512\.png|letras\/(?!inter)/.test(x[0])).map((x) => x[0]), pesa = {}; est.ped.filter((x) => x[1] > 30000).forEach((x) => { pesa[x[0]] = (pesa[x[0]] || 0) + 1; });
    di(2, !demas.length, 'baja sin usar ' + demas.join(' ')); const dos = Object.keys(pesa).filter((x) => pesa[x] > 1 && x !== '/' + arch); di(2, !dos.length, 'baja 2 veces ' + dos.join(' '));
    if (process.env.V) console.log(app + ' teléfono nuevo: ' + est.ped.length + ' pedidos, ' + Math.round(est.ped.reduce((a, x) => a + x[1], 0) / 1024) + ' KB sin comprimir');
    if (app !== 'estaciona') { est.v = mas(v2); est.ped = []; di(2, await actualizar(q), 'teléfono nuevo: no actualizó'); const bajo = Math.round(est.ped.reduce((a, x) => a + x[1], 0) / 1024); di(2, bajo < 200, 'actualizar bajó ' + bajo + ' KB aunque casi nada cambió'); est.v = v2; }
    await c2.close();
    if (app === 'bicitaller') { // --- 3) ---
      const c3 = await ctxNuevo(), q = await c3.newPage(); await abre(q); await lista(q);
      est.ped = []; await abre(q); await dormir(800); const n = est.ped.filter((x) => !/version\.json|sw\.js/.test(x[0])); di(3, !n.length, 'la segunda apertura pidió ' + n.length + ' archivos');
      const v3 = mas(v2), lib = (v) => sim.su("insert into public.config (clave, valor) values ('version_liberada', $1) on conflict (clave) do update set valor = excluded.valor", [v]);
      await lib(v2); est.v = v3; await abre(q); await dormir(4500); di(3, !(await q.$('#cfxAutoUpd')) && await version(q) === v2, 'sin liberar ya la ofrece');
      await lib(v3); await abre(q); const b = await q.waitForSelector('#cfxAutoUpd [data-si]', { timeout: 9000 }).catch(() => null); di(3, b, 'liberada y no aparece Actualizar');
      if (b) { est.corta = 'tema.css'; await b.click(); di(3, await hasta(() => q.evaluate(() => /No se pudo actualizar/.test(document.body.innerText)), 8000), 'si falla no avisa'); di(3, await version(q) === v2, 'falló y perdió la suya'); est.corta = '';
        await abre(q); const b2 = await q.waitForSelector('#cfxAutoUpd [data-si]', { timeout: 9000 }).catch(() => null); di(3, b2, 'después de fallar no la vuelve a ofrecer'); if (b2) { await b2.click(); di(3, await hasta(async () => (await version(q)) === v3), 'Actualizar no la instaló'); } }
    }
  } catch (e) { di(1, false, e.message.split('\n').slice(0, 2).join(' ')); }
  await nav.close(); s.close(); await sim.cerrar();
}
(async () => {
  const A = process.argv[2] ? [process.argv[2]] : Object.keys(L);
  await Promise.all(A.map((a) => una(a).catch((e) => mal[0].push(a + ': ' + e.message.split('\n')[0]))));
  const fin = (n, m) => ok(!mal[n].length, m + (mal[n].length ? ' → ' + mal[n].join(' · ') : ''));
  fin(0, 'de la versión de hoy a la nueva sin quedar pegado; cortada a la mitad o sin internet, la app abre igual');
  fin(1, 'la letra elegida sigue sin internet y al cambiar de versión; nada se baja de más ni compite con la página');
  fin(2, 'BiciTaller: abre sin preguntar archivos y se actualiza solo al liberar');
  console.log(f ? '✗ ' + f + ' fallas' : 'TODO OK'); process.exit(f ? 1 : 0);
})();
