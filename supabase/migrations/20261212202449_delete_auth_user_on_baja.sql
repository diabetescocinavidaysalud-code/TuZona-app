/*
# Account deletion: also remove the auth user

1. Plain-English summary
- Extends `dar_de_baja_cuenta()` so that, after deleting the profile and all app data
  (listings, deliveries, affiliates, sales, challenges), it also deletes the login
  account itself from Supabase Auth. Cascades remove the user's sessions and identities,
  so the account can no longer sign in.
- The operation remains owner-only: it acts exclusively on `auth.uid()`.

2. Security
- Still SECURITY DEFINER with fixed search_path; EXECUTE stays restricted to
  `authenticated` (grants are re-asserted for idempotency).
*/

CREATE OR REPLACE FUNCTION dar_de_baja_cuenta()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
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
  DELETE FROM auth.users WHERE id = auth.uid();
END;
$$;

REVOKE EXECUTE ON FUNCTION dar_de_baja_cuenta() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION dar_de_baja_cuenta() TO authenticated;