/* Centro de Mando · Service worker
   Cada celular usa la versión que tiene guardada; cuando el administrador libera una versión nueva (Administración → Versiones,
   o al correr instalar.sql) la app la descarga completa y se actualiza sola.
   Cada versión vive en su propio caché "cm-app-<versión>" y "cm-meta" guarda cuál se está usando. También recibe las notificaciones. */
// G227: la lista no lleva los íconos de 512 (los pide el teléfono al instalar) ni las letras que casi nadie usa: la elegida se guarda al usarla.
//   'x/' ya es la página 'x/index.html': no se baja dos veces. 'no-cache' = pregunta si cambió; lo que ya bajó la página no se baja de nuevo.
const ARCHIVOS = ['./', 'manifest.webmanifest', 'version.json', 'icons/icon-192.png',
  'shared/app.css', 'shared/app.js', 'shared/adelanto.js', 'shared/tarde.js', 'shared/publica.js', 'shared/ayuda-mas.js', 'shared/errores.js', 'shared/cola.js', 'shared/empresa.js', 'shared/buscar.js', 'shared/limpiar.js', 'shared/equipos.js', 'shared/filtro.js', 'shared/vendor/letras/inter.woff2', 'shared/ui.js', 'shared/vendor/bootstrap-utilities.min.css', 'shared/seguro.js', 'shared/vitrina.js', 'shared/datos.js', 'shared/carga.js', 'shared/ayuda.js', 'shared/ia.js', 'shared/premium.js', 'shared/humano.js', 'shared/verificar.js', 'shared/pagos.js', 'shared/respaldo.js', 'shared/voz.js', 'shared/fotos.js', 'shared/auto.js', 'shared/barra.js', 'shared/tema.css', 'shared/galaxia.css', 'shared/config.js', 'shared/vendor/supabase.js',
  'app/', 'app/cm.css', 'app/cm.js', 'app/anotar.js', 'app/estilo.js', 'app/m-hoy.js', 'app/m-avisos.js', 'app/m-pendientes.js', 'app/m-checklist.js', 'admin/anuncios.js', 'admin/avisos.js', 'admin/temporadas.js', 'app/m-estudio.js', 'shared/est-motor.js', 'shared/est-importador.js',
  'app/m-pedidos.js', 'shared/vendor/qrcode.js', 'shared/qr.js', 'shared/comprobante.js', 'shared/impresora.js', 'app/m-mas.js', 'admin/', 'admin/admin.js', 'admin/apps.js', 'admin/socio.js', 'admin/dinero.js', 'admin/panel.js', 'admin/panel-despega.js', 'admin/panel-barberia.js', 'admin/panel-bicitaller.js', 'admin/panel-estaciona.js', 'admin/panel-billetera.js', 'admin/pagos.js', 'admin/control.js', 'admin/optimizar.js', 'admin/modulos.js', 'admin/analitica.js', 'admin/mensajes.js', 'shared/iconos.js', 'shared/instalar.js'];
const META = 'cm-meta';
let reinstalando = null;
// "?t=" evita copias viejas del CDN (GitHub guarda archivos hasta 10 minutos).
const pedirVersion = () => fetch('version.json?t=' + Date.now(), { cache: 'no-store' }).then((r) => r.json()).then((j) => String(j.version));

// Algunos hostings (Cloudflare) redirigen ".../index.html" a ".../": se guarda una copia sin la marca de redirección.
async function limpia(res) {
  if (!res || !res.redirected) return res;
  return new Response(await res.blob(), { status: res.status, statusText: res.statusText, headers: res.headers });
}
async function versionActual() {
  const r = await (await caches.open(META)).match('actual');
  return r ? r.text() : null;
}
// G227 🔤 Las letras ya guardadas pasan de una versión a otra (la elegida sigue sirviendo sin internet). Si algún día cambia una letra, va con otro nombre.
async function traerLetras(c, pre) {
  for (const k of await caches.keys()) {
    if (!k.startsWith(pre)) continue;
    const v = await caches.open(k);
    for (const r of await v.keys()) if (/\/vendor\/letras\//.test(r.url) && !(await c.match(r))) await c.put(r, await v.match(r));
  }
}
// Descarga todos los archivos de una versión y la deja como la actual (si falta algo, no cambia nada).
async function instalarVersion(v) {
  const c = await caches.open('cm-app-' + v);
  const marca = '?v=' + v + '&t=' + Date.now();
  const conf = await (await fetch('shared/config.js' + marca, { cache: 'no-store' })).text();
  if (!conf.includes("VERSION: '" + v + "'")) throw new Error('La versión ' + v + ' aún se está publicando. Prueba de nuevo en unos minutos.');
  await Promise.all(ARCHIVOS.map(async (f) => {
    const res = await fetch(f, { cache: 'no-cache' });
    if (!res.ok) throw new Error('No se pudo descargar ' + f);
    await c.put(new Request(f), await limpia(res));
  }));
  await traerLetras(c, 'cm-app-');
  await (await caches.open(META)).put('actual', new Response(v));
  for (const k of await caches.keys()) if (k.startsWith('cm-') && k !== META && k !== 'cm-app-' + v) await caches.delete(k);
  return v;
}

// G227: si ya hay un sw.js trabajando, el nuevo toma el mando al cerrar la app. Relevarlo con la app abierta dejaba a veces la recarga pegada (3 a 10 % en las pruebas).
//   La versión no espera por esto: "Actualizar" la baja con cualquiera de los dos.
self.addEventListener('install', (e) => {
  // Primera vez en este celular: guarda la versión publicada hoy. Si ya había una, la conserva.
  e.waitUntil(versionActual().then((v) => v || pedirVersion().then(instalarVersion)).catch((err) => cfxFalla(err, 'install')).then(() => self.registration.active || self.skipWaiting()));
});
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

// Botón "Actualizar": baja la versión publicada y avisa cuando está lista.
self.addEventListener('message', (e) => {
  if (!e.data || e.data.tipo !== 'actualizar') return;
  const port = e.ports && e.ports[0];
  e.waitUntil(pedirVersion().then(instalarVersion)
    .then((v) => port && port.postMessage({ ok: true, version: v }))
    .catch((err) => port && port.postMessage({ ok: false, error: (err && err.message) || String(err) })));
});

// G234 parte 5 📤 Compartir hacia la app (share_target): lo que llega queda SOLO en este teléfono, en "cfx-compartido" (no parte con "cm-": actualizar no lo borra),
//   hasta que se guarda o se descarta en Anotar. Sin sesión, espera ahí a que se entre. Cada envío: <hora>/foto<n> y, al final, <hora>/datos.
async function recibirCompartido(req) {
  const base = self.registration.scope;
  try {
    const f = await req.formData(), t = Date.now(), c = await caches.open('cfx-compartido'), d = (k) => base + 'app/compartido/' + t + '/' + k;
    const fotos = f.getAll('foto').filter((x) => x && x.size && /^image\//.test(x.type)).slice(0, 6), tx = (k) => String(f.get(k) || '').trim();
    for (let i = 0; i < fotos.length; i++) await c.put(d('foto' + i), new Response(fotos[i], { headers: { 'Content-Type': fotos[i].type } }));
    // Chrome manda el link en "text" y a veces también en "url": no se repite.
    const L = [tx('title'), tx('text'), tx('url')].filter((x, i, a) => x && !a.some((y, k) => k !== i && y.includes(x) && (y !== x || k < i)));
    if (L.length || fotos.length) await c.put(d('datos'), new Response(JSON.stringify({ texto: L.join('\n').slice(0, 4000), fotos: fotos.length })));
  } catch (err) { await cfxFalla(err, 'compartir'); }
  return Response.redirect(base + 'app/#compartido', 303);
}
// Primero la versión guardada; si falta un archivo, se pide a internet.
self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method === 'POST' && url.href === self.registration.scope + 'app/compartir') { e.respondWith(recibirCompartido(req)); return; }
  if (req.method !== 'GET' || url.origin !== location.origin) return; // Supabase y otros: siempre a internet
  if (url.pathname.includes('/ia-modelo/')) return; // G223: la IA avanzada se guarda aparte (IndexedDB), no en la caché de cada versión
  if (/\/(version\.json|sw\.js)$/.test(url.pathname) && !url.searchParams.has('v')) return; // siempre desde internet
  e.respondWith((async () => {
    const v = await versionActual();
    if (!v && !reinstalando) reinstalando = pedirVersion().then(instalarVersion).catch((err) => cfxFalla(err, 'install')).then(() => { reinstalando = null; });
    const c = v ? await caches.open('cm-app-' + v) : null;
    const hit = c && (await c.match(req, { ignoreSearch: true }) || (/\/index\.html$/.test(url.pathname) && await c.match(url.pathname.replace(/index\.html$/, ''))));
    if (hit) return limpia(hit);
    try {
      const res = await limpia(await fetch(req));
      if (res.ok && c && url.pathname.startsWith(new URL(self.registration.scope).pathname)) c.put(req, res.clone());
      return res;
    } catch (err) {
      if (req.mode === 'navigate' && c) return (await limpia(await c.match('./'))) || Response.error();
      return Response.error();
    }
  })());
});

// v4.4: los avisos de algo con hora traen botones "Listo" y "1 hora más": funcionan sin abrir la app.
self.window = self;
try { importScripts('shared/config.js'); } catch (err) { /* sin conexión: los botones abren la app */ }
// G61 a 📲 Confirma al servidor que el aviso llegó (así deja de reenviarlo). Sin red: el servidor reintenta.
function cfxAck(e, d) {
  if (!d || !d.ack || !/^https:\/\//.test(d.ackUrl || '')) return;
  e.waitUntil(fetch(d.ackUrl, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: d.ackKey || '', Authorization: 'Bearer ' + (d.ackKey || '') }, body: JSON.stringify({ p_grupo: d.ack }) }).catch(() => {}));
}
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) { d = { title: e.data && e.data.text() }; }
  cfxAck(e, d);
  const conItem = /item=[0-9a-f-]{36}/.test(d.url || ''), noche = /\?manana$/.test(d.url || '');  // G234: el aviso de las 20:30
  e.waitUntil(self.registration.showNotification(d.title || 'Centro de Mando', {
    body: d.body || '', icon: 'icons/icon-192.png', badge: 'icons/badge.png', tag: d.tag, data: { url: d.url || '/', id: d.tag },
    renotify: !!d.tag, requireInteraction: conItem, vibrate: [200, 100, 200],
    actions: conItem ? [{ action: 'hecho', title: '✓ Listo' }, { action: 'mas1h', title: '⏰ 1 hora más' }] : noche ? [{ action: 'manana', title: '→ Pasar a mañana' }] : []
  }));
});
async function accionAviso(id, accion) {
  const c = self.BT_CONFIG;
  if (!c || !id) throw new Error('sin datos');
  const r = await fetch(c.SUPABASE_URL + '/rest/v1/rpc/notif_accion', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: c.SUPABASE_ANON_KEY, Authorization: 'Bearer ' + c.SUPABASE_ANON_KEY }, body: JSON.stringify({ p_notif: id, p_accion: accion }) });
  const t = await r.json();
  if (t === 'no') throw new Error('no');
  return self.registration.showNotification(accion === 'hecho' ? '✓ Marcado como listo' : accion === 'manana' ? '→ Quedó para mañana' : '⏰ Te aviso en 1 hora', { body: '', icon: 'icons/icon-192.png', badge: 'icons/badge.png', tag: 'ok-' + id, silent: true })
    .then(() => setTimeout(() => self.registration.getNotifications({ tag: 'ok-' + id }).then((l) => l.forEach((n) => n.close())), 4000));
}
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const dat = e.notification.data || {};
  if (['hecho', 'mas1h', 'manana'].includes(e.action)) { e.waitUntil(accionAviso(dat.id, e.action).catch(() => self.clients.openWindow(new URL((dat.url || '/').replace(/^\//, ''), self.registration.scope).href))); return; }
  const url = new URL((e.notification.data && e.notification.data.url || '/').replace(/^\//, ''), self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((l) => {
    for (const c of l) { if (c.url.split('#')[0] === url.split('#')[0] && 'focus' in c) { c.navigate(url); return c.focus(); } }
    return self.clients.openWindow(url);
  }));
});

// >>> CFX fallas del service worker (no editar aquí: nucleo/sw-errores.js con sincronizar.py)
// G214 parte 4 · 🛟 Fallas del service worker (avisos push, instalar la app en el teléfono, tocar una notificación). Antes nadie las veía: aquí no hay página ni CFX_ERRORES.
//   Se las pasa a una página abierta (errores.js decide: apagado no hace nada). Si no hay ninguna (llegó un push con la app cerrada), van directo a la base con la dirección que trae el push.
//   Sin internet no es falla. Envuelve waitUntil: mira la falla y la deja seguir igual. sincronizar.py lo copia al final del sw.js de cada app.
async function cfxFalla(err, donde, push) {
  try {
    const m = String((err && err.message) || err || '').slice(0, 300), lista = donde === 'install' ? (typeof ARCHIVOS !== 'undefined' ? ARCHIVOS : typeof FILES !== 'undefined' ? FILES : typeof BASE !== 'undefined' ? BASE : []) : [];
    if (!m || navigator.onLine === false || /aún se está publicando|AbortError/.test(m)) return;
    const f = { m, d: 'sw.js · ' + donde, lista: lista.map((x) => new URL(x, self.registration.scope).href) };
    const [c] = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    if (c) { c.postMessage({ cfxFalla: f }); return; }
    if (!push || !/^https:\/\/.+\/cfx_push_recibido$/.test(push.ackUrl || '') || /Failed to fetch|NetworkError|Load failed/i.test(m)) return;
    await fetch(push.ackUrl.replace(/cfx_push_recibido$/, 'cfx_error_lote'), { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: push.ackKey || '', Authorization: 'Bearer ' + (push.ackKey || '') },
      body: JSON.stringify({ p_lote: [{ t: 'js', m, d: f.d, b: 'service worker', n: 1 }] }) });
  } catch (e) { /* anotar nunca rompe el service worker */ }
}
(() => {
  try {
    const w0 = ExtendableEvent.prototype.waitUntil;
    ExtendableEvent.prototype.waitUntil = function (p) {
      let push = null; try { push = this.type === 'push' && this.data ? this.data.json() : null; } catch (e) { /* no era JSON */ }
      w0.call(this, Promise.resolve(p).then(() => {}, (e) => cfxFalla(e, this.type, push)));
      return w0.call(this, p);
    };
    self.addEventListener('error', (e) => { cfxFalla(e.error || e.message, 'error'); });
    self.addEventListener('unhandledrejection', (e) => { cfxFalla(e.reason, 'promesa'); });
  } catch (e) { /* navegador antiguo: igual que antes */ }
})();
// <<< CFX fallas del service worker
