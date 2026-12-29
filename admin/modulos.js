/* Centro de Mando · G195 🧩 MÓDULOS COMERCIALES de cada app (vive en Control → 🧩 Módulos; REGLA G193: un solo lugar).
   ModulosCM.render(caja, { rpc, nombre, solo, ir, otras }) · ir(sección) = saltar a otra sección de Control · otras() = [{ id, nombre, rpc }] las otras apps conectadas (G230: lanzar en varias) · solo = 'cupones' pinta solo esa pestaña (G212: vive en Control → 🏷️ Cupones) · núcleo modulos.sql / modulos_venta.sql / modulos_extras.sql (cfx_modulos_cm y compañía).
   G230: 3 pestañas: 🧩 Módulos (buscador, 4 filtros con número y filas por categoría con interruptor; tocar = ficha) · 🚀 Lanzar · 💲 Precios. Lo demás en ⋯ Más: 📢 Ofertas · 🏷️ Cupones (lleva a
   Control → 🏷️ Cupones: REGLA G145, un solo lugar; los días de referido, en 🎁 Referidos) · 🎁 Regalar en lote · 🏪 Por negocio (derechos, historial) · 📊 Métricas · 🔀 Venta (prender / apagar). */
(function (global) {
  'use strict';
  const A = global.App, { esc, toast, modal, confirmar } = A;
  const $ = (n) => '$' + Math.round(Number(n) || 0).toLocaleString('es-CL');
  const dma = (f) => { if (!f) return ''; if (/^infinity$/i.test(f)) return 'para siempre'; const d = new Date(/^\d{4}-\d{2}-\d{2}$/.test(f) ? f + 'T12:00' : f); return d.toLocaleDateString('es-CL'); };
  const hoy = (n) => new Date(Date.now() - new Date().getTimezoneOffset() * 60000 + (n || 0) * 864e5).toISOString().slice(0, 10);
  const ORIG = { pago: '✅ pago', prueba: '🎁 prueba', regalo: '🎁 regalo', campana: '📢 oferta', cupon: '🏷️ cupón', transicion: '🔀 bienvenida', referido: '🤝 referido' };
  const SEG = [['todos', 'Todos'], ['free', 'Free'], ['premium', 'Premium'], ['nuevos', 'Nuevos'], ['elegidos', 'Elegidos (correos)']];
  const TABS = [['fichas', '🧩 Módulos'], ['lanzar', '🚀 Lanzar'], ['precios', '💲 Precios'], ['mas', '⋯ Más']];
  const MAS = [['ofertas', '📢', 'Ofertas', 'Descuento o meses gratis, con fecha'], ['cupones', '🏷️', 'Cupones', 'Códigos de descuento'], ['lote', '🎁', 'Regalar', 'A muchos negocios a la vez'],
    ['negocio', '🏪', 'Por negocio', 'Qué tiene cada uno: regalar, alargar o quitar'], ['metricas', '📊', 'Métricas', 'Ingresos, pruebas y bajas'], ['venta', '🔀', 'Venta', 'Prender o apagar el cobro de módulos']];
  const FIL = [['todos', 'Todos'], ['on', 'Prendidos'], ['off', 'Apagados'], ['lanz', 'En lanzamiento']];
  let tab = 'fichas', filtro = 'todos', busca = '';

  function render(el, o) {
    const rpc = o.rpc, nf = o.nf || ((x) => x.message);
    let D = null; busca = '';
    const nfab = (f) => ((D && D.lanzamientos && D.lanzamientos.notas) || {})[f.clave] || '';  // G210 parte 4: nota de fábrica (gancho de la app)
    const items = () => (D.fichas || []).map((f) => ({ id: f.clave, t: f.nombre, cat: 'Módulos' }))
      .concat(Object.entries((D.config || {}).packs || {}).map(([k, p]) => ({ id: k, t: p.nombre, cat: 'Packs' })));
    const nomItem = (k) => (items().find((x) => x.id === k) || {}).t || k;
    const cajon = (cont, sel, titulo) => global.CFX_CAJON ? global.CFX_CAJON.montar(cont, { titulo: titulo || 'Módulos y packs', ico: 'apps', items: items(), multi: true, elegidos: sel || [] })
      : (cont.innerHTML = '<p class="sub">Falta el cajón del núcleo.</p>', { elegidos: () => [] });
    async function cargar() {
      el.innerHTML = '<p class="sub">Cargando…</p>';
      try { D = await rpc('cfx_modulos_cm'); } catch (x) { el.innerHTML = '<p class="sub warn">' + esc(nf(x)) + '</p>'; return; }
      if (!(D.fichas || []).length) { el.innerHTML = '<p class="sub">' + esc(o.nombre || 'Esta app') + ' no tiene módulos (el CM y Cerebro no venden módulos).</p>'; return; }
      if (o.solo) { el.innerHTML = '<div id="mCuerpo"></div>'; ({ cupones })[o.solo](el.querySelector('#mCuerpo')); return; }  // G212: una pestaña suelta dentro de otra sección
      pintar();
    }
    function pintar() {
      const enMas = MAS.find((x) => x[0] === tab), av = (((D.lanzamientos || {}).metricas || {}).avisos || []).length;
      el.innerHTML = (D.on ? '' : '<div class="card"><div class="fila" style="gap:8px;align-items:center"><span class="grow"><b>⚪ La venta de módulos está apagada</b><br><span class="sub">Todos usan gratis lo prendido.</span></span>' +
        '<button type="button" class="small" data-t="venta">🔀 Prender</button></div></div>') +
        (D.registro ? '' : '<p class="sub warn">Esta base aún no tiene el registro de módulos: se actualiza sola en máx. 10 minutos.</p>') +
        '<div class="chips mm-tabs">' + TABS.map(([k, t]) => '<button type="button" class="chip' + (k === tab || (enMas && k === 'mas') ? ' on' : '') + '" data-t="' + k + '">' + t + (k === 'lanzar' && av ? ' <span class="cfx-num">📊 ' + av + '</span>' : '') + '</button>').join('') + '</div>' +
        (enMas ? '<div class="fila" style="gap:8px;align-items:center;margin:0 0 10px"><button type="button" class="small ghost" data-t="mas">‹ Más</button><b>' + enMas[1] + ' ' + enMas[2] + '</b></div>' : '') + '<div id="mCuerpo"></div>';
      const c = el.querySelector('#mCuerpo');
      ({ fichas, lanzar, precios, mas, ofertas, cupones, negocio, lote, metricas, venta })[tab](c);
    }
    // ⋯ Más: lo que no es de todos los días. 🏷️ Cupones vive en Control → 🏷️ Cupones (o.ir lleva ahí).
    function mas(c) {
      c.innerHTML = '<div class="card mm-lista"><div class="mm-elige">' + MAS.filter(([k]) => k !== 'cupones' || o.ir).map(([k, i, t, x]) => '<button type="button" class="mm-op" data-ir="' + k + '"><span class="mm-ico">' + i + '</span><span class="grow"><b>' + t + '</b><br><span class="sub">' + x + '</span></span><span class="sub">›</span></button>').join('') + '</div></div>';  // mm-elige: sin esto ayuda.js (separarBotones) pone las opciones de lado
      c.onclick = (ev) => { const b = ev.target.closest('[data-ir]'); if (!b) return; if (b.dataset.ir === 'cupones') return o.ir('cupones'); tab = b.dataset.ir; pintar(); };
    }
    el.onclick = async (ev) => {
      const t = ev.target.closest('[data-t]'); if (t && el.contains(t) && !t.closest('#mCuerpo')) { tab = t.dataset.t; W = null; pintar(); return; }
      if (ev.target.id === 'mVOff') {
        if (!(await confirmar('¿Apagar la venta de módulos? Todos vuelven a usar lo prendido gratis (los derechos quedan guardados).', 'Apagar'))) return;
        try { await rpc('cfx_venta_guardar', { p: { activo: false } }); toast('Venta apagada'); cargar(); } catch (x) { toast(nf(x)); }
      }
    };

    // ---------- 🧩 Módulos (G230: lista simple) ----------
    const hoyCl = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Santiago' });
    const vivo = (f) => !!f.prendido && f.estado !== 'espera' && !f.oculto;  // lo que el cliente ve hoy
    // Precio de lanzamiento que rige hoy (la base manda: f.lanz; base sin ese dato = se calcula aquí) o null.
    const lanz = (f) => { if ('lanz' in f) return f.lanz; const l = f.lanzamiento; return l && !(f.estado === 'espera' && f.lanzar_el) && l.precio >= 1 && l.precio < f.lista && (!l.hasta || l.hasta >= hoyCl()) ? l : null; };
    const en = { todos: () => true, on: vivo, off: (f) => !vivo(f), lanz: (f) => !!(vivo(f) && lanz(f)) || (f.estado === 'espera' && !!f.lanzar_el) };
    const partes = (f) => {  // [ícono, nombre sin el ícono]: el nombre casi siempre ya lo trae
      const n = String(f.nombre || f.clave).trim(), m = /^((?:\p{Extended_Pictographic}|\p{Regional_Indicator})[\p{Extended_Pictographic}\p{Emoji_Modifier}\p{Regional_Indicator}\uFE0F\u200D]*)\s*(\S.*)$/u.exec(n);
      return [String(f.icono || '').trim() || (m && m[1]) || '🧩', m ? m[2] : n];
    };
    const llano = (x) => String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const corta = (x, hora) => { const d = new Date(x), z = (n) => String(n).padStart(2, '0'); return z(d.getDate()) + '/' + z(d.getMonth() + 1) + (hora ? ' a las ' + z(d.getHours()) + ':' + z(d.getMinutes()) : ''); };
    function precioDe(f) {
      const l = lanz(f), n = $(f.lista) + '/mes';
      return f.gratis ? '🎁 gratis para todos' : l ? '<s>' + $(f.lista) + '</s> <b>' + $(l.precio) + '</b>/mes' + (l.hasta ? ' hasta el ' + corta(l.hasta + 'T12:00') : '') : n;
    }
    function filaDe(f) {
      const [i, n] = partes(f), v = vivo(f), tot = Object.values(f.origenes || {}).reduce((a, b) => a + b, 0);
      const pie = [precioDe(f), f.estado === 'espera' ? (f.lanzar_el ? '📅 se lanza el ' + corta(f.lanzar_el, true) : '⏳ en espera') : '', f.premium ? '⭐ Premium' : '', tot ? tot + ' lo tiene' + (tot > 1 ? 'n' : '') : ''].filter(Boolean).join(' · ');
      return '<div class="mm-fila" data-fila data-txt="' + esc(llano([f.nombre, f.clave, f.premium ? 'premium' : '', f.gratis ? 'gratis' : '', f.nuevo ? 'nuevo' : '', f.estado === 'espera' ? 'espera' : ''].join(' '))) + '">' +
        '<button type="button" class="mm-op" data-ficha="' + esc(f.clave) + '"><span class="mm-ico">' + esc(i) + '</span><span class="grow"><b>' + esc(n) + '</b><br><span class="sub">' + pie + '</span></span></button>' +
        (f.oculto ? '<button type="button" class="small ghost" data-oc="' + esc(f.clave) + '">👁️ Mostrar</button>'  // G216 🙈
          : '<button type="button" class="mm-sw" role="switch" aria-checked="' + v + '" aria-label="' + esc(n) + '" data-on="' + esc(f.clave) + '"></button>') + '</div>';
    }
    function fichas(c) {
      const V = (D.fichas || []).filter((f) => !f.oculto), OC = (D.fichas || []).filter((f) => f.oculto), L = V.filter(en[filtro]), est = {};
      if (!busca.trim()) c.querySelectorAll('[data-grupo]').forEach((g) => { est[g.dataset.grupo] = g.open; });  // lo que cerraste sigue cerrado al repintar
      const grupo = (t, LL, abierto) => '<details class="card mm-lista" data-grupo="' + esc(t) + '"' + (est[t] ?? abierto ? ' open' : '') + (abierto ? ' data-abre' : '') + '><summary><b>' + esc(t) + '</b> <span class="sub">· ' + LL.length + '</span></summary>' + LL.map(filaDe).join('') + '</details>';
      c.innerHTML = '<input id="mBus" type="search" placeholder="Buscar módulo…" aria-label="Buscar módulo" value="' + esc(busca) + '">' +
        '<div class="chips mm-fil">' + FIL.map(([k, t]) => '<button type="button" class="chip' + (k === filtro ? ' on' : '') + '" data-f="' + k + '">' + t + ' <span class="cfx-num">' + V.filter(en[k]).length + '</span></button>').join('') + '</div>' +
        catDe(L).map(([cat, LL]) => grupo(cat ? (cat.emoji || '') + ' ' + cat.nombre : (D.categorias || []).length ? 'Otros' : 'Módulos', LL, true)).join('') +
        '<p class="empty" id="mNada" hidden></p>' +
        (filtro === 'todos' && OC.length ? grupo('🙈 Ocultos en esta app', OC, false) : '') +
        ((D.categorias || []).some((x) => 'fabrica' in x) ? '<button type="button" class="small ghost" id="mCats">✏️ Nombres de las 3 categorías</button>' : '');  // G229 (base nueva)
      const cats = c.querySelector('#mCats'), bus = c.querySelector('#mBus'), nada = c.querySelector('#mNada');
      if (cats) cats.onclick = categorias;
      const buscar = () => {
        const q = llano(busca).trim(); let hay = 0;
        c.querySelectorAll('[data-grupo]').forEach((g) => {
          let n = 0; g.querySelectorAll('[data-fila]').forEach((x) => { x.hidden = !!q && !x.dataset.txt.includes(q); if (!x.hidden) n++; });
          g.hidden = !n; if (q) g.open = true; hay += n;
        });
        nada.hidden = hay > 0; nada.textContent = q ? 'Nada con «' + busca.trim() + '»' + (filtro === 'todos' ? '.' : ' en ' + FIL.find((x) => x[0] === filtro)[1] + '.') : 'Nada aquí por ahora.';
      };
      bus.oninput = () => { const antes = busca.trim(); busca = bus.value; buscar(); if (antes && !busca.trim()) c.querySelectorAll('[data-grupo]').forEach((g) => { g.open = 'abre' in g.dataset; }); };
      buscar();
      c.onclick = async (ev) => {
        const on = ev.target.closest('[data-on]');
        if (on) { const x = D.fichas.find((y) => y.clave === on.dataset.on); if (x && !on.disabled) { on.disabled = true; if (!(await cambiar(x)) && on.isConnected) on.disabled = false; } return; }
        const oc = ev.target.closest('[data-oc]');
        if (oc) { oc.disabled = true; if (!(await ocultar(D.fichas.find((y) => y.clave === oc.dataset.oc), false))) oc.disabled = false; return; }
        const f = ev.target.closest('[data-f]'); if (f) { filtro = f.dataset.f; fichas(c); return; }
        const k = ev.target.closest('[data-ficha]'); if (k) ficha(D.fichas.find((x) => x.clave === k.dataset.ficha));
      };
    }
    // Interruptor de un toque (G198 #12). Lo que está ⏳ en espera se prende lanzándolo (prender la ficha no lo saca de espera).
    async function cambiar(x) {
      const app = o.nombre || 'la app', esp = x.estado === 'espera';
      if (esp && conPrecio()) { empezar(x); return true; }  // con precio y fecha: los 3 pasos de 🚀 Lanzar
      if (esp && !(await confirmar('¿Lanzar ' + x.nombre + ' ahora en ' + app + '? Está en espera: al prenderlo lo ven todos los negocios y les sale el aviso.', '🚀 Lanzar'))) return false;
      if (!esp && x.prendido && !(await confirmar('¿Apagar ' + x.nombre + '? Deja de verse y venderse en ' + app + '. ' + (D.apagado_respeta ? 'Quien ya lo pagó lo sigue usando hasta que venza. ' : '') + 'Los datos y los derechos quedan guardados.', 'Apagar'))) return false;
      try {
        D = esp ? await rpc('cfx_modulo_lanzar', { p_clave: x.clave }) : await rpc('cfx_modulo_ficha_guardar', { p_clave: x.clave, p: { prendido: !x.prendido } });
        toast((esp ? '🚀 Lanzado: ' : x.prendido ? '⚪ Apagado: ' : '🟢 Prendido: ') + x.nombre);
        const c = el.querySelector('#mCuerpo'); if (c && tab === 'fichas') fichas(c); return true;
      } catch (er) { toast(nf(er)); return false; }
    }
    // G229 ✏️ Las 3 categorías: se les cambia el nombre (☰ Más de la app y Adquirir módulos). Mover un módulo = su ficha → 🗂️ Categoría.
    function categorias() {
      const d = modal('<h2>🗂️ Categorías</h2><p class="sub">Así se llaman en el menú de ' + esc(o.nombre || 'la app') + '. Vacío = el nombre de fábrica. Ajustes no cambia.</p>' +
        D.categorias.map((x) => '<label>' + esc((x.emoji || '') + ' ' + x.fabrica) + '<input data-cat-n="' + esc(x.k) + '" maxlength="24" placeholder="' + esc(x.fabrica) + '" value="' + esc(x.nombre === x.fabrica ? '' : x.nombre) + '"></label><p class="sub">' + esc(x.detalle) + '</p>').join('') +
        '<p class="err" id="cErr"></p><div class="btns"><button class="ghost" data-cerrar type="button">Cerrar</button><button type="button" id="cOk">💾 Guardar</button></div>');
      d.querySelector('#cOk').onclick = async () => {
        const p = {}; d.querySelectorAll('[data-cat-n]').forEach((x) => { p[x.dataset.catN] = x.value.trim(); });
        try { D = await rpc('cfx_modulos_categorias_guardar', { p }); d.close(); toast('💾 Categorías guardadas'); pintar(); } catch (x) { d.querySelector('#cErr').textContent = nf(x); }
      };
    }
    // G207: [[categoría, fichas]] en el orden de D.categorias (base sin categorías: un solo grupo sin título, como antes).
    function catDe(L) {
      const C = D.categorias || []; if (!C.length) return [[null, L]];
      const R = C.map((c) => [c, L.filter((f) => f.cat === c.k)]).filter((x) => x[1].length), sin = L.filter((f) => !C.some((c) => c.k === f.cat));
      return sin.length ? R.concat([[null, sin]]) : R;
    }
    // G216 🙈 Ocultar un módulo que no calza en esta app (nunca borra: quien ya lo tiene o lo usó lo sigue viendo) · 👁️ Mostrar lo devuelve tal como estaba.
    async function ocultar(f, si) {
      const app = o.nombre || 'esta app';
      if (!(await confirmar(si ? '¿Ocultar ' + f.nombre + ' en ' + app + '? Deja de verse en la tienda, el Más y los lanzamientos. Quien ya lo tiene o lo usó lo sigue viendo con sus datos.'
        : '¿Mostrar ' + f.nombre + ' en ' + app + '? Vuelve tal como estaba' + (f.prendido ? '' : ' (apagado: después lo prendes)') + '.', si ? '🙈 Ocultar' : '👁️ Mostrar'))) return false;
      try { D = await rpc('cfx_modulo_ocultar', { p_clave: f.clave, p_oculto: si }); toast((si ? '🙈 Oculto: ' : '👁️ A la vista: ') + f.nombre); pintar(); return true; }
      catch (x) { toast(nf(x)); return false; }
    }
    // Ficha: arriba lo de siempre (prendido, categoría, precio, Premium); lo demás plegado en ⚙️ Avanzado.
    function ficha(f) {
      const la = f.lanzamiento || {}, chk = (id, v, t) => '<label class="fila" style="gap:8px;align-items:center;margin:6px 0"><input type="checkbox" id="' + id + '"' + (v ? ' checked' : '') + ' style="width:auto"><span class="grow">' + t + '</span></label>';
      const or = f.origenes || {}, tot = Object.values(or).reduce((a, b) => a + b, 0), l = lanz(f), esp = f.estado === 'espera';
      const dato = (t) => '<p class="sub" style="margin:4px 0">' + t + '</p>';
      const d = modal('<h2>' + esc(f.nombre) + '</h2><p class="sub">' + esc(f.detalle || '') + '</p>' +
        (tot ? dato('👥 ' + tot + ' activo(s): ' + Object.entries(or).map(([k, n]) => esc(ORIG[k] || k) + ' ' + n).join(' · ')) : '') +
        (l ? dato('🚀 Precio de lanzamiento: <b>' + $(l.precio) + '</b>' + (l.hasta ? ' hasta el ' + dma(l.hasta) : '') + (l.primeros ? ' · ' + esc(String(l.primeros)) + ' primeros' : '') + '. Después, ' + $(f.lista) + '.') : '') +
        (f.precio_prox ? dato('📅 ' + $(f.precio_prox) + ' desde el ' + dma(f.precio_desde)) : '') + (f.nota ? dato('🔜 ' + esc(f.nota)) : '') + (nfab(f) ? dato('📝 ' + esc(nfab(f))) : '') +
        (esp ? dato((f.lanzar_el ? '📅 Se lanza el ' + esc(fh(f.lanzar_el)) : '⏳ En espera') + ': se prende al lanzarlo (🚀 Lanzar).') : chk('fOn', f.prendido, '<b>Prendido</b> (apagado: no se ve ni se vende)')) +
        ((D.categorias || []).length ? '<label>🗂️ Categoría en el menú de la app<select id="fCat">' + D.categorias.map((c) => '<option value="' + esc(c.k) + '"' + (c.k === f.cat ? ' selected' : '') + '>' +
          esc((c.emoji || '') + ' ' + c.nombre) + '</option>').join('') + '</select></label>' : '') +
        '<label>Precio al mes<input id="fPr" inputmode="numeric" placeholder="' + $(D.config.precio || 990) + ' (general)" value="' + (f.precio || '') + '"></label>' +
        chk('fPrem', f.premium, '⭐ Incluido en Premium') +
        '<details class="mm-av"><summary><b>⚙️ Avanzado</b></summary>' +
        '<label>Días de prueba<input id="fPd" inputmode="numeric" placeholder="' + (D.config.prueba_dias ?? 7) + ' (general)" value="' + (f.prueba_dias ?? '') + '"></label>' +
        chk('fPack', f.en_packs, '📦 Entra en el combo que trae todo (si lo vendes)') + chk('fRec', f.recomendado, '💡 Recomendado para todos (con rubros: solo a esos)') +
        chk('fGr', f.gratis_todos, '🎁 Gratis para todos') + '<label>…hasta el (vacío = sin fecha)<input id="fGrH" type="date" value="' + (f.gratis_hasta ? new Date(new Date(f.gratis_hasta) - 864e5).toISOString().slice(0, 10) : '') + '"></label>' +
        '<label>🧭 Rubros donde calza (coma; vacío = todos)<input id="fRub" placeholder="ej.: taller, ropa, barberia, estacionamiento" value="' + esc((f.rubros || []).join(', ')) + '"></label>' +
        '<h3>🚀 Precio de lanzamiento</h3><div class="stats" style="grid-template-columns:repeat(2,minmax(0,1fr))"><label>Precio<input id="fLp" inputmode="numeric" value="' + (la.precio || '') + '"></label>' +
        '<label>N primeros<input id="fLn" inputmode="numeric" value="' + (la.primeros || '') + '"></label></div><label>Hasta<input id="fLh" type="date" value="' + esc(la.hasta || '') + '"></label>' +
        '<h3>📅 Precio programado</h3><p class="sub">Avisa ' + (D.config.aviso_precio_dias || 7) + ' días antes a quien paga a mano. Con 🔁 renovación automática conservan su precio.</p>' +
        '<label>Precio nuevo<input id="fPp" inputmode="numeric" value="' + (f.precio_prox || '') + '"></label><label>Desde<input id="fPf" type="date" min="' + hoy(1) + '" value="' + esc(f.precio_desde || '') + '"></label>' +
        ('oculto' in f ? '<div class="btns"><button type="button" class="ghost" id="fOc">' + (f.oculto ? '👁️ Mostrar en esta app' : '🙈 Ocultar en esta app') + '</button></div>' : '') + '</details>' +
        '<p class="err" id="fErr"></p><div class="btns"><button class="ghost" data-cerrar type="button">Cerrar</button><button type="button" id="fOk">💾 Guardar</button></div>');
      const v = (id) => d.querySelector('#' + id).value.trim(), n = (id) => v(id) === '' ? null : Math.round(Number(v(id)));
      const bo = d.querySelector('#fOc'); if (bo) bo.onclick = async () => { if (await ocultar(f, !f.oculto)) d.close(); };
      d.querySelector('#fOk').onclick = async () => {
        const p = { precio: n('fPr'), prueba_dias: n('fPd'), premium: d.querySelector('#fPrem').checked, en_packs: d.querySelector('#fPack').checked,
          recomendado: d.querySelector('#fRec').checked, gratis_todos: d.querySelector('#fGr').checked, gratis_hasta: v('fGrH') || null,
          rubros: v('fRub').split(',').map((x) => x.trim()).filter(Boolean) };
        const on = d.querySelector('#fOn'); if (on) p.prendido = on.checked;
        // Lanzamiento y precio programado viajan solo si se tocaron: reenviarlos perdía el "antes" de lo programado (G230) y repetía el aviso de cambio de precio.
        if ([v('fLp'), v('fLh'), v('fLn')].join('|') !== [la.precio || '', la.hasta || '', la.primeros || ''].join('|')) p.lanzamiento = n('fLp') ? Object.assign(la.antes ? { antes: la.antes } : {}, { precio: n('fLp'), hasta: v('fLh') || '', primeros: v('fLn') || '' }) : null;
        if (v('fPp') + '|' + v('fPf') !== (f.precio_prox || '') + '|' + (f.precio_desde || '')) Object.assign(p, { precio_prox: n('fPp'), precio_desde: v('fPf') || null });
        if (d.querySelector('#fCat')) p.categoria = v('fCat');  // G207 (la de fábrica se guarda como vacía)
        try { D = await rpc('cfx_modulo_ficha_guardar', { p_clave: f.clave, p }); d.close(); toast('💾 ' + f.nombre + ' guardado'); pintar(); }
        catch (x) { d.querySelector('#fErr').textContent = nf(x); }
      };
    }

    // ---------- 🚀 Lanzar (G230: 3 pasos) ----------
    // 1) elegir (solo apagados o en espera) → 2) precio, hasta cuándo y categoría → 3) resumen: Lanzar ahora / Programar, también en otras apps (o.otras).
    // Debajo: En lanzamiento (días que quedan, ✕ cancelar lo programado, terminar el precio antes) · Ya lanzados · ⚙️ Más opciones (orden y 🧹 dejar los planes listos).
    const CLAS = { free: '🎁 Gratis para todos', premio: '⭐ Incluido en Premium', espera: '⏳ Apagado (lo lanzo yo)', igual: 'Dejar como está' };
    const hoyEs = (a) => a.gratis_todos && a.prendido && a.estado === 'activo' ? 'free' : a.estado === 'espera' ? 'espera' : a.premium && a.prendido ? 'premio' : a.prendido ? 'prendido' : 'apagado';
    const HOY = { free: '🎁 free', premio: '⭐ premio', espera: '⏳ en espera', prendido: '🟢 prendido (de pago)', apagado: '⚪ apagado' };
    const fh = (f) => f ? new Date(f).toLocaleString('es-CL', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';
    // El nombre de la ficha casi siempre ya trae su ícono: no se repite.
    const conIco = (f) => { const i = String(f.icono || '').trim(), n = String(f.nombre || '').trim(), s = (x) => x.replace(/\uFE0F/g, ''); return i && s(n).indexOf(s(i)) !== 0 ? i + ' ' + n : n; };
    const RED = 'class="small ghost cfx-redondo" style="--cfx-r:44px"';  // ↑ ↓: el mismo círculo
    const conPrecio = () => !!(D.lanzamientos || {}).con;                 // base con cfx_modulo_lanzar_con (sin ella: se lanza o programa sin precio, como antes)
    const programado = (f) => f.estado === 'espera' && !!f.lanzar_el && !f.oculto;
    const lanzable = (f) => !f.oculto && (conPrecio() && 'lanzable' in f ? f.lanzable : f.estado === 'espera');
    const diaCl = (x) => new Date(x).toLocaleDateString('en-CA', { timeZone: 'America/Santiago' });
    const masDias = (dia, n) => new Date(Date.parse(dia + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
    const normalDe = (f, dia) => f.precio_prox && f.precio_desde && f.precio_desde <= dia ? f.precio_prox : f.lista;  // el normal de ESE día, igual que la base
    const orden = (a, b) => (a.estado === 'espera' ? 0 : 1) - (b.estado === 'espera' ? 0 : 1) || (a.orden_lanzamiento ?? 999) - (b.orden_lanzamiento ?? 999) || (a.orden ?? 999) - (b.orden ?? 999);
    let W = null, buscaL = '', todosL = false, OT = null;  // W = lo que se está lanzando · OT = las otras apps ya leídas

    function empezar(f) {
      const la = programado(f) && f.lanzamiento || {}, d = f.lanzar_el ? new Date(f.lanzar_el) : null;
      W = { clave: f.clave, paso: 2, precio: la.precio || '', hasta: la.hasta && la.hasta >= hoyCl() ? la.hasta : masDias(hoyCl(), 7), cat: f.cat, prog: !!d, cuando: d, en: [], ver: false }; buscaL = ''; todosL = false;
      tab = 'lanzar'; pintar(); arriba();
    }
    const arriba = () => { const t = el.querySelector('.mm-tabs'); if (t && t.getBoundingClientRect().top < 0) t.scrollIntoView({ block: 'start' }); };

    function lanzar(c) {
      c.onclick = null;
      const f = W && (D.fichas || []).find((x) => x.clave === W.clave);
      if (W && W.res) return resultado(c);
      if (f && lanzable(f)) return (W.paso === 3 ? paso3 : paso2)(c, f);
      W = null; paso1(c);
    }
    const pasos = (n) => '<div class="mm-pasos" role="img" aria-label="Paso ' + n + ' de 3">' + ['Elegir', 'Precio', 'Lanzar'].map((t, i) => '<span class="' + (i + 1 === n ? 'on' : i + 1 < n ? 'ya' : '') + '"><i>' + (i + 1 < n ? '✓' : i + 1) + '</i>' + t + '</span>').join('') + '</div>';
    const cabeza = (f) => { const [i, n] = partes(f); return '<div class="mm-cab"><span class="mm-ico">' + esc(i) + '</span><span class="grow" style="min-width:0"><b>' + esc(n) + '</b>' + (f.detalle ? '<br><span class="sub">' + esc(f.detalle) + '</span>' : '') + '</span></div>'; };
    const catNom = (k) => { const x = (D.categorias || []).find((y) => y.k === k); return x ? (x.emoji || '') + ' ' + x.nombre : ''; };

    // Paso 1 · elegir, y debajo lo que ya está en marcha.
    function paso1(c) {
      const L = D.lanzamientos || {}, socio = !!global.CM_SOCIO, F = D.fichas || [], M5 = L.metricas || {}, sig = M5.siguiente, r = L.respaldo;
      const elegir = F.filter((f) => lanzable(f) && !programado(f)).sort(orden), esp = F.filter((f) => f.estado === 'espera' && !f.oculto).sort(orden);
      const prog = F.filter(programado).sort((a, b) => String(a.lanzar_el).localeCompare(String(b.lanzar_el))), marcha = F.filter((f) => vivo(f) && lanz(f));
      const ya = F.filter((f) => f.lanzado_at && vivo(f) && !lanz(f)).sort((a, b) => String(b.lanzado_at).localeCompare(String(a.lanzado_at)));
      const met = (f) => (M5.lista || []).find((m) => m.modulo === f.clave && m.vigente);
      const num = (m) => '👀 ' + m.vieron + ' vieron · 👉 ' + m.clics + ' tocaron · 💳 ' + m.compras_30 + ' compraron';
      const metLz = (m) => !m ? '' : '<details class="mm-met"><summary class="sub">' + num(m) + '</summary><p class="sub">En ' + m.dias + ' día(s): ' + m.vistas + ' vistas · 🚫 ' + m.no_mas + ' «no mostrar más» · 🎁 ' + m.pruebas_30 + ' probaron · compras: ' +
        m.compras_7 + ' en 7 días, ' + m.compras_30 + ' en 30' + (m.compras_popup ? ' (' + m.compras_popup + ' desde el aviso)' : '') + '</p></details>';
      const fila = (f, sub, bot, m) => { const [i, n] = partes(f); return '<div class="mm-lz" data-lz-fila="' + esc(f.clave) + '"><div style="display:flex;gap:12px;align-items:flex-start"><span class="mm-ico">' + esc(i) + '</span><span class="grow" style="min-width:0"><b>' + esc(n) + '</b><br><span class="sub">' + sub + '</span></span></div>' +
        metLz(m) + (socio || !bot ? '' : '<div class="mm-bots">' + bot + '</div>') + '</div>'; };
      const queda = (h) => { const n = Math.round((Date.parse(h) - Date.parse(hoyCl())) / 864e5); return n <= 0 ? '⏰ último día' : n === 1 ? 'queda 1 día' : 'quedan ' + n + ' días'; };
      const bt = (k, f, t) => '<button type="button" class="small ghost" data-' + k + '="' + esc(f.clave) + '">' + t + '</button>';
      c.innerHTML = (socio ? '<p class="sub">👀 Solo para mirar: los cambios los hace el administrador.</p>' : '') +
        (M5.avisos || []).map((m) => '<div class="card" style="border-left:4px solid var(--brand)"><b>📊 ' + esc(conIco(m)) + ': así le fue</b><p class="sub" style="margin:6px 0 0">' + num(m) + '</p>' + (socio ? '' :
          '<div class="btns">' + (sig ? '<button type="button" class="small" data-el="' + esc(sig.clave) + '">🚀 Lanzar ' + esc(partes(sig)[1]) + '</button>' : '') + '<button type="button" class="small ghost" data-rv="' + esc(String(m.id)) + '">✓ Visto</button></div>') + '</div>').join('') +
        // Con la venta apagada lo lanzado no se vende por separado: se dice aquí, donde se lanza.
        (D.on ? '' : '<div class="card" style="border-left:4px solid var(--brand)"><b>🔓 La venta de módulos está apagada</b><p class="sub" style="margin:6px 0 0">Lo que lanzas no se compra por separado. Para que salga con candado y precio, préndela en ⋯ Más → 🔀 Venta.</p></div>') +
        (socio ? '' : '<div class="card">' + pasos(1) + '<h3 style="margin:0 0 8px">¿Qué módulo lanzas?</h3>' + (conPrecio() ? '' : '<p class="sub warn">Para ponerle precio de lanzamiento, ⬆️ actualiza la base de esta app.</p>') +
          (elegir.length > 8 ? '<input id="lzBus" type="search" placeholder="Buscar módulo apagado…" aria-label="Buscar módulo apagado" value="' + esc(buscaL) + '">' : '') + '<div id="lzL" class="mm-elige"></div></div>') +
        '<div class="card"><h3 style="margin-top:0">📣 En lanzamiento · ' + (prog.length + marcha.length) + '</h3>' +
        (prog.map((f) => { const la = f.lanzamiento; return fila(f, '📅 Se lanza el <b>' + corta(f.lanzar_el, true) + '</b>' + (la && la.precio ? '<br><s>' + $(normalDe(f, diaCl(f.lanzar_el))) + '</s> <b>' + $(la.precio) + '</b>/mes' + (la.hasta ? ' hasta el ' + corta(la.hasta + 'T12:00') : '') : '<br>A su precio normal') + (f.anuncio && !f.anuncio.retirado ? '<br>🔜 Ya se anuncia' + (f.anuncio.precio ? ': no puede salir a más de ' + $(f.anuncio.precio) : '') : '') + (f.avisame ? '<br>🔔 ' + f.avisame + (f.avisame > 1 ? ' pidieron' : ' pidió') + ' que le' + (f.avisame > 1 ? 's' : '') + ' avises' : ''), bt('el', f, '✏️ Cambiar') + bt('px', f, '✕ Cancelar')); }).join('') +
          marcha.map((f) => { const l = lanz(f); return fila(f, '<s>' + $(f.lista) + '</s> <b>' + $(l.precio) + '</b>/mes' + (l.hasta ? ' hasta el ' + corta(l.hasta + 'T12:00') + ' · <b>' + queda(l.hasta) + '</b>' : '') + (l.primeros ? ' · ' + esc(String(l.primeros)) + ' primeros' : ''), bt('fin', f, '⏹️ Terminar el precio'), met(f)); }).join('') ||
          '<p class="empty">Nada en lanzamiento ahora.</p>') + '</div>' +
        (ya.length ? '<details class="card mm-lista"><summary><b>✅ Ya lanzados</b> <span class="sub">· ' + ya.length + '</span></summary>' + ya.map((f) => fila(f, precioDe(f) + ' · lanzado el ' + corta(f.lanzado_at), bt('ve', f, '↩️ A espera'), met(f))).join('') + '</details>' : '') +
        (socio ? '' : '<details class="card mm-lista" id="lzMas"><summary><b>⚙️ Más opciones</b></summary>' +
          (esp.length > 1 ? '<h3>↕️ Orden de los que están en espera</h3><p class="sub">El primero es el que te sugiero lanzar después.</p>' + esp.map((f, i) => '<div class="mm-fila"><span class="cfx-num" style="flex:none">' + (i + 1) + '</span><span class="grow" style="min-width:0;padding:10px 0"><b>' + esc(partes(f)[1]) + '</b>' + (nfab(f) ? '<br><span class="sub">📝 ' + esc(nfab(f)) + '</span>' : '') + '</span>' +
            '<button type="button" ' + RED + ' data-up="' + i + '"' + (i ? '' : ' disabled') + ' aria-label="Subir">↑</button><button type="button" ' + RED + ' data-dn="' + i + '"' + (i < esp.length - 1 ? '' : ' disabled') + ' aria-label="Bajar">↓</button></div>').join('') : '') +
          '<h3>🧹 Dejar los planes listos</h3><p class="sub">Gratis solo lo básico; el resto queda ⏳ apagado y lo lanzas uno a uno. 🛡️ Quien ya usa algo lo conserva. Nada cambia hasta que confirmas, y se puede deshacer.</p>' +
          (L.gancho === false ? '<p class="sub warn">Esta base aún no trae su clasificación de fábrica: ⬆️ actualiza la base.</p>' : '') +
          '<div class="btns"><button type="button" class="ghost" id="lzVer">👀 Vista previa</button>' + (r ? '<button type="button" class="ghost" id="lzUndo">↩️ Deshacer el último (' + esc(fh(r.creado)) + ' · ' + r.cambios + ')</button>' : '') + '</div><div id="lzPrev"></div></details>');
      const caja = c.querySelector('#lzL'), bus = c.querySelector('#lzBus');
      const lista = () => {
        const q = llano(buscaL).trim(), LL = elegir.filter((f) => !q || llano(f.nombre + ' ' + f.clave).includes(q)), ve = q || todosL ? LL : LL.slice(0, 8);
        caja.innerHTML = ve.map((f) => { const [i, n] = partes(f), s = [f.estado === 'espera' ? '⏳ en espera' : '', f.gratis ? '🎁 gratis para todos' : $(f.lista) + '/mes', catNom(f.cat)].filter(Boolean).join(' · ');
          return '<button type="button" class="mm-op" data-el="' + esc(f.clave) + '"><span class="mm-ico">' + esc(i) + '</span><span class="grow" style="min-width:0"><b>' + esc(n) + '</b><br><span class="sub">' + esc(s) + (nfab(f) ? '<br>📝 ' + esc(nfab(f)) : '') + '</span></span><span class="sub">›</span></button>'; }).join('') +
          (LL.length ? '' : '<p class="empty">' + (q ? 'Nada apagado con «' + esc(buscaL.trim()) + '».' : '🎉 No queda nada apagado: ya está todo lanzado.') + '</p>') +
          (ve.length < LL.length ? '<button type="button" class="small ghost block" id="lzTodos">Ver los ' + LL.length + '</button>' : '');
      };
      if (caja) lista();
      if (bus) bus.oninput = () => { buscaL = bus.value; lista(); };
      const hacer = async (b, fn, args, msg) => { b.disabled = true; try { D = await rpc(fn, args); toast(msg); pintar(); } catch (x) { b.disabled = false; toast(nf(x)); } };
      c.onclick = async (ev) => {
        const b = ev.target.closest('button'); if (!b || b.disabled || socio) return;
        if (b.id === 'lzTodos') { todosL = true; return lista(); }
        if (b.id === 'lzVer') return vista(c.querySelector('#lzPrev'));
        if (b.id === 'lzUndo') { if (await confirmar('¿Deshacer el último 🧹? Las ' + r.cambios + ' fichas vuelven a como estaban.', '↩️ Deshacer')) hacer(b, 'cfx_modulos_plan_deshacer', {}, '↩️ Deshecho'); return; }
        if (b.dataset.rv) return hacer(b, 'cfx_lanzamiento_revisado', { p_id: +b.dataset.rv }, '✓ Visto');
        if (b.dataset.up || b.dataset.dn) {
          const i = +(b.dataset.up || b.dataset.dn), j = b.dataset.up ? i - 1 : i + 1, ks = esp.map((f) => f.clave);
          [ks[i], ks[j]] = [ks[j], ks[i]]; await hacer(b, 'cfx_modulos_orden', { p_claves: ks }, '↕️ Orden guardado');
          const m = el.querySelector('#lzMas'); if (m) m.open = true; return;
        }
        const f = F.find((x) => x.clave === (b.dataset.el || b.dataset.px || b.dataset.fin || b.dataset.ve)); if (!f) return;
        if (b.dataset.el) return empezar(f);
        if (b.dataset.px) { if (await confirmar('¿Cancelar el lanzamiento de ' + f.nombre + '? Queda como estaba antes, sin lanzarse.', '✕ Cancelar lanzamiento')) hacer(b, 'cfx_modulo_programar', { p_clave: f.clave, p_cuando: null }, '✕ Lanzamiento cancelado'); return; }
        if (b.dataset.fin) { if (await confirmar('¿Terminar ahora el precio de lanzamiento de ' + f.nombre + '? Vuelve a ' + $(f.lista) + '/mes y sigue prendido. Quien ya lo compró a ' + $(lanz(f).precio) + ' lo conserva mientras pague a tiempo.', '⏹️ Terminar')) hacer(b, 'cfx_modulo_ficha_guardar', { p_clave: f.clave, p: { lanzamiento: null } }, '⏹️ ' + f.nombre + ' volvió a ' + $(f.lista)); return; }
        if (b.dataset.ve && await confirmar('¿Volver ' + f.nombre + ' a espera? Quien ya lo tiene o lo usó lo sigue viendo.', '↩️ A espera')) hacer(b, 'cfx_modulo_a_espera', { p_clave: f.clave }, '↩️ ' + f.nombre + ' en espera');
      };
    }

    // Paso 2 · precio de lanzamiento, hasta cuándo y en qué categoría entra.
    const sinPrecio = (f) => !conPrecio() || !!f.gratis;
    function paso2(c, f) {
      const n = normalDe(f, hoyCl()), sp = sinPrecio(f), CH = [[7, '7 días'], [15, '15 días'], [30, '30 días']];
      c.innerHTML = '<div class="card">' + pasos(2) + cabeza(f) +
        (sp ? '<p class="sub">' + (f.gratis ? '🎁 Está gratis para todos: se lanza sin precio. Para cobrarlo, quítale «Gratis para todos» en su ficha.' : 'Se lanza a su precio normal, ' + $(n) + '/mes. Para ponerle precio de lanzamiento, ⬆️ actualiza la base.') + '</p>' :
          '<label>Precio de lanzamiento al mes<input id="lzP" inputmode="numeric" autocomplete="off" placeholder="Menos de ' + $(n) + '" value="' + esc(String(W.precio)) + '"></label><p class="mm-precio" id="lzV" aria-live="polite"></p>' +
          '<label>Hasta qué día<input id="lzH" type="date" min="' + hoyCl() + '" value="' + esc(W.hasta) + '"></label><div class="chips mm-fil" style="margin-top:6px">' + CH.map(([d, t]) => '<button type="button" class="chip" data-d="' + d + '">' + t + '</button>').join('') + '</div>' +
          '<p class="sub">Después vuelve solo a ' + $(n) + ' y sigue prendido.</p>' +
          ((D.categorias || []).length ? '<label>🗂️ Entra solo en<select id="lzC">' + D.categorias.map((x) => '<option value="' + esc(x.k) + '"' + (x.k === W.cat ? ' selected' : '') + '>' + esc(catNom(x.k)) + '</option>').join('') + '</select></label>' : '')) +
        '<p class="err" id="lzE" role="alert"></p><div class="btns"><button type="button" class="ghost" id="lzB">‹ Volver</button><button type="button" id="lzS">Siguiente ›</button></div></div>';
      const g = (id) => c.querySelector('#' + id), P = g('lzP'), H = g('lzH'), num = () => Number(P.value.replace(/\D/g, '')) || 0;
      const mira = () => {
        if (!P) return; const p = num(); W.precio = p || ''; W.hasta = H.value;
        g('lzV').innerHTML = '<s>' + $(n) + '</s> ' + (p >= 1 && p < n ? '<b>' + $(p) + '</b><span class="sub">/mes · −' + Math.round((1 - p / n) * 100) + ' %</span>' : '<span class="sub">normal al mes</span>');
        c.querySelectorAll('[data-d]').forEach((b) => b.classList.toggle('on', masDias(hoyCl(), +b.dataset.d) === H.value));
      };
      if (P) { P.oninput = H.oninput = () => { g('lzE').textContent = ''; mira(); }; mira(); }
      if (g('lzC')) g('lzC').onchange = () => { W.cat = g('lzC').value; };
      c.onclick = (ev) => {
        const b = ev.target.closest('button'); if (!b) return;
        if (b.dataset.d) { H.value = masDias(hoyCl(), +b.dataset.d); g('lzE').textContent = ''; return mira(); }
        if (b.id === 'lzB') { W = null; lanzar(c); return arriba(); }
        if (b.id !== 'lzS') return;
        if (P) {
          const p = num(), er = n < 2 ? 'Primero ponle su precio normal en 💲 Precios' : !p ? 'Escribe el precio de lanzamiento' : p >= n ? 'Tiene que ser menos que el normal (' + $(n) + ')' : !H.value ? 'Elige hasta qué día dura' : H.value < hoyCl() ? 'Ese día ya pasó' : '';
          if (er) { g('lzE').textContent = er; return; }
        }
        W.paso = 3; lanzar(c); arriba();
      };
    }

    // Las otras apps conectadas: qué tan listo está este módulo en cada una (se leen una vez, al pedirlo).
    async function leerOtras() {
      OT = await Promise.all(o.otras().map(async (a) => { try { return { a, D: await a.rpc('cfx_modulos_cm') }; } catch (x) { return { a, error: nf(x) }; } }));
    }
    function puede(x) {  // '' = se puede lanzar ahí; si no, por qué no
      if (x.error) return 'no responde';
      const f = (x.D.fichas || []).find((y) => y.clave === W.clave);
      if (!f) return 'no tiene este módulo';
      if (!(x.D.lanzamientos || {}).con) return 'falta actualizar su base';
      if (f.oculto) return 'está oculto ahí';
      if (!f.lanzable) return 'ya está prendido';
      if (f.gratis) return 'ahí es gratis para todos';
      const n = normalDe(f, W.prog && W.cuando ? diaCl(W.cuando) : hoyCl());
      return W.precio < n ? '' : 'ahí cuesta ' + $(n);
    }

    // Paso 3 · resumen y lanzar (ahora o programado; en esta app o en varias).
    function paso3(c, f) {
      const sp = sinPrecio(f), app = o.nombre || 'esta app', puedeProg = !sp || f.estado === 'espera', otras = !sp && o.otras ? o.otras() : [], dato = (i, t) => '<div class="mm-dato"><span class="mm-ico">' + i + '</span><span class="grow" style="min-width:0">' + t + '</span></div>';
      const loc = (d) => new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
      if (!puedeProg) W.prog = false;
      if (!W.cuando || W.cuando < new Date()) { const d = new Date(Date.now() + 864e5); d.setHours(10, 0, 0, 0); W.cuando = d; }
      const pinta = () => {
        const n = normalDe(f, W.prog ? diaCl(W.cuando) : hoyCl());
        c.innerHTML = '<div class="card">' + pasos(3) + cabeza(f) +
          (sp ? dato('💲', f.gratis ? '🎁 Gratis para todos' : $(n) + '/mes (precio normal)') : dato('💲', '<s>' + $(n) + '</s> <b>' + $(W.precio) + '</b>/mes hasta el <b>' + corta(W.hasta + 'T12:00') + '</b>') + dato('↩️', 'Después, ' + $(n) + '/mes. Quien lo compró a ' + $(W.precio) + ' lo conserva mientras pague a tiempo.')) +
          (catNom(W.cat) ? dato('🗂️', 'Entra en <b>' + esc(catNom(W.cat)) + '</b>') : '') + dato('🔔', 'Se prende solo y sale el aviso a los negocios que no lo tienen.') +
          (puedeProg ? '<div class="chips mm-fil"><button type="button" class="chip' + (W.prog ? '' : ' on') + '" data-pr="0">🚀 Ahora</button><button type="button" class="chip' + (W.prog ? ' on' : '') + '" data-pr="1">📅 Programar</button></div>' : '') +
          (W.prog ? '<label>Día y hora<input id="lzF" type="datetime-local" min="' + loc(new Date()) + '"' + (sp ? '' : ' max="' + esc(W.hasta) + 'T23:59"') + ' value="' + loc(W.cuando) + '"></label><p class="sub">Se lanza solo a esa hora (máx. 10 min después).' + ('avisame' in f ? ' Unos días antes sale como 🔜 Próximamente; desde ahí el precio no puede subir. Los días se cambian en 🔔 Avisos → Tiempos.' : '') + '</p>' : '') +
          (otras.length ? (W.ver ? '<h3>¿Dónde se lanza?</h3><div id="lzA"><label class="mm-app"><input type="checkbox" checked disabled><span class="grow">' + esc(app) + '</span></label>' + (OT ? OT.map((x) => { const no = puede(x); return '<label class="mm-app"><input type="checkbox" data-app="' + esc(x.a.id) + '"' + (no ? ' disabled' : W.en.includes(x.a.id) ? ' checked' : '') + '><span class="grow">' + esc(x.a.nombre) + (no ? '<br><span class="sub">' + esc(no) + '</span>' : '') + '</span></label>'; }).join('') : '<p class="sub">Mirando las otras apps…</p>') + '</div>'
            : '<button type="button" class="small ghost block" id="lzO">➕ Lanzarlo también en otras apps</button>') : '') +
          '<p class="err" id="lzE" role="alert"></p><div class="btns"><button type="button" class="ghost" id="lzB">‹ Volver</button><button type="button" id="lzOk"></button></div></div>';
        const F = c.querySelector('#lzF'); if (F) F.onchange = () => { if (!F.value) return; const a = normalDe(f, diaCl(W.cuando)); W.cuando = new Date(F.value); if (normalDe(f, diaCl(W.cuando)) !== a) pinta(); };  // el normal puede cambiar ese día
        c.querySelectorAll('[data-app]').forEach((x) => { x.onchange = () => { W.en = W.en.filter((k) => k !== x.dataset.app).concat(x.checked ? [x.dataset.app] : []); boton(); }; });
        boton();
      };
      const destinos = () => (W.ver && OT || []).filter((x) => W.en.includes(x.a.id) && !puede(x)).map((x) => x.a);
      const boton = () => { const k = destinos().length + 1; c.querySelector('#lzOk').textContent = (W.prog ? '📅 Programar' : '🚀 Lanzar ahora') + (k > 1 ? ' en ' + k + ' apps' : ''); };
      pinta();
      c.onclick = async (ev) => {
        const b = ev.target.closest('button'); if (!b || b.disabled) return;
        const w = W;
        if (b.dataset.pr) { W.prog = b.dataset.pr === '1'; return pinta(); }
        if (b.id === 'lzB') { W.paso = 2; lanzar(c); return arriba(); }
        if (b.id === 'lzO') { W.ver = true; pinta(); if (!OT) { await leerOtras(); if (W === w && W.paso === 3 && c.isConnected) pinta(); } return; }
        if (b.id !== 'lzOk') return;
        const E = c.querySelector('#lzE'), F = c.querySelector('#lzF');
        // G235: nunca con precio en cero ni con la demo vacía.
        if (!f.gratis && normalDe(f, W.prog ? diaCl(W.cuando) : hoyCl()) < 1) { E.textContent = 'Primero ponle su precio normal en 💲 Precios'; return; }
        if ('detalle' in f && !String(f.detalle || '').trim()) { E.textContent = 'La demo saldría vacía: escribe para qué sirve en su ficha'; return; }
        if (W.prog) {
          if (!F.value) { E.textContent = 'Elige día y hora'; return; }
          W.cuando = new Date(F.value);
          if (W.cuando < new Date()) { E.textContent = 'Esa hora ya pasó'; return; }
          if (!sp && diaCl(W.cuando) > W.hasta) { E.textContent = 'Ese día ya terminó el precio (' + corta(W.hasta + 'T12:00') + '): vuelve y alárgalo'; return; }
        }
        const en = destinos(); c.querySelectorAll('button,input').forEach((x) => { x.disabled = true; }); b.textContent = W.prog ? 'Programando…' : 'Lanzando…';
        let mal = null; try { D = await mandar(w, f, rpc); } catch (x) { mal = nf(x); }
        if (mal && !en.length) { if (W === w && c.isConnected) { pinta(); c.querySelector('#lzE').textContent = mal; } else toast(mal); return; }
        if (!en.length) { const m = (w.prog ? '📅 Programado: ' : '🚀 Lanzado: ') + f.nombre; if (W === w) W = null; OT = null; toast(m); if (el.isConnected && tab === 'lanzar') { pintar(); arriba(); } return; }
        const res = [mal ? { nombre: app, error: mal, rpc, aqui: true } : { nombre: app }];
        for (const a of en) { try { await mandar(w, f, a.rpc); res.push({ nombre: a.nombre }); } catch (x) { res.push({ nombre: a.nombre, error: nf(x), rpc: a.rpc }); } }
        w.res = res; w.f = f; OT = null; if (W === w && el.isConnected && tab === 'lanzar') { pintar(); arriba(); }
      };
    }
    const mandar = (w, f, r) => sinPrecio(f) ? (w.prog ? r('cfx_modulo_programar', { p_clave: f.clave, p_cuando: w.cuando.toISOString() }) : r('cfx_modulo_lanzar', { p_clave: f.clave }))
      : r('cfx_modulo_lanzar_con', { p_clave: f.clave, p: { precio: w.precio, hasta: w.hasta, cuando: w.prog ? w.cuando.toISOString() : '', categoria: w.cat === f.cat ? '' : w.cat } });
    // Resultado en varias apps: una línea por app, y 🔁 solo para las que fallaron.
    function resultado(c) {
      const w = W, bien = w.res.filter((x) => !x.error).length, mal = w.res.length - bien;
      c.innerHTML = '<div class="card">' + cabeza(w.f) + '<h3 style="margin:0 0 6px">' + (w.prog ? '📅 Programado' : '🚀 Lanzado') + ' en ' + bien + ' de ' + w.res.length + ' apps</h3><div id="lzR">' +
        w.res.map((x) => '<div class="mm-dato"><span class="mm-ico">' + (x.error ? '❌' : '✅') + '</span><span class="grow" style="min-width:0"><b>' + esc(x.nombre) + '</b>' + (x.error ? '<br><span class="sub">' + esc(x.error) + '</span>' : '') + '</span></div>').join('') +
        '</div><div class="btns">' + (mal ? '<button type="button" class="ghost" id="lzRe">🔁 Reintentar ' + (mal > 1 ? 'las ' + mal : 'la que falló') + '</button>' : '') + '<button type="button" id="lzFin">Listo</button></div></div>';
      c.onclick = async (ev) => {
        const b = ev.target.closest('button'); if (!b || b.disabled) return;
        if (b.id === 'lzFin') { W = null; pintar(); return arriba(); }
        if (b.id !== 'lzRe') return;
        c.querySelectorAll('button').forEach((x) => { x.disabled = true; });
        for (const x of w.res.filter((y) => y.error)) { try { const d = await mandar(w, w.f, x.rpc); if (x.aqui) D = d; x.error = ''; } catch (e) { x.error = nf(e); } }
        if (W === w && c.isConnected) resultado(c);
      };
    }
    // 🧹 Vista previa (G233): gratis · apagados en orden (cuántos lo conservan, precio nuevo) · lo que hoy regalas · combos que salen. Todo se puede cambiar antes de aplicar.
    async function vista(r) {
      r.innerHTML = '<p class="sub">Cargando…</p>';
      let P; try { P = await rpc('cfx_modulos_plan_propuesta'); } catch (x) { r.innerHTML = '<p class="sub warn">' + esc(nf(x)) + '</p>'; return; }
      if (!P.gancho) { r.innerHTML = '<p class="sub warn">Esta base aún no trae su clasificación de fábrica: ⬆️ actualiza la base.</p>'; return; }
      if (!P.version) { r.innerHTML = '<p class="sub warn">⬆️ Actualiza la base de esta app para ver la propuesta nueva.</p>'; return; }
      const M = (P.modulos || []).filter((m) => m.propuesta), cb = P.combos || [], sug = (m) => m.sugerida || m.propuesta;
      const ord = (a, b) => (a.orden_lanzamiento || 999) - (b.orden_lanzamiento || 999);
      const duda = M.filter((m) => m.cambia && sug(m) === 'igual').sort(ord), resto = M.filter((m) => m.cambia && sug(m) !== 'igual');
      const lista = (t, LL, extra) => LL.length ? '<p style="margin:10px 0 2px"><b>' + t + ' · ' + LL.length + '</b></p><p class="sub" style="margin:0">' + LL.map((m) => esc(conIco(m)) + (extra ? extra(m) : '')).join(' · ') + '</p>' : '';
      const con = (m) => m.conservan ? ' <span class="pill ok">🛡️ ' + m.conservan + ' lo conserva' + (m.conservan > 1 ? 'n' : '') + '</span>' : '';
      const sel = (m) => { const s = sug(m), op = [...new Set([s, 'espera', 'free', 'igual', 'premio'])];
        return '<label style="margin:6px 0">' + esc(conIco(m)) + ' <span class="sub">· hoy ' + esc(HOY[hoyEs(m.actual)]) + '</span>' + con(m) +
          '<select data-el="' + esc(m.clave) + '">' + op.map((x) => '<option value="' + x + '">' + CLAS[x] + '</option>').join('') + '</select></label>'; };
      const hay = M.some((m) => m.cambia) || cb.length;
      r.innerHTML = lista('🎁 Gratis para todos', M.filter((m) => sug(m) === 'free')) +
        lista('⏳ Apagados: los lanzas uno a uno, en este orden', M.filter((m) => sug(m) === 'espera').sort(ord), (m) => (m.precio_nuevo ? ' <b>' + $(m.precio_nuevo) + '</b>' : '') + con(m)) +
        lista('⭐ Incluidos en Premium', M.filter((m) => sug(m) === 'premio')) +
        (duda.length ? '<p style="margin:12px 0 2px"><b>✋ Decide tú · ' + duda.length + '</b></p><p class="sub" style="margin:0">Los regalas hoy o los lanzaste hace poco: quedan igual, salvo que elijas otra cosa.</p>' + duda.map(sel).join('') : '') +
        '<p style="margin:12px 0 2px"><b>⭐ Premium / Pro</b></p><p class="sub" style="margin:0">Sin módulos incluidos: más límites y −' + (P.descuento || 0) + '% en cada módulo.' + (P.premium ? ' ' + P.premium + ' negocio(s) con plan conservan lo suyo hasta que venza.' : '') + '</p>' +
        (cb.length ? '<label class="fila" style="gap:8px;align-items:flex-start;margin:12px 0 2px"><input type="checkbox" id="lzCb" checked style="width:auto;margin-top:3px"><span><b>📦 Dejar de vender los combos</b><br><span class="sub">' +
          cb.map((x) => esc(x.nombre) + ' ' + $(x.precio) + (x.tienen ? ' (' + x.tienen + ' lo pagó: lo conserva)' : '')).join(' · ') + '</span></span></label>' : '') +
        (resto.length ? '<details style="margin-top:10px"><summary><b>✏️ Cambiar alguno</b></summary>' + resto.map(sel).join('') + '</details>' : '') +
        (hay ? '<div class="btns"><button type="button" id="lzOk">🧹 Aplicar</button></div>' : '<p class="sub">✅ Ya está todo así.</p>');
      const ok = r.querySelector('#lzOk'); if (!ok) return;
      ok.onclick = async () => {
        const el = {}; r.querySelectorAll('[data-el]').forEach((s) => { el[s.dataset.el] = s.value; });
        const ck = r.querySelector('#lzCb'), sc = ck && ck.checked; if (ck && !sc) el._combos = 'igual';
        const V = M.map((m) => el[m.clave] || sug(m)), n = (x) => V.filter((v) => v === x).length;
        if (!M.some((m) => m.cambia && (el[m.clave] || sug(m)) !== 'igual') && !sc) return toast('No hay nada que cambiar');
        if (!(await confirmar('¿Aplicar en ' + (o.nombre || 'esta app') + '? Quedan ' + n('free') + ' gratis y ' + n('espera') + ' apagados para lanzar.' + (sc ? ' Los combos salen de la venta.' : '') +
          '\n🛡️ Quien ya usa algo lo conserva hasta que venza. Se puede deshacer.', '🧹 Aplicar'))) return;
        ok.disabled = true;
        try { D = await rpc('cfx_modulos_plan_aplicar', { p_elecciones: el }); toast('🧹 Listo: ' + (D.aplicados || 0) + ' ficha(s)'); pintar(); }
        catch (x) { ok.disabled = false; toast(nf(x)); }
      };
    }

    // ---------- 💲 Precios ----------
    function precios(c) {
      const g = D.config || {}, packs = g.packs || {}, num = (id, t, val) => '<label>' + t + '<input id="' + id + '" inputmode="numeric" value="' + esc(String(val ?? '')) + '"></label>';
      c.innerHTML = '<div class="card"><h3>General</h3><div class="stats" style="grid-template-columns:repeat(2,minmax(0,1fr))">' +
        num('pP', 'Precio general al mes', g.precio ?? 990) + num('pD', 'Premium paga −%', g.descuento_premium ?? 20) + num('pT', 'Días de prueba', g.prueba_dias ?? 7) + num('pA', 'El anual cobra (meses)', g.anual_meses ?? 10) + '</div>' +
        '<label>🧺 Descuento por cantidad (ej.: 2:10, 3:15 = 2 módulos −10 %, 3 o más −15 %)<input id="pC" value="' + esc((g.cantidad || []).map((x) => x.n + ':' + x.pct).join(', ')) + '"></label>' +
        '<div class="stats" style="grid-template-columns:repeat(2,minmax(0,1fr))">' + num('pR', '💔 Oferta para quedarse (meses, 0 = no)', g.retener_meses ?? 0) +
        num('pG', '💳 Días de gracia si falla el cobro', g.gracia_dias ?? 7) + num('pV', '📅 Avisar cambio de precio (días antes)', g.aviso_precio_dias ?? 7) + '</div></div>' +
        '<div class="card"><h3>📦 Packs</h3>' + Object.entries(packs).map(([k, p]) => '<div class="fila" style="gap:8px;align-items:center;margin:6px 0"><span class="grow"><b>' + esc(p.nombre) + '</b><br><span class="sub">' +
          (p.modulos === '*' ? 'Todos (los que entran en packs)' : (p.modulos || []).length + ' módulos') + '</span>' +
          // G198 #6 💎 pagado trae ⭐ Premium gratis los mismos días (de fábrica: el pack con todos)
          '<br><label class="fila" style="gap:6px;align-items:center;margin:2px 0"><input type="checkbox" data-pprem="' + esc(k) + '" style="width:auto"' + ((p.premium ?? p.modulos === '*') ? ' checked' : '') + '><span class="sub">⭐ Trae Premium gratis</span></label>' +
          // G233: combo retirado = venta false (quien lo pagó lo conserva y sus pagos pendientes se aprueban igual)
          '<label class="fila" style="gap:6px;align-items:center;margin:2px 0"><input type="checkbox" data-pventa="' + esc(k) + '" style="width:auto"' + (p.venta === false ? '' : ' checked') + '><span class="sub">🛒 A la venta</span></label></span>' +
          '<input data-pack="' + esc(k) + '" inputmode="numeric" style="width:92px" aria-label="Precio de ' + esc(p.nombre) + '" value="' + esc(String(p.precio || '')) + '"></div>').join('') + '</div>' +
        '<p class="sub">🤝 Días de regalo por referido y 🏷️ cupones: en Control → 🎁 Referidos / 🏷️ Cupones.</p><p class="err" id="pErr"></p><div class="btns"><button type="button" id="pOk">💾 Guardar precios</button></div>';
      c.querySelector('#pOk').onclick = async () => {
        const v = (id) => c.querySelector('#' + id).value.trim(), n = (id) => v(id) === '' ? null : Math.round(Number(v(id)));
        const cantidad = v('pC') ? v('pC').split(',').map((x) => x.split(':').map((y) => Math.round(Number(y)))).filter((x) => x.length === 2 && x[0] && x[1]).map(([a, b]) => ({ n: a, pct: b })) : [];
        const pk = JSON.parse(JSON.stringify(packs)); c.querySelectorAll('[data-pack]').forEach((x) => { pk[x.dataset.pack].precio = Math.round(Number(x.value) || 0); });
        c.querySelectorAll('[data-pprem]').forEach((x) => { pk[x.dataset.pprem].premium = x.checked; });
        c.querySelectorAll('[data-pventa]').forEach((x) => { if (x.checked) delete pk[x.dataset.pventa].venta; else pk[x.dataset.pventa].venta = false; });
        const p = { precio: n('pP'), descuento_premium: n('pD'), prueba_dias: n('pT'), anual_meses: n('pA'), cantidad, retener_meses: n('pR'), gracia_dias: n('pG'), aviso_precio_dias: n('pV'), packs: pk };
        try { await rpc('cfx_venta_guardar', { p }); toast('💾 Precios guardados'); cargar(); } catch (x) { c.querySelector('#pErr').textContent = nf(x); }
      };
    }

    // ---------- 📢 Ofertas / 🏷️ Cupones (mismo formulario) ----------
    function formulario(c, cupon, x) {
      x = x || {};
      c.innerHTML = '<div class="card"><h3>' + (cupon ? '🏷️ Cupón de módulos' : '📢 Oferta con fecha') + '</h3>' +
        (cupon ? '<label>Código<input id="oCod" maxlength="20" style="text-transform:uppercase" value="' + esc(x.codigo || '') + '"' + (x.codigo ? ' readonly' : '') + '></label>' : '<label>Nombre (lo ve el negocio)<input id="oNom" maxlength="60" value="' + esc(x.nombre || '') + '"></label>') +
        '<div class="stats" style="grid-template-columns:repeat(2,minmax(0,1fr))"><label>Tipo<select id="oTipo"><option value="pct">% de descuento</option><option value="meses"' + (x.tipo === 'meses' ? ' selected' : '') + '>Meses gratis</option></select></label>' +
        '<label>Valor<input id="oVal" inputmode="numeric" value="' + (x.valor || '') + '"></label>' +
        (cupon ? '' : '<label>Desde<input id="oDes" type="date" value="' + esc(x.desde || hoy()) + '"></label>') +
        '<label>' + (cupon ? 'Vence (vacío = no vence)' : 'Hasta') + '<input id="oHas" type="date" min="' + hoy() + '" value="' + esc(x.hasta || (cupon ? '' : hoy(30))) + '"></label>' +
        (cupon ? '<label>Usos máximos (vacío = sin tope)<input id="oUso" inputmode="numeric" value="' + (x.usos_max || '') + '"></label>' : '') + '</div>' +
        '<label>Para<select id="oSeg">' + SEG.map(([k, t]) => '<option value="' + k + '"' + (k === (x.segmento || 'todos') ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></label>' +
        '<label id="oNdL">Nuevos = con menos de (días)<input id="oNd" inputmode="numeric" value="' + (x.nuevos_dias || 30) + '"></label>' +
        '<label id="oEmL">Correos de los negocios elegidos (uno por línea)<textarea id="oEm" rows="3"></textarea></label>' +
        '<p class="sub">Módulos o packs (nada elegido = todos):</p><div id="oIt"></div>' + (cupon ? '<p class="sub">1 vez por negocio.</p>' : '') +
        '<p class="err" id="oErr"></p><div class="btns"><button class="ghost" type="button" id="oVolver">Volver</button><button type="button" id="oOk">💾 Guardar</button></div></div>';
      const cj = cajon(c.querySelector('#oIt'), x.items || []);
      const seg = () => { const s = c.querySelector('#oSeg').value; c.querySelector('#oNdL').hidden = s !== 'nuevos'; c.querySelector('#oEmL').hidden = s !== 'elegidos'; };
      c.querySelector('#oSeg').onchange = seg; seg();
      c.querySelector('#oVolver').onclick = () => (cupon ? cupones : ofertas)(c);
      c.querySelector('#oOk').onclick = async () => {
        const v = (id) => (c.querySelector('#' + id) || {}).value || '';
        const p = { tipo: v('oTipo'), valor: v('oVal').trim(), hasta: v('oHas'), segmento: v('oSeg'), nuevos_dias: v('oNd').trim(), items: cj.elegidos(),
          emails: v('oEm').split(/[\s,;]+/).filter((e) => e.includes('@')) };
        if (cupon) Object.assign(p, { codigo: v('oCod').trim().toUpperCase(), usos_max: v('oUso').trim() }); else Object.assign(p, { id: x.id || '', nombre: v('oNom'), desde: v('oDes') });
        try { D = await rpc(cupon ? 'cfx_modulo_cupon_guardar' : 'cfx_modulo_oferta_guardar', { p }); toast('💾 Guardado'); (cupon ? cupones : ofertas)(c); }
        catch (e) { c.querySelector('#oErr').textContent = nf(e); }
      };
    }
    const quienes = (x) => (SEG.find((s) => s[0] === x.segmento) || [0, x.segmento])[1] + (x.segmento === 'nuevos' ? ' (< ' + (x.nuevos_dias || 30) + ' días)' : x.segmento === 'elegidos' ? ' (' + (x.negocios || []).length + ')' : '');
    const queItems = (x) => (x.items && x.items.length ? x.items.map(nomItem).join(', ') : 'todos los módulos');
    function ofertas(c) {
      const L = D.ofertas || [];
      c.innerHTML = '<p class="sub">−% al precio (se ve tachado en la tienda) o meses gratis (el negocio toca 🎁 Activar gratis). Al terminar la fecha, lo regalado se apaga y se cobra el precio vigente.</p>' +
        (D.campana_on ? '<p class="sub">🎁 Hay una campaña antigua (G74 b) activa: sigue funcionando hasta su fecha.</p>' : '') +
        '<div class="btns"><button type="button" id="oNueva">+ Oferta nueva</button></div>' +
        (L.length ? L.map((x) => '<div class="card"><div class="fila"><span class="grow"><b>' + esc(x.nombre) + '</b> ' + (x.vigente ? '<span class="pill ok">activa</span>' : '<span class="pill">' + (x.activo ? 'programada / terminada' : 'terminada') + '</span>') +
          '<br><span class="sub">' + (x.tipo === 'pct' ? '−' + x.valor + '%' : x.valor + ' mes(es) gratis') + ' · ' + dma(x.desde) + ' → ' + dma(x.hasta) + ' · ' + esc(quienes(x)) + ' · ' + esc(queItems(x)) + '</span></span></div>' +
          '<div class="btns-s"><button type="button" class="small ghost" data-oe="' + x.id + '">Editar</button>' + (x.activo ? '<button type="button" class="small ghost" data-of="' + x.id + '">⏹️ Terminar</button>' : '') + '</div></div>').join('') : '<p class="empty">Sin ofertas.</p>');
      c.onclick = async (ev) => {
        if (ev.target.id === 'oNueva') return formulario(c, false);
        const e = ev.target.closest('[data-oe]'); if (e) return formulario(c, false, L.find((x) => String(x.id) === e.dataset.oe));
        const f = ev.target.closest('[data-of]');
        if (f && await confirmar('¿Terminar esta oferta hoy? Quien ya la activó sigue hasta su fecha.', 'Terminar')) { try { D = await rpc('cfx_modulo_oferta_fin', { p_id: +f.dataset.of }); ofertas(c); } catch (x) { toast(nf(x)); } }
      };
    }
    function cupones(c) {
      const L = D.cupones || [];
      c.innerHTML = '<p class="sub">% de descuento (se pega al pagar) o meses gratis (se activa en 🧩 Módulos → 🏷️ Tengo un cupón). 1 vez por negocio.</p><div class="btns"><button type="button" id="cNuevo">+ Cupón nuevo</button></div>' +
        (L.length ? L.map((x) => '<div class="card"><div class="fila"><span class="grow"><b>' + esc(x.codigo) + '</b> ' + (x.activo ? '' : '<span class="pill">apagado</span>') +
          '<br><span class="sub">' + (x.tipo === 'pct' ? '−' + x.valor + '%' : x.valor + ' mes(es) gratis') + ' · ' + x.usos + (x.usos_max ? '/' + x.usos_max : '') + ' usos' + (x.hasta ? ' · vence ' + dma(x.hasta) : '') +
          ' · ' + esc(quienes(x)) + ' · ' + esc(queItems(x)) + '</span></span></div><div class="btns-s"><button type="button" class="small ghost" data-ce="' + esc(x.codigo) + '">Editar</button>' +
          '<button type="button" class="small ghost" data-cx="' + esc(x.codigo) + '">' + (x.activo ? 'Apagar' : 'Prender') + '</button></div></div>').join('') : '<p class="empty">Sin cupones.</p>');
      c.onclick = async (ev) => {
        if (ev.target.id === 'cNuevo') return formulario(c, true);
        const e = ev.target.closest('[data-ce]'); if (e) return formulario(c, true, L.find((x) => x.codigo === e.dataset.ce));
        const x0 = ev.target.closest('[data-cx]'); if (!x0) return;
        const x = L.find((y) => y.codigo === x0.dataset.cx);
        try { D = await rpc('cfx_modulo_cupon_guardar', { p: Object.assign({}, x, { activo: !x.activo, hasta: x.hasta || '', usos_max: x.usos_max || '', nuevos_dias: x.nuevos_dias || '' }) }); cupones(c); } catch (er) { toast(nf(er)); }
      };
    }

    // ---------- 🏪 Por negocio ----------
    function negocio(c, q) {
      c.innerHTML = '<div class="card"><label>Correo del negocio (o parte)<input id="nB" type="search" value="' + esc(q || '') + '" placeholder="tienda@correo.cl"></label><div class="btns"><button type="button" id="nOk">Buscar</button></div></div><div id="nR"></div>';
      const buscar = async () => {
        const r = c.querySelector('#nR'); r.innerHTML = '<p class="sub">Buscando…</p>';
        let L; try { L = await rpc('cfx_modulo_negocio_admin', { p_buscar: c.querySelector('#nB').value }); } catch (x) { r.innerHTML = '<p class="sub warn">' + esc(nf(x)) + '</p>'; return; }
        r.innerHTML = L.length ? L.map((n) => '<div class="card"><h3 style="margin-top:0">' + esc(n.email) + (n.premium ? ' <span class="pill info">⭐ Premium</span>' : '') + '</h3>' +
          (n.derechos.length ? n.derechos.map((d) => '<div class="fila" style="gap:6px;border-top:1px solid var(--line);padding:6px 0"><span class="grow" style="min-width:0"><b>' + esc(d.nombre) + '</b> ' + (d.vigente ? '' : '<span class="pill">venció</span>') +
            '<br><span class="sub">' + (ORIG[d.origen] || d.origen) + ' · ' + (/^infinity$/i.test(d.hasta) ? 'para siempre' : 'hasta ' + dma(d.hasta)) + (d.renovacion ? ' · 🔁' + (d.congelado ? ' ' + $(d.congelado) : '') : '') + (d.nota ? ' · ' + esc(d.nota) : '') + (d.conserva ? '<br>🔒 conserva su precio de lanzamiento: ' + $(d.conserva.precio) : '') + '</span></span>' +
            '<button type="button" class="small ghost" data-dq="' + esc(n.negocio) + '|' + esc(d.modulo) + '">Quitar</button></div>').join('') : '<p class="sub">Sin módulos.</p>') +
          '<div class="btns-s"><button type="button" class="small" data-dr="' + esc(n.negocio) + '" data-em="' + esc(n.email) + '">🎁 Regalar / alargar</button></div>' +
          '<details><summary>📜 Historial (' + n.historial.length + ')</summary>' + n.historial.map((h) => '<p class="sub">' + dma(h.creado) + ' · ' + esc(nomItem(h.modulo)) + ' · ' + esc(h.accion) + ' ' + (ORIG[h.origen] || h.origen || '') +
            (h.hasta ? ' → ' + dma(h.hasta) : '') + ' · ' + esc(h.quien || '') + (h.motivo ? ' · ' + esc(h.motivo) : '') + '</p>').join('') + '</details></div>').join('') : '<p class="empty">No hay negocios con ese correo.</p>';
      };
      c.querySelector('#nOk').onclick = buscar; c.querySelector('#nB').onkeydown = (e) => { if (e.key === 'Enter') buscar(); };
      if (q) buscar();
      c.onclick = async (ev) => {
        const qb = ev.target.closest('[data-dq]');
        if (qb) {
          const [n, k] = qb.dataset.dq.split('|');
          if (!(await confirmar('¿Quitar ' + nomItem(k) + '? Se apaga al tiro (los datos quedan).', 'Quitar'))) return;
          try { await rpc('cfx_modulo_derecho_admin', { p_negocio: n, p_item: k, p_dias: 0, p_nota: 'quitado en el CM' }); toast('Quitado'); buscar(); } catch (x) { toast(nf(x)); }
          return;
        }
        const rb = ev.target.closest('[data-dr]'); if (!rb) return;
        const d = modal('<h2>🎁 Regalar a ' + esc(rb.dataset.em) + '</h2><div id="rIt"></div><label>Días (vacío = para siempre)<input id="rD" inputmode="numeric" value="30"></label>' +
          '<label>Por qué (queda en el historial)<input id="rN" maxlength="120" placeholder="Ej.: compensación por falla"></label><p class="err" id="rE"></p><div class="btns"><button class="ghost" data-cerrar type="button">Cancelar</button><button type="button" id="rOk">🎁 Regalar</button></div>');
        const cj = cajon(d.querySelector('#rIt'), [], 'Qué regalar');
        d.querySelector('#rOk').onclick = async () => {
          const its = cj.elegidos(), dias = d.querySelector('#rD').value.trim();
          if (!its.length) { d.querySelector('#rE').textContent = 'Elige al menos un módulo o pack'; return; }
          if (!dias && !(await confirmar('¿Regalar PARA SIEMPRE?', 'Sí, para siempre'))) return;
          try { for (const it of its) await rpc('cfx_modulo_derecho_admin', { p_negocio: rb.dataset.dr, p_item: it, p_dias: dias ? Math.round(Number(dias)) : null, p_nota: d.querySelector('#rN').value }); d.close(); toast('🎁 Listo'); buscar(); }
          catch (x) { d.querySelector('#rE').textContent = nf(x); }
        };
      };
    }

    // ---------- 🎁 Lote ----------
    function lote(c) {
      c.innerHTML = '<div class="card"><h3 style="margin-top:0">🎁 Regalar en lote</h3><div id="lIt"></div><label>A quién<select id="lSeg">' + SEG.map(([k, t]) => '<option value="' + k + '">' + t + '</option>').join('') + '</select></label>' +
        '<label id="lNdL" hidden>Nuevos = con menos de (días)<input id="lNd" inputmode="numeric" value="30"></label><label id="lEmL" hidden>Correos (uno por línea)<textarea id="lEm" rows="3"></textarea></label>' +
        '<label>Días (vacío = para siempre)<input id="lD" inputmode="numeric" value="30"></label><label>Por qué (lo ve en el historial)<input id="lN" maxlength="120"></label>' +
        '<p class="err" id="lE"></p><div class="btns"><button type="button" id="lOk">🎁 Regalar</button></div></div>';
      const cj = cajon(c.querySelector('#lIt'), [], 'Qué regalar');
      c.querySelector('#lSeg').onchange = (e) => { c.querySelector('#lNdL').hidden = e.target.value !== 'nuevos'; c.querySelector('#lEmL').hidden = e.target.value !== 'elegidos'; };
      c.querySelector('#lOk').onclick = async () => {
        const seg = c.querySelector('#lSeg').value, dias = c.querySelector('#lD').value.trim();
        const p = { items: cj.elegidos(), segmento: seg === 'elegidos' ? 'todos' : seg, nuevos_dias: c.querySelector('#lNd').value, dias: dias || null, nota: c.querySelector('#lN').value,
          emails: seg === 'elegidos' ? c.querySelector('#lEm').value.split(/[\s,;]+/).filter((e) => e.includes('@')) : [] };
        if (!(await confirmar('¿Regalar ' + (dias ? dias + ' días' : 'PARA SIEMPRE') + ' a ' + (seg === 'elegidos' ? p.emails.length + ' correo(s)' : 'los negocios ' + SEG.find((s) => s[0] === seg)[1].toLowerCase()) + '?', 'Regalar'))) return;
        try { const r = await rpc('cfx_modulos_lote', { p }); toast('🎁 Regalado a ' + r.negocios + ' negocio(s)'); cargar(); } catch (x) { c.querySelector('#lE').textContent = nf(x); }
      };
    }

    // ---------- 📊 Métricas ----------
    async function metricas(c) {
      c.innerHTML = '<p class="sub">Cargando…</p>';
      let M; try { M = await rpc('cfx_modulos_metricas'); } catch (x) { c.innerHTML = '<p class="sub warn">' + esc(nf(x)) + '</p>'; return; }
      c.innerHTML = '<div class="card"><b>Ingresos de módulos ' + esc(M.mes) + ': ' + $(M.ingresos_mes) + '</b>' + (M.packs.length ? '<br><span class="sub">Packs: ' + M.packs.map((p) => esc(nomItem(p.clave)) + ' ' + $(p.ingresos_mes)).join(' · ') + '</span>' : '') + '</div>' +
        M.modulos.map((m, i) => '<div class="card"><div class="fila"><span class="grow"><b>' + (i < 3 && m.pagando ? ['🥇', '🥈', '🥉'][i] + ' ' : '') + esc(m.nombre) + '</b><br><span class="sub">' + m.activos + ' activos' +
          (Object.keys(m.origenes).length ? ': ' + Object.entries(m.origenes).map(([k, n]) => (ORIG[k] || k) + ' ' + n).join(' · ') : '') + '</span><br><span class="sub">💰 ' + $(m.ingresos_mes) + ' este mes · 🎁→✅ ' +
          (m.pruebas ? Math.round(m.convertidos * 100 / m.pruebas) + '% (' + m.convertidos + '/' + m.pruebas + ')' : '—') + ' · 💔 ' + m.bajas + ' bajas (30 días)</span></span></div></div>').join('') +
        ((D.bajas || []).length ? '<div class="card"><h3 style="margin-top:0">💔 Últimos motivos de baja</h3>' + D.bajas.map((b) => '<p class="sub">' + dma(b.creado) + ' · ' + esc(nomItem(b.item)) + ' · ' + esc(b.motivo) + (b.se_quedo ? ' · 🎁 se quedó' : '') + '</p>').join('') + '</div>' : '');
    }

    // ---------- 🔀 Prender venta (transición) ----------
    async function venta(c) {
      const g = D.config || {};
      if (D.on) { c.innerHTML = '<div class="card"><p>🟢 La venta ya está prendida' + (g.transicion ? ' desde el ' + dma(g.transicion.fecha) + ' (' + g.transicion.negocios + ' negocio(s) recibieron ' + g.transicion.meses + ' mes(es) de regalo)' : '') + '.</p><p class="sub">Cada negocio (Free o Premium) paga los suyos. Premium: −' + (g.descuento_premium ?? 20) + '% y sus módulos ⭐ incluidos.</p><div class="btns"><button type="button" class="ghost" id="mVOff">Apagar la venta</button></div></div>'; return; }
      c.innerHTML = '<div class="card"><h3 style="margin-top:0">🔀 Prender la venta de módulos</h3><p class="sub">A cada negocio le regalamos los módulos que USA durante unos meses (con aviso en su app). Después elige cuáles pagar; si no, se apagan y sus datos quedan.</p>' +
        '<label>Meses de regalo (0 = nada)<input id="vM" inputmode="numeric" value="' + (g.transicion_meses ?? 3) + '"></label><div class="btns"><button type="button" id="vVer">👀 Vista previa</button></div><div id="vR"></div></div>';
      const ver = async () => {
        const r = c.querySelector('#vR'), m = Math.round(Number(c.querySelector('#vM').value) || 0);
        let P; try { P = await rpc('cfx_modulos_transicion', { p_confirmar: false, p_meses: m }); } catch (x) { r.innerHTML = '<p class="sub warn">' + esc(nf(x)) + '</p>'; return; }
        r.innerHTML = '<p><b>' + P.negocios + '</b> de ' + P.total + ' negocio(s) reciben 🎁 ' + P.meses + ' mes(es) en ' + P.derechos + ' módulo(s):</p><p class="sub">' +
          Object.entries(P.modulos).sort((a, b) => b[1] - a[1]).map(([k, n]) => esc(nomItem(k)) + ' ' + n).join(' · ') + '</p><div class="btns"><button type="button" id="vOk">✅ Confirmar y prender</button></div>';
        r.querySelector('#vOk').onclick = async () => {
          if (!(await confirmar('¿Prender la venta? Se regalan ' + P.meses + ' mes(es) a ' + P.negocios + ' negocio(s) y les llega el aviso.', 'Prender'))) return;
          try { const x = await rpc('cfx_modulos_transicion', { p_confirmar: true, p_meses: P.meses }); toast('🟢 Venta prendida · ' + x.negocios + ' negocio(s) con regalo'); tab = 'fichas'; cargar(); } catch (x) { toast(nf(x)); }
        };
      };
      c.querySelector('#vVer').onclick = ver;
    }
    cargar();
  }
  global.ModulosCM = { render };
})(window);
