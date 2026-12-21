/* CodeFix · Núcleo · 🪶 Páginas públicas livianas (G213 parte 3). Mismo archivo en cada repositorio.
   Las páginas que abre un cliente desde un link (/t/, /r/, /b/, /c/…: lista PUBLICAS en sincronizar.py) enlazan solo los archivos cortos del núcleo.
   Los que faltan vienen escritos en su etiqueta: <script defer src="…/publica.js" data-falta="instalar barra ayuda …"> (la escribe sincronizar.py).
     · al partir, sin frenar la página: instalar, barra, ayuda y datos (cambian cómo se ve la página aunque no haya cuenta);
     · al escribir en un campo: voz · al tocar un 📋 [data-cfx-copiar]: vitrina;
     · con sesión iniciada (o al entrar en la misma página: ayuda.js iniciar) → TODOS, en el orden de siempre: nada se pierde;
     · lo demás, nunca se baja salvo que la página lo pida:
   CFX_PUBLICA.traer('pagos') → promesa (ya cargado = al tiro; si falla, la próxima vez lo intenta de nuevo)
   CFX_PUBLICA.todo()         → promesa que siempre termina (.completa = true), aunque alguno falle.
   La página que necesita un archivo a pedido espera a CFX_LISTO antes de mirar CFX_PUBLICA; si lo usa SIEMPRE, va en PUBLICAS y queda enlazado. */
(function () {
  'use strict';
  if (window.CFX_PUBLICA) return;
  const d = document, yo = d.currentScript, DIR = yo.src.replace(/[^/]*$/, ''), FALTA = (yo.dataset.falta || '').split(' ').filter(Boolean);
  const YA = ['instalar', 'barra', 'ayuda', 'datos'], carga = {};
  const traer = (n) => {
    if (!FALTA.includes(n)) return Promise.resolve();
    return carga[n] || (carga[n] = new Promise((ok, mal) => {
      const s = d.createElement('script'); s.src = DIR + n + '.js'; s.async = false;  // async = false: corren en el orden en que se piden
      s.onload = () => ok();
      s.onerror = () => { s.remove(); delete carga[n]; mal(new Error('No se pudo abrir. Revisa tu conexión y toca de nuevo.')); };
      d.head.appendChild(s);
    }));
  };
  const varios = (l) => Promise.all(l.map((n) => traer(n).catch(() => { /* el capturador (errores.js) ya anota el archivo que no cargó */ })));
  let todos = null;
  const P = window.CFX_PUBLICA = { completa: false, traer, todo: () => todos || (todos = varios(FALTA).then(() => { P.completa = true; })) };
  // La sesión guardada de cada app: bt-auth, cfx-auth, barb-auth, lc-auth.
  const conSesion = () => { try { return Object.keys(localStorage).some((k) => /-auth(-token)?$/.test(k) && localStorage.getItem(k)); } catch (e) { return false; } };
  if (conSesion()) P.todo(); else varios(YA.filter((n) => FALTA.includes(n)));

  const alEscribir = (e) => {
    const c = e.target; if (!c || !/^(INPUT|TEXTAREA)$/.test(c.tagName)) return;
    d.removeEventListener('focusin', alEscribir);
    if (window.CodeFixVoz) return;
    traer('voz').then(() => { if (d.activeElement === c) c.dispatchEvent(new FocusEvent('focusin', { bubbles: true })); }, () => d.addEventListener('focusin', alEscribir));
  };
  d.addEventListener('focusin', alEscribir);
  if (d.activeElement) alEscribir({ target: d.activeElement });  // el campo ya tenía el cursor (autofocus)
  d.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-cfx-copiar]'); if (!b || window.CodeFixVitrina) return;
    traer('vitrina').then(() => b.click(), (er) => { if (window.CFX_AVISO) window.CFX_AVISO('⚠️ ' + er.message); });
  });
})();
