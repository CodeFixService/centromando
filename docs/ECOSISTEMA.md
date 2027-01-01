# 🌐 ECOSISTEMA CodeFix · análisis guardado (01/01/2027)
Estado: SOLO ANÁLISIS. Nada programado. Josué decide cuándo parte. Precios = propuesta, sin aprobar.

## 1 · La idea de Josué, ordenada
Un correo → una cuenta → varios perfiles → cada app es un módulo → un solo cobro.
- **Cuenta** = la persona (correo y clave). Una sola.
- **Negocio** = la barbería, tienda o taller. Una cuenta puede tener varios.
- **Perfil** = qué es esa persona en cada lugar (dueño en Despega, cliente en Reservaki, mecánico en BiciTaller).
- **App** = módulo del negocio: se prende y se paga.
Por qué falló antes: Supabase acepta 1 correo = 1 usuario por proyecto. Si el usuario ES el perfil, no caben dos. Solución: el usuario es solo la llave; los perfiles van en otra tabla (cuenta + app + negocio + rol).

## 2 · Reglas
1. Registrarse en una app crea la cuenta, NO un negocio en todas. En otra app: mismo correo y clave → "¿Activar Billetera?" → recién ahí nace el perfil.
2. Cliente ≠ dueño. El cliente no paga. Un negocio nunca ve lo que su cliente hace en otro negocio.
3. Los datos pasan entre apps solo si el MISMO dueño conecta las dos, con permiso claro (Ley 21.719).
4. Apagar una app no borra sus datos.

## 3 · Qué se sincroniza con Billetera
| Pasa en | Llega a Billetera |
|---|---|
| Despega: venta pagada | Ingreso de caja |
| Despega: venta fiada (hoy la Caja no lleva fiados) | Deuda del cliente; Billetera cobra |
| Reservaki: reserva agendada | Nada en caja; solo "por venir" |
| Reservaki: abono pagado | Ingreso por el abono |
| Reservaki: atendida | Ingreso por el saldo, o deuda si queda debiendo |
| Reservaki: anulada / no vino | Sale de "por venir"; abono según la política del negocio |
| BiciTaller: orden entregada | Ingreso, o deuda por lo que falte |
| Cualquiera: venta anulada | Movimiento contrario; nunca se borra |
Reservar NO es plata: si se anota al reservar, la caja miente cuando no llegan.
- La venta vive en UNA app (la que la hizo); Billetera guarda una copia con su origen y se corrige en el origen.
- Cada aviso lleva un id único: si llega dos veces se anota una (registrar_movimiento ya recibe un id; confirmar que no duplica).
- Abono en Billetera → vuelve a la app de origen y marca pagado.
- Estaciona queda fuera al principio: es de personas, no de negocios.

## 4 · Una sola base (amplía G125 en PLAN.md)
- SÍ conviene, antes de tener muchos clientes: cada mes hay más cuentas que mover. Cada app en su ESQUEMA, nunca todas las tablas juntas (hay nombres repetidos: pagos, perfiles, reservas, planes, textos…).
- Supabase Pro: US$25 al mes con 1 proyecto; cada proyecto extra suma cómputo (~US$10). Precio sin IVA ni tipo de cambio revisados.
- Riesgos: si cae, caen todas · una clave robada abre todo (sumar segundo paso para dueños) · 2 cuentas con el mismo correo y claves distintas: decidir cuál queda.
- Una migración, con respaldo y ensayo en copia, app por app.
- No conectar las 6 bases actuales entre sí: se botaría al unir. Máximo 1 piloto (Despega → Billetera) con el mismo formato de aviso que se usará después.

## 5 · Cobro (propuesta, IVA incluido)
| Plan | Al mes |
|---|---|
| 1 app | $4.990 |
| 2 apps conectadas | $7.990 |
| Todo el ecosistema de negocio | $9.990 |
- Se cobra por negocio, no por correo. Sumar $4.990 por cada app llega a $19.960 con 4 y frena: el pack debe ser la oferta obvia.
- Gratis sigue existiendo (regla G39). Ordenar antes los packs de hoy ($1.490 a $3.990 por app) para no tener dos listas.
- Boleta automática aparte: el emisor cobra (vistos desde $5.990 al mes por RUT; precio de OpenFactura sin confirmar).

## 6 · KAME ERP (competencia, en UF + IVA al año)
Mi Pyme 12 UF ($500.142; sin factura electrónica según comparativas) · One 22 UF · Contador 36 UF · ERP 38 UF. UF $41.678,50 (31/12/2026). Del buscador, kame.cl no se pudo abrir: confirmar antes de publicar una comparación.
Lo suyo que gusta: cobranza automática con botón de pago, compras desde el SII, conciliación bancaria.
¿Alguien ya tiene esta idea? Sí: Odoo y Zoho One (muchas apps, una cuenta). Lo propio: barato, desde el teléfono, en chileno y por rubro.

## 7 · Se recomienda
1. NECESARIO · Nota de crédito (61): Caja → anularVenta borra la venta y devuelve stock sin revisar si ya tenía boleta.
2. ÚTIL · 💰 Tu plata real: vendiste / ganaste / guarda para el IVA. Reutiliza costo de productos y el F29 del CM (admin/dinero.js). Es estimación; no reemplaza al contador.
3. ÚTIL · Fiado de Despega → Billetera (piloto de sincronización).
4. ÚTIL · Cotización por WhatsApp que se aprueba y paga (base: presupuesto de BiciTaller).
5. ÚTIL · Compras desde el SII: sube stock, actualiza costo, queda por pagar. Confirmar antes la API de OpenFactura (registry/sync-rcv) y su costo.
6. ÚTIL · ¿Quién me pagó?: cruzar cartola con pedidos (lógica del Conciliador de pagos).
7. ÚTIL · Vender escaneando código de barras (escáner de BiciTaller).
8. ÚTIL · 📅 Reserva + producto: al reservar ofrecer productos de la tienda, se pagan juntos y se retiran en la cita (Reservaki + Despega).
9. ÚTIL · 👤 Ficha única del cliente del negocio: compras, reservas, arreglos y deuda juntos.

## 8 · NO se recomienda
- Contabilidad completa, sueldos, producción (para eso, link del contador).
- Crear perfiles en todas las apps al registrarse.
- Anotar una reserva como ingreso al agendar.
- Conectar las 6 bases entre sí antes de unirlas.
- Prometer boletas "ilimitadas" o regalar la emisión automática.

## 9 · Orden propuesto
1) Nota de crédito → 2) Tu plata real → 3) Una sola cuenta y base (G125) → 4) Conectar todo a Billetera → 5) Cobro del ecosistema → 6) resto del punto 7.
Piloto Despega → Billetera antes del 3 solo si hay un cliente real que lo pida.

## 10 · Lo que decide Josué
- ¿Precios del punto 5?
- ¿Unir la base antes de salir a vender fuerte? (recomendado: sí)
- ¿El CM entra en la misma base? (recomendado: aparte, por seguridad; cuesta otro proyecto)
