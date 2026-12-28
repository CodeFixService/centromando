// 🖼️ Imagen que sale al compartir cada app por WhatsApp (icons/compartir.jpg, 1200×630). Correr de nuevo si cambia el gancho en nucleo/portada.py: node compartir.js
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), H = path.join(__dirname, '../..');
(async () => {
  const b = await chromium.launch();
  await Promise.all(['billetera', 'reservaki', 'bicitaller', 'despegapyme', 'estacionamiento'].map(async (a) => {
    const c = await b.newContext({ viewport: { width: 1200, height: 630 } }), p = await c.newPage(), d = path.join(H, a), s = fs.readFileSync(d + '/index.html', 'utf8');
    const ico = 'data:image/png;base64,' + fs.readFileSync(d + '/icons/icon-192.png').toString('base64'), let_ = fs.readFileSync(path.join(H, 'centromando/nucleo/vendor/letras/inter.woff2')).toString('base64');
    const h1 = (s.match(/<h1>([\s\S]*?)<\/h1><p class="baj">/) || [0, 'Encuentra dónde estacionar. <em>O gana con tu espacio.</em>'])[1], tel = s.includes('class="cfxp"');
    const col = (s.match(/--cp:(#\w+)/) || [0, '#1d4ed8'])[1], nom = s.match(/og:site_name" content="([^"]+)/)[1], css = (s.match(/<style>\n(\.cfxp\{[\s\S]*?)<\/style>/) || [0, ''])[1];
    const fono = tel ? s.slice(s.indexOf('<div class="tel"'), s.indexOf('</div></div></div>', s.indexOf('<div class="glo g3"'))) + '</div></div>' : '';
    await p.setContent(`<html class="cfxp-on"><style>@font-face{font-family:I;src:url(data:font/woff2;base64,${let_});font-weight:100 900}:root{--cfx-letra:I;--cfx-fondo:#f3f5f7;--cfx-tarjeta:#fff;--cfx-texto:#111827;--cfx-texto-2:#5b6472;--cfx-borde:#dce3ea}${css}
      body{margin:0;width:1200px;height:630px;overflow:hidden;font-family:I;background:linear-gradient(140deg,${col},color-mix(in srgb,${col} 55%,#000));color:#fff}.iz{position:absolute;left:64px;top:0;bottom:0;width:${tel ? 660 : 1000}px;display:flex;flex-direction:column;justify-content:center;gap:28px}
      .m{display:flex;align-items:center;gap:18px;font-size:34px;font-weight:700}.m img{width:76px;border-radius:20px}.iz h1{margin:0;font-size:${tel ? 66 : 84}px;line-height:1.06;letter-spacing:-.035em;font-weight:750}em{font-style:normal;opacity:.78}.g{font-size:28px;font-weight:600}.de{position:absolute!important;right:70px;top:44px;width:330px;padding:0!important}.cfxp *{animation:none!important}</style>
      <body><div class="iz"><div class="m"><img src="${ico}">${nom}</div><h1>${h1}</h1><div class="g">${tel ? 'Parte gratis, sin tarjeta' : 'Santiago, con personas verificadas'}</div></div>${tel ? `<div class="cfxp de" style="--cp:${col}">${fono}</div>` : ''}`);
    await p.waitForTimeout(500); await p.screenshot({ path: d + '/icons/compartir.jpg', type: 'jpeg', quality: 82 });
  }));
  await b.close();
})();
