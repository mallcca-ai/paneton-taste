-- =====================================================================
--  Editar el nombre de un panetón desde /resultados (botón "Editar")
--  Ejecutar en Supabase → SQL Editor. NO borra datos al ejecutarse;
--  solo crea la función. Se puede repetir.
--
--  Requiere la contraseña del organizador. Los votos se quedan en el
--  mismo panetón (mismo número). No permite repetir un nombre existente.
-- =====================================================================

create or replace function public.renombrar_paneton(p_clave text, p_id bigint, p_nombre text)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  v_nombre text := regexp_replace(btrim(coalesce(p_nombre, '')), '\s+', ' ', 'g');
begin
  if p_clave is null or not exists (select 1 from panel_config where clave = p_clave) then
    return json_build_object('ok', false, 'codigo', 'clave');
  end if;

  if char_length(v_nombre) not between 2 and 120 then
    return json_build_object('ok', false, 'codigo', 'datos_invalidos');
  end if;

  if not exists (select 1 from panetones where id = p_id) then
    return json_build_object('ok', false, 'codigo', 'no_existe');
  end if;

  if exists (select 1 from panetones where lower(nombre) = lower(v_nombre) and id <> p_id) then
    return json_build_object('ok', false, 'codigo', 'repetido');
  end if;

  update panetones set nombre = v_nombre where id = p_id;

  insert into paneton_marcas (paneton_id, marca)
  values (p_id, left(v_nombre, 160))
  on conflict (paneton_id) do update set marca = excluded.marca;

  return json_build_object('ok', true);
end;
$$;

revoke all on function public.renombrar_paneton(text, bigint, text) from public;
grant execute on function public.renombrar_paneton(text, bigint, text) to anon, authenticated;
