// G209 b · 🔄 Revisión sola + 🤖 captcha (dominio.ts con Cloudflare simulado + index.ts): node --experimental-strip-types g209p2.js
// (falla con lo viejo: no hay estadoNegocio / turnstileDominio ni accion 'dominio_estado').
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
(async () => {
  const D = await import('../supabase/functions/servidor/dominio.ts');
  const E = { zonas: [{ id: 'z1', name: 'codefix.cl', status: 'active' }, { id: 'z2', name: 'tallerb.cl', status: 'pending' }],
    ch: [{ hostname: 'reservas.otro.cl', status: 'active', ssl: { status: 'pending_validation' } }], w: { name: 'CodeFix', domains: ['codefix.cl'], mode: 'managed' }, puts: 0, permiso: true };
  const r = (result) => new Response(JSON.stringify({ success: true, result }));
  const f = async (url, o = {}) => {
    const u = new URL(url), p = u.pathname.replace('/client/v4', ''), m = o.method || 'GET', b = o.body ? JSON.parse(o.body) : null;
    if (m !== 'GET' && !p.includes('/challenges/')) throw new Error('la revisión no debe cambiar nada: ' + m + ' ' + p);
    if (p === '/accounts') return r([{ id: 'acc1' }]);
    if (p === '/zones') return r(E.zonas.filter((z) => z.name === u.searchParams.get('name')));
    if (p === '/zones/z1/custom_hostnames') return r(E.ch.filter((x) => x.hostname === u.searchParams.get('hostname')));
    if (p === '/accounts/acc1/challenges/widgets/SK1') {
      if (!E.permiso) return new Response(JSON.stringify({ success: false, errors: [{ message: 'Authentication error' }] }));
      if (m === 'PUT') { E.puts++; E.w = Object.assign({}, E.w, { domains: b.domains }); }
      return r(E.w);
    }
    return r([]);
  };
  let mal = 0; const ok = (c, t) => { console.log((c ? '✓ ' : '✗ ') + t); if (!c) mal++; };
  const o = { token: 't', dominio: 'codefix.cl', f };
  // 1) Revisión: ns pendiente → pendiente; zona activa → activo; CNAME sin candado → pendiente; nada se crea ni se borra.
  const e1 = await D.estadoNegocio({ ...o, host: 'www.tallerb.cl', modo: 'ns' }); E.zonas[1].status = 'active';
  const e2 = await D.estadoNegocio({ ...o, host: 'www.tallerb.cl' }), e3 = await D.estadoNegocio({ ...o, host: 'reservas.otro.cl', modo: 'cname' });
  E.ch[0].ssl.status = 'active'; const e4 = await D.estadoNegocio({ ...o, host: 'reservas.otro.cl', modo: 'cname' });
  ok(e1.estado === 'pendiente' && e2.estado === 'activo' && e3.estado === 'pendiente' && e4.estado === 'activo', 'revisión: ns pendiente→activo · CNAME espera el candado · solo pregunta');
  // 2) Turnstile: suma el dominio comprado (sin duplicar), lo quita; sin site key no hace nada; sin permiso avisa qué falta.
  const t1 = await D.turnstileDominio({ token: 't', sitekey: 'SK1', zona: 'www.tallerb.cl', op: 'sumar', f }), t2 = await D.turnstileDominio({ token: 't', sitekey: 'SK1', zona: 'tallerb.cl', op: 'sumar', f });
  const dom1 = E.w.domains.join(), t3 = await D.turnstileDominio({ token: 't', sitekey: 'SK1', zona: 'tallerb.cl', op: 'quitar', f });
  const t4 = await D.turnstileDominio({ token: 't', sitekey: '', zona: 'tallerb.cl', op: 'sumar', f }); E.permiso = false;
  const t5 = await D.turnstileDominio({ token: 't', sitekey: 'SK1', zona: 'tallerb.cl', op: 'sumar', f });
  ok(t1.estado === 'sumado' && t2.ok && dom1 === 'codefix.cl,tallerb.cl' && E.puts === 2 && t3.estado === 'quitado' && E.w.domains.join() === 'codefix.cl' &&
    t4.estado === 'apagado' && !t5.ok && /Turnstile: Edit/.test(t5.nota || ''), 'captcha: suma/quita el dominio del widget · apagado no toca · sin permiso avisa');
  // 3) Servidor: accion 'dominio_estado' revisa la clave del puente y el registro central; el CM marca activo (aviso 1 vez) y suma al captcha.
  const ix = readFileSync(join(__dirname, '../supabase/functions/servidor/index.ts'), 'utf8'), sq = readFileSync(join(__dirname, '../supabase/instalar.sql'), 'utf8');
  ok(/accion === 'dominio_estado'/.test(ix) && /from\('cm_puentes'\)/.test(ix) && /reg\.app !== app/.test(ix) && /cfx_registro_activo/.test(ix) && /captcha\(s, token, host, 'sumar'\)/.test(ix) &&
    /function public\.cfx_registro_activo\(p_host text, p_app text\)/.test(sq) && /estado = 'activando' returning/.test(sq), 'servidor: dominio_estado con puente + registro central → activo + captcha');
  process.exit(mal ? 1 : 0);
})();
