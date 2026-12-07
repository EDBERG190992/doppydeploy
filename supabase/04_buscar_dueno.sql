-- =====================================================================
-- Doppy — Buscar dueño por correo (para el panel de la clínica)
-- ---------------------------------------------------------------------
-- Con RLS activo (02_rls_borrador.sql), la clínica no puede leer la tabla
-- "users" completa, así que "Registrar mascota → Correo del dueño"
-- (dashboardda.js → submitPet) no encontraba a dueños nuevos y guardaba la
-- mascota sin dueño.
--
-- Esta función hace la búsqueda en el servidor y devuelve SOLO el id_client
-- (nunca nombre, teléfono ni otros datos). Únicamente responde si quien la
-- llama es una clínica o un veterinario (doppy_clinic_id() no es null).
--
-- Requiere las funciones de 02_rls_borrador.sql. Se puede ejecutar más de
-- una vez. Para deshacer:
--   drop function if exists public.doppy_buscar_dueno(text);
-- =====================================================================

create or replace function public.doppy_buscar_dueno(p_email text) returns bigint
language sql stable security definer set search_path = public as $$
  select u.id_client::bigint
    from public.users u
   where public.doppy_clinic_id() is not null
     and lower(u.email) = lower(btrim(p_email))
   limit 1
$$;

revoke all on function public.doppy_buscar_dueno(text) from public, anon;
grant execute on function public.doppy_buscar_dueno(text) to authenticated;
