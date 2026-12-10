/*
# Comisión flexible y modalidades de delivery en productos

1. Nuevas columnas en `productos`
- `comision_tipo`: distingue una comisión porcentual de un bono fijo en bolívares.
- `comision_valor`: guarda el número escrito por el vendedor, como 15 (%) o 100 (Bs).
- `tipo_delivery`: identifica `sin_delivery`, `propio` o `externo_tuzona`.

2. Compatibilidad
- Los productos antiguos conservan su comisión porcentual existente.
- Los productos antiguos con `delivery = true` se interpretan como `propio`.
- Los productos antiguos con `delivery = false` conservan el flujo anterior de repartidor externo TuZona.
- `comision` y `delivery` se mantienen para no romper pantallas ni datos existentes.

3. Liquidación
- `confirmar_venta` ahora calcula correctamente el saldo del afiliado: porcentaje sobre el precio o bono fijo en bolívares.
- La lectura de afiliaciones considera ambas modalidades de comisión.

4. Integridad
- Se aceptan únicamente los tipos definidos para comisión y delivery.
- Los valores de comisión no pueden ser negativos.
- No se eliminan ni cambian columnas existentes.
*/

ALTER TABLE public.productos
  ADD COLUMN IF NOT EXISTS comision_tipo text,
  ADD COLUMN IF NOT EXISTS comision_valor numeric(12,2),
  ADD COLUMN IF NOT EXISTS tipo_delivery text;

UPDATE public.productos
SET
  comision_tipo = COALESCE(comision_tipo, 'porcentaje'),
  comision_valor = COALESCE(comision_valor, comision),
  tipo_delivery = COALESCE(tipo_delivery, CASE WHEN delivery THEN 'propio' ELSE 'externo_tuzona' END)
WHERE comision_tipo IS NULL OR comision_valor IS NULL OR tipo_delivery IS NULL;

ALTER TABLE public.productos
  ALTER COLUMN comision_tipo SET DEFAULT 'porcentaje',
  ALTER COLUMN comision_tipo SET NOT NULL,
  ALTER COLUMN comision_valor SET DEFAULT 0,
  ALTER COLUMN comision_valor SET NOT NULL,
  ALTER COLUMN tipo_delivery SET DEFAULT 'sin_delivery',
  ALTER COLUMN tipo_delivery SET NOT NULL;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'productos_comision_tipo_check') THEN
    ALTER TABLE public.productos
      ADD CONSTRAINT productos_comision_tipo_check CHECK (comision_tipo IN ('porcentaje', 'bono'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'productos_comision_valor_check') THEN
    ALTER TABLE public.productos
      ADD CONSTRAINT productos_comision_valor_check CHECK (comision_valor >= 0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'productos_tipo_delivery_check') THEN
    ALTER TABLE public.productos
      ADD CONSTRAINT productos_tipo_delivery_check CHECK (tipo_delivery IN ('sin_delivery', 'propio', 'externo_tuzona'));
  END IF;
END $$;

CREATE OR REPLACE FUNCTION public.confirmar_venta(p_producto uuid, p_afiliado uuid DEFAULT NULL)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_producto productos;
  v_comision numeric(10,2) := 0;
  v_afiliado uuid := p_afiliado;
  v_valor_comision numeric(12,2) := 0;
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

  v_valor_comision := COALESCE(NULLIF(v_producto.comision_valor, 0), v_producto.comision, 0);

  IF v_afiliado IS NOT NULL AND v_valor_comision > 0 THEN
    IF COALESCE(v_producto.comision_tipo, 'porcentaje') = 'bono' THEN
      v_comision := round(v_valor_comision, 2);
    ELSE
      v_comision := round(v_producto.precio * v_valor_comision / 100, 2);
    END IF;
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

REVOKE EXECUTE ON FUNCTION public.confirmar_venta(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.confirmar_venta(uuid, uuid) TO authenticated;

DROP POLICY IF EXISTS "af_select_own_or_public" ON public.afiliaciones;
CREATE POLICY "af_select_own_or_public" ON public.afiliaciones FOR SELECT
TO authenticated
USING (
  usuario_id = auth.uid()
  OR EXISTS (
    SELECT 1
    FROM public.productos p
    WHERE p.id = producto_id
      AND COALESCE(NULLIF(p.comision_valor, 0), p.comision, 0) > 0
  )
);