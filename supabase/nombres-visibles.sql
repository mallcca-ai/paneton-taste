-- =====================================================================
--  Nombres de los panetones VISIBLES (la cata ya no es a ciegas)
--  Ejecutar en Supabase → SQL Editor. NO borra votos ni números.
--  Se puede repetir sin problema.
--
--  1) Pasa el nombre real de cada panetón (hasta ahora secreto) a la
--     tabla pública, para que la votación y los resultados lo muestren.
--  2) /configuracion sigue permitiendo corregir un nombre: ahora el
--     cambio también se ve en la votación.
-- =====================================================================

update public.panetones p
   set nombre = left(btrim(m.marca), 120)
  from public.paneton_marcas m
 where m.paneton_id = p.id
   and btrim(m.marca) <> '';

create or replace function public.config_guardar(p_clave text, p_items json)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  r record;
begin
  if p_clave is null or not exists (select 1 from panel_config where clave = p_clave) then
    return json_build_object('ok', false);
  end if;

  for r in select * from json_to_recordset(p_items) as x(id bigint, marca text, activo boolean)
  loop
    update panetones
       set activo = coalesce(r.activo, true),
           nombre = coalesce(nullif(left(btrim(coalesce(r.marca, '')), 120), ''), nombre)
     where id = r.id;
    if found then
      insert into paneton_marcas (paneton_id, marca)
      values (r.id, left(btrim(coalesce(r.marca, '')), 160))
      on conflict (paneton_id) do update set marca = excluded.marca;
    end if;
  end loop;

  return json_build_object('ok', true);
end;
$$;

revoke all on function public.config_guardar(text, json) from public;
grant execute on function public.config_guardar(text, json) to anon, authenticated;
