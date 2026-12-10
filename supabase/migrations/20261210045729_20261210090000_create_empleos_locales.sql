/*
# Crear módulo de Empleos Locales

1. Nuevas tablas
- `ofertas_empleo`: vacantes publicadas por negocios o usuarios registrados. Incluye cargo, categoría, localidad, alcance, horario, pago, requisitos, descripción y WhatsApp de contacto.
- `perfiles_empleo`: fichas públicas de talento local. Incluye nombre, oficio, experiencia, disponibilidad, teléfono, localidad y alcance.
- `postulaciones_empleo`: registro privado de postulaciones hechas por usuarios autenticados a una oferta, evitando duplicados y permitiendo que el postulante o el dueño de la oferta consulte el estado.

2. Datos de ejemplo
- Se incluyen tres ofertas y tres perfiles laborales en español para San Sebastián, San Juan, Maracay y alcance nacional.
- Los ejemplos no pertenecen a cuentas reales y tienen los campos de propietario vacíos para permanecer visibles sin registro.

3. Seguridad y acceso
- Las dos tablas de publicaciones tienen lectura pública para que cualquier visitante pueda explorar empleos sin iniciar sesión.
- Crear, editar y eliminar publicaciones requiere una cuenta autenticada y queda limitado al propietario de cada publicación.
- Las postulaciones solo pueden crearse y administrarse por usuarios autenticados; el dueño de una oferta puede consultar las postulaciones recibidas.
- Se habilita RLS y se conceden únicamente los permisos necesarios a cada rol.

4. Integridad
- Las publicaciones aceptan solo categorías y alcances definidos por el módulo.
- Las postulaciones tienen una restricción única por oferta y usuario para evitar registros repetidos.
*/

CREATE TABLE IF NOT EXISTS public.ofertas_empleo (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  creador_id uuid REFERENCES auth.users(id) ON DELETE SET NULL DEFAULT auth.uid(),
  cargo text NOT NULL,
  categoria text NOT NULL CHECK (categoria IN ('Comida rápida', 'Ventas', 'Motorizado', 'Mecánica', 'Belleza', 'Atención al cliente', 'Oficios varios')),
  localidad text NOT NULL,
  alcance text NOT NULL DEFAULT 'local' CHECK (alcance IN ('local', 'nacional')),
  horario text NOT NULL,
  pago text NOT NULL,
  requisitos text NOT NULL,
  descripcion text,
  contacto_whatsapp text,
  creado_en timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.perfiles_empleo (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id uuid REFERENCES auth.users(id) ON DELETE SET NULL DEFAULT auth.uid(),
  nombre text NOT NULL,
  oficio text NOT NULL,
  experiencia text NOT NULL,
  disponibilidad text NOT NULL,
  telefono text NOT NULL,
  localidad text NOT NULL,
  alcance text NOT NULL DEFAULT 'local' CHECK (alcance IN ('local', 'nacional')),
  creado_en timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.postulaciones_empleo (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  oferta_id uuid NOT NULL REFERENCES public.ofertas_empleo(id) ON DELETE CASCADE,
  postulante_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  mensaje text,
  estado text NOT NULL DEFAULT 'nueva' CHECK (estado IN ('nueva', 'revisada', 'contactada', 'cerrada')),
  creado_en timestamptz NOT NULL DEFAULT now(),
  UNIQUE (oferta_id, postulante_id)
);

CREATE INDEX IF NOT EXISTS ofertas_empleo_localidad_idx ON public.ofertas_empleo (localidad, alcance);
CREATE INDEX IF NOT EXISTS perfiles_empleo_localidad_idx ON public.perfiles_empleo (localidad, alcance);
CREATE INDEX IF NOT EXISTS postulaciones_empleo_oferta_idx ON public.postulaciones_empleo (oferta_id);

ALTER TABLE public.ofertas_empleo ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.perfiles_empleo ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.postulaciones_empleo ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.ofertas_empleo TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.ofertas_empleo TO authenticated;
GRANT SELECT ON public.perfiles_empleo TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.perfiles_empleo TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.postulaciones_empleo TO authenticated;

DROP POLICY IF EXISTS "Lectura pública de ofertas de empleo" ON public.ofertas_empleo;
CREATE POLICY "Lectura pública de ofertas de empleo"
ON public.ofertas_empleo FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "Usuarios crean sus ofertas de empleo" ON public.ofertas_empleo;
CREATE POLICY "Usuarios crean sus ofertas de empleo"
ON public.ofertas_empleo FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = creador_id);

DROP POLICY IF EXISTS "Usuarios editan sus ofertas de empleo" ON public.ofertas_empleo;
CREATE POLICY "Usuarios editan sus ofertas de empleo"
ON public.ofertas_empleo FOR UPDATE
TO authenticated
USING (auth.uid() = creador_id)
WITH CHECK (auth.uid() = creador_id);

DROP POLICY IF EXISTS "Usuarios eliminan sus ofertas de empleo" ON public.ofertas_empleo;
CREATE POLICY "Usuarios eliminan sus ofertas de empleo"
ON public.ofertas_empleo FOR DELETE
TO authenticated
USING (auth.uid() = creador_id);

DROP POLICY IF EXISTS "Lectura pública de perfiles de empleo" ON public.perfiles_empleo;
CREATE POLICY "Lectura pública de perfiles de empleo"
ON public.perfiles_empleo FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "Usuarios crean sus perfiles de empleo" ON public.perfiles_empleo;
CREATE POLICY "Usuarios crean sus perfiles de empleo"
ON public.perfiles_empleo FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = usuario_id);

DROP POLICY IF EXISTS "Usuarios editan sus perfiles de empleo" ON public.perfiles_empleo;
CREATE POLICY "Usuarios editan sus perfiles de empleo"
ON public.perfiles_empleo FOR UPDATE
TO authenticated
USING (auth.uid() = usuario_id)
WITH CHECK (auth.uid() = usuario_id);

DROP POLICY IF EXISTS "Usuarios eliminan sus perfiles de empleo" ON public.perfiles_empleo;
CREATE POLICY "Usuarios eliminan sus perfiles de empleo"
ON public.perfiles_empleo FOR DELETE
TO authenticated
USING (auth.uid() = usuario_id);

DROP POLICY IF EXISTS "Usuarios consultan postulaciones relacionadas" ON public.postulaciones_empleo;
CREATE POLICY "Usuarios consultan postulaciones relacionadas"
ON public.postulaciones_empleo FOR SELECT
TO authenticated
USING (
  auth.uid() = postulante_id
  OR EXISTS (
    SELECT 1
    FROM public.ofertas_empleo
    WHERE ofertas_empleo.id = postulaciones_empleo.oferta_id
      AND ofertas_empleo.creador_id = auth.uid()
  )
);

DROP POLICY IF EXISTS "Usuarios crean sus postulaciones" ON public.postulaciones_empleo;
CREATE POLICY "Usuarios crean sus postulaciones"
ON public.postulaciones_empleo FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = postulante_id);

DROP POLICY IF EXISTS "Usuarios actualizan sus postulaciones" ON public.postulaciones_empleo;
CREATE POLICY "Usuarios actualizan sus postulaciones"
ON public.postulaciones_empleo FOR UPDATE
TO authenticated
USING (auth.uid() = postulante_id)
WITH CHECK (auth.uid() = postulante_id);

DROP POLICY IF EXISTS "Usuarios eliminan sus postulaciones" ON public.postulaciones_empleo;
CREATE POLICY "Usuarios eliminan sus postulaciones"
ON public.postulaciones_empleo FOR DELETE
TO authenticated
USING (auth.uid() = postulante_id);

INSERT INTO public.ofertas_empleo (id, cargo, categoria, localidad, alcance, horario, pago, requisitos, descripcion, contacto_whatsapp)
VALUES
  ('e1000001-0000-0000-0000-000000000001', 'Ayudante de cocina', 'Comida rápida', 'San Sebastián', 'local', 'Lunes a sábado, 10:00 a.m. a 6:00 p.m.', 'Bs. 180 por día + almuerzo', 'Experiencia básica en cocina, responsabilidad y disponibilidad inmediata.', 'Apoyo en preparación de hamburguesas, empanadas y atención del mostrador.', '0412-555-0101'),
  ('e1000001-0000-0000-0000-000000000002', 'Motorizado para entregas', 'Motorizado', 'San Juan', 'local', 'Turno flexible, principalmente tardes y noches', 'Bs. 250 por jornada + propinas', 'Moto propia, teléfono con WhatsApp y documentos al día.', 'Entregas de comida y compras dentro de San Juan.', '0414-555-0202'),
  ('e1000001-0000-0000-0000-000000000003', 'Estilista integral', 'Belleza', 'Maracay', 'nacional', 'Por citas, de martes a domingo', 'Comisión por servicio desde 40%', 'Experiencia en corte, color y tratamientos; excelente atención al cliente.', 'Salón en crecimiento busca sumar talento con cartera o ganas de crecer.', '0424-555-0303')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.perfiles_empleo (id, nombre, oficio, experiencia, disponibilidad, telefono, localidad, alcance)
VALUES
  ('e2000001-0000-0000-0000-000000000001', 'Carla Méndez', 'Vendedora y atención al cliente', '4 años en tiendas, caja y ventas por WhatsApp.', 'Tiempo completo entre semana', '0412-555-1101', 'San Sebastián', 'local'),
  ('e2000001-0000-0000-0000-000000000002', 'Luis Rodríguez', 'Mecánico de motos', '6 años realizando mantenimiento, frenos y carburación.', 'Disponible por turnos y fines de semana', '0414-555-2202', 'San Juan', 'local'),
  ('e2000001-0000-0000-0000-000000000003', 'Daniela Torres', 'Diseñadora y community manager', '3 años creando contenido, catálogos y campañas para comercios.', 'Remoto o presencial, horario flexible', '0424-555-3303', 'Maracay', 'nacional')
ON CONFLICT (id) DO NOTHING;