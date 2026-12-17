/*
# TuZona — comentarios, votos de confianza y pedidos sin registro

1. Nuevas tablas
- `comentarios_producto`: comentarios públicos debajo de cada publicación.
  `producto_id` referencia `productos(id)`. `autor_nombre` es el nombre que escribe el visitante
  (sin login). `cuerpo` es el texto del comentario. `creado_en` ordena los más recientes primero.
- `votos_producto`: votos de confianza 👍/👎 por publicación. `producto_id` referencia `productos(id)`;
  `voto` es +1 (manito arriba) o -1 (manito abajo). `visitante_id` es un identificador anónimo
  generado en el navegador (localStorage) para permitir un voto por visitante y producto.
  UNIQUE (producto_id, visitante_id) evita votos duplicados; si repite voto se actualiza con ON CONFLICT.
- `pedidos_sin_registro`: pedidos rápidos de compradores sin cuenta. Guarda `producto_id`,
  `nombre`, `whatsapp`, `direccion_entrega`, `nota` (opcional) y `creado_en`.
2. Seguridad (RLS)
- Las 3 tablas: habilitar RLS. Lectura pública (los comentarios y contadores de votos se muestran a
  todos). Escritura pública limitada: INSERT con `WITH CHECK (true)` porque la app funciona sin
  iniciar sesión (comentar, votar y pedir sin registro es el requisito). No hay UPDATE ni DELETE
  para clientes, así nadie puede alterar comentarios o votos ajenos. Los votos duplicados se
  manejan con la restricción UNIQUE + ON CONFLICT, no con UPDATE.
- Grants explícitos: SELECT/INSERT a anon y authenticated según uso.
3. Notas
- Sin ALTER a tablas existentes. Compatible con base nueva (migraciones previas ya crean productos).
*/

CREATE TABLE IF NOT EXISTS comentarios_producto (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  producto_id uuid NOT NULL REFERENCES productos(id) ON DELETE CASCADE,
  autor_nombre text NOT NULL DEFAULT 'Visitante',
  cuerpo text NOT NULL,
  creado_en timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS votos_producto (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  producto_id uuid NOT NULL REFERENCES productos(id) ON DELETE CASCADE,
  visitante_id text NOT NULL,
  voto integer NOT NULL CHECK (voto IN (1, -1)),
  creado_en timestamptz NOT NULL DEFAULT now(),
  UNIQUE (producto_id, visitante_id)
);

CREATE TABLE IF NOT EXISTS pedidos_sin_registro (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  producto_id uuid NOT NULL REFERENCES productos(id) ON DELETE CASCADE,
  nombre text NOT NULL,
  whatsapp text NOT NULL,
  direccion_entrega text NOT NULL,
  nota text,
  creado_en timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE comentarios_producto ENABLE ROW LEVEL SECURITY;
ALTER TABLE votos_producto ENABLE ROW LEVEL SECURITY;
ALTER TABLE pedidos_sin_registro ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT ON comentarios_producto TO anon, authenticated;
GRANT SELECT, INSERT ON votos_producto TO anon, authenticated;
GRANT SELECT, INSERT ON pedidos_sin_registro TO anon, authenticated;

DROP POLICY IF EXISTS "cp_select_public" ON comentarios_producto;
CREATE POLICY "cp_select_public" ON comentarios_producto FOR SELECT
TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "cp_insert_public" ON comentarios_producto;
CREATE POLICY "cp_insert_public" ON comentarios_producto FOR INSERT
TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "vp_select_public" ON votos_producto;
CREATE POLICY "vp_select_public" ON votos_producto FOR SELECT
TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "vp_insert_public" ON votos_producto;
CREATE POLICY "vp_insert_public" ON votos_producto FOR INSERT
TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "psr_select_public" ON pedidos_sin_registro;
CREATE POLICY "psr_select_public" ON pedidos_sin_registro FOR SELECT
TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "psr_insert_public" ON pedidos_sin_registro;
CREATE POLICY "psr_insert_public" ON pedidos_sin_registro FOR INSERT
TO anon, authenticated WITH CHECK (true);

CREATE INDEX IF NOT EXISTS cp_producto_idx ON comentarios_producto (producto_id, creado_en DESC);
CREATE INDEX IF NOT EXISTS vp_producto_idx ON votos_producto (producto_id);
