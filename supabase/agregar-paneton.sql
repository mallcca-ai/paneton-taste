-- =====================================================================
--  Agregar panetones desde /resultados (formulario "Agregar panetón")
--  Ejecutar en Supabase → SQL Editor. NO borra datos al ejecutarse;
--  solo crea la función. Se puede repetir.
--
--  El panetón nuevo recibe el siguiente número (13, 14…) y aparece en
--  la votación y en los resultados. Requiere la contraseña del
--  organizador. No permite repetir un nombre que ya existe.
-- =====================================================================

create or replace function public.agregar_paneton(p_clave text, p_nombre text)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  v_nombre text := regexp_replace(btrim(coalesce(p_nombre, '')), '\s+', ' ', 'g');
  v_orden  integer;
  v_id     bigint;
begin
  if p_clave is null or not exists (select 1 from panel_config where clave = p_clave) then
    return json_build_object('ok', false, 'codigo', 'clave');
  end if;

  if char_length(v_nombre) not between 2 and 120 then
    return json_build_object('ok', false, 'codigo', 'datos_invalidos');
  end if;

  -- Evita que dos altas simultáneas reciban el mismo número
  perform pg_advisory_xact_lock(7001);

  if exists (select 1 from panetones where lower(nombre) = lower(v_nombre)) then
    return json_build_object('ok', false, 'codigo', 'repetido');
  end if;

  select coalesce(max(orden), 0) + 1 into v_orden from panetones;
  insert into panetones (nombre, orden) values (v_nombre, v_orden) returning id into v_id;
  insert into paneton_marcas (paneton_id, marca) values (v_id, left(v_nombre, 160));

  return json_build_object('ok', true, 'id', v_id, 'orden', v_orden);
end;
$$;

revoke all on function public.agregar_paneton(text, text) from public;
grant execute on function public.agregar_paneton(text, text) to anon, authenticated;
