/* Centro de Mando · núcleo de la app: datos, utilidades, íconos, ficha de edición,
   pantallas y buscador. Cada módulo se carga solo al abrirlo. */
(function (global) {
  'use strict';
  const A = global.App, sb = A.sb;
  const { esc, q, toast, modal, hoy, iso, sumarDias, fechaDe } = A;
  const CM = global.CM = { items: [], espacios: [], mod: {}, ui: { esp: 'todo' }, cuenta: null };
  const pad = (n) => String(n).padStart(2, '0');

  /* ---------- Íconos (SVG en línea, sin imágenes) ---------- */
  const IC = {
    hoy: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    tablero: '<rect x="3" y="4" width="5" height="16" rx="1.5"/><rect x="10" y="4" width="5" height="10" rx="1.5"/><rect x="17" y="4" width="4" height="6" rx="1.5"/>',
    mas: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
    bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10 21a2 2 0 0 0 4 0"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
    izq: '<path d="M15 5l-7 7 7 7"/>', der: '<path d="M9 5l7 7-7 7"/>',
    calendario: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    maletin: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18"/>',
    casa: '<path d="M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>',
    basura: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    lapiz: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
    bajar: '<path d="M12 4v12M7 11l5 5 5-5M5 20h14"/>',
    alerta: '<path d="M12 3l10 18H2zM12 10v5M12 18v.5"/>',
    estrella: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
    reloj: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    chispa: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/>',
    libro: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19a2 2 0 0 1 2-2h13"/>',
    nube: '<path d="M7 18a4 4 0 0 1-.6-8A6 6 0 0 1 18 9a4.5 4.5 0 0 1-.5 9z"/>',
    rayo: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>', flecha: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    micro: '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4M8 22h8"/>', lupa: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
    pedidos: '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18M16 10a4 4 0 0 1-8 0"/>', camara: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
    wsp: '<path d="M21 12a9 9 0 0 1-13.5 7.8L3 21l1.3-4.4A9 9 0 1 1 21 12z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.5-2-1-1 1c-1 0-2.5-1.5-2.5-2.5l1-1-1-2z"/>', qr: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3"/>',
    listas: '<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2"/>',
    compartir: '<path d="M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7M16 6l-4-4-4 4M12 2v13"/>', pdf: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 13h6M9 17h4"/>',
    usuario: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>', ojo: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'
  };
  CM.ico = (n, s) => '<svg class="ic" width="' + (s || 20) + '" height="' + (s || 20) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (IC[n] || '') + '</svg>';

  /* ---------- Datos ---------- */
  const DEF = { idea: 'nueva', tarea: 'abierto', proyecto: 'abierto' };
  CM.pad = pad;
  CM.telVer = (t) => { const n = A.telNorm(t); return n.length === 11 && n.startsWith('569') ? '+56 9 ' + n.slice(3, 7) + ' ' + n.slice(7) : t || ''; };
  CM.get = (id) => CM.items.find((i) => i.id === id);
  CM.por = (tipo) => CM.items.filter((i) => i.tipo === tipo);
  CM.hijos = (id, tipo) => CM.items.filter((i) => i.padre === id && (!tipo || i.tipo === tipo));
  CM.espacio = (id) => CM.espacios.find((e) => e.id === id);
  CM.enEsp = (i) => { const f = CM.ui.esp; if (f === 'todo') return true; if (f.indexOf('modo:') === 0) { const e = CM.espacio(i.espacio_id); return !!e && e.modo === f.slice(5); } return i.espacio_id === f; };
  CM.diaDe = (t) => t ? iso(new Date(t)) : '';
  /* G234: qué está sin terminar. Todo estado que no sea de cierre cuenta (una tarea "En revisión" desaparecía de Hoy). */
  const CERRADO = ['hecho', 'resuelto', 'lograda', 'elegida', 'descartada'];
  CM.abierto = (i) => !CERRADO.includes(i.estado);
  CM.haciendo = (i) => i.estado === 'en_curso' || i.estado === 'revision';
  CM.dia = (i) => i.tipo === 'recordatorio' ? CM.diaDe(i.aviso_at) : (i.fecha || '');
  CM.hora = (i) => i.tipo === 'recordatorio' ? (i.aviso_at ? new Date(i.aviso_at).toTimeString().slice(0, 5) : '') : ((i.datos || {}).hora || '');
  // Los pasos se ven dentro de su tarea. Lo que colgaba de una meta va suelto (las metas ya no tienen pantalla).
  CM.suelta = (i) => { const p = i.padre && CM.get(i.padre); return !p || !['tarea', 'proyecto'].includes(p.tipo); };

  // G226: el servidor entrega máximo 1000 filas por pedido: con más, lo ÚLTIMO anotado no aparecía. Se piden por tandas.
  // G227: por = solo esos (los míos por dueño, con el índice). Pedir "todo lo que puedo ver" hacía revisar los de todas las cuentas.
  CM.todos = async (por) => {
    const L = [], t = () => { const x = sb.from('items').select('*'); return por ? por(x) : x; };
    for (let i = 0; i < 20000; i += 1000) { const r = await q(t().order('created_at', { ascending: true }).order('id').range(i, i + 999)); L.push(...r); if (r.length < 1000) break; }
    return L;
  };
  // Cambios en camino: si algo se anota, cambia o borra mientras se cargan los datos, esa carga ya nació vieja y se pide de nuevo (lo recién anotado desaparecía).
  let enCamino = 0, movs = 0;
  const mueve = () => { enCamino++; movs++; return () => { enCamino--; movs++; }; };
  CM.cargar = async (vez) => {
    const m0 = movs, yo = (CM.cuenta || {}).id;
    const r = await Promise.all([
      CM.todos(yo && ((x) => x.eq('owner', yo))),
      q(sb.from('espacios').select('*').order('orden')),
      A.rpc('compartidos_info').catch(() => null)
    ]);
    if (yo) {  // aparte, los que me compartieron
      const de = Object.keys((r[2] || {}).conmigo || {}), van = [];
      if (!r[2]) van.push(CM.todos((x) => x.neq('owner', yo)));  // no se supo qué me compartieron: como antes
      for (let i = 0; i < de.length; i += 100) van.push(q(sb.from('items').select('*').in('id', de.slice(i, i + 100))));
      const otros = [].concat(...await Promise.all(van)).filter((x) => x.owner !== yo);
      if (otros.length) r[0] = r[0].concat(otros).sort((a, b) => (a.created_at < b.created_at ? -1 : a.created_at > b.created_at ? 1 : 0));
    }
    if ((m0 !== movs || enCamino) && (vez || 0) < 3) { await new Promise((ok) => setTimeout(ok, 300)); return CM.cargar((vez || 0) + 1); }
    CM.items = r[0]; CM.espacios = r[1]; CM.comp = r[2] || { mios: {}, conmigo: {} }; CM.sync = Date.now();
  };
  CM.emit = () => { cancelAnimationFrame(CM._raf); CM._raf = requestAnimationFrame(() => { if (CM.pintar) CM.pintar(); }); };
  CM.add = async (tipo, o) => {
    const row = Object.assign({ tipo, titulo: '', estado: DEF[tipo] || 'abierto' }, o || {});
    if (row.espacio_id === undefined && CM.actual === 'pendientes' && CM.ui.esp !== 'todo') { if (CM.ui.esp.indexOf('modo:') === 0) { const e = CM.espacios.find((x) => !x.archivado && x.modo === CM.ui.esp.slice(5)); if (e) row.espacio_id = e.id; } else row.espacio_id = CM.ui.esp; }
    // Dos toques seguidos piden lo mismo: es un solo guardado.
    const k = JSON.stringify(row); if (agregando.has(k)) return agregando.get(k);
    const p = (async () => {
      const ya = mueve();
      try {
        const { data, error } = await sb.from('items').insert(row).select().single();
        if (error) throw new Error(A.friendly(error));
        CM.items.push(data); CM.emit(); return data;
      } finally { ya(); agregando.delete(k); }
    })();
    agregando.set(k, p); return p;
  };
  const agregando = new Map();
  // Compartido: lo que otra cuenta vinculada me compartió (lo veo y lo cambio, pero no lo borro).
  CM.ajeno = (it) => !!(it && CM.cuenta && it.owner && it.owner !== CM.cuenta.id);
  CM.dueno = (it) => (CM.comp && CM.comp.conmigo && CM.comp.conmigo[it.id]) || '';
  CM.compartidoCon = (it) => (CM.comp && CM.comp.mios && CM.comp.mios[it.id]) || [];
  CM.upd = async (id, campos) => {
    const it = CM.get(id); if (!it) return;
    const prev = Object.assign({}, it);
    Object.assign(it, campos);
    if (campos.estado) it.hecho_at = ['hecho', 'resuelto', 'lograda', 'descartada'].includes(campos.estado) ? new Date().toISOString() : null;
    it.updated_at = new Date().toISOString();
    CM.emit();
    const c = {}; ['estado', 'titulo', 'cuerpo', 'datos'].forEach((k) => { if (k in campos) c[k] = campos[k]; });
    const ya = mueve();
    const { error } = await (CM.ajeno(it) ? sb.rpc('compartido_guardar', { p_item: id, p_campos: c }) : sb.from('items').update(campos).eq('id', id)); ya();
    if (error) { Object.assign(it, prev); CM.emit(); throw new Error(A.friendly(error)); }
  };
  CM.del = async (id) => {
    if (CM.ajeno(CM.get(id))) { toast('Solo quien lo creó lo puede borrar'); return false; }
    const quitar = new Set([id]), fotos = ((CM.get(id) || {}).datos || {}).fotos;
    let cambio = true;
    while (cambio) { cambio = false; CM.items.forEach((i) => { if (i.padre && quitar.has(i.padre) && !quitar.has(i.id)) { quitar.add(i.id); cambio = true; } }); }
    CM.items = CM.items.filter((i) => !quitar.has(i.id)); CM.emit();
    const ya = mueve(), { error } = await sb.from('items').delete().eq('id', id); ya();
    if (error) { toast(A.friendly(error)); await CM.cargar().catch(() => {}); CM.emit(); return false; }
    CM.soltarFotos(fotos); return true;
  };
  const esps = () => CM.espacios.filter((e) => !e.archivado);

  /* ---------- Ficha de edición (sirve para todos los tipos) ---------- */
  const NOMBRE = { tarea: 'Tarea', proyecto: 'Proyecto', idea: 'Idea', problema: 'Problema', solucion: 'Solución', nota: 'Nota', leccion: 'Lección',
    recordatorio: 'Tarea', falta: 'Lo que falta', pedido: 'Pedido', checklist: 'Checklist' };
  CM.nombre = NOMBRE;
  const CAMPOS = {
    tarea: ['titulo', 'cuerpo', 'fecha', 'hora', 'rep', 'cliente', 'prioridad', 'espacio', 'estado'], falta: ['titulo', 'lista', 'cant', 'para'], proyecto: ['titulo', 'cuerpo', 'fecha', 'espacio', 'estado', 'donde'],
    idea: ['titulo', 'cuerpo', 'espacio'], problema: ['titulo', 'cuerpo', 'espacio', 'estado'], solucion: ['titulo', 'cuerpo'], nota: ['titulo', 'cuerpo', 'espacio', 'etiquetas'],
    leccion: ['titulo', 'cuerpo'], recordatorio: ['titulo', 'cuerpo', 'aviso', 'repite']
  };
  const TRES = [['abierto', 'Pendiente'], ['en_curso', 'Haciendo'], ['hecho', 'Listo']];
  const ESTADOS = { tarea: TRES, proyecto: TRES, problema: [['abierto', 'Abierto'], ['resuelto', 'Resuelto']] };
  const HIJOS = { tarea: ['tarea'], proyecto: ['tarea'], problema: ['solucion'] };
  const sel = (id, ops, v) => '<select id="' + id + '">' + ops.map((o) => '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(v) ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('') + '</select>';
  const localISO = (t) => { if (!t) return ''; const d = new Date(t); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes()); };

  // Abre la ficha: existente (id) o nueva (tipo + valores iniciales).
  // Una tarea con checklist abre sus pasos para tacharlos; ini.editar = la ficha con todos sus datos.
  CM.ficha = function (id, tipo, ini) {
    const it = id ? CM.get(id) : null;
    tipo = it ? it.tipo : tipo;
    if (tipo === 'pedido') return CM.pedido(id, ini);
    if (tipo === 'checklist' || (it && tipo === 'tarea' && CM.lista(it).length && !(ini && ini.editar))) return cargarMod('checklist').then(() => CM.mod.checklist.abrir(id)).catch((e) => { window.CFX_ERRORES && CFX_ERRORES.falla(e, 'cm'); toast(e.message); });
    const o = it || Object.assign({ tipo, titulo: '', cuerpo: '', estado: DEF[tipo] || 'abierto', prioridad: 0, fecha: null, repite: '', etiquetas: [], datos: {}, aviso_at: null }, ini || {});
    const dt = o.datos || {};
    const f = CAMPOS[tipo] || ['titulo', 'cuerpo'];
    let h = '<h2>' + (it ? 'Editar' : 'Nuevo') + ' · ' + esc(NOMBRE[tipo] || tipo) + '</h2>' + (CM.ajeno(it) ? '<p class="pill info">📤 Compartido por ' + esc(CM.dueno(it) || 'otra cuenta') + '</p>' : '');
    h += '<label for="fTit">' + (tipo === 'nota' || tipo === 'idea' || tipo === 'problema' ? 'Título' : 'Qué es') + '</label><input id="fTit" maxlength="200" value="' + esc(o.titulo) + '">';
    if (f.includes('cuerpo')) h += '<label for="fCue">Detalle</label><textarea id="fCue" maxlength="4000">' + esc(o.cuerpo) + '</textarea>';
    h += CM.links(o) + CM.tiraFotos(dt.fotos);
    h += '<div class="row">';
    if (f.includes('estado') && ESTADOS[tipo]) h += '<div><label for="fEst">Estado</label>' + sel('fEst', ESTADOS[tipo], o.estado === 'revision' ? 'en_curso' : o.estado) + '</div>';
    if (f.includes('prioridad')) h += '<div><label for="fPri">Prioridad</label>' + sel('fPri', [[0, 'Normal'], [1, 'Importante'], [2, 'Urgente'], [3, 'Top del día']], o.prioridad) + '</div>';
    if (f.includes('fecha')) h += '<div><label for="fFec">Fecha</label><input id="fFec" type="date" value="' + esc(o.fecha || '') + '"></div>';
    if (f.includes('hora')) h += '<div><label for="fHor">Hora (opcional)</label><input id="fHor" type="time" value="' + esc(dt.hora || '') + '"></div>';
    if (f.includes('espacio')) h += '<div><label for="fEsp">Área</label>' + sel('fEsp', [['', 'Sin área']].concat(esps().map((e) => [e.id, e.nombre])), o.espacio_id || '') + '</div>';
    h += '</div>';
    if (f.includes('lista')) h += '<label for="fLis">Lista</label><input id="fLis" maxlength="40" list="dlListas" value="' + esc(dt.lista || '') + '">' + datalistListas() +
      '<div class="row"><div><label for="fCan">Cantidad</label><input id="fCan" maxlength="30" value="' + esc(dt.cant || '') + '"></div><div><label for="fPar">Para quién</label><input id="fPar" maxlength="40" value="' + esc(dt.para || '') + '"></div></div>';
    if (f.includes('donde')) h += '<label for="fDon">Dónde quedé (para retomar sin perderte)</label><input id="fDon" maxlength="200" value="' + esc(dt.donde || '') + '" placeholder="Ej: falta conectar el pago">';
    if (f.includes('rep')) h += '<label>Repetir</label>' + CM.chipsRep('fRep2', dt);
    if (tipo === 'tarea' && !CM.ajeno(it)) h += '<div class="f-pas" id="fPasos"></div>';
    if (f.includes('cliente')) h += '<details class="f-cli"' + (dt.cliente || dt.tel ? ' open' : '') + '><summary class="sub">' + CM.ico('usuario', 14) + ' Cliente</summary><div class="row"><div><label for="fCli">Nombre</label><input id="fCli" maxlength="60" autocomplete="off" value="' + esc(dt.cliente || '') + '"></div><div><label for="fTel">WhatsApp</label><input id="fTel" type="tel" inputmode="tel" maxlength="20" placeholder="9 1234 5678" value="' + esc(CM.telVer(dt.tel)) + '"></div></div></details>';
    if (f.includes('etiquetas')) h += '<label for="fEti">Etiquetas (separadas por coma)</label><input id="fEti" maxlength="120" value="' + esc((o.etiquetas || []).join(', ')) + '">';
    if (f.includes('aviso')) h += '<div class="row"><div><label for="fAvi">Avisar el</label><input id="fAvi" type="datetime-local" value="' + localISO(o.aviso_at) + '"></div><div><label for="fRep">Repetir</label>' + sel('fRep', [['', 'No repetir'], ['diario', 'Cada día'], ['semanal', 'Cada semana'], ['mensual', 'Cada mes']], o.repite) + '</div></div>';
    if (it && HIJOS[tipo]) {
      h += '<div class="hijos" id="fHijos"></div>';
    }
    if (it) h += CM.bloqueCompartir(it);
    h += '<p class="err" id="fErr"></p><div class="btns">' + (it && !CM.ajeno(it) ? '<button class="danger" id="fDel" type="button">' + CM.ico('basura', 16) + ' Borrar</button>' : '') + '<button class="ghost" data-cerrar type="button">Cancelar</button><button id="fOk" type="button">Guardar</button></div>';
    const d = modal(h, (dlg) => {
      const $$ = (x) => dlg.querySelector('#' + x);
      if (it && HIJOS[tipo]) pintarHijos(dlg, it);
      const r2 = $$('fRep2'); if (r2) r2.onclick = CM.tocarRep;
      const fuera = []; CM.verFotos(dlg, (id) => fuera.push(id));
      // Checklist de la tarea: se guarda junto con lo demás. Con ella, los pasos sueltos no se muestran (salvo que ya tenga).
      let P = CM.lista(o), D = dt.det || {}; const zp = $$('fPasos');
      const pintaP = () => {
        if (!zp) return;
        const hj = $$('fHijos'); if (hj) hj.hidden = P.length > 0 && !CM.hijos(it.id, 'tarea').length;
        zp.innerHTML = P.length ? '<h3>Checklist · ' + P.length + (P.length === 1 ? ' paso' : ' pasos') + '</h3><p class="sub">' + esc(P.slice(0, 4).join(' · ')) + (P.length > 4 ? '…' : '') + '</p><div class="f-ac"><button type="button" class="small ghost" data-p="ed">Cambiar pasos</button><button type="button" class="small ghost" data-p="no">Quitar</button></div>'
          : '<button type="button" class="small ghost" data-p="el">' + CM.ico('listas', 16) + ' Agregar una checklist</button>';
      };
      pintaP();
      if (zp) zp.onclick = async (e) => {
        const b = e.target.closest('[data-p]'); if (!b) return;
        if (b.dataset.p === 'no') { P = []; D = {}; pintaP(); return; }
        try { await cargarMod('checklist'); } catch (er) { window.CFX_ERRORES && CFX_ERRORES.falla(er, 'cm'); toast(er.message); return; }
        const pone = (p, det, t) => { P = p; if (det) D = det; if (t && !$$('fTit').value.trim()) $$('fTit').value = t; pintaP(); };
        if (b.dataset.p === 'ed') CM.mod.checklist.pasos(P, pone); else CM.mod.checklist.elegir(pone);
      };
      if (it) CM.activarCompartir(dlg, it);
      const tl = $$('fTel'); if (tl) tl.onblur = () => { tl.value = CM.telVer(tl.value); };
      if (it && $$('fDel')) $$('fDel').onclick = async () => { if (await A.confirmar('¿Borrar "' + (it.titulo || NOMBRE[tipo]) + '" y lo que depende de él?', 'Sí, borrar')) { dlg.close(); CM.del(it.id); } };
      $$('fOk').onclick = async () => {
        const v = (x) => { const e = $$(x); return e ? e.value : undefined; };
        const campos = {};
        const titulo = (v('fTit') || '').trim();
        if (!titulo && tipo !== 'nota') { $$('fErr').textContent = 'Escribe un título'; return; }
        campos.titulo = titulo;
        if (v('fCue') !== undefined) campos.cuerpo = v('fCue');
        if (v('fEst') !== undefined) campos.estado = v('fEst');
        if (v('fPri') !== undefined) campos.prioridad = Number(v('fPri'));
        if (v('fFec') !== undefined) campos.fecha = v('fFec') || null;
        if (v('fEsp') !== undefined) campos.espacio_id = v('fEsp') || null;
        if (v('fEti') !== undefined) campos.etiquetas = v('fEti').split(',').map((s) => s.trim()).filter(Boolean).slice(0, 8);
        if (v('fAvi') !== undefined) { campos.aviso_at = v('fAvi') ? new Date(v('fAvi')).toISOString() : null; campos.repite = v('fRep') || ''; }
        const nd = Object.assign({}, it ? (CM.get(it.id) || it).datos : dt), antesP = nd.p || [], okT = (nd.ok || []).map((k) => antesP[k]);
        if (zp) {
          if (P.length) { nd.p = P; nd.ok = P.map((s, k) => (okT.includes(s) ? k : -1)).filter((k) => k >= 0); nd.det = {}; P.forEach((s) => { if (D[s]) nd.det[s] = D[s]; }); if (!Object.keys(nd.det).length) delete nd.det; }
          else { delete nd.p; delete nd.ok; delete nd.det; }
        }
        if (fuera.length) { nd.fotos = (nd.fotos || []).filter((x) => !fuera.includes(x)); if (!nd.fotos.length) delete nd.fotos; }
        if (v('fDon') !== undefined) nd.donde = v('fDon').trim();
        if (v('fHor') !== undefined) { if (v('fHor')) nd.hora = v('fHor'); else delete nd.hora; }
        if (tl) {  // seguimiento: a quién escribirle
          const n = A.telNorm(tl.value), c = v('fCli').trim();
          if (tl.value.trim() && n.length < 10) { $$('fErr').textContent = 'Revisa el WhatsApp: le faltan números'; tl.focus(); return; }
          if (c) nd.cliente = c; else delete nd.cliente; if (n) nd.tel = n; else delete nd.tel;
        }
        if (v('fLis') !== undefined) { nd.lista = v('fLis').trim() || 'General'; nd.cant = v('fCan').trim(); nd.para = v('fPar').trim(); }
        if (r2) {
          const { on, rep: rp } = CM.leerRep(r2);
          if (rp.length) nd.rep = rp; else delete nd.rep;
          // Una hora o repetición necesita un día (sin él no avisa). "Cada mes" conserva el 31 aunque febrero la haya corrido al 28.
          if ((on.length || nd.hora) && !campos.fecha) campos.fecha = hoy();
          if (on.includes('mes')) nd.mes = dt.mes && it && it.fecha === campos.fecha ? dt.mes : Number(campos.fecha.slice(8)); else delete nd.mes;
        }
        campos.datos = nd;
        if (JSON.stringify(nd).length > 2900) { $$('fErr').textContent = 'La checklist es muy larga: acorta los pasos o sus detalles'; return; }
        try {
          // Marcarla como lista aquí es lo mismo que tacharla: si se repite, queda la próxima.
          const lista = it && tipo === 'tarea' && campos.estado === 'hecho' && it.estado !== 'hecho'; if (lista) delete campos.estado;
          if (it) { await CM.upd(it.id, campos); if (lista) await CM.completar(CM.get(it.id) || it); } else await CM.add(tipo, Object.assign({}, ini || {}, campos));
          CM.soltarFotos(fuera); dlg.close(); toast('Guardado');
        } catch (e) { window.CFX_ERRORES && CFX_ERRORES.falla(e, 'cm'); $$('fErr').textContent = e.message; }
      };
      const t = $$('fTit'); if (t && !it) t.focus();
    });
    return d;
  };
  /* ---------- Compartir con cuentas vinculadas ---------- */
  const SE_COMPARTE = ['pedido', 'tarea', 'proyecto', 'nota', 'idea', 'problema'];
  CM.vinculos = async (forzar) => { if (!CM._vinc || forzar) CM._vinc = await A.rpc('mis_vinculos').catch(() => []); return CM._vinc; };
  CM.bloqueCompartir = (it) => {
    if (!it || !SE_COMPARTE.includes(it.tipo)) return '';
    if (CM.ajeno(it)) return '<details class="comp"><summary class="sub">' + CM.ico('compartir', 14) + ' Historial</summary><div class="comp-h"></div></details>';
    return '<details class="comp"' + (CM.compartidoCon(it).length ? ' open' : '') + '><summary class="sub">' + CM.ico('compartir', 14) + ' Compartir' + (CM.compartidoCon(it).length ? ' (' + CM.compartidoCon(it).length + ')' : '') + '</summary>' +
      '<div class="chips comp-l"><span class="sub">Cargando…</span></div><div class="comp-h"></div></details>';
  };
  CM.activarCompartir = (dlg, it) => {
    const caja = dlg.querySelector('details.comp'); if (!caja) return;
    const hist = async () => {
      const L = await A.rpc('compartido_historial', { p_item: it.id }).catch(() => []);
      caja.querySelector('.comp-h').innerHTML = L.length ? '<ul class="comp-log">' + L.map((x) => '<li><b>' + esc(x.quien || '') + '</b> ' + esc(x.accion) + ' <span class="sub">' + A.hace(x.creado) + '</span></li>').join('') + '</ul>' : '';
    };
    const pintar = async () => {
      if (CM.ajeno(it)) return hist();
      const V = await CM.vinculos(true), con = CM.compartidoCon(it);
      caja.querySelector('.comp-l').innerHTML = V.length ? V.map((v) => '<button type="button" class="chip' + (con.includes(v.id) ? ' on' : '') + '" data-con="' + v.id + '">' + (con.includes(v.id) ? '✓ ' : '') + esc(v.nombre) + '</button>').join('')
        : '<span class="sub">Vincula una cuenta en Más → Cuentas vinculadas para compartirle cosas.</span>';
      hist();
    };
    caja.addEventListener('toggle', () => { if (caja.open) pintar(); });
    if (caja.open) pintar();
    caja.onclick = async (e) => {
      const b = e.target.closest('[data-con]'); if (!b) return;
      const si = !CM.compartidoCon(it).includes(b.dataset.con);
      try {
        await A.rpc('compartir', { p_item: it.id, p_con: b.dataset.con, p_si: si });
        const m = CM.comp.mios; m[it.id] = si ? CM.compartidoCon(it).concat(b.dataset.con) : CM.compartidoCon(it).filter((x) => x !== b.dataset.con);
        toast(si ? 'Compartido: le llegó un aviso' : 'Dejaste de compartirlo'); pintar(); CM.emit();
      } catch (er) { window.CFX_ERRORES && CFX_ERRORES.falla(er, 'cm'); toast(er.message); }
    };
  };
  CM.pillCompartido = (it) => CM.ajeno(it) ? '<span class="pill info">de ' + esc(CM.dueno(it) || 'otra cuenta') + '</span>' : CM.compartidoCon(it).length ? '<span class="pill">' + CM.ico('compartir', 12) + ' compartido</span>' : '';

  function pintarHijos(dlg, it) {
    const cont = dlg.querySelector('#fHijos'); if (!cont) return;
    const tipos = HIJOS[it.tipo];
    const lista = CM.items.filter((i) => i.padre === it.id && tipos.includes(i.tipo));
    cont.innerHTML = '<h3>' + (it.tipo === 'problema' ? 'Soluciones probadas o posibles' : 'Pasos') + '</h3>' +
      lista.map((h) => '<div class="fila"><button type="button" class="chk' + (h.hecho_at ? ' on' : '') + '" data-h="' + h.id + '" aria-label="Marcar">' + (h.hecho_at ? CM.ico('check', 14) : '') + '</button><span class="grow">' + esc(h.titulo) + '</span><button type="button" class="x" data-x="' + h.id + '" aria-label="Quitar">' + CM.ico('x', 14) + '</button></div>').join('') +
      '<div class="row" style="margin-top:8px"><input id="hNuevo" placeholder="Agregar…" maxlength="200"><button type="button" class="small" id="hAdd">Agregar</button></div>';
    cont.onclick = async (e) => { try {
      const b = e.target.closest('[data-h]'), x = e.target.closest('[data-x]');
      if (b) { const h = CM.get(b.dataset.h); await CM.upd(h.id, { estado: h.hecho_at ? 'abierto' : (h.tipo === 'solucion' ? 'resuelto' : 'hecho') }); pintarHijos(dlg, it); }
      else if (x) { await CM.del(x.dataset.x); pintarHijos(dlg, it); }
      else if (e.target.id === 'hAdd') {
        const t = dlg.querySelector('#hNuevo').value.trim(); if (!t) return;
        await CM.add(tipos[0], { titulo: t, padre: it.id, espacio_id: it.espacio_id });
        pintarHijos(dlg, it); const n = dlg.querySelector('#hNuevo'); if (n) n.focus();
      }
    } catch (er) { window.CFX_ERRORES && CFX_ERRORES.falla(er, 'cm'); toast(er.message); } };
    const n = cont.querySelector('#hNuevo'); if (n) n.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); cont.querySelector('#hAdd').click(); } };
  }

  /* ---------- Módulos y pestañas ---------- */
  const TABS = [['hoy', 'Hoy'], ['pedidos', 'Pedidos'], ['nuevo', 'Anotar'], ['pendientes', 'Pendientes'], ['mas', 'Más']];
  const VISTAS = ['hoy', 'pedidos', 'pendientes', 'estudio', 'mas'];
  // Direcciones viejas (avisos ya enviados, accesos guardados): llevan a donde quedó lo suyo.
  const VIEJAS = { listas: 'pedidos', tablero: 'pendientes', cerebro: 'pendientes', metas: 'pendientes', diario: 'hoy', panel: 'hoy' };
  CM.TABS = TABS;
  const cargados = {};
  function cargarMod(n) {
    if (CM.mod[n]) return Promise.resolve();
    if (cargados[n]) return cargados[n];
    cargados[n] = new Promise((ok, no) => {
      const s = document.createElement('script'); s.src = 'm-' + n + '.js?v=' + (global.BT_CONFIG.VERSION || '');
      s.onload = ok; s.onerror = () => { delete cargados[n]; no(new Error('No se pudo cargar la sección. Revisa tu conexión.')); };
      document.head.appendChild(s);
    });
    return cargados[n];
  }
  CM.cargarMod = cargarMod;
  // El formulario de pedidos vive en su módulo: se carga al abrirlo desde cualquier pantalla.
  CM.pedido = async (id, ini) => { try { await cargarMod('pedidos'); return CM.mod.pedidos.form(id, ini); } catch (e) { window.CFX_ERRORES && CFX_ERRORES.falla(e, 'cm'); toast(e.message); } };
  CM.actual = null;
  CM.pintar = () => {
    const n = CM.actual; if (!n || !CM.mod[n]) return;
    const el = document.getElementById('v-' + n);
    const y = scrollY;
    CM.mod[n].render(el); scrollTo(0, y);
  };
  CM.ir = async (n) => {
    n = String(n || '').split('?')[0];
    if (n === 'cerebro') CM.ui.sub = 'notas';
    n = VIEJAS[n] || n;
    if (n === 'nuevo') { if (!CM.actual) CM.ir('hoy'); CM.anotar(); return; }
    if (!VISTAS.includes(n) || (n === 'estudio' && (CM.cuenta || {}).rol !== 'admin')) n = 'hoy';  // 🎬 Estudio: solo el administrador
    // Al cambiar de sección, si pasaron más de 20 s se traen los datos (así aparece al tiro lo que te compartieron).
    if (Date.now() - (CM.sync || 0) > 20000) CM.cargar().then(() => CM.emit()).catch(() => {});
    document.querySelectorAll('.view').forEach((v) => v.classList.toggle('on', v.id === 'v-' + n));
    document.querySelectorAll('nav.tabs button[data-v]').forEach((b) => b.classList.toggle('on', b.dataset.v === (n === 'estudio' ? 'mas' : n)));
    if (location.hash !== '#' + n) history.replaceState(null, '', '#' + n);
    CM.actual = n; scrollTo(0, 0);
    try { await cargarMod(n); } catch (e) { window.CFX_ERRORES && CFX_ERRORES.falla(e, 'cm'); document.getElementById('v-' + n).innerHTML = '<p class="err">' + esc(e.message) + '</p>'; return; }
    if (CM.actual === n) CM.pintar();
  };
  // G113 b: el filtro de espacios (Todo · Trabajo · Personal · cada espacio) era una fila de chips que se salía a la derecha → 🗂️ CFX_CAJA del núcleo.
  CM.selectorEspacio = () => (esps().length < 2 ? '' : '<div id="segEsp" class="cfx-caja-esp"></div>');
  CM.alSelectorEspacio = (el) => {
    const s = el.querySelector('#segEsp'); if (!s) return;
    const l = esps(), ops = [{ id: 'todo', t: 'Todo', ico: CM.ico('listas', 20) }];
    if (l.some((e) => e.modo === 'trabajo')) ops.push({ id: 'modo:trabajo', t: 'Trabajo', ico: CM.ico('maletin', 20) });
    if (l.some((e) => e.modo === 'personal')) ops.push({ id: 'modo:personal', t: 'Personal', ico: CM.ico('casa', 20) });
    if (l.length > 2) l.forEach((e) => ops.push({ id: e.id, t: e.nombre, color: e.color || '#94a3b8' }));
    if (!global.CFX_CAJA) { s.innerHTML = ops.map((o) => '<button type="button" class="chip' + (CM.ui.esp === o.id ? ' on' : '') + '" data-e="' + esc(o.id) + '">' + esc(o.t) + '</button>').join(''); s.className = 'chips';
      s.onclick = (e) => { const b = e.target.closest('[data-e]'); if (b) { CM.ui.esp = b.dataset.e; CM.pintar(); } }; return; }
    global.CFX_CAJA.montar(s, { opciones: ops, actual: CM.ui.esp, titulo: 'Elige el área', aviso: 'Área · toca para cambiar', alElegir: (id) => { CM.ui.esp = id; CM.pintar(); } });
  };
  const listasUsadas = () => { const m = {}; CM.por('falta').forEach((i) => { const l = (i.datos && i.datos.lista) || 'General'; m[l] = Math.max(m[l] || 0, Date.parse(i.created_at) || 0); }); return Object.keys(m).sort((a, b) => m[b] - m[a]); };
  CM.listasUsadas = listasUsadas;
  function datalistListas() { return '<datalist id="dlListas">' + listasUsadas().map((l) => '<option value="' + esc(l) + '">').join('') + '</datalist>'; }
  /* ---------- Fotos: quedan SOLO en este teléfono (IndexedDB), nunca en el servidor ---------- */
  const FDB = () => new Promise((ok, no) => { const r = indexedDB.open('cm-fotos', 1); r.onupgradeneeded = () => r.result.createObjectStore('f'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const fop = async (modo, fn) => { const db = await FDB(); return new Promise((ok, no) => { const t = db.transaction('f', modo), q = fn(t.objectStore('f')); t.oncomplete = () => ok(q && q.result); t.onerror = () => no(t.error); }); };
  // Comprime la foto (máx. lado px, JPEG) y la guarda. Devuelve su id.
  CM.fotos = {
    async guardar(file, lado) {
      const url = URL.createObjectURL(file);
      const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('No se pudo leer la foto')); i.src = url; });
      const k = Math.min(1, (lado || 900) / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      const id = 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      await fop('readwrite', (s) => s.put({ d: c.toDataURL('image/jpeg', 0.78), w: c.width, h: c.height }, id));
      return id;
    },
    get: (id) => id ? fop('readonly', (s) => s.get(id)).catch(() => null) : Promise.resolve(null),
    borrar: (id) => id ? fop('readwrite', (s) => s.delete(id)).catch(() => {}) : Promise.resolve()
  };

  // G234 parte 5: fotos de una nota o tarea (llegan con "Compartir"). datos.fotos = [ids]; están solo en este teléfono.
  CM.soltarFotos = (ids) => { (ids || []).forEach((id) => { if (!CM.items.some((i) => JSON.stringify(i.datos || {}).includes(id))) CM.fotos.borrar(id); }); };
  CM.tiraFotos = (ids) => (ids && ids.length ? '<div class="fotos-t">' + ids.map((id) => '<span class="ft-c"><button type="button" class="ft" data-fv="' + esc(id) + '" aria-label="Ver la foto">' + CM.ico('camara', 18) + '</button><button type="button" class="x" data-fx="' + esc(id) + '" aria-label="Quitar la foto">' + CM.ico('x', 14) + '</button></span>').join('') + '</div>' : '');
  CM.verFotos = (d, alQuitar) => {
    d.querySelectorAll('[data-fv]').forEach(async (b) => {
      const f = await CM.fotos.get(b.dataset.fv);
      if (f) { b.style.backgroundImage = 'url(' + f.d + ')'; b.textContent = ''; }
      b.onclick = () => (f ? modal('<img class="foto-g" alt="Foto" src="' + f.d + '"><div class="btns"><button type="button" data-cerrar>Cerrar</button></div>') : toast('Esta foto está en el teléfono donde la guardaste'));
    });
    d.querySelectorAll('[data-fx]').forEach((b) => { b.onclick = () => { alQuitar(b.dataset.fx); b.closest('.ft-c').remove(); }; });
  };
  // Los links de una nota o tarea, para abrirlos con un toque.
  CM.links = (o) => { const L = [...new Set(((o.titulo || '') + '\n' + (o.cuerpo || '')).match(/https?:\/\/[^\s<>"']+/g) || [])].slice(0, 5); return L.length ? '<div class="f-ac">' + L.map((u) => '<a class="btn small ghost f-link" target="_blank" rel="noopener noreferrer" href="' + esc(u) + '">Abrir ' + esc(u.replace(/^https?:\/\/(?:www\.)?/, '').slice(0, 28)) + '</a>').join('') + '</div>' : ''; };

  CM.fotoPerfil = async () => { try { const f = await CM.fotos.get(localStorage.getItem('cm:fotoPerfil')); return f ? f.d : null; } catch (e) { return null; } };
  // La foto de perfil (solo en este teléfono) va en la cabecera común del núcleo.
  CM.pintarAvatar = async () => { const f = await CM.fotoPerfil(); const P = window.CFX_AYUDA_PEND; if (P) { P.foto = f || null; if (window.CFX_AYUDA) window.CFX_AYUDA.iniciar(P); } };

  /* ---------- Buscar en todo: tareas, notas, ideas, problemas, pedidos, recordatorios… ---------- */
  const sinTilde = CM.sinTilde = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  CM.buscar = function () {
    const d = modal('<h2>Buscar</h2><input id="bQ" type="search" placeholder="Escribe una palabra…" autocomplete="off"><div id="bR" class="busca-r"></div><div class="btns"><button class="ghost" data-cerrar type="button">Cerrar</button></div>');
    const q = d.querySelector('#bQ'), r = d.querySelector('#bR');
    const texto = (i) => sinTilde([i.titulo, i.cuerpo, i.datos && i.datos.nota, i.datos && (i.datos.items || []).map((x) => [x.que, x.color, x.nota].join(' ')).join(' '), i.datos && i.datos.lista, i.datos && i.datos.para, i.datos && i.datos.cliente, i.datos && (i.datos.p || []).join(' ')].join(' '));
    q.oninput = () => {
      const v = sinTilde(q.value.trim());
      if (v.length < 2) { r.innerHTML = '<p class="sub">Escribe al menos 2 letras.</p>'; return; }
      const L = CM.items.filter((i) => NOMBRE[i.tipo] && i.tipo !== 'solucion' && texto(i).includes(v)).sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 40);
      r.innerHTML = L.length ? L.map((i) => '<button type="button" class="res" data-id="' + i.id + '"><span class="pill">' + esc(NOMBRE[i.tipo] || i.tipo) + '</span><span class="grow">' + esc(i.titulo || (i.cuerpo || '').slice(0, 60)) + '</span>' + (CM.abierto(i) ? '' : CM.ico('check', 14)) + '</button>').join('') : '<p class="sub">Nada con "' + esc(q.value) + '".</p>';
    };
    r.onclick = (e) => { const b = e.target.closest('[data-id]'); if (b) { d.close(); CM.ficha(b.dataset.id); } };
    q.focus();
  };

  /* ---------- Completar: tacha y, si la tarea se repite, deja lista la siguiente ---------- */
  const FIN = { tarea: 'hecho', leccion: 'hecho', recordatorio: 'hecho', idea: 'elegida', problema: 'resuelto', pedido: 'hecho', proyecto: 'hecho', nota: 'hecho' };
  CM.FIN = FIN;
  /* Rutinas (G234): una tarea puede llevar su checklist en datos.p (pasos), datos.ok (tachados) y datos.det (detalle de cada uno). */
  CM.lista = (i) => ((i && i.tipo === 'tarea' && i.datos && i.datos.p) || []);
  CM.chipsRep = (id, d) => '<div class="chips a-rep" id="' + id + '">' + ['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((l, k) => '<button type="button" class="chip' + ((d.rep || []).includes(k + 1) ? ' on' : '') + '" data-d="' + (k + 1) + '" aria-label="' + ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'][k] + '">' + l + '</button>').join('') + '<button type="button" class="chip' + (d.mes ? ' on' : '') + '" data-d="mes">Cada mes</button></div>';
  // O días de la semana, o cada mes.
  CM.tocarRep = (e) => { const b = e.target.closest('[data-d]'); if (!b) return; b.classList.toggle('on'); e.currentTarget.querySelectorAll('[data-d]').forEach((x) => { if ((x.dataset.d === 'mes') !== (b.dataset.d === 'mes')) x.classList.remove('on'); }); };
  CM.leerRep = (z) => { const on = Array.from(z.querySelectorAll('.on')).map((b) => b.dataset.d); return { on, rep: on.filter((x) => x !== 'mes').map(Number) }; };
  // La próxima de cada tarea tiene siempre el mismo id (igual que rutina_siguiente en la base): marcarla dos veces, o en dos teléfonos, no la repite.
  const idProxima = async (id) => {
    if (!(global.crypto && crypto.subtle)) return CM.uuid();
    const b = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('rutina:' + id)));
    return Array.from(b.slice(0, 16)).map((x) => x.toString(16).padStart(2, '0')).join('').replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5');
  };
  CM.completar = async (it) => {
    // Recordatorio que se repite: tacharlo lo deja para la próxima vez (no se apaga).
    if (it.tipo === 'recordatorio' && it.repite && it.aviso_at) {
      const t = new Date(it.aviso_at);
      const d0 = t.getDate();
      while (t <= new Date()) { if (it.repite === 'mensual') { t.setDate(1); t.setMonth(t.getMonth() + 1); t.setDate(Math.min(d0, new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate())); /* 31 ene → 28 feb, no 3 mar */ } else t.setDate(t.getDate() + (it.repite === 'semanal' ? 7 : 1)); }
      await CM.upd(it.id, { estado: 'abierto', aviso_at: t.toISOString() }); toast('Listo. Te lo recuerdo de nuevo el ' + A.fCorta(iso(t))); return;
    }
    let otra = '';
    if (CM.seRepite(it) && !CM.ajeno(it)) {  // la de otra cuenta la deja lista la base, a nombre de su dueño
      const { hora, rep, mes, cliente, tel, det, fotos } = it.datos, f = CM.proxima(it.datos, it.fecha && it.fecha > hoy() ? it.fecha : hoy()), id = await idProxima(it.id);
      if (!CM.get(id) && !CM.items.some((x) => x.tipo === 'tarea' && x.titulo === it.titulo && x.fecha === f && x.estado !== 'hecho')) {
        // Nace con los pasos sin marcar. Los pasos sueltos de antes pasan a ser su checklist.
        const p = CM.lista(it).concat(CM.hijos(it.id, 'tarea').map((x) => x.titulo.slice(0, 90))).filter((s, k, L) => s && L.indexOf(s) === k).slice(0, 25);
        // Primero la próxima y después tachar: si se corta la red a la mitad, la rutina no se pierde.
        await CM.crear('tarea', { id, titulo: it.titulo, cuerpo: it.cuerpo || '', fecha: f, prioridad: it.prioridad, espacio_id: it.espacio_id, datos: Object.assign({ hora, cliente, tel, det, fotos }, p.length ? { p } : {}, mes ? { mes } : { rep }) });
        otra = f;
      }
    }
    await CM.upd(it.id, { estado: FIN[it.tipo] || 'hecho' });
    if (otra) toast('Listo. La próxima: ' + A.fCorta(otra));
  };

  /* ---------- Fila con casilla: la misma en Hoy y en Pendientes ---------- */
  CM.tituloDe = (i) => i.titulo || (i.cuerpo || '').trim().split('\n')[0].slice(0, 80) || '(sin título)';
  CM.chk = (i) => { const si = !CM.abierto(i); return '<button type="button" class="chk' + (si ? ' on' : '') + '" data-act="ok" data-id="' + i.id + '" aria-label="' + (si ? 'Desmarcar' : 'Marcar como listo') + '">' + (si ? CM.ico('check', 14) : '') + '</button>'; };
  // o.mover = atrasado: Listo · Hoy · Mañana | o.poner = sin fecha: Hoy · calendario | o.fecha = muestra el día | o.sinArea = ya va bajo el nombre del área
  CM.fila = (i, o) => {
    const ab = CM.abierto(i), h = CM.hora(i), d = i.datos || {}, e = CM.espacio(i.espacio_id), sub = [], mio = !CM.ajeno(i), b = (at, t) => '<button type="button" class="small ghost" data-id="' + i.id + '" ' + at + '>' + t + '</button>';
    if (i.tipo === 'pedido') sub.push((d.items || []).map((x) => x.que).slice(0, 3).join(', ') + (i.estado === 'listo' ? ' · listo para entregar' : ''));
    if (i.tipo === 'tarea' && d.cliente) sub.push(d.cliente);
    if (CM.repTxt(d)) sub.push(CM.repTxt(d));
    if (i.tipo === 'proyecto' && d.donde) sub.push(d.donde);
    const q = CM.lista(i); if (q.length) sub.push((d.ok || []).length + '/' + q.length + ' pasos');
    const p = CM.hijos(i.id, 'tarea'); if (p.length) sub.push(p.filter((x) => !CM.abierto(x)).length + '/' + p.length + ' pasos');
    // Seguimiento de un cliente: escribirle y, si no contesta (y ya tocaba), dejarlo para 2 días más.
    const seg = !ab || i.tipo !== 'tarea' ? '' : (d.tel ? b('data-act="wsp"', CM.ico('wsp', 15) + ' Escribirle') : '') + ((d.tel || d.cliente) && mio && CM.dia(i) <= hoy() ? b('data-act="mv" data-n="2"', 'No respondió: +2 días') : '');
    const pie = (i.tipo === 'proyecto' ? '<span class="pill info">Proyecto</span>' : '') + (ab && CM.haciendo(i) ? '<span class="pill warn">Haciendo</span>' : '') + (ab && i.prioridad === 2 ? '<span class="pill bad">Urgente</span>' : '') + CM.pillCompartido(i) + (d.fotos ? '<span class="sub" aria-label="Con foto">' + CM.ico('camara', 14) + '</span>' : '') +
      (e && !o.sinArea ? '<span class="pt"><i style="background:' + esc(e.color) + '"></i>' + esc(e.nombre) + '</span>' : '') + (ab && o.fecha ? '<span class="sub">' + A.fCorta(CM.dia(i)) + '</span>' : '');
    return '<div class="fila p-f' + (ab ? '' : ' hecha') + '">' + (o.mover ? '' : CM.chk(i)) + '<div class="grow"><button type="button" class="tit" data-act="ficha" data-id="' + i.id + '">' + (i.prioridad === 3 && ab ? CM.ico('estrella', 13) + ' ' : '') + esc((i.tipo === 'pedido' ? 'Entregar pedido de ' : '') + CM.tituloDe(i)) +
      (sub.filter(Boolean).length ? '<small class="muted">' + esc(sub.filter(Boolean).join(' · ')) + '</small>' : '') + '</button>' + (pie ? '<div class="f-pie">' + pie + '</div>' : '') +
      (o.mover || seg ? '<div class="f-ac">' + (o.mover ? b('data-act="ok"', CM.ico('check', 15) + ' Listo') + (mio ? b('data-act="mv" data-n="0"', 'Hoy') + b('data-act="mv" data-n="1"', 'Mañana') : '') : '') + seg + '</div>' : '') + '</div>' +
      (h && ab ? '<span class="hora">' + esc(h) + '</span>' : '') +
      (o.poner && mio ? b('data-act="mv" data-n="0"', 'Hoy') + '<label class="x f-cal" aria-label="Elegir fecha">' + CM.ico('calendario', 18) + '<input type="date" data-fe="' + i.id + '" aria-label="Elegir fecha"></label>' : '') + '</div>';
  };
  CM.pasarA = async (it, f) => {
    if (it.tipo !== 'recordatorio') await CM.upd(it.id, { fecha: f });
    else {  // recordatorio de antes: cambia el día y conserva la hora. Si esa hora ya pasó, no vuelve a sonar.
      const t = it.aviso_at ? new Date(it.aviso_at) : new Date(2000, 0, 1, 9), d = fechaDe(f); t.setFullYear(d.getFullYear(), d.getMonth(), d.getDate());
      await CM.upd(it.id, { aviso_at: t.toISOString(), estado: t > new Date() ? 'abierto' : 'avisado' });
    }
    toast(f === hoy() ? 'Quedó para hoy' : f === sumarDias(hoy(), 1) ? 'Quedó para mañana' : 'Quedó para el ' + A.fCorta(f));
  };
  CM.tocarFila = async (e) => {
    const c = e.target.closest('input[data-fe]'); if (c) { try { c.showPicker(); } catch (er) { /* el teléfono lo abre solo */ } return; }
    const b = e.target.closest('[data-act]'), it = b && CM.get(b.dataset.id); if (!it || b.disabled) return;
    try {
      if (b.dataset.act === 'ficha') { CM.ficha(it.id); return; }
      if (b.dataset.act === 'wsp') { const n = ((it.datos.cliente || '').trim().split(/\s+/)[0]); window.open(A.wa(it.datos.tel, 'Hola' + (n ? ' ' + n : '') + ', '), '_blank', 'noopener'); return; }
      b.disabled = true;  // dos toques seguidos cuentan una vez
      if (b.dataset.act === 'mv') await CM.pasarA(it, sumarDias(hoy(), Number(b.dataset.n)));
      else if (!CM.abierto(it)) await CM.upd(it.id, { estado: DEF[it.tipo] || 'abierto' });
      else { const otra = (CM.seRepite(it) && !CM.ajeno(it)) || (it.tipo === 'recordatorio' && it.repite); await CM.completar(it); if (!otra) toast(it.tipo === 'pedido' ? 'Pedido entregado' : 'Listo ✓'); }
    } catch (er) { window.CFX_ERRORES && CFX_ERRORES.falla(er, 'cm'); toast(er.message); } finally { b.disabled = false; }
  };
  CM.cambiaFecha = async (e) => {
    const c = e.target.closest('input[data-fe]'), it = c && c.value && CM.get(c.dataset.fe); if (!it) return;
    try { await CM.pasarA(it, c.value); } catch (er) { window.CFX_ERRORES && CFX_ERRORES.falla(er, 'cm'); toast(er.message); }
  };

  /* Anotar, entender y separar: app/anotar.js */
  /* ---------- G220 🧠 Asistente (núcleo CFX_IA): guarda en TUS tareas, recordatorios, notas e ideas de aquí (no en una lista aparte), siempre con un "Sí" ---------- */
  CM.conectarIA = async () => {
    if (!CM.cuenta) return;
    if (!global.CFX_IA && document.readyState !== 'complete') await new Promise((ok) => global.addEventListener('load', ok, { once: true }));
    if (!global.CFX_IA || !global.CFX_IA.ejecutor) return;
    const crear = async (tipo, o) => { await CM.crear(tipo, o); return {}; };
    const quitar = async (id) => { const { error } = await sb.from('items').delete().eq('id', id); if (error) throw new Error(A.friendly(error)); CM.items = CM.items.filter((i) => i.id !== id); CM.emit(); };
    const PER = { diario: 'dia', semanal: 'semana', mensual: 'mes' };
    const cuando = (i) => (i.tipo === 'recordatorio' ? i.aviso_at : i.fecha ? new Date(i.fecha + 'T' + ((i.datos && i.datos.hora) || '09:00')).toISOString() : null);
    const abiertos = () => CM.items.filter((i) => !i.hecho_at && i.estado !== 'hecho' && !CM.ajeno(i)), hora = (i) => (i.tipo === 'recordatorio' ? pad(new Date(i.aviso_at).getHours()) + ':' + pad(new Date(i.aviso_at).getMinutes()) : (i.datos && i.datos.hora) || '');
    const diaI = (i) => (i.tipo === 'recordatorio' ? (i.aviso_at ? iso(new Date(i.aviso_at)) : '') : i.fecha || '');
    global.CFX_IA.ejecutor({
      preguntas: [['¿Qué tengo hoy?', 'Tareas, pedidos y recordatorios'], ['¿Qué tengo esta semana?', 'Tu agenda'], ['mis notas', 'Lo que tienes anotado']],
      no: { venta: 'El Centro de Mando no lleva ventas: anótala en la app del negocio.', gasto: 'El Centro de Mando no lleva gastos: anótalo en la app del negocio.', fiado: 'El Centro de Mando no lleva fiados: anótalo en Billetera.', abono: 'El Centro de Mando no lleva fiados: anótalo en Billetera.' },
      notas: {
        // G234: lo que lleva hora es una tarea que avisa (ya no se crean "recordatorios" aparte).
        guardar: async (o) => {
          const c = o.cuando && new Date(o.cuando), f = c && iso(c);
          await CM.guardarAnotado(Object.assign({ id: o.id, titulo: o.texto, tipo: c || /^\s*(tengo que|hay que|no olvidar|pendiente)/i.test(o.dicho || '') ? 'tarea' : 'nota' },
            c ? { fecha: f, hora: pad(c.getHours()) + ':' + pad(c.getMinutes()), rep: o.repite === 'dia' ? [1, 2, 3, 4, 5, 6, 7] : o.repite === 'semana' ? [c.getDay() || 7] : [], mes: o.repite === 'mes' ? c.getDate() : 0 } : {}));
          return {};
        },
        borrar: (o) => quitar(o.id),
        lista: async () => abiertos().filter((i) => ['tarea', 'recordatorio', 'nota'].includes(i.tipo)).map((i) => ({ id: i.id, texto: (i.tipo === 'nota' ? '📝 ' : '') + (i.titulo || i.cuerpo.slice(0, 80)), cuando: cuando(i), repite: i.tipo === 'recordatorio' ? PER[i.repite] : !CM.seRepite(i) ? null : i.datos.mes ? 'mes' : i.datos.rep.length === 7 ? 'dia' : i.datos.rep.length === 1 ? 'semana' : null, c: i.created_at, n: i.tipo === 'nota' }))
          .sort((a, b) => (a.n - b.n) || (a.cuando ? 0 : 1) - (b.cuando ? 0 : 1) || String(a.cuando || b.c).localeCompare(String(b.cuando || a.c))).slice(0, 40),
        hecha: async (id) => { const it = CM.get(id); if (it) await CM.completar(it); return { ok: true }; }
      },
      responde: (n) => {
        if (/\b(gane|ganado|vendi|vendido|ventas|ingresos|plata|dinero|entro)\b/.test(n)) return { tema: 'dinero', titulo: '💰 Dinero', texto: 'La plata de tus apps se ve en el Panel → Dinero, con cada app conectada.' };
        if (!/\b(tengo|hay|toca|viene|agenda|pendientes?|atrasad[oa]s?|vence|entregar|entregas?)\b/.test(n)) return null;
        const h = hoy(), w = (fechaDe(h).getDay() + 6) % 7, R = /\batrasad|\bvencid/.test(n) ? ['Atrasado', '', sumarDias(h, -1)] : /pasado manana/.test(n) ? ['Pasado mañana', sumarDias(h, 2), sumarDias(h, 2)] : /\bmanana\b/.test(n) ? ['Mañana', sumarDias(h, 1), sumarDias(h, 1)]
          : /(proxima semana|semana que viene)/.test(n) ? ['La próxima semana', sumarDias(h, 7 - w), sumarDias(h, 13 - w)] : /semana/.test(n) ? ['Esta semana', h, sumarDias(h, 6 - w)] : /\bhoy\b|agenda|toca/.test(n) ? ['Hoy', h, h] : null;
        if (!R) return null;
        const L = abiertos().filter((i) => ['tarea', 'pedido', 'recordatorio'].includes(i.tipo) && diaI(i) && diaI(i) >= R[1] && diaI(i) <= R[2]).sort((a, b) => (diaI(a) + hora(a)).localeCompare(diaI(b) + hora(b)));
        const atr = R[0] === 'Hoy' ? abiertos().filter((i) => ['tarea', 'pedido'].includes(i.tipo) && i.fecha && i.fecha < h).length : 0;
        return { tema: 'agenda', titulo: '📅 ' + R[0], texto: (L.length ? 'Tienes ' + L.length + (L.length === 1 ? ' cosa:' : ' cosas:') : R[0] === 'Atrasado' ? 'No tienes nada atrasado.' : 'No tienes nada con fecha.') + (atr ? ' Además hay ' + atr + ' de días anteriores sin cerrar.' : ''),
          filas: L.slice(0, 12).map((i) => ({ t: i.titulo, d: (R[1] === R[2] ? '' : A.fCorta(diaI(i)) + ' ') + (hora(i) || (i.tipo === 'pedido' ? 'pedido' : '')) })) };
      },
      propias: [
        { k: 'tarea', ico: '✅', t: 'Tarea', ej: 'tarea: comprar tinta mañana',
          leer: (T) => {
            if (/\?\s*$/.test(T)) return null;
            const m = T.match(/^\s*(?:(?:nueva|crea(?:r|me)?|agrega(?:r|me)?|anota(?:r|me)?|pon(?:me)?)\s+)?(?:una?\s+)?(?:nueva\s+)?tarea\b[\s:,-]*(?:de\s+|para\s+)?(.*)$/i), pide = m && /^\s*(nueva|crea|agrega|anota|pon)/i.test(T);
            const r = CM.entender(m ? 'tarea ' + m[1] : T); if (m ? !m[1] && !pide : r.tipo !== 'tarea' || !r.dicho) return null;
            if (CM.separar(m ? m[1] : T).seguro) return { dice: 'Son varias cosas. Anótalas juntas con el ＋ y te las separo.' };
            const ops = [['n', 'No'], ['d', 'Todos los días'], ['s', 'Cada semana'], ['m', 'Cada mes']], v = r.mes ? 'm' : !r.rep ? 'n' : r.rep.length === 7 ? 'd' : r.rep.length === 1 ? 's' : r.rep.join('');
            if (v.length > 1) ops.push([v, CM.repTxt(r)]);
            return { campos: [{ k: 'titulo', t: 'Qué hay que hacer', tipo: 'texto', max: 200, v: r.titulo, falta: 'Escribe la tarea' }, { k: 'fecha', t: 'Fecha', tipo: 'fecha', v: r.fecha || '', opcional: true }, { k: 'hora', t: 'Hora (te aviso)', tipo: 'hora', v: r.hora || '', opcional: true },
              { k: 'rep', t: 'Se repite', tipo: 'lista', ops, v, opcional: true }] };
          },
          resumen: (v) => v.titulo + (v.fecha ? ' · ' + A.fCorta(v.fecha) : '') + (v.hora ? ' ' + v.hora : ''),
          hacer: async (v, o) => { const f = v.fecha || hoy(); await CM.guardarAnotado({ id: o.id, tipo: 'tarea', titulo: v.titulo, fecha: v.fecha, hora: v.hora, mes: v.rep === 'm' ? Number(f.slice(8)) : 0, rep: v.rep === 'd' ? [1, 2, 3, 4, 5, 6, 7] : v.rep === 's' ? [fechaDe(f).getDay() || 7] : /^\d/.test(v.rep || '') ? v.rep.split('').map(Number) : [] }); return {}; }, deshacer: (v, r, o) => quitar(o.id) },
        { k: 'idea', ico: '💡', t: 'Idea', ej: 'idea: vender packs de verano',
          leer: (T) => { const m = T.match(/^\s*(?:(?:nueva|agrega(?:r|me)?|anota(?:r|me)?|guarda(?:r|me)?)\s+)?(?:una?\s+|esta\s+)?idea\b\s*[:,-]?\s*(?:de\s+)?(.*)$/i); return m && m[1] ? { campos: [{ k: 'titulo', t: 'Tu idea', tipo: 'texto', max: 200, v: m[1][0].toUpperCase() + m[1].slice(1), falta: 'Escribe la idea' }] } : null; },
          resumen: (v) => v.titulo, hacer: (v, o) => crear('nota', { id: o.id, titulo: v.titulo.slice(0, 200), etiquetas: ['Idea'] }), deshacer: (v, r, o) => quitar(o.id) }
      ] });
    if (global.CFX_MENU && global.CFX_MENU.asistente) global.CFX_MENU.asistente();
  };

  global.addEventListener('hashchange', () => { const h = location.hash.slice(1).split('?')[0]; if (h && h !== CM.actual) CM.ir(h); });
})(window);
