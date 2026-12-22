# 🏷️ Cupón PRIMERACOMPRA (40%, solo la primera compra)

✅ G219, en main desde el 22/12/2026 (núcleo 4.24), unido sobre G218. Pasos de Josué: LANZAMIENTO.md "G219 🏷️".

## Qué hace
- `cfx_cupones.primera`: el cupón vale solo si la cuenta (o su negocio) no tiene pagos aprobados. Se revisa en el servidor al aplicarlo, al pagar y al aprobar.
- PRIMERACOMPRA viene de fábrica una sola vez (marca `cupon_fabrica` en `cfx_config`): lo que Josué cambie, pause o borre en el CM no se pisa.
- Vale para Premium (mensual, meses y anual). No sirve para regalos. Módulos sueltos: no (falta que Josué decida). La renovación automática nunca lleva cupón.
- Dos pagos abiertos a la vez: el primero que se aprueba usa el cupón; el otro da los días que alcanza lo pagado (mensual al 60% → 18 días), avisa a la persona y no cuenta como uso. Si el admin intenta dar más días, sale el motivo.
- CM → Control → 🏷️ Cupones: casilla "Solo para la primera compra". CM → Pagos: muestra el cupón y avisa si no corresponde.
- Estaciona: en la primera visita la app se recargaba sola y cerraba la ventana de crear cuenta (`registrarSW`). Corregido: el portafolio enlaza a `#/reservas`.

## Falta
- Josué: ⬆️ Actualizar base → 🚀 Liberar → comprobar el cupón en las 5.
- Después, en el portafolio: `OFERTA_ACTIVA = true` en `js/main.js`.
