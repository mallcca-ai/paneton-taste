-- =====================================================================
--  Panel privado de resultados (/resultados?clave=...)
--  Ejecutar en Supabase → SQL Editor. NO borra datos; se puede repetir.
--  Antes de ejecutar, reemplaza __CLAVE__ por una clave larga y secreta.
-- =====================================================================

create table if not exists public.panel_config (
  id    boolean primary key default true check (id),
  clave text    not null check (char_length(clave) >= 8)
);

alter table public.panel_config enable row level security;
revoke all on public.panel_config from anon, authenticated;

insert into public.panel_config (id, clave) values (true, '__CLAVE__')
on conflict (id) do update set clave = excluded.clave;

create or replace function public.panel_resultados(p_clave text)
returns json
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if p_clave is null or not exists (select 1 from panel_config where clave = p_clave) then
    return json_build_object('ok', false);
  end if;

  return json_build_object(
    'ok', true,
    'inscritos', (select count(*) from votantes),
    'notas',     (select count(*) from calificaciones),
    -- Quiénes han catado más panetones (empate: quien llegó antes a esa cantidad)
    'catadores', (
      select coalesce(json_agg(t), '[]'::json)
        from (
          select u.username, count(p.id)::int as catados
            from votantes u
            left join calificaciones c on c.voter_id = u.id
            left join panetones p on p.id = c.paneton_id and p.activo
           group by u.id, u.username
           order by count(p.id) desc, max(c.created_at) asc nulls last, u.username
        ) t
    ),
    'panetones', (
      select coalesce(json_agg(t), '[]'::json)
        from (
          select id, nombre, orden, total_votos, suma_puntos
            from panetones
           where activo
           order by orden, id
        ) t
    )
  );
end;
$$;

revoke all on function public.panel_resultados(text) from public;
grant execute on function public.panel_resultados(text) to anon, authenticated;
