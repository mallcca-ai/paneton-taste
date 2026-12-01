-- =====================================================================
-- Panetón Taste — SETUP COMPLETO (schema + seed) para pegar de una vez
-- en Supabase → SQL Editor → New query → Run
-- =====================================================================

-- =====================================================================
--  Panetón Taste — Esquema de base de datos (Supabase / PostgreSQL)
--  Ejecutar completo en: Supabase → SQL Editor → New query → Run
--  Es idempotente: se puede volver a ejecutar sin romper nada.
-- =====================================================================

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
  created_at   timestamptz not null default now()
);

comment on table  public.panetones is 'Panetones participantes en la cata.';
comment on column public.panetones.total_votos is 'Contador desnormalizado; solo lo modifica la función votar().';

-- Cada persona se registra con un nombre de usuario único (sin distinguir mayúsculas).
-- El id (uuid) se genera en el navegador y se guarda en localStorage.
create table if not exists public.votantes (
  id          uuid        primary key,
  username    text        not null check (char_length(username) between 3 and 24),
  created_at  timestamptz not null default now()
);

create unique index if not exists votantes_username_key on public.votantes (lower(username));

create table if not exists public.votos (
  id          bigint generated always as identity primary key,
  paneton_id  bigint      not null references public.panetones (id) on delete cascade,
  voter_id    uuid        not null references public.votantes (id) on delete cascade,
  created_at  timestamptz not null default now(),
  -- Un único voto por votante
  constraint votos_voter_id_unique unique (voter_id)
);

create index if not exists votos_paneton_id_idx on public.votos (paneton_id);
create index if not exists panetones_orden_idx  on public.panetones (orden, id);

-- ---------------------------------------------------------------------
-- 2. Row Level Security
--    - panetones: lectura pública de los activos; sin escritura directa.
--    - votantes y votos: sin acceso directo (solo mediante las funciones RPC).
-- ---------------------------------------------------------------------

alter table public.panetones enable row level security;
alter table public.votantes  enable row level security;
alter table public.votos     enable row level security;

drop policy if exists "Panetones activos visibles para todos" on public.panetones;
create policy "Panetones activos visibles para todos"
  on public.panetones
  for select
  to anon, authenticated
  using (activo = true);

-- Sin políticas en votantes ni votos => anon/authenticated no pueden leerlos ni escribirlos.

-- Permisos de tabla: solo lectura de panetones (RLS filtra a los activos).
-- Los proyectos nuevos de Supabase ya no conceden SELECT automáticamente a anon.
grant usage on schema public to anon, authenticated;
grant select on public.panetones to anon, authenticated;
revoke insert, update, delete on public.panetones from anon, authenticated;
revoke all on public.votantes from anon, authenticated;
revoke all on public.votos    from anon, authenticated;

-- ---------------------------------------------------------------------
-- 3. Funciones RPC (SECURITY DEFINER: son la única vía de escritura)
-- ---------------------------------------------------------------------

-- 3a. Registrar usuario. Devuelve {ok, username} o {ok:false, codigo}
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

  -- Este navegador ya estaba registrado: devolver su usuario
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

-- 3b. Estado del votante (la fuente de verdad es la base, no el navegador)
create or replace function public.mi_estado(p_voter_id uuid)
returns json
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_username text;
  v_paneton  bigint;
begin
  select username into v_username from votantes where id = p_voter_id;
  if not found then
    return json_build_object('registrado', false);
  end if;
  select paneton_id into v_paneton from votos where voter_id = p_voter_id;
  return json_build_object('registrado', true, 'username', v_username, 'paneton_id', v_paneton);
end;
$$;

-- 3c. Votar.
--    - La restricción UNIQUE(voter_id) evita duplicados aunque lleguen dos
--      peticiones simultáneas del mismo votante.
--    - UPDATE ... SET x = x + 1 es atómico entre votantes distintos.
--    - Todo ocurre en una única transacción.
create or replace function public.votar(p_paneton_id bigint, p_voter_id uuid)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  v_total  integer;
  v_previo bigint;
begin
  if p_paneton_id is null or p_voter_id is null then
    return json_build_object('ok', false, 'codigo', 'datos_invalidos');
  end if;

  if not exists (select 1 from votantes where id = p_voter_id) then
    return json_build_object('ok', false, 'codigo', 'no_registrado');
  end if;

  if not exists (select 1 from panetones where id = p_paneton_id and activo) then
    return json_build_object('ok', false, 'codigo', 'paneton_no_existe');
  end if;

  begin
    insert into votos (paneton_id, voter_id) values (p_paneton_id, p_voter_id);
  exception when unique_violation then
    select paneton_id into v_previo from votos where voter_id = p_voter_id;
    return json_build_object('ok', false, 'codigo', 'ya_voto', 'paneton_id', v_previo);
  end;

  update panetones
     set total_votos = total_votos + 1
   where id = p_paneton_id
  returning total_votos into v_total;

  return json_build_object('ok', true, 'paneton_id', p_paneton_id, 'total_votos', v_total);
end;
$$;

revoke all on function public.registrar_votante(uuid, text) from public;
revoke all on function public.mi_estado(uuid)               from public;
revoke all on function public.votar(bigint, uuid)           from public;
grant execute on function public.registrar_votante(uuid, text) to anon, authenticated;
grant execute on function public.mi_estado(uuid)               to anon, authenticated;
grant execute on function public.votar(bigint, uuid)           to anon, authenticated;

-- ---------------------------------------------------------------------
-- 4. Realtime: emitir cambios de panetones (contador de votos)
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
--    Compara el contador con el conteo real de la tabla votos.
-- ---------------------------------------------------------------------

create or replace view public.auditoria_votos
with (security_invoker = true) as
select p.id,
       p.nombre,
       p.total_votos,
       count(v.id)::int as votos_registrados
  from public.panetones p
  left join public.votos v on v.paneton_id = p.id
 group by p.id
 order by p.orden, p.id;

revoke all on public.auditoria_votos from anon, authenticated;


-- =====================================================================
--  Panetón Taste — Datos iniciales (cata a ciegas con 10 panetones)
--  Ejecutar DESPUÉS de schema.sql.
--  ⚠ Borra panetones, usuarios registrados y votos existentes.
--  La app muestra solo el número (columna "orden") y el nombre.
-- =====================================================================

truncate table public.votos, public.votantes, public.panetones restart identity cascade;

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
  ('Panetón Nº 10', '', 10);

-- ---------------------------------------------------------------------
-- Comandos útiles (descomentar y ejecutar cuando se necesiten)
-- ---------------------------------------------------------------------

-- Reiniciar votos y usuarios registrados, conservando los panetones:
-- truncate table public.votos, public.votantes restart identity;
-- update public.panetones set total_votos = 0;

-- Añadir un panetón más:
-- insert into public.panetones (nombre, descripcion, orden) values ('Panetón Nº 11', '', 11);

-- Ocultar un panetón sin borrarlo:
-- update public.panetones set activo = false where nombre = 'Panetón Nº 11';

-- Ver usuarios registrados y su voto:
-- select u.username, p.nombre as voto, v.created_at
--   from public.votantes u
--   left join public.votos v on v.voter_id = u.id
--   left join public.panetones p on p.id = v.paneton_id
--  order by u.created_at;

-- Revisar resultados / integridad:
-- select * from public.auditoria_votos;
