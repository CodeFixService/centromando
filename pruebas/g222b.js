// G222 b · 🎓 El Asistente aprende: guarda lo que no entiende, aprende de lo que eliges y de lo que enseña el admin. Uso: node g222b.js
//   1) algo que no sabe → "estoy en entrenamiento" y queda guardado SIN el nombre, el número ni el correo;
//   2) eliges una opción → la próxima vez (otra forma parecida, tras recargar) va directo; lo de un negocio no lo ve otro;
//   3) el admin enseña una respuesta → la recibe quien preguntó, y una cuenta normal no puede enseñar.
process.env.ANCHO = process.env.ANCHO || '320';
const { abrir } = require('./h'); const { APPS, entrar, execSync } = require('./apps6');
let f = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) f++; };
(async () => {
  const [repo] = APPS.billetera, db = 'g222b_bil'; execSync(__dirname + '/base.sh ' + repo + ' ' + db, { stdio: 'ignore' });
  const t = await abrir(repo, db), p = t.page, su = (q, a) => t.sim.su(q, a);
  const como = async (id, q, a) => { const c = await t.sim.pool.connect(); try { await c.query("select set_config('request.jwt.claim.sub', $1, false)", [id]); return (await c.query(q, a)).rows[0].r; } finally { await c.query("select set_config('request.jwt.claim.sub', '', false)"); c.release(); } };
  const di = async (x) => { await p.fill('#cfxiaQ', x); await p.click('[data-ia=ir]'); await p.waitForTimeout(1500); };
  const ult = () => p.locator('#cfxiaH .ia').last().innerText(), abre = async () => { await p.waitForTimeout(3000); await t.sinModales(p); await p.evaluate(() => CFX_IA.abrir()); await p.waitForTimeout(1500); };
  try {
    const ADM = (await t.sim.crearUsuario('juanjosuecastilloloyola@gmail.com', 'admin123')).id; await su('select privado.fijar_admin()');
    const crea = async (m, n) => { const u = await t.sim.crearUsuario(m, 'clave123'); await como(u.id, 'select public.aceptar_terminos() r'); await como(u.id, "select public.crear_negocio($1,'almacen',true) r", [n]); return u.id; };
    const A = await crea('dueno@x.cl', 'Almacén Ana'), B = await crea('otro@x.cl', 'Kiosko Beto'); await como(A, "select public.crear_cliente('Rosalía Pérez', null, null, null, null, null, null, 0, false, true) r");
    await su("update public.cfx_modulos_registro set prendido = true where clave = 'ia'");
    await entrar(p, t.base, '/#ingresar', 'dueno@x.cl', 'clave123'); await p.goto(t.base + '/app/#inicio'); await p.reload(); await abre();
    await di('teletransporta a rosalia al planeta 4567 zutano@x.cl'); const u1 = await ult(), L = await su('select frase, estado from public.cfx_ia_frases');
    ok(/en entrenamiento/.test(u1) && L.length === 1 && L[0].estado === 'pendiente' && L[0].frase === 'teletransporta a nombre al planeta # correo', '1) no sabe → avisa y guarda limpio: "' + (L[0] || {}).frase + '" · ' + u1.slice(0, 60)); await t.foto('g222b-entrena');
    if (process.env.VER) { for (const x of ['clientes jubilados morosidad','cosas del local bonito','cartel con precios rebajados','cambiar letrero del negocio','poner musica en el local','ajustar colores bonitos']) console.log(x, JSON.stringify(await p.evaluate(async (x) => { const c = await CFX_IA.conversar(x); return [c.tipo, ((c.entender || {}).alternativas || []).map((a) => a.k + ' ' + a.score)]; }, x))); }
    // Enseña eligiendo: la persona toca una opción de la lista que le ofrece
    await di('clientes jubilados morosidad'); const pr = await p.locator('#cfxiaR [data-k]').count(); const el = p.locator('#cfxiaR [data-k]').last(), kk = await el.getAttribute('data-k'); await el.click(); await p.waitForTimeout(1500);
    await p.goto(t.base + '/app/#inicio'); await p.reload(); await abre(); await di('los clientes jubilados con morosidad'); const u2 = await ult(), k2 = await p.locator('#cfxiaR [data-k]').first().getAttribute('data-k'), deB = await como(B, 'select public.cfx_ia_aprendido() r');
    ok(pr > 1 && /ya lo aprendí/i.test(u2) && k2 === kk && deB.length === 0, '2) elegí ' + kk + ' → al recargar va directo a ' + k2 + '; el otro negocio ve ' + deB.length + ' · ' + u2); await t.foto('g222b-aprendio');
    const no = await como(A, "select public.cfx_ia_ensenar('teletransporta a nombre al planeta # correo', 'hackeo') r").catch((e) => 'rechazado'), lis = await como(ADM, 'select public.cfx_ia_frases_lista() r');
    const si = await como(ADM, "select public.cfx_ia_ensenar($1, 'Todavía no viajo, pero puedo anotarlo.', '') r", [lis.pendientes[0].frase]);
    await p.goto(t.base + '/app/#inicio'); await p.reload(); await abre(); await di('teletransporta a rosalia al planeta 99 otro@x.cl'); const u3 = await ult();
    ok(no === 'rechazado' && lis.pendientes.length === 1 && si.ok && si.avisados === 1 && /Todavía no viajo/.test(u3), '3) admin enseña (avisa a ' + si.avisados + ') y responde: ' + u3 + ' · cuenta normal: ' + JSON.stringify(no));
    const er = t.errores.filter((e) => !/favicon|404|net::|Failed to fetch/.test(e)); ok(!er.length && await t.anchoOk(), 'sin errores de consola y cabe en 320 px ' + er.slice(0, 3).join(' | '));
  } catch (e) { ok(false, e.message.split('\n').slice(0, 3).join(' ')); await t.foto('g222b-error').catch(() => {}); }
  await t.cerrar(); console.log(f ? '❌ ' + f + ' fallas' : '✅ G222 b OK'); process.exit(f ? 1 : 0);
})();
