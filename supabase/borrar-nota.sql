-- =====================================================================
--  Permite quitar una nota tocando de nuevo el mismo número.
--  Ejecutar en Supabase → SQL Editor. NO borra datos; se puede repetir.
-- =====================================================================

create or replace function public.borrar_calificacion(p_paneton_id bigint, p_voter_id uuid)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  v_puntaje smallint;
begin
  if not exists (select 1 from votantes where id = p_voter_id) then
    return json_build_object('ok', false, 'codigo', 'no_registrado');
  end if;

  delete from calificaciones
   where voter_id = p_voter_id and paneton_id = p_paneton_id
  returning puntaje into v_puntaje;

  -- Solo se descuenta si realmente había una nota (repetir la llamada no resta dos veces)
  if found then
    update panetones
       set total_votos = total_votos - 1,
           suma_puntos = suma_puntos - v_puntaje
     where id = p_paneton_id;
  end if;

  return json_build_object('ok', true, 'paneton_id', p_paneton_id);
end;
$$;

revoke all on function public.borrar_calificacion(bigint, uuid) from public;
grant execute on function public.borrar_calificacion(bigint, uuid) to anon, authenticated;
