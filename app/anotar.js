/* Centro de Mando · Anotar (G234): entender lo que se escribe o dicta, separar varias cosas y UNA sola ventana para todo.
   CM.entender(texto, ahora) → { tipo: 'tarea'|'nota'|'pedido'|'', titulo, fecha, hora, rep: [1..7], mes: 1..31, etiqueta }
   CM.separar(texto, ahora)  → { lista, seguro, forzada }: seguro = son cosas distintas; forzada = lo que da el botón "Separar".
   CM.anotar({ texto, tipo, fecha, hora, voz }) abre la ventana · CM.cajaAnotar(tipo) = la caja que la abre (cualquier [data-anota] sirve). */
(function (global) {
  'use strict';
  const A = global.App, CM = global.CM;
  const { esc, toast, modal, iso, sumarDias, fechaDe } = A;
  const pad = (n) => String(n).padStart(2, '0');

  /* ---------- Entender ---------- */
  // Sin tildes ni mayúsculas y del MISMO largo que el original (se corta por posición).
  const llano = (s) => s.split('').map((c) => { const x = c.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); return x.length === 1 ? x : c; }).join('');
  const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const DSEM = { lunes: 1, martes: 2, miercoles: 3, jueves: 4, viernes: 5, sabado: 6, domingo: 7 };
  const NUM = { un: 1, una: 1, uno: 1, primero: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12, trece: 13, catorce: 14, quince: 15, dieciseis: 16, diecisiete: 17, dieciocho: 18, diecinueve: 19,
    veinte: 20, veintiuno: 21, veintidos: 22, veintitres: 23, veinticuatro: 24, veinticinco: 25, veintiseis: 26, veintisiete: 27, veintiocho: 28, veintinueve: 29, treinta: 30, 'treinta y uno': 31 };
  const N = '(\\d{1,2}|' + Object.keys(NUM).sort((a, b) => b.length - a.length).join('|') + ')', D = '(' + Object.keys(DSEM).join('|') + ')', M = '(' + MESES.join('|') + '|setiembre)';
  const val = (x) => (NUM[x] != null ? NUM[x] : Number(x));
  const mesDe = (x) => (x === 'setiembre' ? 9 : MESES.indexOf(x) + 1);
  const UNIDAD = '(?! ?(?:%|x\\b|por ciento|kilos?|kg|k\\b|gramos?|gr\\b|litros?|lts?\\b|metros?|mts?\\b|cm\\b|tazas?|docenas?|cajas?|paquetes?|unidades|pesos|lucas?|mil\\b|horas?\\b))';
  const RX = {}, W = (s) => RX[s] || (RX[s] = new RegExp('(^|[^a-z0-9$])(?:' + s + ')(?![a-z0-9])', 'g'));
  const dow = (f) => fechaDe(f).getDay() || 7;
  const valida = (a, m, d) => m >= 1 && m <= 12 && d >= 1 && d <= new Date(a, m, 0).getDate();
  const arma = (a, m, d) => a + '-' + pad(m) + '-' + pad(d);
  // Próximo día D del mes (31 = el último), desde esa fecha inclusive.
  const diaMes = (desde, d) => { let [a, m] = desde.split('-').map(Number); for (;;) { const f = arma(a, m, Math.min(d, new Date(a, m, 0).getDate())); if (f >= desde) return f; if (++m > 12) { m = 1; a++; } } };
  const proxDia = (desde, dias) => { for (let k = 0; k < 7; k++) { const f = sumarDias(desde, k); if (dias.includes(dow(f))) return f; } return desde; };
  // La que sigue de una tarea que se repite, después de esa fecha.
  CM.seRepite = (i) => !!(i && i.tipo === 'tarea' && i.datos && ((i.datos.rep && i.datos.rep.length) || i.datos.mes));
  CM.proxima = (datos, desde) => { const s = sumarDias(desde, 1); return datos.mes ? diaMes(s, Number(datos.mes)) : proxDia(s, datos.rep); };
  CM.repTxt = (d) => { d = d || {}; const r = d.rep || []; return d.mes ? 'cada mes, el ' + (d.mes >= 31 ? 'último día' : d.mes) : r.length === 7 ? 'todos los días' : r.join() === '1,2,3,4,5' ? 'de lunes a viernes' : r.length ? 'cada ' + r.map((n) => ['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom'][n - 1]).join(', ') : ''; };

  const NOVERBO = new Set(('ayer lugar mujer taller celular azucar collar hogar bar mar par altar militar familiar escolar particular regular popular similar auxiliar titular solar dolar polar alfiler alquiler chofer poster placer super primer tercer cualquier lider master lunar pilar cancer ' +
    'caracter carnicer cuarter omar oscar cesar ester esther javier xavier edgar baltazar vladimir jennifer emir walter alexander roger elmer ever wilmer parte aparte suerte fuerte muerte carlos carla karla perla perlas charla charlas merla arte marte').split(' '));
  const IMPER = /^(?:llama|compra|paga|manda|envia|revisa|pide|retira|cobra|lleva|trae|avisa|limpia|imprime|confirma|cotiza)(?:le|les|lo|la|me)? (?!de |del )/;
  const esVerbo = (t) => { const n = llano(t).replace(/^[^a-z]+/, ''), w = (n.match(/^[a-z]+/) || [''])[0]; if (NOVERBO.has(w)) return false; return /^[a-z]*(?:ar|er|ir)$/.test(w) || /^(?:[a-z]{2,}(?:ar|er|ir)|dar|ver|ir)(?:l[aeo]s?|me|te|se|nos|sel[aeo]s?|mel[aeo]s?)$/.test(w) || IMPER.test(n); };

  CM.entender = function (texto, ahora) {
    const H = ahora ? new Date(ahora) : new Date(), HOY = iso(H), HM = pad(H.getHours()) + ':' + pad(H.getMinutes()), r = {};
    let t = String(texto || '').normalize('NFC').replace(/\s+/g, ' ').trim(), n = llano(t);
    const corta = (i, f) => { t = t.slice(0, i) + ' ' + t.slice(f); n = llano(t); };
    // Primera aparición que "sirve" la acepta: devuelve su resultado y la saca de la frase.
    const mira = (s, sirve) => { const re = W(s); re.lastIndex = 0; let m; while ((m = re.exec(n))) { const i = m.index + m[1].length, v = sirve ? sirve(m, n.slice(0, i), n.slice(re.lastIndex)) : m; if (v) return { v, i, f: re.lastIndex, m }; re.lastIndex = m.index + m[0].length; } return null; };
    const quita = (s, sirve) => { const x = mira(s, sirve); if (!x) return null; corta(x.i, x.f); return x.v; };
    const ini = (re) => { const m = re.exec(n); if (!m) return null; corta(0, m[0].length); t = t.trim(); n = llano(t); return m; };
    const limpia = (x) => { let y = x.replace(/\s+/g, ' ').replace(/ ([,.;:])/g, '$1').replace(/([,;:])(?:\s*[,;:])+/g, '$1').trim(), a;
      do { a = y; y = y.replace(/^[\s,.:;–-]+/, '').replace(/^(?:y|e|que) /i, '').replace(/[\s,:;–-]+$/, '').replace(/ (?:a|para|el|en|de|del|y|que|desde|hasta|antes|tipo|como)$/i, ''); } while (a !== y);
      return y ? y[0].toUpperCase() + y.slice(1) : ''; };
    function tipo() {
      let m;
      ini(/^(?:oye|porfa(?:vor)?|por favor|hola)[ ,]+/); ini(/^anota(?:r|me)?(?: que\b| esto\b| lo siguiente\b)?[ :,]+/);
      if ((m = ini(/^(idea|problema)(?: ?[:,-] ?| (?!de |del |con |en ))/))) { r.tipo = 'nota'; r.etiqueta = m[1] === 'idea' ? 'Idea' : 'Problema'; }
      else if (ini(/^nota(?: ?[:,-] ?| (?!de ))/)) r.tipo = 'nota';
      else if (ini(/^(?:nuevo )?(?:pedido|encargo)(?: ?: ?| )(?:(?:de|para) )?/)) r.tipo = 'pedido';
      else if (ini(/^(?:recuerdame|recordarme|recordar|recordatorio|acuerdate de|acuerdame|avisame|hazme acordar)\b[ :,]*(?:(?:de )?que |de )?/)) { r.tipo = 'tarea'; r.avisa = true; }
      else if (ini(/^(?:nueva )?tarea\b[ :,-]*/) || ini(/^(?:tengo|hay|tenemos) que /) || (esVerbo(n.replace(/^debo /, '')) && ini(/^debo /))) r.tipo = 'tarea';
      if (r.tipo) r.dicho = true;
    }
    tipo();
    // Una nota se guarda tal como se dijo: nadie quiere que se le borre "el viernes" de una idea.
    if (r.tipo === 'nota') { r.titulo = t ? t[0].toUpperCase() + t.slice(1) : ''; return r; }

    let parte = '', hora = null;
    const PM = { tarde: 1, noche: 1 }, dias = (s) => { const L = []; s.replace(new RegExp(D, 'g'), (x) => { if (!L.includes(DSEM[x])) L.push(DSEM[x]); return x; }); return L.sort(); };
    // 🔁 Se repite
    let x = quita('(?:(?:el|los|todos los|cada) )?(?:dia )?' + N + ' de (?:cada|todos los) mes(?:es)?', (m) => { const v = val(m[2]); return v >= 1 && v <= 31 && v; });
    if (x) r.mes = x;
    else if (quita('(?:el ultimo dia de cada mes|cada fin de mes|todos los fines de mes)')) r.mes = 31;
    else if (quita('(?:todos los dias |cada dia )?de lunes a viernes')) r.rep = [1, 2, 3, 4, 5];
    else if (quita('(?:todos los dias |cada dia )?de lunes a sabado')) r.rep = [1, 2, 3, 4, 5, 6];
    else if (quita('todos los dias|cada dia|diariamente|a diario|de lunes a domingo')) r.rep = [1, 2, 3, 4, 5, 6, 7];
    else if ((x = quita('(?:todas las|cada) (manana|tarde|noche)s?'))) { r.rep = [1, 2, 3, 4, 5, 6, 7]; parte = x[2]; }
    else if ((x = quita('(?:todos los|cada|los) ' + D + 's?(?:(?: ?, ?| y | e )(?:los |el )?' + D + 's?)*', (m) => dias(m[0])))) r.rep = x;
    else if (quita('cada semana|todas las semanas|semanalmente')) r.rep = [];
    else if (quita('cada mes|todos los meses|mensualmente|una vez al mes')) r.mes = -1;

    // ⏱️ "en 2 horas" · "en 3 días" · "3 días más"
    x = quita('(?:dentro de|en) (?:un par de|(media)|(\\d{1,3})|' + N + ') (minutos?|min|horas?|hrs?|dias?|semanas?|mes(?:es)?)(?: y (media|cuarto))?(?: mas)?') || quita('()(?:(\\d{1,3})|' + N + ') (dias|semanas|horas|minutos) mas()');
    if (x) {
      const u = x[5], c = (x[2] ? 0.5 : x[3] ? Number(x[3]) : x[4] ? val(x[4]) : 2) + (x[6] === 'media' ? 0.5 : x[6] ? 0.25 : 0);
      if (/^(?:min|h)/.test(u)) { const d = new Date(H.getTime() + c * (u[0] === 'h' ? 36e5 : 6e4)); r.fecha = iso(d); hora = pad(d.getHours()) + ':' + pad(d.getMinutes()); }
      else if (u[0] === 'm') { const a = H.getFullYear(), m = H.getMonth() + Math.round(c); r.fecha = iso(new Date(a, m, Math.min(H.getDate(), new Date(a, m + 1, 0).getDate()))); }
      else r.fecha = sumarDias(HOY, Math.round(c * (u[0] === 's' ? 7 : 1)));
    }

    // 🕐 Hora: "a las 5 y media de la tarde", "10:30", "9 am", "18 hrs", "cuarto para las 5". "2 manteles" o "3 horas de clase" no son hora.
    const PA = '(?: ?(am|pm|a\\. ?m\\.?|p\\. ?m\\.?|hrs?\\.?|horas))?(?: (?:de|en|por) la (manana|tarde|noche|madrugada)| del dia)?';
    let h = null;
    if (!hora) {
      const rango = W('(?:de |desde las )?(\\d{1,2})[:.](\\d{2}) (?:a|hasta)(?: las)? \\d{1,2}[:.]\\d{2}'); rango.lastIndex = 0;
      if ((x = rango.exec(n))) h = [x[2], x[3], '', ''];   // "de 10:00 a 12:00": se deja escrito en el título
      else if ((x = quita('(?:a (?:un |las )?)?(cuarto|\\d{1,2}|diez|cinco|veinte) para la(?:s)? ' + N + PA, (m) => val(m[3]) <= 12 && m))) h = [val(x[3]) - 1 || 12, 60 - (x[2] === 'cuarto' ? 15 : val(x[2])), x[4], x[5]];
      else if ((x = quita('(?:como |tipo |a eso de |antes de |desde |hasta |a )+las? ' + N + '(?:[:.h](\\d{2}))?(?: y (media|cuarto|\\d{1,2}))?' + PA, (m) => val(m[2]) < 25 && m))) h = [x[2], x[3] || (x[4] === 'media' ? 30 : x[4] === 'cuarto' ? 15 : x[4] || 0), x[5], x[6]];
      else if ((x = quita('(?:tipo |como )?(\\d{1,2})[:h](\\d{2})' + PA, (m) => Number(m[2]) < 24 && Number(m[3]) < 60 && m))) h = [x[2], x[3], x[4], x[5]];
      else if ((x = quita('(?:tipo |como )?(\\d{1,2})(?:[.:](\\d{2}))? ?(am|pm|a\\. ?m\\.?|p\\. ?m\\.?|hrs?|horas)(?: (?:de|en|por) la (manana|tarde|noche|madrugada))?', (m) => { const v = Number(m[2]); return v < 24 && (/^[ap]/.test(m[4]) ? v <= 12 : /^hr/.test(m[4]) ? v >= 8 : v >= 13) && m; }))) h = [x[2], x[3] || 0, x[4], x[5]];
      else if (quita('(?:al? )?(?:mediodia|medio dia)')) hora = '12:00';
      else if (quita('a (?:la )?medianoche|a media noche')) hora = '23:59';
    }
    if ((x = quita('(?:en|por|a) la (manana|tarde|noche|madrugada)'))) parte = x[2];
    else if ((x = quita('esta (manana|tarde|noche)', (m, antes, d) => !/^ (?:es|fue|era)\b/.test(d) && m))) { parte = x[2]; r.fecha = r.fecha || HOY; }

    // 📅 Fecha: gana la que se dice primero ("mañana llamar por lo del viernes" = mañana)
    if (!r.fecha) {
      const futura = (a, m, d) => { const f = arma(a, m, d); return f < HOY ? arma(a + 1, m, d) : f; }, Y = H.getFullYear();
      const elDia = (d) => { let a = Y, m = H.getMonth() + 1; for (let k = 0; k < 13; k++) { if (valida(a, m, d) && arma(a, m, d) >= HOY) return arma(a, m, d); if (++m > 12) { m = 1; a++; } } return null; };
      const prox = (d) => { for (let k = 1; k <= 7; k++) { const f = sumarDias(HOY, k); if (dow(f) === d) return f; } }, lunesQ = sumarDias(HOY, 8 - dow(HOY));
      const anio = (y) => (y ? (y.length === 2 ? 2000 + Number(y) : Number(y)) : 0), P = '(?:(?:para|desde|hasta|antes de) )?', PE = '(?:(?:para|desde|hasta) )?(?:antes del |(?:(?:el|este|proximo|el proximo) )?)(?:dia )?';
      const C = [
        [P + 'pasado manana', () => sumarDias(HOY, 2)],
        [P + 'manana(?: mismo| temprano)?', (m, a) => !/\b(?:la|las|de|una|esa) $/.test(a) && sumarDias(HOY, 1)],
        [P + 'hoy(?: mismo| dia)?', () => HOY],
        [PE + '(?:' + D + ' )?' + N + '(?:ro|°|º)? (?:de )?' + M + '(?: (?:de |del )?(\\d{4}))?', (m) => { const d = val(m[3]), k = mesDe(m[4]), a = anio(m[5]); return valida(a || 2028, k, d) && (a ? valida(a, k, d) && arma(a, k, d) : valida(Y, k, d) ? futura(Y, k, d) : null); }],
        [PE + '(?:' + D + ' )?(\\d{1,2})([/-])(\\d{1,2})(?:[/-](\\d{4}|\\d{2}))?' + UNIDAD, (m) => {
          const d = Number(m[3]), k = Number(m[5]), a = anio(m[6]), con = /\b(?:el|dia|del|este)\b/.test(m[0]) || m[2] || a;
          if (!valida(a || Y, k, d) || (!con && (m[4] === '-' || /^(?:1\/2|1\/3|2\/3|1\/4|3\/4|24\/7)$/.test(m[3] + '/' + m[5])))) return null;
          return a ? arma(a, k, d) : futura(Y, k, d); }],
        [PE + D + ' ' + N, (m) => { const f = elDia(val(m[3])); return f && dow(f) === DSEM[m[2]] && f; }],
        [PE + D + '( que viene| de la (?:proxima|otra) semana| de la semana que viene| subsiguiente)?', (m, a) => {
          if (/^[^a-z0-9$]?(?:lunes|martes|miercoles|jueves|viernes|sabado|domingo)/.test(m[0]) && /\b(?:a|con|de|don|san|santo) $/.test(a)) return null;
          return / de la | subs/.test(m[3] || '') ? sumarDias(lunesQ, DSEM[m[2]] - 1) : prox(DSEM[m[2]]); }],
        ['(?:(?:para|antes d|desde |hasta )?el (?:dia )?|(?:para )?dia )' + N + UNIDAD, (m, a, d) => !/^(?:[/:%]|[.,]\d)/.test(d) && (/^\d/.test(m[2]) || /dia/.test(m[0])) && elDia(val(m[2]))],
        ['(?:(?:para )?(?:el |este ))?fin de semana', () => (dow(HOY) >= 6 ? HOY : prox(6))],
        ['(?:(?:para|en) )?(?:la )?(?:proxima semana|semana que viene|otra semana)', () => lunesQ],
        ['(?:para |a |antes de )?(?:el )?fin de mes', () => arma(Y, H.getMonth() + 1, new Date(Y, H.getMonth() + 1, 0).getDate())]
      ];
      let g = null; C.forEach((c) => { const y = mira(c[0], c[1]); if (y && (!g || y.i < g.i || (y.i === g.i && y.f > g.f))) g = y; });
      if (g) { r.fecha = g.v; r.conFecha = true; corta(g.i, g.f); }
    } else r.conFecha = true;
    t = limpia(t); n = llano(t);
    if (!r.tipo) tipo();
    if (r.tipo === 'nota') { r.titulo = limpia(t); return { tipo: 'nota', titulo: r.titulo, etiqueta: r.etiqueta, dicho: true }; }

    // Mañana o tarde: manda lo que se dijo; si no, "a las 5" = 17:00 y "a las 10" = 10:00.
    let pasada = false;
    if (h) {
      let a = Number(val(String(h[0]))), mi = Number(h[1]) || 0; const ap = String(h[2] || '')[0], p = h[3] || parte, fijo = /^0/.test(String(h[0])) || a > 12;
      const y = p || ap === 'a' || ap === 'p' ? 1 : 0;
      if (a === 24) a = 0;
      if (y) {
        if (a === 12 && p === 'noche') { a = 23; mi = 59; } else if ((ap === 'p' || PM[p]) && a < 12 && !(p === 'noche' && a <= 4)) a += 12; else if (a === 12 && (p === 'madrugada' || (ap === 'a' && !p))) a = 0;
      } else if (!fijo && ap !== 'h') {
        const am = /\b(?:despertar|levantar|desayun|colegio|gimnasio|trotar)/.test(n), pm = /\b(?:cena|cenar|fiesta|carrete)\b/.test(n);
        if (a <= 7) { if (!(am && a >= 4)) a += 12; }
        else if (a < 12 && pm) a += 12;
        // "hoy a las 9" dicho en la tarde = 21:00
        else if (a < 12 && !am && (r.fecha === HOY || (!r.fecha && !r.rep && !r.mes && a <= 9 && !mi)) && pad(a) + ':' + pad(mi) <= HM && pad(a + 12) + ':' + pad(mi) > HM) a += 12;
      }
      if (a < 24 && mi < 60) hora = pad(a) + ':' + pad(mi);
    } else if (!hora && parte) {
      hora = { manana: '09:00', tarde: '16:00', noche: '20:00', madrugada: '06:00' }[parte];
      // "en la mañana" dicho a las 10: es hoy y ya no tiene sentido avisar a las 9.
      if (hora <= HM && (r.fecha === HOY || (!r.fecha && !r.rep && !(parte === 'manana' && H.getHours() >= 12)))) { hora = null; r.fecha = r.fecha || HOY; }
    }
    if (hora) { r.hora = hora; pasada = hora <= HM; }
    // Si se repite, parte en la primera vez que toca.
    if (r.rep) { if (!r.rep.length) r.rep = [dow(r.fecha || HOY)]; if (!r.fecha || !r.rep.includes(dow(r.fecha))) r.fecha = proxDia(r.fecha || (pasada ? sumarDias(HOY, 1) : HOY), r.rep); }
    else if (r.mes) { if (r.mes < 0) { r.fecha = r.fecha || HOY; r.mes = Number(r.fecha.slice(8)); } else r.fecha = diaMes(r.fecha || (pasada ? sumarDias(HOY, 1) : HOY), r.mes); }
    else if (hora && !r.fecha) r.fecha = pasada ? sumarDias(HOY, 1) : HOY;
    // "Recuérdame…" sin hora: igual avisa. Otro día, a las 9; hoy, en la próxima hora.
    if (r.avisa && !r.hora) {
      const hh = H.getHours() + 1;
      if ((r.fecha && r.fecha > HOY) || r.rep || r.mes) { r.hora = '09:00'; if (r.fecha === HOY && r.hora <= HM) r.fecha = CM.proxima(r, HOY); } else if (hh < 24) { r.fecha = HOY; r.hora = pad(hh) + ':00'; } else { r.fecha = sumarDias(HOY, 1); r.hora = '09:00'; }
    }
    r.titulo = limpia(t);
    if (!r.tipo) r.tipo = r.fecha || esVerbo(r.titulo) ? 'tarea' : '';
    return r;
  };

  /* ---------- Varias de una ---------- */
  const CONECTA = /^\s*(?:(?:y|e|luego|despu[eé]s|tambi[eé]n|adem[aá]s|por [uú]ltimo)[\s,]+)+/i;
  CM.separar = function (texto, ahora) {
    const T = String(texto || '').normalize('NFC').trim(), nada = { lista: [], seguro: false, forzada: [] };
    if (!T || T.length > 1500) return nada;
    const lee = (s) => Object.assign(CM.entender(s.replace(CONECTA, ''), ahora), { texto: s.trim() });
    const trozos = (s) => s.split(/\n+|;|,(?=\s|$)|\.(?=\s+\S)/).map((p) => p.trim()).filter((p) => p.replace(CONECTA, '').trim());
    const propia = (e) => e.dicho || esVerbo(e.titulo), empieza = (e) => e.conFecha && esVerbo(e.titulo) && !esVerbo(e.texto.replace(CONECTA, ''));
    const G = []; let antes = '';
    trozos(T).forEach((p) => {
      const e = lee(antes ? antes + ' ' + p : p), u = G[G.length - 1];
      if (!e.titulo) { if (u && !antes) G[G.length - 1] = Object.assign(lee(u.texto + ', ' + p), { ok: u.ok }); else antes = e.texto; return; }   // solo una fecha: es de la cosa de al lado
      antes = ''; e.ok = propia(e) || (e.conFecha && (!u || u.conFecha) && !/^(?:no|pero|porque|que|si|para|con)\b/i.test(e.titulo));
      if (!u || e.ok) G.push(e); else G[G.length - 1] = Object.assign(lee(u.texto + ', ' + p), { ok: u.ok });
    });
    // "… y el viernes entregar el pedido" · en una lista, también "… y comprar tinta"
    const L = [];
    G.forEach((e) => {
      const q = e.texto.split(/\s+y\s+/i); let a = q[0];
      const S = []; for (let i = 1; i < q.length; i++) { const z = lee(q[i]); if (lee(a).titulo && (empieza(z) || (G.length > 1 && propia(z) && z.titulo.includes(' ')))) { S.push(a); a = q[i]; } else a += ' y ' + q[i]; } S.push(a);
      if (S.length > 1) S.forEach((s, i) => L.push(Object.assign(lee(s), { ok: i ? true : e.ok }))); else L.push(e);
    });
    const seguro = L.length > 1 && L.length <= 20 && L.every((e) => e.ok) && L[0].tipo !== 'nota';
    if (seguro) { L.forEach((e) => { e.tipo = e.tipo || 'tarea'; }); return { lista: L, seguro, forzada: L }; }
    // Botón "Separar": corta en cada coma y en cada "y"; lo suelto toma el verbo, el día y la hora de lo primero.
    const F = trozos(T).reduce((l, p) => l.concat(p.split(/\s+y\s+/i)), []).map(lee).filter((e) => e.titulo), p0 = F[0] || {};
    const verbo = p0.titulo && esVerbo(p0.titulo) ? p0.titulo.split(' ')[0] : '';
    F.forEach((e, i) => {
      if (i && verbo && !propia(e)) e.titulo = verbo + ' ' + (/^[A-ZÁÉÍÓÚÑ]/.test(e.texto) ? e.titulo : e.titulo[0].toLowerCase() + e.titulo.slice(1));
      if (i && !e.fecha && p0.fecha) ['fecha', 'hora', 'rep', 'mes'].forEach((k) => { if (p0[k]) e[k] = p0[k]; });
      e.tipo = e.tipo || (p0.tipo && p0.tipo !== 'pedido' ? p0.tipo : 'nota');
    });
    return { lista: [], seguro: false, forzada: F.length > 1 && F.length <= 20 ? F : [] };
  };

  /* ---------- Guardar (la ventana y el Asistente usan lo mismo) ---------- */
  CM.uuid = () => (global.crypto && crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => (Math.random() * 16 | 0).toString(16)));
  // El id nace en el teléfono: si se cortó la red pero igual quedó guardado, no se repite.
  CM.crear = async (tipo, o) => {
    if (CM.get(o.id)) return;
    try { await CM.add(tipo, o); } catch (e) {
      const r = await A.sb.from('items').select('*').eq('id', o.id).maybeSingle(); if (!r.data) throw e;
      if (!CM.get(o.id)) { CM.items.push(r.data); CM.emit(); }
    }
  };
  // e = { id, tipo, titulo, cuerpo, fecha, hora, rep, mes, etiqueta }
  CM.guardarAnotado = (e) => {
    const titulo = e.titulo.trim(), largo = titulo.length > 200, o = { id: e.id || CM.uuid(), titulo: titulo.slice(0, 200) }, d = {};
    if (e.tipo === 'pedido') {
      const w = titulo.split(/\s+/); o.titulo = w.shift().slice(0, 200); d.items = w.length ? [{ que: w.join(' ').slice(0, 200), cant: 1 }] : []; if (e.hora) d.hora = e.hora;
      return CM.crear('pedido', Object.assign(o, { fecha: e.fecha || null, datos: d }));
    }
    if (e.cuerpo || largo) o.cuerpo = (e.cuerpo || titulo).slice(0, 4000);
    if (e.fotos && e.fotos.length) d.fotos = e.fotos;
    if (e.tipo === 'nota') { o.datos = d; if (e.etiqueta) o.etiquetas = [e.etiqueta]; return CM.crear('nota', o); }
    if (e.hora) d.hora = e.hora; if (e.mes) d.mes = e.mes; else if (e.rep && e.rep.length) d.rep = e.rep.slice().sort();
    return CM.crear('tarea', Object.assign(o, { fecha: e.fecha || (e.hora || e.mes || d.rep ? A.hoy() : null), datos: d }));
  };

  /* ---------- La ventana ---------- */
  const TIPOS = [['tarea', 'Tarea'], ['nota', 'Nota'], ['pedido', 'Pedido']], LET = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
  const Voz = global.SpeechRecognition || global.webkitSpeechRecognition;
  let borrador = null;   // se cerró sin guardar: al volver a abrir, sigue ahí → { texto, fotos, comp }
  const cuando = (e) => (e.fecha ? (e.fecha === A.hoy() ? 'hoy' : e.fecha === sumarDias(A.hoy(), 1) ? 'mañana' : A.fCorta(e.fecha)) + (e.hora ? ' a las ' + e.hora : '') : '');
  CM.cajaAnotar = (tipo) => '<div class="cap a-caja"><button type="button" class="ghost a-abrir" data-anota="' + (tipo || '') + '">Anota algo…</button>' + (Voz ? '<button type="button" data-anota="' + (tipo || '') + '" data-voz="1" aria-label="Dictar">' + CM.ico('micro', 20) + '</button>' : '') + '</div>';
  document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('[data-anota]'); if (b) CM.anotar({ tipo: b.dataset.anota || '', voz: !!b.dataset.voz }); });

  CM.anotar = function (ini) {
    ini = ini || {};
    const previo = borrador; if (ini.texto == null && !ini.fotos && borrador) ini = Object.assign({}, borrador, ini, borrador.comp ? { tipo: ini.tipo || 'nota' } : {});
    let fijo = {}, lista = null, junto = false, guardando = false, id = CM.uuid(), rec = null, fotos = (ini.fotos || []).slice(), ids = null, listo = false;   // fotos = archivos que llegaron con "Compartir"
    if (ini.tipo) fijo.tipo = ini.tipo; if (ini.fecha) fijo.fecha = ini.fecha; if (ini.hora) fijo.hora = ini.hora;
    const d = modal('<h2 id="aTit">¿Qué anotas?</h2><div class="cap-voz" id="aEsc" data-sin-voz><div><textarea id="aTxt" maxlength="4000" rows="2" aria-label="Qué anotas" placeholder="Ej: mañana a las 10 llamar a Maya, el viernes entregar el pedido de Ana"></textarea></div>' + (Voz ? '<button type="button" class="voz" id="aVoz" aria-label="Dictar">' + CM.ico('micro', 22) + '</button>' : '') + '</div>' +
      '<div id="aFot"></div><div id="aRes"></div><p class="err" id="aErr" role="alert"></p><div class="btns"><button class="ghost" id="aNo" type="button">Cerrar</button><button id="aOk" type="button">Guardar</button></div>');
    d.classList.add('hoja-anotar');
    const $ = (x) => d.querySelector('#' + x), tx = $('aTxt');
    tx.value = ini.texto || '';
    const urls = fotos.map((f) => URL.createObjectURL(f));
    const pintaFotos = () => {
      const z = $('aFot'); z.innerHTML = fotos.length ? '<div class="fotos-t">' + fotos.map((f, i) => '<span class="ft-c"><img class="ft" alt="Foto ' + (i + 1) + '" src="' + urls[i] + '"><button type="button" class="x" data-q="' + i + '" aria-label="Quitar la foto">' + CM.ico('x', 14) + '</button></span>').join('') + '</div>' : '';
      z.onclick = (e) => { const b = e.target.closest('[data-q]'); if (!b) return; const k = Number(b.dataset.q); fotos.splice(k, 1); URL.revokeObjectURL(urls.splice(k, 1)[0]); if (ids) { CM.soltarFotos(ids); ids = null; } pintaFotos(); pinta(); };
    };
    // Las fotos se achican y quedan en este teléfono recién al guardar.
    const guardaFotos = async () => { if (!ids) { const L = []; for (const f of fotos) L.push(await CM.fotos.guardar(f, 900)); ids = L; } return ids; };

    // Lo que se entendió + lo que la persona corrigió con un toque (eso manda).
    function uno() {
      let raw = tx.value.trim(), resto = '';
      // Compartido: la primera línea con palabras es de qué se trata; el texto completo, con sus links, va al detalle (los números de un link no son fechas).
      if (ini.comp && fijo.tipo !== 'nota') { const sin = raw.replace(/https?:\/\/\S+/g, ' ').split('\n').map((s) => s.trim()).filter(Boolean)[0], u = /https?:\/\/(?:www\.)?([^/\s]+)/.exec(raw), uno = sin || (u ? 'Ver ' + u[1] : ''); if (uno !== raw) resto = raw; raw = uno; }
      const r = CM.entender(raw), e = { id, tipo: fijo.tipo || r.tipo || 'nota', titulo: r.titulo || '', fecha: r.fecha || '', hora: r.hora || '', rep: r.rep || [], mes: r.mes || 0, etiqueta: r.etiqueta };
      ['fecha', 'hora', 'rep', 'mes'].forEach((k) => { if (k in fijo) e[k] = fijo[k]; });
      if (e.tipo === 'nota') { const l = (r.tipo === 'nota' ? raw.replace(/^\s*(?:idea|problema|nota)\s*[:,-]\s*/i, '') : raw).split('\n'); e.titulo = l[0].trim() || raw; if (l.length > 1) e.cuerpo = l.join('\n'); if (!e.titulo && fotos.length) e.titulo = 'Foto'; }
      else if (resto) e.cuerpo = resto;
      return arregla(e);
    }
    function arregla(e) {
      if (e.tipo === 'pedido') { e.rep = []; e.mes = 0; }
      if (!e.fecha && (e.hora || e.mes || (e.rep && e.rep.length))) e.fecha = A.hoy();
      return e;
    }
    const chip = (at, txt, on) => '<button type="button" class="chip' + (on ? ' on' : '') + '" aria-pressed="' + !!on + '" ' + at + '>' + txt + '</button>';
    function pinta() {
      if (lista) return pintaLista();
      $('aTit').textContent = '¿Qué anotas?'; $('aEsc').hidden = false; $('aNo').textContent = 'Cerrar';
      const e = uno(), hay = tx.value.trim(), S = hay && !fijo.tipo ? CM.separar(tx.value) : { lista: [], forzada: [] }, varias = S.seguro && !junto, h = A.hoy();
      let x = '';
      if (varias) x = '<ul class="a-son">' + S.lista.map((i) => '<li><b>' + esc(i.titulo) + '</b> <small class="muted">' + esc(cuando(i) || (i.tipo === 'pedido' ? 'pedido' : 'sin fecha')) + '</small></li>').join('') + '</ul>';
      else {
        x = '<div class="chips" id="aTip">' + TIPOS.map((t) => chip('data-t="' + t[0] + '"', t[1], e.tipo === t[0])).join('') + '</div>';
        if (hay && e.tipo !== 'nota') x += '<p class="a-ent">' + (e.titulo ? '<b>' + esc(e.titulo) + '</b>' : 'Falta decir qué') + (cuando(e) ? ' · ' + esc(cuando(e)) : '') + '</p>';
        if (e.tipo !== 'nota') {
          x += '<div class="chips a-dia">' + chip('data-f="' + h + '"', 'Hoy', e.fecha === h) + chip('data-f="' + sumarDias(h, 1) + '"', 'Mañana', e.fecha === sumarDias(h, 1)) + chip('data-f=""', 'Sin fecha', !e.fecha) + '</div>' +
            '<div class="a-fh"><label>Fecha<input type="date" data-k="fecha" value="' + esc(e.fecha) + '"></label><label>Hora<input type="time" data-k="hora" value="' + esc(e.hora) + '"></label></div>';
          if (e.tipo === 'tarea') x += '<p class="sub a-rt">Repetir' + (CM.repTxt(e) ? ': <b>' + esc(CM.repTxt(e)) + '</b>' : '') + '</p><div class="chips a-rep">' + LET.map((l, i) => chip('data-r="' + (i + 1) + '" aria-label="' + ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'][i] + '"', l, !e.mes && e.rep.includes(i + 1))).join('') + chip('data-r="mes"', 'Cada mes', !!e.mes) + '</div>';
          x += '<p class="sub">' + (e.tipo === 'pedido' ? 'Se abre el pedido para agregar lo que pide.' : e.hora ? 'Te aviso 1 hora antes y a la hora.' : e.fecha ? 'Con una hora, además te aviso.' : 'Queda en Pendientes, sin fecha.') + '</p>';
        }
        if (S.forzada.length) x += '<button type="button" class="small ghost" id="aSep">Separar en ' + S.forzada.length + '</button>';
      }
      $('aRes').innerHTML = x;
      $('aOk').textContent = varias ? 'Revisar ' + S.lista.length : e.tipo === 'pedido' ? 'Seguir' : 'Guardar';
      d._sep = S;
    }
    const copia = (L) => L.map((i) => arregla({ id: CM.uuid(), tipo: i.tipo, titulo: i.titulo, fecha: i.fecha || '', hora: i.hora || '', rep: i.rep || [], mes: i.mes || 0, etiqueta: i.etiqueta }));
    function pintaLista() {
      $('aTit').textContent = lista.length === 1 ? 'Queda 1' : 'Son ' + lista.length + ' cosas'; $('aEsc').hidden = true; $('aNo').textContent = 'Una sola'; $('aOk').textContent = lista.length === 1 ? 'Guardar' : 'Guardar las ' + lista.length;
      $('aRes').innerHTML = lista.map((e, i) => '<div class="a-it" data-i="' + i + '"><div class="a-cab"><div class="chips">' + TIPOS.map((t) => chip('data-t="' + t[0] + '"', t[1], e.tipo === t[0])).join('') + '</div><button type="button" class="x" data-x="1" aria-label="Quitar">' + CM.ico('x', 16) + '</button></div>' +
        '<input data-k="titulo" data-sin-voz maxlength="200" aria-label="Qué" value="' + esc(e.titulo) + '">' +
        (e.tipo === 'nota' ? '' : '<div class="a-fh"><label>Fecha<input type="date" data-k="fecha" value="' + esc(e.fecha) + '"></label><label>Hora<input type="time" data-k="hora" value="' + esc(e.hora) + '"></label></div>' + (e.tipo === 'tarea' && CM.repTxt(e) ? chip('data-norep="1"', 'Se repite ' + esc(CM.repTxt(e)) + ' ✕', true) : '')) + '</div>').join('');
    }
    async function guardar() {
      if (guardando) return;
      if (rec) { try { rec.stop(); } catch (e) { /* ya paró */ } }
      $('aErr').textContent = '';
      if (!lista) {
        if (!tx.value.trim() && !fotos.length) { $('aErr').textContent = 'Escribe algo primero'; return; }
        pinta(); if (d._sep.seguro && !junto) { lista = copia(d._sep.lista); pinta(); return; }
        const e = uno();
        if (e.tipo !== 'nota' && !e.titulo && !(e.tipo === 'pedido' && fotos.length)) { $('aErr').textContent = 'Escribe qué hay que hacer'; return; }
        if (e.tipo === 'pedido') {
          guardando = true;
          try { const f = await guardaFotos(); listo = true; ids = null; d.close(); CM.pedido(null, { titulo: e.titulo, fecha: e.fecha, hora: e.hora, nota: e.cuerpo, fotos: f }); } catch (er) { window.CFX_ERRORES && CFX_ERRORES.falla(er, 'anotar'); $('aErr').textContent = er.message; } finally { guardando = false; }
          return;
        }
        return manda([e], { tarea: 'Anotado', nota: 'Nota guardada' }[e.tipo] + (e.tipo === 'tarea' && cuando(e) ? ': ' + cuando(e) : ''));
      }
      const mal = lista.findIndex((e) => !e.titulo.trim());
      if (mal >= 0) { $('aErr').textContent = 'Falta decir qué es la ' + (mal + 1) + 'ª'; return; }
      return manda(lista.slice(), lista.length === 1 ? 'Anotado' : 'Anotadas las ' + lista.length);
    }
    async function manda(L, dice) {
      guardando = true; $('aOk').disabled = true;
      try {
        if (fotos.length && !lista) L[0].fotos = await guardaFotos();
        // Una por una: si se corta la red, quedan aquí solo las que faltan.
        for (const e of L) { await CM.guardarAnotado(e); if (lista) lista = lista.filter((y) => y !== e); }
        listo = true; d.close(); toast(dice);
      } catch (er) { window.CFX_ERRORES && CFX_ERRORES.falla(er, 'anotar'); $('aErr').textContent = er.message; if (lista) pintaLista(); } finally { guardando = false; $('aOk').disabled = false; }
    }
    // Dictado (Chrome / Android): hablas y se escribe solo.
    function dictar() {
      const b = $('aVoz'); if (!Voz || !b) return;
      if (rec) { rec.stop(); return; }
      const r = rec = new Voz(), base = tx.value.trim() ? tx.value.trim() + ', ' : '';
      r.lang = 'es-CL'; r.interimResults = true; r.continuous = false;
      r.onresult = (e) => { tx.value = base + Array.from(e.results).map((x) => x[0].transcript).join(''); junto = false; if (!lista) pinta(); };
      r.onend = () => { if (rec === r) rec = null; b.classList.remove('on'); };
      r.onerror = (e) => { if (e.error === 'not-allowed') toast('Permite el micrófono para dictar'); };
      b.classList.add('on'); try { r.start(); } catch (e) { rec = null; b.classList.remove('on'); }
    }
    tx.oninput = () => { junto = false; $('aErr').textContent = ''; pinta(); };
    tx.onkeydown = (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && !tx.value.includes('\n') && fijo.tipo !== 'nota') { e.preventDefault(); guardar(); } };
    $('aRes').addEventListener('change', (ev) => {
      const k = ev.target.dataset.k, c = ev.target.closest('[data-i]'); if (!k) return;
      const o = c ? lista[c.dataset.i] : fijo; o[k] = ev.target.value;
      if (k === 'fecha' && !o.fecha) { o.hora = ''; o.rep = []; o.mes = 0; }
      if (c) { arregla(o); if (k !== 'titulo') pinta(); } else pinta();
    });
    $('aRes').addEventListener('input', (ev) => { const c = ev.target.closest('[data-i]'); if (c && ev.target.dataset.k === 'titulo') lista[c.dataset.i].titulo = ev.target.value; });
    $('aRes').addEventListener('click', (ev) => {
      const b = ev.target.closest('button'); if (!b) return; const c = b.closest('[data-i]'), s = b.dataset, o = c ? lista[c.dataset.i] : fijo;
      if (b.id === 'aSep') lista = copia(d._sep.forzada);
      else if (s.x) { lista.splice(c.dataset.i, 1); if (!lista.length) { lista = null; tx.value = ''; } }
      else if (s.norep) { o.rep = []; o.mes = 0; }
      else if (s.t) { o.tipo = s.t; if (c) arregla(o); }
      else if ('f' in s) { o.fecha = s.f; if (!s.f) { o.hora = ''; o.rep = []; o.mes = 0; } }
      else if (s.r) {
        const e = uno();
        if (s.r === 'mes') { fijo.rep = []; fijo.mes = e.mes ? 0 : Number((e.fecha || A.hoy()).slice(8)); if (fijo.mes && !e.fecha) fijo.fecha = A.hoy(); }
        else { const n = Number(s.r); fijo.mes = 0; fijo.rep = (e.mes ? [] : e.rep).filter((y) => y !== n).concat(e.rep.includes(n) && !e.mes ? [] : n).sort(); if (fijo.rep.length) fijo.fecha = proxDia(e.fecha || A.hoy(), fijo.rep); }
      } else return;
      pinta();
    });
    if ($('aVoz')) $('aVoz').onclick = dictar;
    $('aNo').onclick = () => { if (lista) { lista = null; junto = true; pinta(); } else d.close(); };
    $('aOk').onclick = guardar;
    d.addEventListener('close', () => { if (rec) try { rec.abort(); } catch (e) { /* ya paró */ } urls.forEach((u) => URL.revokeObjectURL(u));
      if (!listo && ids) CM.soltarFotos(ids);
      // Lo compartido que ya se guardó no se lleva lo que estaba escrito antes.
      borrador = listo ? (ini.comp && previo && !previo.comp ? previo : null) : tx.value.trim() || fotos.length ? { texto: tx.value, fotos, comp: ini.comp } : null;
    });
    pintaFotos(); pinta(); tx.focus(); tx.setSelectionRange(tx.value.length, tx.value.length);
    if (ini.voz) dictar();
    return d;
  };

  /* ---------- 📤 Compartir hacia la app: sw.js dejó cada envío en "cfx-compartido". Se abre Anotar con eso; se borra de ahí al guardarlo o cerrarlo. ---------- */
  CM.traerCompartido = async () => {
    if (!global.caches) return;
    try {
      const c = await caches.open('cfx-compartido'), K = (await c.keys()).map((r) => r.url), hay = K.filter((u) => /\/datos$/.test(u)).sort()[0];
      if (!hay) { await caches.delete('cfx-compartido'); return; }
      if (document.querySelector('dialog[open]')) { setTimeout(CM.traerCompartido, 1500); return; }   // los términos u otra ventana van primero
      const raiz = hay.slice(0, -5), j = await (await c.match(hay)).json(), fotos = [];
      for (let i = 0; i < (j.fotos || 0); i++) { const r = await c.match(raiz + 'foto' + i); if (r) fotos.push(await r.blob()); }
      CM.anotar({ tipo: 'nota', texto: j.texto || '', fotos, comp: true }).addEventListener('close', async () => {
        for (const u of K) if (u.startsWith(raiz)) await c.delete(u);
        CM.traerCompartido();   // si se compartió otra cosa antes de entrar
      });
    } catch (e) { global.CFX_ERRORES && CFX_ERRORES.falla(e, 'compartido'); toast('No se pudo abrir lo que compartiste'); }
  };
})(window);
