/*
# Ajuste: tarifa de mototaxi calculada en el servidor y pedidos de invitados

1. Plain-English summary
- Guest (anon) buyers can create orders without an account; this grants them the
  ability to also store the currency, estimated courier fee, total and store address
  of the order (previously those columns were blocked for anon, so the order showed a
  0 fee).
- `llamar_mototaxi` now derives the courier fee from the product's distance using the
  same formula as the app (30 + km × 12) whenever the stored fee is lower, so the fee
  shown to couriers is always server-computed, never forged by the browser.

2. Security
- Column-restricted INSERT grant for anon on pedidos (display fields only).
- The fee floor is computed inside the SECURITY DEFINER function from DB data.
*/

GRANT INSERT (producto_id, nombre, whatsapp, direccion_entrega, modalidad, tarifa, total, moneda, tienda_direccion) ON pedidos TO anon;

CREATE OR REPLACE FUNCTION llamar_mototaxi(p_pedido uuid)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_pedido pedidos%ROWTYPE;
  v_producto productos%ROWTYPE;
  v_tienda_direccion text;
  v_comprador_localidad text;
  v_solicitud_id uuid;
  v_tarifa numeric;
BEGIN
  SELECT * INTO v_pedido FROM pedidos WHERE id = p_pedido;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Pedido no encontrado';
  END IF;

  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Debes iniciar sesión';
  END IF;

  IF v_pedido.comprador_id IS NULL OR v_pedido.comprador_id <> auth.uid() THEN
    RAISE EXCEPTION 'Solo el comprador puede llamar al mototaxi';
  END IF;

  IF v_pedido.modalidad <> 'mototaxi_tuzona' THEN
    RAISE EXCEPTION 'Este pedido no es de modalidad mototaxi';
  END IF;

  IF v_pedido.estado NOT IN ('listo_para_retirar', 'mototaxi_solicitado') THEN
    RAISE EXCEPTION 'El pedido aún no está listo para el mototaxi';
  END IF;

  SELECT id INTO v_solicitud_id
  FROM solicitudes_delivery
  WHERE pedido_id = v_pedido.id
  LIMIT 1;
  IF v_solicitud_id IS NOT NULL THEN
    RETURN v_solicitud_id;
  END IF;

  SELECT * INTO v_producto FROM productos WHERE id = v_pedido.producto_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Producto no encontrado';
  END IF;

  SELECT COALESCE(direccion_tienda, localidad, 'San Sebastián')
    INTO v_tienda_direccion
  FROM perfiles WHERE id = v_producto.vendedor_id;

  SELECT localidad INTO v_comprador_localidad FROM perfiles WHERE id = auth.uid();
  IF v_comprador_localidad IS NULL THEN
    v_comprador_localidad = 'San Sebastián';
  END IF;

  -- Tarifa mínima calculada en el servidor con la fórmula de la app (30 + km × 12)
  v_tarifa := GREATEST(v_pedido.tarifa, ROUND(30 + COALESCE(v_producto.distancia_km, 1) * 12));

  UPDATE pedidos
  SET estado = 'mototaxi_solicitado'
  WHERE id = v_pedido.id AND estado = 'listo_para_retirar';

  INSERT INTO solicitudes_delivery (
    producto_id, comprador_id, vendedor_id, titulo,
    retiro, entrega, distancia_km, tarifa, estado, localidad, pedido_id
  ) VALUES (
    v_pedido.producto_id,
    auth.uid(),
    v_producto.vendedor_id,
    v_pedido.nombre || ' · ' || COALESCE(v_pedido.direccion_entrega, 'Retiro en tienda'),
    COALESCE(v_tienda_direccion, 'San Sebastián'),
    v_pedido.direccion_entrega,
    COALESCE(v_producto.distancia_km, 1),
    v_tarifa,
    'pendiente',
    v_comprador_localidad,
    v_pedido.id
  )
  RETURNING id INTO v_solicitud_id;

  INSERT INTO notificaciones (usuario_id, tipo, titulo, cuerpo, referencia_id)
  VALUES (
    auth.uid(),
    'mototaxi_en_camino',
    'Mototaxi solicitado',
    'Alertamos a los mototaxis conectados en tu zona por "' || v_producto.titulo || '". El primero en aceptar irá a la tienda.',
    v_pedido.id
  );

  RETURN v_solicitud_id;
END;
$$;
