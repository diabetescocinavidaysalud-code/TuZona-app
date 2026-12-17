/*
# Bloque 3: Pagos en $ y Bs, datos bancarios del vendedor, chat real,
# sincronía vendedor-comprador-mototaxi y notificaciones

1. Plain-English summary
- Sellers can now set prices in dollars ($) or bolívares (Bs) per listing, save their
  payment details (bank, ID, payment-mobile phone, Zelle email, Binance ID) and their
  exact store/pickup address; buyers see those details with a 1-click copy button.
- Real chat: a conversation is created per product between buyer and seller, with real
  messages stored in the database.
- Delivery sync: orders (pedidos) start "En preparación" without alerting couriers.
  When the seller marks "Pedido Listo para Retirar", the buyer is notified and can then
  press "Llamar Mototaxi TuZona Ahora", which creates the real courier request visible
  to connected mototaxis.
- Notification bell: a `notificaciones` table records new purchases, new questions,
  new messages, "order ready", "courier on the way" and affiliate commission wins.

2. Modified tables
- `perfiles`: new seller payment/address columns: banco, cedula_rif, telefono_pago_movil,
  zelle_email, binance_id, direccion_tienda (all text, nullable, user-editable).
- `productos`: new `moneda` text NOT NULL DEFAULT 'Bs' with CHECK in ('Bs', '$').

3. New tables
- `conversaciones`: one row per (producto, comprador); holds vendedor, ultimo_mensaje.
- `mensajes_chat`: messages of a conversation (autor_id, texto).
- `pedidos`: orders with modalidad ('retiro_tienda' | 'mototaxi_tuzona') and estado
  ('en_preparacion' → 'listo_para_retirar' → 'mototaxi_solicitado' → 'en_camino' →
  'entregado'; also 'cancelado'). comprador_id nullable: guests can order.
- `notificaciones`: usuario_id, tipo, titulo, cuerpo, leida, referencia_id.

4. Functions & triggers (SECURITY DEFINER; targets always derived from DB data)
- `notificar_nuevo_mensaje`: on mensajes_chat insert → updates conversation's
  ultimo_mensaje and notifies the other participant.
- `notificar_nuevo_pedido`: on pedidos insert → notifies the seller.
- `notificar_estado_pedido`: on pedidos update → 'listo_para_retirar' notifies buyer.
- `notificar_venta_afiliada`: on ventas_confirmadas insert → notifies the affiliate
  with the earned commission.
- `notificar_pregunta`: on comentarios_producto insert → notifies the seller.
- `notificar_mototaxi_en_camino`: on solicitudes_delivery 'captada' → notifies buyer.

5. Security
- RLS enabled on all new tables with participant-scoped policies.
- `notificaciones`: read/update-own only, NO insert grant — created only by triggers.
- `pedidos`: anon can insert guest orders (column-restricted); participants read/update.
- Chat: only participants read; only the author writes their own messages.

6. Important notes
- Realtime on pedidos, notificaciones, conversaciones, mensajes_chat.
- Nothing destructive: no columns dropped or renamed.
*/

-- ───────────────────────── 1) perfiles: datos de cobro y dirección de tienda
ALTER TABLE perfiles
  ADD COLUMN IF NOT EXISTS banco text,
  ADD COLUMN IF NOT EXISTS cedula_rif text,
  ADD COLUMN IF NOT EXISTS telefono_pago_movil text,
  ADD COLUMN IF NOT EXISTS zelle_email text,
  ADD COLUMN IF NOT EXISTS binance_id text,
  ADD COLUMN IF NOT EXISTS direccion_tienda text;

GRANT SELECT (banco, cedula_rif, telefono_pago_movil, zelle_email, binance_id, direccion_tienda) ON perfiles TO anon, authenticated;
GRANT INSERT (banco, cedula_rif, telefono_pago_movil, zelle_email, binance_id, direccion_tienda) ON perfiles TO authenticated;
GRANT UPDATE (banco, cedula_rif, telefono_pago_movil, zelle_email, binance_id, direccion_tienda) ON perfiles TO authenticated;

-- ───────────────────────── 2) productos: moneda
ALTER TABLE productos
  ADD COLUMN IF NOT EXISTS moneda text NOT NULL DEFAULT 'Bs'
  CONSTRAINT productos_moneda_check CHECK (moneda IN ('Bs', '$'));
GRANT UPDATE (moneda) ON productos TO authenticated;

-- ───────────────────────── 3) chat real
CREATE TABLE IF NOT EXISTS conversaciones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  producto_id uuid NOT NULL REFERENCES productos(id) ON DELETE CASCADE,
  comprador_id uuid NOT NULL DEFAULT auth.uid() REFERENCES perfiles(id) ON DELETE CASCADE,
  vendedor_id uuid NOT NULL REFERENCES perfiles(id) ON DELETE CASCADE,
  ultimo_mensaje text NOT NULL DEFAULT '',
  ultimo_mensaje_en timestamptz NOT NULL DEFAULT now(),
  creado_en timestamptz NOT NULL DEFAULT now(),
  UNIQUE (producto_id, comprador_id)
);

CREATE TABLE IF NOT EXISTS mensajes_chat (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversacion_id uuid NOT NULL REFERENCES conversaciones(id) ON DELETE CASCADE,
  autor_id uuid NOT NULL DEFAULT auth.uid() REFERENCES perfiles(id) ON DELETE CASCADE,
  texto text NOT NULL,
  creado_en timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS mensajes_chat_conversacion_idx ON mensajes_chat (conversacion_id, creado_en);

ALTER TABLE conversaciones ENABLE ROW LEVEL SECURITY;
ALTER TABLE mensajes_chat ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "conversaciones_select_participants" ON conversaciones;
CREATE POLICY "conversaciones_select_participants" ON conversaciones FOR SELECT
TO authenticated
USING (comprador_id = auth.uid() OR vendedor_id = auth.uid());

DROP POLICY IF EXISTS "conversaciones_insert_own" ON conversaciones;
CREATE POLICY "conversaciones_insert_own" ON conversaciones FOR INSERT
TO authenticated
WITH CHECK (comprador_id = auth.uid());

DROP POLICY IF EXISTS "mensajes_chat_select_participants" ON mensajes_chat;
CREATE POLICY "mensajes_chat_select_participants" ON mensajes_chat FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM conversaciones c
    WHERE c.id = conversacion_id AND (c.comprador_id = auth.uid() OR c.vendedor_id = auth.uid())
  )
);

DROP POLICY IF EXISTS "mensajes_chat_insert_participant" ON mensajes_chat;
CREATE POLICY "mensajes_chat_insert_participant" ON mensajes_chat FOR INSERT
TO authenticated
WITH CHECK (
  autor_id = auth.uid()
  AND EXISTS (
    SELECT 1 FROM conversaciones c
    WHERE c.id = conversacion_id AND (c.comprador_id = auth.uid() OR c.vendedor_id = auth.uid())
  )
);

GRANT SELECT, INSERT ON conversaciones TO authenticated;
GRANT SELECT, INSERT ON mensajes_chat TO authenticated;

-- ───────────────────────── 4) pedidos (flujo de compra sincronizado)
CREATE TABLE IF NOT EXISTS pedidos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  producto_id uuid NOT NULL REFERENCES productos(id) ON DELETE CASCADE,
  comprador_id uuid DEFAULT auth.uid() REFERENCES perfiles(id) ON DELETE CASCADE,
  nombre text NOT NULL,
  whatsapp text NOT NULL,
  direccion_entrega text,
  modalidad text NOT NULL CHECK (modalidad IN ('retiro_tienda', 'mototaxi_tuzona')),
  estado text NOT NULL DEFAULT 'en_preparacion'
    CHECK (estado IN ('en_preparacion', 'listo_para_retirar', 'mototaxi_solicitado', 'en_camino', 'entregado', 'cancelado')),
  tarifa numeric NOT NULL DEFAULT 0,
  total numeric NOT NULL DEFAULT 0,
  moneda text NOT NULL DEFAULT 'Bs',
  tienda_direccion text,
  listo_en timestamptz,
  creado_en timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS pedidos_producto_idx ON pedidos (producto_id);
CREATE INDEX IF NOT EXISTS pedidos_comprador_idx ON pedidos (comprador_id);

ALTER TABLE pedidos ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "pedidos_select_participants" ON pedidos;
CREATE POLICY "pedidos_select_participants" ON pedidos FOR SELECT
TO authenticated
USING (
  comprador_id = auth.uid()
  OR EXISTS (
    SELECT 1 FROM productos p
    WHERE p.id = producto_id AND p.vendedor_id = auth.uid()
  )
);

DROP POLICY IF EXISTS "pedidos_insert_own_or_guest" ON pedidos;
CREATE POLICY "pedidos_insert_own_or_guest" ON pedidos FOR INSERT
TO anon, authenticated
WITH CHECK (comprador_id IS NOT DISTINCT FROM auth.uid());

DROP POLICY IF EXISTS "pedidos_update_participants" ON pedidos;
CREATE POLICY "pedidos_update_participants" ON pedidos FOR UPDATE
TO authenticated
USING (
  comprador_id = auth.uid()
  OR EXISTS (
    SELECT 1 FROM productos p
    WHERE p.id = producto_id AND p.vendedor_id = auth.uid()
  )
)
WITH CHECK (
  comprador_id = auth.uid()
  OR EXISTS (
    SELECT 1 FROM productos p
    WHERE p.id = producto_id AND p.vendedor_id = auth.uid()
  )
);

GRANT SELECT, INSERT, UPDATE ON pedidos TO authenticated;
GRANT INSERT (producto_id, nombre, whatsapp, direccion_entrega, modalidad) ON pedidos TO anon;

-- ───────────────────────── 5) notificaciones
CREATE TABLE IF NOT EXISTS notificaciones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id uuid NOT NULL REFERENCES perfiles(id) ON DELETE CASCADE,
  tipo text NOT NULL,
  titulo text NOT NULL,
  cuerpo text NOT NULL DEFAULT '',
  leida boolean NOT NULL DEFAULT false,
  referencia_id uuid,
  creado_en timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS notificaciones_usuario_idx ON notificaciones (usuario_id, leida, creado_en DESC);

ALTER TABLE notificaciones ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "notificaciones_select_own" ON notificaciones;
CREATE POLICY "notificaciones_select_own" ON notificaciones FOR SELECT
TO authenticated
USING (usuario_id = auth.uid());

DROP POLICY IF EXISTS "notificaciones_update_own" ON notificaciones;
CREATE POLICY "notificaciones_update_own" ON notificaciones FOR UPDATE
TO authenticated
USING (usuario_id = auth.uid())
WITH CHECK (usuario_id = auth.uid());

GRANT SELECT ON notificaciones TO authenticated;
GRANT UPDATE (leida) ON notificaciones TO authenticated;

-- ───────────────────────── 6) triggers de notificaciones
CREATE OR REPLACE FUNCTION notificar_nuevo_mensaje()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  rec record;
  destino uuid;
BEGIN
  SELECT comprador_id, vendedor_id INTO rec FROM conversaciones WHERE id = NEW.conversacion_id;
  IF NOT FOUND THEN RETURN NEW; END IF;
  destino := CASE WHEN NEW.autor_id = rec.comprador_id THEN rec.vendedor_id ELSE rec.comprador_id END;
  UPDATE conversaciones
  SET ultimo_mensaje = left(NEW.texto, 120), ultimo_mensaje_en = NEW.creado_en
  WHERE id = NEW.conversacion_id;
  INSERT INTO notificaciones (usuario_id, tipo, titulo, cuerpo, referencia_id)
  VALUES (destino, 'mensaje', 'Nuevo mensaje', left(NEW.texto, 120), NEW.conversacion_id);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notificar_nuevo_mensaje ON mensajes_chat;
CREATE TRIGGER trg_notificar_nuevo_mensaje
AFTER INSERT ON mensajes_chat
FOR EACH ROW EXECUTE FUNCTION notificar_nuevo_mensaje();

CREATE OR REPLACE FUNCTION notificar_nuevo_pedido()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_vendedor uuid;
  v_titulo text;
BEGIN
  SELECT vendedor_id, titulo INTO v_vendedor, v_titulo FROM productos WHERE id = NEW.producto_id;
  IF v_vendedor IS NULL THEN RETURN NEW; END IF;
  INSERT INTO notificaciones (usuario_id, tipo, titulo, cuerpo, referencia_id)
  VALUES (
    v_vendedor,
    'nueva_compra',
    'Nueva compra',
    NEW.nombre || ' pidió "' || v_titulo || '" (' || NEW.modalidad || ').',
    NEW.id
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notificar_nuevo_pedido ON pedidos;
CREATE TRIGGER trg_notificar_nuevo_pedido
AFTER INSERT ON pedidos
FOR EACH ROW EXECUTE FUNCTION notificar_nuevo_pedido();

CREATE OR REPLACE FUNCTION notificar_estado_pedido()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_titulo text;
BEGIN
  IF NEW.comprador_id IS NULL THEN RETURN NEW; END IF;
  IF NEW.estado = 'listo_para_retirar' AND OLD.estado <> 'listo_para_retirar' THEN
    SELECT titulo INTO v_titulo FROM productos WHERE id = NEW.producto_id;
    INSERT INTO notificaciones (usuario_id, tipo, titulo, cuerpo, referencia_id)
    VALUES (
      NEW.comprador_id,
      'pedido_listo',
      'Tu pedido está listo',
      'El vendedor preparó "' || COALESCE(v_titulo, 'tu pedido') || '". Ya puedes llamar al mototaxi o retirarlo.',
      NEW.id
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notificar_estado_pedido ON pedidos;
CREATE TRIGGER trg_notificar_estado_pedido
AFTER UPDATE OF estado ON pedidos
FOR EACH ROW EXECUTE FUNCTION notificar_estado_pedido();

CREATE OR REPLACE FUNCTION notificar_venta_afiliada()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_titulo text;
BEGIN
  IF NEW.afiliado_id IS NULL THEN RETURN NEW; END IF;
  SELECT titulo INTO v_titulo FROM productos WHERE id = NEW.producto_id;
  INSERT INTO notificaciones (usuario_id, tipo, titulo, cuerpo, referencia_id)
  VALUES (
    NEW.afiliado_id,
    'venta_afiliada',
    '¡Comisión ganada!',
    'Vendiste "' || COALESCE(v_titulo, 'un producto') || '" con tu enlace. Comisión: Bs ' || NEW.comision::text,
    NEW.id
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notificar_venta_afiliada ON ventas_confirmadas;
CREATE TRIGGER trg_notificar_venta_afiliada
AFTER INSERT ON ventas_confirmadas
FOR EACH ROW EXECUTE FUNCTION notificar_venta_afiliada();

CREATE OR REPLACE FUNCTION notificar_pregunta()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_vendedor uuid;
BEGIN
  SELECT vendedor_id INTO v_vendedor FROM productos WHERE id = NEW.producto_id;
  IF v_vendedor IS NULL OR v_vendedor = auth.uid() THEN RETURN NEW; END IF;
  INSERT INTO notificaciones (usuario_id, tipo, titulo, cuerpo, referencia_id)
  VALUES (v_vendedor, 'pregunta', 'Nueva pregunta', left(NEW.cuerpo, 120), NEW.producto_id);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notificar_pregunta ON comentarios_producto;
CREATE TRIGGER trg_notificar_pregunta
AFTER INSERT ON comentarios_producto
FOR EACH ROW EXECUTE FUNCTION notificar_pregunta();

CREATE OR REPLACE FUNCTION notificar_mototaxi_en_camino()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.estado = 'captada' AND OLD.estado <> 'captada' AND NEW.comprador_id IS NOT NULL THEN
    INSERT INTO notificaciones (usuario_id, tipo, titulo, cuerpo, referencia_id)
    VALUES (
      NEW.comprador_id,
      'mototaxi_en_camino',
      'Mototaxi en camino',
      'Un mototaxi tomó tu pedido "' || NEW.titulo || '" y va hacia la tienda.',
      NEW.id
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notificar_mototaxi_en_camino ON solicitudes_delivery;
CREATE TRIGGER trg_notificar_mototaxi_en_camino
AFTER UPDATE OF estado ON solicitudes_delivery
FOR EACH ROW EXECUTE FUNCTION notificar_mototaxi_en_camino();

REVOKE EXECUTE ON FUNCTION notificar_nuevo_mensaje() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION notificar_nuevo_pedido() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION notificar_estado_pedido() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION notificar_venta_afiliada() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION notificar_pregunta() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION notificar_mototaxi_en_camino() FROM PUBLIC, anon;

-- ───────────────────────── 7) realtime
DO $$
BEGIN
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE pedidos;
  EXCEPTION WHEN duplicate_object THEN NULL;
  END;
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE notificaciones;
  EXCEPTION WHEN duplicate_object THEN NULL;
  END;
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE conversaciones;
  EXCEPTION WHEN duplicate_object THEN NULL;
  END;
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE mensajes_chat;
  EXCEPTION WHEN duplicate_object THEN NULL;
  END;
END;
$$;