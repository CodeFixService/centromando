/* CodeFix · Núcleo · 🎉 Campañas de temporada (G235 · módulo 'fechas'; SQL: sql/fechas.sql).
   Uso: CFX_FECHAS.panel(zona, { rpc: (f, a) => datos, probar?: (k) => abre el módulo }). El ☰ Más la suma sola (ayuda.js) al dueño que puede usarla.
   3 pasos: fecha → tu descuento y a quién → revisar y publicar. El diseño (color e ícono de la fecha) se dibuja aquí; también sirve una foto propia.
   Sale como tarjeta en la app de sus clientes y al teléfono (máx. 1 al día por negocio). El descuento lo aplica el negocio al cobrar: aquí no cambian precios. */
(function () {
  'use strict';
  if (window.CFX_FECHAS && !window.CFX_FECHAS.cargador) return;
  const CSS = '.cfx-fe{display:grid;gap:12px;min-width:0;max-width:760px;margin:0 auto}.cfx-fe h3{margin:4px 0;font-size:16px}.cfx-fe p{margin:2px 0}.cfx-fe-sut{color:var(--cfx-texto-2,#5b6472);font-size:13px;overflow-wrap:anywhere}' +
    '.cfx-fe-c{border:1px solid var(--cfx-borde,#d4d4d8);border-radius:var(--cfx-radio,14px);padding:12px;display:grid;gap:8px;min-width:0;background:var(--cfx-tarjeta,transparent)}' +
    '.cfx-fe-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(132px,1fr));gap:8px}.cfx-fe-f{display:grid!important;gap:2px;align-content:center;justify-content:start;justify-items:start;text-align:left;min-height:64px;padding:8px 10px!important;border-radius:var(--cfx-radio-chico,12px)!important;' +
    'border:1px solid var(--cfx-borde,#d4d4d8)!important;background:var(--cfx-campo,transparent)!important;color:var(--cfx-texto,inherit)!important;font:inherit;box-shadow:none!important;white-space:normal;min-width:0}.cfx-fe-f b{overflow-wrap:anywhere;font-size:14px}' +
    '.cfx-fe-f[aria-pressed=true]{border-color:var(--brand,var(--marca,#2563eb))!important;box-shadow:inset 0 0 0 1px var(--brand,var(--marca,#2563eb))!important}' +
    '.cfx-fe label{display:grid;gap:4px;font-size:13px;color:var(--cfx-texto-2,#5b6472);min-width:0}.cfx-fe input:not([type=checkbox]),.cfx-fe textarea{width:100%;box-sizing:border-box;min-height:44px;border-radius:12px;border:1px solid var(--cfx-borde,#d4d4d8);background:var(--cfx-campo,transparent);color:var(--cfx-texto,inherit);font:inherit;padding:8px 10px;min-width:0}' +
    '.cfx-fe textarea{min-height:64px;resize:vertical}.cfx-fe-2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.cfx-fe .cfx-fe-ck{display:flex;gap:10px;align-items:center;min-height:44px;color:var(--cfx-texto,inherit);font-size:15px}.cfx-fe-ck input{width:24px;height:24px;flex:none;margin:0}' +
    '.cfx-fe-v{display:flex;gap:12px;align-items:center;min-width:0}.cfx-fe-v img{flex:none;width:64px;height:64px;border-radius:var(--cfx-radio-chico,12px);object-fit:cover}.cfx-fe-v>div{flex:1;min-width:0;overflow-wrap:anywhere}' +
    '.cfx-fe-b{display:flex;gap:6px;flex-wrap:wrap}.cfx-fe-b button{min-height:40px}.cfx-fe-an{width:100%;min-height:44px}.cfx-fe-k{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}.cfx-fe-k>div{border:1px solid var(--cfx-borde,#d4d4d8);border-radius:var(--cfx-radio-chico,12px);padding:6px 8px;min-width:0}' +
    '.cfx-fe-k b{display:block;font-size:16px;font-variant-numeric:tabular-nums;white-space:nowrap}.cfx-fe-msg{min-height:1.2em}.cfx-fe [hidden]{display:none!important}';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const plata = (n) => '$' + Math.round(+n || 0).toLocaleString('es-CL'), num = (n) => (+n || 0).toLocaleString('es-CL');
  const dia = (x) => (x ? new Date(x + 'T12:00').toLocaleDateString('es-CL', { day: 'numeric', month: 'short' }) : '');
  const falla = (e) => { if (window.CFX_ERRORES) window.CFX_ERRORES.falla(e, 'fechas'); };
  const PROPIA = { clave: 'propia', nombre: 'Otra fecha', ico: '🎉', color: '#4338ca,#be185d', texto: '' };
  const TEXTO = { cyberday: 'Son pocos días: aprovecha.', blackfriday: 'Son pocos días: aprovecha.', anio_nuevo: 'Gracias por acompañarnos este año.', navidad: 'Gracias por preferirnos.' };
  const QUIEN = [['todos', 'Todos'], ['recientes', 'Compraron hace poco'], ['dormidos', 'Hace 60 días que no vienen']];
  // El diseño listo: los colores y el ícono de la fecha, en una imagen chica.
  function dibujo(f) {
    const c = document.createElement('canvas'), x = c.getContext('2d'), k = String(f.color || PROPIA.color).split(','); c.width = c.height = 192;
    const g = x.createLinearGradient(0, 0, 192, 192); g.addColorStop(0, k[0]); g.addColorStop(1, k[1] || k[0]); x.fillStyle = g; x.fillRect(0, 0, 192, 192);
    x.font = '104px "Apple Color Emoji","Noto Color Emoji","Segoe UI Emoji",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(f.ico || '🎉', 96, 104);
    return c.toDataURL('image/jpeg', 0.85);
  }
  function achicar(file) {
    return new Promise((ok, no) => {
      const u = URL.createObjectURL(file), im = new Image(), mal = () => { URL.revokeObjectURL(u); no(new Error('No se pudo leer la foto')); };
      im.onerror = mal; im.onload = () => {
        URL.revokeObjectURL(u); const k = Math.min(1, 480 / Math.max(im.width, im.height)), c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k)); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
        for (const q of [0.82, 0.7, 0.55, 0.4]) { const d = c.toDataURL('image/jpeg', q); if (d.length <= 88000) return ok(d); }
        no(new Error('La foto es muy pesada: usa una más chica'));
      }; im.src = u;
    });
  }
  async function panel(z, o) {
    if (!document.getElementById('cfx-fe-css')) { const s = document.createElement('style'); s.id = 'cfx-fe-css'; s.textContent = CSS; document.head.appendChild(s); }
    z.innerHTML = '<p class="cfx-fe-sut">Cargando…</p>';
    let d; try { d = await o.rpc('cfx_fechas_mias'); } catch (e) { falla(e); z.innerHTML = '<p class="cfx-fe-sut">⚠️ ' + esc(/Could not find|PGRST202|does not exist/i.test(e.message || '') ? 'Llega con la próxima actualización de la app.' : e.message || e) + '</p>'; return; }
    let E = null;  // la campaña que se está armando
    const fechaDe = (k) => d.fechas.find((f) => f.clave === k) || Object.assign({}, PROPIA, k !== 'propia' && { clave: k });
    const mas = (f, n) => { const x = new Date(f + 'T12:00'); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };
    const tope = () => (d.puede ? 44 : 14);
    function nueva(k) {
      const f = fechaDe(k), propia = k === 'propia', de = f.desde || d.hoy, ha = f.hasta || mas(d.hoy, 6);
      E = { id: null, clave: k, titulo: propia ? '' : f.nombre, texto: TEXTO[k] || f.texto || '', imagen: dibujo(f), foto: false, desde: de, hasta: mas(de, tope()) < ha ? mas(de, tope()) : ha, pct: 10, a_quien: 'todos', avisar: true, boton: '', link: '', activo: true };
    }
    const estado = (x) => (!x.activo ? '⏸️ Pausada' : x.hasta < d.hoy ? '⌛ Terminó' : x.desde > d.hoy ? '📅 Parte el ' + dia(x.desde) : !d.puede && !x.gratis ? '🔒 Necesita el módulo' : '🟢 Al aire');
    const editable = (x) => d.puede || (x.gratis && x.hasta >= d.hoy);
    const fila = (x) => '<div class="cfx-fe-c"><div class="cfx-fe-v">' + (x.imagen ? '<img alt="" src="' + esc(window.CFX_URL ? window.CFX_URL(x.imagen) : x.imagen) + '">' : '') + '<div><b>' + esc(x.titulo) + (x.pct ? ' · −' + x.pct + '%' : '') + '</b><div class="cfx-fe-sut">' + estado(x) + ' · ' + dia(x.desde) + ' al ' + dia(x.hasta) + '</div></div></div>' +
      '<div class="cfx-fe-k"><div><b>' + num(x.avisados) + '</b><span class="cfx-fe-sut">avisados</span></div><div><b>' + num(x.vistas) + '</b><span class="cfx-fe-sut">la vieron</span></div><div><b>' + num(x.compras) + '</b><span class="cfx-fe-sut">compraron</span></div><div><b>' + plata(x.vendido) + '</b><span class="cfx-fe-sut">vendido</span></div></div>' +
      '<div class="cfx-fe-b">' + (editable(x) ? '<button type="button" class="small alt" data-ed="' + esc(x.id) + '">✏️ Editar</button>' + (x.hasta >= d.hoy ? '<button type="button" class="small alt" data-act="' + esc(x.id) + '">' + (x.activo ? '⏸️ Pausar' : '▶️ Activar') + '</button>' : '') : '') +
      '<button type="button" class="small alt" data-del="' + esc(x.id) + '" aria-label="Borrar campaña">🗑️</button></div></div>';
    function form() {
      const f = fechaDe(E.clave), n = d.clientes || {}, ini = E.id && E.gratis && !d.puede && E.antes <= d.hoy;
      return '<div class="cfx-fe-c"><h3>' + esc(f.ico + ' ' + (E.id ? 'Editar campaña' : f.nombre)) + '</h3>' +
        '<label>Título<input data-c="titulo" maxlength="60" placeholder="Ej.: Aniversario" value="' + esc(E.titulo) + '"></label>' +
        '<label>Mensaje<textarea data-c="texto" maxlength="240" rows="2">' + esc(E.texto) + '</textarea></label>' +
        '<div class="cfx-fe-2"><label>Desde<input data-c="desde" type="date" value="' + esc(E.desde) + '"' + (ini ? ' disabled' : '') + '></label><label>Hasta<input data-c="hasta" type="date" value="' + esc(E.hasta) + '"></label></div>' +
        '<label>Tu descuento %<input data-c="pct" inputmode="numeric" maxlength="2" placeholder="Sin descuento" value="' + esc(E.pct || '') + '"></label><p class="cfx-fe-sut">Tú lo aplicas al cobrar: tus precios no cambian solos.</p>' +
        '<h3>¿A quién?</h3><div class="cfx-fe-g">' + QUIEN.map(([k, t]) => '<button type="button" class="cfx-fe-f" data-q="' + k + '" aria-pressed="' + (E.a_quien === k) + '"><b>' + t + '</b><span class="cfx-fe-sut">' + num(n[k]) + (+n[k] === 1 ? ' cliente' : ' clientes') + '</span></button>').join('') + '</div>' +
        '<label class="cfx-fe-ck"><input type="checkbox" data-c="avisar"' + (E.avisar ? ' checked' : '') + '><span>📲 Avisar también al teléfono</span></label>' +
        '<details' + (E.link || E.foto ? ' open' : '') + '><summary style="min-height:40px;cursor:pointer">Foto y botón (opcional)</summary><div class="cfx-fe" style="margin-top:8px"><label>Foto<input data-foto type="file" accept="image/*"></label>' + (E.foto ? '<button type="button" class="small alt" data-b="diseno">↩️ Volver al diseño listo</button>' : '') +
        '<div class="cfx-fe-2"><label>Botón<input data-c="boton" maxlength="30" placeholder="Reservar" value="' + esc(E.boton) + '"></label><label>Link<input data-c="link" inputmode="url" maxlength="500" placeholder="https://…" value="' + esc(E.link) + '"></label></div></div></details>' +
        '<h3>Así la ven</h3><div class="cfx-fe-c cfx-fe-v" data-ver></div>' +
        '<button type="button" class="ok cfx-fe-an" data-b="guardar">' + (E.id ? '💾 Guardar cambios' : '📣 Publicar campaña') + '</button><button type="button" class="alt cfx-fe-an" data-b="cancelar">Cancelar</button><p class="cfx-fe-msg" role="status"></p></div>';
    }
    function ver() {
      const v = z.querySelector('[data-ver]'); if (!v) return;
      v.innerHTML = '<img alt="" src="' + esc(window.CFX_URL ? window.CFX_URL(E.imagen) : E.imagen) + '"><div><b>' + esc((E.titulo || 'Tu título') + (E.pct ? ' · −' + E.pct + '%' : '')) + '</b><div class="cfx-fe-sut">' + esc(E.texto) + '</div></div>';
    }
    function pintar() {
      const L = d.lista || [], puede = d.puede || d.gratis;
      z.innerHTML = '<div class="cfx-fe"><p class="cfx-fe-sut">Elige una fecha y avísales a tus clientes. Les sale al abrir la app y en su teléfono, máximo una vez al día.</p>' +
        (E ? form() : (d.gratis ? '<div class="cfx-fe-c"><b>🎁 Tu primera campaña es gratis</b><p class="cfx-fe-sut">Una, de hasta 15 días. Después, con el módulo, las que quieras.</p></div>' : '') +
          (puede ? '<h3>Elige la fecha</h3><div class="cfx-fe-g">' + d.fechas.concat(PROPIA).map((f) => '<button type="button" class="cfx-fe-f" data-n="' + esc(f.clave) + '"><b>' + esc(f.ico + ' ' + f.nombre) + '</b><span class="cfx-fe-sut">' + (f.desde ? dia(f.desde) + ' al ' + dia(f.hasta) : 'Aniversario u otra') + '</span></button>').join('') + '</div>'
            : '<div class="cfx-fe-c"><b>🧩 Para hacer más campañas activa el módulo</b>' + (o.probar ? '<button type="button" class="ok cfx-fe-an" data-b="modulo">Ver módulo</button>' : '') + '</div>')) +
        (E ? '' : '<h3>Tus campañas</h3>' + (L.length ? L.map(fila).join('') + '<p class="cfx-fe-sut">Vendido = compras hechas durante la campaña por quienes la vieron o recibieron el aviso.</p>' : '<p class="cfx-fe-sut">Aún no haces ninguna.</p>')) + '</div>';
      ver();
    }
    const leer = () => { z.querySelectorAll('[data-c]').forEach((i) => { const k = i.dataset.c; E[k] = i.type === 'checkbox' ? i.checked : k === 'pct' ? +i.value.replace(/\D/g, '') || null : i.value; }); };
    const di = (t) => { const m = z.querySelector('.cfx-fe-msg'); if (m) m.textContent = t; else if (window.CFX_AVISO) window.CFX_AVISO(t); };
    const datos = (x) => ({ id: x.id, clave: x.clave, titulo: x.titulo, texto: x.texto, imagen: x.imagen, boton: x.boton, link: String(x.link || '').trim(), desde: x.desde, hasta: x.hasta, pct: x.pct || null, a_quien: x.a_quien, avisar: x.avisar, activo: x.activo });
    const refrescar = async () => { d = await o.rpc('cfx_fechas_mias'); E = null; pintar(); };
    z.oninput = (ev) => { if (E && ev.target.dataset.c) { leer(); ver(); } };
    z.onchange = async (ev) => {
      if (!E || !('foto' in ev.target.dataset)) return; const f = ev.target.files && ev.target.files[0]; if (!f) return;
      leer(); try { E.imagen = await achicar(f); E.foto = true; pintar(); } catch (e) { falla(e); di('⚠️ ' + e.message); }
    };
    z.onclick = async (ev) => {
      const b = ev.target.closest('button'); if (!b || !z.contains(b)) return; const t = b.dataset;
      const x = (d.lista || []).find((y) => y.id === (t.ed || t.act || t.del));
      try {
        if (t.n) { nueva(t.n); pintar(); return; }
        if (t.q) { leer(); E.a_quien = t.q; z.querySelectorAll('[data-q]').forEach((y) => y.setAttribute('aria-pressed', y === b)); return; }
        if (t.b === 'modulo') return o.probar('fechas');
        if (t.b === 'cancelar') { E = null; return pintar(); }
        if (t.b === 'diseno') { leer(); E.foto = false; E.imagen = dibujo(fechaDe(E.clave)); return pintar(); }
        if (t.b === 'guardar') {
          leer(); if (!E.titulo.trim()) return di('Escribe el título de la campaña');
          b.disabled = true; const nuevo = !E.id; await o.rpc('cfx_fecha_guardar', { p: datos(E) }); await refrescar();
          return void (window.CFX_AVISO && window.CFX_AVISO(nuevo ? '✅ Campaña lista: sale sola en su fecha' : '✅ Cambios guardados'));
        }
        if (!x) return;
        if (t.ed) { E = Object.assign({}, x, { antes: x.desde, foto: false }); return pintar(); }
        if (t.del) {
          if (!(window.CFX_DIALOGO && await window.CFX_DIALOGO.confirmar('¿Borrar la campaña "' + x.titulo + '"? Se pierden sus números.', { si: 'Borrar' }))) return;
          await o.rpc('cfx_fecha_borrar', { p_id: x.id });
        } else { b.disabled = true; await o.rpc('cfx_fecha_guardar', { p: datos(Object.assign({}, x, { activo: !x.activo })) }); }
        await refrescar();
      } catch (e) { falla(e); b.disabled = false; di('⚠️ ' + (e.message || e)); }
    };
    pintar();
  }
  window.CFX_FECHAS = { panel };
})();
