// CodeFix · Función "servidor" (Supabase → Edge Functions → nombre: servidor)
//  1) { accion: 'crear_cuenta' }  El administrador crea socios y usuarios; el socio crea usuarios.
//  2) { accion: 'borrar' }        Administrador o socio (con motivo): borra una cuenta y sus datos.
//     { accion: 'borrar_mia' }    Cada persona borra su propia cuenta.
//  3) { accion: 'qr_entrar' }     G32 d: el computador entra con la sesión que aprobó el celular (QR).
//  4) { accion: 'dominio' }       G33: solo el admin. Arma el dominio de CodeFix en Cloudflare (dominio.ts).
//     { accion: 'dominio_negocio', app, host, nombre, op: 'activar'|'quitar'|'registrar', modo: 'ns'|'cname' }  G206/G209: solo el admin. Dominio propio de un negocio (dominio.ts; 'ns' = zona propia + Workers Custom Domain).
//     { accion: 'dominio_estado', app, secreto, hosts: [{ host, modo }] }  G209 · 2: la BASE de cada app (cron cada 10 min, clave del puente) pregunta si sus
//       dominios "activando" ya funcionan. Solo pregunta a Cloudflare; al quedar activo: registro central + aviso al CM + dominio al captcha (Turnstile).
//  5) { accion: 'ping' }          Diagnóstico.
//  6) { accion: 'restablecer' }   G87 C: solo el admin. Clave temporal + debe crear la suya al entrar.
//  3) sin acción (cada minuto, pg_cron): envía por push los avisos nuevos de la campanita.
import webpush from 'npm:web-push@3.6.7';
import { createClient } from 'npm:@supabase/supabase-js@2.45.4';

// ---------- G61 a · 📲 Push insistente (núcleo push.sql): cada aviso lleva su "grupo"; el celular confirma al recibirlo
// (service worker → cfx_push_recibido). Sin confirmación se reenvía a 1, 2, 5, 10, 15, 30 min y luego cada 1 h, hasta 48 h.
// deno-lint-ignore no-explicit-any
type Rpc = { rpc: (f: string, a?: Record<string, unknown>) => any };
type SubPush = { endpoint: string; p256dh: string; auth: string };
const ACK_URL = (Deno.env.get('SUPABASE_URL') || '') + '/rest/v1/rpc/cfx_push_recibido';
const ACK_KEY = Deno.env.get('SUPABASE_ANON_KEY') || '';
const grupos = () => { const m = new Map<string, string>(); return (k: string) => { if (!m.has(k)) m.set(k, crypto.randomUUID()); return m.get(k)!; }; };
function conAck(payload: string, grupo: string) {
  try { const o = JSON.parse(payload); o.ack = grupo; o.ackUrl = ACK_URL; o.ackKey = ACK_KEY; return JSON.stringify(o); } catch { return payload; }
}
async function anotarPush(s: Rpc, lista: (SubPush & { grupo: string; payload: string })[]) {
  if (!lista.length) return;
  try { const r = await s.rpc('cfx_push_anotar', { p_lista: lista.map((x) => ({ grupo: x.grupo, endpoint: x.endpoint, p256dh: x.p256dh, auth: x.auth, payload: x.payload })) }); if (r.error && r.error.code !== 'PGRST202') await anotarFalla(s, 'push (cfx_push_anotar)', r.error); } catch { /* sin push.sql todavía */ }
}
async function reintentarPush(s: Rpc, preparar: () => Promise<boolean>) {
  let data: (SubPush & { payload: string })[] | null = null;
  try { const r = await s.rpc('cfx_push_tomar'); data = r.error ? null : r.data; } catch { return 0; }
  if (!data?.length || !(await preparar())) return 0;
  let n = 0;
  await Promise.allSettled(data.map(async (e) => {
    try { await webpush.sendNotification({ endpoint: e.endpoint, keys: { p256dh: e.p256dh, auth: e.auth } }, e.payload, { TTL: 86400, urgency: 'high' }); n++; }
    catch (err) { const c = (err as { statusCode?: number })?.statusCode; if (c === 404 || c === 410) await s.rpc('cfx_push_muerto', { p_endpoint: e.endpoint }); }
  }));
  return n;
}
// G217 · 🛟 Fallas del servidor → cfx_errores (CM → 🩺 Salud), igual que Estaciona (G214 parte 4). La base decide: con el capturador apagado no guarda nada. Nunca frena ni rompe la función (tope 3 s).
//   o.n = cuántas veces · o.r = cuántas se arreglan solas (el push se reenvía). Lo que se anota no lleva a quién ni qué se envió.
type Falla = { message?: string; code?: string; statusCode?: number; stack?: string };
async function anotarFalla(s: Rpc, donde: string, e: unknown, o: { st?: number; n?: number; r?: number } = {}) {
  try {
    const x = (e || {}) as Falla, m = [o.st || 500, x.code, x.message || String(e)].filter(Boolean).join(' · '), pila = String(x.stack || '').split('\n').slice(1, 4).join('\n');
    let t: number | undefined;
    await Promise.race([
      s.rpc('cfx_error_lote', { p_lote: [{ t: 'funcion', b: 'servidor', m, d: 'función servidor · ' + donde + (pila ? '\n' + pila : ''), n: String(o.n || 1), r: String(o.r || 0) }] }),
      new Promise((ok) => { t = setTimeout(ok, 3000); }),
    ]);
    clearTimeout(t);
  } catch { /* anotar nunca rompe la función */ }
}
// Push que el servicio (Google, Apple…) no aceptó: 1 anotación por código. 404/410 = celular dado de baja, no es falla. Ocupado o sin red: se reenvía solo (cfx_push_tomar).
async function anotarPushFallido(s: Rpc, errores: unknown[]) {
  const cuenta: Record<number, number> = {};
  for (const e of errores) { const c = (e as Falla)?.statusCode || 503; if (c !== 404 && c !== 410) cuenta[c] = (cuenta[c] || 0) + 1; }
  for (const [c, n] of Object.entries(cuenta)) await anotarFalla(s, 'push', { message: 'El servicio de push no aceptó el aviso' }, { st: +c, n, r: +c === 429 || +c >= 500 ? n : 0 });
}
import { dominio, dominioNegocio, hostNegocio, estadoNegocio, turnstileDominio, zonaDe } from './dominio.ts';

const VERSION = '3.13';
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};
const json = (o: unknown, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

const db = () => createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

type Cuenta = { email?: string; password?: string; nombre?: string; telefono?: string; rol?: string };

async function crearCuenta(jwt: string, b: Cuenta) {
  const s = db();
  const { data: who, error: e0 } = await s.auth.getUser(jwt);
  if (e0 || !who?.user) return { ok: false, error: 'Inicia sesión de nuevo' };
  const email = String(b.email || '').trim().toLowerCase();
  const password = String(b.password || '');
  if (password.length < 6) return { ok: false, error: 'La contraseña debe tener al menos 6 caracteres' };
  const { data: prep, error: e1 } = await s.rpc('preparar_cuenta', {
    p_caller: who.user.id, p_email: email, p_nombre: String(b.nombre || ''), p_telefono: String(b.telefono || ''),
    p_rol: b.rol === 'socio' ? 'socio' : 'usuario',
  });
  if (e1) return { ok: false, error: e1.message };
  if (!prep?.ok) return prep;
  const { data: nu, error: e2 } = await s.auth.admin.createUser({
    email, password, email_confirm: true, user_metadata: { nombre: String(b.nombre || '').trim() },
  });
  if (e2 || !nu?.user) {
    await s.rpc('cancelar_invitacion', { p_email: email });
    const m = (e2 && e2.message) || 'No se pudo crear la cuenta';
    if (!/already|registered|exists|password|invalid/i.test(m)) await anotarFalla(s, 'crear_cuenta', e2 || { message: m });
    return { ok: false, error: /already|registered|exists/i.test(m) ? 'Ese correo ya tiene cuenta' : m };
  }
  return { ok: true, id: nu.user.id };
}

// Borra una cuenta y, por cascada, todos sus datos. El socio debe escribir el motivo (queda en el registro).
async function borrar(jwt: string, b: { id?: string; motivo?: string }) {
  const s = db();
  const { data: who, error: e0 } = await s.auth.getUser(jwt);
  if (e0 || !who?.user) return { ok: false, error: 'Inicia sesión de nuevo' };
  if (!/^[0-9a-f-]{36}$/i.test(String(b.id || ''))) return { ok: false, error: 'Dato no válido' };
  const { data: prep, error: e1 } = await s.rpc('preparar_borrado', { p_caller: who.user.id, p_id: b.id, p_motivo: String(b.motivo || '') });
  if (e1) return { ok: false, error: e1.message };
  if (!prep?.ok) return prep;
  let n = 0;
  for (const id of prep.ids as string[]) {
    const { error } = await s.auth.admin.deleteUser(id);
    if (!error) n++; else await anotarFalla(s, 'borrar', error);
  }
  return { ok: true, borrados: n };
}

// Cada persona puede borrar su propia cuenta y todos sus datos.
async function borrarMia(jwt: string) {
  const s = db();
  const { data: who, error: e0 } = await s.auth.getUser(jwt);
  if (e0 || !who?.user) return { ok: false, error: 'Inicia sesión de nuevo' };
  if ((who.user.email || '').toLowerCase() === 'juanjosuecastilloloyola@gmail.com') return { ok: false, error: 'La cuenta del súper administrador no se borra desde aquí' };
  const { error } = await s.auth.admin.deleteUser(who.user.id);
  if (error) await anotarFalla(s, 'borrar_mia', error);
  return error ? { ok: false, error: error.message } : { ok: true };
}

async function enviarPush() {
  const s = db();
  const { data, error } = await s.rpc('push_pendientes');
  if (error) throw error;
  const envios = (data?.envios || []) as { endpoint: string; p256dh: string; auth: string; titulo: string; cuerpo: string; url: string; id: string }[];
  const claves = data?.claves || {};
  const reenviados = await reintentarPush(s, async () => { if (!claves.publica || !claves.privada) return false; webpush.setVapidDetails('mailto:soporte@codefix.app', claves.publica, claves.privada); return true; });
  if (!envios.length) return { enviados: 0, reenviados };
  if (!claves.publica || !claves.privada) await anotarFalla(s, 'push', { message: 'Faltan las claves push (Admin → Ajustes)' });
  if (!claves.publica || !claves.privada) return { enviados: 0, error: 'Faltan las claves push (Admin → Ajustes → Notificaciones)' };
  webpush.setVapidDetails('mailto:soporte@codefix.app', claves.publica, claves.privada);
  let ok = 0, malos = 0; const errores: unknown[] = [];
  const gr = grupos();
  for (let i = 0; i < envios.length; i += 50) {
    const lote = envios.slice(i, i + 50).map((e) => { const g = gr(String(e.id)); return { ...e, grupo: g, payload: conAck(JSON.stringify({ title: e.titulo, body: e.cuerpo, url: e.url || '/', tag: e.id }), g) }; });
    await anotarPush(s, lote);
    const res = await Promise.allSettled(lote.map((e) => webpush.sendNotification(
      { endpoint: e.endpoint, keys: { p256dh: e.p256dh, auth: e.auth } }, e.payload, { TTL: 86400, urgency: 'high' })));
    for (let j = 0; j < res.length; j++) {
      const r = res[j];
      if (r.status === 'fulfilled') ok++;
      else {
        malos++; errores.push(r.reason);
        const code = (r.reason as { statusCode?: number })?.statusCode;
        if (code === 404 || code === 410) await s.rpc('push_borrar_endpoint', { p_endpoint: lote[j].endpoint });
      }
    }
  }
  await anotarPushFallido(s, errores);
  return { enviados: ok, fallidos: malos, reenviados };
}

// G32 d · 🔑 Entrar con QR: el celular aprobó; se canjea UNA vez y se entrega un enlace mágico de un solo uso al computador.
async function qrEntrar(b: { token?: string; secreto?: string }) {
  const s = db();
  const { data: email, error } = await s.rpc('cfx_qr_canjear', { p_token: String(b.token || ''), p_secreto: String(b.secreto || '') });
  if (error) return { ok: false, error: 'Actualiza la base de datos (falta Entrar con QR)' };
  if (!email) return { ok: false, error: 'El código venció o ya se usó' };
  const { data, error: e2 } = await s.auth.admin.generateLink({ type: 'magiclink', email: String(email) });
  if (e2) await anotarFalla(s, 'qr_entrar', e2);
  if (e2 || !data?.properties?.hashed_token) return { ok: false, error: 'No se pudo abrir la sesión' };
  return { ok: true, token_hash: data.properties.hashed_token };
}

// G33 · 🌐 Solo el admin. El token de Cloudflare: Supabase → Edge Functions → Secrets (CF_API_TOKEN) o pegado en el CM (cfx_secretos, nunca sale de la base).
async function dominioAdmin(jwt: string, b: { dominio?: string; tiendas?: string[] }) {
  const s = db();
  const { data: who, error: e0 } = await s.auth.getUser(jwt);
  if (e0 || !who?.user) return { ok: false, error: 'Inicia sesión de nuevo' };
  const { data: adm } = await s.rpc('admin_email');
  if (!adm || String(who.user.email || '').toLowerCase() !== String(adm).toLowerCase()) return { ok: false, error: 'Solo el administrador' };
  return await dominio({ token: await tokenCF(s), dominio: String(b.dominio || ''), tiendas: Array.isArray(b.tiendas) ? b.tiendas.map(String) : [] });
}
async function tokenCF(s: ReturnType<typeof db>): Promise<string> {
  let token = Deno.env.get('CF_API_TOKEN') || '';
  if (!token) { const { data } = await s.from('cfx_secretos').select('valor').eq('clave', 'cloudflare').maybeSingle(); token = data?.valor || '';
    // G112 c1 · 🔒 si el token está en Supabase Vault, la tabla solo tiene la marca 'vault:…' → se abre con la llave de servicio.
    if (token.startsWith('vault:')) { const { data: v } = await s.rpc('cfx_secreto_srv', { p_clave: 'cloudflare' }); token = typeof v === 'string' ? v : ''; } }
  return token;
}
// G206 · 🏪 Dominio de un negocio (CM → Control → 🌐 Dominio → ✅ Activar / 🔄 Revisar / 🗑️ Quitar). Solo el admin.
// El dominio de CodeFix sale de la base del CM (cfx_sitio), nunca del navegador.
// G206 · punto 2 · 🔒 Registro central (base del CM): un dominio vive en UNA sola app. Si ya es de otra app, no se toca Cloudflare.
async function dominioNegocioAdmin(jwt: string, b: { app?: string; host?: string; op?: string; nombre?: string; estado?: string; modo?: string }) {
  const s = db();
  const { data: who, error: e0 } = await s.auth.getUser(jwt);
  if (e0 || !who?.user) return { ok: false, error: 'Inicia sesión de nuevo' };
  const { data: adm } = await s.rpc('admin_email');
  if (!adm || String(who.user.email || '').toLowerCase() !== String(adm).toLowerCase()) return { ok: false, error: 'Solo el administrador' };
  const app = String(b.app || ''), host = hostNegocio(String(b.host || '')), nombre = String(b.nombre || '').slice(0, 120);
  const modo = b.modo === 'cname' ? 'cname' : 'ns';  // G209 · 1: de fábrica servidores DNS (zona propia); 'cname' = avanzado (G206)
  if (!host) return { ok: false, error: 'Dominio no válido' };
  const { data: reg, error: er } = await s.rpc('cfx_registro_ver', { p_host: host });
  if (er) return { ok: false, error: 'Falta ⬆️ Actualizar base en el Centro de Mando (registro de dominios)' };
  const otra = reg && reg.app !== app ? reg : null;
  const ocupado = (o: { app: string; nombre?: string }) => ({ ok: false, ocupado: o, error: 'Ese dominio ya está en otra app (' + o.app + (o.nombre ? ' · ' + o.nombre : '') + '). Primero quítalo allá.' });
  if (b.op === 'quitar') {
    if (otra) return { ok: true, estado: 'quitado', detalle: 'No se tocó Cloudflare: el dominio es de otra app' };
    const { data: sitio } = await s.rpc('cfx_sitio');
    const token = await tokenCF(s);
    const r = await dominioNegocio({ token, dominio: String((sitio || {}).dominio || ''), app, host, op: 'quitar', modo });
    if (r.ok) {
      await s.rpc('cfx_registro_soltar', { p_host: host, p_app: app });
      // G209 · 2: el dominio sale del captcha solo si ya no queda otro host suyo en el registro (ej. reservas. en otra app).
      const z = zonaDe(host), { data: quedan } = await s.from('cfx_dominios_registro').select('clave').or('clave.eq.' + z + ',clave.like.%.' + z).limit(1);
      if (!(quedan || []).length) return { ...r, captcha: await captcha(s, token, host, 'quitar') };
    }
    return r;
  }
  if (otra) return ocupado(otra);
  if (b.op === 'registrar') { // dominios que ya estaban activos antes del registro: solo se anotan (sin Cloudflare)
    const { data: d } = await s.rpc('cfx_registro_reclamar', { p_host: host, p_app: app, p_nombre: nombre, p_estado: b.estado === 'activo' ? 'activo' : 'activando' });
    return d && d.ok ? { ok: true, estado: 'registrado' } : ocupado((d && d.ocupado) || { app: '?' });
  }
  const { data: sitio } = await s.rpc('cfx_sitio');
  const token = await tokenCF(s);
  const r = await dominioNegocio({ token, dominio: String((sitio || {}).dominio || ''), app, host, op: 'activar', modo });
  if (r.ok) {
    const { data: d } = await s.rpc('cfx_registro_reclamar', { p_host: host, p_app: app, p_nombre: nombre, p_estado: r.estado === 'activo' ? 'activo' : 'activando' });
    if (d && !d.ok) return ocupado(d.ocupado || { app: '?' });
    if (r.estado === 'activo') return { ...r, captcha: await captcha(s, token, host, 'sumar') };  // G209 · 2
  }
  return r;
}

// G209 · 2 · 🤖 Turnstile: el dominio comprado entra (o sale) de la lista del widget de CodeFix. Nunca hace fallar lo demás.
async function captcha(s: ReturnType<typeof db>, token: string, host: string, op: 'sumar' | 'quitar') {
  try {
    const { data: c } = await s.from('cfx_config').select('valor').eq('clave', 'humano').maybeSingle();
    return await turnstileDominio({ token, sitekey: String((c?.valor || {}).site_key || ''), zona: zonaDe(host), op });
  } catch (e) { return { ok: false, estado: 'error', nota: String((e as Error).message || e) }; }
}

// G209 · 2 · 🔄 Revisión sola (la llama la BASE de cada app con pg_net cada 10 min; ver nucleo/sql/dominio_negocio.sql cfx_dominio_revisar).
// Se identifica con la clave del puente (cm_puentes, la misma de los avisos al CM). Solo dominios de ESA app en el registro central.
async function dominioEstado(b: { app?: string; secreto?: string; hosts?: { host?: string; modo?: string }[] }) {
  const s = db(), app = String(b.app || '');
  if (!/^[a-z]{2,20}$/.test(app) || !b.secreto) return { ok: false, error: 'Dato no válido' };
  const { data: p } = await s.from('cm_puentes').select('secreto').eq('app', app).maybeSingle();
  if (!p || p.secreto !== String(b.secreto)) return { ok: false, error: 'Clave del puente no válida' };
  const { data: sitio } = await s.rpc('cfx_sitio');
  const token = await tokenCF(s), dominioCfx = String((sitio || {}).dominio || '');
  const hosts: Record<string, { estado: string; detalle?: string; captcha?: unknown }> = {};
  for (const x of (Array.isArray(b.hosts) ? b.hosts : []).slice(0, 25)) {
    const host = hostNegocio(String(x?.host || ''));
    if (!host || hosts[host]) continue;
    const { data: reg } = await s.rpc('cfx_registro_ver', { p_host: host });
    if (!reg || reg.app !== app) { hosts[host] = { estado: 'ajeno', detalle: 'No está en el registro central para esta app' }; continue; }
    const e = await estadoNegocio({ token, dominio: dominioCfx, host, modo: x?.modo === 'cname' ? 'cname' : 'ns' });
    hosts[host] = { estado: e.estado, detalle: e.detalle };
    if (e.estado === 'activo') {
      const { data: nuevo } = await s.rpc('cfx_registro_activo', { p_host: host, p_app: app });  // true = recién activo (avisa al CM)
      if (nuevo) hosts[host].captcha = await captcha(s, token, host, 'sumar');
    }
  }
  return { ok: true, hosts };
}

// G87 C · 🔑 Recuperar la clave desde el CM (solo el admin): clave temporal al azar (la arma el CM) + debe crear la suya al entrar.
async function restablecer(jwt: string, b: { id?: string; password?: string }) {
  const s = db();
  const { data: who, error: e0 } = await s.auth.getUser(jwt);
  if (e0 || !who?.user) return { ok: false, error: 'Inicia sesión de nuevo' };
  const { data: adm } = await s.rpc('admin_email');
  if (!adm || String(who.user.email || '').toLowerCase() !== String(adm).toLowerCase()) return { ok: false, error: 'Solo el administrador' };
  const id = String(b.id || ''), password = String(b.password || '');
  if (!/^[0-9a-f-]{36}$/i.test(id) || password.length < 8) return { ok: false, error: 'Dato no válido' };
  const { data: u, error: e1 } = await s.auth.admin.getUserById(id);
  if (e1 || !u?.user?.email) return { ok: false, error: 'Cuenta no encontrada' };
  if (u.user.email.toLowerCase() === String(adm).toLowerCase()) return { ok: false, error: 'La clave del administrador no se cambia desde aquí' };
  const { error: e2 } = await s.auth.admin.updateUserById(id, { password });
  if (e2) { await anotarFalla(s, 'restablecer', e2); return { ok: false, error: e2.message }; }
  await s.from('cfx_clave_temporal').upsert({ email: u.user.email.toLowerCase(), creado: new Date().toISOString() });
  await s.from('auditoria').insert({ quien: who.user.id, accion: 'clave_temporal', detalle: u.user.email, motivo: '', rol: 'admin', quien_email: who.user.email });
  return { ok: true, email: u.user.email };
}

// G211 · 🔒 Quién gatilla el POST sin acción (push, cola, limpieza): el cron de la base (manda { cron: cfx_cron_clave() }), la clave de servicio
// o, con `sesion`, alguien con sesión iniciada (las apps "empujan" el push al tiro). Base vieja sin cfx_cron_clave: pasa como antes.
// deno-lint-ignore no-explicit-any
async function llamadaInterna(s: any, req: Request, body: { cron?: unknown } | null, sesion = false): Promise<boolean> {
  const jwt = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  const srv = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
  if (srv && jwt === srv) return true;
  const { data: k, error } = await s.rpc('cfx_cron_clave');
  if (error) return error.code === 'PGRST202' || error.code === '42883';
  if (typeof k === 'string' && k !== '' && String(body?.cron || '') === k) return true;
  if (!sesion || !jwt) return false;
  const { data } = await s.auth.getUser(jwt);
  return !!data?.user;
}
const NO_AUTORIZADO = { ok: false, error: 'No autorizado: solo el cron de la base, el administrador o una sesión iniciada' };

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  // G99 a ⚡ Aviso de Mercado Pago (webhook): no se confía en lo que llega; la base vuelve a preguntarle a MP por esa referencia.
  { const ref = new URL(req.url).searchParams.get('cfx_mp'); if (ref) { try { const r = await db().rpc('cfx_mp_aviso', { p_ref: ref.slice(0, 80) }); if (r.error) throw r.error; } catch (e) { await anotarFalla(db(), 'aviso de pago (cfx_mp_aviso)', e); /* el cron revisa igual */ } if (new URL(req.url).searchParams.get('cfx_volver')) { try { const { data: v, error: ev } = await db().rpc('cfx_pago_volver', { p_ref: ref.slice(0, 80) }); if (ev) await anotarFalla(db(), 'volver del pago (cfx_pago_volver)', ev); if (typeof v === 'string' && /^https:\/\/[^\s"<>]+$/.test(v)) return new Response(null, { status: 303, headers: { ...CORS, Location: v } }); } catch { /* sin regreso */ } } return new Response('ok', { headers: CORS }); } }
  try {
    const body = req.method === 'POST' ? await req.json().catch(() => ({})) : {};
    if (body?.accion === 'ping') return json({ ok: true, version: VERSION, servicio: !!Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') });
    if (body?.accion === 'qr_entrar') {
      try { return json(await qrEntrar(body)); }
      catch (e) { await anotarFalla(db(), 'qr_entrar', e); return json({ ok: false, error: 'Error del servidor: ' + String((e as Error).message || e) }); }
    }
    if (body?.accion === 'crear_cuenta') {
      const jwt = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
      try { return json(await crearCuenta(jwt, body)); }
      catch (e) { await anotarFalla(db(), 'crear_cuenta', e); return json({ ok: false, error: 'Error del servidor: ' + String((e as Error).message || e) }); }
    }
    if (body?.accion === 'borrar') {
      const jwt = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
      try { return json(await borrar(jwt, body)); }
      catch (e) { await anotarFalla(db(), 'borrar', e); return json({ ok: false, error: 'Error del servidor: ' + String((e as Error).message || e) }); }
    }
    if (body?.accion === 'dominio') {
      const jwt = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
      try { return json(await dominioAdmin(jwt, body)); }
      catch (e) { await anotarFalla(db(), 'dominio', e); return json({ ok: false, error: 'Cloudflare: ' + String((e as Error).message || e) }); }
    }
    if (body?.accion === 'dominio_negocio') {
      const jwt = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
      try { return json(await dominioNegocioAdmin(jwt, body)); }
      catch (e) { await anotarFalla(db(), 'dominio_negocio', e); return json({ ok: false, error: 'Cloudflare: ' + String((e as Error).message || e) }); }
    }
    if (body?.accion === 'dominio_estado') {
      try { return json(await dominioEstado(body)); }
      catch (e) { await anotarFalla(db(), 'dominio_estado', e); return json({ ok: false, error: 'Cloudflare: ' + String((e as Error).message || e) }); }
    }
    if (body?.accion === 'restablecer') {
      const jwt = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
      try { return json(await restablecer(jwt, body)); }
      catch (e) { await anotarFalla(db(), 'restablecer', e); return json({ ok: false, error: 'Error del servidor: ' + String((e as Error).message || e) }); }
    }
    if (body?.accion === 'borrar_mia') {
      const jwt = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
      try { return json(await borrarMia(jwt)); }
      catch (e) { await anotarFalla(db(), 'borrar_mia', e); return json({ ok: false, error: 'Error del servidor: ' + String((e as Error).message || e) }); }
    }
    if (!(await llamadaInterna(db(), req, body, true))) return json(NO_AUTORIZADO, 401);
    return json(await enviarPush());
  } catch (e) {
    await anotarFalla(db(), 'push', e);
    return json({ error: String((e as Error).message || e) }, 500);
  }
});
