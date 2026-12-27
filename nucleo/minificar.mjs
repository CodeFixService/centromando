// CodeFix · Núcleo · Reduce los .js y tema.css del núcleo para las copias que van en cada app (G213 parte 1).
// Lo usa sincronizar.py. El original con comentarios vive SOLO en nucleo/: las copias no se editan.
//   node nucleo/minificar.mjs <carpeta>              deja en <carpeta> la copia reducida de cada archivo
//   node nucleo/minificar.mjs --donde ui.js:12:340   un error de la app en ui.js línea 12, columna 340 → su línea en nucleo/ui.js
// Los nombres de variables y funciones NO se cambian: achicarlos ahorra solo 3 % más ya comprimido
// y los errores del capturador (G214 🛟) dirían "t is not a function" en vez del nombre de verdad.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { createRequire, SourceMap } from 'node:module';
import { dirname, join, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = dirname(fileURLToPath(import.meta.url));
const { transformSync } = createRequire(import.meta.url)('esbuild');  // versión fija en package.json: misma entrada = misma copia
const FUERA = new Set(['sw-errores.js', 'portada-entrada.js']);  // va pegado dentro de cada sw.js, legible

export const lista = () => readdirSync(AQUI).filter((f) => /\.js$/.test(f) && !FUERA.has(f)).concat('tema.css').sort();
export function reducir(nombre) {
  const css = /\.css$/.test(nombre);
  const r = transformSync(readFileSync(join(AQUI, nombre), 'utf8'), {
    loader: css ? 'css' : 'js', charset: 'utf8', legalComments: 'none', lineLimit: 200, sourcemap: 'external', sourcefile: nombre,
    minifyWhitespace: true, minifySyntax: true, minifyIdentifiers: false,
    banner: '/* Copia reducida: se edita en centromando/nucleo/' + nombre + ' */',
  });
  if (r.warnings.length) throw new Error(nombre + ': ' + r.warnings.map((x) => x.text + ' (línea ' + (x.location || {}).line + ')').join(' · '));
  return r;
}

if (process.argv[1] && fileURLToPath(import.meta.url).endsWith(basename(process.argv[1]))) {
  const [a, b] = process.argv.slice(2);
  if (a === '--donde') {
    const [, archivo, l, c] = /([\w-]+\.(?:js|css)):(\d+):(\d+)/.exec(b || '') || [];
    if (!archivo) { console.error('Uso: node nucleo/minificar.mjs --donde ui.js:12:340'); process.exit(1); }
    const e = new SourceMap(JSON.parse(reducir(archivo).map)).findEntry(l - 1, c - 1);
    if (e.originalLine === undefined) { console.error('Ese lugar no existe en ' + archivo + ' (¿la app usa otra versión del núcleo?)'); process.exit(1); }
    console.log('nucleo/' + archivo + ':' + (e.originalLine + 1) + ':' + (e.originalColumn + 1));
    console.log(readFileSync(join(AQUI, archivo), 'utf8').split('\n')[e.originalLine].trim().slice(0, 300));
  } else if (a) for (const f of lista()) writeFileSync(join(a, f), reducir(f).code);
  else { console.error('Falta la carpeta de destino'); process.exit(1); }
}
