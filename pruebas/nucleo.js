// G213: ¿la copia de una app es la del núcleo de hoy? Las copias van reducidas (nucleo/minificar.mjs), ya no son iguales al original.
// Uso: const { alDia } = require('./nucleo'); alDia('/home/user/reservaki/shared/ui.js')
const fs = require('fs'), path = require('path');
const { reducir, lista } = require('../nucleo/minificar.mjs');
const hechos = {};
const copia = (nombre) => hechos[nombre] || (hechos[nombre] = reducir(nombre).code);
const alDia = (ruta) => { try { return fs.readFileSync(ruta, 'utf8') === copia(path.basename(ruta)); } catch (e) { return false; } };
module.exports = { alDia, copia, lista };
