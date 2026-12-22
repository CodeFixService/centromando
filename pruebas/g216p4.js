// G216 parte 4 · 📛 La app se llama "Billetera" en todo lo que ve la gente (antes también "Libreta de Cobros" / "libreta"). 3 verificaciones, todas FALLAN con lo viejo:
//   1) archivos que se publican de los 6 repos + mensajes de la base sin el nombre viejo · lo interno NO cambió (id de instalación, dirección, sesión lc-auth, Supabase);
//   2) Billetera a 320 px oscuro: portada, crear cuenta, app, Ajustes/Más, legal y link del cliente dicen Billetera, nunca Libreta, sin desborde;
//   3) quien ya tenía la sesión guardada sigue adentro (misma clave del teléfono) y ve su negocio.
// Uso: node g216p4.js
const { execSync } = require('child_process'), fs = require('fs');
const { abrir } = require('./h'), { APPS, entrar } = require('./apps6');
let fallas = 0; const ok = (c, m) => { if (!c) fallas++; console.log((c ? '✓ ' : '✗ ') + m); };
const H = '/home/user/', REPOS = ['centromando', 'despegapyme', 'reservaki', 'bicitaller', 'billetera', 'estacionamiento'];
const VIEJO = /libreta/i;
process.env.ANCHO = '320';
(async () => {
  // 1) Se permite solo lo interno: el proyecto de Supabase (libreta-cobros) y el contacto técnico de los avisos push
  const malos = [];
  for (const r of REPOS) {
    const L = execSync("git ls-files -- '*.html' '*.js' '*.ts' '*.css' '*.sql' '*.json' '*.webmanifest' ':!pruebas'", { cwd: H + r }).toString().trim().split('\n');
    for (const f of L) fs.readFileSync(H + r + '/' + f, 'utf8').split('\n').forEach((l, i) => { if (VIEJO.test(l.replace(/libreta-cobros|libretadecobros\.cl/g, ''))) malos.push(r + '/' + f + ':' + (i + 1)); });
  }
  const B = H + 'billetera/', man = JSON.parse(fs.readFileSync(B + 'manifest.webmanifest', 'utf8')), cfg = fs.readFileSync(B + 'js/config.js', 'utf8');
  const interno = [man.id === './app/', man.start_url === './app/', /zbgfvxsqajtixjzxoxeu\.supabase\.co/.test(cfg), /lc-auth/.test(fs.readFileSync(B + 'js/core.js', 'utf8'))];
  ok(!malos.length && interno.every(Boolean) && man.name === 'Billetera' && man.short_name === 'Billetera' && /MARCA: 'Billetera'/.test(cfg),
    '1) archivos ' + JSON.stringify(malos.slice(0, 8)) + ' (' + malos.length + ') · interno ' + interno + ' · ' + man.name + '/' + man.short_name);

  const db = 'g216p4'; execSync(__dirname + '/base.sh ' + H + 'emprendedor ' + db, { stdio: 'ignore' });
  const t = await abrir(H + 'emprendedor', db), p = t.page, [url, correo, sel, tab] = await APPS.billetera[2](t);
  await p.emulateMedia({ colorScheme: 'dark' });
  const vistas = {};
  const ver = async (n, ruta, ms = 2500) => {
    await p.goto('about:blank'); await p.goto(t.base + ruta); await p.waitForTimeout(ms);
    vistas[n] = await p.evaluate(() => ({ t: document.title, x: document.body.innerText, w: document.documentElement.scrollWidth }));
    await p.screenshot({ path: __dirname + '/capturas/g216p4-' + n + '.png' });
  };
  await ver('portada', '/'); await ver('crear', '/#crear'); await ver('legal', '/legal/'); await ver('cliente', '/c/');
  await entrar(p, t.base, url, correo, 'clave123', sel, tab);
  for (const [n, r] of [['inicio', '/app/'], ['mas', '/app/#mas'], ['ajustes', '/app/#ajustes'], ['datos', '/app/#datos'], ['ayudantes', '/app/#ayudantes'], ['perfil', '/app/#perfil']]) await ver(n, r, 3500);
  const mal = Object.entries(vistas).filter(([, v]) => VIEJO.test(v.t + v.x) || v.w > 320 || v.x.trim().length < 20).map(([n, v]) => n + ':' + v.w + ':' + ((v.t + ' ' + v.x).match(/.{0,30}libreta.{0,30}/i) || [''])[0]);
  const dice = ['portada', 'legal', 'inicio'].filter((n) => /Billetera/.test(vistas[n].t + vistas[n].x));
  const errs = t.errores.filter((e) => !/Failed to load resource|net::ERR_/.test(e));
  ok(!mal.length && dice.length === 3 && /^Billetera · /.test(vistas.portada.t) && !errs.length, '2) pantallas ' + JSON.stringify(mal) + ' · dicen Billetera: ' + dice + ' ' + errs.slice(0, 2).join('|'));

  const ses = await p.evaluate(() => Object.keys(localStorage).filter((k) => /^lc-auth/.test(k)).length);
  await ver('sesion', '/app/', 3500);
  ok(ses > 0 && /Almacén Ana/.test(vistas.sesion.x) && /billetera/i.test(vistas.sesion.t) && !VIEJO.test(vistas.sesion.t), '3) sesión guardada (lc-auth) sigue · ' + vistas.sesion.t);
  await t.cerrar();
  console.log(fallas ? '✗ ' + fallas + ' falla(s)' : '✓ g216p4 OK'); process.exit(fallas ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
