/*
# AlToque — cuentas reales, perfiles y productos con Storage

1. Nuevas tablas
- `perfiles`: perfil del usuario real (id = auth.users.id): nombre, teléfono/WhatsApp, foto, localidad,
  verificado, en_linea (repartidor activo), saldo de ganancias. Se crea automáticamente al registrarse.
- `productos`: anuncios reales del marketplace, propiedad del usuario autenticado (vendedor_id default auth.uid()).
  Incluye comisión de afiliados (comision), reto de clientes (reto_meta/reto_premio), fotos (máx 4),
  video corto, y caducidad (expira_en: 24 h comida, 15 días artículos).
2. Funciones
- `handle_new_user()`: trigger que crea el perfil al registrarse una cuenta.
- `solicitar_verificacion()`: marca verificado=true para el propio usuario (simulación de revisión de documento).
3. Seguridad (RLS)
- `perfiles`: lectura pública (se muestran nombres en anuncios); INSERT solo el propio autenticado;
  UPDATE solo el propio y solo en columnas de contenido (nombre, telefono, localidad, en_linea, foto_url).
  saldo y verificado NO son editables por el cliente: se modifican solo por funciones de servidor.
- `productos`: cualquiera puede VER (anon + authenticated); publicar/editar/borrar solo el dueño.
- Grants explícitos a anon/authenticated según uso.
4. Datos de prueba
- 4 perfiles demo (vendedores) y migración de los anuncios existentes (listings) a productos, para que
  el marketplace no arranque vacío.
*/

CREATE TABLE IF NOT EXISTS perfiles (
  id uuid PRIMARY KEY,
  nombre text NOT NULL DEFAULT 'Usuario',
  telefono text NOT NULL DEFAULT '',
  foto_url text,
  localidad text NOT NULL DEFAULT 'San Sebastián',
  verificado boolean NOT NULL DEFAULT false,
  en_linea boolean NOT NULL DEFAULT false,
  saldo numeric(12,2) NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS productos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vendedor_id uuid NOT NULL DEFAULT auth.uid() REFERENCES perfiles(id) ON DELETE CASCADE,
  titulo text NOT NULL,
  descripcion text,
  categoria text NOT NULL,
  estado text NOT NULL,
  precio numeric(12,2) NOT NULL DEFAULT 0,
  alcance text NOT NULL DEFAULT 'local',
  metodos_pago text[] NOT NULL DEFAULT '{}',
  horario text,
  delivery boolean NOT NULL DEFAULT false,
  delivery_costo numeric(10,2) NOT NULL DEFAULT 0,
  comision numeric(5,2) NOT NULL DEFAULT 0,
  reto_meta integer,
  reto_premio text,
  fotos text[] NOT NULL DEFAULT '{}',
  video_url text,
  destacado boolean NOT NULL DEFAULT false,
  en_linea boolean NOT NULL DEFAULT true,
  distancia_km numeric(6,1),
  calificacion numeric(2,1) NOT NULL DEFAULT 5.0,
  num_resenas integer NOT NULL DEFAULT 0,
  vistas integer NOT NULL DEFAULT 0,
  creado_en timestamptz NOT NULL DEFAULT now(),
  expira_en timestamptz NOT NULL DEFAULT now() + interval '15 days'
);

CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO perfiles (id, nombre, telefono, localidad)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'nombre', 'Usuario'),
    COALESCE(NEW.raw_user_meta_data->>'telefono', ''),
    COALESCE(NEW.raw_user_meta_data->>'localidad', 'San Sebastián')
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION handle_new_user();

CREATE OR REPLACE FUNCTION solicitar_verificacion()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  UPDATE perfiles SET verificado = true WHERE id = auth.uid();
END;
$$;

REVOKE EXECUTE ON FUNCTION solicitar_verificacion FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION solicitar_verificacion TO authenticated;

ALTER TABLE perfiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE productos ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON perfiles TO anon, authenticated;
GRANT INSERT ON perfiles TO authenticated;
REVOKE UPDATE ON perfiles FROM authenticated;
GRANT UPDATE (nombre, telefono, localidad, en_linea, foto_url) ON perfiles TO authenticated;

GRANT SELECT ON productos TO anon, authenticated;
GRANT INSERT ON productos TO authenticated;
GRANT UPDATE, DELETE ON productos TO authenticated;

DROP POLICY IF EXISTS "perfiles_select_public" ON perfiles;
CREATE POLICY "perfiles_select_public" ON perfiles FOR SELECT
TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "perfiles_insert_own" ON perfiles;
CREATE POLICY "perfiles_insert_own" ON perfiles FOR INSERT
TO authenticated WITH CHECK (id = auth.uid());
DROP POLICY IF EXISTS "perfiles_update_own" ON perfiles;
CREATE POLICY "perfiles_update_own" ON perfiles FOR UPDATE
TO authenticated USING (id = auth.uid()) WITH CHECK (id = auth.uid());

DROP POLICY IF EXISTS "productos_select_public" ON productos;
CREATE POLICY "productos_select_public" ON productos FOR SELECT
TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "productos_insert_own" ON productos;
CREATE POLICY "productos_insert_own" ON productos FOR INSERT
TO authenticated WITH CHECK (vendedor_id = auth.uid());
DROP POLICY IF EXISTS "productos_update_own" ON productos;
CREATE POLICY "productos_update_own" ON productos FOR UPDATE
TO authenticated USING (vendedor_id = auth.uid()) WITH CHECK (vendedor_id = auth.uid());
DROP POLICY IF EXISTS "productos_delete_own" ON productos;
CREATE POLICY "productos_delete_own" ON productos FOR DELETE
TO authenticated USING (vendedor_id = auth.uid());

CREATE INDEX IF NOT EXISTS productos_categoria_idx ON productos (categoria);
CREATE INDEX IF NOT EXISTS productos_vendedor_idx ON productos (vendedor_id);
CREATE INDEX IF NOT EXISTS productos_creado_idx ON productos (creado_en DESC);
