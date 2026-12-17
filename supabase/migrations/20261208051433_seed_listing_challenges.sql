/*
# AlToque — seed de retos activos por producto

1. Datos
- Reto de comida rápida (Hamburguesas doble carne La Esquina): meta 3 clientes, 2 ya compraron (confirmados por el vendedor), premio "Bs 200 de bono o 1 combo gratis". Falta 1 compra para reclamar.
- Reto de repuestos (Kit de frenos Corolla): meta 5 clientes, 3 compraron, premio "Aceite sintético gratis".
- Ambos pertenecen a vendedores demo existentes.
2. Seguridad
- Sin cambios: usa las políticas de la migración anterior.
*/

INSERT INTO listing_challenges (id, listing_id, seller_id, goal, buyers, prize, claimed) VALUES
  ('a5000000-0000-0000-0000-000000000001', 'a0000001-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 3, 2, 'Bs 200 de bono o 1 combo gratis', false),
  ('a5000000-0000-0000-0000-000000000002', 'a0000001-0000-0000-0000-000000000004', '22222222-2222-2222-2222-222222222222', 5, 3, 'Aceite sintético gratis', false)
ON CONFLICT (id) DO NOTHING;
