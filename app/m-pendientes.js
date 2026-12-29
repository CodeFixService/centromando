/* Centro de Mando · Pendientes (G234, reemplaza al Tablero, Ideas, Problemas y Notas):
   Tareas sin fecha por área (y abajo las que tienen fecha más adelante) · Notas (ideas, problemas y lecciones de antes salen aquí, con su etiqueta) · Checklists. */
(function () {
  'use strict';
  const A = App, CM = window.CM, { esc, hoy, sumarDias, toast } = A;
  const ui = { v: 'tareas', q: '', ver: 60, abre: {} };
  const PEST = [['tareas', 'Tareas'], ['notas', 'Notas'], ['check', 'Checklists']];
  const NOTAS = ['nota', 'idea', 'problema', 'leccion'];
  const cab = () => '<div class="titulo-v"><h2>Pendientes</h2></div><div class="chips" data-cfx-pestanas>' + PEST.map((t) => '<button type="button" class="chip' + (ui.v === t[0] ? ' on' : '') + '" data-tv="' + t[0] + '">' + t[1] + '</button>').join('') + '</div>';
  const plega = (k, titulo, n, dentro) => (n ? '<details class="card plega" data-pl="' + k + '"' + (ui.abre[k] ? ' open' : '') + '><summary>' + titulo + ' <span class="pill">' + n + '</span></summary>' + dentro() + '</details>' : '');

  function tareas() {
    const h = hoy(), T = CM.items.filter((i) => ['tarea', 'proyecto', 'recordatorio'].includes(i.tipo) && CM.enEsp(i) && CM.suelta(i)), ab = T.filter(CM.abierto);
    const sin = ab.filter((i) => !CM.dia(i)).sort((a, b) => CM.haciendo(b) - CM.haciendo(a) || (b.prioridad || 0) - (a.prioridad || 0) || a.created_at.localeCompare(b.created_at));
    const con = ab.filter((i) => CM.dia(i) > h).sort((a, b) => CM.dia(a).localeCompare(CM.dia(b)) || (CM.hora(a) || '99').localeCompare(CM.hora(b) || '99'));
    const desde = sumarDias(h, -14), listas = T.filter((i) => !CM.abierto(i) && CM.diaDe(i.hecho_at) >= desde).sort((a, b) => b.hecho_at.localeCompare(a.hecho_at)).slice(0, 30);
    // Una tarjeta por área, en el orden de sus áreas; al final lo que no tiene.
    const g = CM.espacios.map((e) => [e, sin.filter((i) => i.espacio_id === e.id)]).concat([[null, sin.filter((i) => !CM.espacio(i.espacio_id))]]).filter((x) => x[1].length);
    return CM.selectorEspacio() + CM.cajaAnotar('tarea') +
      (g.length ? g.map((x) => '<div class="card sec-c"><h3 class="sec-h">' + (x[0] ? '<i class="dot" style="background:' + esc(x[0].color) + '"></i> ' + esc(x[0].nombre) : 'Sin área') + ' <span class="pill">' + x[1].length + '</span></h3>' + x[1].map((i) => CM.fila(i, { poner: true, sinArea: true })).join('') + '</div>').join('')
        : '<div class="card"><p class="empty">Nada pendiente sin fecha.</p></div>') +
      plega('con', 'Con fecha', con.length, () => con.map((i) => CM.fila(i, { fecha: true })).join('')) +
      plega('listas', 'Listas hace poco', listas.length, () => listas.map((i) => CM.fila(i, {})).join(''));
  }

  const ETQ = { idea: 'Idea', problema: 'Problema', leccion: 'Lección' };
  function nota(i) {
    const e = CM.espacio(i.espacio_id), et = (ETQ[i.tipo] ? [ETQ[i.tipo]] : []).concat(i.etiquetas || []), ab = CM.abierto(i);
    return '<div class="fila p-f' + (ab ? '' : ' hecha') + '">' + CM.chk(i) + '<div class="grow"><button type="button" class="tit" data-act="ficha" data-id="' + i.id + '">' + esc(CM.tituloDe(i)) +
      (i.titulo && i.cuerpo ? '<small class="muted">' + esc(i.cuerpo.replace(/\s+/g, ' ').slice(0, 120)) + '</small>' : '') + '</button><div class="f-pie">' + et.map((t) => '<span class="pill">' + esc(t) + '</span>').join('') + CM.pillCompartido(i) + ((i.datos || {}).fotos ? '<span class="sub" aria-label="Con foto">' + CM.ico('camara', 14) + '</span>' : '') +
      (e ? '<span class="pt"><i style="background:' + esc(e.color) + '"></i>' + esc(e.nombre) + '</span>' : '') + '<span class="sub">' + A.fCorta(CM.diaDe(i.created_at)) + '</span>' +
      (ab && !CM.ajeno(i) ? '<button type="button" class="small ghost" data-act="aTarea" data-id="' + i.id + '">Pasar a tarea</button>' : '') + '</div></div></div>';
  }
  function listaNotas() {
    const q = CM.sinTilde(ui.q.trim()), L = CM.items.filter((i) => NOTAS.includes(i.tipo) && CM.enEsp(i) && (!q || CM.sinTilde([i.titulo, i.cuerpo, ETQ[i.tipo], (i.etiquetas || []).join(' ')].join(' ')).includes(q))).sort((a, b) => b.created_at.localeCompare(a.created_at));
    const ab = L.filter(CM.abierto), ce = L.filter((i) => !CM.abierto(i));
    return (ab.length ? '<div class="card sec-c">' + ab.slice(0, ui.ver).map(nota).join('') + (ab.length > ui.ver ? '<button type="button" class="small ghost" data-act="mas">Ver ' + (ab.length - ui.ver) + ' más</button>' : '') + '</div>'
      : '<div class="card"><p class="empty">' + (q ? 'Nada con "' + esc(ui.q.trim()) + '".' : 'Aquí van las notas y las ideas.') + '</p></div>') + plega('cerradas', 'Archivadas', ce.length, () => ce.slice(0, 60).map(nota).join(''));
  }
  const notas = () => CM.selectorEspacio() + CM.cajaAnotar('nota') + '<input id="nQ" type="search" placeholder="Buscar en las notas…" aria-label="Buscar en las notas" maxlength="60" autocomplete="off" value="' + esc(ui.q) + '"><div id="nL">' + listaNotas() + '</div>';

  // La nota se vuelve tarea (la misma, no una copia): conserva el texto, el área y con quién se compartió.
  async function aTarea(it) {
    const sol = CM.hijos(it.id, 'solucion').map((s) => 'Solución: ' + s.titulo), t = CM.tituloDe(it);
    await CM.upd(it.id, { tipo: 'tarea', estado: 'abierto', titulo: t.slice(0, 200), cuerpo: [it.cuerpo].concat(sol).filter(Boolean).join('\n').slice(0, 4000) });
    toast('Ahora es una tarea, sin fecha');
  }

  function render(el) {
    if (CM.ui.sub) { ui.v = PEST.some((t) => t[0] === CM.ui.sub) ? CM.ui.sub : 'tareas'; CM.ui.sub = null; }
    if (ui.v === 'check') {
      if (CM.mod.checklist) CM.mod.checklist.render(el, cab());
      else { el.innerHTML = cab() + '<p class="sub">Cargando…</p>'; CM.cargarMod('checklist').then(() => CM.pintar()).catch((e) => { window.CFX_ERRORES && CFX_ERRORES.falla(e, 'm-pendientes'); toast(e.message); }); }
    } else {
      // Si se vuelve a pintar mientras se escribe en el buscador, el cursor sigue ahí.
      const q0 = document.activeElement && document.activeElement.id === 'nQ' ? document.activeElement.selectionStart : -1;
      el.innerHTML = cab() + (ui.v === 'notas' ? notas() : tareas());
      CM.alSelectorEspacio(el);
      const q = el.querySelector('#nQ');
      if (q) { q.oninput = () => { ui.q = q.value; ui.ver = 60; el.querySelector('#nL').innerHTML = listaNotas(); }; if (q0 >= 0) { q.focus(); q.setSelectionRange(q0, q0); } }
      el.onclick = async (e) => {
        const b = e.target.closest('[data-act="aTarea"],[data-act="mas"]'); if (!b) return CM.tocarFila(e);
        if (b.dataset.act === 'mas') { ui.ver += 100; CM.pintar(); return; }
        try { await aTarea(CM.get(b.dataset.id)); } catch (er) { window.CFX_ERRORES && CFX_ERRORES.falla(er, 'm-pendientes'); toast(er.message); }
      };
    }
    el.onchange = CM.cambiaFecha;
    el.querySelectorAll('[data-tv]').forEach((b) => { b.onclick = (e) => { e.stopPropagation(); ui.v = b.dataset.tv; CM.pintar(); }; });
  }
  // Las secciones plegadas recuerdan si estaban abiertas ("toggle" no sube: se escucha al bajar).
  document.addEventListener('toggle', (e) => { const k = e.target.dataset && e.target.dataset.pl; if (k) ui.abre[k] = e.target.open; }, true);
  CM.mod.pendientes = { render };
})();
