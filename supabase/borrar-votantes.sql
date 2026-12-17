-- =====================================================================
--  Eliminar votantes desde /resultados (botón "Eliminar")
--  Ejecutar en Supabase → SQL Editor. NO borra datos al ejecutarse;
--  solo crea la función. Se puede repetir.
--
--  Al eliminar a una persona se borran sus notas y se restan de los
--  puntajes de cada panetón, así que el ranking queda correcto. Esa
--  persona podrá volver a registrarse y votar de nuevo.
--  Requiere la contraseña del organizador.
-- =====================================================================

create or replace function public.eliminar_votante(p_clave text, p_username text)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
begin
  if p_clave is null or not exists (select 1 from panel_config where clave = p_clave) then
    return json_build_object('ok', false, 'codigo', 'clave');
  end if;

  select id into v_id from votantes where lower(username) = lower(coalesce(p_username, '')) for update;
  if not found then
    return json_build_object('ok', false, 'codigo', 'no_existe');
  end if;

  update panetones p
     set total_votos = p.total_votos - c.n,
         suma_puntos = p.suma_puntos - c.s
    from (
      select paneton_id, count(*)::int as n, sum(puntaje)::int as s
        from calificaciones
       where voter_id = v_id
       group by paneton_id
    ) c
   where p.id = c.paneton_id;

  delete from votantes where id = v_id;  -- sus notas se borran en cascada
  return json_build_object('ok', true);
end;
$$;

revoke all on function public.eliminar_votante(text, text) from public;
grant execute on function public.eliminar_votante(text, text) to anon, authenticated;
