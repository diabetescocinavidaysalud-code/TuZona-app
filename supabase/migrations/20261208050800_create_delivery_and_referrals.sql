/*
# AlToque — módulos de Delivery Local y Referidos/Afiliados

1. Nuevas tablas
- `couriers`: repartidores (nombre, foto, vehículo moto/bicicleta, en línea, zona, is_me para el usuario demo).
- `delivery_requests`: solicitudes de envío cercanas (origen, destino, distancia, monto a ganar por carrera, estado).
- `referral_earnings`: historial de comisiones por ventas recomendadas vía enlace de afiliado (y bonos de invitación).
- `invite_progress`: progreso de "Invita y Gana" (invitados registrados, meta, premio reclamado).
2. Seguridad
- RLS habilitado en todas las tablas nuevas.
- Políticas TO anon, authenticated con USING (true) — misma app sin inicio de sesión, datos compartidos de la demo.
- GRANT a anon + authenticated según los verbos que usa la app.
3. Notas
- Ids fijos y explícitos para relaciones deterministas en el seed posterior.
*/

CREATE TABLE IF NOT EXISTS couriers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  avatar_url text,
  vehicle text NOT NULL CHECK (vehicle IN ('moto', 'bicicleta')),
  online boolean NOT NULL DEFAULT false,
  rating numeric(2,1) NOT NULL DEFAULT 5.0,
  zone text,
  is_me boolean NOT NULL DEFAULT false
);

CREATE TABLE IF NOT EXISTS delivery_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  pickup text NOT NULL,
  dropoff text NOT NULL,
  distance_km numeric(5,1) NOT NULL DEFAULT 1.0,
  earning numeric(10,2) NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'abierta' CHECK (status IN ('abierta', 'aceptada', 'entregada')),
  courier_id uuid REFERENCES couriers(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS referral_earnings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_id uuid NOT NULL REFERENCES sellers(id) ON DELETE CASCADE,
  listing_title text NOT NULL,
  buyer text NOT NULL,
  amount numeric(10,2) NOT NULL DEFAULT 0,
  kind text NOT NULL DEFAULT 'venta' CHECK (kind IN ('venta', 'invitacion', 'premio')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS invite_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_id uuid NOT NULL UNIQUE REFERENCES sellers(id) ON DELETE CASCADE,
  invited integer NOT NULL DEFAULT 0,
  goal integer NOT NULL DEFAULT 5,
  reward_claimed boolean NOT NULL DEFAULT false
);

ALTER TABLE couriers ENABLE ROW LEVEL SECURITY;
ALTER TABLE delivery_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE referral_earnings ENABLE ROW LEVEL SECURITY;
ALTER TABLE invite_progress ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON couriers TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON delivery_requests TO anon, authenticated;
GRANT SELECT, INSERT ON referral_earnings TO anon, authenticated;
GRANT SELECT, UPDATE ON invite_progress TO anon, authenticated;

DROP POLICY IF EXISTS "public_couriers" ON couriers;
CREATE POLICY "public_couriers" ON couriers FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "public_delivery_requests" ON delivery_requests;
CREATE POLICY "public_delivery_requests" ON delivery_requests FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "public_referral_earnings" ON referral_earnings;
CREATE POLICY "public_referral_earnings" ON referral_earnings FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "public_invite_progress" ON invite_progress;
CREATE POLICY "public_invite_progress" ON invite_progress FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

CREATE INDEX IF NOT EXISTS delivery_requests_status_idx ON delivery_requests (status);
CREATE INDEX IF NOT EXISTS referral_earnings_seller_idx ON referral_earnings (seller_id);
