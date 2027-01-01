"""CodeFix · Núcleo · 🚪 Portada universal: UN diseño (portada.css) y UN comportamiento (portada-entrada.js); aquí van los textos de cada negocio.

sincronizar.py la escribe en el index.html de cada app entre las marcas INI y FIN (dentro de la página: se ve al tiro, sin esperar archivos).
Cambiar un texto → APPS, aquí. Cambiar el diseño → portada.css. Nunca en el index.html de la app.
Reglas: todo lo que se promete existe en la app y el plan dice la verdad · sin testimonios ni cifras de clientes inventadas · íconos de línea (iconos.js).
Estaciona no lleva (parte directo en el mapa) y el Centro de Mando tampoco (es el panel personal).
"""
import json, os, re

AQUI = os.path.dirname(os.path.abspath(__file__))
INI, FIN = '<!-- >>> CFX portada (no editar aquí: nucleo/portada.py con sincronizar.py) -->', '<!-- <<< CFX portada -->'

APPS = {
    'emprendedor': dict(
        nombre='Billetera', color='#047857', sesion='lc-auth', subs=['billetera', 'emprendedor'], plan='Pro',
        crear='#crear', entrar='#ingresar', legal=[('Términos', 'legal/#terminos'), ('Privacidad', 'legal/#privacidad'), ('Uso aceptable', 'legal/#uso')],
        para='Para almacenes, ferias y emprendedores', titulo=('Tu negocio en el bolsillo.', 'Cobra sin vergüenza.'),
        bajada='Ventas, gastos y fiado en 3 segundos. Tu cliente ve lo que debe con un link y te paga por transferencia.',
        boton='Empezar gratis', sellos=[('regalo', 'Prueba Pro gratis cuando quieras'), ('tarjeta', 'Sin tarjeta'), ('senal', 'Funciona sin internet')],
        tel=dict(t='Te deben en total', n=184300, dos=[('Entró', '$412.000'), ('Salió', '$158.500')],
                 filas=[('JP', 'Juan Pérez', 'Vence hoy', '$12.500', ''), ('MS', 'María Soto', 'Cuota 2 de 3', '$33.333', '')], boton=('chat', 'Cobrar por WhatsApp')),
        globos=[('ok', 'María pagó $20.000'), ('recibo', 'Comprobante recibido'), ('tendencia', '+18% este mes')],
        ben_t='Deja el cuaderno. Y deja de perseguir.',
        ben=[('rayo', 'Anota en 3 segundos', 'Teclado grande y listo. Si no hay señal, se guarda igual y sube después.'),
             ('enlace', 'El link cobra por ti', 'Tu cliente ve su deuda con un PIN, te transfiere y sube su comprobante.'),
             ('billetera', 'Tu caja siempre al día', 'Cuánto entró, en qué se fue y quién te debe, sin sacar cuentas.')],
        mas=['Ventas en cuotas: el calendario se arma solo', 'Cobra a todos de una, un toque por cliente', 'Recibos con imagen, directo a WhatsApp',
             'Cobra dentro de la ley: horarios y mensajes correctos', 'El color de la app, a tu gusto'],
        pasos='Crea tu cuenta con tu correo, en 1 minuto. Anota las ventas, los gastos y quién te debe. Después manda el link: tu cliente ve su cuenta y te paga por transferencia.',
        free=['Ventas, gastos y fiado', 'Link del cliente con PIN', 'Cobro por WhatsApp'],
        pro=['Todo con más espacio', 'Cobrar a todos de una', 'Recibos con imagen', 'Reportes avanzados y metas', 'Excel, PDF e historial completo', 'Billeteras conectadas con familia y amigos', 'Descuento en cada módulo'],
        preg=[('¿Para qué negocios sirve?', 'Almacenes, puestos de feria, ventas por catálogo, servicios y emprendimientos: cualquiera que venda, fíe o venda en cuotas y quiera dejar el cuaderno.'),
              ('¿Mis clientes tienen que descargar algo?', 'No. Les llega un link por WhatsApp y entran con un PIN.'),
              ('¿Cobran comisión?', 'No. Te transfieren directo a tu cuenta.'),
              ('¿Qué pasa después de los días de Pro?', 'Sigues gratis en Free. Lo Pro queda en pausa y no se borra nada.'),
              ('¿Quién ve mis datos?', 'Solo tú. Cada billetera es personal y privada. Tu cliente ve solo su propia cuenta con su link y PIN. Si conectas tu billetera con otra persona (Pro), ella ve únicamente lo que anotan entre ustedes dos: nunca tus clientes, tu caja ni tus gastos.'),
              ('¿Puedo pagar Pro por año?', 'Sí. Eliges mensual o anual al pasar a Pro; el anual sale más barato. Pagas con link o transferencia y subes la foto del comprobante.')],
        fin='Hoy cobras lo que te deben', fin_b='Crear mi cuenta gratis'),
    'barberia': dict(
        nombre='Reservaki', color='#0f766e', sesion='barb-auth', recuerdo='barb:local', subs=['barberia', 'reservaki'], plan='Premium',
        crear='registro/', entrar='#entrar', legal=[('Términos y privacidad', 'legal.html')],
        para='Para barberías, spas y centros de belleza', titulo=('Tu agenda se llena sola.', 'Tú solo atiende.'),
        bajada='Tus clientes reservan desde un link, a cualquier hora, y dejan un abono. Tú ves el día ordenado en el celular.',
        boton='Crear mi agenda gratis', sellos=[('regalo', 'Plan Free para siempre'), ('tarjeta', 'Sin tarjeta'), ('usuarios', 'Tus clientes no pagan')],
        tel=dict(t='Hoy tienes', n=6, u=' horas', dos=[('Abonos', '$30.000'), ('Libres', '2 horas')],
                 filas=[('CR', 'Camila Rojas', '10:00, corte y color', 'Abonó', 'v'), ('DS', 'Diego Soto', '11:30, corte y barba', 'Abonó', 'v'), ('VM', 'Vale Muñoz', '13:00, corte', 'Por abonar', '')], boton=('compartir', 'Compartir mi link')),
        globos=[('calendario', 'Nueva hora: 16:30'), ('ok', 'Abono recibido'), ('luna', 'Reservó a las 23:40')],
        ben_t='Suelta el teléfono mientras atiendes.',
        ben=[('enlace', 'Reservan solos con tu link', 'En tu Instagram, en WhatsApp o con un QR en el espejo. Sin crear cuenta.'),
             ('escudo', 'Con abono, menos plantones', 'La hora se confirma con un abono y su comprobante, y tú decides cuánto pedir.'),
             ('calendario', 'Una agenda por profesional', 'Cada uno con sus horas, sin choques. Tú ves cómo viene el día.')],
        mas=['Caja del día con lo que cobró cada uno', 'Comprobante para el cliente', 'Tus servicios listos de fábrica: solo pones el precio', 'Calificaciones de tus clientes',
             'Gift cards, membresías y portafolio de trabajos como módulos aparte'],
        pasos='Elige si tienes barbería o spa y crea tu cuenta. Pon tus servicios y tu horario. Comparte tu link: las reservas llegan solas a tu agenda.',
        cliente=('¿Vienes a reservar una hora?', 'Abre el link o el QR que te dio tu negocio: puedes reservar sin cuenta.', 'Entrar a mi cuenta', '#entrar'),
        free=['Agenda y link de reservas', 'Abono con comprobante', 'Caja y comprobantes', 'Agenda para ti y tu equipo'],
        pro=['Más profesionales, clientes y servicios', 'Estadísticas y reportes de caja', 'Comisiones por profesional', 'Fotos en tus servicios', 'Descuento en cada módulo'],
        preg=[('¿Para quién sirve esta agenda online?', 'Para barberías, spas y centros de belleza que quieren recibir reservas por internet sin contestar mensajes todo el día.'),
              ('¿Mis clientes tienen que instalar algo?', 'No. Abren tu link, eligen la hora y listo. Ni siquiera necesitan cuenta.'),
              ('¿A quién le llega el abono?', 'A ti, directo: por transferencia o con tu propio link de pago.'),
              ('¿Qué pasa si no pago Premium?', 'Sigues en Free para siempre. Tu agenda y tus clientes no se borran.'),
              ('¿Sirve si trabajo sin equipo?', 'Sí. Partes con tu propia agenda y sumas gente cuando la necesites.')],
        fin='Tu próxima reserva puede llegar mientras duermes', fin_b='Crear mi agenda gratis'),
    'taller': dict(
        nombre='BiciTaller', color='#15803d', sesion='bt-auth', subs=['bicitaller', 'taller'], plan='Premium',
        crear='n/#taller', entrar='#entrar', legal=[('Términos y privacidad', 'legal/')],
        para='Para talleres de bicicletas', titulo=('Se acabó el «¿está lista mi bici?».', 'Tu cliente lo ve solo.'),
        bajada='Recibes la bici, anotas el trabajo y tu cliente sigue el avance desde un link. Tú, a los fierros.',
        boton='Crear mi taller gratis', sellos=[('regalo', 'Plan gratis para siempre'), ('tarjeta', 'Sin tarjeta'), ('usuarios', 'El ciclista no paga')],
        tel=dict(t='En el taller', n=5, u=' bicis', dos=[('En reparación', '3'), ('Listas', '2')],
                 filas=[('PM', 'MTB aro 29', 'Pedro, mantención', 'Lista', 'v'), ('AL', 'Ruta azul', 'Ana, frenos', 'En taller', ''), ('JC', 'Urbana roja', 'Javi, cambio de cadena', 'Recibida', '')], boton=('campana', 'Avisar que está lista')),
        globos=[('ok', 'Pedro ya sabe'), ('calendario', 'Nueva reserva: martes'), ('camara', 'Fotos de llegada')],
        ben_t='Menos mensajes. Más bicis entregadas.',
        ben=[('ojo', 'El cliente sigue su bici', 'Recibida, en reparación, lista: lo ve en su link y no te interrumpe.'),
             ('camara', 'Fotos de cómo llegó', 'Fotos de llegada y entrega en cada orden. Si hay dudas, está todo ahí.'),
             ('calendario', 'Reservas con abono', 'Eligen día y servicio desde tu página, y abonan con comprobante.')],
        mas=['Tablero con cada bici y su estado', 'Revisión punto por punto: frenos, cambios, ruedas y más', 'Tu taller aparece en el directorio', 'Calificaciones de tus clientes',
             'Presupuestos y stock como módulos aparte'],
        pasos='Crea la cuenta de tu taller. Recibe la primera bici con sus fotos. Manda el link: tu cliente ve el avance hasta que está lista.',
        cliente=('¿Eres ciclista?', 'Busca un taller cerca de ti y reserva tu hora gratis.', 'Buscar taller', 'd/'),
        free=['Tu página de reservas', 'Hasta 30 reservas online al mes', 'Abono con comprobante', 'Órdenes de trabajo y calificaciones'],
        pro=['Reservas online casi ilimitadas', 'Hasta 10 personas con su propia cuenta', 'Estadísticas de ingresos y servicios', 'Apareces primero en el directorio', 'Descuento en cada módulo'],
        preg=[('¿Cómo me encuentran ciclistas nuevos?', 'Tu taller de bicicletas aparece en el directorio, y desde ahí pueden reservar su mantención o reparación.'),
              ('¿Mi cliente tiene que instalar algo?', 'No. Le llega un link y ahí ve el estado de su bici.'),
              ('¿A quién le llega el abono?', 'A ti, directo. El cliente sube su comprobante y tú lo revisas.'),
              ('¿Qué pasa si no pago Premium?', 'Sigues en el plan gratis. Tus órdenes y clientes no se borran.')],
        fin='La próxima bici, sin cuaderno', fin_b='Crear mi taller gratis'),
    'Aplicaciones': dict(
        nombre='Despega Pyme', color='#2563eb', sesion='cfx-auth', subs=['despega', 'aplicaciones', 'despegapyme'], plan='Pro',
        crear='n/', entrar='#entrar', legal=[('Términos y privacidad', 'apps/legal/')],
        para='Para pymes de cualquier rubro', titulo=('Tu tienda lista hoy.', 'Vende por WhatsApp con un link.'),
        bajada='Subes tus productos, compartes el link y los pedidos llegan ordenados. Con caja y stock en la misma app.',
        boton='Crear mi tienda gratis', sellos=[('regalo', 'Plan gratis para siempre'), ('tarjeta', 'Sin tarjeta'), ('tienda', 'Con o sin local')],
        tel=dict(t='Vendido hoy', n=86500, dos=[('Pedidos', '4'), ('Por despachar', '2')],
                 filas=[('PN', 'Polerón negro', 'Ana, retira en tienda', '$18.990', ''), ('TC', 'Tazón cerámica', 'Luis, despacho', '$7.500', '')], boton=('compartir', 'Compartir mi tienda')),
        globos=[('bolsa', 'Nuevo pedido: $18.990'), ('recibo', 'Comprobante recibido'), ('caja', 'Stock descontado')],
        ben_t='Vende sin perderte entre los chats.',
        ben=[('tienda', 'Una tienda con tu link y QR', 'Para WhatsApp, Instagram o el mesón. Tu cliente elige y pide sin preguntarte el precio.'),
             ('bolsa', 'Pedidos con su comprobante', 'Cada pedido llega con lo que compró y su pago. Nada se queda sin responder.'),
             ('caja', 'Caja y stock juntos', 'Vendes en el local o por el link y el stock se descuenta del mismo lugar.')],
        mas=['Diseños publicitarios con tus productos', 'Seguimiento del pedido para tu cliente', 'Caja que sigue funcionando sin internet', 'Boleta electrónica y más módulos, solo si los necesitas'],
        pasos='Cuéntanos el nombre y el rubro de tu negocio. Sube tus primeros productos con foto y precio. Comparte el link de tu tienda y recibe pedidos.',
        cliente=('¿Eres cliente de una tienda?', 'Abre el link que te mandó la tienda para ver sus productos y pedir.', 'Entrar a mi cuenta', '#entrar'),
        free=['Tienda con link y QR', 'Caja rápida', 'Pedidos online'],
        pro=['Más productos, clientes y diseños', 'Pedidos online ilimitados', 'Reporte semanal y aviso de stock bajo', 'Respaldo diario', 'Descuento en cada módulo'],
        preg=[('¿Necesito tener una página web?', 'No. Tu tienda online ya trae su propio link y su QR: la creas gratis y la compartes por WhatsApp o Instagram.'),
              ('¿Necesito saber de computación?', 'No. Si sabes subir una foto a WhatsApp, puedes armar tu tienda.'),
              ('¿Cómo me pagan?', 'Directo a ti: por transferencia con comprobante o con tu propio link de pago.'),
              ('¿Qué pasa si no pago Pro?', 'Sigues en el plan gratis. Tu tienda y tus productos no se borran.')],
        fin='Tu primera venta parte con un link', fin_b='Crear mi tienda gratis'),
}


# 🔎 Lo que leen Google y WhatsApp (título, texto, imagen al compartir, sitemap.xml y robots.txt). Vale para las 5 apps públicas; el CM no lleva.
# ¿Dominio propio algún día? Cambiar SITIO y volver a sincronizar.
SITIO = 'https://{}.codefixservice.workers.dev/'
WEB = {
    'emprendedor': ('billetera', 'Billetera', 'Billetera · Controla ventas, gastos y fiado en tu celular', 'App gratis para almacenes, ferias y emprendedores de Chile. Anota ventas, gastos y fiado, y cobra con un link por WhatsApp.', []),
    'barberia': ('reservaki', 'Reservaki', 'Reservaki · Agenda online gratis para barberías y spas', 'Tus clientes reservan solos desde un link y dejan un abono. Agenda, caja y equipo en tu celular. Parte gratis, sin tarjeta.', ['registro/']),
    'taller': ('bicitaller', 'BiciTaller', 'BiciTaller · App para talleres de bicicletas', 'Órdenes de trabajo, fotos y reservas con abono. Tu cliente ve el estado de su bici desde un link. Parte gratis, sin tarjeta.', ['n/', 'd/']),
    'Aplicaciones': ('despegapyme', 'Despega Pyme', 'Despega Pyme · Crea tu tienda online gratis y vende por WhatsApp', 'Tienda con link y QR, pedidos, caja y stock en una sola app para pymes de Chile. Parte gratis, sin tarjeta.', ['n/']),
    'estacionamiento': ('estacionamiento', 'Estaciona', 'Estaciona · Arrienda o publica estacionamientos', 'Arrienda o publica estacionamientos en Santiago. Personas verificadas, mapa interactivo y chat seguro.', ['conoce/']),
}
# 🔑 Código de Google Search Console de cada app (Search Console → Etiqueta HTML → lo que va en content="…"). Vacío = no se escribe. Despega ya lo tiene en su index.html.
GOOGLE = {'emprendedor': '', 'barberia': '', 'taller': '', 'estacionamiento': ''}
CAB, CABF = '<!-- >>> CFX buscadores (no editar aquí: nucleo/portada.py con sincronizar.py) -->', '<!-- <<< CFX buscadores -->'


def buscadores(r, repo):
    """Título, descripción y etiquetas del <head>, más robots.txt y sitemap.xml."""
    if repo not in WEB:
        return
    sub, nombre, titulo, texto, otras = WEB[repo]
    if repo == 'estacionamiento':
        conoce(r)
    u = SITIO.format(sub)
    p = os.path.join(r, 'index.html')
    s = v = open(p, encoding='utf-8').read()
    if CAB in s:
        s = s[:s.index(CAB)] + s[s.index(CABF) + len(CABF) + 1:]
    s = re.sub(r'[ \t]*<meta (?:name="robots"|property="og:[^"]*")[^>]*>\n', '', s)
    s = re.sub(r'<title>[^<]*</title>', '<title>' + titulo + '</title>', s, count=1)
    s = re.sub(r'<meta name="description" content="[^"]*">', '<meta name="description" content="' + texto + '">', s, count=1)
    app = {'@type': 'SoftwareApplication', 'name': nombre, 'url': u, 'description': texto, 'applicationCategory': 'BusinessApplication', 'operatingSystem': 'Android, iOS, Web', 'inLanguage': 'es-CL',
           'offers': {'@type': 'Offer', 'price': '0', 'priceCurrency': 'CLP'}, 'publisher': {'@type': 'Organization', 'name': 'CodeFix'}}
    datos = [app]
    if repo in APPS:
        datos.append({'@type': 'FAQPage', 'mainEntity': [{'@type': 'Question', 'name': a, 'acceptedAnswer': {'@type': 'Answer', 'text': b}} for a, b in APPS[repo]['preg']]})
    og = [('og:type', 'website'), ('og:locale', 'es_CL'), ('og:site_name', nombre), ('og:url', u), ('og:title', titulo), ('og:description', texto), ('og:image', u + 'icons/compartir.jpg'), ('og:image:width', '1200'), ('og:image:height', '630')]
    b = '\n'.join([CAB] + (['<meta name="google-site-verification" content="' + GOOGLE[repo] + '">'] if GOOGLE.get(repo) else []) + ['<link rel="canonical" href="' + u + '">'] + ['<meta property="' + k + '" content="' + x + '">' for k, x in og]
                  + ['<meta name="twitter:card" content="summary_large_image">', '<script type="application/ld+json">' + json.dumps({'@context': 'https://schema.org', '@graph': datos}, ensure_ascii=False, separators=(',', ':')) + '</script>', CABF])
    s = s.replace('</head>', b + '\n</head>', 1)
    if s != v:
        open(p, 'w', encoding='utf-8').write(s)
    open(os.path.join(r, 'robots.txt'), 'w', encoding='utf-8').write('# Google debe poder revisar todo el sitio (también para Safe Browsing). Las pantallas privadas llevan <meta name="robots" content="noindex">.\nUser-agent: *\nAllow: /\nSitemap: ' + u + 'sitemap.xml\n')
    open(os.path.join(r, 'sitemap.xml'), 'w', encoding='utf-8').write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + ''.join('  <url><loc>' + u + x + '</loc></url>\n' for x in [''] + otras) + '</urlset>\n')


def _iconos():
    s = open(os.path.join(AQUI, 'iconos.js'), encoding='utf-8').read()
    return dict(re.findall(r"^    (\w+): '(<[^']+)'", s, re.M))


def bloque(repo, url='', anon=''):
    a, P, propia = APPS[repo], _iconos(), repo == 'emprendedor'  # Billetera: su propia ruta (#crear, #ingresar) y precios los maneja inicio.js
    ic = lambda n: '<svg viewBox="0 0 24 24" aria-hidden="true">' + P[n] + '</svg>'
    li = lambda l: ''.join('<li>' + x + '</li>' for x in l)

    def boton(que, texto, clase=''):
        c = 'cb' + (' ' + clase if clase else '')
        return ('<button class="' + c + '" type="button" data-ir="' + a[que][1:] + '">' + texto + '</button>' if propia
                else '<a class="' + c + '" href="' + a[que] + '" data-cfxp="' + que + '">' + texto + '</a>')
    css = re.sub(r'/\*.*?\*/\n?', '', open(os.path.join(AQUI, 'portada.css'), encoding='utf-8').read(), flags=re.S)
    conf = dict(sesion=a['sesion'], recuerdo=a.get('recuerdo', ''), subs=a['subs'], plan=a['plan'], propia=propia, url='' if propia else url, anon='' if propia else anon)
    js = re.sub(r'^\s*(/\*.*?\*/|//[^\n]*)\n', '', open(os.path.join(AQUI, 'portada-entrada.js'), encoding='utf-8').read(), flags=re.S | re.M)
    js = js.replace('/*CONF*/', json.dumps(conf, ensure_ascii=False)).strip()
    t = a['tel']
    num = str(t['n']) + t['u'] if 'u' in t else '$' + format(t['n'], ',').replace(',', '.')
    extra = (  # Billetera: con sesión, "Cerrar sesión / Abrir"; el banner y la pregunta de Invita y gana
        '<span class="cs oculto" id="topConSesion"><button class="cb ch" type="button" id="bSalirTop">Cerrar sesión</button><button class="cb ch p" type="button" data-ir="app">Abrir</button></span>' if propia else '')
    h = [INI, '<style>', css.strip(), '</style>',
         '<div class="cfxp" id="portada" style="--cp:' + a['color'] + '">',
         '<div class="ct"><img src="icons/icon-192.png" alt="" width="36" height="36"><b>' + a['nombre'] + '</b>'
         + ('<button class="cb ch ic" id="bInstalarTop" type="button" aria-label="Instalar la app">' + ic('celular') + '</button>' if propia else '')
         + '<span class="cs" id="topSinSesion">' + boton('entrar', 'Entrar', 'ch') + boton('crear', 'Crear cuenta', 'ch p') + '</span>' + extra + '</div>']
    if propia:
        h.append('<div class="ref oculto" id="bandaRef">' + ic('regalo') + 'Te invitó otro negocio: crea tu cuenta gratis y parte con días de Pro de regalo.</div>')
    h += ['<div class="ch1"><div><span class="para">' + a['para'] + '</span><h1>' + a['titulo'][0] + ' <em>' + a['titulo'][1] + '</em></h1><p class="baj">' + a['bajada'] + '</p>',
          '<div class="cc">' + boton('crear', a['boton'], 'p') + boton('entrar', 'Ya tengo cuenta') + '</div>',
          '<div class="sel">' + ''.join('<span>' + ic(i) + ('<span id="txtPrueba">' + x + '</span>' if propia and k == 0 else x) + '</span>' for k, (i, x) in enumerate(a['sellos'])) + '</div></div>',
          '<div class="tel" role="img" aria-label="Ejemplo de la app en un teléfono"><div class="pan"><div class="gr">' + t['t'] + '<b data-cfxp-n="' + str(t['n']) + '"' + (' data-cfxp-t="' + t['u'] + '"' if 'u' in t else '') + '>' + num + '</b></div>',
          '<div class="dos">' + ''.join('<div>' + x + '<b>' + y + '</b></div>' for x, y in t['dos']) + '</div>',
          '<div class="fil">' + ''.join('<div><i>' + i + '</i><span><b>' + n + '</b>' + s + '</span><u' + (' class="v"' if v else '') + '>' + m + '</u></div>' for i, n, s, m, v in t['filas']) + '</div>',
          '<div class="bt">' + ic(t['boton'][0]) + t['boton'][1] + '</div></div>',
          ''.join('<div class="glo g' + str(k + 1) + '">' + ic(i) + x + '</div>' for k, (i, x) in enumerate(a['globos'])) + '</div></div>']
    if a.get('cliente'):
        c = a['cliente']
        h.append('<div class="cam"><p><b>' + c[0] + '</b>' + c[1] + '</p><a class="cb" href="' + c[3] + '">' + c[2] + '</a></div>')
    h += ['<section><h2>' + a['ben_t'] + '</h2><div class="ben">' + ''.join('<div><i>' + ic(i) + '</i><h3>' + x + '</h3><p>' + y + '</p></div>' for i, x, y in a['ben']) + '</div>',
          '<div class="mast"><details><summary>Todo lo demás que trae</summary><ul>' + li(a['mas']) + '</ul></details><details><summary>¿Cómo parto?</summary><p>' + a['pasos'] + '</p></details></div></section>']
    i = (lambda x: ' id="' + x + '"') if propia else (lambda x: '')
    h += ['<section id="precios"><h2>Partes gratis. Pagas solo si creces.</h2><p>' + ('Free para siempre. Con un botón pruebas Pro gratis, una vez<span hidden id="diasPrueba"></span>.' if propia else 'Con un botón pruebas ' + a['plan'] + ' gratis, una vez. Después decides.') + '</p>',
          '<div class="pla"><div><h3>Free</h3><div class="pre">$0</div><small>Para siempre</small><ul' + i('listaNormal') + '>' + li(a['free']) + '</ul></div>',
          '<div class="pro"><h3>' + a['plan'] + '</h3><div class="pre" data-cfxp="mes"' + i('precioPremium') + '>$2.990/mes</div><small data-cfxp="ano"' + i('precioAnual') + '>o $29.900 al año</small><small data-cfxp="ini"' + i('precioActivacion') + '></small><ul' + i('listaPro') + '>' + li(a['pro']) + '</ul></div></div></section>']
    preg = ''.join('<details><summary>' + x + '</summary><p>' + y + '</p></details>' for x, y in a['preg'])
    if propia:
        preg += '<details class="solo-ref"><summary>¿Gano algo si recomiendo la app?</summary><p>Sí: <b class="dias-ref">7</b> días de Pro gratis por cada negocio que se una con tu link y empiece a usar su billetera (Más, Invita y gana).</p></details>'
    h += ['<section class="preg"><h2>Preguntas</h2><div>' + preg + '</div></section>',
          '<section class="fin"><h2>' + a['fin'] + '</h2>' + boton('crear', a['fin_b']) + '</section>',
          '<p class="pf">' + ' '.join('<a href="' + u + '">' + n + '</a>' for n, u in a['legal']) + '<br>Más apps de CodeFix: ' + ' '.join('<a href="' + SITIO.format(w[0]) + ('conoce/' if k == 'estacionamiento' else '') + '">' + w[1] + '</a>' for k, w in WEB.items() if k != repo) + '<br>© CodeFix, Chile' + (' · v<span id="ver"></span>' if propia else '') + '</p>',
          '<div class="fijo">' + boton('crear', a['boton'], 'p') + '</div>', '</div>',
          '<script data-cfxp>', js, '</script>', FIN]
    return '\n'.join(h)


def escribir(r, repo, url='', anon=''):
    """Pone (o renueva) la portada al principio del <body> del index.html de la app."""
    if repo not in APPS:
        return
    p = os.path.join(r, 'index.html')
    s = open(p, encoding='utf-8').read()
    b = bloque(repo, url, anon)
    if INI in s:
        n = s[:s.index(INI)] + b + s[s.index(FIN) + len(FIN):]
    else:
        n = s.replace('<body>', '<body>\n' + b, 1)
    if n != s:
        open(p, 'w', encoding='utf-8').write(n)


# 🅿️ Estaciona abre directo en el mapa, y un mapa no le dice nada a Google: esta página aparte (conoce/) lo cuenta con palabras. La app no cambia.
CONOCE = dict(
    titulo='Arrendar estacionamiento en Santiago por hora, día o mes · Estaciona',
    texto='Encuentra estacionamientos en Santiago en el mapa y arriéndalos por hora, por día o por mes. ¿Tienes uno sin usar? Publícalo gratis y gana.',
    ben=[('mapa', 'Búscalo en el mapa', 'Escribe una dirección o comuna y filtra por lo que necesitas: techado, acceso 24 horas o seguridad.'),
         ('calendario', 'Por hora, por día o por mes', 'Cada dueño pone sus precios. Eliges desde cuándo y por cuánto tiempo, y pides la reserva.'),
         ('escudo', 'Personas verificadas', 'Para publicar o arrendar hay que verificar la identidad. La dirección exacta la ve solo quien arrienda.')],
    pub=['Sube fotos y marca la entrada en el mapa', 'Pon tu precio por hora, por día o mensual', 'Indica si es techado, si tiene acceso 24 horas o seguridad', 'Conversa por el chat de la app, sin mostrar tu WhatsApp'],
    preg=[('¿Cuánto cuesta arrendar un estacionamiento?', 'Cada dueño define su precio por hora, por día o por mes. Lo ves en el mapa antes de reservar.'),
          ('¿Puedo arrendar un estacionamiento mensual?', 'Sí, cuando el dueño ofrece precio mensual. Puedes elegir por cuántos meses.'),
          ('¿Cómo publico mi estacionamiento?', 'Crea tu cuenta, verifica tu identidad y toca Publicar. Con el plan gratis ya puedes publicar.'),
          ('¿Se ve mi dirección exacta?', 'No. En el mapa público se muestra una ubicación aproximada. La dirección exacta la ve solo quien arrienda.')])


def conoce(r):
    P, c, u = _iconos(), CONOCE, SITIO.format('estacionamiento')
    ic = lambda n: '<svg viewBox="0 0 24 24" aria-hidden="true">' + P[n] + '</svg>'
    css = re.sub(r'/\*.*?\*/\n?', '', open(os.path.join(AQUI, 'portada.css'), encoding='utf-8').read(), flags=re.S)
    datos = {'@context': 'https://schema.org', '@type': 'FAQPage', 'mainEntity': [{'@type': 'Question', 'name': a, 'acceptedAnswer': {'@type': 'Answer', 'text': b}} for a, b in c['preg']]}
    h = ['<!doctype html>', '<!-- No editar aquí: se arma con nucleo/portada.py (CONOCE) y sincronizar.py -->', '<html lang="es" class="cfxp-on">', '<head>', '<meta charset="utf-8">', '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">',
         '<title>' + c['titulo'] + '</title>', '<meta name="description" content="' + c['texto'] + '">', '<link rel="canonical" href="' + u + 'conoce/">',
         ''.join('<meta property="' + k + '" content="' + v + '">' for k, v in [('og:type', 'website'), ('og:locale', 'es_CL'), ('og:site_name', 'Estaciona'), ('og:url', u + 'conoce/'), ('og:title', c['titulo']), ('og:description', c['texto']), ('og:image', u + 'icons/compartir.jpg')]),
         '<meta name="twitter:card" content="summary_large_image">', '<link rel="icon" href="../icons/icon-192.png">', '<link rel="stylesheet" href="../css/tema.css">',
         '<script type="application/ld+json">' + json.dumps(datos, ensure_ascii=False, separators=(',', ':')) + '</script>',
         "<script>try{var t=localStorage.getItem('est:tema');if(t)document.documentElement.dataset.theme=t}catch(e){}</script>",
         '<style>', 'body{margin:0;background:var(--cfx-fondo);color:var(--cfx-texto);font-family:var(--cfx-letra,system-ui,sans-serif)}', css.strip(), '</style>', '</head>', '<body>', '<div class="cfxp" style="--cp:#1d4ed8">',
         '<div class="ct"><img src="../icons/icon-192.png" alt="" width="36" height="36"><b>Estaciona</b><span class="cs"><a class="cb ch p" href="../">Abrir el mapa</a></span></div>',
         '<div class="ch1" style="grid-template-columns:minmax(0,1fr)"><div><span class="para">Estacionamientos en Santiago</span><h1>Encuentra dónde estacionar. <em>O gana con tu espacio.</em></h1><p class="baj">' + c['texto'] + '</p>',
         '<div class="cc"><a class="cb p" href="../">Buscar en el mapa</a><a class="cb" href="../#/publicar">Publicar el mío</a></div></div></div>',
         '<section><h2>Arrienda un estacionamiento sin dar vueltas</h2><div class="ben">' + ''.join('<div><i>' + ic(i) + '</i><h3>' + a + '</h3><p>' + b + '</p></div>' for i, a, b in c['ben']) + '</div></section>',
         '<section><h2>¿Tienes un estacionamiento sin usar?</h2><div class="mast"><details open><summary>Así lo publicas</summary><ul>' + ''.join('<li>' + x + '</li>' for x in c['pub']) + '</ul></details></div></section>',
         '<section class="preg"><h2>Preguntas</h2><div>' + ''.join('<details><summary>' + a + '</summary><p>' + b + '</p></details>' for a, b in c['preg']) + '</div></section>',
         '<section class="fin"><h2>Tu próximo estacionamiento está en el mapa</h2><a class="cb" href="../">Abrir el mapa</a></section>',
         '<p class="pf">Más apps de CodeFix: ' + ' '.join('<a href="' + SITIO.format(w[0]) + '">' + w[1] + '</a>' for k, w in WEB.items() if k != 'estacionamiento') + '<br>© CodeFix, Chile</p>', '</div>', '</body>', '</html>', '']
    os.makedirs(os.path.join(r, 'conoce'), exist_ok=True)
    open(os.path.join(r, 'conoce', 'index.html'), 'w', encoding='utf-8').write('\n'.join(h))
