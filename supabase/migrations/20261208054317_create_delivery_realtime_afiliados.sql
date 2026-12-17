/*
# AlToque — delivery en tiempo real, afiliaciones, ventas confirmadas y storage

1. Nuevas tablas
- `solicitudes_delivery`: pedidos de repartidor para un producto (comprador, producto, retiro, entrega,
  distancia, tarifa). Estados: pendiente → captada → entregada / cancelada. `captada_por` guarda al
  repartidor que la tomó.
- `afiliaciones`: usuario se afilia a un producto con comisión y recibe un código único de enlace.
- `ventas_confirmadas`: cuando el vendedor confirma entrega/pago, se acredita comisión al afiliado
  (si la venta vino de su enlace) y suma +1 al reto del producto.
- `retos_progreso`: una fila por (producto, afiliado) con clientes confirmados hacia la meta 3/5.
2. Funciones (SECURITY DEFINER, autorización dentro de la función)
- `captar_delivery(p_id)`: ATÓMICA — el primer repartidor que la reclama gana; los demás reciben error
  "ya captada". Solo usuarios en_linea pueden captar.
- `confirmar_venta(p_producto, p_afiliado)`: solo el VENDEDOR del producto puede confirmar; acredita
  comisión al saldo del afiliado (escalado al precio real), suma +1 a retos_progreso y registra la venta.
- `solicitar_verificacion()`: ya existía.
3. Storage
- Bucket público `producto-media` para fotos y videos de productos; escritura solo en la carpeta del
  propio usuario (uid/...), límite implícito a imágenes/video por las reglas de la app.
4. Seguridad (RLS)
- solicitudes_delivery: cualquiera autenticado puede verlas y crearlas; solo el repartidor que captó
  (o el creador) puede actualizar; captura real vía función atómica.
- afiliaciones: se ve la propia + catálogo público de productos con comisión; solo dueño.
- ventas_confirmadas / retos_progreso: lectura pública (para mostrar progreso), escritura solo vía función.
- Grants explícitos.
*/

CREATE TABLE IF NOT EXISTS solicitudes_delivery (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  producto_id uuid REFERENCES productos(id) ON DELETE SET NULL,
  comprador_id uuid NOT NULL REFERENCES perfiles(id) ON DELETE CASCADE,
  vendedor_id uuid NOT NULL REFERENCES perfiles(id) ON DELETE CASCADE,
  titulo text NOT NULL,
  retiro text NOT NULL,
  entrega text NOT NULL,
  distancia_km numeric(5,1) NOT NULL DEFAULT 1.0,
  tarifa numeric(10,2) NOT NULL DEFAULT 0,
  estado text NOT NULL DEFAULT 'pendiente' CHECK (estado IN ('pendiente','captada','entregada','cancelada')),
  captada_por uuid REFERENCES perfiles(id) ON DELETE SET NULL,
  localidad text NOT NULL DEFAULT 'San Sebastián',
  creado_en timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS afiliaciones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id uuid NOT NULL DEFAULT auth.uid() REFERENCES perfiles(id) ON DELETE CASCADE,
  producto_id uuid NOT NULL REFERENCES productos(id) ON DELETE CASCADE,
  codigo text NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(6), 'hex'),
  creado_en timestamptz NOT NULL DEFAULT now(),
  UNIQUE (usuario_id, producto_id)
);

CREATE TABLE IF NOT EXISTS ventas_confirmadas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  producto_id uuid NOT NULL REFERENCES productos(id) ON DELETE CASCADE,
  vendedor_id uuid NOT NULL REFERENCES perfiles(id) ON DELETE CASCADE,
  afiliado_id uuid REFERENCES perfiles(id) ON DELETE SET NULL,
  monto numeric(12,2) NOT NULL DEFAULT 0,
  comision numeric(10,2) NOT NULL DEFAULT 0,
  creado_en timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS retos_progreso (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  producto_id uuid NOT NULL REFERENCES productos(id) ON DELETE CASCADE,
  afiliado_id uuid NOT NULL REFERENCES perfiles(id) ON DELETE CASCADE,
  meta integer NOT NULL DEFAULT 3,
  clientes integer NOT NULL DEFAULT 0,
  premio text NOT NULL DEFAULT '',
  reclamado boolean NOT NULL DEFAULT false,
  UNIQUE (producto_id, afiliado_id)
);

CREATE OR REPLACE FUNCTION captar_delivery(p_id uuid)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_id uuid;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Debes iniciar sesión';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM perfiles WHERE id = auth.uid() AND en_linea = true) THEN
    RAISE EXCEPTION 'Activa tu modo repartidor primero';
  END IF;

  UPDATE solicitudes_delivery
  SET estado = 'captada', captada_por = auth.uid()
  WHERE id = p_id AND estado = 'pendiente'
  RETURNING id INTO v_id;

  IF v_id IS NULL THEN
    RAISE EXCEPTION 'Esta carrera ya fue captada por otro repartidor';
  END IF;

  RETURN v_id;
END;
$$;

CREATE OR REPLACE FUNCTION confirmar_venta(p_producto uuid, p_afiliado uuid DEFAULT NULL)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_producto productos;
  v_comision numeric(10,2) := 0;
  v_afiliado uuid := p_afiliado;
BEGIN
  SELECT * INTO v_producto FROM productos WHERE id = p_producto;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Producto no encontrado';
  END IF;

  IF v_producto.vendedor_id <> auth.uid() THEN
    RAISE EXCEPTION 'Solo el vendedor puede confirmar la venta';
  END IF;

  IF v_afiliado IS NULL OR v_afiliado = v_producto.vendedor_id THEN
    v_afiliado := NULL;
  END IF;

  IF v_afiliado IS NOT NULL AND v_producto.comision > 0 THEN
    v_comision := round(v_producto.precio * v_producto.comision / 100, 2);
    UPDATE perfiles SET saldo = saldo + v_comision WHERE id = v_afiliado;
  END IF;

  INSERT INTO ventas_confirmadas (producto_id, vendedor_id, afiliado_id, monto, comision)
  VALUES (p_producto, auth.uid(), v_afiliado, v_producto.precio, v_comision);

  IF v_afiliado IS NOT NULL AND v_producto.reto_meta IS NOT NULL THEN
    INSERT INTO retos_progreso (producto_id, afiliado_id, meta, clientes, premio)
    VALUES (p_producto, v_afiliado, v_producto.reto_meta, 1, COALESCE(v_producto.reto_premio, ''))
    ON CONFLICT (producto_id, afiliado_id)
    DO UPDATE SET clientes = retos_progreso.clientes + 1;
  END IF;
END;
$$;

REVOKE EXECUTE ON FUNCTION captar_delivery FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION captar_delivery TO authenticated;
REVOKE EXECUTE ON FUNCTION confirmar_venta FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION confirmar_venta TO authenticated;

ALTER TABLE solicitudes_delivery ENABLE ROW LEVEL SECURITY;
ALTER TABLE afiliaciones ENABLE ROW LEVEL SECURITY;
ALTER TABLE ventas_confirmadas ENABLE ROW LEVEL SECURITY;
ALTER TABLE retos_progreso ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT ON solicitudes_delivery TO authenticated;
GRANT SELECT ON solicitudes_delivery TO anon;
GRANT UPDATE ON solicitudes_delivery TO authenticated;
GRANT SELECT, INSERT ON afiliaciones TO authenticated;
GRANT SELECT ON ventas_confirmadas TO anon, authenticated;
GRANT SELECT ON retos_progreso TO anon, authenticated;

DROP POLICY IF EXISTS "sd_select" ON solicitudes_delivery;
CREATE POLICY "sd_select" ON solicitudes_delivery FOR SELECT
TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "sd_insert" ON solicitudes_delivery;
CREATE POLICY "sd_insert" ON solicitudes_delivery FOR INSERT
TO authenticated
WITH CHECK (
  comprador_id = auth.uid()
  AND vendedor_id = (SELECT vendedor_id FROM productos WHERE id = producto_id)
);
DROP POLICY IF EXISTS "sd_update" ON solicitudes_delivery;
CREATE POLICY "sd_update" ON solicitudes_delivery FOR UPDATE
TO authenticated
USING (captada_por = auth.uid() OR comprador_id = auth.uid() OR vendedor_id = auth.uid())
WITH CHECK (captada_por = auth.uid() OR comprador_id = auth.uid() OR vendedor_id = auth.uid());

DROP POLICY IF EXISTS "af_select_own_or_public" ON afiliaciones;
CREATE POLICY "af_select_own_or_public" ON afiliaciones FOR SELECT
TO authenticated
USING (usuario_id = auth.uid() OR EXISTS (
  SELECT 1 FROM productos p WHERE p.id = producto_id AND p.comision > 0
));
DROP POLICY IF EXISTS "af_insert_own" ON afiliaciones;
CREATE POLICY "af_insert_own" ON afiliaciones FOR INSERT
TO authenticated
WITH CHECK (
  usuario_id = auth.uid()
  AND usuario_id <> (SELECT vendedor_id FROM productos WHERE id = producto_id)
);

DROP POLICY IF EXISTS "vc_select_public" ON ventas_confirmadas;
CREATE POLICY "vc_select_public" ON ventas_confirmadas FOR SELECT
TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "rp_select_public" ON retos_progreso;
CREATE POLICY "rp_select_public" ON retos_progreso FOR SELECT
TO anon, authenticated USING (true);

CREATE INDEX IF NOT EXISTS sd_estado_idx ON solicitudes_delivery (estado, localidad);
CREATE INDEX IF NOT EXISTS af_producto_idx ON afiliaciones (producto_id);
CREATE INDEX IF NOT EXISTS af_usuario_idx ON afiliaciones (usuario_id);
CREATE INDEX IF NOT EXISTS vc_producto_idx ON ventas_confirmadas (producto_id);
CREATE INDEX IF NOT EXISTS rp_producto_idx ON retos_progreso (producto_id);

INSERT INTO storage.buckets (id, name, public) VALUES ('producto-media', 'producto-media', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "media_public_read" ON storage.objects;
CREATE POLICY "media_public_read" ON storage.objects FOR SELECT
TO anon, authenticated USING (bucket_id = 'producto-media');
DROP POLICY IF EXISTS "media_user_upload" ON storage.objects;
CREATE POLICY "media_user_upload" ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'producto-media' AND (storage.foldername(name))[1] = auth.uid()::text);
DROP POLICY IF EXISTS "media_user_delete" ON storage.objects;
CREATE POLICY "media_user_delete" ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'producto-media' AND (storage.foldername(name))[1] = auth.uid()::text);
