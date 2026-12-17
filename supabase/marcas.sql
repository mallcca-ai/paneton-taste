-- =====================================================================
--  Marcas de los panetones (secretas) + página /configuracion
--  Ejecutar en Supabase → SQL Editor, DESPUÉS de panel.sql.
--  No borra inscritos ni votos. Se puede repetir.
-- =====================================================================

-- Tabla aparte y sin acceso público (nombre original de cada panetón, para el organizador).
create table if not exists public.paneton_marcas (
  paneton_id bigint primary key references public.panetones (id) on delete cascade,
  marca      text   not null default '' check (char_length(marca) <= 160)
);

alter table public.paneton_marcas enable row level security;
revoke all on public.paneton_marcas from anon, authenticated;

-- Leer la configuración (requiere la clave del panel)
create or replace function public.config_obtener(p_clave text)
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

  return json_build_object('ok', true, 'panetones', (
    select coalesce(json_agg(t), '[]'::json)
      from (
        select p.id, p.orden, p.activo, p.total_votos, coalesce(m.marca, '') as marca
          from panetones p
          left join paneton_marcas m on m.paneton_id = p.id
         order by p.orden, p.id
      ) t
  ));
end;
$$;

-- Guardar marcas y visibilidad: p_items = [{"id":1,"marca":"...","activo":true}, ...]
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

-- Panel de resultados: ahora incluye la marca de cada panetón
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
    'notas',     (select count(*) from calificaciones c join panetones p on p.id = c.paneton_id and p.activo),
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
          select p.id, p.nombre, p.orden, p.total_votos, p.suma_puntos, coalesce(m.marca, '') as marca
            from panetones p
            left join paneton_marcas m on m.paneton_id = p.id
           where p.activo
           order by p.orden, p.id
        ) t
    )
  );
end;
$$;

revoke all on function public.config_obtener(text)        from public;
revoke all on function public.config_guardar(text, json)  from public;
revoke all on function public.panel_resultados(text)      from public;
grant execute on function public.config_obtener(text)       to anon, authenticated;
grant execute on function public.config_guardar(text, json) to anon, authenticated;
grant execute on function public.panel_resultados(text)     to anon, authenticated;
