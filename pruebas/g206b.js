// G206 b · 🏪 Dominio de un negocio: dominioNegocio() arma en Cloudflare (simulado) el Custom Hostname + la ruta al Worker de ESA app, sin duplicar, y lo quita.
// node --experimental-strip-types g206b.js
(async () => {
  const { dominioNegocio } = await import('../supabase/functions/servidor/dominio.ts');
  const E = { ch: [], rutas: [{ id: 'r0', pattern: '*/*', script: 'despegapyme' }], n: 0 };
  const r = (result) => new Response(JSON.stringify({ success: true, result }));
  const f = async (url, o = {}) => {
    const u = new URL(url), p = u.pathname.replace('/client/v4', ''), m = o.method || 'GET', b = o.body ? JSON.parse(o.body) : null;
    if (p === '/zones') return r([{ id: 'z1' }]);
    if (p === '/zones/z1/workers/routes') { if (m === 'POST') E.rutas.push(Object.assign({ id: 'r' + (++E.n) }, b)); return r(E.rutas); }
    if (p.startsWith('/zones/z1/workers/routes/') && m === 'DELETE') { E.rutas = E.rutas.filter((x) => x.id !== p.split('/').pop()); return r({}); }
    if (p === '/zones/z1/custom_hostnames') {
      if (m === 'POST') { const c = { id: 'c' + (++E.n), hostname: b.hostname, status: 'pending', ssl: { status: 'pending_validation' } }; E.ch.push(c); return r(c); }
      return r(E.ch.filter((x) => x.hostname === u.searchParams.get('hostname')));
    }
    if (p.startsWith('/zones/z1/custom_hostnames/') && m === 'DELETE') { E.ch = E.ch.filter((x) => x.id !== p.split('/').pop()); return r({}); }
    return r({});
  };
  const base = { token: 't', dominio: 'codefix.cl', app: 'barberia', host: 'www.spacalma.cl', modo: 'cname', f };  // G209: CNAME = avanzado
  let mal = 0; const ok = (c, t) => { console.log((c ? '✓ ' : '✗ ') + t); if (!c) mal++; };
  const a1 = await dominioNegocio({ ...base, op: 'activar' }); await dominioNegocio({ ...base, op: 'activar' });  // 🔄 Revisar no duplica
  ok(a1.ok && a1.estado === 'pendiente' && a1.cname === 'tiendas.codefix.cl' && E.ch.length === 1 && E.rutas.filter((x) => x.pattern === 'www.spacalma.cl/*' && x.script === 'reservaki').length === 1 && E.rutas.length === 2,
    'activar: 1 Custom Hostname + ruta www.spacalma.cl/* → reservaki (la de Despega intacta)');
  E.ch[0].status = 'active'; E.ch[0].ssl.status = 'active';
  const a2 = await dominioNegocio({ ...base, op: 'activar' });
  const q = await dominioNegocio({ ...base, op: 'quitar' });
  ok(a2.estado === 'activo' && q.estado === 'quitado' && E.ch.length === 0 && E.rutas.length === 1 && E.rutas[0].pattern === '*/*', 'revisar → activo · quitar saca ruta y hostname');
  const malos = await Promise.all([dominioNegocio({ ...base, host: 'x.codefix.cl', op: 'activar' }), dominioNegocio({ ...base, app: 'cm', op: 'activar' }), dominioNegocio({ ...base, dominio: '', op: 'activar' })]);
  ok(malos.every((x) => !x.ok), 'rechaza dominio de CodeFix, la app CM y CodeFix sin dominio');
  process.exit(mal ? 1 : 0);
})();
