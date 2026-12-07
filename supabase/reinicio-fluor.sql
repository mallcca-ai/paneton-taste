-- =====================================================================
--  Panetón Taste · Fluor — REINICIO DESDE CERO
--  Ejecutar UNA vez en Supabase → SQL Editor (después de schema.sql,
--  panel.sql y marcas.sql, que el proyecto actual ya tiene).
--
--  ⚠ BORRA PARA SIEMPRE seudónimos, notas, panetones y marcas.
--  Si ya se ejecutó, se detiene sin borrar nada.
-- =====================================================================

do $$
begin
  if to_regclass('public.aportes') is not null then
    raise exception 'El reinicio ya se ejecutó: no se borró nada.';
  end if;
end;
$$;

truncate table public.calificaciones, public.votantes, public.paneton_marcas, public.panetones restart identity;

-- ---------------------------------------------------------------------
-- Inscripción: quién trae qué panetón
-- ---------------------------------------------------------------------

-- Para comparar sin distinguir mayúsculas, tildes, espacios ni signos.
create function public.normalizar_paneton(t text)
returns text
language sql
immutable
as $$
  select regexp_replace(translate(lower(t), 'áàäéèëíìïóòöúùüñ', 'aaaeeeiiiooouuun'), '[^a-z0-9]', '', 'g');
$$;

create table public.aportes (
  id          bigint generated always as identity primary key,
  nombre      text        not null check (char_length(nombre) between 2 and 30),
  marca       text        not null check (char_length(marca) between 2 and 50),
  detalle     text        not null default '' check (char_length(detalle) <= 50),
  created_at  timestamptz not null default now()
);

create unique index aportes_paneton_key
  on public.aportes (public.normalizar_paneton(marca), public.normalizar_paneton(detalle));

-- Fase del evento: inscripciones (false) o votación (true).
create table public.evento (
  id               boolean primary key default true check (id),
  votacion_abierta boolean not null default false
);
insert into public.evento (id) values (true);

-- La lista y la fase son públicas; solo se escribe con las funciones.
alter table public.aportes enable row level security;
alter table public.evento  enable row level security;
revoke all on public.aportes, public.evento from anon, authenticated;
grant select on public.aportes, public.evento to anon, authenticated;
create policy "Lista visible para todos" on public.aportes for select to anon, authenticated using (true);
create policy "Fase visible para todos"  on public.evento  for select to anon, authenticated using (true);

create function public.anotar_paneton(p_nombre text, p_marca text, p_detalle text)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  v_nombre  text := regexp_replace(btrim(coalesce(p_nombre, '')), '\s+', ' ', 'g');
  v_marca   text := regexp_replace(btrim(coalesce(p_marca, '')), '\s+', ' ', 'g');
  v_detalle text := regexp_replace(btrim(coalesce(p_detalle, '')), '\s+', ' ', 'g');
begin
  -- Bloquea la fase para que nadie se anote mientras se sortean los números
  if (select votacion_abierta from evento for share) then
    return json_build_object('ok', false, 'codigo', 'cerrado');
  end if;

  if char_length(v_nombre) not between 2 and 30
     or char_length(v_marca) not between 2 and 50
     or char_length(v_detalle) > 50
     or normalizar_paneton(v_marca) = '' then
    return json_build_object('ok', false, 'codigo', 'datos_invalidos');
  end if;

  begin
    insert into aportes (nombre, marca, detalle) values (v_nombre, v_marca, v_detalle);
  exception when unique_violation then
    return json_build_object('ok', false, 'codigo', 'repetido');
  end;

  return json_build_object('ok', true);
end;
$$;

-- ---------------------------------------------------------------------
-- Organizador: abrir la votación (sortea los números) o volver atrás
-- ---------------------------------------------------------------------

create function public.abrir_votacion(p_clave text)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  r   record;
  v_n integer := 0;
  v_id bigint;
begin
  if p_clave is null or not exists (select 1 from panel_config where clave = p_clave) then
    return json_build_object('ok', false, 'codigo', 'clave');
  end if;
  if (select votacion_abierta from evento for update) then
    return json_build_object('ok', true);
  end if;
  if (select count(*) from aportes) < 2 then
    return json_build_object('ok', false, 'codigo', 'pocos');
  end if;

  for r in select * from aportes order by random()
  loop
    v_n := v_n + 1;
    insert into panetones (nombre, orden) values ('Panetón Nº ' || v_n, v_n) returning id into v_id;
    insert into paneton_marcas (paneton_id, marca)
    values (v_id, r.marca || case when r.detalle = '' then '' else ' – ' || r.detalle end || ' (trae ' || r.nombre || ')');
  end loop;

  update evento set votacion_abierta = true where id;
  return json_build_object('ok', true);
end;
$$;

-- Solo mientras no haya notas: borra los números y reabre las inscripciones.
create function public.reabrir_inscripciones(p_clave text)
returns json
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_clave is null or not exists (select 1 from panel_config where clave = p_clave) then
    return json_build_object('ok', false, 'codigo', 'clave');
  end if;
  perform 1 from evento for update;
  lock table calificaciones in exclusive mode;
  if exists (select 1 from calificaciones) then
    return json_build_object('ok', false, 'codigo', 'hay_votos');
  end if;

  delete from panetones where id is not null;  -- las marcas se borran en cascada
  update evento set votacion_abierta = false where id;
  return json_build_object('ok', true);
end;
$$;

revoke all on function public.anotar_paneton(text, text, text) from public;
revoke all on function public.abrir_votacion(text)             from public;
revoke all on function public.reabrir_inscripciones(text)      from public;
grant execute on function public.anotar_paneton(text, text, text) to anon, authenticated;
grant execute on function public.abrir_votacion(text)             to anon, authenticated;
grant execute on function public.reabrir_inscripciones(text)      to anon, authenticated;
