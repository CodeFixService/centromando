// 🎯 G225 3/6 · Pulido: entra con CADA cuenta de Despega, Reservaki y BiciTaller, abre cada pestaña y CADA opción del ☰ Más (todas las categorías y Apagados)
// y las páginas públicas, con datos de ejemplo. En cada pantalla revisa: errores de consola o de la base, se sale del ancho, cortado, encimado o tapado
// (auditoria.js + celular.js), letra que no se lee (contraste < 3), pantalla vacía o que se quedó "Cargando", y opciones que no hacen nada.
//   (Revisa solo pantallas; los flujos completos van en g225p3.js.)
// Uso: ANCHO=320 TEMA=dark [MOD=1 = todos los módulos encendidos] node pulido.js despega|reservaki|bicitaller [rol]
//   → capturas/pulido/<app>-<ancho>-<tema>-<mod>/ y el informe al final de la salida.
process.env.ANCHO = process.env.ANCHO || '320';
const { execSync } = require('child_process'), fs = require('fs');
const { abrir } = require('./h'), { revisar } = require('./auditoria'), { cortes, APPS: CEL } = require('./celular');
const ANCHO = process.env.ANCHO, TEMA = process.env.TEMA || 'dark', MOD = !!process.env.MOD, H = process.env.RAIZ || '/home/user';
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

const encender = async (su, dueno) => {
  await su("update public.cfx_config set valor = valor || '{\"activo\": true}' where clave = 'modulos_venta'");
  if (!MOD) return;
  await su('update public.cfx_modulos_registro set prendido = true');
  await su("insert into public.cfx_modulos_negocio (negocio, modulo, hasta, origen) select $1, clave, now() + interval '60 days', 'regalo' from public.cfx_modulos_registro on conflict do nothing", [dueno]);
};

const APPS = {
  despega: { repo: 'despegapyme', cuentas: async (t) => {
    const r = await CEL.Aplicaciones.cuentas(t), su = t.sim.su, u = (await su("select id from public.profiles where email = 'tienda@x.cl'"))[0].id;
    await encender(su, u);
    await su("insert into public.user_invites (email, nombre, role, negocio_id) values ('equipo@x.cl','Marta Vendedora con Apellido Largo','equipo',$1)", [u]).catch((e) => console.log('equipo', e.message));
    await t.sim.crearUsuario('equipo@x.cl', 'clave123'); await su('update public.profiles set terms_at = now()');
    return r.concat([{ rol: 'equipo', url: '/', email: 'equipo@x.cl', pass: 'clave123' }]);
  }, PAGINAS: { ...CEL.Aplicaciones.PAGINAS, equipo: ['/', '/apps/caja/', '/apps/caja/#productos', '/apps/pedidos/', '/apps/fichas/', '/apps/mensajes/', '/apps/contactos/'] }, antes: CEL.Aplicaciones.antes },
  reservaki: { repo: 'reservaki', cuentas: async (t) => {
    const r = await CEL.barberia.cuentas(t), su = t.sim.su, b = (await su('select id, owner_id from public.barberias limit 1'))[0];
    await encender(su, b.owner_id); await su('update public.profiles set terms_at = now()').catch(() => {});
    return r;
  }, PAGINAS: CEL.barberia.PAGINAS },
  bicitaller: { repo: 'bicitaller', cuentas: async (t) => {
    const su = t.sim.su;
    await t.sim.crearUsuario('taller@x.cl', 'clave123', { rol: 'taller', taller_nombre: 'Taller de Bicicletas Los Hermanos del Sur', nombre: 'Ana María Valenzuela Fuentealba' });
    const a = (await su('select id, owner_id, slug from public.talleres limit 1'))[0]; t.slug = a.slug;
    await su("insert into public.invitaciones (email, nombre, rol, taller_id) values ('ciclista@x.cl','Pepe Ciclista con Nombre Largo','cliente',$1)", [a.id]);
    await t.sim.crearUsuario('ciclista@x.cl', 'clave123');
    await su("insert into public.invitaciones (email, nombre, rol, taller_id) values ('mecanico@x.cl','Maximiliano Contreras','equipo',$1)", [a.id]).then(() => t.sim.crearUsuario('mecanico@x.cl', 'clave123')).catch((x) => console.log('mecanico', x.message));
    await su("update public.perfiles set puesto = 'mecanico' where email = 'mecanico@x.cl'");
    await su('update public.perfiles set terminos_at = now()').catch(() => {});
    await su("update public.talleres set direccion = 'Av. Libertador Bernardo O''Higgins 1234, Santiago', telefono = '+56911111111' where id = $1", [a.id]).catch((x) => console.log(x.message));
    await encender(su, a.owner_id);
    return [{ rol: 'publico', url: null }, { rol: 'negocio', url: '/', email: 'taller@x.cl', pass: 'clave123' }, { rol: 'mecanico', url: '/', email: 'mecanico@x.cl', pass: 'clave123' }, { rol: 'cliente', url: '/', email: 'ciclista@x.cl', pass: 'clave123' }];
  }, PAGINAS: { publico: ['/', '/t/?t=$SLUG', '/t/?t=noexiste', '/r/?t=noexiste', '/d/', '/n/', '/p/?t=noexiste', '/g/?t=noexiste', '/u/?t=noexiste'], negocio: ['/taller/'], mecanico: ['/taller/'], cliente: ['/cliente/'] } },
};

// Letra que no se lee (contraste < 3 sobre un fondo liso), pantalla que se quedó cargando.
const letra = (p, donde) => p.evaluate((donde) => {
  const out = [], C = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const rgb = (c) => { C.clearRect(0, 0, 1, 1); C.fillStyle = '#000'; C.fillStyle = c; C.fillRect(0, 0, 1, 1); const d = C.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const lum = (c) => { const f = c.slice(0, 3).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2]; };
  const sobre = (a, b) => a.slice(0, 3).map((v, i) => v * a[3] + b[i] * (1 - a[3])).concat(1);
  const hoja = [...document.querySelectorAll('dialog[open], .cfx-hoja-m')].pop(), raiz = hoja || document.body, w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT), ya = new Set();
  while (w.nextNode()) {
    const e = w.currentNode.parentElement, tx = w.currentNode.textContent.trim(); if (tx.length < 2 || ya.has(e) || e.closest('.cfx-oc,[hidden],script,style,option,svg,:disabled,[aria-disabled=true]')) continue; ya.add(e);
    const r = e.getBoundingClientRect(), s = getComputedStyle(e); if (r.width < 3 || r.height < 3 || s.visibility === 'hidden') continue;
    let op = 1, capas = [], liso = true;
    for (let x = e; x; x = x.parentElement) { const q = getComputedStyle(x); op *= +q.opacity; if (q.backgroundImage !== 'none' || q.webkitTextFillColor === 'rgba(0, 0, 0, 0)') { liso = false; break; } const b = rgb(q.backgroundColor); if (b[3] > 0) { capas.push(b); if (b[3] > 0.98) break; } }
    if (!liso || op < 0.5) continue;
    let f = [255, 255, 255, 1]; for (const b of capas.reverse()) f = sobre(b, f);
    const t = sobre(rgb(s.color), f), a = lum(t), b = lum(f), c = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    if (c < 3) out.push(['medio', donde + ': casi no se lee (' + c.toFixed(1) + '): "' + tx.slice(0, 40) + '"']);
  }
  const zona = (raiz.querySelector('.cfx-hm-zona') || raiz).innerText.trim();
  if (hoja && zona.length < 4 && !hoja.querySelector('.cfx-hm-zona input,.cfx-hm-zona img,.cfx-hm-zona canvas,.cfx-hm-zona iframe')) out.push(['grave', donde + ': hoja vacía']);
  const car = zona.match(/(^|\n)\s*(Cargando[^\n]{0,30}|Espera[^\n]{0,20}…)\s*(\n|$)/); if (car) out.push(['grave', donde + ': se quedó en "' + car[2].trim() + '"']);
  const raro = zona.match(/[^\n]{0,20}(undefined|\bNaN\b|\[object|Invalid Date|\bnull\b)[^\n]{0,20}/); if (raro) out.push(['grave', donde + ': texto raro "' + raro[0].trim() + '"']);
  return out;
}, donde);

const FILAS = '.cfx-aj-w .cfx-aj > .cfx-fila', [PN, PT] = (process.env.PARTE || '1/1').split('/').map(Number);  // PARTE=2/3 → reparte las opciones entre procesos
(async () => {
  const app = process.argv[2], solo = process.argv[3], A = APPS[app], db = ['pul', app, ANCHO, TEMA, MOD ? 'm' : 'f', solo || '', PN].join('_');
  execSync(__dirname + '/base.sh ' + H + '/' + A.repo + ' ' + db, { stdio: 'ignore' });
  const t = await abrir(H + '/' + A.repo, db, { dialogosApp: true }), dir = __dirname + '/capturas/pulido/' + [app, ANCHO, TEMA, MOD ? 'mod' : 'free'].join('-'); fs.mkdirSync(dir, { recursive: true });
  const informe = [], vistos = new Set();
  const cuentas = await A.cuentas(t);
  for (const c of cuentas) {
    if (c.rol === 'admin' || (solo && c.rol !== solo)) continue;
    const { ctx, page: p } = await t.nuevo(); if (A.antes) await A.antes(ctx); await p.emulateMedia({ colorScheme: TEMA });
    let n = 0, e0 = t.errores.length, nativo = 0; p.on('dialog', () => { nativo++; });
    const mirar = async (donde) => {
      // La hoja de abajo se queda; solo se cierran los avisos de una vez (notificaciones, bienvenida).
      const conHoja = await p.locator('dialog[open], .cfx-hoja-m').count();  // lo de atrás de una hoja no cuenta
      const h = [...await letra(p, donde), ...await revisar(p, donde).catch((e) => [['grave', donde + ': ' + e.message]]), ...await cortes(p, donde)].filter((x) => x[0] !== 'bajo' && !/Ordenar categorías|flotante "Asistente IA/.test(x[1]) && !(conHoja && /tapado por|encimados/.test(x[1])));
      if (!(await t.anchoOk(p))) h.push(['grave', donde + ': se sale del ancho (' + await p.evaluate(() => document.documentElement.scrollWidth) + ' px)']);
      await p.evaluate(() => { scrollTo(0, 0); document.querySelectorAll('.cfx-hm-zona').forEach((z) => { z.scrollTop = 0; }); });
      await p.screenshot({ path: dir + '/' + c.rol + '-' + PN + String(++n).padStart(3, '0') + '-' + donde.replace(/[^\p{L}\p{N}]+/gu, '_').slice(-48) + '.png' });
      for (const e of [...new Set(t.errores.slice(e0))]) if (!/TUNNEL|ERR_NAME|ERR_INTERNET|ERR_CONNECTION/.test(e)) h.push(['ERROR', donde + ': ' + e.slice(0, 260)]);
      if (nativo) h.push(['grave', donde + ': ventana del navegador (alert/confirm)']); nativo = 0; e0 = t.errores.length;
      for (const [nv, tx] of h) { const k = c.rol + tx.replace(/^[^:]*:/, ''); if (vistos.has(k)) continue; vistos.add(k); informe.push('  ' + nv + ' · ' + c.rol + ' · ' + tx); console.log(informe[informe.length - 1]); }
    };
    try {
      if (c.url) { await p.goto(t.base + c.url); await p.waitForTimeout(1200); await p.fill('input[type=email]:visible', c.email); await p.fill('input[type=password]:visible', c.pass); await p.press('input[type=password]:visible', 'Enter'); await p.waitForTimeout(3500); await t.sinModales(p); }
      const PG = A.PAGINAS[c.rol].map((x) => x.replace('$SLUG', t.slug));
      for (const pg of PG) {
        if (pg !== PG[0] && PG.indexOf(pg) % PT !== PN - 1) continue;
        await p.goto('about:blank'); await p.goto(t.base + pg); await p.waitForTimeout(2200); await t.sinModales(p); await mirar(pg);
        if (pg !== PG[0] || !c.url) { continue; }
        const TAB = 'nav.cfx-barra > :not(.cfx-menu):not(.cfx-mas), nav.tabs:not(.sub):not(.cfx-barra) > *', nt = await p.locator(TAB).count();
        for (let i = 0; i < nt; i++) {
          const ir = async () => { await p.goto('about:blank'); await p.goto(t.base + pg); await p.waitForTimeout(1800); await t.sinModales(p); await p.locator(TAB).nth(i).evaluate((x) => x.click()); await p.waitForTimeout(1600); await t.sinModales(p); };
          await ir(); const tab = ((await p.locator(TAB).nth(i).textContent().catch(() => '')) || 'b' + i).trim().replace(/[^\p{L}]+/gu, ''); await mirar(pg + '›' + tab);
          const cuantas = await p.locator(FILAS).evaluateAll((L) => (L.some((x) => x.offsetParent && x.closest('.cfx-aj-w').getClientRects().length) ? L.length : 0)); if (!cuantas) continue;
          for (let j = 0; j < cuantas; j++) {
            if (j % PT !== PN - 1) continue;
            if (await p.locator(FILAS).count() !== cuantas) { await ir(); }
            const f = p.locator(FILAS).nth(j); const nom = await f.evaluate((x) => (x.querySelector('.cfx-fila-t b') || x).textContent.trim()).catch(() => '');
            if (!nom || /cerrar sesi|salir|eliminar mi cuenta/i.test(nom)) continue;
            const huella = () => p.evaluate(() => [location.href, document.querySelectorAll('.cfx-hoja-m').length, document.querySelectorAll('dialog[open]').length, document.body.innerText.length].join('|')).catch(() => 'nav');
            const a = await huella(); let popup = 0; const oy = () => { popup++; }; ctx.on('page', oy);
            await f.evaluate((x) => x.click()); await p.waitForTimeout(1600); const b = await huella();
            if (a === b && !popup) informe.push('  grave · ' + c.rol + ' · ' + tab + '›' + nom + ': no hace nada al tocar');
            await mirar(tab + '›' + nom); ctx.off('page', oy); for (const x of ctx.pages()) if (x !== p) await x.close();
            const hojas = await p.locator('.cfx-hoja-m, dialog[open]').count();
            if (new URL(p.url()).href.split('#')[0] !== new URL(t.base + pg).href.split('#')[0] || !hojas) { await ir(); continue; }
            for (let k = 0; k < 4 && await p.locator('.cfx-hoja-m .cfx-hm-x').count(); k++) { await p.locator('.cfx-hoja-m .cfx-hm-x').last().evaluate((x) => x.click()); await p.waitForTimeout(350); }
            await t.sinModales(p);
            if (await p.locator('.cfx-hoja-m, dialog[open]').count()) await ir();
          }
        }
      }
    } catch (e) { informe.push('  FALLA · ' + c.rol + ' · ' + e.message.split('\n').slice(0, 2).join(' ')); await p.screenshot({ path: dir + '/' + c.rol + '-error.png' }).catch(() => {}); }
    informe.push(app + ' ' + c.rol + ': ' + n + ' pantallas'); await ctx.close();
  }
  await t.cerrar();
  fs.writeFileSync(dir + '/informe-' + (solo || 'todos') + PN + '.txt', informe.join('\n') + '\n'); console.log('=== ' + dir + '\n' + informe.join('\n')); process.exit(0);
})();
