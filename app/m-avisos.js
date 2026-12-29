/* Centro de Mando · Avisos de CodeFix en Hoy (G234, solo el administrador): pagos por aprobar, soporte y fallas de las apps conectadas en el Panel, con su número.
   Solo lee, con las mismas consultas del Panel. Se pide después de pintar Hoy; la app que no responde se salta sin mostrar error.
   Tocar = va al Panel. "＋ Tarea" lo deja para hoy (datos.cf dice cuál es: no se repite). */
(function () {
  'use strict';
  const A = App, CM = window.CM, { esc, hoy, toast } = A;
  const TIPOS = [['pagos', 'Pagos por aprobar', 'pagos', 'Revisar los pagos por aprobar'], ['soporte', 'Mensajes de soporte', 'mensajes', 'Responder los mensajes de soporte'], ['fallas', 'Fallas reportadas', 'mensajes', 'Revisar las fallas reportadas']];
  const N = {};  // N[app] = { nombre, pagos, soporte, fallas }
  let visto = 0, lista = null;
  // La lista de apps y sus conexiones son las del Panel (admin/apps.js, ya guardado en el teléfono).
  const traer = () => window.MisApps ? Promise.resolve() : lista || (lista = new Promise((ok, no) => {
    const s = document.createElement('script'); s.src = A.ROOT + 'admin/apps.js?v=' + (BT_CONFIG.VERSION || ''); s.onload = ok; s.onerror = () => { lista = null; s.remove(); no(new Error('sin apps')); }; document.head.appendChild(s);
  }));
  // Dirección y clave pública de la app: se leen una vez de su repositorio y quedan en el teléfono.
  const DONDE = (a) => 'cm:app-' + a.id;
  async function conexion(a) {
    const M = window.MisApps; if (a.propia) return A.sb;
    if (!localStorage.getItem('cm-app-' + a.id)) return null;  // nunca se conectó en el Panel
    if (!(M.estado[a.id] || {}).url) {
      let d = null; try { d = JSON.parse(localStorage.getItem(DONDE(a))); } catch (e) { /* se pide */ }
      if (!d) {
        const r = await fetch('https://raw.githubusercontent.com/CodeFixService/' + a.repo + '/main/' + a.cfg); if (!r.ok) return null;
        const t = await r.text(), v = (k) => (t.match(new RegExp(k + "\\s*:\\s*'([^']+)'")) || [])[1]; d = { url: v('SUPABASE_URL'), key: v('SUPABASE_ANON_KEY') };
        if (!d.url || !d.key) return null;
        localStorage.setItem(DONDE(a), JSON.stringify(d));
      }
      M.estado[a.id] = Object.assign(M.estado[a.id] || {}, d);
    }
    const c = M.cliente(a); return (await c.auth.getSession()).data.session ? c : null;
  }
  async function contar(a) {
    const c = await conexion(a); if (!c) return;
    const M = window.MisApps, L = (fn, p) => M.rpcDe(c, fn, p).then((r) => r || [], () => null);
    const [pg, ch, fa, cx] = await Promise.all([L('cfx_pagos_lista', { p_estado: 'pendiente' }), L('cfx_chat_bandeja'), L('cfx_fallas_lista', { p_estado: 'abiertos' }), a.id === 'billetera' ? L('admin_pagos') : []]);
    if (!pg && !ch && !fa) { localStorage.removeItem(DONDE(a)); return; }  // quizás cambió su dirección: la próxima vez se lee de nuevo
    N[a.id] = { nombre: a.nombre.split(' ·')[0],
      // Mercado Pago y Flow se aprueban solos: no hay nada que hacer con ellos.
      pagos: (pg || []).filter((x) => x.medio !== 'mp' && x.medio !== 'flow').length + (cx || []).filter((x) => x.tipo === 'conexiones' && x.estado === 'pendiente').length,
      soporte: (ch || []).reduce((n, x) => n + (+x.sin_leer || 0), 0), fallas: (fa || []).filter((x) => x.estado === 'nuevo' || x.estado === 'listo').length };
    pintar();
  }
  const tarea = (k) => CM.items.find((i) => i.tipo === 'tarea' && CM.abierto(i) && (i.datos || {}).cf === k);
  function pintar() {
    const z = document.getElementById('hAvisos'); if (!z) return;
    const F = TIPOS.map((t) => { const de = Object.values(N).filter((x) => x[t[0]]); return { t, n: de.reduce((s, x) => s + x[t[0]], 0), de: de.map((x) => x.nombre + ' ' + x[t[0]]).join(' · ') }; }).filter((f) => f.n);
    z.innerHTML = !F.length ? '' : '<div class="card sec-c"><h3 class="sec-h">CodeFix</h3>' + F.map((f) => {
      const ya = tarea(f.t[0]);
      return '<div class="fila p-f"><div class="grow"><a class="tit" href="' + esc(A.ROOT) + 'admin/#' + f.t[2] + '">' + f.t[1] + ' <span class="pill bad">' + f.n + '</span><small class="muted">' + esc(f.de) + '</small></a></div>' +
        (ya && CM.dia(ya) === hoy() ? '<span class="pill ok">Ya es tarea</span>' : '<button type="button" class="small ghost" data-cf="' + f.t[0] + '">' + CM.ico('plus', 15) + ' Tarea</button>') + '</div>';
    }).join('') + '</div>';
  }
  async function aTarea(b) {
    const t = TIPOS.find((x) => x[0] === b.dataset.cf), ya = tarea(t[0]); b.disabled = true;
    try { if (ya) await CM.pasarA(ya, hoy()); else { await CM.crear('tarea', { id: CM.uuid(), titulo: t[3], fecha: hoy(), datos: { cf: t[0] } }); toast('Quedó para hoy'); } }
    catch (e) { window.CFX_ERRORES && CFX_ERRORES.falla(e, 'm-avisos'); toast(e.message); b.disabled = false; }
  }
  function render(z) {
    pintar();
    z.onclick = (e) => { e.stopPropagation(); const b = e.target.closest('[data-cf]'); if (b && !b.disabled) aTarea(b); };
    if (Date.now() - visto < 300000) return;  // como mucho cada 5 minutos
    visto = Date.now();
    traer().then(() => window.MisApps.APPS.forEach((a) => contar(a).catch(() => {}))).catch(() => { visto = 0; });
  }
  CM.mod.avisos = { render };
})();
