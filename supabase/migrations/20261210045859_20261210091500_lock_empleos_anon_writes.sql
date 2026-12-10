/*
# Limitar escritura anónima del módulo de empleos

1. Objetivo
- Mantener la lectura pública de ofertas y perfiles laborales.
- Evitar que visitantes sin cuenta creen, modifiquen o eliminen publicaciones.
- Mantener las postulaciones completamente fuera del alcance del rol anónimo.

2. Seguridad
- Se revocan INSERT, UPDATE y DELETE para `anon` en `ofertas_empleo` y `perfiles_empleo`.
- Se revocan todos los permisos para `anon` en `postulaciones_empleo`.
- Las políticas RLS existentes continúan exigiendo autenticación para publicar o postularse.

3. Acceso final
- `anon`: solo SELECT en ofertas y perfiles.
- `authenticated`: lectura y escritura controlada por propietario en ofertas y perfiles; postulaciones según las políticas del módulo.
*/

REVOKE INSERT, UPDATE, DELETE ON public.ofertas_empleo FROM anon;
REVOKE INSERT, UPDATE, DELETE ON public.perfiles_empleo FROM anon;
REVOKE ALL ON public.postulaciones_empleo FROM anon;

GRANT SELECT ON public.ofertas_empleo TO anon;
GRANT SELECT ON public.perfiles_empleo TO anon;