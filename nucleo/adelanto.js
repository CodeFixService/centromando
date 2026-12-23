/* CodeFix · Núcleo · 🚀 Los datos de la pantalla se piden apenas abre la app (G227 parte 4). Mismo archivo en cada repositorio.
   Antes cada dato salía cuando terminaban de correr TODOS los archivos, y uno detrás de otro. Ahora salen todos juntos mientras carga el resto, y cuando la app
   los pide (con el mismo código de siempre) recibe esa respuesta. La app no cambia: si algo no calza, pide como siempre.
   La página lo enciende con un <script> en su <head> (va enlazado justo después de config.js: ADELANTO en sincronizar.py):
     window.CFX_PIDE = { sesion: 'barb-auth', lista: (id) => ['mi_cuenta', ['ocupacion', { p_desde: '…', p_hasta: '…' }], 'items?select=*&order=orden.asc'] }
       sesion = storageKey de createClient · id = usuario con sesión · texto = función sin datos · [función, datos] · con "?" = tabla (igual a como la pide supabase-js)
       terminado en * = al abrir se pregunta más de una vez: esa respuesta sirve para todas (2 s desde que llega). Sin * sirve una sola vez.
     Lo del núcleo que sale en todas (clave temporal, PIN, guía y personalización) se suma solo.
   Reglas:
     · SOLO lecturas que esa pantalla pide SIEMPRE al abrir. Una que escribe no va nunca aquí.
     · Solo con sesión vigente (queda más de 2 min). Cada respuesta sirve únicamente para el mismo token: nunca pasa de una cuenta a otra. Vive en memoria, no se guarda.
     · Dura 10 s desde que llega si nadie la usó. Lo que se refresca con un aviso en vivo (realtime) nunca lleva *: podría mostrar lo de antes.
     · Si la app ESCRIBE algo (cualquier cosa que no sea una lectura conocida o de INOFENSIVAS), se bota todo lo adelantado y se pide de nuevo.
       Excepción: CFX_PIDE.escribe = { gastos_fijos_aplicar: (r) => r > 0 } → esa casi nunca cambia algo; se bota solo si su respuesta dice que sí escribió.
     · Si falló o vino con error, la app hace su pedido normal.
   CFX_ADELANTO = { pedidos, usados } → para las pruebas (g227p4.js): lo pedido y no usado es un pedido de más. */
(function () {
  'use strict';
  const w = window, P = w.CFX_PIDE;
  if (w.CFX_ADELANTO || !P || !w.fetch || navigator.onLine === false) return;
  const C = ['BT_CONFIG', 'CFX_CONFIG', 'BARB_CONFIG', 'LC_CONFIG', 'EST_CONFIG'].map((k) => w[k]).find((x) => x && x.SUPABASE_URL); if (!C) return;
  let tk = '', id = '';
  try { const s = JSON.parse(localStorage.getItem(P.sesion) || 'null'); if (s && s.access_token && s.user && s.expires_at * 1000 - Date.now() > 120000) { tk = s.access_token; id = s.user.id; } } catch (e) { /* sin sesión guardada */ }
  if (!tk) return;
  let L = []; try { L = P.lista(id) || []; } catch (e) { w.CFX_ERRORES && w.CFX_ERRORES.falla(e, 'adelanto'); }
  if (!L.length) return;
  let pin = false; try { pin = !sessionStorage.getItem('cfx-pin-ok') && !localStorage.getItem('cfx-pin-reset'); } catch (e) { /* sin permiso */ }
  L = L.concat('cfx_clave_debo*', 'cfx_guia*', 'cfx_personal', pin ? 'cfx_pin_estado' : []);

  const REST = C.SUPABASE_URL + '/rest/v1/', USO = 10000, REPE = 2000, vivas = new Map(), dentro = w.fetch;
  const INOFENSIVAS = new Set('registrar_visto registrar_actividad uso_evento cfx_push_abri cfx_equipo_registrar cfx_error_anotar'.split(' '));  // anotan una visita: no cambian lo que se ve
  const orden = (t) => { try { const o = JSON.parse(t || '{}'); return JSON.stringify(Object.keys(o).sort().map((k) => [k, o[k]])); } catch (e) { return String(t); } };
  const claro = (u) => { try { return decodeURIComponent(u.replace(/\+/g, ' ')); } catch (e) { return u; } };
  const clave = (ruta, get, cuerpo) => (get ? 'G ' + claro(ruta) : ruta.replace(/^rpc\//, 'R ') + ' ' + orden(cuerpo));
  const info = w.CFX_ADELANTO = { pedidos: [], usados: [] };

  L.forEach((x) => {
    const repe = typeof x === 'string' && /\*$/.test(x) && !/=\*$/.test(x); if (repe) x = x.slice(0, -1);
    const tabla = typeof x === 'string' && x.includes('?'), ruta = tabla ? x : 'rpc/' + (typeof x === 'string' ? x : x[0]), cuerpo = tabla ? null : JSON.stringify(typeof x === 'string' ? {} : x[1] || {});
    const k = clave(ruta, tabla, cuerpo), e = { t: 0, usada: false, repe }; if (vivas.has(k)) return;
    const h = { apikey: C.SUPABASE_ANON_KEY, Authorization: 'Bearer ' + tk }; if (!tabla) h['Content-Type'] = 'application/json';
    e.p = dentro.call(w, REST + ruta, tabla ? { headers: h } : { method: 'POST', headers: h, body: cuerpo }).then((r) => { e.t = Date.now(); return r.ok ? r : null; }, () => { e.t = Date.now(); return null; });
    vivas.set(k, e); info.pedidos.push(k);
  });

  const cab = (o, n) => { const h = o && o.headers; if (!h) return ''; return (typeof h.get === 'function' ? h.get(n) : (Object.entries(h).find(([k]) => k.toLowerCase() === n) || [])[1]) || ''; };
  function mia(a, o) {
    if (!vivas.size || typeof a !== 'string' && !(a instanceof URL)) return null;
    const u = String(a); if (!u.startsWith(C.SUPABASE_URL)) return null;
    const m = String((o && o.method) || 'GET').toUpperCase(), rest = u.startsWith(REST), ruta = u.slice(REST.length), fn = rest && /^rpc\/(\w+)$/.test(ruta) ? ruta.slice(4) : '';
    const get = m === 'GET', k = rest && (get || (m === 'POST' && fn)) ? clave(ruta, get, o && o.body) : '', e = k && vivas.get(k);
    if (e && cab(o, 'authorization') === 'Bearer ' + tk) {
      const pasa = e.t ? Date.now() - e.t : 0;
      if (e.usada ? e.repe && pasa < REPE : pasa < USO) { e.usada = true; info.usados.push(k); return e; }
      vivas.delete(k);
    }
    if (fn && P.escribe && P.escribe[fn]) return { fn };
    if (get || m === 'HEAD' || (fn && (INOFENSIVAS.has(fn) || (w.CFX_ERRORES && w.CFX_ERRORES.lee && w.CFX_ERRORES.lee(fn)) || e))) return null;
    vivas.clear();  // va a escribir (o a entrar o salir de la cuenta): lo adelantado ya no vale
    return null;
  }
  w.fetch = function (a, o) {
    let e = null; try { e = mia(a, o); } catch (x) { /* ante la duda, el pedido normal */ }
    if (!e) return dentro.apply(this, arguments);
    if (e.fn) return dentro.apply(this, arguments).then(async (r) => { let si = true; try { si = !r.ok || !!P.escribe[e.fn](await r.clone().json()); } catch (x) { /* no se sabe: se bota */ } if (si) vivas.clear(); return r; }, (x) => { vivas.clear(); throw x; });
    return e.p.then((r) => (r ? r.clone() : dentro.call(w, a, o)));
  };
  setTimeout(() => vivas.clear(), 30000);  // no deja respuestas en memoria
})();
