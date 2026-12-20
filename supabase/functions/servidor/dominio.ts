// CodeFix · G33 🌐 Dominio de CodeFix en Cloudflare (lo usa index.ts; sin imports para probarlo con node: pruebas/g33_dominio.js).
// Con UN token de Cloudflare arma todo solo y se puede repetir (no duplica):
//  1) crea el dominio en Cloudflare (plan gratis) → entrega los 2 servidores DNS para pegar en nic.cl;
//  2) cuando Cloudflare lo ve activo: Custom Domain de cada Worker (despega., cm., barberia., …; raíz y www = Despega Pyme);
//  3) dominios de los negocios (Cloudflare for SaaS): tiendas.<dominio> + ruta */* → Despega (despegapyme) + Custom Hostname por tienda.
// G206: los Workers se renombraron con los repos (17/12/2026). `worker` = "name" de wrangler.jsonc de cada repo; `app` no cambia (lo lee el CM).

export const APPS_DOMINIO: { sub: string; worker: string; app: string }[] = [
  { sub: 'despega', worker: 'despegapyme', app: 'aplicaciones' },
  { sub: 'cm', worker: 'centromando', app: 'cm' },
  { sub: 'barberia', worker: 'reservaki', app: 'barberia' },
  { sub: 'billetera', worker: 'billetera', app: 'billetera' },
  { sub: 'bicitaller', worker: 'bicitaller', app: 'bicitaller' },
  { sub: 'estaciona', worker: 'estacionamiento', app: 'estaciona' },
];
const TIENDAS = 'tiendas';
const DESPEGA = APPS_DOMINIO[0].worker;  // raíz, www y tiendas de los negocios → Despega Pyme
const API = 'https://api.cloudflare.com/client/v4';

type Paso = { k: string; t: string; ok: boolean | null; ayuda?: string };
type Res = { ok: boolean; error?: string; dominio?: string; ns?: string[]; activo?: boolean; pasos: Paso[]; apps?: Record<string, { url: string; ok: boolean }>; cname?: string; tiendas?: { host: string; ok: boolean; estado: string }[] };

export function limpiar(d: string): string {
  const x = String(d || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '').replace(/\.$/, '').replace(/^www\./, '');
  return /^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/.test(x) && x.length <= 80 ? x : '';
}

export async function dominio(o: { token: string; dominio: string; tiendas?: string[]; f?: typeof fetch }): Promise<Res> {
  const f = o.f || fetch, pasos: Paso[] = [];
  const dom = limpiar(o.dominio);
  if (!dom) return { ok: false, error: 'Escribe solo el dominio, ej: codefix.cl', pasos };
  if (!o.token) return { ok: true, dominio: dom, pasos: [{ k: 'token', t: 'Token de Cloudflare', ok: false, ayuda: 'token' }] };
  const cf = async (metodo: string, ruta: string, cuerpo?: unknown) => {
    const r = await f(API + ruta, { method: metodo, headers: { Authorization: 'Bearer ' + o.token, 'Content-Type': 'application/json' }, body: cuerpo ? JSON.stringify(cuerpo) : undefined });
    const j = await r.json().catch(() => ({}));
    if (!j.success) throw new Error(((j.errors || [])[0] || {}).message || 'Cloudflare respondió ' + r.status);
    return j.result;
  };
  // 1) Token y cuenta
  let cuenta = '';
  try { await cf('GET', '/user/tokens/verify'); const acc = await cf('GET', '/accounts?per_page=5'); cuenta = (acc[0] || {}).id || ''; }
  catch (e) { return { ok: true, dominio: dom, pasos: [{ k: 'token', t: 'Token de Cloudflare: ' + (e as Error).message, ok: false, ayuda: 'token' }] }; }
  if (!cuenta) return { ok: true, dominio: dom, pasos: [{ k: 'token', t: 'El token no tiene acceso a tu cuenta (Account Settings: Read)', ok: false, ayuda: 'token' }] };
  pasos.push({ k: 'token', t: 'Token de Cloudflare', ok: true });
  // 2) El dominio en Cloudflare (lo crea si falta) → servidores DNS para nic.cl
  let zona = (await cf('GET', '/zones?name=' + encodeURIComponent(dom)))[0];
  try { if (!zona) zona = await cf('POST', '/zones', { name: dom, account: { id: cuenta }, type: 'full' }); }
  catch (e) { pasos.push({ k: 'zona', t: 'Agregar ' + dom + ' a Cloudflare: ' + (e as Error).message, ok: false, ayuda: 'token' }); return { ok: true, dominio: dom, pasos }; }
  const ns: string[] = zona.name_servers || [];
  pasos.push({ k: 'zona', t: dom + ' agregado a Cloudflare', ok: true });
  const activo = zona.status === 'active';
  pasos.push({ k: 'ns', t: activo ? 'nic.cl apunta a Cloudflare' : 'Falta: en nic.cl pegar los 2 servidores DNS (tarda de minutos a 24 h)', ok: activo, ayuda: activo ? undefined : 'ns' });
  const apps: Record<string, { url: string; ok: boolean }> = {};
  APPS_DOMINIO.forEach((a) => { apps[a.app] = { url: 'https://' + a.sub + '.' + dom + '/', ok: false }; });
  if (!activo) return { ok: true, dominio: dom, ns, activo, pasos, apps, cname: TIENDAS + '.' + dom };
  // 3) Custom Domain de cada Worker (+ raíz y www → Despega Pyme)
  const hay = new Map<string, string>(((await cf('GET', '/accounts/' + cuenta + '/workers/domains?zone_id=' + zona.id)) || []).map((x: { hostname: string; service: string }) => [x.hostname, x.service]));
  const quiero = APPS_DOMINIO.map((a) => ({ host: a.sub + '.' + dom, worker: a.worker, app: a.app }))
    .concat([{ host: dom, worker: DESPEGA, app: '' }, { host: 'www.' + dom, worker: DESPEGA, app: '' }]);
  const malos: string[] = [];
  for (const q of quiero) {
    let ok = hay.get(q.host) === q.worker;
    if (!ok) {
      try { await cf('PUT', '/accounts/' + cuenta + '/workers/domains', { hostname: q.host, service: q.worker, environment: 'production', zone_id: zona.id }); ok = true; }
      catch (e) { malos.push(q.host + ': ' + (e as Error).message); }
    }
    if (q.app) apps[q.app].ok = ok;
  }
  pasos.push({ k: 'apps', t: malos.length ? 'Direcciones de las apps: ' + malos.join(' · ') : 'Direcciones de las apps (despega., cm., barberia., …)', ok: !malos.length });
  // 4) Dominio propio de los negocios: tiendas.<dom> (AAAA 100:: con nube naranja) como origen + ruta */* → Despega
  const tiendas = TIENDAS + '.' + dom;
  let saas = true, nota = '';
  try {
    const dns = await cf('GET', '/zones/' + zona.id + '/dns_records?name=' + encodeURIComponent(tiendas));
    if (!dns.length) await cf('POST', '/zones/' + zona.id + '/dns_records', { type: 'AAAA', name: tiendas, content: '100::', proxied: true, comment: 'CodeFix: dominios de tiendas' });
    const rutas = await cf('GET', '/zones/' + zona.id + '/workers/routes');
    const ruta = rutas.find((r: { pattern: string }) => r.pattern === '*/*');
    if (!ruta) await cf('POST', '/zones/' + zona.id + '/workers/routes', { pattern: '*/*', script: DESPEGA });
    else if (ruta.script !== DESPEGA) await cf('PUT', '/zones/' + zona.id + '/workers/routes/' + ruta.id, { pattern: '*/*', script: DESPEGA });  // G206: ruta vieja (Worker "aplicaciones") → la corrige
  } catch (e) { saas = false; nota = (e as Error).message; }
  if (saas) {
    try {
      const fo = await cf('GET', '/zones/' + zona.id + '/custom_hostnames/fallback_origin').catch(() => ({}));
      if ((fo || {}).origin !== tiendas) await cf('PUT', '/zones/' + zona.id + '/custom_hostnames/fallback_origin', { origin: tiendas });
    } catch (e) { saas = false; nota = (e as Error).message; }
  }
  pasos.push({ k: 'saas', t: saas ? 'Dominios de negocios listos (CNAME www → ' + tiendas + ')' : 'Dominios de negocios: activa Cloudflare for SaaS (' + nota + ')', ok: saas, ayuda: saas ? undefined : 'saas' });
  // 5) Custom Hostname de cada tienda que ya puso su dominio (www.sutienda.cl)
  const lista: { host: string; ok: boolean; estado: string }[] = [];
  if (saas) {
    for (const h0 of (o.tiendas || []).slice(0, 100)) {
      const d = limpiar(h0); if (!d) continue;
      const host = 'www.' + d;
      try {
        let ch = (await cf('GET', '/zones/' + zona.id + '/custom_hostnames?hostname=' + encodeURIComponent(host)))[0];
        if (!ch) ch = await cf('POST', '/zones/' + zona.id + '/custom_hostnames', { hostname: host, ssl: { method: 'http', type: 'dv', settings: { min_tls_version: '1.2' } } });
        const ok = ch.status === 'active' && (!ch.ssl || ch.ssl.status === 'active');
        lista.push({ host, ok, estado: ok ? 'activo' : 'esperando el CNAME del negocio' });
      } catch (e) { lista.push({ host, ok: false, estado: (e as Error).message }); }
    }
  }
  return { ok: true, dominio: dom, ns, activo, pasos, apps, cname: tiendas, tiendas: lista };
}

// G206 · 🏪 Dominio propio de UN negocio de UNA app (lo pide el dueño en 🌐 Mi dominio; el admin toca ✅ Activar en el CM).
// En la zona de CodeFix (Cloudflare for SaaS): Custom Hostname <host> + ruta "<host>/*" → Worker de ESA app (así cada dominio llega a su app y no se mezcla).
// op 'activar' (también sirve para 🔄 Revisar: no duplica nada) · op 'quitar' (saca ruta y Custom Hostname).
// G209 · 1 · modo 'ns' (de fábrica): el dueño pega 2 servidores DNS UNA vez (NIC Chile no deja crear CNAME). Al ✅ Activar se crea la ZONA del
// dominio en la cuenta Cloudflare de CodeFix + Workers Custom Domain (raíz y www, o solo el subdominio) → Worker de ESA app; devuelve los 2 ns.
// modo 'cname' (avanzado, el de G206): sigue igual.
export type NegRes = { ok: boolean; error?: string; estado?: 'activo' | 'pendiente' | 'quitado'; host?: string; cname?: string; detalle?: string; txt?: { nombre: string; valor: string } | null; modo?: 'ns' | 'cname'; ns?: string[]; zona?: string };
export function hostNegocio(h: string): string {
  const x = String(h || '').trim().toLowerCase().replace(/^[a-z]+:\/\//, '').replace(/[/?#].*$/, '').replace(/:\d*$/, '').replace(/\.+$/, '');
  return /^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/.test(x) && x.length <= 200 && x.split('.').length >= 3 ? x : '';
}
// Dominio comprado (la zona): minegocio.cl de www.minegocio.cl · minegocio.com.cl de reservas.minegocio.com.cl.
export function zonaDe(host: string): string {
  const p = String(host || '').split('.'), dos = p.length >= 3 && /^(com|net|org|gob|gov|co|edu)$/.test(p[p.length - 2]);
  return p.slice(-(dos ? 3 : 2)).join('.');
}
// Direcciones que atiende el Worker: www.x.cl → x.cl y www.x.cl · reservas.x.cl → solo reservas.x.cl.
export function hostsDe(host: string): string[] {
  const z = zonaDe(host);
  return host === 'www.' + z ? [z, host] : [host];
}
export async function dominioNegocio(o: { token: string; dominio: string; app: string; host: string; op: 'activar' | 'quitar'; modo?: string; f?: typeof fetch }): Promise<NegRes> {
  const f = o.f || fetch, dom = limpiar(o.dominio), host = hostNegocio(o.host), app = APPS_DOMINIO.find((a) => a.app === o.app);
  if (!o.token) return { ok: false, error: 'Falta el token de Cloudflare (arriba: 🌐 Dominio de CodeFix)' };
  if (!dom) return { ok: false, error: 'Primero arma arriba el dominio de CodeFix' };
  if (!host) return { ok: false, error: 'Dominio no válido' };
  if (!app || app.app === 'cm') return { ok: false, error: 'App no válida' };
  if (host === dom || host.endsWith('.' + dom)) return { ok: false, error: 'Ese es un dominio de CodeFix' };
  const cf = async (metodo: string, ruta: string, cuerpo?: unknown) => {
    const r = await f(API + ruta, { method: metodo, headers: { Authorization: 'Bearer ' + o.token, 'Content-Type': 'application/json' }, body: cuerpo ? JSON.stringify(cuerpo) : undefined });
    const j = await r.json().catch(() => ({}));
    if (!j.success) throw new Error(((j.errors || [])[0] || {}).message || 'Cloudflare respondió ' + r.status);
    return j.result;
  };
  if (o.modo !== 'cname') return await porNs(cf, app.worker, host, o.op);
  try {
    const zona = (await cf('GET', '/zones?name=' + encodeURIComponent(dom)))[0];
    if (!zona) return { ok: false, error: 'El dominio de CodeFix no está en Cloudflare: ármalo arriba' };
    const patron = host + '/*';
    const rutas = (await cf('GET', '/zones/' + zona.id + '/workers/routes')) || [];
    const ruta = rutas.find((r: { pattern: string }) => r.pattern === patron);
    const ch = (await cf('GET', '/zones/' + zona.id + '/custom_hostnames?hostname=' + encodeURIComponent(host)))[0];
    if (o.op === 'quitar') {
      if (ruta) await cf('DELETE', '/zones/' + zona.id + '/workers/routes/' + ruta.id);
      if (ch) await cf('DELETE', '/zones/' + zona.id + '/custom_hostnames/' + ch.id);
      return { ok: true, estado: 'quitado', host };
    }
    if (!ruta) await cf('POST', '/zones/' + zona.id + '/workers/routes', { pattern: patron, script: app.worker });
    else if (ruta.script !== app.worker) await cf('PUT', '/zones/' + zona.id + '/workers/routes/' + ruta.id, { pattern: patron, script: app.worker });
    const c = ch || await cf('POST', '/zones/' + zona.id + '/custom_hostnames', { hostname: host, ssl: { method: 'http', type: 'dv', settings: { min_tls_version: '1.2' } } });
    const ssl = (c && c.ssl && c.ssl.status) || '', est = (c && c.status) || '';
    const listo = est === 'active' && (!ssl || ssl === 'active');
    const v = c && c.ownership_verification && c.ownership_verification.type === 'txt' && !listo ? { nombre: String(c.ownership_verification.name || ''), valor: String(c.ownership_verification.value || '') } : null;
    return { ok: true, modo: 'cname', estado: listo ? 'activo' : 'pendiente', host, cname: TIENDAS + '.' + dom, detalle: 'Cloudflare: ' + (est || '—') + (ssl ? ' · candado ' + ssl : ''), txt: v };
  } catch (e) { return { ok: false, error: (e as Error).message }; }
}

// G209 · 1 · 🌐 Modo servidores DNS. Se puede repetir (🔄 Revisar): no duplica zona ni Custom Domains.
type CF = (metodo: string, ruta: string, cuerpo?: unknown) => Promise<any>;  // eslint-disable-line @typescript-eslint/no-explicit-any
async function porNs(cf: CF, worker: string, host: string, op: 'activar' | 'quitar'): Promise<NegRes> {
  const nz = zonaDe(host), hosts = hostsDe(host);
  try {
    const acc = (await cf('GET', '/accounts?per_page=5')) || [], cuenta = (acc[0] || {}).id || '';
    if (!cuenta) return { ok: false, error: 'El token de Cloudflare no ve la cuenta (Account Settings: Read)' };
    let zona = ((await cf('GET', '/zones?name=' + encodeURIComponent(nz))) || [])[0];
    const dominios = async () => (zona ? ((await cf('GET', '/accounts/' + cuenta + '/workers/domains?zone_id=' + zona.id)) || []) : []) as { id: string; hostname: string; service: string }[];
    if (op === 'quitar') {
      if (!zona) return { ok: true, modo: 'ns', estado: 'quitado', host };
      for (const d of await dominios()) if (hosts.includes(d.hostname)) await cf('DELETE', '/accounts/' + cuenta + '/workers/domains/' + d.id);
      // La zona se borra solo si ya no atiende a nadie más (ej. otro subdominio del mismo dueño en otra app).
      if (!(await dominios()).length) await cf('DELETE', '/zones/' + zona.id);
      return { ok: true, modo: 'ns', estado: 'quitado', host, zona: nz };
    }
    if (!zona) {
      zona = await cf('POST', '/zones', { name: nz, account: { id: cuenta }, type: 'full' });
      // Copia los registros que ya tenía (ej. correo MX) para que nada deje de funcionar al cambiar los servidores DNS.
      try { await cf('POST', '/zones/' + zona.id + '/dns_records/scan'); } catch { /* si no se puede, igual sigue */ }
    }
    const hay = await dominios(), malos: string[] = [];
    for (const h of hosts) {
      if (hay.some((d) => d.hostname === h && d.service === worker)) continue;
      try {
        // Un A/AAAA/CNAME copiado en esa misma dirección choca con el Custom Domain: se quita (solo en raíz/www o el subdominio pedido).
        const viejos = ((await cf('GET', '/zones/' + zona.id + '/dns_records?name=' + encodeURIComponent(h))) || []) as { id: string; type: string }[];
        for (const r of viejos) if (/^(A|AAAA|CNAME)$/.test(r.type)) await cf('DELETE', '/zones/' + zona.id + '/dns_records/' + r.id);
        await cf('PUT', '/accounts/' + cuenta + '/workers/domains', { hostname: h, service: worker, environment: 'production', zone_id: zona.id });
      } catch (e) { malos.push(h + ': ' + (e as Error).message); }
    }
    if (malos.length) return { ok: false, error: 'Cloudflare: ' + malos.join(' · '), ns: zona.name_servers || [] };
    const activo = zona.status === 'active';
    return { ok: true, modo: 'ns', estado: activo ? 'activo' : 'pendiente', host, zona: nz, ns: (zona.name_servers || []).map(String),
      detalle: activo ? 'Cloudflare: zona activa' : 'Cloudflare: esperando que el dueño cambie los servidores DNS (' + (zona.status || '—') + ')' };
  } catch (e) { return { ok: false, error: (e as Error).message }; }
}

// G209 · 2 · 🔄 Revisión sola: ¿ya funciona el dominio de un negocio? Solo PREGUNTA a Cloudflare (no crea ni borra nada).
// 'ns' → la zona del dominio quedó activa (el dueño ya pegó los 2 servidores DNS) · 'cname' → Custom Hostname activo y con candado.
export async function estadoNegocio(o: { token: string; dominio: string; host: string; modo?: string; f?: typeof fetch }): Promise<{ estado: 'activo' | 'pendiente' | 'error'; detalle: string }> {
  const f = o.f || fetch, host = hostNegocio(o.host);
  if (!o.token || !host) return { estado: 'error', detalle: !o.token ? 'Falta el token de Cloudflare' : 'Dominio no válido' };
  const cf = async (ruta: string) => {
    const r = await f(API + ruta, { method: 'GET', headers: { Authorization: 'Bearer ' + o.token, 'Content-Type': 'application/json' } });
    const j = await r.json().catch(() => ({}));
    if (!j.success) throw new Error(((j.errors || [])[0] || {}).message || 'Cloudflare respondió ' + r.status);
    return j.result;
  };
  try {
    if (o.modo === 'cname') {
      const dom = limpiar(o.dominio), zona = dom ? ((await cf('/zones?name=' + encodeURIComponent(dom))) || [])[0] : null;
      if (!zona) return { estado: 'error', detalle: 'El dominio de CodeFix no está en Cloudflare' };
      const c = ((await cf('/zones/' + zona.id + '/custom_hostnames?hostname=' + encodeURIComponent(host))) || [])[0];
      const ok = !!c && c.status === 'active' && (!c.ssl || c.ssl.status === 'active');
      return { estado: ok ? 'activo' : 'pendiente', detalle: 'Cloudflare: ' + ((c && c.status) || 'sin registro') };
    }
    const z = ((await cf('/zones?name=' + encodeURIComponent(zonaDe(host)))) || [])[0];
    if (!z) return { estado: 'error', detalle: 'La zona no existe en Cloudflare (toca ✅ Activar de nuevo)' };
    return { estado: z.status === 'active' ? 'activo' : 'pendiente', detalle: 'Cloudflare: zona ' + (z.status || '—') };
  } catch (e) { return { estado: 'error', detalle: (e as Error).message }; }
}

// G209 · 2 · 🤖 Turnstile (captcha) en dominios propios: suma (o quita) el dominio comprado a la lista de dominios del widget de CodeFix
// (la site key de CM → Control → Humano). Un dominio en la lista cubre también sus subdominios (www., reservas., …).
// Sin site key (captcha apagado) no hace nada. Si el token no tiene permiso (Account · Turnstile: Edit) devuelve ok:false con la nota.
export async function turnstileDominio(o: { token: string; sitekey: string; zona: string; op: 'sumar' | 'quitar'; f?: typeof fetch }): Promise<{ ok: boolean; estado: 'sumado' | 'quitado' | 'apagado' | 'error'; nota?: string }> {
  const f = o.f || fetch, zona = limpiar(o.zona);
  if (!o.sitekey) return { ok: true, estado: 'apagado' };
  if (!o.token || !zona) return { ok: false, estado: 'error', nota: !o.token ? 'Falta el token de Cloudflare' : 'Dominio no válido' };
  const cf = async (metodo: string, ruta: string, cuerpo?: unknown) => {
    const r = await f(API + ruta, { method: metodo, headers: { Authorization: 'Bearer ' + o.token, 'Content-Type': 'application/json' }, body: cuerpo ? JSON.stringify(cuerpo) : undefined });
    const j = await r.json().catch(() => ({}));
    if (!j.success) throw new Error(((j.errors || [])[0] || {}).message || 'Cloudflare respondió ' + r.status);
    return j.result;
  };
  try {
    const cuenta = (((await cf('GET', '/accounts?per_page=5')) || [])[0] || {}).id || '';
    if (!cuenta) return { ok: false, estado: 'error', nota: 'El token no ve la cuenta' };
    const ruta = '/accounts/' + cuenta + '/challenges/widgets/' + encodeURIComponent(o.sitekey);
    const w = await cf('GET', ruta), antes: string[] = (w.domains || []).map(String);
    const despues = o.op === 'sumar' ? (antes.includes(zona) ? antes : antes.concat(zona)) : antes.filter((d) => d !== zona);
    if (despues.length !== antes.length) {
      if (!despues.length) return { ok: true, estado: 'quitado', nota: 'Se dejó en el widget: Turnstile no acepta una lista vacía' };
      await cf('PUT', ruta, { name: w.name, domains: despues, mode: w.mode || 'managed', bot_fight_mode: !!w.bot_fight_mode, region: w.region || 'world' });
    }
    return { ok: true, estado: o.op === 'sumar' ? 'sumado' : 'quitado' };
  } catch (e) { return { ok: false, estado: 'error', nota: 'Turnstile: ' + (e as Error).message + ' (el token necesita Account · Turnstile: Edit; o súmalo a mano en Cloudflare → Turnstile → el sitio → Dominios)' }; }
}
