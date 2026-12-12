# Project memory

## Product intent & audience

- App "TuZona": hiperlocal, conecta comunidades locales (ej. San Sebastián, Aragua) con servicios, negocios y empleos. Framework: Vite + React, backend Supabase.
- Módulo "Empleos" con doble vía: negocios publican ofertas ("Busco Personal") y personas publican su ficha laboral ("Busco Empleo"). Contacto vía WhatsApp/chat; postulación requiere cuenta.
- Portada de bienvenida (landing) para nuevas visitas al enlace principal, orientada a 3 audiencias: compradores, vendedores/negocios, y afiliados/repartidores.

## Brand personality & voice

- Tono comunitario, práctico y de cercanía con el comercio local; contenido y ejemplos en español.
- Eslogan oficial: "Tu Comunidad Local".

## Visual design & UX direction

- Logo oficial: archivo real `/logo_tuzona.png` (con guion bajo); usado en cabecera, favicon, ícono móvil y manifest. Tamaños agrandados: 96px en WelcomeScreen, 64px en cabecera de HomeScreen.
- Landing limpia y moderna: cabecera con logo + eslogan, 3 tarjetas de beneficios y 2 botones: "Explorar TuZona Ahora (Sin registro)" y "Crear Cuenta / Publicar".
- "Empleos" es pestaña de primer nivel con sub-pestañas Ofertas / Talento Local.
- Selector de zona con buscador (nuevo componente): catálogo completo de 24 estados de Venezuela con municipios (definido en `venezuela.ts`); búsqueda por texto de estado o municipio (ej. "Aragua", "Charallave"); botón "Todo el País (Nacional)" mantenido. Mismo buscador usado en selector inicial "¿Dónde estás buscando?", registro (AuthScreen) y formularios de Empleos (oferta y ficha).

## Decisions, constraints & rationale

- Entrada inteligente: la portada solo se muestra si es primera visita y no hay enlace directo a producto; enlaces con `ref`, `producto`, `product` o `/producto/...` abren el detalle directamente sin registro ni portada.
- Zonas reemplazan las 3 ciudades fijas anteriores (LocationPicker + localidad.ts). Zona guardada como "Municipio, Estado" (o solo estado), con compatibilidad hacia zonas/ciudades antiguas al filtrar.
- Filtrado jerárquico: elegir un estado trae productos de todos sus municipios; productos no tienen zona propia, heredan la del vendedor.
- HomeScreen: al volver a la pestaña Inicio el filtro se restablece a "Mi Zona" (localidad elegida), nunca a "Todo el País" solo.
- Tablas Supabase: `ofertas_empleo` y `perfiles_empleo`; postulaciones en tabla aparte. Seed previo con 3 ofertas y 3 postulantes.
- RLS: lectura pública; publicar y postular exigen cuenta; escritura anónima cerrada explícitamente.
- Lint, tipos y build de producción verificados tras cada cambio estructural.

## Open questions & assumptions

- 2 advertencias menores preexistentes de fast refresh en código raíz, no bloqueantes.
- Existe una copia antigua del proyecto en el repo; verificar cuál es la fuente canónica.
- Confirmar que el recurso de logo resuelto (`/logo_tuzona.png`) es el definitivo usado también por la landing.