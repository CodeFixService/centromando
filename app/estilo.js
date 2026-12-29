/* Centro de Mando · estilo personal, guía y animaciones. */
(function () {
  'use strict';
  const A = App, CM = window.CM, { esc, modal, rpc } = A;
  const pr = () => CM.cuenta.prefs || (CM.cuenta.prefs = {});
  CM.COLORES = ['#3d63ff', '#7c4dff', '#e0457b', '#ef5b5b', '#f08a24', '#e0b020', '#2fb67c', '#16a6b6'];
  CM.AVATARES = ['🦁', '🐺', '🦅', '🐯', '🦊', '🐼', '🚀', '⚡', '🔥', '🌱', '🧠', '🎯', '🏆', '💎', '🌙', '☀️', '🛠️', '🎸'];
  CM.guardarPrefs = async (parcial) => {
    Object.assign(pr(), parcial);
    CM.aplicarTema();
    await rpc('mi_perfil_guardar', { p_nombre: CM.cuenta.nombre, p_telefono: CM.cuenta.telefono, p_prefs: parcial });
  };
  // Perfil común del núcleo (ayuda.js → CFX_PERFIL): aquí solo cómo guarda el Centro de Mando.
  const pf = () => CM.cuenta.prefs || {};
  window.CFX_PERFIL_APP = {
    __proto__: App.perfil,
    foto: () => CM.fotoPerfil(),
    // La foto de perfil queda solo en este teléfono (no ocupa el servidor).
    guardarFoto: async (f) => {
      const vieja = localStorage.getItem('cm:fotoPerfil');
      if (f) localStorage.setItem('cm:fotoPerfil', await CM.fotos.guardar(f, 320)); else localStorage.removeItem('cm:fotoPerfil');
      if (vieja) CM.fotos.borrar(vieja);
      CM.pintarAvatar();
    },
    iconos: CM.AVATARES, icono: () => pf().avatar || '🙂',
    guardar: async (d) => {
      CM.cuenta.nombre = d.nombre || CM.cuenta.nombre;
      if (d.icono && d.icono !== pf().avatar) await CM.guardarPrefs({ avatar: d.icono });
      else await rpc('mi_perfil_guardar', { p_nombre: CM.cuenta.nombre, p_telefono: CM.cuenta.telefono });
    },
    colores: CM.COLORES, libre: true, color: () => pf().color || CM.COLORES[0], probarColor: (c) => { const r = document.documentElement.style; r.setProperty('--brand', c); r.setProperty('--c1', c); }, guardarColor: (c) => CM.guardarPrefs({ color: c }),
    modo: () => pf().tema || 'auto', guardarModo: (m) => CM.guardarPrefs({ tema: m })
  };
  CM.aplicarTema = () => {
    const p = pr(), r = document.documentElement;
    if (/^#[0-9a-f]{6}$/i.test(p.color || '')) { r.style.setProperty('--brand', p.color); r.style.setProperty('--c1', p.color); /* G172: la barra del celular la pinta el núcleo (ayuda.js pintarBarraCel) */ }
    if (p.tema === 'claro' || p.tema === 'oscuro') r.dataset.theme = p.tema === 'claro' ? 'light' : 'dark'; else delete r.dataset.theme;
  };

  /* Confeti liviano (sin librerías) */
  CM.confeti = (x, y) => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const cs = ['#3d63ff', '#2fb67c', '#f5b942', '#ef5b5b', '#e0457b'], w = document.createElement('div'); w.className = 'conf'; w.style.left = x + 'px'; w.style.top = y + 'px';
    for (let i = 0; i < 14; i++) { const s = document.createElement('i'), a = Math.random() * 6.28, r = 40 + Math.random() * 60; s.style.cssText = 'background:' + cs[i % 5] + ';--dx:' + Math.cos(a) * r + 'px;--dy:' + (Math.sin(a) * r - 30) + 'px;'; w.appendChild(s); }
    document.body.appendChild(w); setTimeout(() => w.remove(), 900);
  };
  document.addEventListener('click', (e) => { const b = e.target.closest('.chk'); if (b && !b.classList.contains('on')) { const r = b.getBoundingClientRect(); CM.confeti(r.left + r.width / 2, r.top + r.height / 2); } }, true);
  CM.tour = () => {
    const S = [['＋ Anotar', 'Escribe o dicta desde cualquier parte: "mañana a las 10 llamar a Maya, el viernes entregar el pedido de Ana". Te muestra qué entendió y lo corriges con un toque. En Android también puedes compartir hacia aquí un texto, un link o una foto.'],
      ['Hoy', 'Solo el día: lo atrasado (Listo, Hoy o Mañana), lo de hoy por hora con tus entregas, y una línea con lo de mañana.'],
      ['Pendientes', 'Tareas sin fecha por área, tus notas y tus checklists. Con un toque le pones fecha, y una nota la pasas a tarea. Una checklist se puede repetir: cada vez sale sin marcar.'],
      ['Pedidos', 'Para quién, qué, cuándo se entrega, abono y total. Con PDF y aviso por WhatsApp.'],
      ['Más', 'Buscar en todo, el Asistente, tus áreas, los avisos y tus datos.']];
    let i = 0;
    const d = modal('<div id="tb"></div><div class="btns"><button class="ghost" data-cerrar type="button">Cerrar</button><button id="tn" type="button">Siguiente</button></div>');
    const pinta = () => { d.querySelector('#tb').innerHTML = '<h2>' + (i + 1) + '/' + S.length + ' · ' + esc(S[i][0]) + '</h2><p>' + esc(S[i][1]) + '</p>'; d.querySelector('#tn').textContent = i === S.length - 1 ? 'Listo' : 'Siguiente'; };
    d.querySelector('#tn').onclick = () => { if (i === S.length - 1) { d.close(); return; } i++; pinta(); }; pinta();
  };
  // G217: el recorrido espera a que se cierren las otras ventanas (tapaba los términos que hay que aceptar).
  CM.turnoTour = () => { if (document.querySelector('dialog[open]')) { setTimeout(CM.turnoTour, 1500); return; } try { localStorage.setItem('cm:tour', '1'); } catch (e) { /* sin storage */ } CM.tour(); };
  CM.primerTour = () => { try { if (!localStorage.getItem('cm:tour') && pr().guia !== 'ok') { setTimeout(CM.turnoTour, 900); } } catch (e) { /* sin storage */ } };
})();
