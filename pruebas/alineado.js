// 📐 G228 · ¿Todo cuadradito? Usa el recorrido de pulido.js (todas las cuentas, pestañas, opciones del Más, páginas públicas) y en cada pantalla mide lo que ese no mira:
//   altura (distinta en una misma fila) · centro (corrido en la fila) · borde (no calza entre hermanos) · espacio (separación desigual entre iguales) ·
//   radio (esquinas distintas en lo mismo) · ícono (descentrado) · contraste (< 4,5; < 3 en letra grande) · chico (botón de menos de 40 px) · palabra (partida a la mitad) · gris (botón sin estilo).
// Uso: ANCHO=320 TEMA=dark [MOD=1] [PROC=8] [VER=altura,borde] node alineado.js despega|reservaki|bicitaller|billetera|estaciona|cm [rol]
//   Sale agrupado por causa: tipo · cuántas pantallas · dónde está en el código · ejemplo. También muestra lo de pulido.js. Detalle → capturas/alineado/<app>-<ancho>-<tema>.txt
// Se reparte en PROC procesos (cada uno con su base; Postgres con max_connections = 600). Autoprueba (desorden puesto a propósito y una página pareja): node alineado.js auto
const enPagina = () => {
  const out = [], vis = (e) => { const r = e.getBoundingClientRect(); if (r.width < 4 || r.height < 4 || !e.checkVisibility()) return null;  // checkVisibility: lo de adentro de un <details> cerrado no se ve
     const s = getComputedStyle(e); return s.visibility === 'hidden' || +s.opacity < 0.1 || e.closest('.cfx-oc,[hidden]') ? null : r; };
  const hoja = [...document.querySelectorAll('dialog[open], .cfx-hoja-m, .velo, #modal:not([hidden])')].filter(vis).pop(), raiz = hoja || document.body;
  const ESTADO = /^(on|activo|active|sel|open|abierto|hecho|ok|mal|off|cfx-vis.*|ic-e|js-.*)$/;
  const firma = (e) => e.tagName.toLowerCase() + (e.id && !/\d/.test(e.id) ? '#' + e.id : '') + [...e.classList].filter((c) => !ESTADO.test(c)).slice(0, 3).map((c) => '.' + c).join('');
  const ruta = (e) => { let x = e.parentElement, s = firma(e); for (let i = 0; x && x !== document.body && i < 2; x = x.parentElement) { const f = firma(x); if (/[.#]/.test(f)) { s = f + ' > ' + s; i++; } } return s; };
  const px = (n) => Math.round(n * 10) / 10, tx = (e) => (e.innerText || e.value || e.placeholder || e.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 24);
  const di = (t, e, m) => out.push([t, ruta(e), m]);
  const CTL = 'button, input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=hidden]):not([type=file]), select, a.btn, a.boton, [role=button]';
  const caja = (s) => (parseFloat(s.borderTopWidth) > 0 && s.borderTopStyle !== 'none' && !/, 0\)$/.test(s.borderTopColor)) || !/, 0\)$|transparent/.test(s.backgroundColor) || s.backgroundImage !== 'none' || s.boxShadow !== 'none';
  const fuera = (e) => e.closest('svg, canvas, .leaflet-container, table, nav.cfx-barra, [data-libre]');
  for (const P of [raiz, ...raiz.querySelectorAll('*')]) {
    if (P.children.length < 2 || fuera(P)) continue;
    const ps = getComputedStyle(P); if (ps.display === 'none' || ps.display === 'inline') continue;
    const H = [...P.children].map((e) => ({ e, r: vis(e), s: getComputedStyle(e) })).filter((x) => x.r && !/absolute|fixed|sticky/.test(x.s.position) && x.s.scale === 'none' && x.s.float === 'none' && x.s.transform === 'none');
    if (H.length < 2) continue;
    // Filas: hermanos que comparten altura en la pantalla.
    const filas = [];
    for (const h of H) { const f = filas.find((F) => Math.min(F.b, h.r.bottom) - Math.max(F.t, h.r.top) > Math.min(F.b - F.t, h.r.height) * 0.5); if (f) { f.l.push(h); f.t = Math.min(f.t, h.r.top); f.b = Math.max(f.b, h.r.bottom); } else filas.push({ t: h.r.top, b: h.r.bottom, l: [h] }); }
    for (const F of filas) {
      if (F.l.length < 2) continue;
      const ctl = F.l.filter((x) => x.e.matches(CTL) && caja(x.s) && x.e.type !== 'color'), car = F.l.filter((x) => !x.e.matches(CTL) && caja(x.s) && x.r.height > 44 && x.r.width > 60);
      for (const [g, tol] of [[ctl, 1.5], [car, 1.5]]) {
        if (g.length < 2) continue;
        const al = g.map((x) => x.r.height), mi = Math.min(...al), ma = Math.max(...al);
        if (ma - mi > tol && (g === ctl || new Set(g.map((x) => firma(x.e))).size === 1)) di('altura', g[al.indexOf(mi)].e, px(mi) + ' vs ' + px(ma) + ' px · "' + tx(g[al.indexOf(mi)].e) + '" junto a "' + tx(g[al.indexOf(ma)].e) + '"');
        else { const c = g.map((x) => x.r.top + x.r.height / 2); if (Math.max(...c) - Math.min(...c) > 1.5 && ma - mi <= tol) di('centro', g[0].e, px(Math.max(...c) - Math.min(...c)) + ' px corrido en la fila · "' + tx(g[0].e) + '"'); }
        const ra = [...new Set(g.map((x) => Math.min(parseFloat(x.s.borderTopLeftRadius) || 0, x.r.height / 2)).map(Math.round))];
        if (ra.length > 1 && !g.some((x) => /%/.test(x.s.borderTopLeftRadius) || parseFloat(x.s.borderTopLeftRadius) >= x.r.height / 2 - 1) && Math.max(...ra) - Math.min(...ra) > 2) di('radio', g[1].e, 'esquinas ' + ra.join(' y ') + ' px en la misma fila · "' + tx(g[1].e) + '"');
      }
    }
    // Pila: uno debajo del otro. Bordes que casi calzan (1,5 a 14 px) y separaciones desiguales entre iguales.
    const pila = filas.filter((F) => F.l.length === 1).map((F) => F.l[0]), llenos = pila.filter((x) => caja(x.s) && x.r.width > P.clientWidth * 0.8);
    if (llenos.length > 1 && ps.flexWrap !== 'wrap') for (const lado of ['left', 'right']) {
      const v = llenos.map((x) => x.r[lado]), n = v.map((a) => v.filter((b) => Math.abs(a - b) < 1.5).length), bueno = v[n.indexOf(Math.max(...n))];
      const m = llenos.findIndex((x, i) => Math.abs(v[i] - bueno) >= 1.5 && Math.abs(v[i] - bueno) <= 14); if (m >= 0) di('borde', llenos[m].e, (lado === 'left' ? 'izquierda' : 'derecha') + ' ' + px(v[m] - bueno) + ' px · "' + tx(llenos[m].e) + '"');
    }
    const seg = []; for (let i = 1; i < pila.length; i++) if (caja(pila[i].s) && caja(pila[i - 1].s) && firma(pila[i].e) === firma(pila[i - 1].e) && pila[i - 1].e.nextElementSibling === pila[i].e) seg.push([pila[i].r.top - pila[i - 1].r.bottom, pila[i].e]);
    if (seg.length > 1) { const g = seg.map((x) => x[0]), a = Math.min(...g), b = Math.max(...g); if (b - a > 1.5) di('espacio', seg[g.indexOf(b)][1], 'separación ' + px(a) + ' y ' + px(b) + ' px entre iguales'); }
    // Lo mismo, con esquinas distintas.
    const tipos = {}; for (const h of H) if (caja(h.s) && h.r.height > 24) (tipos[firma(h.e)] = tipos[firma(h.e)] || []).push(h);
    for (const g of Object.values(tipos)) { const ra = [...new Set(g.map((x) => Math.round(parseFloat(x.s.borderTopLeftRadius) || 0)))]; if (g.length > 2 && ra.length > 1 && !/hidden|clip/.test(ps.overflow) && Math.min(...ra) > 0) di('radio', g[0].e, 'iguales con esquinas ' + ra.join(' y ') + ' px'); }
  }
  // Botones: ícono centrado y tamaño para el dedo.
  for (const b of raiz.querySelectorAll('button, a.btn, a.boton, [role=button], select')) {
    const r = vis(b); if (!r || fuera(b)) continue; const s = getComputedStyle(b), T = b.innerText ? b.innerText.trim() : '';
    if (b.tagName === 'BUTTON' && /^rgba?\((239, 239, 239|107, 107, 107|19, 1, 1|59, 59, 59|16, 16, 16)/.test(s.backgroundColor) && s.borderTopStyle !== 'solid') di('gris', b, 'botón sin estilo (gris del navegador) · "' + tx(b) + '"');
    if (innerWidth < 900 && caja(s) && r.height < 39.5 && !b.closest('p, li > small') && !b.matches('.cfx-pest') && b.offsetHeight < 40 && ![-19, 19].every((d) => { const y = r.top + r.height / 2 + d, q = document.elementFromPoint(r.left + r.width / 2, y); return y > 0 && y < innerHeight && q && b.contains(q); })) di('chico', b, px(r.width) + '×' + px(r.height) + ' px · "' + tx(b) + '"');
    const ic = [...b.querySelectorAll('svg, img')].filter(vis); if (ic.length !== 1 || /absolute/.test(getComputedStyle(ic[0]).position)) continue;
    const i = ic[0].getBoundingClientRect(), dx = i.left + i.width / 2 - r.left - r.width / 2, dy = i.top + i.height / 2 - r.top - r.height / 2;
    if (!T && r.width < 80 && (Math.abs(dx) > 1.6 || Math.abs(dy) > 1.6)) di('icono', b, 'corrido ' + px(dx) + ', ' + px(dy) + ' px · "' + tx(b) + '"');
    else if (T && !/\n/.test(T) && r.height < 64 && i.height < 30) {
      const w = document.createTreeWalker(b, NodeFilter.SHOW_TEXT); let c = null; while (w.nextNode()) if (w.currentNode.textContent.trim().length > 1) { const g = document.createRange(); g.selectNodeContents(w.currentNode); const q = [...g.getClientRects()].filter((x) => x.width > 1); c = q.length === 1 ? q[0].top + q[0].height / 2 : null; break; }
      if (c !== null && Math.abs(c - i.top - i.height / 2) > 3 && Math.abs(c - i.top - i.height / 2) < 16) di('icono', b, 'ícono y texto a distinta altura: ' + px(i.top + i.height / 2 - c) + ' px · "' + tx(b) + '"');
    }
  }
  // Letra: contraste y palabras partidas.
  const C = document.createElement('canvas').getContext('2d', { willReadFrequently: true }), memo = {};
  const rgb = (c) => { if (memo[c]) return memo[c]; C.clearRect(0, 0, 1, 1); C.fillStyle = '#000'; C.fillStyle = c; C.fillRect(0, 0, 1, 1); const d = C.getImageData(0, 0, 1, 1).data; return (memo[c] = [d[0], d[1], d[2], d[3] / 255]); };
  const lum = (c) => { const f = c.slice(0, 3).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2]; };
  const sobre = (a, b) => a.slice(0, 3).map((v, i) => v * a[3] + b[i] * (1 - a[3])).concat(1), hex = (c) => '#' + c.slice(0, 3).map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
  const w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT), ya = new Set();
  while (w.nextNode()) {
    const nodo = w.currentNode, e = nodo.parentElement, t = nodo.textContent.trim(); if (t.length < 2 || !e || e.closest('script,style,option,svg,:disabled,[aria-disabled=true],.leaflet-container')) continue;
    const r = vis(e); if (!r) continue; const s = getComputedStyle(e);
    if (s.hyphens !== 'auto') for (const m of nodo.textContent.matchAll(/[\p{L}]{4,16}/gu)) { const g = document.createRange(); g.setStart(nodo, m.index); g.setEnd(nodo, m.index + m[0].length); const q = [...g.getClientRects()].filter((x) => x.width > 1); if (q.length > 1 && Math.abs(q[0].top - q[q.length - 1].top) > 6) { di('palabra', e, '"' + m[0] + '" partida en ' + px(r.width) + ' px'); break; } }
    if (ya.has(e) || !/[\p{L}\d]/u.test(t)) continue; ya.add(e);
    let op = 1, capas = [], liso = true; for (let x = e; x; x = x.parentElement) { const q = getComputedStyle(x); op *= +q.opacity; if (q.backgroundImage !== 'none' || q.webkitTextFillColor === 'rgba(0, 0, 0, 0)') { liso = false; break; } const b = rgb(q.backgroundColor); if (b[3] > 0) { capas.push(b); if (b[3] > 0.98) break; } }
    if (!liso || op < 0.5) continue;
    let f = [255, 255, 255, 1]; for (const b of capas.reverse()) f = sobre(b, f); const k = rgb(s.color), le = sobre([k[0], k[1], k[2], k[3] * op], f), a = lum(le), b = lum(f), c = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05), z = parseFloat(s.fontSize), min = z >= 24 || (z >= 18.6 && +s.fontWeight >= 700) ? 3 : 4.5;
    if (c < min - 0.05) di('contraste', e, c.toFixed(1) + ' (' + hex(le) + ' sobre ' + hex(f) + ') · "' + t.slice(0, 24) + '"');
  }
  return out;
};
const medir = (p) => p.evaluate(enPagina);
module.exports = { medir };

const TIPOS = ['medidor', 'gris', 'altura', 'centro', 'borde', 'espacio', 'radio', 'icono', 'palabra', 'contraste', 'chico'];
async function auto() {
  const { chromium } = require('playwright'), b = await chromium.launch(), p = await b.newPage({ viewport: { width: 390, height: 800 } }); let mal = 0;
  const base = '<style>*{box-sizing:border-box}body{margin:16px;font:16px/1.4 sans-serif;color:#111;background:#fff}.f{display:flex;gap:8px;align-items:center;margin:0 0 16px}button,input{height:44px;border:1px solid #999;border-radius:12px;background:#eee;color:#111;padding:0 12px}.c{border:1px solid #999;border-radius:14px;padding:12px;margin:0 0 12px}.i{width:44px;padding:0;display:grid;place-items:center}</style>';
  const pag = (x) => base + `<div class=f><input ${x.altura ? 'style="height:38px"' : ''} placeholder=Buscar><button ${x.radio ? 'style="border-radius:4px"' : ''}>Buscar</button></div><div class=f ${x.centro ? 'style="align-items:flex-start"' : ''}><button>Uno</button><button ${x.centro ? 'style="margin-top:6px"' : ''}>Dos</button></div>
    <main><div class=c>Uno</div><div class=c ${x.espacio ? 'style="margin-bottom:20px"' : ''}>Dos</div><div class=c ${x.borde ? 'style="margin-left:5px"' : ''}>Tres</div><div class=c>Cuatro</div></main><button class=i aria-label=x ${x.icono ? 'style="padding:0;place-items:center start"' : ''}><svg width=20 height=20><rect width=20 height=20 /></svg></button>
    <p ${x.contraste ? 'style="color:#999"' : ''}>Texto de prueba</p><p ${x.palabra ? 'style="width:60px;overflow-wrap:anywhere"' : ''}>Comprobantes</p>${x.gris ? '<button style="all:revert">Gris</button>' : ''}<button ${x.chico ? 'style="height:28px"' : ''}>Tocar</button>`;
  const ver = async (x) => { await p.setContent(pag(x)); return [...new Set((await medir(p)).map((y) => y[0]))]; };
  const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) mal++; };
  const n = await ver({}); ok(!n.length, 'página pareja: sin alarmas ' + n.join(','));
  for (const t of TIPOS.slice(1)) { const r = await ver({ [t]: 1 }); ok(r.includes(t), 'desorden "' + t + '" → ' + (r.join(',') || 'nada')); }
  await b.close(); process.exit(mal ? 1 : 0);
}
if (require.main === module) (async () => {
  const app = process.argv[2], rol = process.argv[3]; if (app === 'auto') return auto();
  const ANCHO = process.env.ANCHO || '320', TEMA = process.env.TEMA || 'dark', PROC = Number(process.env.PROC) || 8, VER = process.env.VER && process.env.VER.split(',');
  const ROLES = { despega: ['publico', 'negocio', 'cliente', 'equipo'], reservaki: ['publico', 'negocio', 'cliente', 'equipo', 'barbero', 'socio'], bicitaller: ['publico', 'negocio', 'mecanico', 'cliente'], billetera: ['publico', 'negocio'], estaciona: ['publico', 'dueno', 'conductor', 'nuevo'], cm: ['publico', 'usuario', 'mando'] }[app];
  const { APPS } = require('./pulido'); const roles = rol ? [rol] : ROLES.filter((r) => APPS[app].PAGINAS[r]);
  const G = { negocio: 6, mando: 8, usuario: 4, dueno: 5, conductor: 3, cliente: 2, barbero: 2, equipo: 2 }, tareas = roles.flatMap((r) => { const n = process.env.PARTES ? +process.env.PARTES : G[r] || 1; return Array.from({ length: n }, (_, i) => [r, i + 1 + '/' + n]); });
  const hall = {}, otros = new Set(); let pant = 0;
  const una = ([r, parte], otra) => new Promise((ya) => {
    const h = require('child_process').spawn(process.execPath, [__dirname + '/pulido.js', app, r], { env: { ...process.env, ANCHO, TEMA, PARTE: parte, ALINEADO: '1' } }); let b = '', inf = false;
    h.stdout.on('data', (d) => { b += d; const L = b.split('\n'); b = L.pop(); for (const l of L) {
      if (l.startsWith('@@')) { const [donde, t, sel, m] = JSON.parse(l.slice(2)); if (VER && !VER.includes(t)) continue; const k = t + '|' + sel, x = hall[k] = hall[k] || { t, sel, m, p: new Set() }; x.p.add(donde); continue; }
      if (l.startsWith('===')) { inf = true; continue; } if (!inf) continue; const n = l.match(/: (\d+) pantallas$/); if (n) pant += +n[1]; else if (l.trim()) otros.add(l.trim()); } });
    let er = ''; h.stderr.on('data', (d) => { er += d; }); h.on('close', (c) => { if ((c || !inf) && !otra) { console.log('  (repito ' + r + ' ' + parte + ')'); return una([r, parte], true).then(ya); } if (c || !inf) otros.add('FALLA el recorrido ' + r + ' ' + parte + ': ' + er.slice(-300)); ya(); });
  });
  const t0 = Date.now(), cola = tareas.slice(); await Promise.all(Array.from({ length: PROC }, async () => { while (cola.length) await una(cola.shift()); }));
  const L = Object.values(hall).sort((a, b) => TIPOS.indexOf(a.t) - TIPOS.indexOf(b.t) || b.p.size - a.p.size), d = __dirname + '/capturas/alineado', cab = '📐 ' + app + ' ' + ANCHO + ' ' + TEMA + ': ' + pant + ' pantallas · ' + L.length + ' causas · ' + Math.round((Date.now() - t0) / 1000) + ' s';
  require('fs').mkdirSync(d, { recursive: true }); require('fs').writeFileSync(d + '/' + app + '-' + ANCHO + '-' + TEMA + (rol ? '-' + rol : '') + '.txt', cab + '\n' + L.map((x) => [x.t, x.p.size, x.sel, x.m, [...x.p].slice(0, 6).join(' ; ')].join(' | ')).join('\n') + '\n\n' + [...otros].join('\n') + '\n');
  console.log(cab); for (const x of L.slice(0, +(process.env.MAX ?? 60))) console.log('  ' + x.t + ' ×' + x.p.size + ' · ' + x.sel + ' · ' + x.m + ' · ' + [...x.p][0]);
  if (otros.size) console.log('De pulido.js:\n  ' + [...otros].join('\n  ')); process.exit(0);
})();
