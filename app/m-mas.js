/* Centro de Mando · Más: buscar, Asistente, áreas, avisos, cuentas vinculadas, mis datos, instalar y reparar. */
(function () {
  'use strict';
  const A = App, CM = window.CM, { esc, toast, modal, rpc, sb } = A;
  const DIAS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
  const mb = (b) => b < 1048576 ? Math.max(1, Math.round(b / 1024)) + ' KB' : (b / 1048576).toFixed(1).replace('.', ',') + ' MB';
  let uso = null;

  function espacioForm(e) {
    e = e || { nombre: '', color: '#3d63ff', modo: 'personal', horario: { dias: [1, 2, 3, 4, 5], desde: '09:00', hasta: '18:00' } };
    const hz = e.horario || {}, dd = hz.dias || [1, 2, 3, 4, 5];
    const d = modal('<h2>' + (e.id ? 'Editar área' : 'Nueva área') + '</h2><label>Nombre<input id="en" maxlength="40" value="' + esc(e.nombre) + '"></label><label>Color<input id="ec" type="color" value="' + esc(e.color) + '"></label>' +
      '<label>Tipo<select id="em"><option value="personal"' + (e.modo === 'personal' ? ' selected' : '') + '>Personal</option><option value="trabajo"' + (e.modo === 'trabajo' ? ' selected' : '') + '>Trabajo (con horario)</option></select></label>' +
      '<div id="eh"><p class="sub">Horario de trabajo de esta área.</p><div class="chips">' + DIAS.map((x, i) => '<label class="chip"><input type="checkbox" value="' + (i + 1) + '"' + (dd.includes(i + 1) ? ' checked' : '') + '> ' + x + '</label>').join('') + '</div>' +
      '<div class="dos"><label>Desde<input id="ed" type="time" value="' + esc(hz.desde || '09:00') + '"></label><label>Hasta<input id="ea" type="time" value="' + esc(hz.hasta || '18:00') + '"></label></div></div>' +
      '<div class="btns">' + (e.id ? '<button class="ghost" id="eb" type="button">Archivar</button>' : '') + '<button class="ghost" data-cerrar type="button">Cancelar</button><button id="eg" type="button">Guardar</button></div>');
    const vis = () => { d.querySelector('#eh').style.display = d.querySelector('#em').value === 'trabajo' ? '' : 'none'; };
    d.querySelector('#em').onchange = vis; vis();
    d.querySelector('#eg').onclick = async () => {
      const o = { nombre: d.querySelector('#en').value.trim(), color: d.querySelector('#ec').value, modo: d.querySelector('#em').value };
      if (!o.nombre) return toast('Ponle un nombre');
      o.horario = o.modo === 'trabajo' ? { dias: [].slice.call(d.querySelectorAll('#eh input[type=checkbox]:checked')).map((c) => +c.value), desde: d.querySelector('#ed').value, hasta: d.querySelector('#ea').value } : {};
      try {
        const r = e.id ? await sb.from('espacios').update(o).eq('id', e.id) : await sb.from('espacios').insert(o);
        if (r.error) throw new Error(A.friendly(r.error));
        d.close(); await CM.cargar(); CM.pintar();
      } catch (er) { window.CFX_ERRORES && CFX_ERRORES.falla(er, 'm-mas'); toast(er.message); }
    };
    const eb = d.querySelector('#eb'); if (eb) eb.onclick = async () => { try { const { error } = await sb.from('espacios').update({ archivado: true }).eq('id', e.id); if (error) throw new Error(A.friendly(error)); d.close(); await CM.cargar(); CM.pintar(); } catch (er) { window.CFX_ERRORES && CFX_ERRORES.falla(er, 'm-mas'); toast(er.message); } };
  }
  // Respaldo: Excel para leer (una hoja por tipo) o copia completa en .json (núcleo: respaldo.js).
  async function descargarTodo() {
    const [it, us] = await Promise.all([CM.todos(), A.q(sb.from('uso_dia').select('*'))]);
    const d = modal('<h2>' + CM.ico('bajar', 18) + ' Descargar mis datos</h2><p class="muted">' + it.length + ' registros. El Excel se lee fácil; la copia completa sirve para guardar todo tal cual.</p>' +
      '<div class="btns"><button type="button" class="ghost" data-f="json">Copia completa</button><button type="button" data-f="xlsx">Excel</button></div>');
    d.onclick = async (e) => {
      const b = e.target.closest('[data-f]'); if (!b) return;
      try {
      if (b.dataset.f === 'json') await CFX_RESPALDO.json('centro-de-mando', { exportado: new Date().toISOString(), espacios: CM.espacios, items: it, uso: us });
      else {
        const esp = Object.fromEntries((CM.espacios || []).map((x) => [x.id, x.nombre])), hojas = { Espacios: (CM.espacios || []).map((x) => ({ nombre: x.nombre, modo: x.modo, archivado: x.archivado })) };
        it.forEach((x) => { const k = x.tipo.charAt(0).toUpperCase() + x.tipo.slice(1); (hojas[k] = hojas[k] || []).push({ titulo: x.titulo, detalle: x.cuerpo, estado: x.estado, fecha: x.fecha, espacio: esp[x.espacio_id] || '', etiquetas: (x.etiquetas || []).join(', '), datos: Object.keys(x.datos || {}).length ? x.datos : '', creado: x.created_at, hecho: x.hecho_at }); });
        hojas['Uso por día'] = us.map((x) => ({ dia: x.dia, minutos_app: x.app_min, trabajo: x.trabajo_min, descanso: x.descanso_min, foco: x.foco_min, aperturas: x.aperturas }));
        await CFX_RESPALDO.excel('centro-de-mando', hojas);
      }
      d.close(); toast('Descargado');
      } catch (er) { window.CFX_ERRORES && CFX_ERRORES.falla(er, 'm-mas'); toast(er.message); }
    };
  }
  async function pintarVinc(el) {
    const cod = el.querySelector('#vCod'); if (!cod) return;
    try {
      const [c, V] = await Promise.all([rpc('vinculo_codigo'), CM.vinculos()]);
      cod.textContent = c;
      el.querySelector('#vL').innerHTML = V.length ? V.map((v) => '<div class="fila"><span class="tit grow">' + esc(v.nombre) + ' <span class="sub">' + esc(v.email) + '</span></span><button type="button" class="small ghost" data-act="desv" data-id="' + v.id + '" data-n="' + esc(v.nombre) + '">Desvincular</button></div>').join('')
        : 'Aún no te vinculas con nadie.';
    } catch (e) { window.CFX_ERRORES && CFX_ERRORES.falla(e, 'm-mas'); el.querySelector('#vL').textContent = e.message; }
  }
  // ---------- Más: menú común del núcleo (CFX_MENU, lista + hoja desde abajo). Aquí solo qué dibuja cada opción y sus botones (data-act). ----------
  const H = {
    vinc: () => '<p class="sub" style="margin-top:0">Comparte pedidos, tareas y notas con alguien que trabaja contigo. Nadie ve lo tuyo hasta que se vinculan con un código.</p>' +
      '<p>Tu código: <b id="vCod">…</b> <button type="button" class="small ghost" data-act="vcopiar">Copiar</button></p>' +
      '<div style="display:flex;gap:8px;align-items:center"><input id="vIn" style="flex:1;min-width:0;margin:0" maxlength="12" placeholder="Código (ej. ANA-1234)" autocapitalize="characters"><button type="button" data-act="vincular" style="flex:none">Vincular</button></div>' +
      '<div id="vL" class="sub">Cargando…</div>',
    espacios: () => CM.espacios.filter((e) => !e.archivado).map((e) => '<div class="fila"><i class="dot" style="background:' + esc(e.color) + '"></i><span>' + esc(e.nombre) + ' <span class="sub">' + (e.modo === 'trabajo' ? 'trabajo ' + esc((e.horario || {}).desde || '') + '–' + esc((e.horario || {}).hasta || '') : 'personal') + '</span></span><button type="button" class="x" data-act="esp" data-id="' + e.id + '" aria-label="Editar">' + CM.ico('lapiz', 16) + '</button></div>').join('') +
      '<button type="button" class="small ghost" data-act="nesp">+ Área</button>',
    avisos: () => { const p = CM.cuenta.prefs || {}; return '<label class="chk2"><input id="v1" type="checkbox"' + (p.insistir === false ? '' : ' checked') + '> Insistir si no tacho algo con hora (a los 15 min y a la hora)</label>' +
      '<label class="chk2"><input id="v2" type="checkbox"' + (p.cabeza === false ? '' : ' checked') + '> Preguntarme "¿Algo que anotar?" 2 veces al día</label>' +
      '<div class="dos"><label>1ª vez<input id="v3" type="time" value="' + esc(p.cabeza_h1 || '13:00') + '"></label><label>2ª vez<input id="v4" type="time" value="' + esc(p.cabeza_h2 || '20:30') + '"></label></div>' +
      '<label class="chk2"><input id="v5" type="checkbox"' + (p.plan_semana === false ? '' : ' checked') + '> Plan de la semana (domingo 20:00)</label>' +
      '<p class="sub">Siempre: lo de mañana a las 08:00 del día antes y lo de hoy 1 hora antes. Desde la notificación puedes tocar <b>Listo</b> o <b>1 hora más</b>.</p>' +
      '<button type="button" data-act="avisos">Guardar avisos</button>'; },
    datos: () => {
      return (uso ? '<p class="sub" style="margin-top:0">' + uso.items.toLocaleString('es-CL') + ' registros · ' + mb(uso.bytes) + '</p>' : '') +
        '<div style="display:flex;flex-wrap:wrap;gap:10px;margin:8px 0"><button type="button" class="small ghost" data-act="bajar">' + CM.ico('bajar', 15) + ' Descargar mis datos</button><button type="button" class="small ghost" data-act="depurar">Limpiar antiguos</button></div><p class="sub">Descarga primero; limpiar borra las tareas hechas hace más de 90 días.</p>' +
        '<div class="card peligro" style="margin-top:14px"><h3>Zona de riesgo</h3><button type="button" class="small ghost" data-act="borrar">Borrar todos mis datos</button></div>'; }
  };
  // Dibuja una opción en su hoja (z) y le da sus botones; volver a dibujar = mismo z (la hoja no se cierra).
  function hojaDe(k) {
    return (z) => {
      z.innerHTML = H[k]();
      if (k === 'vinc') pintarVinc(z);
      z.onclick = (e) => acciones(e, z, () => hojaDe(k)(z));
    };
  }
  async function acciones(e, z, redibujar) {
    const b = e.target.closest('[data-act]'); if (!b) return; const a = b.dataset.act, c = CM.cuenta, p = c.prefs || {};
    try {
      if (a === 'avisos') { await CM.guardarPrefs({ insistir: z.querySelector('#v1').checked, cabeza: z.querySelector('#v2').checked, cabeza_h1: z.querySelector('#v3').value || '13:00', cabeza_h2: z.querySelector('#v4').value || '20:30', plan_semana: z.querySelector('#v5').checked }); toast('Avisos guardados'); }
      else if (a === 'vcopiar') { await navigator.clipboard.writeText(z.querySelector('#vCod').textContent); toast('Código copiado'); }
      else if (a === 'vincular') { const r = await rpc('vincular', { p_codigo: z.querySelector('#vIn').value }); toast('Vinculado con ' + r.nombre); await CM.vinculos(true); pintarVinc(z); }
      else if (a === 'desv') { if (await A.confirmar('¿Desvincular a ' + b.dataset.n + '? Dejan de ver lo que se compartieron.', 'Desvincular')) { await rpc('desvincular', { p_otro: b.dataset.id }); await CM.vinculos(true); await CM.cargar(); pintarVinc(z); } }
      else if (a === 'esp') espacioForm(CM.espacio(b.dataset.id));
      else if (a === 'nesp') espacioForm();
      else if (a === 'bajar') await descargarTodo();
      else if (a === 'depurar') { if (await A.confirmar('¿Borrar las tareas hechas hace más de 90 días? Descarga tus datos antes.', 'Limpiar')) { const n = await rpc('mi_depurar', { p_dias: 90 }); toast(n + ' registros eliminados'); await CM.cargar(); try { uso = await rpc('mi_uso'); } catch (er) { /* sigue */ } redibujar(); } }
      else if (a === 'borrar') { if (await A.confirmar('Se borra todo lo que has anotado, también lo antiguo. No se puede deshacer.', 'Borrar todo')) { await rpc('mi_borrar_datos'); await CM.cargar(); toast('Datos borrados'); redibujar(); } }
    } catch (er) { window.CFX_ERRORES && CFX_ERRORES.falla(er, 'm-mas'); toast(er.message); }
  }
  async function render(el) {
    const c = CM.cuenta;
    if (!el.querySelector('#menuMas')) el.innerHTML = '<div class="titulo-v"><h2>Más</h2></div><div id="menuMas" data-cfx-menu></div>';
    const admin = c.rol === 'admin';
    try { uso = await rpc('mi_uso'); } catch (e) { /* sigue */ }
    const items = [
      { k: 'buscar', ico: CM.ico('lupa', 20), t: 'Buscar', d: 'Tareas, notas, pedidos y checklists', extra: 'ideas problemas lecciones', grupo: 'Lo tuyo', accion: () => CM.buscar() },
      admin && { k: 'estudio', ico: '🎬', t: 'Estudio', d: 'Ideas y plan de contenido', grupo: 'Lo tuyo', accion: () => CM.ir('estudio') },
      { k: 'espacios', ico: '🗂️', t: 'Áreas', d: 'Trabajo, personal y las que crees', extra: 'espacios horario', grupo: 'Configuración', abrir: hojaDe('espacios') },
      { k: 'avisos', ico: CM.ico('bell', 20), t: 'Avisos', d: 'Cuándo te recuerdo las cosas', extra: 'recordatorios notificaciones', grupo: 'Configuración', abrir: hojaDe('avisos') },
      { k: 'vinc', ico: CM.ico('compartir', 20), t: 'Cuentas vinculadas', d: 'Comparte con quien trabaja contigo', grupo: 'Configuración', abrir: hojaDe('vinc') },
      { k: 'datos', ico: CM.ico('bajar', 20), t: 'Mis datos', d: uso ? uso.items.toLocaleString('es-CL') + ' registros' : 'Descargar, limpiar o borrar', extra: 'descargar excel respaldo', grupo: 'Configuración', abrir: hojaDe('datos') },
      { k: 'tour', ico: '🧭', t: 'Ver guía', grupo: 'Cuenta y ayuda', accion: () => CM.tour() },
      A.pedirInstalar && { k: 'inst', ico: '📲', t: 'Instalar en el teléfono', grupo: 'Cuenta y ayuda', accion: async () => { if (!(await A.pedirInstalar())) toast('Usa "Agregar a pantalla de inicio" en el menú del navegador'); } },
      { k: 'reparar', ico: '🛠️', t: 'Reparar la app', d: 'No borra tus datos', dato: 'v' + BT_CONFIG.VERSION, grupo: 'Cuenta y ayuda', accion: async () => { if (await A.confirmar('Se vuelve a descargar la app en este teléfono. No se borra ningún dato.', 'Reparar')) A.repararApp(); } }
    ].filter(Boolean);
    window.CFX_MENU.montar(el.querySelector('#menuMas'), items, { ia: true });  // 🧠 Asistente: para todos (G234)
  }
  CM.mod.mas = { render };
})();
