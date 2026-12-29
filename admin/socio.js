/* Centro de Mando · G234 🤝 Lo único que ve el socio en /admin/: ＋ Nuevo negocio (en las apps, nunca en el Centro de Mando) y los que creó él.
   Se conecta una vez a cada app con su cuenta de socio. Todo se valida en la base de cada app (núcleo cfx_socio_mios y la función que crea la cuenta). */
(function (global) {
  'use strict';
  const A = global.App, { esc, toast, modal } = A;
  const falla = (e) => global.CFX_ERRORES && CFX_ERRORES.falla(e, 'socio');
  const IDS = ['aplicaciones', 'barberia', 'billetera', 'bicitaller'];
  const RUB = [['almacen', 'Almacén'], ['feria', 'Feria'], ['catalogo', 'Venta por catálogo'], ['emprendimiento', 'Emprendimiento'], ['servicios', 'Servicios'], ['educacion', 'Educación'], ['club', 'Club'], ['personal', 'Personal'], ['otro', 'Otro']];
  // Lo que pide la función de cada app para crear el negocio (lo mismo que manda su 🧭 Panel).
  const CREA = {
    aplicaciones: (d) => ['enviar', { accion: 'crear_usuario', tipo: 'user', nombre: d.negocio, email: d.email, password: d.clave, negocio: null }],
    barberia: (d) => ['enviar', { accion: 'crear_usuario', tipo: 'owner', nombre: d.nombre, barberia: d.negocio, email: d.email, password: d.clave, telefono: d.tel }],
    billetera: (d) => ['enviar', { accion: 'crear_usuario', nombre: d.negocio, rubro: d.rubro, email: d.email, clave: d.clave, dias_pro: 0 }],
    bicitaller: (d) => ['servidor', { accion: 'crear_cuenta', rol: 'taller', nombre: d.nombre, taller_nombre: d.negocio, email: d.email, password: d.clave, telefono: d.tel }]
  };
  const E = {}; // por app: { c: cliente, ok: conectado, puede, L: negocios, error }
  const apps = () => IDS.map((id) => global.MisApps.APPS.find((a) => a.id === id));
  const corto = (a) => a.nombre.split(' ·')[0];
  const $ = (s) => document.querySelector(s);

  async function cliente(a) {
    const e = E[a.id] = E[a.id] || {};
    if (e.c) return e.c;
    const r = await fetch('https://raw.githubusercontent.com/CodeFixService/' + a.repo + '/main/' + a.cfg, { cache: 'no-store' });
    const t = r.ok ? await r.text() : '', url = (t.match(/SUPABASE_URL\s*:\s*'([^']+)'/) || [])[1], key = (t.match(/SUPABASE_ANON_KEY\s*:\s*'([^']+)'/) || [])[1];
    if (!url || !key) throw new Error('No se pudo abrir ' + corto(a) + '. Revisa tu conexión.');
    return (e.c = global.supabase.createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'cm-app-' + a.id } }));
  }
  async function cargar(a) {
    const e = E[a.id] = E[a.id] || {}; e.error = '';
    try {
      const c = await cliente(a); e.ok = !!(await c.auth.getSession()).data.session;
      if (e.ok) {
        const { data, error } = await c.rpc('cfx_socio_mios');
        if (error) throw new Error(/could not find|does not exist/i.test(error.message) ? 'Falta actualizar esta app. Avísale al administrador.' : A.friendly(error));
        e.puede = !!data.puede; e.L = data.negocios || [];
        if (!e.puede) e.error = 'Tu cuenta no es de socio en esta app. Pídele al administrador que la active.';
      }
    } catch (x) { falla(x); e.puede = false; e.error = x.message; }
    e.listo = true; pintar();
  }
  function pintar() {
    const z = $('#soL'); if (!z) return;
    const L = apps().flatMap((a) => ((E[a.id] || {}).L || []).map((n) => Object.assign({ a }, n))).sort((x, y) => String(y.creado).localeCompare(String(x.creado)));
    z.innerHTML = L.map((n) => '<div class="card"><div class="fila"><span class="tit grow">' + esc(n.nombre || n.email) + '</span><span class="pill">' + esc(corto(n.a)) + '</span></div><p class="sub">' + esc(n.email || '') + ' · ' + esc(A.hace(n.creado)) + '</p></div>').join('') ||
      '<p class="empty">' + (apps().every((a) => (E[a.id] || {}).listo) ? 'Aún no has creado negocios.' : 'Cargando…') + '</p>';
    $('#soA').innerHTML = apps().map((a) => { const e = E[a.id] || {};
      return '<div class="card"><div class="fila"><span class="app-ico">' + A.ico(a.ico, 20) + '</span><span class="tit grow">' + esc(corto(a)) + '</span>' +
        (!e.listo ? '<span class="sub">…</span>' : '<button type="button" class="small ghost" data-' + (e.ok ? 'sal' : 'con') + '="' + a.id + '">' + (e.ok ? 'Desconectar' : 'Conectar') + '</button>') + '</div>' + (e.error ? '<p class="sub warn">' + esc(e.error) + '</p>' : '') + '</div>'; }).join('');
  }
  function conectar(a, listo) {
    const d = modal('<h2>Conectar ' + esc(corto(a)) + '</h2><p class="sub">Entra una vez con tu cuenta de socio de esta app.</p><label>Correo<input id="ce" type="email" autocomplete="username" value="' + esc((A.cuenta && A.cuenta.email) || '') + '"></label>' +
      '<label>Contraseña<input id="cp" type="password" autocomplete="current-password"></label><p class="err" id="cx"></p><div class="btns"><button class="ghost" data-cerrar type="button">Cancelar</button><button id="cok" type="button">Conectar</button></div>');
    d.querySelector('#cok').onclick = async (ev) => {
      const b = ev.target; b.disabled = true; d.querySelector('#cx').textContent = '';
      try {
        const { error } = await (await cliente(a)).auth.signInWithPassword({ email: d.querySelector('#ce').value.trim().toLowerCase(), password: d.querySelector('#cp').value });
        if (error) throw new Error(/invalid/i.test(error.message) ? 'Correo o contraseña incorrectos' : A.friendly(error));
        await cargar(a); d.close(); if (listo && E[a.id].puede) listo(); else if (E[a.id].error) toast(E[a.id].error);
      } catch (x) { falla(x); d.querySelector('#cx').textContent = x.message; b.disabled = false; }
    };
  }
  function nuevo() {
    const d = modal('<h2>＋ Nuevo negocio</h2><p class="sub">¿En qué app?</p><div style="display:grid;gap:8px">' + apps().map((a) =>
      '<button type="button" class="ghost" data-n="' + a.id + '" style="display:flex;gap:10px;align-items:center;text-align:left"><span class="app-ico">' + A.ico(a.ico, 20) + '</span><b>' + esc(corto(a)) + '</b></button>').join('') +
      '</div><div class="btns"><button class="ghost" data-cerrar type="button">Cancelar</button></div>');
    d.addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-n]'); if (!b) return; d.close();
      const a = apps().find((x) => x.id === b.dataset.n), e = E[a.id] || {};
      if (!e.ok) conectar(a, () => crear(a)); else if (!e.puede) toast(e.error || 'Cargando, prueba de nuevo'); else crear(a);
    });
  }
  function crear(a) {
    const d = modal('<h2>Nuevo negocio · ' + esc(corto(a)) + '</h2><label>Nombre del negocio<input id="nb" maxlength="50" autocomplete="off"></label><label>Nombre del dueño<input id="nn" maxlength="80" autocomplete="off"></label>' +
      (a.id === 'billetera' ? '<label>Rubro<select id="nr">' + RUB.map(([v, t]) => '<option value="' + v + '">' + t + '</option>').join('') + '</select></label>' : '') +
      '<label>WhatsApp<input id="nw" type="tel" inputmode="tel" placeholder="+56 9 1234 5678" autocomplete="off"></label><label>Correo<input id="ne" type="email" autocomplete="off"></label>' +
      '<p class="sub">Se crea con una clave temporal.</p><p class="err" id="nE"></p><div class="btns"><button class="ghost" data-cerrar type="button">Cancelar</button><button id="nk" type="button">Crear</button></div>');
    const v = (s) => d.querySelector(s).value.trim(), er = (t) => { d.querySelector('#nE').textContent = t; };
    d.querySelector('#nk').onclick = async (ev) => {
      const b = ev.target, x = { negocio: v('#nb'), nombre: v('#nn'), email: v('#ne').toLowerCase(), tel: global.CFX_CL.tel(v('#nw')), clave: A.clave(), rubro: a.id === 'billetera' ? v('#nr') : '' };
      if (x.negocio.length < 2) return er('Escribe el nombre del negocio');
      if (!x.nombre) return er('Escribe el nombre del dueño');
      if (!x.tel) return er('WhatsApp no válido: +56 9 y 8 números');
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x.email)) return er('Correo no válido');
      b.disabled = true; er('');
      try {
        const c = E[a.id].c, { data, error } = await c.functions.invoke(...((p) => [p[0], { body: p[1] }])(CREA[a.id](x)));
        if (error || !data || !data.ok) throw new Error((data && data.error) || 'No se pudo crear. Prueba de nuevo.');
        await c.rpc('cfx_clave_temporal_marcar', { p_email: x.email }).then(() => {}, () => {}); // al entrar debe crear la suya
        d.close(); acceso(a, x, data.codigo); cargar(a);
      } catch (e) { falla(e); er(e.message); b.disabled = false; }
    };
  }
  function acceso(a, x, codigo) {
    const m = 'Hola ' + x.nombre + '\nTe creamos la cuenta de ' + x.negocio + ' en ' + corto(a) + '.\n\nEntra aquí e instala la app: ' + a.web + (codigo ? '?b=' + codigo + '&entrar=1' : '') + '\nCorreo: ' + x.email + '\nClave temporal: ' + x.clave + '\n\nAl entrar, crea tu propia clave.';
    const d = modal('<h2>✅ Negocio creado</h2><p class="sub">Envíale este mensaje:</p><textarea rows="8" readonly>' + esc(m) + '</textarea><div class="btns"><button class="ghost" data-cerrar type="button">Cerrar</button><button class="ghost" id="nkC" type="button">📋 Copiar</button>' +
      '<a class="btn" target="_blank" rel="noopener" href="' + esc('https://wa.me/' + x.tel + '?text=' + encodeURIComponent(m)) + '">💬 Enviar por WhatsApp</a></div>');
    d.querySelector('#nkC').onclick = async () => { try { await navigator.clipboard.writeText(m); } catch (e) { d.querySelector('textarea').select(); document.execCommand('copy'); } toast('Copiado'); };
  }
  function render() {
    document.querySelectorAll('nav.tabs, .cfx-barra').forEach((n) => n.remove());
    document.body.classList.remove('con-tabs');
    $('#tit').textContent = 'Socio';
    document.querySelectorAll('.view').forEach((x) => { if (x.id !== 'v-resumen') x.remove(); else x.classList.add('on'); });
    A.ponerIconos(); A.campana($('#bCampana'));
    const el = $('#v-resumen');
    el.innerHTML = '<div class="btns" style="margin-top:0"><button type="button" class="block" id="soN">＋ Nuevo negocio</button></div><div class="titulo-v"><h2>Mis negocios</h2></div><div id="soL"></div><h3 class="sec">Mis apps</h3><div id="soA"></div>';
    el.onclick = async (ev) => {
      const b = ev.target.closest('button'); if (!b) return;
      if (b.id === 'soN') return nuevo();
      const a = apps().find((x) => x.id === (b.dataset.con || b.dataset.sal)); if (!a) return;
      if (b.dataset.con) return conectar(a);
      try { await E[a.id].c.auth.signOut({ scope: 'local' }); } catch (x) { falla(x); }
      Object.assign(E[a.id], { ok: false, puede: false, L: [], error: '' }); pintar();
    };
    pintar(); apps().forEach(cargar);
  }
  global.SocioCM = { render };
})(window);
