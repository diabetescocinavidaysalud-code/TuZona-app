# Project memory

## Product intent & audience

- App "TuZona": hiperlocal, conecta comunidades locales (ej. San Sebastián) con servicios, negocios y empleos. Framework: Vite + React, backend Supabase.
- Módulo "Empleos" con doble vía: negocios publican ofertas ("Busco Personal") y personas publican su ficha laboral ("Busco Empleo"). Contacto vía WhatsApp/chat; postulación requiere cuenta.
- Portada de bienvenida (landing) para nuevas visitas al enlace principal, orientada a 3 audiencias: compradores, vendedores/negocios, y afiliados/repartidores.

## Brand personality & voice

- Tono comunitario, práctico y de cercanía con el comercio local; contenido y ejemplos en español.
- Eslogan oficial: "Tu Comunidad Local".

## Visual design & UX direction

- Logo oficial en cabecera; mismo recurso como favicon, ícono móvil y manifest (archivo real: `/logo_tuzona.png` con guion bajo — la ruta `/logo-tuzona.png` no existía; la landing pide `/logo-tuzona.png`, revisar recurso real al renderizar).
- Landing limpia y moderna: cabecera con logo + eslogan, 3 tarjetas de beneficios (compradores, vendedores/negocios, afiliados/repartidores) y 2 botones principales: "Explorar TuZona Ahora (Sin registro)" y "Crear Cuenta / Publicar".
- "Empleos" es pestaña de primer nivel con sub-pestañas Ofertas / Talento Local.
- La localidad mostrada deriva del selector activo y se actualiza en vivo; soporta filtro "Nacional".
- Formularios del módulo comparten estilo común con el resto de la app.

## Decisions, constraints & rationale

- Entrada inteligente: la portada solo se muestra si es primera visita (no ha explorado) y no hay enlace directo a producto; enlaces con `ref`, `producto`, `product` o `/producto/...` abren el detalle directamente sin registro ni portada.
- La landing es ligera para no gastar recursos y no altera catálogo, Empleos ni otras pantallas.
- Tablas Supabase: `ofertas_empleo` (cargo, categoría, horario, pago, requisitos) y `perfiles_empleo` (nombre, oficio, experiencia, disponibilidad, teléfono). Seed con 3 ofertas y 3 postulantes.
- RLS: lectura pública; publicar y postular exigen cuenta; escritura anónima cerrada explícitamente.
- Postulaciones en tabla aparte (no dentro de `ofertas_empleo`).
- Lint, tipos y build de producción verificados tras cada cambio estructural (incluida la landing).

## Open questions & assumptions

- 2 advertencias menores preexistentes de fast refresh en código raíz, no bloqueantes.
- Existe una copia antigua del proyecto en el repo; verificar cuál es la fuente canónica en futuras iteraciones.
- Confirmar qué recurso de logo usa realmente la landing (`/logo-tuzona.png` vs `/logo_tuzona.png`) al revisar la portada.