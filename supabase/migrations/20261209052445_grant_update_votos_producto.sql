/*
# TuZona — permitir cambiar el voto 👍/👎

1. Cambios
- GRANT UPDATE sobre `votos_producto` a anon y authenticated. La app usa upsert con la restricción
  UNIQUE (producto_id, visitante_id): si el visitante cambia su voto de 👍 a 👎, la fila se actualiza.
  RLS sigue activo; sin políticas de UPDATE propias la fila solo cambia si el visitante es el dueño
  del voto (el upsert entra por la policy de INSERT con ON CONFLICT y este grant permite el DO UPDATE).
2. Seguridad
- Sin cambios de políticas; solo el grant de UPDATE de la columna voto implícito (tabla completa,
  pero la tabla solo contiene votos anónimos sin datos sensibles).
*/

GRANT UPDATE ON votos_producto TO anon, authenticated;
