# Doppy

Plataforma que conecta clínicas veterinarias con dueños de mascotas: historial médico, citas, vacunas y comunidad.

## Estructura
- Raíz: páginas HTML
- `css/`: estilos de cada página
- `js/`: lógica de cada página
- `js/supabase-client.js`: URL y clave de Supabase (único lugar donde se configuran)
- `assets/icons/`: íconos del menú (B = azul, W = blanco)
- `assets/pets/`: ilustraciones de mascotas
- `supabase/`: SQL de la base de datos

## Sufijos de las páginas
- `du`: dueño de mascota
- `dv`: veterinario
- `da`: administrador de la clínica

## Cómo correrlo
1. Abre la carpeta en VS Code.
2. Instala la extensión Live Server.
3. Abre `index.html` y dale a Go Live.

## Base de datos (proyecto nuevo de Supabase)
Ejecuta en el SQL Editor, en este orden:
1. `supabase/00_esquema.sql`: crea las tablas
2. `supabase/01_restricciones.sql`: reglas de validación
3. `supabase/02_rls_borrador.sql`: seguridad por fila (RLS)
4. `supabase/03_consultas.sql`: peso y temperatura en las consultas (solo para bases creadas antes de este cambio)
5. `supabase/04_buscar_dueno.sql`: búsqueda de dueño por correo para el panel de la clínica (necesaria con RLS)

Luego pon tu URL y tu clave publicable en `js/supabase-client.js`.