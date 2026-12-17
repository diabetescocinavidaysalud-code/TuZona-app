/*
# AlToque — retos por compras reales y comisiones seleccionables

1. Tablas modificadas
- `listings`: columnas nuevas `challenge_goal` (meta de clientes que deben comprar: 3 o 5, nulo si no hay reto) y `challenge_prize` (premio descrito por el vendedor: bono en dinero o producto gratis).
2. Nuevas tablas
- `listing_challenges`: progreso real de cada reto por producto (meta, clientes que ya compraron confirmados por el vendedor, premio, si ya fue reclamado).
3. Seguridad
- RLS habilitado en `listing_challenges`; políticas TO anon, authenticated USING (true) — misma app sin inicio de sesión, datos compartidos de la demo.
- GRANT a anon + authenticated para los verbos usados.
4. Notas
- Las comisiones directas (5% o 10%) ya viven en `listings.affiliate_commission`; solo cambia que ahora el vendedor las elige en el formulario.
- El reto se valida cuando el vendedor confirma la entrega/pago: eso incrementa `buyers`.
*/

ALTER TABLE listings ADD COLUMN IF NOT EXISTS challenge_goal integer;
ALTER TABLE listings ADD COLUMN IF NOT EXISTS challenge_prize text;

CREATE TABLE IF NOT EXISTS listing_challenges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  seller_id uuid NOT NULL REFERENCES sellers(id) ON DELETE CASCADE,
  goal integer NOT NULL DEFAULT 3,
  buyers integer NOT NULL DEFAULT 0,
  prize text NOT NULL DEFAULT '',
  claimed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE listing_challenges ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE ON listing_challenges TO anon, authenticated;

DROP POLICY IF EXISTS "public_listing_challenges" ON listing_challenges;
CREATE POLICY "public_listing_challenges" ON listing_challenges FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

CREATE INDEX IF NOT EXISTS listing_challenges_listing_idx ON listing_challenges (listing_id);
CREATE INDEX IF NOT EXISTS listing_challenges_seller_idx ON listing_challenges (seller_id);
