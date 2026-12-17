/*
# AlToque — esquema inicial del marketplace

1. Nuevas tablas
- `sellers`: vendedores (nombre, foto, verificado, en línea, reputación, horario, zona, flag is_me para el usuario demo).
- `listings`: anuncios (título, categoría, estado, precio, alcance, métodos de pago, horario, delivery, comisión de recomendador, fotos, video, destacado, distancia, caducidad).
- `stories`: historias/videos cortos verticales para la sección superior de Inicio.
- `reviews`: reseñas con estrellas por vendedor/anuncio.
- `chats` y `messages`: conversaciones directo comprador-vendedor.
- `reports`: reportes de publicación repetida o spam.
2. Seguridad
- RLS habilitado en todas las tablas.
- App sin inicio de sesión: políticas TO anon, authenticated con USING (true) — datos intencionalmente públicos/compartidos de la demo.
- GRANT de SELECT/INSERT/UPDATE/DELETE a anon + authenticated según uso.
3. Notas
- Ids explícitos y fijos para poder sembrar relaciones con FK de forma determinista.
- Caducidad: expires_at calculado al sembrar (comida 24h, artículos 15 días) a partir de now().
*/

CREATE TABLE IF NOT EXISTS sellers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  avatar_url text,
  verified boolean NOT NULL DEFAULT false,
  online boolean NOT NULL DEFAULT false,
  rating numeric(2,1) NOT NULL DEFAULT 5.0,
  reviews_count integer NOT NULL DEFAULT 0,
  schedule text,
  zone text,
  is_me boolean NOT NULL DEFAULT false
);

CREATE TABLE IF NOT EXISTS listings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_id uuid NOT NULL REFERENCES sellers(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  category text NOT NULL,
  condition text NOT NULL,
  price numeric(12,2) NOT NULL DEFAULT 0,
  scope text NOT NULL DEFAULT 'local',
  payment_methods text[] NOT NULL DEFAULT '{}',
  schedule text,
  delivery boolean NOT NULL DEFAULT false,
  delivery_cost numeric(10,2) NOT NULL DEFAULT 0,
  affiliate_commission numeric(5,2) NOT NULL DEFAULT 0,
  photos text[] NOT NULL DEFAULT '{}',
  video_url text,
  featured boolean NOT NULL DEFAULT false,
  online boolean NOT NULL DEFAULT true,
  distance_km numeric(6,1),
  rating numeric(2,1) NOT NULL DEFAULT 5.0,
  reviews_count integer NOT NULL DEFAULT 0,
  views integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT now() + interval '15 days'
);

CREATE TABLE IF NOT EXISTS stories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_id uuid REFERENCES sellers(id) ON DELETE SET NULL,
  image_url text NOT NULL,
  label text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_id uuid NOT NULL REFERENCES sellers(id) ON DELETE CASCADE,
  listing_id uuid REFERENCES listings(id) ON DELETE CASCADE,
  author text NOT NULL,
  rating integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS chats (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_id uuid NOT NULL REFERENCES sellers(id) ON DELETE CASCADE,
  last_message text NOT NULL DEFAULT '',
  unread integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  chat_id uuid NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
  sender text NOT NULL CHECK (sender IN ('me', 'them')),
  text text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  reason text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE sellers ENABLE ROW LEVEL SECURITY;
ALTER TABLE listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE stories ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE chats ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE reports ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON sellers TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON listings TO anon, authenticated;
GRANT SELECT ON stories TO anon, authenticated;
GRANT SELECT, INSERT ON reviews TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON chats TO anon, authenticated;
GRANT SELECT, INSERT ON messages TO anon, authenticated;
GRANT SELECT, INSERT ON reports TO anon, authenticated;

DROP POLICY IF EXISTS "public_sellers" ON sellers;
CREATE POLICY "public_sellers" ON sellers FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "public_listings" ON listings;
CREATE POLICY "public_listings" ON listings FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "public_stories" ON stories;
CREATE POLICY "public_stories" ON stories FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "public_reviews" ON reviews;
CREATE POLICY "public_reviews" ON reviews FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "insert_reviews" ON reviews;
CREATE POLICY "insert_reviews" ON reviews FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "public_chats" ON chats;
CREATE POLICY "public_chats" ON chats FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "public_messages" ON messages;
CREATE POLICY "public_messages" ON messages FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "public_reports" ON reports;
CREATE POLICY "public_reports" ON reports FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

CREATE INDEX IF NOT EXISTS listings_category_idx ON listings (category);
CREATE INDEX IF NOT EXISTS listings_scope_idx ON listings (scope);
CREATE INDEX IF NOT EXISTS listings_created_idx ON listings (created_at DESC);
