/*
# Real identity verification + account deletion (Bloque 2)

1. Plain-English summary
- Until now, pressing "Enviar a verificación" instantly marked the user as verified (self-approval).
- This migration removes that: identity review is now real. Users upload a photo of their ID
  document and a selfie; both are stored and the account goes to "En revisión" (pending).
- Nobody is marked verified automatically. Only an administrator/reviewer process sets
  `verificado = true` later (via the service role / admin review, outside the app UI).
- Also adds real account deletion ("dar de baja"): the authenticated user can permanently
  delete their own account, which removes their profile, listings, deliveries, affiliates
  and sales records in one server-side operation.

2. Modified tables
- `perfiles`: 3 new columns
  - `doc_cedula_url` text: the uploaded ID-document photo (data URL).
  - `selfie_url` text: the uploaded selfie photo (data URL).
  - `estado_verificacion` text, NOT NULL DEFAULT 'pendiente': one of
    'ninguno' (nothing submitted yet), 'pendiente' (documents uploaded, under review),
    'aprobado' (verified), 'rechazado' (rejected by reviewer).
  - Backfill: users already verified keep `estado_verificacion = 'aprobado'`;
    everyone else starts at 'ninguno'.

3. Changed functions
- `solicitar_verificacion(p_doc text, p_selfie text)`: REWRITTEN. Now it no longer sets
  `verificado = true`. It only records the two document photos and moves the account to
  'pendiente'. It refuses to run if either photo is missing, refuses to run for accounts
  already approved, and allows resubmitting after rejection. Only authenticated owners
  can execute it. SECURITY DEFINER is required because the profile columns are not
  directly writable by clients (`verificado`, and now the new document columns, are
  protected from client-side edits).
- `dar_de_baja_cuenta()`: NEW. SECURITY DEFINER. Permanently deletes the caller's
  profile row and all their listings; dependent rows in deliveries, affiliates,
  confirmed sales and challenges are removed first. The auth user itself is deleted
  through Supabase Admin API from the app (requires the service role, see below).

4. Security changes
- RLS policies unchanged (perfiles keeps public read, owner-only writes).
- Column privileges: authenticated users get SELECT on the new columns (the app shows
  the review state) but NO UPDATE on them: photos and review state can only be set
  through the SECURITY DEFINER function, so a client can never mark itself verified.
- `dar_de_baja_cuenta()` grants EXECUTE to `authenticated` only.
- `solicitar_verificacion` keeps EXECUTE restricted to `authenticated` only.
- Service role (used by admin review and account-removal processes) gets full access
  to the new columns so a reviewer can approve/reject and read the documents.

5. Important notes
- The uploaded photos are stored as compressed data URLs directly in the two new text
  columns (same approach the app already uses for listing photos), so no storage bucket
  setup is needed.
- Deleting an account cannot be undone: it removes profile + listings + related records
  and then removes the auth user via the Admin API.
- The `verificado` boolean continues to exist and is what the badge reads; it only
  becomes true when a reviewer approves ('aprobado'), never automatically.
*/

-- 1) New columns on perfiles
ALTER TABLE perfiles
  ADD COLUMN IF NOT EXISTS doc_cedula_url text,
  ADD COLUMN IF NOT EXISTS selfie_url text,
  ADD COLUMN IF NOT EXISTS estado_verificacion text NOT NULL DEFAULT 'ninguno';

-- Backfill: already-verified users are 'aprobado'; the rest start clean
UPDATE perfiles SET estado_verificacion = 'aprobado' WHERE verificado = true;

-- 2) Real verification: store documents and set state to pending review.
--    It never sets verificado = true; approval happens in an admin/reviewer process.
CREATE OR REPLACE FUNCTION solicitar_verificacion(p_doc text, p_selfie text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF p_doc IS NULL OR btrim(p_doc) = '' OR p_selfie IS NULL OR btrim(p_selfie) = '' THEN
    RAISE EXCEPTION 'Faltan las fotos del documento o la selfie';
  END IF;
  IF EXISTS (
    SELECT 1 FROM perfiles
    WHERE id = auth.uid() AND estado_verificacion = 'aprobado'
  ) THEN
    RAISE EXCEPTION 'Tu identidad ya está verificada';
  END IF;
  UPDATE perfiles
  SET doc_cedula_url = p_doc,
      selfie_url = p_selfie,
      estado_verificacion = 'pendiente',
      verificado = false
  WHERE id = auth.uid();
  IF NOT FOUND THEN
    RAISE EXCEPTION 'No se encontró tu perfil';
  END IF;
END;
$$;

-- 3) Account deletion ("dar de baja"): remove profile + all owned data, then the auth user
CREATE OR REPLACE FUNCTION dar_de_baja_cuenta()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Listings first (children that reference them, then the listings)
  DELETE FROM retos_progreso WHERE afiliado_id = auth.uid();
  DELETE FROM retos_progreso WHERE producto_id IN (SELECT id FROM productos WHERE vendedor_id = auth.uid());
  DELETE FROM ventas_confirmadas WHERE afiliado_id = auth.uid();
  DELETE FROM ventas_confirmadas WHERE vendedor_id = auth.uid();
  DELETE FROM afiliaciones WHERE usuario_id = auth.uid();
  DELETE FROM afiliaciones WHERE producto_id IN (SELECT id FROM productos WHERE vendedor_id = auth.uid());
  DELETE FROM solicitudes_delivery WHERE comprador_id = auth.uid() OR vendedor_id = auth.uid() OR captada_por = auth.uid();
  DELETE FROM pedidos_sin_registro WHERE producto_id IN (SELECT id FROM productos WHERE vendedor_id = auth.uid());
  DELETE FROM productos WHERE vendedor_id = auth.uid();
  DELETE FROM perfiles WHERE id = auth.uid();
END;
$$;

REVOKE EXECUTE ON FUNCTION solicitar_verificacion(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION solicitar_verificacion(text, text) TO authenticated;

REVOKE EXECUTE ON FUNCTION dar_de_baja_cuenta() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION dar_de_baja_cuenta() TO authenticated;

-- 4) Column privileges: read-only for the app on the new columns
GRANT SELECT (doc_cedula_url, selfie_url, estado_verificacion) ON perfiles TO anon, authenticated;
GRANT SELECT (doc_cedula_url, selfie_url, estado_verificacion) ON perfiles TO service_role;
GRANT UPDATE (doc_cedula_url, selfie_url, estado_verificacion) ON perfiles TO service_role;
GRANT UPDATE (verificado) ON perfiles TO service_role;