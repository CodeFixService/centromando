# 📋 CADENA G240 · Movimientos agrupados por día (Billetera, 6 partes, un chat por parte)

Origen: Josué (30/12/2026). Un chat por parte: los abre, uno a uno, el chat de la parte 1. Las partes 2 a 5 se guardan en la rama `g240` de los dos repos (así main nunca queda a medias); **la parte 6 publica directo a main**.
Base: main con G239 (Billetera 1.21.218, bd 123). G239 no se rehace.

## Cómo trabajar (cada chat)
- Clonar centromando y billetera y pasar a la rama `g240` (si billetera aún no la tiene, crearla desde main). Leer SOLO este archivo, `CLAUDE.md` de billetera y el código que toca (`grep -n` / `sed -n`). PROMPT.md, PLAN.md y APP.md: solo en la parte 6.
- Hacer SOLO la parte pedida. Al cerrar: marcarla ✅ en la tabla, anotar en "Notas" lo que el chat siguiente necesita (máx. 3 líneas), commit y push a `g240`. Nada a main antes de la parte 6.
- Es solo pantalla: sin cambios en la base, la función ni el núcleo. Nada se borra ni se pierde.
- Respuesta final a Josué: corta, en español. NO abrir el chat siguiente (lo hace el de la parte 1).
- 🧪 Pruebas (Josué, 31/12): nada exhaustivo. Partes 2 a 4: solo `node --check js/app.js`. En total 2 o 3 pruebas: g240.js (parte 5) y la pasada final universales.js + g240.js (parte 6).

## Qué se quiere (js/app.js, `vCaja`, Caja → Por mes)
1. Cada día = fila plegable: fecha, cantidad de movimientos y total (entró menos salió, sin contar anulados). Al tocarla, el detalle con `filaCaja(k, true)` (sin repetir la fecha).
2. El día más reciente parte abierto; los demás, cerrados.
3. Chips arriba: "7 días" (por defecto en el mes actual) · "Todo el mes" · "Elegir día". En meses anteriores parte en "Todo el mes".
4. Se mantienen el buscador y los Filtros. Con búsqueda o filtro activo: se busca en todo el mes (ignora el chip) y se abren los días que coinciden. Orden "Mayor monto": lista plana, sin agrupar.
5. Anulados: al final de su día, plegados: "Anulados (2)".
6. "⏳ Por subir" sigue arriba, siempre visible.
7. Se quita la tarjeta "Día por día" (`#cjDias`). Pasan a la fila nueva su 🔒 de día cerrado y un enlace "Ver día" a `#caja/AAAA-MM-DD`.
8. La vista "Por día" (`vCajaDia`) no cambia.
9. Los totales cuadran con el balance del mes. Se ve bien a 320 px y en oscuro.

## Partes
| # | Qué | Estado |
|---|---|---|
| 1 | Revisar G239 contra el servidor real + este plan | ✅ 30/12 |
| 2 | Filas por día: puntos 1, 2, 5, 6 y 7 | ✅ 31/12 |
| 3 | Chips 7 días · Todo el mes · Elegir día: punto 3 | ✅ 31/12 |
| 4 | Buscador, Filtros y orden: punto 4 | ✅ 31/12 |
| 5 | Diseño a 320 px y oscuro + `pruebas/g240.js`: punto 9 | ✅ 31/12 |
| 6 | Pasada final, versión, documentos y publicar en main | ✅ 31/12 |

### Parte 2
Ubicar con `grep -n "async function vCaja(\|function filaCaja\|cjDias\|pintarCj" js/app.js`. La agrupación `porDia` y `diasCerrados()` ya existen dentro de `vCaja` (los usa `#cjDias`), pero se calculan después de `pintarCj()`: hay que adelantarlos. Cada fila lleva `data-dia="AAAA-MM-DD"` (lo usa la prueba). Un día que solo tiene anulados también aparece (total $0). Conviene pintar el detalle recién al abrir el día: así sobra el corte de 500 en la vista agrupada.

### Parte 3
"Elegir día" muestra ese día, abierto, dentro del mes a la vista. Si "7 días" queda vacío pero el mes tiene movimientos, decirlo y ofrecer "Todo el mes".

### Parte 4
Es `CFX_FILTRO` del núcleo (`fxCj`, clave `bil-caja`): no se modifica. `contar()` dice cuántos filtros + búsqueda hay activos; revisar si cuenta también el orden (el orden solo no es un filtro). "Antiguos" invierte los días. Al limpiar todo, vuelve el chip elegido.

### Parte 5
Entorno: `INDUCCION.md` §2 (nombres viejos: SaaS → centromando, Emprendedor → billetera; crear los enlaces). Modelo de prueba: `pruebas/g239.js` y `pruebas/g191.js`. g240.js es corta: lo esencial (días plegados, chips, filtro, anulados) y que la suma de los días cuadre con el balance del mes. `g191.js` busca `#cjDias` (líneas 27 y 76): cambiarlo a la fila nueva, sin correrla. Correr solo g240.js y mirar fotos a 320 px, claro y oscuro.

### Parte 6
0. `universales.js` revisa las 6 apps: agregar también, solo de lectura, los repos de Despega, Reservaki, BiciTaller y Estaciona, y enlazarlos con su nombre viejo (Aplicaciones, Barberia, Taller, Estacionamiento). Sin ellos se cae con ENOENT.
1. Una sola pasada: `universales.js` + `g240.js`. Si algo falla: arreglar eso y repetir solo eso.
2. Versión: `python3 nucleo/versiones.py --subir emprendedor` + notas de `version.json`.
3. Documentos: APP.md de billetera; PROMPT.md y PLAN.md de centromando (quitar el "💬 POR CONVERSAR" de Movimientos).
4. Traer main al día, unir `g240` y publicar en main en los dos repos.
5. Decirle a Josué qué quedó hecho, qué no se pudo probar y sus pasos: CM → Apps → Billetera → ⬆️ Actualizar base (por G239, si aún no lo hizo) · CM → Apps → Billetera → 🚀 Liberar · CM → Control → Billetera → 🧩 Módulos → prender 👛 Varias billeteras.

## Notas
- Parte 1 (30/12): preflight OPTIONS real a `rest/v1/rpc/mi_estado` → 200 y `Access-Control-Allow-Headers` incluye `x-billetera`. G239 no necesita cambios por esto.
- Parte 2 (31/12): en `vCaja`, `pintarCj` llama a `porDias(filasV)` y `filaDia(x, abre, cerrado)`; lista `#cjMovs`, día `details.dia-mov[data-dia]`, anulados `details.dia-anul`, estilos en `css/app.css`. "Ver día" va al final del detalle.
- `cjTocados` recuerda los días abiertos o cerrados a mano (por billetera y mes) y manda sobre `abre`: para forzar días abiertos (partes 3 y 4) hay que saltarlo.
- Para la parte 4: con filtro, el total del día suma solo lo que coincide; "Antiguos" aún no invierte los días y "Mayor monto" aún agrupa. Sin probar en pantalla (solo `node --check`).
- Parte 3 (31/12): chips `#cjRango` (`data-rango` 7·mes·dia), fecha `#cjElige`, aviso `#cjSinRango`; el chip y el día viven en `cjTocados.rango/.dia`. En meses anteriores no sale "7 días". "Elegir día" parte en el último día con movimientos.
- Para la parte 4: el chip se aplica en `pintarCj` con `enRango(x.dia)` DESPUÉS del filtro: con búsqueda o filtro activo hay que saltarlo (hoy solo busca dentro del chip) y revisar el texto de `#cjSinRango`. Solo `node --check`, sin ver en pantalla.
- Parte 4 (31/12): `filtraCj()` = búsqueda o grupo activo (`contar()` suma el orden, por eso no se usa). Con filtro: todo el mes, días abiertos (hasta 500 filas) y chips/fecha `disabled` con "Todo el mes" marcado; lo que se abre o cierra ahí no se guarda.
- "Mayor monto": lista plana (sin `.dia-mov`), respeta el chip si no hay filtro, anulados al final. "Antiguos" invierte los días; el más reciente sigue siendo el abierto (queda abajo).
- Para la parte 5: el filtro queda en sessionStorage (`cfx-fx:bil-caja`): limpiarlo entre casos. El buscador espera 120 ms. Solo `node --check`, sin ver en pantalla.
- Parte 5 (31/12): `g240.js` pasa completa (~50 s, siempre a 320 px; fotos claro y oscuro en `pruebas/capturas/emprendedor/g240-*`). Sirve cualquier día: usa el mes anterior.
- Arreglado al mirar las fotos: 🔒 junto a la fecha (con montos grandes el total caía a otra línea), día abierto con fondo, fecha apagada al buscar, buscador dice "Buscar…". `g191.js` cambiado a la fila nueva, sin correrla.
- Parte 6 (31/12): Billetera 1.21.219 (bd 123, sin cambio de base). Pasada universales.js + g240.js: U2 a U5 bien; U1 marcó un espacio sobrante en g240.js, arreglado y repetida solo U1. `g191.js` sigue sin correrse con la fila nueva.
