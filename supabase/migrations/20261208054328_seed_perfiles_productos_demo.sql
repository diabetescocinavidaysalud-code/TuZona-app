/*
# AlToque — migrar datos demo a perfiles/productos reales

1. Datos
- Inserta 4 perfiles demo con ids fijos (los mismos de las semillas anteriores) para mantener los
  anuncios de prueba.
- Migra los anuncios de la tabla `listings` (etapa prototipo) a `productos`, mapeando columnas y
  conservando vendedor, fotos, comisión y retos (reto_meta ← challenge_goal).
2. Seguridad
- Sin cambios de acceso. `listings` se conserva intacta (no se borra nada).
*/

INSERT INTO perfiles (id, nombre, telefono, foto_url, localidad, verificado, en_linea, saldo) VALUES
  ('11111111-1111-1111-1111-111111111111', 'María Fernández', '+58 412 555 0101', 'https://images.pexels.com/photos/415829/pexels-photo-415829.jpeg?auto=compress&cs=tinysrgb&h=200&w=200', 'San Sebastián', true, false, 891.50),
  ('22222222-2222-2222-2222-222222222222', 'Carlos Rojas', '+58 414 555 0202', 'https://images.pexels.com/photos/220453/pexels-photo-220453.jpeg?auto=compress&cs=tinysrgb&h=200&w=200', 'San Sebastián', true, false, 0),
  ('33333333-3333-3333-3333-333333333333', 'Repuestos El Vecino', '+58 424 555 0303', 'https://images.pexels.com/photos/2379004/pexels-photo-2379004.jpeg?auto=compress&cs=tinysrgb&h=200&w=200', 'San Sebastián', true, false, 0),
  ('44444444-4444-4444-4444-444444444444', 'Bella Estética', '+58 412 555 0404', 'https://images.pexels.com/photos/1239291/pexels-photo-1239291.jpeg?auto=compress&cs=tinysrgb&h=200&w=200', 'San Sebastián', false, false, 0)
ON CONFLICT (id) DO NOTHING;

INSERT INTO productos (
  id, vendedor_id, titulo, descripcion, categoria, estado, precio, alcance, metodos_pago, horario,
  delivery, delivery_costo, comision, reto_meta, reto_premio, fotos, video_url, destacado, en_linea,
  distancia_km, calificacion, num_resenas, vistas, creado_en, expira_en
)
SELECT
  l.id, l.seller_id, l.title, l.description, l.category, l.condition, l.price, l.scope,
  l.payment_methods, l.schedule, l.delivery, l.delivery_cost, l.affiliate_commission,
  l.challenge_goal, l.challenge_prize, l.photos, l.video_url, l.featured, l.online,
  l.distance_km, l.rating, l.reviews_count, l.views, l.created_at, l.expires_at
FROM listings l
ON CONFLICT (id) DO NOTHING;
