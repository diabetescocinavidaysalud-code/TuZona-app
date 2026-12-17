/*
# AlToque — seed de repartidores y referidos

1. Datos
- `couriers`: 3 repartidores, 2 en línea (moto y bicicleta); el tercero es el propio usuario (is_me) para el panel de repartidor del Perfil.
- `delivery_requests`: 4 solicitudes de envío abiertas cerca de San Sebastián con monto a ganar.
- `referral_earnings`: historial demo — 4 ventas por enlaces de afiliado + 1 bono de invitación para María (is_me).
- `invite_progress`: 3 de 5 invitados registrados para María (is_me), premio aún no reclamado.
2. Seguridad
- Sin cambios: usa las políticas creadas en la migración anterior.
*/

INSERT INTO couriers (id, name, avatar_url, vehicle, online, rating, zone, is_me) VALUES
  ('c1000000-0000-0000-0000-000000000001', 'Pedro Márquez', 'https://images.pexels.com/photos/91227/pexels-photo-91227.jpeg?auto=compress&cs=tinysrgb&h=200&w=200', 'moto', true, 4.9, 'San Sebastián', false),
  ('c1000000-0000-0000-0000-000000000002', 'Luisa Gómez', 'https://images.pexels.com/photos/774909/pexels-photo-774909.jpeg?auto=compress&cs=tinysrgb&h=200&w=200', 'bicicleta', true, 4.8, 'San Sebastián', false),
  ('c1000000-0000-0000-0000-000000000003', 'María Fernández', 'https://images.pexels.com/photos/415829/pexels-photo-415829.jpeg?auto=compress&cs=tinysrgb&h=200&w=200', 'moto', false, 5.0, 'San Sebastián', true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO delivery_requests (id, title, pickup, dropoff, distance_km, earning, status) VALUES
  ('d2000000-0000-0000-0000-000000000001', 'Pizza familiar 8 porciones', 'Pizzería La Esquina, Calle 3', 'Residencias Los Olivos, Casa 12', 1.8, 45.00, 'abierta'),
  ('d2000000-0000-0000-0000-000000000002', 'Kit de frenos Corolla', 'Repuestos El Vecino, Av. Principal', 'Taller Chico, Zona Industrial', 3.2, 80.00, 'abierta'),
  ('d2000000-0000-0000-0000-000000000003', 'Corte y peinado (equipo)', 'Bella Estética, C.C. Central', 'Urbanización El Rosal, Torre B', 2.1, 60.00, 'abierta'),
  ('d2000000-0000-0000-0000-000000000004', 'Bicicleta montañera rodada 26', 'Mercado municipal', 'Sector La Colina, Casa 7', 2.6, 70.00, 'abierta')
ON CONFLICT (id) DO NOTHING;

INSERT INTO referral_earnings (id, seller_id, listing_title, buyer, amount, kind) VALUES
  ('e3000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'Hamburguesas doble carne La Esquina', 'Josué P.', 22.50, 'venta'),
  ('e3000000-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', 'Pizza familiar 8 porciones', 'Ana G.', 34.00, 'venta'),
  ('e3000000-0000-0000-0000-000000000003', '11111111-1111-1111-1111-111111111111', 'iPhone 12 128GB como nuevo', 'Luis M.', 625.00, 'venta'),
  ('e3000000-0000-0000-0000-000000000004', '11111111-1111-1111-1111-111111111111', 'Kit de frenos completo Corolla 2015', 'Wilmer R.', 160.00, 'venta'),
  ('e3000000-0000-0000-0000-000000000005', '11111111-1111-1111-1111-111111111111', 'Bono por invitar a un amigo', 'Carlos T.', 50.00, 'invitacion')
ON CONFLICT (id) DO NOTHING;

INSERT INTO invite_progress (id, seller_id, invited, goal, reward_claimed) VALUES
  ('f4000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 3, 5, false)
ON CONFLICT (seller_id) DO NOTHING;
