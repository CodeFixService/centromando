# 🏷️ Cupón PRIMERACOMPRA (40%, solo la primera compra)

Rama `claude/cupon-primera-compra` en los 6 repos, desde main del 22/12 (núcleo 4.21). **No unir a main hasta que G217 parte 6 publique y Josué dé el OK.** Sin subir versiones ni bd todavía.

## Qué hace
- `cfx_cupones.primera`: el cupón vale solo si la cuenta (o su negocio) no tiene pagos aprobados. Se revisa en el servidor al aplicarlo, al pagar y al aprobar.
- PRIMERACOMPRA viene de fábrica una sola vez (marca `cupon_fabrica` en `cfx_config`): lo que Josué cambie, pause o borre en el CM no se pisa.
- Vale para Premium (mensual, meses y anual). No sirve para regalos. Módulos sueltos: no (falta que Josué decida). La renovación automática nunca lleva cupón.
- Dos pagos abiertos a la vez: el primero que se aprueba usa el cupón; el otro da los días que alcanza lo pagado (mensual al 60% → 18 días), avisa a la persona y no cuenta como uso. Si el admin intenta dar más días, sale el motivo.
- CM → Control → 🏷️ Cupones: casilla "Solo para la primera compra". CM → Pagos: muestra el cupón y avisa si no corresponde.
- Estaciona: en la primera visita la app se recargaba sola y cerraba la ventana de crear cuenta (`registrarSW`). Corregido: el portafolio enlaza a `#/reservas`.

## Al publicar
1. Unir sobre el main nuevo: en choque, resolver `nucleo/` y volver a correr `sincronizar.py`.
2. `cd pruebas && node cupon_primera.js`, `node universales.js`, `g85.js`, `g212p2.js`.
3. Subir versiones y bd en las 6. Josué: ⬆️ Actualizar base → 🚀 Liberar.
4. Comprobar el cupón en vivo en las 5 → portafolio, `OFERTA_ACTIVA = true` en `js/main.js`.
