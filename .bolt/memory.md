# Project memory

## Product intent & audience

- App "TuZona": hiperlocal, conecta comunidades locales (ej. San Sebastián) con servicios, negocios y ahora empleos. Framework: Vite + React, backend Supabase.
- Módulo "Empleos" con doble vía: negocios publican ofertas ("Busco Personal") y personas publican su ficha laboral ("Busco Empleo"). Acciones de contacto vía WhatsApp/chat; postulación requiere cuenta.

## Brand personality & voice

- Tono comunitario, práctico y de cercanía con el comercio local; contenido y ejemplos en español.

## Visual design & UX direction

- Logo oficial en cabecera superior; mismo recurso usado como favicon, ícono móvil y en manifest (archivo real: `/logo_tuzona.png`, guion bajo — la ruta `/logo-tuzona.png` original no existía).
- "Empleos" es una pestaña visible de primer nivel con dos sub-pestañas (Ofertas / Talento Local).
- La localidad mostrada se deriva del selector de localidad activo y se actualiza en vivo al cambiar de zona; soporta filtro "Nacional".
- Formularios del módulo comparten un estilo común con el resto de la app.

## Decisions, constraints & rationale

- Tablas Supabase: `ofertas_empleo` (cargo, categoría — comida rápida, ventas, motorizado, mecánica, belleza, etc. —, horario, pago, requisitos) y `perfiles_empleo` (nombre, oficio, experiencia breve, disponibilidad, teléfono). Seed con 3 ofertas y 3 postulantes de ejemplo.
- RLS: lectura pública sin registro; publicar y postular exigen cuenta; escritura anónima cerrada explícitamente (se detectó permiso heredado que permitía escritura anónima).
- Postulaciones protegidas en tabla aparte (no dentro de `ofertas_empleo`).
- Lint, tipos y build de producción verificados tras cada cambio estructural.

## Open questions & assumptions

- Quedan 2 advertencias menores preexistentes sobre actualización rápida (fast refresh) en el código raíz, no bloqueantes.
- Existe una copia antigua del proyecto en el repo; los avisos de lint raíz corregidos eran de la copia activa — verificar cuál es la fuente canónica en futuras iteraciones.