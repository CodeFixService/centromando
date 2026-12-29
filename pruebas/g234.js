/* G234 🛸 Centro de Mando práctico. Frases de "Anotar" (sin navegador): node g234.js
   La parte 6 suma aquí sus 3 pruebas generales. "Ahora" = martes 29/12/2026, 09:00 (salvo donde se indica). */
const fs = require('fs'), vm = require('vm'), path = require('path');
const pad = (n) => String(n).padStart(2, '0'), iso = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const fechaDe = (s) => { const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d); };
const App = { iso, fechaDe, sumarDias: (s, n) => { const d = fechaDe(s); d.setDate(d.getDate() + n); return iso(d); }, hoy: () => iso(new Date()), esc: String, toast() {}, modal() {} };
const w = { App, CM: { items: [] }, document: { addEventListener() {} } }; w.window = w;
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../app/anotar.js'), 'utf8'), w);
const CM = w.CM, AHORA = '2026-12-29T09:00';
// [frase, 'tipo|fecha|hora|título' + '|rep' o '|mN', ahora]
const FRASES = [
  ['hoy en la mañana llamar a Juan', 'tarea|2026-12-29||Llamar a Juan'],
  ['hoy en la mañana llamar a Juan', 'tarea|2026-12-29|09:00|Llamar a Juan', '2026-12-29T07:00'],
  ['en la mañana llamar a Juan', 'tarea|2026-12-30|09:00|Llamar a Juan', '2026-12-29T20:00'],
  ['mañana en la mañana llamar a Juan', 'tarea|2026-12-30|09:00|Llamar a Juan'],
  ['mañana, llamar a Juan', 'tarea|2026-12-30||Llamar a Juan'],
  ['mañana a las 10:30 llamar a Maya', 'tarea|2026-12-30|10:30|Llamar a Maya'],
  ['pasado mañana en la tarde ir al banco', 'tarea|2026-12-31|16:00|Ir al banco'],
  ['pagar el arriendo el 15 de enero', 'tarea|2027-01-15||Pagar el arriendo'],
  ['El 15/1 pagar la luz', 'tarea|2027-01-15||Pagar la luz'],
  ['pagar el 5', 'tarea|2027-01-05||Pagar'],
  ['reunión el lunes 4 a las 5 y media', 'tarea|2027-01-04|17:30|Reunión'],
  ['el 3 de marzo de 2028 renovar permiso', 'tarea|2028-03-03||Renovar permiso'],
  ['el primero de mayo cerrar el local', 'tarea|2027-05-01||Cerrar el local'],
  ['en 2 horas sacar la ropa', 'tarea|2026-12-29|11:00|Sacar la ropa'],
  ['en media hora llamar a Ana', 'tarea|2026-12-29|09:30|Llamar a Ana'],
  ['en una hora y media salir', 'tarea|2026-12-29|10:30|Salir'],
  ['en 3 días revisar el pedido', 'tarea|2027-01-01||Revisar el pedido'],
  ['en 2 horas cerrar', 'tarea|2026-12-30|01:00|Cerrar', '2026-12-29T23:00'],
  ['hoy en la noche escribir a Pedro', 'tarea|2026-12-29|20:00|Escribir a Pedro'],
  ['esta tarde llamar a Ana', 'tarea|2026-12-29|16:00|Llamar a Ana'],
  ['a las 5 llamar a Ana', 'tarea|2026-12-29|17:00|Llamar a Ana'],
  ['mañana a las 5 de la mañana viajar', 'tarea|2026-12-30|05:00|Viajar'],
  ['mañana a las 8 de la noche cena con Ana', 'tarea|2026-12-30|20:00|Cena con Ana'],
  ['mañana a las 7 am ir a la feria', 'tarea|2026-12-30|07:00|Ir a la feria'],
  ['mañana despertar a las 6', 'tarea|2026-12-30|06:00|Despertar'],
  ['hoy a las 9 llamar a Ana', 'tarea|2026-12-29|21:00|Llamar a Ana', '2026-12-29T15:00'],
  ['a las 10:30 llamar a Ana', 'tarea|2026-12-30|10:30|Llamar a Ana', '2026-12-29T15:00'],
  ['mañana al mediodía almuerzo con Ana', 'tarea|2026-12-30|12:00|Almuerzo con Ana'],
  ['mañana cuarto para las 5 buscar a Leo', 'tarea|2026-12-30|16:45|Buscar a Leo'],
  ['mañana llamar por lo del viernes', 'tarea|2026-12-30||Llamar por lo del viernes'],
  ['comprar tinta para el viernes', 'tarea|2027-01-01||Comprar tinta'],
  ['recuérdame pagar la patente mañana', 'tarea|2026-12-30|09:00|Pagar la patente'],
  ['recuérdame llamar a Juan', 'tarea|2026-12-29|10:00|Llamar a Juan'],
  ['todos los lunes y jueves regar las plantas', 'tarea|2026-12-31||Regar las plantas|1,4'],
  ['todos los días a las 8 abrir el local', 'tarea|2026-12-30|08:00|Abrir el local|1,2,3,4,5,6,7'],
  ['pagar el arriendo el 5 de cada mes', 'tarea|2027-01-05||Pagar el arriendo|m5'],
  ['cada mes pagar internet el 31', 'tarea|2026-12-31||Pagar internet|m31'],
  ['comprar tinta, papel y clips', 'tarea|||Comprar tinta, papel y clips'],
  ['comprar 2 manteles y 1/2 kilo de pan', 'tarea|||Comprar 2 manteles y 1/2 kilo de pan'],
  ['curso de 3 horas', '|||Curso de 3 horas'],
  ['atención 24/7', '|||Atención 24/7'],
  ['clave del wifi del local', '|||Clave del wifi del local'],
  ['Carlos quiere una torta', '|||Carlos quiere una torta'],
  ['idea: vender packs el viernes', 'nota|||Vender packs el viernes'],
  ['nota: el portón se cierra a las 8', 'nota|||El portón se cierra a las 8'],
  ['pedido de Ana para el viernes', 'pedido|2027-01-01||Ana'],
  ['reunión de 10:00 a 12:00 mañana', 'tarea|2026-12-30|10:00|Reunión de 10:00 a 12:00']
];
// [frase, ¿se separa sola?, títulos]. Ante la duda NO se separa sola: queda el botón.
const VARIAS = [
  ['mañana llamar a Juan, el viernes entregar el pedido de Ana, comprar tinta', true, ['Llamar a Juan 2026-12-30', 'Entregar el pedido de Ana 2027-01-01', 'Comprar tinta ']],
  ['comprar tinta, papel y clips', false, ['Comprar tinta ', 'Comprar papel ', 'Comprar clips ']],
  ['comprar tinta, papel y clips, llamar a Juan', true, ['Comprar tinta, papel y clips ', 'Llamar a Juan ']],
  ['mañana llamar a Juan y el viernes entregar el pedido', true, ['Llamar a Juan 2026-12-30', 'Entregar el pedido 2027-01-01']],
  ['llamar a Juan, mañana a las 10', false, []],
  ['mañana, llamar a Juan', false, []],
  ['llamar a Juan y a Ana', false, ['Llamar a Juan ', 'Llamar a Ana ']],
  ['pasar a buscar y entregar el pedido', false, ['Pasar a buscar ', 'Entregar el pedido ']],
  ['mañana dentista, el viernes reunión con Ana', true, ['Dentista 2026-12-30', 'Reunión con Ana 2027-01-01']],
  ['pagar la luz\npagar el agua\nllamar a Leo', true, ['Pagar la luz ', 'Pagar el agua ', 'Llamar a Leo ']],
  ['pedido de Ana para mañana, comprar cajas', true, ['Ana 2026-12-30', 'Comprar cajas ']],
  ['si puedo, llamar a Ana', false, null]
];
function frases() {
  const mal = [];
  FRASES.forEach(([f, x, a]) => { const r = CM.entender(f, a || AHORA), v = [r.tipo, r.fecha || '', r.hora || '', r.titulo].join('|') + (r.mes ? '|m' + r.mes : r.rep ? '|' + r.rep : ''); if (v !== x) mal.push(f + '\n   debía ' + x + '\n   salió ' + v); });
  VARIAS.forEach(([f, s, L]) => { const r = CM.separar(f, AHORA), v = r.forzada.map((e) => e.titulo + ' ' + (e.fecha || '')); if (r.seguro !== s || (L && (s || L.length) && v.join('§') !== L.join('§'))) mal.push('[varias] ' + f + '\n   debía ' + s + ' ' + JSON.stringify(L) + '\n   salió ' + r.seguro + ' ' + JSON.stringify(v)); });
  return mal;
}
module.exports = { FRASES, VARIAS, frases, CM };
if (require.main === module) { const mal = frases(); console.log(mal.length ? '❌ ' + mal.join('\n❌ ') : '✅ frases: ' + (FRASES.length + VARIAS.length)); process.exitCode = mal.length ? 1 : 0; }
