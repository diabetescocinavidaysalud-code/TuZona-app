/*
# Conectar pedidos con mototaxis: "Llamar Mototaxi Ahora"

1. Plain-English summary
- When a buyer presses "Llamar Mototaxi TuZona Ahora", the app must create ONE courier
  request (solicitudes_delivery) linked to that order, and the order must move to
  'mototaxi_solicitado'. Previously the order table and the courier table were not
  linked, so the buyer could not trigger the alert from an order.
- Done through a SECURITY DEFINER function so the call is validated server-side: the
  courier request is created from the ORDER's own data (product, store address,
  distance, fee), never from values the browser sends.

2. Modified tables
- `solicitudes_delivery`: new nullable column `pedido_id` (uuid) referencing `pedidos`,
  so couriers and buyers can see which order each ride belongs to.

3. New functions
- `llamar_mototaxi(p_pedido uuid)`: authenticated buyer calls it for an order in
  modalidad 'mototaxi_tuzona' and estado 'listo_para_retirar'. It atomically sets the
  order to 'mototaxi_solicitado' and inserts the courier request (estado 'pendiente',
  visible in real time to connected mototaxis in CourierPanel). Returns the new courier
  request id. Re-calling returns the existing one (idempotent). Store pickup address
  falls back to the seller profile's direccion_tienda.

4. Security
- RLS stays on; the function checks the caller is the order's buyer before acting.
- Existing triggers notify: buyer gets 'listo_para_retirar' (from the seller action)
  and 'mototaxi_en_camino' when a courier captures; the function also inserts a
  confirmation notification that the alert went out to couriers.
- EXECUTE granted to authenticated only; revoked from anon/PUBLIC.

5. Important notes
- Nothing destructive: additive columns and functions only.
- Realtime already covers solicitudes_delivery (CourierPanel refetches on change).
*/

ALTER TABLE solicitudes_delivery
  ADD COLUMN IF NOT EXISTS pedido_id uuid REFERENCES pedidos(id) ON DELETE SET NULL;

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

  -- Ya existe una carrera para este pedido: devolverla tal cual (idempotente)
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

  -- Marcar el pedido como solicitado y crear la carrera para los mototaxis conectados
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
    v_pedido.tarifa,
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

REVOKE EXECUTE ON FUNCTION llamar_mototaxi(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION llamar_mototaxi(uuid) TO authenticated;

GRANT SELECT, UPDATE ON solicitudes_delivery TO authenticated;
