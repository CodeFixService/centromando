// G206 · 🌐 Dominio: los Workers se renombraron con los repos (17/12) → dominio.ts debe apuntar a los nombres nuevos.
// Sin base ni navegador: node --experimental-strip-types g206.js  (falla con el dominio.ts viejo: 'aplicaciones', 'saas', 'emprendedor', 'taller')
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
(async () => {
  const { dominio } = await import('../supabase/functions/servidor/dominio.ts');
  const E = { dominios: [], rutas: [{ id: 'r1', pattern: '*/*', script: 'aplicaciones' }] };
  const r = (result) => new Response(JSON.stringify({ success: true, result }));
  const f = async (url, o = {}) => {
    const p = new URL(url).pathname.replace('/client/v4', ''), m = o.method || 'GET', b = o.body ? JSON.parse(o.body) : null;
    if (p === '/user/tokens/verify') return r({});
    if (p === '/accounts') return r([{ id: 'acc1' }]);
    if (p === '/zones') return r([{ id: 'z1', status: 'active', name_servers: [] }]);
    if (p === '/accounts/acc1/workers/domains') { if (m === 'PUT') E.dominios.push(b.hostname + '>' + b.service); return r(m === 'GET' ? [] : b); }
    if (p === '/zones/z1/dns_records') return r([{}]);
    if (p === '/zones/z1/workers/routes') return r(E.rutas);
    if (p === '/zones/z1/workers/routes/r1' && m === 'PUT') { E.rutas[0].script = b.script; return r(b); }
    if (p.endsWith('fallback_origin')) return r({ origin: 'tiendas.codefix.cl' });
    return r({});
  };
  await dominio({ token: 't', dominio: 'codefix.cl', f });
  // Nombres reales de los Workers (wrangler.jsonc de cada repo, cuando existe en /home/user)
  const wr = (repo) => { try { return /"name":\s*"([^"]+)"/.exec(readFileSync(join('/home/user', repo, 'wrangler.jsonc'), 'utf8'))[1]; } catch (e) { return null; } };
  const esperado = ['despega.codefix.cl>despegapyme', 'cm.codefix.cl>centromando', 'barberia.codefix.cl>reservaki', 'billetera.codefix.cl>billetera', 'bicitaller.codefix.cl>bicitaller', 'estaciona.codefix.cl>estacionamiento', 'codefix.cl>despegapyme', 'www.codefix.cl>despegapyme'];
  let mal = 0; const ok = (c, t) => { console.log((c ? '✓ ' : '✗ ') + t); if (!c) mal++; };
  ok(JSON.stringify(E.dominios) === JSON.stringify(esperado), 'direcciones de las apps → Workers nuevos: ' + E.dominios.join(' '));
  ok(E.rutas[0].script === 'despegapyme', 'ruta */* vieja (aplicaciones) corregida a despegapyme');
  const reales = { despegapyme: wr('despegapyme'), centromando: wr('centromando'), reservaki: wr('reservaki'), estacionamiento: wr('Estacionamiento') };
  ok(Object.entries(reales).every(([k, v]) => v === null || v === k), 'coinciden con wrangler.jsonc: ' + JSON.stringify(reales));
  process.exit(mal ? 1 : 0);
})();
