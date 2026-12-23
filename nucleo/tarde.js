/* CodeFix · Núcleo · 🚀 Archivos que llegan después de los datos (G227 parte 3). Mismo archivo en cada repositorio.
   Las páginas de TARDE (sincronizar.py) no enlazan pagos, vitrina, respaldo ni modulos (~63 KB): al abrir casi nunca se usan y le quitaban lugar a los datos.
   Vienen escritos en su etiqueta: <script defer src="…/tarde.js" data-falta="pagos vitrina respaldo modulos"> (la escribe sincronizar.py).
     · se bajan solos y sin frenar nada con el primer toque o tecla, o 4 s después de abrir (así también quedan listos sin internet);
     · mientras tanto hay suplentes con los mismos nombres (CFX_PAGOS, CFX_COBRO, CFX_RESPALDO, CodeFixVitrina, CFX_MODULOS_TIENDA):
       al llamarlos traen su archivo y hacen lo mismo de siempre. Al llegar el archivo, lo de verdad ocupa su lugar.
     · los suplentes devuelven promesas. Lo que necesita la respuesta AL TIRO (CFX_TIPO, CodeFixVitrina.leer, .horarioTexto, .redes.RED…) NO tiene suplente:
       antes va  if (window.CFX_TARDE) await CFX_TARDE.traer('vitrina');
   CFX_TARDE.traer('pagos') → promesa (ya cargado = al tiro; si falla avisa, y la próxima vez lo intenta de nuevo) · CFX_TARDE.todo() → siempre termina. */
(function () {
  'use strict';
  if (window.CFX_TARDE) return;
  const d = document, w = window, yo = d.currentScript, DIR = yo.src.replace(/[^/]*$/, ''), FALTA = (yo.dataset.falta || '').split(' ').filter(Boolean), carga = {};
  const traer = (n) => {
    if (!FALTA.includes(n)) return Promise.resolve();
    return carga[n] || (carga[n] = new Promise((ok, mal) => {
      const s = d.createElement('script'); s.src = DIR + n + '.js'; s.async = false;
      s.onload = () => ok();
      s.onerror = () => { s.remove(); delete carga[n]; mal(new Error('No se pudo abrir. Revisa tu conexión y toca de nuevo.')); };
      d.head.appendChild(s);
    }));
  };
  let todos = null;
  const todo = () => todos || (todos = Promise.all(FALTA.map((n) => traer(n).catch(() => { todos = null; /* el capturador (errores.js) ya anota el archivo que no cargó */ }))));
  w.CFX_TARDE = { traer, todo };

  // Suplente de una función: trae el archivo y llama a la de verdad con lo mismo. Si no baja, avisa y falla (quien llamó no sigue como si nada).
  const luego = (n, real) => (...a) => traer(n).then(() => real()(...a), (e) => { if (w.CFX_AVISO) w.CFX_AVISO('⚠️ ' + e.message); throw e; });
  const varias = (n, casa, l) => l.reduce((o, f) => { o[f] = luego(n, () => casa()[f]); return o; }, { tarde: true });
  const pon = (n, nombre, o) => { if (FALTA.includes(n) && !w[nombre]) w[nombre] = o; };

  pon('pagos', 'CFX_PAGOS', Object.assign(varias('pagos', () => w.CFX_PAGOS, ['abrir', 'mpNegocio', 'flowNegocio']), {
    cerrar: () => { /* no hay nada abierto */ },
    // Lo mismo que pagos.js, sin bajarlo si no hay nada que mostrar (lo normal en cada apertura).
    mpVolver: async (rpc) => { let t = 0; try { t = +localStorage.getItem('cfx-mp-pago') || 0; } catch (e) { /* sin almacenamiento */ } if (t && Date.now() - t < 2 * 864e5) { await traer('pagos'); return w.CFX_PAGOS.mpVolver(rpc); } },
    revisar: async (o) => {
      try {
        const e = await o.rpc('cfx_pago_estado');
        if (e && (e.bloqueado || (o.comoNegocio && e.debe_inicio))) { await traer('pagos'); await w.CFX_PAGOS.abrir(Object.assign({}, o, { obligatorio: true })); }
        return e;
      } catch (x) { return null; }
    }
  }));
  pon('pagos', 'CFX_COBRO', varias('pagos', () => w.CFX_COBRO, ['sinMedios']));
  pon('respaldo', 'CFX_RESPALDO', varias('respaldo', () => w.CFX_RESPALDO, ['excel', 'json', 'leer', 'planilla']));
  pon('vitrina', 'CodeFixVitrina', Object.assign(varias('vitrina', () => w.CodeFixVitrina, ['montar', 'editor', 'horario', 'transferencia']),
    { redes: varias('vitrina', () => w.CodeFixVitrina.redes, ['editor', 'publico', 'equipo', 'bajoQR']) }));
  pon('modulos', 'CFX_MODULOS_TIENDA', Object.assign(varias('modulos', () => w.CFX_MODULOS_TIENDA, ['probar', 'candado', 'prueba']), {
    montar: (el, o) => { let t = null; const de = () => t || (t = w.CFX_MODULOS_TIENDA.montar(el, o)); return { cargar: luego('modulos', () => () => de().cargar()), datos: () => (t ? t.datos() : null) }; }
  }));

  const GESTOS = ['pointerdown', 'keydown'], ya = () => { GESTOS.forEach((g) => removeEventListener(g, ya, true)); todo(); };
  GESTOS.forEach((g) => addEventListener(g, ya, { capture: true, passive: true }));
  addEventListener('load', () => setTimeout(ya, 4000));
})();
