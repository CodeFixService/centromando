/* Centro de Mando · Hoy (G234): solo el día. Anotar → Atrasado (Listo · Hoy · Mañana) → Hoy por hora, con lo que se entrega → una línea con lo de mañana.
   Junta todas las áreas. Lo que no tiene fecha y lo que viene después está en Pendientes. */
(function () {
  'use strict';
  const A = App, CM = window.CM, { esc, hoy, sumarDias, toast } = A;
  const ui = { man: false, ver: {} }, TIPOS = ['tarea', 'proyecto', 'recordatorio', 'pedido'];
  const orden = (a, b) => (CM.hora(a) || '99').localeCompare(CM.hora(b) || '99') || (b.prioridad || 0) - (a.prioridad || 0) || a.created_at.localeCompare(b.created_at);
  const corto = (i) => i.tipo === 'pedido' ? 'Entregar pedido de ' + i.titulo : CM.tituloDe(i);

  function seccion(k, titulo, L, opc) {
    if (!L.length) return '';
    const n = L.filter(CM.abierto).length, ver = ui.ver[k] ? L.length : 20;
    return '<div class="card sec-c' + (opc.mal ? ' mal' : '') + '"><h3 class="sec-h">' + titulo + (n ? ' <span class="pill' + (opc.mal ? ' bad' : '') + '">' + n + '</span>' : '') + '</h3>' + L.slice(0, ver).map((i) => CM.fila(i, opc)).join('') +
      (L.length > ver ? '<button type="button" class="small ghost" data-mas="' + k + '">Ver ' + (L.length - ver) + ' más</button>' : '') + '</div>';
  }
  function render(el) {
    const h = hoy(), m = sumarDias(h, 1), I = CM.items.filter((i) => TIPOS.includes(i.tipo) && CM.dia(i));
    const atras = I.filter((i) => CM.abierto(i) && CM.dia(i) < h).sort((a, b) => CM.dia(a).localeCompare(CM.dia(b)) || orden(a, b));
    // Lo tachado hoy se queda abajo, por si se tocó sin querer.
    const deHoy = I.filter((i) => (CM.abierto(i) ? CM.dia(i) === h : CM.diaDe(i.hecho_at) === h && CM.dia(i) <= h)).sort((a, b) => !CM.abierto(a) - !CM.abierto(b) || orden(a, b));
    const man = I.filter((i) => CM.abierto(i) && CM.dia(i) === m).sort(orden);
    const fecha = new Date().toLocaleDateString('es-CL', { weekday: 'long', day: 'numeric', month: 'long' });

    let x = '<div class="titulo-v"><h2 class="h-dia">' + esc(fecha) + '</h2></div>' + CM.cajaAnotar();
    x += seccion('atras', 'Atrasado', atras, { mal: true, mover: true, fecha: true });
    x += seccion('hoy', 'Hoy', deHoy, {}) || '<div class="card"><p class="empty">' + (atras.length ? 'Nada más para hoy.' : 'Nada para hoy.') + '</p></div>';
    if (man.length) x += '<div class="card sec-c"><button type="button" class="man-l" data-man aria-expanded="' + ui.man + '"><b>Mañana · ' + man.length + '</b>' + (ui.man ? '' : '<span>' + esc(man.map((i) => (CM.hora(i) ? CM.hora(i) + ' ' : '') + corto(i)).join(', ')) + '</span>') + '<i class="flecha' + (ui.man ? ' on' : '') + '">' + CM.ico('der', 16) + '</i></button>' + (ui.man ? man.map((i) => CM.fila(i, {})).join('') : '') + '</div>';
    if (CM.cuenta.rol === 'admin') x += '<div id="hAvisos"></div>';
    el.innerHTML = x;
    // Lo de CodeFix (pagos por aprobar, soporte y fallas) llega después, sin frenar la pantalla. Si no carga, no se ve nada.
    if (CM.cuenta.rol === 'admin') { if (CM.mod.avisos) CM.mod.avisos.render(el.querySelector('#hAvisos')); else setTimeout(() => CM.cargarMod('avisos').then(() => { const z = document.getElementById('hAvisos'); if (z) CM.mod.avisos.render(z); }).catch(() => {}), 600); }

    el.onclick = (e) => {
      const b = e.target.closest('[data-mas],[data-man]');
      if (!b) return CM.tocarFila(e);
      if (b.dataset.mas) ui.ver[b.dataset.mas] = true; else ui.man = !ui.man;
      CM.pintar();
    };
  }
  CM.mod.hoy = { render };
})();
