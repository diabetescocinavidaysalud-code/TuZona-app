# Project memory

## Product intent & audience

- App "TuZona": hiperlocal, conecta comunidades locales (ej. San Sebastián, Aragua) con servicios, negocios y empleos. Framework: Vite + React, backend Supabase.
- Módulo "Empleos" con doble vía: negocios publican ofertas ("Busco Personal") y personas publican su ficha laboral ("Busco Empleo"). Contacto vía WhatsApp/chat; postulación requiere cuenta.
- Portada de bienvenida (landing) para nuevas visitas al enlace principal, orientada a 3 audiencias: compradores, vendedores/negocios, y afiliados/repartidores.

## Brand personality & voice

- Tono comunitario, práctico y de cercanía con el comercio local; contenido y ejemplos en español.
- Eslogan oficial: "Tu Comunidad Local".

## Visual design & UX direction

- Logo oficial: `/logo_tuzona.png`; usado en cabecera, favicon, ícono móvil y manifest. Tamaños agrandados: 96px en WelcomeScreen, 64px en cabecera de HomeScreen.
- Landing limpia y moderna: cabecera con logo + eslogan, 3 tarjetas de beneficios y 2 botones: "Explorar TuZona Ahora (Sin registro)" y "Crear Cuenta / Publicar".
- "Empleos" es pestaña de primer nivel con sub-pestañas Ofertas / Talento Local.
- Selector de zona con buscador: catálogo de 24 estados de Venezuela con municipios (`venezuela.ts`); búsqueda por estado o municipio; botón "Todo el País (Nacional)". Usado en selector inicial, registro (AuthScreen) y formularios de Empleos.
- Formulario de publicación (PublishScreen) orientado a móvil: sin campo de URL de imagen; dos botones reales "Tomar Foto con Cámara" (input file `capture="environment"`) y "Subir desde Galería" (selección múltiple). Preferir entradas nativas de cámara/galería sobre pegado de enlaces en flujos de publicación.

## Decisions, constraints & rationale

- Entrada inteligente: la portada solo se muestra si es primera visita y no hay enlace directo a producto; enlaces con `ref`, `producto`, `product` o `/producto/...` abren el detalle directamente sin registro ni portada.
- Zonas reemplazan las 3 ciudades fijas anteriores (LocationPicker + localidad.ts). Zona guardada como "Municipio, Estado" (o solo estado), con compatibilidad hacia zonas/ciudades antiguas al filtrar.
- Filtrado jerárquico: elegir un estado trae productos de todos sus municipios; productos no tienen zona propia, heredan la del vendedor.
- HomeScreen: al volver a Inicio el filtro se restablece a "Mi Zona", nunca a "Todo el País" solo.
- Fotos de publicaciones: máx. 10 por publicación (antes 4); compresión automática en el navegador (redimensionado + JPEG ligero) antes de subir para carga rápida.
- Tablas Supabase: `ofertas_empleo` y `perfiles_empleo`; postulaciones en tabla aparte. Seed previo con 3 ofertas y 3 postulantes.
- RLS: lectura pública; publicar y postular exigen cuenta; escritura anónima cerrada explícitamente.
- Lint, tipos y build de producción verificados tras cada cambio estructural.

## Open questions & assumptions

- 2 advertencias menores preexistentes de fast refresh en código raíz, no bloqueantes.
- Existe una copia antigua del proyecto en el repo; verificar cuál es la fuente canónica.
- Confirmar que `/logo_tuzona.png` es el recurso definitivo usado también por la landing.