/* Centro de Mando · 🔔 Avisos (G235 parte 2). CM → Control → 🔔 Avisos: un solo lugar para todo lo que promociona o cuenta novedades en las apps.
   📅 Calendario (qué sale cada día y ⚠️ si chocan) · ✨ Novedades (funcionalidades nuevas, unidas al aviso de versión) · 📣 Anuncios (admin/anuncios.js)
   · 🎉 Temporadas y 📊 Resultados (admin/temporadas.js, se baja al abrirlas) · ⏱️ Tiempos (generales, por app, por tipo y por aviso, ⏸️ Pausar todo) · 📲 Teléfono (claves push, control.js).
   Las reglas las aplica la base de cada app (núcleo sql/avisos.sql). Los avisos de PAGO no pasan por aquí: llegan siempre.
   AvisosCM.enApps / .resultado / .probar / .previa / .linkMalo también los usa anuncios.js. */
(function (global) {
  'use strict';
  const A = global.App, { esc, toast, modal, confirmar } = A;
  const M = () => global.MisApps;
  const falla = (x) => { global.CFX_ERRORES && global.CFX_ERRORES.falla(x, 'avisos'); };
  const vieja = (x) => /Could not find|does not exist|PGRST202/i.test(x.message);
  const nf = (x) => vieja(x) ? 'falta actualizar su base' : x.message;
  const corto = (a) => a.nombre.split(' · ')[0];
  const con = (a) => !!(M().estado[a.id] || {}).conectado;
  const conectadas = () => M().APPS.filter(con);
  const porId = (id) => M().APPS.find((a) => a.id === id);
  const rpcA = (a, fn, args) => M().rpcDe(M().cliente(a), fn, args);
  const uid = () => (global.crypto && crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => (Math.random() * 16 | 0).toString(16)));
  const TABS = [['calendario', '📅 Calendario'], ['novedades', '✨ Novedades'], ['temporadas', '🎉 Temporadas'], ['anuncios', '📣 Anuncios'], ['resultados', '📊 Resultados'], ['tiempos', '⏱️ Tiempos'], ['telefono', '📲 Teléfono']];
  const TIPO = { proximo: '🔜 Próximamente', lanzamiento: '🚀 Módulo nuevo', ultimo: '⏰ Últimos 2 días del precio', novedad: '✨ Novedad', anuncio: '📣 Anuncio', temporada: '🎉 Temporada', feriado: '📅 Feriado', crece: '📈 Tu negocio crece' };
  const PUB = [['negocios', 'Negocios'], ['clientes', 'Clientes'], ['todos', 'Todos'], ['premium', 'Solo Premium'], ['gratis', 'Solo gratis']];
  const DIAS = (k) => k === 'proximo' ? 'Días antes de que salga' : 'Días que sale';
  const sinDias = (k) => k === 'crece' || k === 'novedad' || k === 'ultimo' || k === 'temporada' || k === 'feriado';  // su duración no se configura
  const EST = { espera: '⏳ Espera que liberes la versión', programado: '📅 Programado', vivo: '🟢 Saliendo' };
  // Días como texto AAAA-MM-DD, con la fecha de Chile (la misma que usa la base).
  const hoy = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Santiago' });
  const mas = (d, n) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
  const linda = (d, o) => new Date(d + 'T12:00:00').toLocaleDateString('es-CL', o || { weekday: 'long', day: 'numeric', month: 'long' });
  const dm = (d) => linda(d, { day: 'numeric', month: 'short' });
  let tab = 'calendario';

  // ---------- Lo común: correr algo en varias apps, contar cuál falló y reintentar SOLO esas ----------
  async function enApps(apps, hacer) {
    return Promise.all(apps.map(async (a) => {
      if (!con(a)) return { a, error: 'sin conectar (Apps → 🔌 Conectar)' };
      try { return { a, ok: await hacer(a) }; } catch (x) { falla(x); return { a, error: nf(x) }; }
    }));
  }
  function resultado(titulo, res, hacer, texto, alTerminar) {
    const d = modal('<div id="avR"></div>');
    d.addEventListener('close', () => alTerminar && alTerminar(res));
    const pinta = () => {
      const mal = res.filter((r) => r.error).length;
      d.querySelector('#avR').innerHTML = '<h2 style="margin:0 0 4px">' + esc(titulo) + '</h2><p class="sub">Listo en ' + (res.length - mal) + ' de ' + res.length + ' app' + (res.length > 1 ? 's' : '') + '</p>' +
        res.map((r) => '<div class="av-fila"><span>' + (r.error ? '❌' : '✅') + '</span><span class="grow"><b>' + esc(corto(r.a)) + '</b><br><span class="sub">' + esc(r.error || (texto ? texto(r.ok) : 'Listo')) + '</span></span></div>').join('') +
        '<div class="btns">' + (mal ? '<button type="button" class="ghost" data-re>🔁 Reintentar ' + (mal > 1 ? 'las ' + mal : 'la que falló') + '</button>' : '') + '<button type="button" data-fin>Listo</button></div>';
      d.querySelector('[data-fin]').onclick = () => d.close();
      const b = d.querySelector('[data-re]');
      if (b) b.onclick = async () => {
        b.disabled = true; b.textContent = 'Reintentando…';
        const otra = await enApps(res.filter((r) => r.error).map((r) => r.a), hacer);
        res = res.map((r) => otra.find((o) => o.a.id === r.a.id) || r); pinta();
      };
    };
    pinta();
  }

  // ---------- Vista previa y 🧪 Probar solo conmigo ----------
  function previa(v, app, formato) {
    const N = global.CFX_ANUNCIOS;
    if (!N || !N.mostrar) return toast('Actualiza el Centro de Mando para ver la vista previa');
    document.querySelectorAll('.cfx-anuncio').forEach((x) => x.remove());
    document.querySelectorAll('dialog[open]').forEach((x) => { x.close(); });
    N.mostrar(Object.assign({ dueno: true }, v, { formato: formato || 'popup' }), { app: app ? corto(app) : '', ir: () => toast('Vista previa: en la app aquí se abre') });
  }
  async function probar(p, apps) {
    apps = (apps || []).filter(con); if (!apps.length) return toast('Primero conecta la app');
    const res = await enApps(apps, (a) => rpcA(a, 'cfx_aviso_probar', { p }));
    resultado('🧪 Probar solo conmigo', res, (a) => rpcA(a, 'cfx_aviso_probar', { p }), () => 'Abre la app con tu cuenta de administrador: te sale una vez.');
  }
  // ¿El link abre? '' = bien. Solo se revisa lo que se puede: https:// y rutas de la app; # es una pantalla de adentro.
  async function linkMalo(link, app) {
    link = String(link || '').trim(); if (!link || link[0] === '#') return '';
    if (!/^(https:\/\/|\/)/.test(link)) return 'El link debe partir con https://, / o #';
    let u; try { u = link[0] === '/' ? new URL(link, app ? app.web : location.origin).href : new URL(link).href; } catch (x) { return 'Ese link está mal escrito'; }
    const c = new AbortController(), t = setTimeout(() => c.abort(), 8000);
    try { await fetch(u, { mode: 'no-cors', cache: 'no-store', signal: c.signal }); return ''; } catch (x) { return 'Ese link no abre: ' + link; } finally { clearTimeout(t); }
  }
  const casillas = (sel, attr) => M().APPS.map((a) => '<label class="chip av-app"><input type="checkbox" ' + attr + '="' + a.id + '"' + (sel.includes(a.id) && con(a) ? ' checked' : '') + (con(a) ? '' : ' disabled') + '> ' + esc(corto(a)) + (con(a) ? '' : ' 🔌') + '</label>').join('');

  // ---------- 📅 Calendario ----------
  async function calendario(z, app) {
    z.innerHTML = '<p class="sub">Cargando…</p>';
    const res = await enApps(conectadas(), async (a) => { const [cfg, L] = await Promise.all([rpcA(a, 'cfx_avisos_admin'), rpcA(a, 'cfx_avisos_calendario')]); return { cfg, L }; });
    if (!z.isConnected) return;
    const bien = res.filter((r) => r.ok), T = bien.flatMap((r) => r.ok.L.map((x) => Object.assign({ a: r.a, cfg: r.ok.cfg }, x)));
    const pausadas = bien.filter((r) => r.ok.cfg.pausa);
    const esDia = (x, d) => !x.pausa && x.estado !== 'espera' && x.desde <= d && (!x.hasta || x.hasta >= d);
    // Chocan: en una app hay más avisos ese día que su máximo, o ese día parten dos módulos juntos.
    const choques = (d) => bien.filter((r) => !r.ok.cfg.pausa).map((r) => {
      const L = T.filter((x) => x.a === r.a && esDia(x, d)), nuevos = L.filter((x) => x.tipo === 'lanzamiento' && x.desde === d);
      return L.length > r.ok.cfg.max_dia ? corto(r.a) + ': ' + L.length + ' avisos y salen máximo ' + r.ok.cfg.max_dia + '. Van primero los más importantes.' : nuevos.length > 1 ? corto(r.a) + ': ' + nuevos.length + ' módulos nuevos parten el mismo día.' : '';
    }).filter(Boolean);
    const lunes = (d) => mas(d, -((new Date(d + 'T12:00:00Z').getUTCDay() + 6) % 7));
    let ini = lunes(hoy()), sel = hoy();
    const fila = (x) => { const i = T.indexOf(x); return '<button type="button" class="av-aviso" data-av="' + i + '"><span class="grow"><b>' + esc(x.titulo) + '</b><br><span class="sub">' + esc(corto(x.a)) + ' · ' + (TIPO[x.tipo] || x.tipo) + ' · ' +
      (x.pausa ? '⏸️ En pausa' : x.estado === 'espera' ? EST.espera : dm(x.desde) + (x.hasta ? ' al ' + dm(x.hasta) : ' · sin fecha de término')) + '</span></span><span aria-hidden="true">›</span></button>'; };
    const pintar = () => {
      const D = Array.from({ length: 35 }, (_, i) => mas(ini, i)), ch = choques(sel), L = T.filter((x) => esDia(x, sel)), sin = T.filter((x) => x.pausa || x.estado === 'espera');
      const pr = D.find((d) => d >= hoy() && choques(d).length);
      z.innerHTML = (pausadas.length ? '<div class="card"><p class="warn" style="margin:0">⏸️ En pausa: ' + pausadas.map((r) => esc(corto(r.a))).join(', ') + '. No sale ningún aviso ahí (los de pago sí).</p></div>' : '') +
        '<div class="card"><div class="fila"><button type="button" class="small ghost" data-mv="-35" aria-label="Semanas anteriores">‹</button><b class="grow" style="text-align:center">' + dm(D[0]) + ' – ' + dm(D[34]) + '</b><button type="button" class="small ghost" data-mv="35" aria-label="Semanas siguientes">›</button></div>' +
        '<div class="av-cal"><i>L</i><i>M</i><i>M</i><i>J</i><i>V</i><i>S</i><i>D</i>' + D.map((d) => { const n = T.filter((x) => esDia(x, d)).length, c = d >= hoy() && choques(d).length;
          return '<button type="button" data-d="' + d + '" class="' + (d === sel ? 'on' : '') + (d === hoy() ? ' hoy' : '') + (d < hoy() ? ' ayer' : '') + '" aria-label="' + esc(linda(d)) + ': ' + n + ' avisos' + (c ? ', chocan' : '') + '">' + +d.slice(8) + '<small>' + (c ? '⚠️' : '') + (n || '') + '</small></button>'; }).join('') + '</div>' +
        (pr && pr !== sel ? '<button type="button" class="small ghost" data-d="' + pr + '">⚠️ Chocan avisos el ' + esc(dm(pr)) + ' · ver</button>' : '') + '</div>' +
        '<h3 style="text-transform:capitalize">' + esc(linda(sel)) + '</h3>' + ch.map((t) => '<p class="warn">⚠️ ' + esc(t) + '</p>').join('') + (L.length ? L.map(fila).join('') : '<p class="sub">Ese día no sale nada.</p>') +
        (sin.length ? '<h3>En espera o en pausa</h3>' + sin.map(fila).join('') : '') +
        res.filter((r) => r.error).map((r) => '<p class="sub warn">⚠️ ' + esc(corto(r.a)) + ': ' + esc(r.error) + '</p>').join('') +
        (M().APPS.length > res.length ? '<p class="sub">🔌 Sin conectar: ' + M().APPS.filter((a) => !con(a)).map((a) => esc(corto(a))).join(', ') + '</p>' : '');
    };
    pintar();
    z.onclick = (ev) => {
      const b = ev.target.closest('[data-mv],[data-d],[data-av]'); if (!b) return;
      if (b.dataset.mv) { ini = mas(ini, +b.dataset.mv); pintar(); } else if (b.dataset.d) { sel = b.dataset.d; pintar(); }
      else fichaAviso(T[+b.dataset.av], () => calendario(z, app));
    };
  }
  // Un aviso: verlo, probarlo y cambiarle sus propios tiempos (vacío = los de su tipo o los generales).
  function fichaAviso(x, volver) {
    const r = ((x.cfg.avisos || {})[x.clave]) || {}, anun = x.tipo === 'anuncio' || x.tipo === 'novedad';
    const d = modal('<h2 style="margin:0 0 4px">' + esc(x.titulo) + '</h2><p class="sub">' + esc(corto(x.a)) + ' · ' + (TIPO[x.tipo] || x.tipo) + '<br>' + (EST[x.estado] || '') + ' · ' + dm(x.desde) + (x.hasta ? ' al ' + dm(x.hasta) : '') + ' · ' + esc(x.publico === 'duenos' ? 'Solo dueños' : x.publico === 'ambos' ? 'Dueños y clientes' : (PUB.find((p) => p[0] === x.publico) || [0, ''])[1]) + '</p>' +
      '<div class="av-btns"><button type="button" class="small ghost" data-f="ver">👁️ Como ventana</button><button type="button" class="small ghost" data-f="tar">👁️ Como tarjeta</button><button type="button" class="small ghost" data-f="prb">🧪 Probar solo conmigo</button></div>' +
      '<h3>⏱️ Solo para este aviso</h3><div class="dos">' + (anun || sinDias(x.tipo) ? '' : '<label>' + DIAS(x.tipo) + '<input id="avD" type="number" inputmode="numeric" min="1" max="60" placeholder="igual" value="' + (r.dias || '') + '"></label>') +
      '<label>Horas desde el aviso anterior<input id="avH" type="number" inputmode="numeric" min="0" max="72" placeholder="igual" value="' + (r.horas == null ? '' : +r.horas) + '"></label></div>' +
      '<label class="fila" style="gap:8px;min-height:40px"><input type="checkbox" id="avP" style="width:auto"' + (r.pausa ? ' checked' : '') + '> ⏸️ En pausa</label>' +
      (x.tipo === 'temporada' || x.tipo === 'feriado' ? '<p class="sub">Sus fechas, textos y descuento se cambian en 🎉 Temporadas.</p>' : '') + (x.tipo === 'proximo' || x.tipo === 'ultimo' ? '<p class="sub">Sigue solo a la fecha del lanzamiento: se cambia en 🧩 Módulos → 🚀 Lanzar.</p>' : '') + (anun ? '<p class="sub">Sus fechas se cambian en ' + (x.tipo === 'anuncio' ? '📣 Anuncios' : '✨ Novedades') + '.</p>' : '') +
      '<div class="btns"><button type="button" class="ghost" data-cerrar>Cerrar</button><button type="button" id="avG">Guardar</button></div>');
    d.onclick = async (ev) => {
      const b = ev.target.closest('[data-f],#avG'); if (!b) return;
      b.disabled = true;
      try {
        if (b.dataset.f === 'prb') { d.close(); return await probar({ clave: x.clave }, [x.a]); }
        if (b.dataset.f) return previa(await rpcA(x.a, 'cfx_aviso_ver', { p_clave: x.clave }), x.a, b.dataset.f === 'tar' ? 'tarjeta' : 'popup');
        const n = {}, D = d.querySelector('#avD'), H = d.querySelector('#avH');
        if (D && D.value !== '') n.dias = +D.value; if (H.value !== '') n.horas = +H.value; if (d.querySelector('#avP').checked) n.pausa = true;
        const L = Object.assign({}, (await rpcA(x.a, 'cfx_avisos_admin')).avisos); delete L[x.clave]; if (Object.keys(n).length) L[x.clave] = n;
        await rpcA(x.a, 'cfx_avisos_guardar', { p: { avisos: L } }); d.close(); toast('Guardado'); volver();
      } catch (e) { falla(e); toast(corto(x.a) + ': ' + nf(e)); } finally { b.disabled = false; }
    };
  }

  // ---------- ⏱️ Tiempos ----------
  const GEN = [['max_dia', 'Máximo al día', 0, 10], ['horas', 'Horas entre avisos', 0, 72], ['dias', 'Días por aviso', 1, 60], ['push_dia', 'Al teléfono, por día', 0, 3], ['desde', 'Desde las (hora)', 0, 23], ['hasta', 'Hasta las (hora)', 1, 24]];
  async function tiempos(z, app) {
    z.innerHTML = '<p class="sub">Cargando…</p>';
    const res = await enApps(conectadas(), (a) => rpcA(a, 'cfx_avisos_admin'));
    if (!z.isConnected) return;
    const mio = (res.find((r) => r.a.id === app.id) || {}).ok, bien = res.filter((r) => r.ok);
    const pausa = bien.length > 0 && bien.every((r) => r.ok.pausa);
    const c = mio || { max_dia: 3, horas: 4, dias: 7, push_dia: 1, desde: 9, hasta: 21, tipos: {} };
    z.innerHTML = '<div class="card"><button type="button" class="block' + (pausa ? '' : ' ghost') + '" id="avT">' + (pausa ? '▶️ Reanudar los avisos en todas' : '⏸️ Pausar todo') + '</button><p class="sub">Los avisos de pago llegan siempre, aunque esté en pausa.</p></div>' +
      '<div class="card"><h3 style="margin-top:0">Tiempos de ' + esc(corto(app)) + '</h3>' + (mio ? '' : '<p class="sub warn">⚠️ ' + esc(((res.find((r) => r.a.id === app.id) || {}).error) || 'sin conectar') + '</p>') +
      '<div class="av-num">' + GEN.map(([k, t, mi, ma]) => '<label>' + t + '<input type="number" inputmode="numeric" data-g="' + k + '" min="' + mi + '" max="' + ma + '" value="' + c[k] + '"></label>').join('') + '</div>' +
      '<details><summary><b>Por tipo de aviso</b> <span class="sub">vacío = igual que arriba</span></summary>' + Object.keys(TIPO).map((k) => { const t = (c.tipos || {})[k] || {};
        return '<div class="av-tipo"><b>' + TIPO[k] + '</b><div class="av-num">' + (sinDias(k) ? '' : '<label>' + (k === 'proximo' ? 'Días antes' : 'Días') + '<input type="number" inputmode="numeric" data-t="' + k + '.dias" min="1" max="60" placeholder="igual" value="' + (t.dias || '') + '"></label>') +
          '<label>Horas<input type="number" inputmode="numeric" data-t="' + k + '.horas" min="0" max="72" placeholder="igual" value="' + (t.horas == null ? '' : +t.horas) + '"></label></div>' +
          '<label class="fila" style="gap:8px;min-height:40px"><input type="checkbox" data-t="' + k + '.pausa" style="width:auto"' + (t.pausa ? ' checked' : '') + '> ⏸️ En pausa</label></div>'; }).join('') + '</details>' +
      '<p class="err" id="avE" role="alert"></p><div class="btns"><button type="button" class="ghost" id="avTodas">Guardar en todas</button><button type="button" id="avUna"' + (mio ? '' : ' disabled') + '>Guardar en ' + esc(corto(app)) + '</button></div></div>' +
      '<div class="card"><h3 style="margin-top:0">Cómo está cada app</h3>' + res.map((r) => '<div class="av-fila"><span>' + (r.error ? '⚠️' : r.ok.pausa ? '⏸️' : '🟢') + '</span><span class="grow"><b>' + esc(corto(r.a)) + '</b><br><span class="sub">' + esc(r.error || r.ok.max_dia + ' al día · cada ' + r.ok.horas + ' h · ' + r.ok.dias + ' días · ' + r.ok.desde + ' a ' + r.ok.hasta + ' h' + (r.ok.silenciados ? ' · 🔕 ' + r.ok.silenciados + ' las apagaron' : '')) + '</span></span></div>').join('') + '</div>';
    const leer = () => {
      const p = { tipos: JSON.parse(JSON.stringify(c.tipos || {})) }; let mal = '';
      z.querySelectorAll('[data-g]').forEach((i) => { const g = GEN.find((x) => x[0] === i.dataset.g), v = i.value === '' ? NaN : +i.value; if (!(Number.isInteger(v) && v >= g[2] && v <= g[3])) mal = mal || g[1] + ': de ' + g[2] + ' a ' + g[3]; p[g[0]] = v; });
      z.querySelectorAll('[data-t]').forEach((i) => { const [k, q] = i.dataset.t.split('.'), t = p.tipos[k] = p.tipos[k] || {}; if (q === 'pausa') { if (i.checked) t.pausa = true; else delete t.pausa; } else if (i.value === '') delete t[q]; else if (i.validity && !i.validity.valid) mal = mal || TIPO[k] + ': ' + q + ' fuera de rango'; else t[q] = +i.value; });
      Object.keys(p.tipos).forEach((k) => { if (!Object.keys(p.tipos[k]).length) delete p.tipos[k]; });
      if (!mal && p.desde >= p.hasta) mal = 'La hora de término debe ser después de la de inicio';
      z.querySelector('#avE').textContent = mal; return mal ? null : p;
    };
    const enTodas = async (titulo, p) => { const f = (a) => rpcA(a, 'cfx_avisos_guardar', { p }); resultado(titulo, await enApps(conectadas(), f), f, null, () => z.isConnected && tiempos(z, app)); };
    z.onclick = async (ev) => {
      const b = ev.target.closest('#avT,#avTodas,#avUna'); if (!b || b.disabled) return;
      if (b.id === 'avT') { if (!pausa && !(await confirmar('No sale ningún aviso de promoción ni novedad en ninguna app hasta que lo reanudes. Los de pago llegan igual.', '⏸️ Pausar todo'))) return; return enTodas(pausa ? '▶️ Avisos reanudados' : '⏸️ Avisos en pausa', { pausa: !pausa }); }
      const p = leer(); if (!p) return;
      if (b.id === 'avTodas') { if (await confirmar('Estos tiempos quedan iguales en las ' + conectadas().length + ' apps conectadas.', 'Guardar en todas')) enTodas('⏱️ Tiempos guardados', p); return; }
      b.disabled = true; try { await rpcA(app, 'cfx_avisos_guardar', { p }); toast('Guardado en ' + corto(app)); tiempos(z, app); } catch (x) { falla(x); b.disabled = false; z.querySelector('#avE').textContent = nf(x); }
    };
  }

  // ---------- ✨ Novedades: Josué marca cuáles valen un aviso; varias juntas = UN aviso ----------
  // Vienen sugeridas desde version.json → "novedades": [{ t, d, ico, link, publico }] de cada app, y puede escribir las suyas.
  const sugeridas = (a) => ((M().estado[a.id] || {}).novedades || []).filter((n) => n && n.t);
  function porAvisar(a, L) { const ya = new Set((L || []).flatMap((n) => (n.items || []).map((i) => String(i.t).toLowerCase()))); return sugeridas(a).filter((n) => !ya.has(String(n.t).slice(0, 60).trim().toLowerCase())); }
  async function novedades(z, app) {
    z.innerHTML = '<p class="sub">Cargando…</p>';
    const res = await enApps(conectadas(), (a) => rpcA(a, 'cfx_novedades_admin'));
    if (!z.isConnected) return;
    const T = res.filter((r) => r.ok).flatMap((r) => r.ok.map((n) => Object.assign({ a: r.a }, n))).sort((x, y) => (x.publicado ? 1 : 0) - (y.publicado ? 1 : 0) || String(y.publicado).localeCompare(String(x.publicado)));
    const S = res.filter((r) => r.ok).map((r) => ({ a: r.a, L: porAvisar(r.a, r.ok) })).filter((x) => x.L.length);
    z.innerHTML = '<div class="card"><p class="sub" style="margin-top:0">Avisa solo lo que vale la pena. Varias juntas salen en un solo aviso. Si la versión aún no se libera, espera y sale al liberarla (en vez del aviso de versión).</p><button type="button" data-n="">+ Avisar una novedad</button></div>' +
      (S.length ? '<h3>¿Valen un aviso?</h3>' + S.map((s) => '<div class="card"><b>' + esc(corto(s.a)) + '</b>' + s.L.map((n) => '<p class="sub">' + esc((n.ico || '✨') + ' ' + n.t) + (n.d ? ': ' + esc(n.d) : '') + '</p>').join('') + '<button type="button" class="small" data-n="' + s.a.id + '">✨ Elegir y avisar</button></div>').join('') : '') +
      (T.length ? '<h3>Avisos de novedades</h3>' + T.map((n, i) => '<div class="card"><b>' + (n.items || []).map((x) => esc((x.ico || '✨') + ' ' + x.t)).join('<br>') + '</b><p class="sub">' + esc(corto(n.a)) + ' · ' + (!n.publicado ? '⏳ Espera la v' + esc(n.version) : n.hasta < hoy() ? '⌛ Terminó' : (n.desde > hoy() ? '📅 Desde el ' + dm(n.desde) : '🟢 Saliendo') + ' hasta el ' + dm(n.hasta)) + ' · ' + esc((PUB.find((p) => p[0] === n.publico) || [0, ''])[1]) +
        (n.publicado ? '<br>👀 ' + n.vistas + ' la vieron · 👆 ' + n.clics + ' tocaron el botón' : '') + '</p><div class="av-btns"><button type="button" class="small ghost" data-ed="' + i + '">✏️ Editar</button><button type="button" class="small ghost" data-ver="' + i + '">👁️ Ver</button><button type="button" class="small ghost" data-prb="' + i + '">🧪 Probar solo conmigo</button><button type="button" class="small ghost" data-qui="' + i + '">🗑️ Quitar</button></div></div>').join('') : '') +
      res.filter((r) => r.error).map((r) => '<p class="sub warn">⚠️ ' + esc(corto(r.a)) + ': ' + esc(r.error) + '</p>').join('');
    const volver = () => z.isConnected && novedades(z, app);
    z.onclick = async (ev) => {
      const b = ev.target.closest('[data-n],[data-ed],[data-ver],[data-prb],[data-qui]'); if (!b) return;
      if (b.dataset.n !== undefined) { const s = S.find((x) => x.a.id === b.dataset.n); return editorNov(s ? { apps: [s.a.id], items: s.L.map((n) => Object.assign({ si: true }, n)), publico: s.L[0].publico } : { apps: con(app) ? [app.id] : [], items: [] }, volver); }
      const n = T[+(b.dataset.ed || b.dataset.ver || b.dataset.prb || b.dataset.qui)], v = { tipo: 'novedad', datos: { items: n.items } };
      if (b.dataset.ed) editorNov({ id: n.id, apps: [n.a.id], items: n.items.map((i) => Object.assign({ si: true }, i)), publico: n.publico, desde: n.desde, hasta: n.hasta, version: n.version, publicado: n.publicado }, volver);
      else if (b.dataset.ver) previa(v, n.a);
      else if (b.dataset.prb) probar(v, [n.a]);
      else if (await confirmar('¿Quitar este aviso de ' + corto(n.a) + '? Deja de salir.', 'Quitar')) { try { await rpcA(n.a, 'cfx_novedad_quitar', { p_id: n.id }); toast('Quitado'); volver(); } catch (x) { falla(x); toast(nf(x)); } }
    };
  }
  function editorNov(c, volver) {
    c = Object.assign({ publico: 'negocios', desde: hoy(), hasta: mas(hoy(), 6) }, c); if (!c.items.length) c.items.push({ si: true, t: '', d: '', ico: '✨', link: '' });
    const id = c.id || uid(), d = modal('<div id="nvE"></div>');
    // La versión publicada que aún no se libera: el aviso la espera y sale junto con ella.
    const espera = (a) => { const e = M().estado[a.id] || {}; return !c.publicado && e.pub && e.lib && A.versionMenor(String(e.lib), String(e.pub)) ? e.pub : ''; };
    const leer = () => {
      d.querySelectorAll('[data-i]').forEach((i) => { const [n, k] = i.dataset.i.split('.'); c.items[+n][k] = i.type === 'checkbox' ? i.checked : i.value.trim(); });
      c.desde = d.querySelector('#nvD').value; c.hasta = d.querySelector('#nvH').value; c.publico = d.querySelector('#nvP').value;
      if (!c.id) c.apps = [...d.querySelectorAll('[data-nvapp]')].filter((x) => x.checked).map((x) => x.dataset.nvapp);
    };
    const pintar = () => {
      d.querySelector('#nvE').innerHTML = '<h2 style="margin:0 0 6px">✨ ' + (c.id ? 'Editar novedad' : 'Avisar novedades') + '</h2>' +
        c.items.map((x, i) => '<div class="av-tipo"><div class="fila" style="gap:8px"><label class="fila grow" style="gap:8px;min-height:40px"><input type="checkbox" data-i="' + i + '.si" style="width:auto"' + (x.si ? ' checked' : '') + '> <b>Va en el aviso</b></label>' + (c.items.length > 1 ? '<button type="button" class="small ghost" data-qi="' + i + '" aria-label="Quitar novedad">🗑️</button>' : '') + '</div>' +
          '<div class="av-ico"><label>Ícono<input data-i="' + i + '.ico" maxlength="8" value="' + esc(x.ico || '✨') + '"></label><label>Nombre<input data-i="' + i + '.t" maxlength="60" value="' + esc(x.t || '') + '" placeholder="Ej: Buscar por foto"></label></div>' +
          '<label>Para qué sirve<input data-i="' + i + '.d" maxlength="140" value="' + esc(x.d || '') + '"></label><label>Dónde se prueba (opcional)<input data-i="' + i + '.link" maxlength="300" value="' + esc(x.link || '') + '" placeholder="#pantalla, /ruta o https://…"></label></div>').join('') +
        (c.items.length < 6 ? '<button type="button" class="small ghost" data-mi>+ Otra novedad</button>' : '') +
        '<label>Quién la ve<select id="nvP">' + PUB.map((o) => '<option value="' + o[0] + '"' + (o[0] === c.publico ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select></label>' +
        '<div class="dos"><label>Desde<input type="date" id="nvD" value="' + esc(c.desde) + '"></label><label>Hasta<input type="date" id="nvH" value="' + esc(c.hasta) + '"></label></div>' +
        (c.id ? '<p class="sub">En ' + esc(corto(porId(c.apps[0]))) + '</p>' : '<p class="sub" style="margin:8px 0 4px">En estas apps</p><div class="chips" style="flex-wrap:wrap">' + casillas(c.apps, 'data-nvapp') + '</div>') +
        '<p class="sub">Si la app tiene una versión sin liberar, el aviso sale cuando la liberes.</p><p class="err" id="nvM" role="alert"></p>' +
        '<div class="av-btns"><button type="button" class="small ghost" data-x="prb">🧪 Probar solo conmigo</button></div><div class="btns"><button type="button" class="ghost" data-x="no">Cancelar</button><button type="button" data-x="ok">' + (c.id ? 'Guardar' : '✨ Publicar') + '</button></div>';
    };
    pintar();
    d.onclick = async (ev) => {
      const b = ev.target.closest('[data-mi],[data-qi],[data-x]'); if (!b || b.disabled) return;
      if (b.dataset.x === 'no') return d.close();
      leer();
      if (b.dataset.mi !== undefined) { c.items.push({ si: true, t: '', d: '', ico: '✨', link: '' }); return pintar(); }
      if (b.dataset.qi) { c.items.splice(+b.dataset.qi, 1); return pintar(); }
      const err = (t) => { d.querySelector('#nvM').textContent = t; }, L = c.items.filter((x) => x.si).map((x) => ({ t: x.t, d: x.d || '', ico: x.ico || '✨', link: x.link || '' })), apps = c.apps.map(porId).filter(Boolean);
      err('');
      if (!L.length) return err('Marca al menos una novedad');
      if (L.some((x) => !x.t)) return err('Ponle nombre a cada novedad');
      if (!apps.length) return err('Elige al menos una app');
      if (!c.desde || !c.hasta) return err('Faltan las fechas');
      if (c.hasta < c.desde || c.hasta < hoy()) return err('La fecha de término ya pasó o es antes del inicio');
      const t0 = b.textContent; b.disabled = true; b.textContent = 'Revisando…';
      for (const x of L) for (const a of apps) { const m = await linkMalo(x.link, a); if (m) { b.disabled = false; b.textContent = t0; return err(x.t + ': ' + m); } }
      if (b.dataset.x === 'prb') { b.disabled = false; b.textContent = t0; return probar({ tipo: 'novedad', datos: { items: L } }, apps); }
      const f = (a) => rpcA(a, 'cfx_novedad_publicar', { p: { id, items: L, publico: c.publico, desde: c.desde, hasta: c.hasta, version: c.version || espera(a) } });
      const res = await enApps(apps, f);
      if (apps.length === 1 && res[0].error) { b.disabled = false; b.textContent = t0; return err(corto(apps[0]) + ': ' + res[0].error); }
      d.close(); resultado('✨ Novedades', res, f, (r) => r && r.espera ? '⏳ Sale cuando liberes la versión' : 'Publicada', volver);
    };
  }

  function css() {
    if (document.getElementById('av-css')) return;
    const st = document.createElement('style'); st.id = 'av-css';
    st.textContent = '.av-cal{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;margin:10px 0;text-align:center}.av-cal i{font-style:normal;font-size:12px;opacity:.7}' +
      '.av-cal button{min-height:46px;min-width:0;padding:4px 0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;background:var(--cfx-campo);color:var(--cfx-texto);border:1px solid transparent;border-radius:10px;box-shadow:none;font-size:14px;line-height:1.1}' +
      '.av-cal button small{font-size:11px;min-height:13px;white-space:nowrap}.av-cal .ayer{opacity:.5}.av-cal .hoy{border-color:var(--brand)}.av-cal button.on{background:var(--brand);color:var(--brand-ink,#fff)}' +
      '.av-aviso{display:flex;align-items:center;gap:8px;width:100%;text-align:left;min-height:48px;padding:10px 12px;margin:0 0 8px;background:var(--cfx-tarjeta);color:var(--cfx-texto);border:1px solid var(--line);border-radius:12px;box-shadow:none;font-weight:400;white-space:normal}.av-aviso .grow,.av-fila .grow{min-width:0;overflow-wrap:anywhere}' +
      '.av-fila{display:flex;gap:10px;align-items:flex-start;padding:8px 0;border-top:1px solid var(--line)}.av-btns{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}.av-btns button{min-height:40px}.av-num{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.av-tipo{border-top:1px solid var(--line);padding:10px 0;margin-top:8px}' +
      '.av-ico{display:grid;grid-template-columns:72px minmax(0,1fr);gap:8px}.av-app{min-height:40px}.av-app input{width:auto}';
    document.head.appendChild(st);
  }
  // o = { app: la elegida en Control, tab: cuál abrir, telefono(z): claves push (control.js) }
  async function render(el, o) {
    css(); if (o.tab) tab = o.tab;
    el.innerHTML = '<div class="chips" id="avTabs" style="flex-wrap:wrap">' + TABS.map(([k, t]) => '<button type="button" class="chip' + (k === tab ? ' on' : '') + '" data-tab="' + k + '">' + t + '</button>').join('') + '</div><div id="avZ"></div>';
    const abrir = () => {
      const v = el.querySelector('#avZ'), z = document.createElement('div'); v.replaceChildren(z);  // zona nueva: lo que venía cargando no pinta encima
      el.querySelectorAll('[data-tab]').forEach((b) => b.classList.toggle('on', b.dataset.tab === tab));
      if (tab === 'temporadas' || tab === 'resultados') {
        const k = tab === 'temporadas' ? 'render' : 'resultados'; z.innerHTML = '<p class="sub">Cargando…</p>';
        return global.CM_TRAER('temporadas').then(() => z.isConnected && global.TemporadasCM[k](z), (x) => { falla(x); z.innerHTML = '<p class="sub warn">' + esc(x.message) + '</p>'; });
      }
      return tab === 'anuncios' ? global.AnunciosCM.render(z) : tab === 'telefono' ? o.telefono(z) : ({ calendario, novedades, tiempos })[tab](z, o.app);
    };
    el.querySelector('#avTabs').onclick = (ev) => { const b = ev.target.closest('[data-tab]'); if (b) { tab = b.dataset.tab; abrir(); } };
    return abrir();
  }
  global.AvisosCM = { render, enApps, resultado, previa, probar, linkMalo, TIPO };
})(window);
