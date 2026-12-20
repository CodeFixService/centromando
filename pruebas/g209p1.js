// G209 a · 🌐 Dominio por SERVIDORES DNS (G206 punto 3): al ✅ Activar (modo 'ns', de fábrica) se crea la ZONA del dominio en Cloudflare (simulado)
// + Workers Custom Domain raíz y www → Worker de ESA app, y vuelven los 2 nameservers. Quitar borra todo. El camino CNAME (avanzado) sigue.
// node --experimental-strip-types g209p1.js   (falla con el dominio.ts/midominio.js viejos: no hay zona ni ns ni detección de proveedor)
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
(async () => {
  const { dominioNegocio } = await import('../supabase/functions/servidor/dominio.ts');
  const E = { zonas: [{ id: 'z1', name: 'codefix.cl', status: 'active' }], wd: [], dns: [], ch: [], rutas: [], scan: 0, n: 0 };
  const r = (result) => new Response(JSON.stringify({ success: true, result }));
  const f = async (url, o = {}) => {
    const u = new URL(url), p = u.pathname.replace('/client/v4', ''), m = o.method || 'GET', b = o.body ? JSON.parse(o.body) : null;
    if (p === '/accounts') return r([{ id: 'acc1' }]);
    if (p === '/zones' && m === 'POST') {
      const z = { id: 'z' + (++E.n + 1), name: b.name, status: 'pending', name_servers: ['ana.ns.cloudflare.com', 'bob.ns.cloudflare.com'] };
      E.zonas.push(z); E.dns.push({ id: 'd' + E.n, zona: z.id, name: b.name, type: 'A' }, { id: 'm' + E.n, zona: z.id, name: b.name, type: 'MX' });  // lo que copia el scan
      return r(z);
    }
    if (p === '/zones') return r(E.zonas.filter((z) => z.name === u.searchParams.get('name')));
    let k;
    if ((k = p.match(/^\/zones\/(\w+)$/)) && m === 'DELETE') { E.zonas = E.zonas.filter((z) => z.id !== k[1]); return r({}); }
    if ((k = p.match(/^\/zones\/(\w+)\/dns_records\/scan$/))) { E.scan++; return r({}); }
    if ((k = p.match(/^\/zones\/(\w+)\/dns_records$/))) return r(E.dns.filter((d) => d.zona === k[1] && d.name === u.searchParams.get('name')));
    if ((k = p.match(/^\/zones\/(\w+)\/dns_records\/(\w+)$/)) && m === 'DELETE') { E.dns = E.dns.filter((d) => d.id !== k[2]); return r({}); }
    if (p === '/accounts/acc1/workers/domains' && m === 'PUT') {
      if (E.dns.some((d) => d.zona === b.zone_id && d.name === b.hostname && d.type !== 'MX')) return new Response(JSON.stringify({ success: false, errors: [{ message: 'ya tiene registros DNS' }] }));
      E.wd = E.wd.filter((d) => d.hostname !== b.hostname); E.wd.push({ id: 'w' + (++E.n), hostname: b.hostname, service: b.service, zone_id: b.zone_id }); return r(E.wd.at(-1));
    }
    if (p === '/accounts/acc1/workers/domains') return r(E.wd.filter((d) => d.zone_id === u.searchParams.get('zone_id')));
    if ((k = p.match(/^\/accounts\/acc1\/workers\/domains\/(\w+)$/)) && m === 'DELETE') { E.wd = E.wd.filter((d) => d.id !== k[1]); return r({}); }
    if (p === '/zones/z1/workers/routes') { if (m === 'POST') E.rutas.push(Object.assign({ id: 'r' + (++E.n) }, b)); return r(E.rutas); }
    if (p === '/zones/z1/custom_hostnames') {
      if (m === 'POST') { const c = { id: 'c' + (++E.n), hostname: b.hostname, status: 'pending', ssl: { status: 'pending_validation' } }; E.ch.push(c); return r(c); }
      return r(E.ch.filter((x) => x.hostname === u.searchParams.get('hostname')));
    }
    return r({});
  };
  let mal = 0; const ok = (c, t) => { console.log((c ? '✓ ' : '✗ ') + t); if (!c) mal++; };
  const base = { token: 't', dominio: 'codefix.cl', app: 'barberia', host: 'www.spacalma.cl', f };
  // 1) Activar (sin modo = servidores DNS): zona + scan + raíz y www → reservaki; 🔄 Revisar no duplica; el MX copiado sigue.
  const a1 = await dominioNegocio({ ...base, op: 'activar' }); await dominioNegocio({ ...base, op: 'activar' });
  const zs = E.zonas.filter((z) => z.name === 'spacalma.cl');
  ok(a1.ok && a1.modo === 'ns' && a1.estado === 'pendiente' && (a1.ns || []).join() === 'ana.ns.cloudflare.com,bob.ns.cloudflare.com' && zs.length === 1 && E.scan === 1 &&
    E.wd.map((d) => d.hostname + '>' + d.service).sort().join() === 'spacalma.cl>reservaki,www.spacalma.cl>reservaki' && E.dns.some((d) => d.type === 'MX'),
    'activar: zona spacalma.cl + 2 servidores DNS + Custom Domain raíz y www → reservaki (sin duplicar; el correo MX queda)');
  // 2) Zona activa → activo · Quitar borra Custom Domains y zona · el camino CNAME (avanzado) sigue haciendo Custom Hostname.
  zs[0].status = 'active';
  const a2 = await dominioNegocio({ ...base, op: 'activar' }), q = await dominioNegocio({ ...base, op: 'quitar' });
  const c = await dominioNegocio({ ...base, host: 'reservas.otro.cl', modo: 'cname', op: 'activar' });
  ok(a2.estado === 'activo' && q.estado === 'quitado' && !E.wd.length && !E.zonas.some((z) => z.name === 'spacalma.cl') &&
    c.ok && c.modo === 'cname' && c.cname === 'tiendas.codefix.cl' && E.ch.length === 1 && E.zonas.length === 1, 'zona activa → activo · quitar borra todo · CNAME avanzado intacto');
  // 3) Pantalla del dueño: detecta el proveedor (.cl = NIC Chile; GoDaddy/Hostinger/Namecheap/Cloudflare por sus servidores DNS).
  const w = { document: { getElementById: () => null, head: { appendChild() {} }, createElement: () => ({}) } }; w.window = w;
  new Function('window', 'document', readFileSync(join(__dirname, '../nucleo/midominio.js'), 'utf8'))(w, w.document);
  const M = w.CFX_MI_DOMINIO || {}, P = M.proveedorDeNs || (() => '');
  ok(P('minegocio.cl', ['a.dns.cl']) === 'nic' && P('x.com', ['ns01.domaincontrol.com']) === 'godaddy' && P('x.com', ['ns1.dns-parking.com']) === 'hostinger' &&
    P('x.com', ['dns1.registrar-servers.com']) === 'namecheap' && P('x.com', ['kim.ns.cloudflare.com']) === 'cloudflare' && P('x.net', ['ns.raro.com']) === 'otro' &&
    (M.zonaDe || (() => ''))('reservas.minegocio.com.cl') === 'minegocio.com.cl', 'detecta el proveedor y la zona del dominio');
  process.exit(mal ? 1 : 0);
})();
