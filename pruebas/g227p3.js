// 🚀 G227 3/6 · Abrir baja solo lo que se usa. FALLA con lo de antes (barra de CM y cabecera de Reservaki salían con los datos; pagos, vitrina, respaldo, modulos, QR y admin bajaban al abrir).
//   1) sin JavaScript ya se ven la barra y la campana, y son las mismas que deja la app (si CM.TABS o App.ico cambian, avisa que falta cambiar app/index.html)
//   2) al abrir con sesión no se piden esos archivos; llegan solos después y lo de verdad reemplaza a los suplentes; Estaciona pide QR y admin al usarlos
//   3) usarlos ANTES de que lleguen funciona (descarga el respaldo); si el archivo no baja, avisa y falla, y al tocar de nuevo anda
// Uso: node g227p3.js   (~40 s) · RAIZ=<carpeta> prueba otra copia de las 6
const { promisify } = require('util'), { exec } = require('child_process'), { abrir } = require('./h'), { APPS, entrar } = require('./apps6');
const RAIZ = process.env.RAIZ || '/home/user'; process.env.ANCHO = '320';
let f = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) f++; };
const L = { cm: ['centromando', '/app/#hoy', 'pagos vitrina respaldo'], barberia: ['reservaki', '/equipo/#hoy', 'pagos vitrina respaldo modulos'], bicitaller: ['bicitaller', '/taller/#hoy', 'pagos vitrina respaldo modulos'], estaciona: ['estacionamiento', '/#/', 'pagos vitrina respaldo modulos qrcode admin'] };
(async () => {
  const mal = [[], [], []];
  await Promise.all(Object.entries(L).map(async ([app, [repo, url, lista]]) => {
    const db = 'g227p3_' + app, di = (n, c, m) => { if (!c) mal[n - 1].push(app + ': ' + m); }; await promisify(exec)(__dirname + '/base.sh ' + RAIZ + '/' + repo + ' ' + db);
    const t = await abrir(RAIZ + '/' + repo, db), p = t.page, re = new RegExp('/(' + lista.split(' ').join('|') + ')\\.js'); let t0 = 0, ped = [];
    p.on('request', (x) => { const m = re.exec(x.url()); if (m && !x.url().includes('supabase')) ped.push([m[1], Date.now() - t0]); });
    try {
      const [u, correo, sel, tab] = await APPS[app][2](t); await entrar(p, t.base, u, correo, 'clave123', sel, tab); await t.sinModales();
      const ir = async () => { await p.goto('about:blank'); ped = []; t0 = Date.now(); await p.goto(t.base + url); };
      await ir(); await p.waitForTimeout(6500);
      // 2
      const antes = [...new Set(ped.filter((x) => x[1] < 2500 && !(app === 'barberia' && x[0] === 'pagos')).map((x) => x[0]))].join(' ');  // Reservaki: pagos sí, la dueña ve en Hoy el aviso de que le falta un medio de pago
      di(2, !antes, 'pidió al abrir ' + antes);
      const v = await p.evaluate(() => ['CFX_PAGOS', 'CFX_COBRO', 'CodeFixVitrina', 'CFX_RESPALDO', 'CFX_MODULOS_TIENDA'].filter((n) => window[n] ? window[n].tarde : n !== 'CFX_MODULOS_TIENDA')); di(2, !v.length, 'después no quedó de verdad ' + v);
      if (app === 'estaciona') {
        di(2, !ped.some((x) => /qrcode|admin/.test(x[0])), 'bajó QR o admin sin usarlos');
        const negro = await p.evaluate(async () => { const c = U.qrCanvas('hola', '#000', 200); await new Promise((r) => setTimeout(r, 1500)); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3] && d[i] < 90) n++; return n / (d.length / 4); });
        di(2, negro > 0.2 && negro < 0.8, 'el QR no se dibujó ' + negro);
      }
      // 1
      if (app === 'cm' || app === 'barberia') {
        const lee = (q) => q.evaluate((cm) => { const c = document.querySelector('header.top #bCampana'), dib = (b) => [...b.querySelectorAll('svg')].map((s) => s.getAttribute('width') + s.innerHTML).join();
          return { barra: cm ? [...document.querySelectorAll('#nav button')].map((b) => b.dataset.v + b.textContent + b.className.replace(/\bon\b/, '').trim() + dib(b)).join('|') : '', campana: c && c.getClientRects().length ? dib(c) : '' }; }, app === 'cm');
        const des = await lee(p); if (app === 'cm') des.barra = await p.evaluate(() => { const d = document.createElement('div'); d.innerHTML = CM.TABS.map((x) => { const n = x[0] === 'nuevo'; return '<button data-v="' + x[0] + '"' + (n ? ' class="nuevo"' : '') + '>' + CM.ico(n ? 'plus' : x[0], n ? 28 : 22) + x[1] + '</button>'; }).join('');  // aparte: en la página barra.js los vuelve a decorar
          return [...d.children].map((b) => b.dataset.v + b.textContent + b.className + [...b.querySelectorAll('svg')].map((s) => s.getAttribute('width') + s.innerHTML).join()).join('|'); });
        const c = await p.context().browser().newContext({ javaScriptEnabled: false, viewport: { width: 320, height: 640 } }), q = await c.newPage(); await q.goto(t.base + url.split('#')[0]); const an = await lee(q).catch(() => null); await c.close();
        di(1, an && an.campana, 'sin JavaScript no hay campana'); di(1, an && an.campana === des.campana, 'la campana cambia'); di(1, an && an.barra === des.barra, 'la barra escrita no es la de CM.TABS');
      }
      // 3
      if (app !== 'estaciona') {
        let corta = true; await p.route(/\/(respaldo|pagos)\.js/, (x) => (corta && /pagos/.test(x.request().url()) ? x.abort() : x.fallback()));
        await ir(); await p.waitForFunction(() => window.CFX_RESPALDO && window.CFX_PAGOS, null, { timeout: 5000 });
        const [baja, s] = await Promise.all([p.waitForEvent('download', { timeout: 5000 }).catch(() => null), p.evaluate(async () => { const s = !!CFX_RESPALDO.tarde; CFX_RESPALDO.excel('prueba', { Clientes: [{ Nombre: 'Ana' }] }); return s; })]);
        di(3, s && baja && /prueba.*\.xlsx$/.test(baja.suggestedFilename()), 'el respaldo no se descargó antes de cargar su archivo');
        const e = await p.evaluate(() => CFX_PAGOS.tarde ? CFX_PAGOS.mpNegocio(document.createElement('div'), {}).then(() => 'siguió como si nada', (x) => x.message) : 'no hay suplente'); await p.waitForTimeout(300);
        di(3, /conexión/.test(e) && /Revisa tu conexión/.test(await p.evaluate(() => document.body.innerText)), 'sin el archivo: ' + e);
        corta = false; di(3, await p.evaluate(() => window.CFX_TARDE && CFX_TARDE.traer('pagos').then(() => !CFX_PAGOS.tarde && !!window.CFX_TIPO, () => false)), 'no lo intentó de nuevo');
      }
    } catch (e) { mal[2].push(app + ': ' + e.message.split('\n')[0]); }
    await t.cerrar();
  }));
  const fin = (n, m) => ok(!mal[n].length, m + (mal[n].length ? ' → ' + mal[n].join(' · ') : ''));
  fin(0, 'barra de CM y campana de CM y Reservaki ya escritas en la página, iguales a las de la app');
  fin(1, 'al abrir no se bajan pagos, vitrina, respaldo, modulos, QR ni admin; después llegan solos (CM, Reservaki, BiciTaller, Estaciona)');
  fin(2, 'usarlos antes de que lleguen funciona; sin red avisa y se puede reintentar');
  console.log(f ? '✗ ' + f + ' fallas' : 'TODO OK'); process.exit(f ? 1 : 0);
})();
