// G241 🏷️ CM → Apps (a 320 px): cada app sale solo con su nombre, sin "· lo que hace". FALLA con lo viejo (Despega Pyme · Tienda, caja y pedidos).
const { execSync } = require('child_process'), fs = require('fs'), { abrir } = require('./h');
(async () => {
  process.env.ANCHO = '320'; const R = '/home/user/centromando';
  execSync(__dirname + '/base.sh ' + R + ' g241_cm', { stdio: 'ignore' });
  const t = await abrir(R, 'g241_cm'), p = t.page; let ok = false;
  const correo = (/['"]([\w.+-]+@gmail\.com)['"]/.exec(fs.readFileSync(R + '/supabase/instalar.sql', 'utf8')) || [])[1];
  try {
    await t.sim.crearUsuario(correo, 'admin123'); await t.sim.su('update public.profiles set terms_at = now()').catch(() => {});
    await p.goto(t.base + '/'); await p.fill('input[type=email]', correo); await p.fill('input[type=password]', 'admin123'); await p.press('input[type=password]', 'Enter');
    await p.waitForURL(/admin/); await p.waitForTimeout(1500); await t.sinModales();
    await p.evaluate(() => document.querySelector('nav.tabs button[data-v="apps"]').click()); await p.waitForTimeout(2500); await t.sinModales();
    const n = await p.$$eval('#v-apps .app-ico + .grow h3', (x) => x.map((e) => e.textContent.trim()));
    ok = ['Centro de Mando', 'Billetera', 'Despega Pyme', 'Reservaki', 'BiciTaller', 'Estaciona'].every((x) => n.includes(x)) && !n.some((x) => x.includes('·'));
    await t.foto('g241-apps');
    console.log((ok ? '✓ ' : '✗ ') + 'nombres en CM → Apps: ' + n.join(' | '));
  } catch (e) { console.log('✗ ' + e.message); }
  process.exit(ok ? 0 : 1);
})();
