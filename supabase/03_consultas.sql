-- =====================================================================
-- Doppy — Peso y temperatura en las consultas
-- ---------------------------------------------------------------------
-- Agrega dos columnas a clinical_records para el formulario "Registrar
-- consulta" del panel del veterinario. Solo hace falta en bases creadas
-- antes de este cambio (00_esquema.sql ya las trae).
--
-- Se puede ejecutar más de una vez. Si no se ejecuta, la app guarda la
-- consulta igual, con el peso y la temperatura solo dentro del texto.
-- =====================================================================

alter table public.clinical_records add column if not exists weight_kg     numeric(5,2);
alter table public.clinical_records add column if not exists temperature_c numeric(4,1);

-- Las mismas reglas que valida el formulario.
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'records_weight_chk') then
    alter table public.clinical_records
      add constraint records_weight_chk check (weight_kg is null or (weight_kg > 0 and weight_kg <= 200));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'records_temp_chk') then
    alter table public.clinical_records
      add constraint records_temp_chk check (temperature_c is null or (temperature_c between 30 and 45));
  end if;
end $$;
