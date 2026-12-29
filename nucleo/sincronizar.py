#!/usr/bin/env python3
"""CodeFix · Núcleo · Copia los archivos comunes a cada app y los enlaza en sus páginas.

Uso:  python3 nucleo/sincronizar.py /ruta/a/los/repos      (carpeta que contiene saas, emprendedor, barberia, …)
Hace en cada repositorio:
  1b. Módulos opcionales (OPCIONAL: tienda.js y despacho.js de la tienda) solo a las apps que los usan.
  1. Copia los scripts de JS (seguro, humano, carga y cola [G199 📴 sin internet] en el <head>; iconos, instalar, barra, ui, auto, fotos, voz, respaldo, pagos, verificar, premium, ayuda, datos, vitrina) y tema.css a la carpeta que usa esa app.
     Van REDUCIDOS (G213, minificar.mjs: sin comentarios ni espacios, con los nombres intactos). El original vive solo en nucleo/: las copias
     no se editan. Necesita node; la 1.ª vez instala solo esbuild (nucleo/node_modules). Si no se puede reducir, se detiene SIN copiar nada.
     ¿Error en ui.js:12:340 de una app? node nucleo/minificar.mjs --donde ui.js:12:340 → su línea en nucleo/ui.js.
  2. Enlaza Bootstrap (solo utilidades, antes del CSS propio) y tema.css en cada página (después del CSS propio) y los scripts al final del <body>, si faltan.
     G213 🪶: las páginas públicas (PUBLICAS) enlazan solo los archivos cortos y publica.js trae el resto. Todos los <script src> quedan con defer, y los escritos dentro de la página en su mismo lugar de la fila (ver diferir).
  3. Agrega los archivos a la lista del service worker (para que funcionen sin internet).
  3b. Pone nucleo/sw-errores.js (G214 🛟 fallas del service worker) al final del sw.js, entre las marcas SW_INI y SW_FIN.
  3c. Escribe la 🚪 portada universal (portada.py: textos por negocio; portada.css; portada-entrada.js) en el index.html de las apps que la llevan.
  4. Crea icons/badge.png (ícono chico de las notificaciones de Android, insignia.py) si falta o cambió el ícono.
  5. Escribe nucleo.json con la versión del núcleo (el Centro de Mando la muestra en cada tarjeta).
  6. SQL común (nucleo/sql/*.sql: pagos, administración e inventario): lo pone entre las marcas "-- >>> CFX núcleo" y "-- <<< CFX núcleo"
     de cada instalar.sql (BiciTaller: schema.sql y luego node supabase/generar.mjs). <CHK> = cómo exige ser admin cada app.
  7. Copia _headers (encabezados de seguridad y caché de Cloudflare) a la raíz.
  8. Escribe nucleo/proyectos.json (URL y clave anon públicas de cada app): lo usan salud.yml y respaldo.yml de GitHub Actions.
  9. Revisa que version.json y el código digan la misma versión en cada app (versiones.py). Si no calzan, avisa y sale con error:
     así nunca se publica una versión que deja la app pidiendo "Actualizar" sin fin. Para subir versión: versiones.py --subir.
No toca nada más: ni la base de datos, ni la lógica de cada app. Se puede correr las veces que quieras.
"""
import json, os, re, shutil, subprocess, sys, tempfile
sys.dont_write_bytecode = True  # sin __pycache__ en el repo
from insignia import insignia
import portada
from versiones import carpeta, revisar

AQUI = os.path.dirname(os.path.abspath(__file__))
VERSION = json.load(open(os.path.join(AQUI, 'nucleo.json')))['nucleo']
# repo → (carpeta de los .js, carpeta del .css, archivo del service worker)
APPS = {  # G112: Cerebro (contenido) retirado; su motor vive en el CM (🎬 Estudio)
    'saas': ('shared', 'shared', 'sw.js'),
    'emprendedor': ('js', 'css', 'sw.js'),
    'Aplicaciones': ('shared', 'shared', 'sw.js'),
    'barberia': ('shared', 'shared', 'sw.js'),
    'taller': ('shared', 'shared', 'sw.js'),
    'estacionamiento': ('js', 'css', 'sw.js'),
}
# repo → (archivo SQL donde va el bloque común, chequeo de administrador de esa app)
SQL = {
    'saas': ('supabase/instalar.sql', 'public.super_check()'),
    'emprendedor': ('supabase/instalar.sql', 'privado.solo_admin()'),
    'Aplicaciones': ('supabase/instalar.sql', 'public.cfx_es_admin()'),
    'barberia': ('supabase/instalar.sql', 'public.cfx_es_admin()'),
    'taller': ('supabase/schema.sql', 'public.admin_check()'),
    'estacionamiento': ('supabase/instalar.sql', 'public.cfx_es_admin()'),
}
INI, FIN = '-- >>> CFX núcleo (no editar aquí: se copia de saas/nucleo/sql con sincronizar.py)', '-- <<< CFX núcleo'
TABLA = re.compile(r'create table (?:if not exists )?((?:public|privado)\.[a-z_]+)', re.I)
CABEZA = ('seguro.js', 'humano.js', 'equipos.js', 'carga.js', 'cola.js', 'errores.js')  # G214: errores.js (🛟 capturador) al final de la lista = queda PRIMERO en la página  # G199: cola.js (📴 bandeja de salida sin internet) · van primero en el <head> (antes de que la app cree su conexión a Supabase)
JS = ('iconos.js', 'instalar.js', 'barra.js', 'ui.js', 'auto.js', 'fotos.js', 'voz.js', 'respaldo.js', 'pagos.js', 'verificar.js', 'premium.js', 'empresa.js', 'ayuda.js', 'datos.js', 'vitrina.js', 'filtro.js', 'limpiar.js', 'buscar.js')
A_PEDIDO = ('ayuda-mas.js', 'publica.js', 'tarde.js', 'adelanto.js')  # G213 🪶: va a todas las apps y a la lista del service worker, pero NO se enlaza: ayuda.js la carga al abrir una de sus ventanas. publica.js solo se enlaza en PUBLICAS
# G213 🪶 Páginas públicas (las abre un cliente desde un link, casi siempre sin cuenta): del grupo JS enlazan solo CORTOS + lo suyo (lo que esa página usa
# apenas se abre). El resto lo trae publica.js, a pedido o todo junto si hay sesión. Página pública nueva → aquí.
CORTOS = ('iconos.js', 'ui.js', 'auto.js', 'fotos.js', 'empresa.js')
PUBLICAS = {
    'taller': {'d/index.html': (), 'g/index.html': (), 'n/index.html': (), 'p/index.html': (), 'r/index.html': (), 't/index.html': ('vitrina.js',), 'u/index.html': ()},
    'barberia': {'b/index.html': ('vitrina.js',), 'r/index.html': ()},
    'Aplicaciones': {'t/index.html': ('pagos.js', 'vitrina.js', 'filtro.js'), 'r/index.html': ('pagos.js',), 'n/index.html': ()},
    'emprendedor': {'c/index.html': ('vitrina.js',)},
}
# G227 🚀 Páginas de entrada (portada y app): estos 4 no se enlazan; tarde.js los trae después de los datos o al usarlos.
TARDE_JS = ('pagos.js', 'vitrina.js', 'respaldo.js', 'modulos.js')
TARDE = {
    'saas': ('index.html', 'app/index.html'),
    'Aplicaciones': ('index.html',),
    'barberia': ('index.html', 'equipo/index.html'),
    'taller': ('index.html', 'taller/index.html'),
    'emprendedor': ('index.html',),  # el panel /app/ no: medido, sus datos salían 0,1 s después
    'estacionamiento': ('index.html',),
}
# G234 🛸 Páginas que NO llevan estos archivos aunque el resto de la app sí: la app personal del CM no tiene Pro, pagos ni verificar identidad.
SIN = {'saas': {'app/index.html': ('pagos.js', 'verificar.js', 'premium.js')}}
# G227 🚀 Páginas que piden sus datos apenas abren (adelanto.js, justo después de config.js). Qué piden: window.CFX_PIDE, escrito en el <head> de cada una.
ADELANTO = {
    'saas': ('app/index.html',),
    'Aplicaciones': ('index.html',),
    'barberia': ('equipo/index.html',),
    'taller': ('taller/index.html',),
    'emprendedor': ('app/index.html',),
    'estacionamiento': ('index.html',),
}
# Módulos de JS opcionales: se copian solo a las apps que los usan (la app los enlaza donde corresponde; no van en todas las páginas).
OPCIONAL = {'Aplicaciones': ('estudio.js', 'fechas.js', 'recurrente.js', 'cierre.js', 'est-motor.js', 'est-importador.js', 'est-links.js', 'tienda.js', 'despacho.js', 'modulos.js', 'qr.js', 'comprobante.js', 'impresora.js', 'tap.js', 'contador.js', 'resenas.js', 'giftcards.js', 'cupones.js', 'midominio.js', 'ia.js', 'encargos.js', 'garantias.js', 'ficha.js', 'tallas.js', 'arriendos.js', 'ofertas.js'), 'saas': ('ia.js', 'est-motor.js', 'est-importador.js', 'est-links.js', 'qr.js', 'comprobante.js', 'impresora.js'), 'barberia': ('estudio.js', 'fechas.js', 'recurrente.js', 'cierre.js', 'est-motor.js', 'est-importador.js', 'est-links.js', 'qr.js', 'modulos.js', 'comprobante.js', 'impresora.js', 'boleta.js', 'contador.js', 'resenas.js', 'giftcards.js', 'cupones.js', 'midominio.js', 'ia.js', 'encargos.js', 'garantias.js', 'ficha.js', 'arriendos.js'),  # G37: comprobante + impresora · G39: módulos
            'emprendedor': ('estudio.js', 'recurrente.js', 'cierre.js', 'est-motor.js', 'est-importador.js', 'est-links.js', 'modulos.js', 'qr.js', 'comprobante.js', 'contador.js', 'midominio.js', 'ia.js', 'encargos.js', 'garantias.js', 'ficha.js', 'tallas.js', 'arriendos.js', 'ofertas.js'), 'taller': ('estudio.js', 'fechas.js', 'recurrente.js', 'cierre.js', 'est-motor.js', 'est-importador.js', 'est-links.js', 'modulos.js', 'qr.js', 'comprobante.js', 'boleta.js', 'tap.js', 'catalogo.js', 'ingreso.js', 'contador.js', 'resenas.js', 'giftcards.js', 'cupones.js', 'midominio.js', 'ia.js', 'encargos.js', 'garantias.js', 'ficha.js', 'tallas.js', 'arriendos.js', 'ofertas.js'), 'estacionamiento': ('estudio.js', 'fechas.js', 'recurrente.js', 'cierre.js', 'est-motor.js', 'est-importador.js', 'est-links.js', 'modulos.js', 'qr.js', 'comprobante.js', 'contador.js', 'midominio.js', 'ia.js', 'ficha.js', 'arriendos.js')}  # G35 · G90: 🧾 comprobante del pago ⚡ MP (pagos.js lo carga al tocarlo)
# CSS de terceros (G20): Bootstrap 5.3.8, SOLO utilidades (sin reboot, grid ni componentes: su .row/.card/.btn chocarían con core.css).
# Va en <css>/vendor/ y se enlaza ANTES de la hoja propia de la app, así core.css y tema.css siguen mandando.
VENDOR_CSS = ('vendor/bootstrap-utilities.min.css',)
LETRAS = tuple('vendor/letras/' + n + '.woff2' for n in ('inter', 'roboto', 'open-sans', 'montserrat', 'nunito'))  # G143 🔤 letras comunes (tema.css las usa)
# G213 🪶 Primera línea de script de cada página: junta lo que falla antes de que corra errores.js (con defer corre al terminar de leer la página).
ANTENA = '<script>window.CFX_ANTES=[];["error","unhandledrejection"].forEach(function(t){addEventListener(t,CFX_ANTES[t]=function(e){CFX_ANTES.push([t,e])},true)})</script>'
SALTAR = re.compile(r'(^docs/|^conoce/|guia|legal|actualizar\.html|^contador/|^apps/admin/)')  # contador/: link público de solo lectura (Billetera G94), sin el núcleo · apps/admin/ (Despega): solo desvía al CM


def paginas(repo):
    out = subprocess.check_output(['git', '-C', repo, 'ls-files', '*.html']).decode().split()
    # G217: Billetera admin/index.html también es solo un desvío al CM; su panel de socios vive en admin/socio/.
    return [f for f in out if not SALTAR.search(f) and not (f == 'admin/index.html' and 'admin/socio/index.html' in out)]


def diferir(s):
    """G213 🪶 Todos los <script src> con defer (y prioridad alta): se bajan sin frenar la página y corren EN ORDEN al terminar de leerla.
    Un <script> escrito dentro de la página que viene después de un archivo usa lo de ese archivo → type="module": corre en su mismo lugar de la fila
    (es estricto y con sus propias variables: lo que otro archivo necesite va en window). En el <head> (tema, CFX_BARRA) queda igual: corre al tiro.
    Lo que corre al partir y necesita TODO cargado → CFX_LISTO(f) (errores.js), nunca mirar document.readyState."""
    corte = s.index('</head>') if '</head>' in s else 0
    visto = [False]

    def uno(m):
        attrs, cuerpo = m.group(1), m.group(2)
        if re.search(r'\bsrc=', attrs):
            visto[0] = True
            if re.search(r'\b(async|type|fetchpriority)\b', attrs):
                return m.group(0)
            # fetchpriority="high": con defer solo, Chrome los baja con prioridad baja y los datos aparecían más tarde (G213 6/6, medido con pruebas/medir.js).
            return '<script defer fetchpriority="high"' + re.sub(r'\s+defer\b', '', attrs) + '>' + cuerpo + '</script>'
        return '<script type="module">' + cuerpo + '</script>' if not attrs and visto[0] and m.start() > corte else m.group(0)
    return re.sub(r'<script\b([^>]*)>([\s\S]*?)</script>', uno, s)


def aliviar(s, ruta, extras):
    """G213 🪶 Página pública: quita del final los archivos del núcleo que no son cortos ni suyos y pone publica.js en el lugar del primero."""
    falta = [n for n in JS if n not in CORTOS + extras]
    s = re.sub(r'<script [^>]*src="' + re.escape(ruta) + r'publica\.js"[^>]*></script>\n?', '', s)
    for n in falta:
        m = re.search(r'<script [^>]*src="' + re.escape(ruta + n) + r'"[^>]*></script>\n?', s)
        if m:
            s = s[:m.start()] + s[m.end():]
    etiqueta = '<script defer src="' + ruta + 'publica.js" data-falta="' + ' '.join(n[:-3] for n in falta) + '"></script>\n'
    # Después de los archivos y del código de la página, antes del primer archivo del núcleo del final (iconos.js puede ir en el <head>).
    sitios = [m.start() for n in JS for m in re.finditer(r'<script [^>]*src="' + re.escape(ruta + n) + '"', s) if m.start() > s.index('</head>')]
    sitio = min((x for x in sitios if '<script type="module">' not in s[x:]), default=s.index('</body>'))
    return s[:sitio] + etiqueta + s[sitio:]


def retrasar(s, ruta, hay):
    """G227 🚀 Página de TARDE: quita los enlaces de TARDE_JS y pone tarde.js antes de los archivos de la app (deja sus suplentes listos)."""
    for n in TARDE_JS + ('tarde.js',):
        s = re.sub(r'<script [^>]*src="' + re.escape(ruta + n) + r'"[^>]*></script>\n?', '', s)
    etiqueta = '<script defer src="' + ruta + 'tarde.js" data-falta="' + ' '.join(n[:-3] for n in hay) + '"></script>\n'
    m = re.search(r'<script [^>]*src="' + re.escape(ruta + 'humano.js') + r'"[^>]*></script>\n?', s)
    return s[:m.end()] + etiqueta + s[m.end():]


def adelantar(s, ruta):
    """G227 🚀 Página de ADELANTO: adelanto.js justo después de config.js (necesita la dirección de la base, y va antes de que la app cree su conexión)."""
    s = re.sub(r'<script [^>]*src="' + re.escape(ruta + 'adelanto.js') + r'"[^>]*></script>\n?', '', s)
    m = re.search(r'<script [^>]*src="' + re.escape(ruta + 'config.js') + r'(?:\?[^"]*)?"[^>]*></script>\n?', s)
    return s[:m.end()] + '<script defer src="' + ruta + 'adelanto.js"></script>\n' + s[m.end():]


def preconectar(html, url):
    # G227: conectarse a Supabase cuesta ~300 ms y recién partía al correr adelanto.js. Con esto los datos llegan 40 a 200 ms antes (medir.js PERFIL=1).
    html = re.sub(r'<link rel="preconnect" href="https://[a-z0-9]+\.supabase\.co" crossorigin>\n', '', html)
    k = html.rfind('\n', 0, max(html.find('<title'), 0)) + 1
    return html[:k] + '<link rel="preconnect" href="' + url + '" crossorigin>\n' + html[k:] if 0 < k < html.find('</head>') and 'config.js' in html else html


def enlazar(repo, js, css, publicas, tarde=(), adelanto=(), sin={}):
    conf = CONF.search(open(os.path.join(repo, js, 'config.js'), encoding='utf-8').read())
    for f in paginas(repo):
        p = os.path.join(repo, f)
        s = open(p, encoding='utf-8').read()
        rel = '../' * f.count('/')
        nuevo = s.replace(ANTENA + '\n', '')
        for v in VENDOR_CSS:
            if v not in nuevo and '</head>' in nuevo:
                link = '<link rel="stylesheet" href="' + rel + css + '/' + v + '">'
                h = re.search(r'<link[^>]+rel="stylesheet"[^>]*>', nuevo)
                nuevo = (nuevo[:h.start()] + link + '\n' + nuevo[h.start():]) if h else nuevo.replace('</head>', link + '\n</head>', 1)
        if 'tema.css' not in nuevo and '</head>' in nuevo:
            link = '<link rel="stylesheet" href="' + rel + css + '/tema.css">'
            hojas = list(re.finditer(r'<link[^>]+rel="stylesheet"[^>]*>', nuevo))
            if hojas:
                fin = hojas[-1].end()
                nuevo = nuevo[:fin] + '\n' + link + nuevo[fin:]
            else:
                nuevo = nuevo.replace('</head>', link + '\n</head>', 1)
        for nombre in CABEZA:
            if nombre not in nuevo and '</head>' in nuevo:
                cab = nuevo[:nuevo.index('</head>')]
                k = cab.find('<script')
                etiqueta = '<script defer src="' + rel + js + '/' + nombre + '"></script>\n'
                nuevo = (nuevo[:k] + etiqueta + nuevo[k:]) if k >= 0 else nuevo.replace('</head>', etiqueta + '</head>', 1)
        for nombre in JS:
            if nombre not in nuevo and nombre not in sin.get(f, ()) and '</body>' in nuevo and (f not in publicas or nombre in CORTOS + publicas[f]):
                nuevo = nuevo.replace('</body>', '<script defer src="' + rel + js + '/' + nombre + '"></script>\n</body>', 1)
        if f in publicas:
            nuevo = aliviar(nuevo, rel + js + '/', publicas[f])
        if f in tarde:
            nuevo = retrasar(nuevo, rel + js + '/', [n for n in TARDE_JS if n not in sin.get(f, ()) and os.path.exists(os.path.join(repo, js, n))])
        if f in adelanto:
            nuevo = adelantar(nuevo, rel + js + '/')
        nuevo = diferir(nuevo)
        if conf:
            nuevo = preconectar(nuevo, conf.group(1).rstrip('/'))
        k = nuevo.find('<script')
        if 0 <= k < nuevo.find('</head>'):
            nuevo = nuevo[:k] + ANTENA + '\n' + nuevo[k:]
        if nuevo != s:
            open(p, 'w', encoding='utf-8').write(nuevo)


SW_INI, SW_FIN = '// >>> CFX fallas del service worker (no editar aquí: nucleo/sw-errores.js con sincronizar.py)', '// <<< CFX fallas del service worker'


def fallas_sw(repo, sw):
    p = os.path.join(repo, sw)
    if not os.path.exists(p):
        return
    s = open(p, encoding='utf-8').read()
    bloque = SW_INI + '\n' + open(os.path.join(AQUI, 'sw-errores.js'), encoding='utf-8').read().rstrip('\n') + '\n' + SW_FIN
    nuevo = s[:s.index(SW_INI)] + bloque + s[s.index(SW_FIN) + len(SW_FIN):] if SW_INI in s else s.rstrip('\n') + '\n\n' + bloque + '\n'
    if nuevo != s:
        open(p, 'w', encoding='utf-8').write(nuevo)


def cachear(repo, js, css, sw):
    p = os.path.join(repo, sw)
    if not os.path.exists(p):
        return
    s = open(p, encoding='utf-8').read()
    falta = [x for x in [js + '/' + n for n in CABEZA + JS + A_PEDIDO] + [css + '/tema.css'] + [css + '/' + v for v in VENDOR_CSS + LETRAS[:1]] if "'" + x + "'" not in s]
    if not falta:
        return
    # G227: de las letras solo va la de siempre (inter); las otras las guarda sw.js cuando alguien las elige.
    # Se agregan junto al primer archivo de esa carpeta que ya esté en la lista.
    m = re.search(r"'" + re.escape(js) + r"/[^']+\.js',", s)
    if not m:
        print('  ⚠️  revisar a mano la lista del service worker de', repo, '→ falta', falta)
        return
    s = s[:m.end()] + ' ' + ' '.join("'" + x + "'," for x in falta) + s[m.end():]
    open(p, 'w', encoding='utf-8').write(s)


def sql_comun(repo, nombre):
    archivo, chk = SQL[nombre]
    p = os.path.join(repo, archivo)
    s = open(p, encoding='utf-8').read()
    if INI not in s:
        print('  ⚠️ ', nombre, 'no tiene las marcas del SQL común en', archivo)
        return
    i, j = s.index(INI), s.index(FIN)
    comun = ''.join(open(os.path.join(AQUI, 'sql', f), encoding='utf-8').read() for f in ('pagos.sql', 'admin.sql', 'ayuda.sql', 'legal.sql', 'referidos.sql', 'socios.sql', 'inventario.sql', 'salud.sql', 'modulos.sql', 'modulos_venta.sql', 'modulos_extras.sql', 'chat.sql', 'calificaciones.sql', 'fidelidad.sql', 'carrito.sql', 'limpieza.sql', 'optimizar.sql', 'analisis.sql', 'qr.sql', 'seguridad.sql', 'dominio.sql', 'push.sql', 'boleta.sql', 'anuncios.sql', 'mp_negocio.sql', 'estudio.sql', 'fotos.sql', 'personal.sql', 'redes.sql', 'catalogo.sql', 'reclamar.sql', 'tipo.sql', 'recurrente.sql', 'equipos.sql', 'caja.sql', 'cola.sql', 'contador.sql', 'resenas.sql', 'giftcards.sql', 'dominio_negocio.sql', 'ia.sql', 'encargos.sql', 'garantias.sql', 'ficha.sql', 'tallas.sql', 'arriendos.sql', 'ofertas.sql', 'lanzamientos.sql', 'avisos.sql', 'temporadas.sql', 'temporadas_cal.sql', 'fechas.sql', 'cuentas_borradas.sql', 'permisos.sql'))
    tablas = sorted(set(TABLA.findall(s[:i] + s[j:])) | set(TABLA.findall(comun)))
    comun = comun.replace('<CHK>', chk).replace('<LISTA>', "array['" + "', '".join(tablas) + "']")
    nuevo = s[:i] + INI + '\n' + comun + s[j:]
    if nuevo != s:
        open(p, 'w', encoding='utf-8').write(nuevo)
    if nombre == 'taller':
        subprocess.check_call(['node', os.path.join(repo, 'supabase', 'generar.mjs')], stdout=subprocess.DEVNULL)


CONF = re.compile(r"SUPABASE_URL:\s*'([^']+)'[\s\S]*?SUPABASE_ANON_KEY:\s*'([^']+)'")


def reducidos(carpeta_tmp):
    """G213: deja en carpeta_tmp los .js y tema.css reducidos. Se hace ANTES de tocar las apps: o se copian todos o ninguno."""
    try:
        if not os.path.isdir(os.path.join(AQUI, 'node_modules', 'esbuild')):
            subprocess.check_call(['npm', 'ci', '--silent', '--no-audit', '--no-fund'], cwd=AQUI)
        subprocess.check_call(['node', os.path.join(AQUI, 'minificar.mjs'), carpeta_tmp])
    except (OSError, subprocess.CalledProcessError) as e:
        sys.exit('✗ No se pudo reducir el núcleo (' + str(e) + '). No se copió nada a las apps.\n  Arreglo: cd ' + AQUI + ' && npm ci')


def main():
    with tempfile.TemporaryDirectory() as tmp:
        reducidos(tmp)
        copiar(tmp)


def copiar(listos):
    base = sys.argv[1] if len(sys.argv) > 1 else os.path.dirname(os.path.dirname(AQUI))
    proyectos = {}
    for repo, (js, css, sw) in APPS.items():
        r = carpeta(base, repo) or os.path.join(base, repo)  # saas o SaaS, taller o Taller…
        if not os.path.isdir(r):
            print('—', repo, 'no está en', base)
            continue
        os.makedirs(os.path.join(r, js), exist_ok=True)
        os.makedirs(os.path.join(r, css), exist_ok=True)
        for nombre in CABEZA + JS + A_PEDIDO:
            shutil.copyfile(os.path.join(listos, nombre), os.path.join(r, js, nombre))
        for nombre in OPCIONAL.get(repo, ()):
            shutil.copyfile(os.path.join(listos, nombre), os.path.join(r, js, nombre))
        shutil.copyfile(os.path.join(listos, 'tema.css'), os.path.join(r, css, 'tema.css'))
        for v in VENDOR_CSS + LETRAS:
            os.makedirs(os.path.dirname(os.path.join(r, css, v)), exist_ok=True)
            shutil.copy(os.path.join(AQUI, v), os.path.join(r, css, v))
        shutil.copy(os.path.join(AQUI, '_headers'), os.path.join(r, '_headers'))  # encabezados de seguridad (Cloudflare)
        cf = CONF.search(open(os.path.join(r, js, 'config.js'), encoding='utf-8').read())
        portada.escribir(r, repo, *((cf.group(1).rstrip('/'), cf.group(2)) if cf else ()))
        portada.buscadores(r, repo)
        enlazar(r, js, css, PUBLICAS.get(repo, {}), TARDE.get(repo, ()), ADELANTO.get(repo, ()), SIN.get(repo, {}))
        cachear(r, js, css, sw)
        fallas_sw(r, sw)
        sql_comun(r, repo)
        insignia(r)
        json.dump({'nucleo': VERSION}, open(os.path.join(r, 'nucleo.json'), 'w'))
        m = CONF.search(open(os.path.join(r, js, 'config.js'), encoding='utf-8').read()) if os.path.exists(os.path.join(r, js, 'config.js')) else None
        if m:
            proyectos[repo] = {'url': m.group(1), 'anon': m.group(2)}
        print('✓', repo, '· núcleo', VERSION)
    if len(proyectos) == len(APPS):
        json.dump(proyectos, open(os.path.join(AQUI, 'proyectos.json'), 'w'), indent=1)
    malos = revisar(base)
    if malos:
        print('\n✗ VERSIONES QUE NO CALZAN (la app quedaría pidiendo "Actualizar" sin fin):')
        for m in malos:
            print('   ·', m)
        print('  Arreglo: python3 nucleo/versiones.py --subir   (sube las dos partes juntas)')
        sys.exit(1)


if __name__ == '__main__':
    main()
