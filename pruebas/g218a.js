// G218 a · 🧠 El asistente entiende ÓRDENES sin confundirse (núcleo ia.js: CFX_IA.orden / falta). Sin navegador ni base.
// Cada fila: [frase, lo que debe salir]. Regla de oro: ante dos parecidos NO elige (queda la duda) y nada incompleto se puede guardar.
// Uso: node g218a.js
const fs = require('fs'), vm = require('vm');
const el = () => ({ style: {}, dataset: {}, appendChild() {}, querySelectorAll: () => [] });
const c = { console, setTimeout: () => 0, Date, crypto: require('crypto').webcrypto, navigator: { onLine: true }, document: { createElement: el, head: el(), body: el(), querySelector: () => null, querySelectorAll: () => [], addEventListener() {} },
  localStorage: { getItem: () => null, setItem() {} }, sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} } };
c.window = c; vm.createContext(c); vm.runInContext(fs.readFileSync(__dirname + '/../nucleo/ia.js', 'utf8'), c);
const I = c.CFX_IA, HOY = '2026-12-22T15:00:00';  // martes 15:00
const P = [['Bebida', 1500, 10], ['Pan', 200, null], ['Coca Cola 1.5 litros', 2200, 5], ['Coca Cola lata', 900, 8], ['Pan y queso', 1800, null], ['Cortina roja', 12000, 3], ['Cortina azul', 12000, 3], ['Queso', 3000, 4], ['Huevos', 250, 60]].map(([nombre, precio, stock], i) => ({ id: 'p' + i, nombre, precio, stock }));
const C = [['Juan Pérez'], ['Juan Soto'], ['Pedro Rojas'], ['María José Díaz', 'Cote'], ['Ana Muñoz'], ['Rosa Luz Vera'], ['Fernanda Lagos']].map(([nombre, apodo], i) => ({ id: 'c' + i, nombre, apodo: apodo || '', saldo: 1000 * i }));
const ej = { productos: () => P, clientes: () => C };
const ver = (o) => { if (!o) return 'null'; const f = I.falta(o);
  if (o.tipo === 'nota') return 'nota|' + o.texto + '|' + (o.cuando ? new Date(o.cuando).toLocaleString('sv').slice(0, 16) : '-') + '|' + (o.repite || '-');
  return [o.tipo, o.lineas ? o.lineas.map((l) => l.cant + 'x' + (l.prod ? l.prod.nombre : '~' + l.nombre) + '@' + (l.ops ? 'CUAL' : l.dudaCant ? 'CUANTOS?' : l.dudaPrecio ? 'PRECIO?' : l.precio)).join('+') : o.montoOps ? 'MONTO?' : o.monto, o.cliente ? o.cliente.nombre : o.cliOps ? 'QUIEN?' : '-', o.medio, o.fecha === '2026-12-22' ? 'hoy' : o.fecha, o.detalle || '-', f.length ? 'NO' : 'ok'].join('|'); };
const T = [
  // ventas
  ['vendí 2 bebidas a 1.500 cada una a Ana', 'venta|2xBebida@1500|Ana Muñoz|efectivo|hoy|-|ok'],
  ['vende 3 panes y 1 bebida en efectivo', 'venta|3xPan@200+1xBebida@1500|-|efectivo|hoy|-|ok'],
  ['vendí dos bebidas con transferencia', 'venta|2xBebida@1500|-|transferencia|hoy|-|ok'],
  ['vendí 2 bebidas en 2.800', 'venta|2xBebida@1400|-|efectivo|hoy|-|ok'],
  ['vendí 3 bebidas por 5.000', 'venta|3xBebida@0|-|efectivo|hoy|-|NO'],
  ['vendí 2 bebidas 3000', 'venta|2xBebida@1500|-|efectivo|hoy|-|ok'],
  ['vendí 2 bebidas 2500', 'venta|2xBebida@PRECIO?|-|efectivo|hoy|-|NO'],
  ['vendí una coca cola', 'venta|1x~Coca cola@CUAL|-|efectivo|hoy|-|NO'],
  ['vendí 2 coca cola lata', 'venta|2xCoca Cola lata@900|-|efectivo|hoy|-|ok'],
  ['vendí 1 coca cola 1.5 litros', 'venta|1xCoca Cola 1.5 litros@2200|-|efectivo|hoy|-|ok'],
  ['vendí 2 cortinas rojas y 1 cortina azul con tarjeta', 'venta|2xCortina roja@12000+1xCortina azul@12000|-|tarjeta|hoy|-|ok'],
  ['vendí 2 cortinas', 'venta|2x~Cortinas@CUAL|-|efectivo|hoy|-|NO'],
  ['vendí un pan y queso', 'venta|1xPan y queso@1800|-|efectivo|hoy|-|ok'],
  ['2 bebidas y 1 queso', 'venta|2xBebida@1500+1xQueso@3000|-|efectivo|hoy|-|ok'],
  ['vendí 2 bebidas 1 queso 3 panes', 'venta|2xBebida@1500+1xQueso@3000+3xPan@200|-|efectivo|hoy|-|ok'],
  ['hazme una venta de 5 lucas', 'venta|1x~Venta@5000|-|efectivo|hoy|-|ok'],
  ['registra una venta de 25.000 con tarjeta', 'venta|1x~Venta@25000|-|tarjeta|hoy|-|ok'],
  ['ayer vendí 1 queso', 'venta|1xQueso@3000|-|efectivo|2026-12-21|-|ok'],
  ['vendí un cuaderno', 'venta|1x~Cuaderno@0|-|efectivo|hoy|-|NO'],
  ['vendí un cuaderno a 2.500', 'venta|1x~Cuaderno@2500|-|efectivo|hoy|-|ok'],
  ['vendí media docena de huevos', 'venta|6xHuevos@250|-|efectivo|hoy|-|ok'],
  ['Vendí 2 bebidas, me pagó con tarjeta', 'venta|2xBebida@1500|-|tarjeta|hoy|-|ok'],
  ['le vendí a Pedro 2 quesos', 'venta|2xQueso@3000|Pedro Rojas|efectivo|hoy|-|ok'],
  ['vendí 2 bebidas a Juan', 'venta|2xBebida@1500|QUIEN?|efectivo|hoy|-|ok'],
  ['vendí 500 de pan', 'venta|500xPan@CUANTOS?|-|efectivo|hoy|-|NO'],
  ['vendí 5 lucas de pan', 'venta|1x~Pan@5000|-|efectivo|hoy|-|ok'],
  ['vendi 1 bebida, 2 panes a 250 y un queso', 'venta|1xBebida@1500+2xPan@250+1xQueso@3000|-|efectivo|hoy|-|ok'],
  ['Ana compró 2 quesos', 'venta|2xQueso@3000|Ana Muñoz|efectivo|hoy|-|ok'],
  ['vendí 2 bevidas', 'venta|2x~Bevidas@CUAL|-|efectivo|hoy|-|NO'],
  ['VENDI 1 QUESO', 'venta|1xQueso@3000|-|efectivo|hoy|-|ok'],
  ['vendí dos bebidas a mil quinientos pesos cada una', 'venta|2xBebida@1500|-|efectivo|hoy|-|ok'],
  ['vendí una bebida en mil', 'venta|1xBebida@1000|-|efectivo|hoy|-|ok'],
  ['vendí 2 panes y 2 bebidas en 3400', 'venta|2xPan@200+2xBebida@1500|-|efectivo|hoy|-|ok'],
  ['vendí 2 bebidas y 1 pan en total 3.000', 'venta|2xBebida@1500+1xPan@200|-|efectivo|hoy|-|NO'],
  ['vendí 0 bebidas', 'venta|0xBebida@1500|-|efectivo|hoy|-|NO'],
  ['vendí 1.5 kilos de pan a 2.000', 'venta|1x~1.5 kilos de pan@0|-|efectivo|hoy|-|NO'],
  ['vendí medio kilo de queso en 1500', 'venta|1x~Medio kilo de queso@1500|-|efectivo|hoy|-|ok'],
  ['vendí 12 bebidas a 1000 el 30 de diciembre', 'venta|12xBebida@1000|-|efectivo|2026-12-30|-|NO'],
  ['vendí 2 bebidas menos 500', 'venta|2x~Bebidas menos 500@0|-|efectivo|hoy|-|NO'],
  // gastos
  ['gasto de luz 30 mil el 15', 'gasto|30000|-|efectivo|2026-12-15|Luz|ok'],
  ['gasté 3 mil en pan el 20 de marzo', 'gasto|3000|-|efectivo|2026-03-20|Pan|ok'],
  ['Ana le pagué 5 lucas', 'gasto|5000|-|efectivo|hoy|Ana|ok'],
  ['compré 3 quesos a 2.000', 'gasto|MONTO?|-|efectivo|hoy|3 quesos|NO'],
  ['pagué 15 lucas a Pedro', 'gasto|15000|-|efectivo|hoy|Pedro|ok'],
  ['gasté 1 millón en arriendo', 'gasto|1000000|-|efectivo|hoy|Arriendo|ok'],
  ['gasté 10 mil 500 en luz', 'gasto|10500|-|efectivo|hoy|Luz|ok'],
  ['gasté 5 lucas en pan y 3 lucas en queso', 'varias|undefined|-'],
  ['gasté 20 lucas en bencina', 'gasto|20000|-|efectivo|hoy|Bencina|ok'],
  ['pagué la luz 35.400 con transferencia', 'gasto|35400|-|transferencia|hoy|Luz|ok'],
  ['compré mercadería por 150 mil', 'gasto|150000|-|efectivo|hoy|Mercadería|ok'],
  ['pago del agua 12.000', 'gasto|12000|-|efectivo|hoy|Agua|ok'],
  ['gasté veinticinco mil en flete el viernes', 'gasto|25000|-|efectivo|2026-12-18|Flete|ok'],
  ['gasté 5 lucas y media en almuerzo', 'gasto|5500|-|efectivo|hoy|Almuerzo|ok'],
  ['gasté en bencina', 'gasto|0|-|efectivo|hoy|Bencina|NO'],
  ['anota un gasto de 3.000 en bolsas', 'gasto|3000|-|efectivo|hoy|Bolsas|ok'],
  // fiados
  ['anótame fiado de juan 5 lucas', 'fiado|5000|QUIEN?|efectivo|hoy|-|NO'],
  ['fiado a Juan Soto 5 lucas', 'fiado|5000|Juan Soto|efectivo|hoy|-|ok'],
  ['Pedro me debe 12.500', 'fiado|12500|Pedro Rojas|efectivo|hoy|-|ok'],
  ['fíale 2 bebidas a la Cote', 'fiado|2xBebida@1500|María José Díaz|efectivo|hoy|-|ok'],
  ['vendí 2 bebidas fiadas a Ana', 'fiado|2xBebida@1500|Ana Muñoz|efectivo|hoy|-|ok'],
  ['fiado a Carlos 5000', 'fiado|5000|-|efectivo|hoy|-|NO'],
  ['fiado a Fernando 5000', 'fiado|5000|QUIEN?|efectivo|hoy|-|NO'],
  ['anótale 3 lucas a Ana por pan', 'fiado|3000|Ana Muñoz|efectivo|hoy|Pan|ok'],
  ['Pedro quedó debiendo 4 lucas', 'fiado|4000|Pedro Rojas|efectivo|hoy|-|ok'],
  ['fiado a Maria Jose 2.500', 'fiado|2500|María José Díaz|efectivo|hoy|-|ok'],
  ['fiado Juan Pérez 2 bebidas y 1 pan', 'fiado|2xBebida@1500+1xPan@200|Juan Pérez|efectivo|hoy|-|ok'],
  ['le vendí al Pedro una coca cola lata fiada', 'fiado|1xCoca Cola lata@900|Pedro Rojas|efectivo|hoy|-|ok'],
  ['le presté 10 lucas a Pedro', 'fiado|10000|Pedro Rojas|efectivo|hoy|-|ok'],
  // abonos
  ['pedro me deposito 20.000', 'abono|20000|Pedro Rojas|transferencia|hoy|-|ok'],
  ['Pedro me pagó', 'abono|0|Pedro Rojas|efectivo|hoy|-|NO'],
  ['Juan me pagó 10 lucas', 'abono|10000|QUIEN?|efectivo|hoy|-|NO'],
  ['Pedro me pagó 10 lucas con transferencia', 'abono|10000|Pedro Rojas|transferencia|hoy|-|ok'],
  ['abono de Ana 5.000', 'abono|5000|Ana Muñoz|efectivo|hoy|-|ok'],
  ['Juan Pérez abonó 3 lucas del fiado', 'abono|3000|Juan Pérez|efectivo|hoy|-|ok'],
  ['pago de Pedro 7000', 'abono|7000|Pedro Rojas|efectivo|hoy|-|ok'],
  // notas y recordatorios
  ['anota que mañana tengo que llamar al proveedor', 'nota|Tengo que llamar al proveedor|2026-12-23 09:00|-'],
  ['recuérdame el viernes a las 5 pagar la luz', 'nota|Pagar la luz|2026-12-25 17:00|-'],
  ['recuérdame cobrarle a Juan 5 lucas mañana', 'nota|Cobrarle a Juan 5 lucas|2026-12-23 09:00|-'],
  ['avísame en 20 minutos que saque el pan', 'nota|Saque el pan|2026-12-22 15:20|-'],
  ['recuérdame a las 8 cerrar la caja', 'nota|Cerrar la caja|2026-12-22 20:00|-'],
  ['recuérdame todos los lunes a las 9 hacer el pedido', 'nota|Hacer el pedido|2026-12-28 09:00|semana'],
  ['recuérdame comprar bolsas', 'nota|Comprar bolsas|-|-'],
  ['nota: el cliente quiere la cortina en verde', 'nota|El cliente quiere la cortina en verde|-|-'],
  ['recuérdame el 31 pagar el arriendo cada mes', 'nota|Pagar el arriendo|2026-12-31 09:00|mes'],
  ['recuérdame en 2 horas llamar a Ana', 'nota|Llamar a Ana|2026-12-22 17:00|-'],
  ['recuérdame mañana a las 10 y media ir al banco', 'nota|Ir al banco|2026-12-23 10:30|-'],
  ['tengo que comprar pan', 'nota|Comprar pan|-|-'],
  // NO son órdenes
  ['¿cuántas bebidas me quedan?', 'null'], ['qué producto me conviene comprar', 'null'], ['cuánto gasté ayer', 'null'], ['hola', 'null'], ['cobrar', 'null'], ['reservar mañana a las 5', 'null'],
  ['¿cuánto vendí hoy?', 'null'], ['cuánto me debe Juan', 'null'], ['abrir caja', 'null'], ['ver ventas', 'null'], ['gastos', 'null'], ['clientes', 'null'], ['ventas', 'null'], ['quiero una promo', 'null'],
  ['vendí 2 bebidas y gasté 5 lucas en pan', 'varias|undefined|-'], ['no vendí nada', 'no|undefined|-'], ['anula la última venta', 'anular|undefined|-'],
];
let mal = 0;
for (const [q, e] of T) { let r; try { r = ver(I.orden(q, { ej, hoy: HOY })); } catch (x) { r = 'ERROR ' + x.message; } if (!(r === e || (/undefined/.test(e) && r.split('|')[0] === e.split('|')[0]))) { mal++; console.log('✗ ' + q + '\n    debe: ' + e + '\n    dio : ' + r); } }
// G220 · opciones de cada app: medio que no existe, vendedor sin montos, ventas solo de hoy, stock justo, órdenes propias
const R = { productos: () => [['Corte clásico', 8000, null], ['Barba', 5000, null], ['Cera mate', 6000, 2]].map(([nombre, precio, stock], i) => ({ id: 'r' + i, nombre, precio, stock })), clientes: () => C, medios: { venta: [['efectivo', 'Efectivo'], ['transferencia', 'Transferencia']] } };
const X = [
  ['vendí una barba con tarjeta', {}, (o, f) => o.medio === '' && f.some((x) => /no hay "tarjeta"/.test(x))], ['vendí una barba con transferencia', {}, (o, f) => o.medio === 'transferencia' && !f.length], ['vendí una barba', {}, (o, f) => o.medio === 'efectivo' && !f.length],
  ['vendí una barba a 9 lucas', { sinMontos: true }, (o, f) => o.lineas[0].precio === 0 && o.lineas[0].prod.nombre === 'Barba' && !f.length], ['vendí un masaje a 9 lucas', { sinMontos: true }, (o, f) => f.some((x) => /no está en la lista/.test(x))],
  ['ayer vendí una barba', { soloHoy: true }, (o, f) => f.some((x) => /ventas de hoy/.test(x))], ['vendí 3 ceras mate', { stockJusto: true }, (o, f) => f.some((x) => /Solo quedan 2/.test(x))], ['vendí 2 ceras mate', { stockJusto: true }, (o, f) => !f.length],
  ['vendí 3 ceras mate', {}, (o, f) => !f.length], ['vendí 1 barba y 2 lucas de propina', {}, (o, f) => o.lineas.some((l) => !l.prod && /propina/i.test(l.nombre) && l.precio * l.cant === 2000) && !f.length],
];
for (const [q, op, v] of X) { let b = false, o; try { o = I.orden(q, { ej: Object.assign({}, R, op), hoy: HOY }); b = v(o, [].concat(I.falta(o))); } catch (x) { o = x.message; } if (!b) { mal++; console.log('✗ G220 ' + q + ' ' + JSON.stringify(op) + ' → ' + JSON.stringify(o).slice(0, 300)); } T.push(q); }
console.log(mal ? '❌ ' + mal + ' de ' + T.length : '✅ G218 a OK · ' + T.length + ' frases'); process.exit(mal ? 1 : 0);
