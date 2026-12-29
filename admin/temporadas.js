/* Centro de Mando · 🎉 Temporadas y 📊 Resultados (G235 parte 5). Se baja al abrir su pestaña en CM → Control → 🔔 Avisos.
   Las temporadas llegan listas para cada año (núcleo sql/temporadas_cal.sql) y NADA sale sin tu OK: Activar · Editar · Este año no.
   El descuento parte y termina solo por su fecha. Los descuentos parten apagados en cada app. Precios, topes y permisos los valida la base. */
(function (global) {
  'use strict';
  const A = global.App, { esc, toast, modal, confirmar } = A;
  const M = () => global.MisApps, AV = () => global.AvisosCM;
  const falla = (x) => { global.CFX_ERRORES && global.CFX_ERRORES.falla(x, 'temporadas'); };
  const corto = (a) => a.nombre.split(' · ')[0];
  const rpcA = (a, fn, args) => M().rpcDe(M().cliente(a), fn, args);
  const apps = () => M().APPS.filter((a) => !['cm', 'contenido'].includes(a.id) && (M().estado[a.id] || {}).conectado);
  const $ = (n) => '$' + Math.round(+n || 0).toLocaleString('es-CL');
  const dm = (d) => new Date(d + 'T12:00:00').toLocaleDateString('es-CL', { day: 'numeric', month: 'short' });
  const rango = (t) => dm(t.desde) + ' al ' + dm(t.hasta);
  const EST = { viva: '🟢 Saliendo', lista: '✅ Activada', pregunta: '❓ Espera tu OK', futura: '⚪ Sin activar', no: '🚫 Este año no' };
  const PUB = [['duenos', 'Dueños'], ['clientes', 'Clientes'], ['ambos', 'Dueños y clientes']];
  // Lo mismo que cobra la base (cfx_temporada_precio y cfx_con_cargo): el tope lo pone ella.
  const cuenta = (precio, pct, cargo) => { const p = Math.max(1, Math.round(precio * (100 - pct) / 100)); return { p, total: p + Math.ceil(p * cargo / 100 - 1e-9), normal: precio + Math.ceil(precio * cargo / 100 - 1e-9) }; };

  // ---------- 🎉 Temporadas ----------
  async function render(z) {
    z.innerHTML = '<p class="sub">Cargando…</p>';
    const res = await AV().enApps(apps(), (a) => rpcA(a, 'cfx_temporadas_admin'));
    if (!z.isConnected) return;
    const bien = res.filter((r) => r.ok), volver = () => z.isConnected && render(z);
    // La misma temporada en varias apps = una sola tarjeta.
    const G = {}; bien.forEach((r) => r.ok.lista.forEach((t) => { const k = t.clave + ':' + t.anio, g = G[k] = G[k] || { k, tipo: t.tipo, L: [] }; g.L.push({ a: r.a, d: r.ok, t }); }));
    const grupos = Object.values(G).sort((x, y) => x.L[0].t.desde.localeCompare(y.L[0].t.desde));
    const card = (g) => {
      const t = g.L[0].t, pide = g.L.some((x) => x.t.estado === 'pregunta'), todasNo = g.L.every((x) => x.t.estado === 'no');
      return '<div class="card"' + (pide ? ' style="border-color:var(--brand)"' : '') + '><b>' + esc(t.ico + ' ' + t.nombre) + '</b> <span class="sub">' + esc(rango(t)) + (t.pct ? ' · −' + t.pct + '%' : '') + (t.cambia ? ' · 📅 fecha por confirmar' : '') + '</span>' +
        (pide ? '<p class="warn" style="margin:6px 0 0">Viene ' + esc(t.nombre) + ', ¿la activo?</p>' : '') +
        g.L.map((x) => '<div class="av-fila"><span class="grow"><b>' + esc(corto(x.a)) + '</b><br><span class="sub">' + EST[x.t.estado] + (x.t.desde !== t.desde || x.t.hasta !== t.hasta || x.t.pct !== t.pct ? ' · ' + esc(rango(x.t)) + (x.t.pct ? ' · −' + x.t.pct + '%' : '') : '') + (x.t.activa || x.t.estado === 'viva' || x.t.estado === 'lista' ? (x.t.pct && !x.d.descuentos ? ' · 💤 sin descuento (apagados)' : '') : '') + '</span></span>' +
          (x.t.estado === 'viva' || x.t.estado === 'lista' ? '<button type="button" class="small ghost" data-t="apagar" data-g="' + esc(g.k) + '" data-a="' + x.a.id + '">⏹️ Apagar</button>' : '') + '</div>').join('') +
        '<div class="av-btns">' + (todasNo ? '<button type="button" class="small ghost" data-t="volver" data-g="' + esc(g.k) + '">↩️ Volver a ofrecerla</button>'
          : '<button type="button" class="small" data-t="editar" data-g="' + esc(g.k) + '">' + (g.L.every((x) => x.t.estado === 'viva' || x.t.estado === 'lista') ? '✏️ Editar' : '✅ Activar o editar') + '</button><button type="button" class="small ghost" data-t="no" data-g="' + esc(g.k) + '">Este año no</button>') + '</div></div>';
    };
    const T = grupos.filter((g) => g.tipo === 'temporada'), F = grupos.filter((g) => g.tipo === 'feriado');
    z.innerHTML = '<div class="card"><h3 style="margin-top:0">Descuentos de temporada</h3><p class="sub">Parten apagados. Antes de prenderlos haz una compra real chica con Mercado Pago: pagar, activar el pago automático y desactivarlo. Apagarlos no le quita el precio a quien ya lo tiene.</p>' +
      bien.map((r) => '<div class="av-fila"><span class="grow"><b>' + esc(corto(r.a)) + '</b><br><span class="sub">' + (r.ok.descuentos ? '🟢 Prendidos' : '💤 Apagados') + (r.ok.push ? '' : ' · 📲 falta actualizar para avisar al teléfono') + '</span></span><button type="button" class="small ghost" data-t="desc" data-a="' + r.a.id + '">' + (r.ok.descuentos ? 'Apagar' : 'Prender') + '</button>' +
        '<button type="button" class="small ghost" data-t="cuales" data-a="' + r.a.id + '" aria-label="Elegir temporadas de ' + esc(corto(r.a)) + '">⚙️</button></div>').join('') + (bien.length ? '' : '<p class="sub">Conecta una app en Apps → 🔌 Conectar.</p>') + '</div>' +
      (T.length ? '<p class="sub">Nada sale sin tu OK. Te aviso 10 días antes de cada una.</p>' + T.map(card).join('') : '') +
      (F.length ? '<details><summary><b>📅 Feriados</b> <span class="sub">informativos, sin venta</span></summary>' + F.map(card).join('') + '</details>' : '') +
      res.filter((r) => r.error).map((r) => '<p class="sub warn">⚠️ ' + esc(corto(r.a)) + ': ' + esc(r.error) + '</p>').join('');
    z.onclick = async (ev) => {
      const b = ev.target.closest('[data-t]'); if (!b || b.disabled) return;
      const q = b.dataset.t, g = G[b.dataset.g], r = bien.find((x) => x.a.id === b.dataset.a);
      if (q === 'editar') return editor(g, volver);
      if (q === 'cuales') return cuales(r, volver);
      if (q === 'desc') {
        if (!r.ok.descuentos && !(await confirmar('Primero haz una compra real chica en ' + corto(r.a) + ' con Mercado Pago: pagar, activar el pago automático y desactivarlo. ¿Ya la hiciste y salió bien?', 'Ya la hice, prender'))) return;
        if (r.ok.descuentos && !(await confirmar('Los avisos activados siguen saliendo, pero sin descuento. Quien ya compró mantiene su precio.', 'Apagar descuentos'))) return;
        return uno(b, () => rpcA(r.a, 'cfx_temporadas_config', { p: { descuentos: !r.ok.descuentos } }), volver);
      }
      if (q === 'apagar') { const x = g.L.find((y) => y.a.id === b.dataset.a); if (await confirmar('Deja de salir en ' + corto(x.a) + ' y nadie más toma su precio. Quien ya compró lo mantiene.', 'Apagar ' + x.t.nombre)) uno(b, () => rpcA(x.a, 'cfx_temporada_guardar', { p: { id: x.t.id, accion: 'apagar' } }), volver); return; }
      if (q === 'no' && !(await confirmar(g.L[0].t.nombre + ' no sale este año en ninguna app. Puedes volver a ofrecerla.', 'Este año no'))) return;
      enTodas(g.L[0].t.nombre, g.L, () => ({ accion: q }), volver);
    };
  }
  async function uno(b, hacer, volver) { b.disabled = true; try { await hacer(); toast('Guardado'); volver(); } catch (x) { falla(x); toast(x.message); b.disabled = false; } }
  async function enTodas(titulo, L, datos, volver) {
    const f = (a) => { const x = L.find((y) => y.a.id === a.id); return rpcA(a, 'cfx_temporada_guardar', { p: Object.assign({ id: x.t.id }, datos(x)) }); };
    AV().resultado(titulo, await AV().enApps(L.map((x) => x.a), f), f, (r) => (r && r.activa ? '✅ Activada' : 'Guardado'), volver);
  }
  // ⚙️ Qué temporadas le sirven a esta app.
  function cuales(r, volver) {
    const d = modal('<h2 style="margin:0 0 6px">Temporadas de ' + esc(corto(r.a)) + '</h2>' + r.ok.catalogo.map((c) => '<label class="fila" style="gap:8px;min-height:40px"><input type="checkbox" style="width:auto" value="' + c.clave + '"' + (r.ok.claves.includes(c.clave) ? ' checked' : '') + '> ' + esc(c.ico + ' ' + c.nombre) + '</label>').join('') +
      '<div class="btns"><button type="button" class="ghost" data-cerrar>Cancelar</button><button type="button" id="tpOk">Guardar</button></div>');
    d.querySelector('#tpOk').onclick = (ev) => uno(ev.target, () => rpcA(r.a, 'cfx_temporadas_config', { p: { claves: [...d.querySelectorAll('input:checked')].map((i) => i.value) } }), () => { d.close(); volver(); });
  }
  // Editor: lo común va a todas las apps marcadas; los módulos se eligen por app.
  function editor(g, volver) {
    const t0 = (g.L.find((x) => x.t.estado !== 'no') || g.L[0]).t, fer = g.tipo === 'feriado', c = { desde: t0.desde, hasta: t0.hasta, pct: t0.pct, publico: t0.publico, titulo: t0.titulo, texto: t0.texto, texto_cliente: t0.texto_cliente, ico: t0.ico };
    const S = {}; g.L.forEach((x) => { S[x.a.id] = { si: g.L.length === 1 || x.t.estado === 'viva' || x.t.estado === 'lista', items: x.t.items ? x.t.items.slice() : null }; });
    const d = modal('<div id="tpE"></div>'), marcadas = () => g.L.filter((x) => S[x.a.id].si);
    let abiertas = {};
    const modulos = (x) => {
      const L = x.d.modulos.filter((m) => !m.no), s = S[x.a.id], no = x.d.modulos.filter((m) => m.no);
      if (!L.length) return '<p class="sub">No hay módulos a la venta que puedan entrar.</p>';
      return '<details data-ab="' + x.a.id + '"' + (abiertas[x.a.id] ? ' open' : '') + '><summary><b>' + esc(corto(x.a)) + '</b> <span class="sub">' + (s.items ? s.items.length + ' módulo' + (s.items.length === 1 ? '' : 's') : 'todos los módulos') + '</span></summary>' +
        L.map((m) => { const q = cuenta(m.precio, c.pct, x.d.cargo); return '<label class="fila" style="gap:8px;min-height:44px;align-items:flex-start"><input type="checkbox" style="width:auto;margin-top:4px" data-it="' + x.a.id + '.' + m.clave + '"' + (!s.items || s.items.includes(m.clave) ? ' checked' : '') + '><span class="grow" style="min-width:0"><b>' + esc(m.nombre) + '</b><br><span class="sub">Paga ' + $(q.total) + ' (normal ' + $(q.normal) + ') · recibes ' + $(q.p) + ' por venta</span></span></label>'; }).join('') +
        (no.length ? '<p class="sub">No entran: ' + no.map((m) => esc(m.nombre + ' (' + m.no + ')')).join(', ') + '</p>' : '') + '<p class="sub">' + (x.d.cargo > 0 ? 'El cargo por pago online (' + String(x.d.cargo).replace('.', ',') + '%) es para cubrir la comisión de Mercado Pago.' : 'Falta restar la comisión de Mercado Pago: no cobras cargo por pago online.') + '</p></details>';
    };
    const leer = () => {
      ['desde', 'hasta', 'publico', 'titulo', 'texto', 'texto_cliente', 'ico'].forEach((k) => { const i = d.querySelector('[data-c="' + k + '"]'); if (i) c[k] = i.value.trim(); });
      const p = d.querySelector('#tpP'); if (p) c.pct = p.value ? +p.value : null;
      const f = d.querySelector('#tpF'); if (f) c.fecha_ok = f.checked;
      abiertas = {}; d.querySelectorAll('[data-ab]').forEach((x) => { if (x.open) abiertas[x.dataset.ab] = 1; });
      if (d.querySelector('[data-app]')) d.querySelectorAll('[data-app]').forEach((i) => { S[i.dataset.app].si = i.checked; });
      g.L.forEach((x) => { const L = [...d.querySelectorAll('[data-it^="' + x.a.id + '."]')]; if (L.length) { const on = L.filter((i) => i.checked).map((i) => i.dataset.it.slice(x.a.id.length + 1)); S[x.a.id].items = on.length === L.length ? null : on; } });
    };
    const pintar = () => {
      const m = marcadas(), apagados = c.pct && m.filter((x) => !x.d.descuentos);
      d.querySelector('#tpE').innerHTML = '<h2 style="margin:0 0 6px">' + esc(t0.ico + ' ' + t0.nombre + ' ' + t0.anio) + '</h2>' +
        (g.L.length > 1 ? '<p class="sub" style="margin:8px 0 4px">En estas apps</p><div class="chips" style="flex-wrap:wrap">' + g.L.map((x) => '<label class="chip av-app"><input type="checkbox" data-app="' + x.a.id + '"' + (S[x.a.id].si ? ' checked' : '') + '> ' + esc(corto(x.a)) + '</label>').join('') + '</div>' : '<p class="sub">En ' + esc(corto(g.L[0].a)) + '</p>') +
        '<div class="dos"><label>Desde<input type="date" data-c="desde" value="' + esc(c.desde) + '"></label><label>Hasta<input type="date" data-c="hasta" value="' + esc(c.hasta) + '"></label></div>' +
        (t0.cambia ? '<label class="fila" style="gap:8px;min-height:40px"><input type="checkbox" id="tpF" style="width:auto"' + (c.fecha_ok ? ' checked' : '') + '> Esta fecha cambia cada año: ya la revisé</label>' : '') +
        '<label>Quién la ve<select data-c="publico">' + PUB.map((o) => '<option value="' + o[0] + '"' + (o[0] === c.publico ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select></label>' +
        (fer ? '' : '<label>Descuento en módulos sueltos, pagando al mes<select id="tpP"><option value="">Sin descuento, solo el aviso</option>' + [5, 10, 15, 20, 25, 30].concat([5, 10, 15, 20, 25, 30].includes(c.pct) || !c.pct ? [] : [c.pct]).sort((x, y) => x - y).map((n) => '<option value="' + n + '"' + (n === c.pct ? ' selected' : '') + '>' + n + '%</option>').join('') + '</select></label>' +
          (c.pct ? '<p class="sub">Dura 3 pagos, o mientras siga el pago automático. No se suma con otros descuentos. Solo quien no pagó ese módulo en 90 días.</p>' + (m.length ? m.map(modulos).join('') : '<p class="sub">Marca una app para ver cuánto recibes por venta.</p>') +
            (apagados.length ? '<p class="warn">💤 Descuentos apagados en ' + apagados.map((x) => esc(corto(x.a))).join(', ') + ': el aviso sale sin descuento hasta que los prendas.</p>' : '') : '')) +
        '<div class="av-ico"><label>Ícono<input data-c="ico" maxlength="8" value="' + esc(c.ico) + '"></label><label>Título<input data-c="titulo" maxlength="60" value="' + esc(c.titulo) + '"></label></div>' +
        (c.publico !== 'clientes' ? '<label>Texto para dueños<textarea data-c="texto" rows="2" maxlength="200">' + esc(c.texto) + '</textarea></label>' : '') + (c.publico !== 'duenos' ? '<label>Texto para clientes<textarea data-c="texto_cliente" rows="2" maxlength="200">' + esc(c.texto_cliente) + '</textarea></label>' : '') +
        '<p class="err" id="tpM" role="alert"></p><div class="av-btns"><button type="button" class="small ghost" data-x="ver">👁️ Ver</button><button type="button" class="small ghost" data-x="prb">🧪 Probar solo conmigo</button><button type="button" class="small ghost" data-x="guardar">Guardar sin activar</button></div>' +
        '<div class="btns"><button type="button" class="ghost" data-x="cerrar">Cancelar</button><button type="button" data-x="activar">✅ Activar</button></div>';
    };
    pintar();
    d.addEventListener('change', (ev) => { if (ev.target.matches('#tpP,[data-app],[data-it],[data-c="publico"]')) { leer(); pintar(); } });
    // Lo que se ve ahora en pantalla (aunque no esté guardado), con los primeros módulos que entran.
    const vista = (x) => ({ tipo: g.tipo, dueno: true, datos: { id: x.t.id, nombre: x.t.nombre, ico: c.ico || t0.ico, color: x.t.color, hasta: c.hasta, titulo: c.titulo, texto: c.publico === 'clientes' ? c.texto_cliente : c.texto, tienda: !fer && c.publico !== 'clientes', pct: c.pct,
      ofertas: c.pct && x.d.descuentos && c.publico !== 'clientes' ? x.d.modulos.filter((m) => !m.no && (!S[x.a.id].items || S[x.a.id].items.includes(m.clave))).slice(0, 3).map((m) => { const q = cuenta(m.precio, c.pct, x.d.cargo); return { clave: m.clave, nombre: m.nombre, total: q.total, normal_total: q.normal }; }) : null } });
    d.onclick = async (ev) => {
      const b = ev.target.closest('[data-x]'); if (!b || b.disabled) return;
      const q = b.dataset.x, err = (t) => { d.querySelector('#tpM').textContent = t; };
      if (q === 'cerrar') return d.close();
      leer(); err('');
      const L = marcadas(); if (!L.length) return err('Marca al menos una app');
      if (!c.desde || !c.hasta) return err('Faltan las fechas');
      if (c.hasta < c.desde || c.hasta < L[0].d.hoy) return err('La fecha de término ya pasó o es antes del inicio');
      if (!c.titulo) return err('Escribe un título');
      const vacia = c.pct && L.find((x) => S[x.a.id].items && !S[x.a.id].items.length); if (vacia) return err(corto(vacia.a) + ': marca al menos un módulo');
      if (q === 'ver') return AV().previa(vista(L[0]), L[0].a);
      if (q === 'prb') { for (const x of L) await rpcA(x.a, 'cfx_aviso_probar', { p: vista(x) }).catch((e) => { falla(e); err(corto(x.a) + ': ' + e.message); }); if (!d.querySelector('#tpM').textContent) toast('Abre la app con tu cuenta de administrador: te sale una vez.'); return; }
      if (q === 'activar' && t0.cambia && !c.fecha_ok) return err('Revisa la fecha y marca que ya la revisaste');
      b.disabled = true;
      const base = Object.assign({}, c, { accion: q }); if (fer) delete base.pct;
      d.close();
      enTodas(t0.ico + ' ' + t0.nombre, L, (x) => Object.assign({}, base, fer ? {} : { items: S[x.a.id].items }), volver);
    };
  }

  // ---------- 📊 Resultados ----------
  let dias = 90;
  async function resultados(z) {
    z.innerHTML = '<p class="sub">Cargando…</p>';
    const res = await AV().enApps(M().APPS.filter((a) => (M().estado[a.id] || {}).conectado), (a) => rpcA(a, 'cfx_avisos_resultados', { p_dias: dias }));
    if (!z.isConnected) return;
    const T = res.filter((r) => r.ok).flatMap((r) => r.ok.map((x) => Object.assign({ a: r.a }, x))).sort((x, y) => (y.vendido || 0) - (x.vendido || 0) || y.vistos - x.vistos);
    const s = (k) => T.reduce((n, x) => n + (+x[k] || 0), 0), pc = (n, t) => t ? ' (' + Math.round(n * 100 / t) + '%)' : '';
    const dato = (t, v) => '<div><span class="sub">' + t + '</span><br><b>' + v + '</b></div>';
    z.innerHTML = '<div class="chips" style="flex-wrap:wrap">' + [[30, '30 días'], [90, '90 días'], [365, '1 año']].map(([n, t]) => '<button type="button" class="chip' + (n === dias ? ' on' : '') + '" data-dias="' + n + '">' + t + '</button>').join('') + '</div>' +
      '<div class="card"><div class="av-num">' + dato('💰 Vendido', $(s('vendido'))) + dato('🛒 Compras', s('compras')) + '</div><p class="sub" style="margin-bottom:0">De temporada: compras a su precio. De un módulo: negocios que lo pagaron hasta 30 días después de ver el aviso.</p></div>' +
      (T.length ? T.map((x) => '<div class="card"><b>' + esc(x.titulo) + '</b><p class="sub" style="margin:2px 0 8px">' + esc(corto(x.a)) + ' · ' + esc(AV().TIPO[x.tipo] || x.tipo) + '</p><div class="av-num">' + dato('👀 Lo vieron', x.vistos) + dato('👆 Tocaron', x.clics + pc(x.clics, x.vistos)) +
        (x.demos ? dato('▶️ Vieron la demo', x.demos) : '') + (x.push ? dato('📲 Al teléfono', x.push) : '') + (x.no_mas ? dato('🙅 No quieren verlo', x.no_mas) : '') +
        (x.compras != null ? dato('🛒 Compras', x.compras) + dato('💰 Vendido', $(x.vendido)) + dato('🔁 Pago automático', x.autos + ' de ' + x.compras) : '') + (x.terceros ? dato('Siguen tras el 3er pago', x.siguen + ' de ' + x.terceros) : '') + '</div></div>').join('') : '<p class="sub">Todavía no hay avisos vistos en este tiempo.</p>') +
      res.filter((r) => r.error).map((r) => '<p class="sub warn">⚠️ ' + esc(corto(r.a)) + ': ' + esc(r.error) + '</p>').join('');
    z.onclick = (ev) => { const b = ev.target.closest('[data-dias]'); if (b) { dias = +b.dataset.dias; resultados(z); } };
  }
  global.TemporadasCM = { render, resultados };
})(window);
