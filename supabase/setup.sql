-- =====================================================================
-- Panetón Taste — SETUP COMPLETO (schema + seed) para pegar de una vez
-- en Supabase → SQL Editor → New query → Run
-- ⚠ BORRA inscritos y notas. Después ejecuta también panel.sql y marcas.sql.
-- =====================================================================

-- =====================================================================
--  Panetón Taste — Esquema de base de datos (Supabase / PostgreSQL)
--  Cada votante califica CADA panetón con una nota del 1 al 10.
--  Ejecutar completo en: Supabase → SQL Editor → New query → Run
--  Es idempotente: se puede volver a ejecutar sin romper nada.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 0. Migración desde la versión de "un voto por persona" (si existía)
-- ---------------------------------------------------------------------

drop view     if exists public.auditoria_votos;
drop function if exists public.votar(bigint, uuid);
drop table    if exists public.votos cascade;

-- ---------------------------------------------------------------------
-- 1. Tablas
-- ---------------------------------------------------------------------

create table if not exists public.panetones (
  id           bigint generated always as identity primary key,
  nombre       text        not null check (char_length(nombre) between 1 and 120),
  descripcion  text        not null default '',
  orden        integer     not null default 0,
  imagen_url   text,
  activo       boolean     not null default true,
  total_votos  integer     not null default 0 check (total_votos >= 0),
  suma_puntos  integer     not null default 0 check (suma_puntos >= 0),
  created_at   timestamptz not null default now()
);

alter table public.panetones add column if not exists suma_puntos integer not null default 0;

comment on table  public.panetones is 'Panetones participantes en la cata.';
comment on column public.panetones.total_votos is 'Cantidad de calificaciones recibidas; solo la modifica calificar().';
comment on column public.panetones.suma_puntos is 'Suma de las notas (1-10); promedio = suma_puntos / total_votos.';

-- Cada persona se registra con un seudónimo único (sin distinguir mayúsculas).
-- El id (uuid) se genera en el navegador y se guarda en localStorage.
create table if not exists public.votantes (
  id          uuid        primary key,
  username    text        not null check (char_length(username) between 3 and 24),
  created_at  timestamptz not null default now()
);

create unique index if not exists votantes_username_key on public.votantes (lower(username));

-- Una nota (1-10) por votante y por panetón.
create table if not exists public.calificaciones (
  id          bigint generated always as identity primary key,
  paneton_id  bigint      not null references public.panetones (id) on delete cascade,
  voter_id    uuid        not null references public.votantes (id) on delete cascade,
  puntaje     smallint    not null check (puntaje between 1 and 10),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint calificaciones_voter_paneton_unique unique (voter_id, paneton_id)
);

create index if not exists calificaciones_paneton_idx on public.calificaciones (paneton_id);
create index if not exists panetones_orden_idx        on public.panetones (orden, id);

-- ---------------------------------------------------------------------
-- 2. Row Level Security
--    - panetones: lectura pública de los activos; sin escritura directa.
--    - votantes y calificaciones: sin acceso directo (solo vía funciones RPC).
-- ---------------------------------------------------------------------

alter table public.panetones      enable row level security;
alter table public.votantes       enable row level security;
alter table public.calificaciones enable row level security;

drop policy if exists "Panetones activos visibles para todos" on public.panetones;
create policy "Panetones activos visibles para todos"
  on public.panetones
  for select
  to anon, authenticated
  using (activo = true);

-- Sin políticas en votantes ni calificaciones => anon/authenticated no pueden leerlas ni escribirlas.

-- Permisos de tabla: solo lectura de panetones (RLS filtra a los activos).
-- Los proyectos nuevos de Supabase ya no conceden SELECT automáticamente a anon.
grant usage on schema public to anon, authenticated;
grant select on public.panetones to anon, authenticated;
revoke insert, update, delete on public.panetones from anon, authenticated;
revoke all on public.votantes       from anon, authenticated;
revoke all on public.calificaciones from anon, authenticated;

-- ---------------------------------------------------------------------
-- 3. Funciones RPC (SECURITY DEFINER: son la única vía de escritura)
-- ---------------------------------------------------------------------

-- 3a. Registrar seudónimo. Devuelve {ok, username} o {ok:false, codigo}
create or replace function public.registrar_votante(p_voter_id uuid, p_username text)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  v_nombre    text;
  v_existente text;
begin
  if p_voter_id is null or p_username is null then
    return json_build_object('ok', false, 'codigo', 'datos_invalidos');
  end if;

  -- Este navegador ya estaba registrado: devolver su seudónimo
  select username into v_existente from votantes where id = p_voter_id;
  if found then
    return json_build_object('ok', true, 'username', v_existente);
  end if;

  v_nombre := regexp_replace(btrim(p_username), '\s+', ' ', 'g');
  if v_nombre !~ '^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9._ -]{3,24}$' then
    return json_build_object('ok', false, 'codigo', 'usuario_invalido');
  end if;

  begin
    insert into votantes (id, username) values (p_voter_id, v_nombre);
  exception when unique_violation then
    select username into v_existente from votantes where id = p_voter_id;
    if found then
      return json_build_object('ok', true, 'username', v_existente);
    end if;
    return json_build_object('ok', false, 'codigo', 'usuario_existe');
  end;

  return json_build_object('ok', true, 'username', v_nombre);
end;
$$;

-- 3b. Estado del votante y sus notas: {registrado, username, calificaciones:{"<paneton_id>": nota}}
--     (la fuente de verdad es la base, no el navegador)
create or replace function public.mi_estado(p_voter_id uuid)
returns json
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_username text;
  v_notas    json;
begin
  select username into v_username from votantes where id = p_voter_id;
  if not found then
    return json_build_object('registrado', false);
  end if;

  select coalesce(json_object_agg(paneton_id::text, puntaje), '{}'::json)
    into v_notas
    from calificaciones
   where voter_id = p_voter_id;

  return json_build_object('registrado', true, 'username', v_username, 'calificaciones', v_notas);
end;
$$;

-- 3c. Calificar un panetón con una nota de 1 a 10 (se puede cambiar la nota).
--    - UNIQUE (voter_id, paneton_id): una sola nota por votante y panetón.
--    - Los contadores se ajustan con UPDATE ... SET x = x + n (atómico, sin
--      condiciones de carrera entre votantes distintos).
--    - Todo ocurre en una única transacción.
create or replace function public.calificar(p_paneton_id bigint, p_voter_id uuid, p_puntaje integer)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  v_anterior smallint;
  v_filas    integer;
  v_total    integer;
  v_suma     integer;
begin
  if p_paneton_id is null or p_voter_id is null or p_puntaje is null
     or p_puntaje < 1 or p_puntaje > 10 then
    return json_build_object('ok', false, 'codigo', 'datos_invalidos');
  end if;

  if not exists (select 1 from votantes where id = p_voter_id) then
    return json_build_object('ok', false, 'codigo', 'no_registrado');
  end if;

  if not exists (select 1 from panetones where id = p_paneton_id and activo) then
    return json_build_object('ok', false, 'codigo', 'paneton_no_existe');
  end if;

  select puntaje into v_anterior
    from calificaciones
   where voter_id = p_voter_id and paneton_id = p_paneton_id
     for update;

  if not found then
    insert into calificaciones (paneton_id, voter_id, puntaje)
    values (p_paneton_id, p_voter_id, p_puntaje)
    on conflict (voter_id, paneton_id) do nothing;
    get diagnostics v_filas = row_count;

    if v_filas = 1 then
      update panetones
         set total_votos = total_votos + 1,
             suma_puntos = suma_puntos + p_puntaje
       where id = p_paneton_id
      returning total_votos, suma_puntos into v_total, v_suma;
      return json_build_object('ok', true, 'paneton_id', p_paneton_id, 'puntaje', p_puntaje,
                               'total_votos', v_total, 'suma_puntos', v_suma);
    end if;

    -- Otra petición del mismo votante se adelantó: tratar como cambio de nota
    select puntaje into v_anterior
      from calificaciones
     where voter_id = p_voter_id and paneton_id = p_paneton_id
       for update;
  end if;

  if v_anterior <> p_puntaje then
    update calificaciones
       set puntaje = p_puntaje, updated_at = now()
     where voter_id = p_voter_id and paneton_id = p_paneton_id;

    update panetones
       set suma_puntos = suma_puntos + (p_puntaje - v_anterior)
     where id = p_paneton_id;
  end if;

  select total_votos, suma_puntos into v_total, v_suma from panetones where id = p_paneton_id;
  return json_build_object('ok', true, 'paneton_id', p_paneton_id, 'puntaje', p_puntaje,
                           'total_votos', v_total, 'suma_puntos', v_suma);
end;
$$;

-- 3d. Quitar una nota (tocar de nuevo el mismo número)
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

revoke all on function public.registrar_votante(uuid, text)    from public;
revoke all on function public.mi_estado(uuid)                  from public;
revoke all on function public.calificar(bigint, uuid, integer) from public;
grant execute on function public.registrar_votante(uuid, text)    to anon, authenticated;
grant execute on function public.mi_estado(uuid)                  to anon, authenticated;
grant execute on function public.calificar(bigint, uuid, integer) to anon, authenticated;

-- ---------------------------------------------------------------------
-- 4. Realtime: emitir cambios de panetones (contadores)
-- ---------------------------------------------------------------------

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
     where pubname = 'supabase_realtime'
       and schemaname = 'public'
       and tablename = 'panetones'
  ) then
    alter publication supabase_realtime add table public.panetones;
  end if;
end;
$$;

-- ---------------------------------------------------------------------
-- 5. (Opcional) Vista de auditoría — solo visible desde el SQL Editor
--    Compara los contadores con el cálculo real sobre calificaciones.
-- ---------------------------------------------------------------------

create or replace view public.auditoria_votos
with (security_invoker = true) as
select p.id,
       p.nombre,
       p.total_votos,
       count(c.id)::int                          as notas_registradas,
       p.suma_puntos,
       coalesce(sum(c.puntaje), 0)::int          as suma_real,
       round(p.suma_puntos::numeric / nullif(p.total_votos, 0), 2) as promedio
  from public.panetones p
  left join public.calificaciones c on c.paneton_id = p.id
 group by p.id
 order by p.orden, p.id;

revoke all on public.auditoria_votos from anon, authenticated;


-- =====================================================================
--  Panetón Taste — Datos iniciales (cata a ciegas con 12 panetones)
--  Ejecutar DESPUÉS de schema.sql.
--  ⚠ Borra panetones, usuarios registrados y calificaciones existentes.
--  La app muestra solo el número (columna "orden") y el nombre.
-- =====================================================================

truncate table public.calificaciones, public.votantes, public.panetones restart identity cascade;

insert into public.panetones (nombre, descripcion, orden) values
  ('Panetón Nº 1',  '', 1),
  ('Panetón Nº 2',  '', 2),
  ('Panetón Nº 3',  '', 3),
  ('Panetón Nº 4',  '', 4),
  ('Panetón Nº 5',  '', 5),
  ('Panetón Nº 6',  '', 6),
  ('Panetón Nº 7',  '', 7),
  ('Panetón Nº 8',  '', 8),
  ('Panetón Nº 9',  '', 9),
  ('Panetón Nº 10', '', 10),
  ('Panetón Nº 11', '', 11),
  ('Panetón Nº 12', '', 12);

-- ---------------------------------------------------------------------
-- Comandos útiles (descomentar y ejecutar cuando se necesiten)
-- ---------------------------------------------------------------------

-- Reiniciar notas y usuarios registrados, conservando los panetones:
-- truncate table public.calificaciones, public.votantes restart identity;
-- update public.panetones set total_votos = 0, suma_puntos = 0;

-- Añadir un panetón más:
-- insert into public.panetones (nombre, descripcion, orden) values ('Panetón Nº 13', '', 13);

-- Ocultar un panetón sin borrarlo:
-- update public.panetones set activo = false where nombre = 'Panetón Nº 13';

-- Ver las notas de cada seudónimo:
-- select u.username, p.nombre as panetón, c.puntaje
--   from public.votantes u
--   join public.calificaciones c on c.voter_id = u.id
--   join public.panetones p on p.id = c.paneton_id
--  order by u.username, p.orden;

-- Ranking por promedio:
-- select nombre, total_votos as notas, round(suma_puntos::numeric / nullif(total_votos,0), 2) as promedio
--   from public.panetones order by promedio desc nulls last;

-- Revisar resultados / integridad:
-- select * from public.auditoria_votos;

-- Limpiar SOLO los usuarios de simulación (prefijo SIM-) y recalcular contadores:
-- delete from public.votantes where username like 'SIM-%';
-- update public.panetones p
--    set total_votos = coalesce(s.n, 0), suma_puntos = coalesce(s.t, 0)
--   from (select p2.id, count(c.id) as n, sum(c.puntaje) as t
--           from public.panetones p2
--           left join public.calificaciones c on c.paneton_id = p2.id
--          group by p2.id) s
--  where s.id = p.id;
