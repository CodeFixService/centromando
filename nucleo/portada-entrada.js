/* Decide ANTES de pintar si se ve la portada (así no parpadea) y le da vida. Corre dentro de la página (portada.py), sin esperar a ningún archivo.
   Se ve solo si: es un sitio de CodeFix, no hay sesión, nadie ha entrado antes en este aparato y el link no trae una orden (?volver, ?b, #clave…).
   #entrar (o cualquier botón data-cfxp="entrar") muestra el ingreso; el Atrás del teléfono vuelve a la portada. */
(function (C) {
  var h = document.documentElement, host = location.hostname.toLowerCase();
  function leer(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  var sesion = leer(C.sesion), conocido = leer('cfxp-conocido');
  if (sesion && !conocido) { try { localStorage.setItem('cfxp-conocido', '1'); } catch (e) { /* lleno */ } }
  var limpio = Array.from(new URLSearchParams(location.search).keys()).every(function (k) { return /^(ref|utm_\w+|fbclid|gclid)$/.test(k); });
  var propio = /(^|\.)(workers\.dev|pages\.dev|github\.io|codefix\.cl|localhost|local)$|^[\d.]+$|^\[/.test(host) || C.subs.indexOf(host.split('.')[0]) >= 0;
  var toca = propio && limpio && !sesion && !conocido && !(C.recuerdo && leer(C.recuerdo));
  var pend = [], abierta = false;
  function poner(v) {
    abierta = v; h.classList.toggle('cfxp-on', v);
    if (!v) pend.splice(0).forEach(function (f) { f(); });
  }
  // alEntrar(f): lo que solo sirve con el ingreso a la vista (el QR del computador) espera a que se abra.
  window.CFX_PORTADA = { toca: toca, conocido: !!(sesion || conocido), abierta: function () { return abierta; }, poner: poner, alEntrar: function (f) { if (abierta) pend.push(f); else f(); } };
  poner(toca && location.hash.length < 2);
  if (!C.propia) addEventListener('hashchange', function () {
    if (abierta && location.hash.length > 1) { poner(false); scrollTo(0, 0); } else if (toca && !leer(C.sesion) && location.hash.length < 2) { poner(true); scrollTo(0, 0); }
  });
  document.addEventListener('DOMContentLoaded', function () {
    var n = document.querySelector('.cfxp'), q = function (s) { return n.querySelector(s); };
    // El código de quien invita (?ref=) sigue hasta el registro.
    if (location.search && limpio) n.querySelectorAll('a[data-cfxp="crear"]').forEach(function (a) { var u = a.getAttribute('href').split('#'); a.setAttribute('href', u[0] + location.search + (u[1] ? '#' + u[1] : '')); });
    var c = q('[data-cfxp-n]'), fin = c && +c.dataset.cfxpN, t0 = 0;
    var plata = function (x) { return '$' + String(Math.round(x)).replace(/\B(?=(\d{3})+$)/g, '.'); };
    if (c && !matchMedia('(prefers-reduced-motion: reduce)').matches) requestAnimationFrame(function paso(t) {
      t0 = t0 || t; var k = Math.min(1, (t - t0) / 1100), x = fin * (1 - Math.pow(1 - k, 3));
      c.textContent = c.dataset.cfxpT ? Math.round(x) + c.dataset.cfxpT : plata(x); if (k < 1) requestAnimationFrame(paso);
    });
    if ('IntersectionObserver' in window) {
      var vis = { a: true, b: false }, o = new IntersectionObserver(function (l) {
        l.forEach(function (x) { vis[x.target === q('.fin') ? 'b' : 'a'] = x.isIntersecting; }); q('.fijo').classList.toggle('ver', !vis.a && !vis.b);
      }); o.observe(q('.cc')); o.observe(q('.fin'));
    }
    if (C.url && abierta) fetch(C.url + '/rest/v1/rpc/cfx_precios', { method: 'POST', headers: { apikey: C.anon, 'Content-Type': 'application/json' }, body: '{}' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (x) {
      var p = x && x.negocio; if (!p || !p.mensual) return;
      q('[data-cfxp="mes"]').textContent = plata(p.mensual) + '/mes';
      q('[data-cfxp="ano"]').textContent = p.anual ? 'o ' + plata(p.anual) + ' al año' : '';
      q('[data-cfxp="ini"]').textContent = p.exigir_inicio ? 'Primer pago ' + plata(p.inicio) + ': ' + (p.inicio_dias || 30) + ' días de ' + C.plan : '';
    }).catch(function () { /* sin internet: queda el precio escrito */ });
  });
})(/*CONF*/);
