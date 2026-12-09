/*
# AlToque — datos de prueba (seed)

1. Datos
- `sellers`: 4 vendedores demo (uno es el usuario "yo", is_me = true).
- `listings`: 10 anuncios realistas en español — comida rápida local, repuestos, tecnología, hogar, usados, servicios, belleza, mascotas, fitness, educación. Fotos reales de Pexels.
- `stories`: 6 historias verticales con etiquetas.
- `reviews`: reseñas con estrellas por vendedor.
- `chats` + `messages`: 3 conversaciones con mensajes de ejemplo.
2. Seguridad
- Sin cambios: usa las políticas ya creadas.
3. Notas
- Ids fijos y explícitos para relaciones FK deterministas.
- expires_at: comida = now() + 24h; artículos = now() + 15 días (referencia relativa, reproducible en cualquier rebuild).
*/

INSERT INTO sellers (id, name, avatar_url, verified, online, rating, reviews_count, schedule, zone, is_me) VALUES
  ('11111111-1111-1111-1111-111111111111', 'María Fernández', 'https://images.pexels.com/photos/415829/pexels-photo-415829.jpeg?auto=compress&cs=tinysrgb&h=200&w=200', true, true, 4.9, 132, 'Lun a Dom 9:00 - 20:00', 'San Sebastián', true),
  ('22222222-2222-2222-2222-222222222222', 'Carlos Rojas', 'https://images.pexels.com/photos/220453/pexels-photo-220453.jpeg?auto=compress&cs=tinysrgb&h=200&w=200', true, true, 4.7, 89, 'Lun a Sáb 8:00 - 18:00', 'San Sebastián', false),
  ('33333333-3333-3333-3333-333333333333', 'Repuestos El Vecino', 'https://images.pexels.com/photos/2379004/pexels-photo-2379004.jpeg?auto=compress&cs=tinysrgb&h=200&w=200', true, false, 4.8, 210, 'Lun a Vie 7:30 - 17:30', 'San Sebastián', false),
  ('44444444-4444-4444-4444-444444444444', 'Bella Estética', 'https://images.pexels.com/photos/1239291/pexels-photo-1239291.jpeg?auto=compress&cs=tinysrgb&h=200&w=200', false, true, 4.5, 47, 'Mar a Dom 10:00 - 19:00', 'Nacional', false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO listings (id, seller_id, title, description, category, condition, price, scope, payment_methods, schedule, delivery, delivery_cost, affiliate_commission, photos, video_url, featured, online, distance_km, rating, reviews_count, views, expires_at) VALUES
  ('a0000001-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111',
   'Hamburguesas doble carne La Esquina', 'Las mejores hamburguesas de la zona. Carne de res 100%, pan artesanal y papas incluidas. ¡Pide al Toque antes de que se enfríen!',
   'Comida Rápida', 'Comida del día', 450.00, 'local', ARRAY['Pago Móvil','Efectivo','Divisas'], 'Mar a Dom 11:00 - 21:00', true, 30.00, 5.00,
   ARRAY['https://images.pexels.com/photos/5488046/pexels-photo-5488046.jpeg?auto=compress&cs=tinysrgb&h=650&w=940','https://images.pexels.com/photos/11712738/pexels-photo-11712738.jpeg?auto=compress&cs=tinysrgb&h=650&w=940'],
   'https://www.w3schools.com/html/mov_bbb.mp4', true, true, 1.2, 4.9, 64, 312, now() + interval '22 hours'),

  ('a0000001-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111',
   'Pizza familiar 8 porciones', 'Pizza artesanal horneada en leña. Queso mozarela, pepperoni y bordes rellenos. Masa preparada el mismo día.',
   'Comida Rápida', 'Comida del día', 680.00, 'local', ARRAY['Pago Móvil','Efectivo','Transferencia'], 'Todos los días 12:00 - 22:00', true, 40.00, 0.00,
   ARRAY['https://images.pexels.com/photos/4109080/pexels-photo-4109080.jpeg?auto=compress&cs=tinysrgb&h=650&w=940','https://images.pexels.com/photos/2271195/pexels-photo-2271195.jpeg?auto=compress&cs=tinysrgb&h=650&w=940'],
   null, false, true, 1.8, 4.8, 41, 203, now() + interval '23 hours'),

  ('a0000001-0000-0000-0000-000000000003', '22222222-2222-2222-2222-222222222222',
   'iPhone 12 128GB como nuevo', 'Batería al 92%, con estuche y cable original. Sin detalles, libre de operador. Factura disponible.',
   'Tecnología', 'Usado', 12500.00, 'nacional', ARRAY['Pago Móvil','Divisas','Transferencia'], 'Lun a Sáb 8:00 - 18:00', true, 150.00, 5.00,
   ARRAY['https://images.pexels.com/photos/30639091/pexels-photo-30639091.jpeg?auto=compress&cs=tinysrgb&h=650&w=940','https://images.pexels.com/photos/47261/pexels-photo-47261.jpeg?auto=compress&cs=tinysrgb&h=650&w=940'],
   null, true, true, null, 4.7, 38, 540, now() + interval '15 days'),

  ('a0000001-0000-0000-0000-000000000004', '22222222-2222-2222-2222-222222222222',
   'Kit de frenos completo Corolla 2015', 'Pastillas y discos originales Toyota, en su caja. Sirven para Corolla 2014-2018. Entrego en punto de venta o envío nacional.',
   'Repuestos', 'Nuevo', 3200.00, 'nacional', ARRAY['Efectivo','Transferencia'], 'Lun a Vie 8:00 - 17:00', false, 0.00, 0.00,
   ARRAY['https://images.pexels.com/photos/5158155/pexels-photo-5158155.jpeg?auto=compress&cs=tinysrgb&h=650&w=940','https://images.pexels.com/photos/6517339/pexels-photo-6517339.jpeg?auto=compress&cs=tinysrgb&h=650&w=940'],
   null, false, true, 3.4, 4.9, 55, 187, now() + interval '15 days'),

  ('a0000001-0000-0000-0000-000000000005', '33333333-3333-3333-3333-333333333333',
   'Bicicleta montañera rodada 26', 'Frenos de disco recién cambiados, 21 velocidades. Detalles mínimos de uso, lista para rodar.',
   'Usados', 'Usado', 1800.00, 'local', ARRAY['Efectivo','Pago Móvil'], 'Lun a Dom 9:00 - 18:00', true, 25.00, 0.00,
   ARRAY['https://images.pexels.com/photos/17406409/pexels-photo-17406409.jpeg?auto=compress&cs=tinysrgb&h=650&w=940','https://images.pexels.com/photos/31935904/pexels-photo-31935904.jpeg?auto=compress&cs=tinysrgb&h=650&w=940'],
   null, false, true, 2.1, 4.6, 22, 96, now() + interval '15 days'),

  ('a0000001-0000-0000-0000-000000000006', '33333333-3333-3333-3333-333333333333',
   'Sala 3 piezas tela gris', 'Sofá de 3 cuerpos más 2 sillones, tela antimanchas. Casi nuevo, se entrega limpio en la zona.',
   'Hogar', 'Usado', 8500.00, 'local', ARRAY['Efectivo','Transferencia'], 'Lun a Sáb 9:00 - 17:00', false, 0.00, 0.00,
   ARRAY['https://images.pexels.com/photos/11295890/pexels-photo-11295890.jpeg?auto=compress&cs=tinysrgb&h=650&w=940','https://images.pexels.com/photos/4469171/pexels-photo-4469171.jpeg?auto=compress&cs=tinysrgb&h=650&w=940'],
   null, false, true, 4.6, 4.7, 31, 145, now() + interval '15 days'),

  ('a0000001-0000-0000-0000-000000000007', '44444444-4444-4444-4444-444444444444',
   'Corte y peinado a domicilio', 'Estilista con 8 años de experiencia. Corte de caballero y dama, incluye peinado. Atiendo en tu casa.',
   'Servicios', 'Servicio', 350.00, 'local', ARRAY['Pago Móvil','Efectivo'], 'Mar a Dom 10:00 - 19:00', false, 0.00, 5.00,
   ARRAY['https://images.pexels.com/photos/6487882/pexels-photo-6487882.jpeg?auto=compress&cs=tinysrgb&h=650&w=940','https://images.pexels.com/photos/7755460/pexels-photo-7755460.jpeg?auto=compress&cs=tinysrgb&h=650&w=940'],
   null, false, true, 0.8, 4.5, 27, 132, now() + interval '15 days'),

  ('a0000001-0000-0000-0000-000000000008', '44444444-4444-4444-4444-444444444444',
   'Cachorros Border Collie con pedigree', '2 meses, desparasitados y con primera vacuna. Incluyen correa y alimento de muestra.',
   'Animales', 'Nuevo', 4500.00, 'nacional', ARRAY['Pago Móvil','Divisas'], 'Todos los días 8:00 - 20:00', true, 200.00, 5.00,
   ARRAY['https://images.pexels.com/photos/39656591/pexels-photo-39656591.jpeg?auto=compress&cs=tinysrgb&h=650&w=940','https://images.pexels.com/photos/11739471/pexels-photo-11739471.jpeg?auto=compress&cs=tinysrgb&h=650&w=940'],
   null, true, false, null, 4.8, 19, 264, now() + interval '15 days'),

  ('a0000001-0000-0000-0000-000000000009', '22222222-2222-2222-2222-222222222222',
   'Clases de matemáticas y física', 'Ingeniero con 10 años de experiencia dando tutorías. Presencial en la zona o virtual por videollamada.',
   'Educación', 'Servicio', 250.00, 'local', ARRAY['Efectivo','Pago Móvil','Transferencia'], 'Lun a Vie 15:00 - 19:00', false, 0.00, 0.00,
   ARRAY['https://images.pexels.com/photos/3729559/pexels-photo-3729559.jpeg?auto=compress&cs=tinysrgb&h=650&w=940'],
   null, false, true, 1.5, 5.0, 33, 121, now() + interval '15 days'),

  ('a0000001-0000-0000-0000-000000000010', '33333333-3333-3333-3333-333333333333',
   'Mancuernas ajustables 20kg (par)', 'Hierro fundido con agarre antideslizante. Peso ajustable de 2 a 20 kg por mancuerna. Como nuevas.',
   'Fitness', 'Usado', 2600.00, 'nacional', ARRAY['Divisas','Transferencia'], 'Lun a Sáb 9:00 - 18:00', true, 120.00, 0.00,
   ARRAY['https://images.pexels.com/photos/4162449/pexels-photo-4162449.jpeg?auto=compress&cs=tinysrgb&h=650&w=940'],
   null, false, false, null, 4.6, 14, 88, now() + interval '15 days')
ON CONFLICT (id) DO NOTHING;

INSERT INTO stories (id, seller_id, image_url, label) VALUES
  ('b0000001-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'https://images.pexels.com/photos/5488046/pexels-photo-5488046.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 'Burger al Toque'),
  ('b0000001-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', 'https://images.pexels.com/photos/4109080/pexels-photo-4109080.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 'Pizza del día'),
  ('b0000001-0000-0000-0000-000000000003', '22222222-2222-2222-2222-222222222222', 'https://images.pexels.com/photos/30639091/pexels-photo-30639091.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 'Tech usado'),
  ('b0000001-0000-0000-0000-000000000004', '44444444-4444-4444-4444-444444444444', 'https://images.pexels.com/photos/7755460/pexels-photo-7755460.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 'Belleza'),
  ('b0000001-0000-0000-0000-000000000005', '33333333-3333-3333-3333-333333333333', 'https://images.pexels.com/photos/5158155/pexels-photo-5158155.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 'Repuestos'),
  ('b0000001-0000-0000-0000-000000000006', '22222222-2222-2222-2222-222222222222', 'https://images.pexels.com/photos/17406409/pexels-photo-17406409.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 'Bicis')
ON CONFLICT (id) DO NOTHING;

INSERT INTO reviews (id, seller_id, listing_id, author, rating, comment) VALUES
  ('c0000001-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'a0000001-0000-0000-0000-000000000001', 'Josué P.', 5, 'Llegó calientita en 15 minutos, ¡bendito el toque!'),
  ('c0000001-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', 'a0000001-0000-0000-0000-000000000001', 'Ana G.', 5, 'La mejor burger de la zona, pido todas las semanas.'),
  ('c0000001-0000-0000-0000-000000000003', '22222222-2222-2222-2222-222222222222', 'a0000001-0000-0000-0000-000000000003', 'Luis M.', 4, 'El teléfono venía tal cual descrito. Muy puntual.'),
  ('c0000001-0000-0000-0000-000000000004', '33333333-3333-3333-3333-333333333333', 'a0000001-0000-0000-0000-000000000004', 'Wilmer R.', 5, 'Piezas originales, me salvaron el viaje al centro.'),
  ('c0000001-0000-0000-0000-000000000005', '44444444-4444-4444-4444-444444444444', 'a0000001-0000-0000-0000-000000000007', 'Carla S.', 5, 'Excelente servicio a domicilio, muy amable.')
ON CONFLICT (id) DO NOTHING;

INSERT INTO chats (id, seller_id, last_message, unread) VALUES
  ('d0000001-0000-0000-0000-000000000001', '22222222-2222-2222-2222-222222222222', '¿Te lo dejo en 12000 y cerramos?', 2),
  ('d0000001-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', 'Tu pedido está en camino, ¡gracias por comprar!', 0),
  ('d0000001-0000-0000-0000-000000000003', '33333333-3333-3333-3333-333333333333', 'Sí, tenemos los discos en stock para tu Corolla.', 1)
ON CONFLICT (id) DO NOTHING;

INSERT INTO messages (id, chat_id, sender, text) VALUES
  ('e0000001-0000-0000-0000-000000000001', 'd0000001-0000-0000-0000-000000000001', 'me', 'Buenas, ¿el iPhone sigue disponible?'),
  ('e0000001-0000-0000-0000-000000000002', 'd0000001-0000-0000-0000-000000000001', 'them', '¡Sí! Totalmente funcional, batería al 92%.'),
  ('e0000001-0000-0000-0000-000000000003', 'd0000001-0000-0000-0000-000000000001', 'them', '¿Te lo dejo en 12000 y cerramos?'),
  ('e0000001-0000-0000-0000-000000000004', 'd0000001-0000-0000-0000-000000000002', 'me', 'Una doble carne con todo, por favor.'),
  ('e0000001-0000-0000-0000-000000000005', 'd0000001-0000-0000-0000-000000000002', 'them', '¡Hecho! Tu pedido está en camino, ¡gracias por comprar!'),
  ('e0000001-0000-0000-0000-000000000006', 'd0000001-0000-0000-0000-000000000003', 'me', '¿Tienes pastillas de freno para Corolla 2015?'),
  ('e0000001-0000-0000-0000-000000000007', 'd0000001-0000-0000-0000-000000000003', 'them', 'Sí, tenemos los discos en stock para tu Corolla.')
ON CONFLICT (id) DO NOTHING;

CREATE INDEX IF NOT EXISTS listings_seller_idx ON listings (seller_id);
CREATE INDEX IF NOT EXISTS reviews_seller_idx ON reviews (seller_id);
CREATE INDEX IF NOT EXISTS messages_chat_idx ON messages (chat_id);
