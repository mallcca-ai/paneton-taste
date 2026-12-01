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

create table if not exists public.votos (
  id          bigint generated always as identity primary key,
  paneton_id  bigint      not null references public.panetones (id) on delete cascade,
  voter_id    uuid        not null,
  created_at  timestamptz not null default now(),
  -- Un único voto por navegador/dispositivo (identificador guardado en localStorage)
  constraint votos_voter_id_unique unique (voter_id)
);

create index if not exists votos_paneton_id_idx on public.votos (paneton_id);
create index if not exists panetones_orden_idx  on public.panetones (orden, id);

-- ---------------------------------------------------------------------
-- 2. Row Level Security
--    - panetones: lectura pública de los activos; sin escritura directa.
--    - votos: sin acceso directo (solo a través de la función votar()).
-- ---------------------------------------------------------------------

alter table public.panetones enable row level security;
alter table public.votos     enable row level security;

drop policy if exists "Panetones activos visibles para todos" on public.panetones;
create policy "Panetones activos visibles para todos"
  on public.panetones
  for select
  to anon, authenticated
  using (activo = true);

-- Sin políticas en votos => anon/authenticated no pueden leer ni escribir directamente.

revoke insert, update, delete on public.panetones from anon, authenticated;
revoke all on public.votos from anon, authenticated;

-- ---------------------------------------------------------------------
-- 3. Función RPC atómica para votar
--    - Inserta el voto (la restricción UNIQUE evita duplicados aunque
--      lleguen dos peticiones simultáneas del mismo navegador).
--    - Incrementa el contador con UPDATE ... SET x = x + 1 (atómico,
--      sin condiciones de carrera entre votantes distintos).
--    - Todo ocurre en una única transacción.
-- ---------------------------------------------------------------------

create or replace function public.votar(p_paneton_id bigint, p_voter_id uuid)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  v_total integer;
  v_previo bigint;
begin
  if p_paneton_id is null or p_voter_id is null then
    return json_build_object('ok', false, 'codigo', 'datos_invalidos');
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

revoke all on function public.votar(bigint, uuid) from public;
grant execute on function public.votar(bigint, uuid) to anon, authenticated;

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
--  Panetón Taste — Datos iniciales
--  Ejecutar DESPUÉS de schema.sql.
--  ⚠ Borra los panetones y votos existentes y carga la lista de abajo.
--  Edita nombres, descripciones y orden a tu gusto antes de ejecutar.
-- =====================================================================

truncate table public.votos, public.panetones restart identity cascade;

insert into public.panetones (nombre, descripcion, orden) values
  ('Panetón Nº 1', '', 1),
  ('Panetón Nº 2', '', 2),
  ('Panetón Nº 3', '', 3),
  ('Panetón Nº 4', '', 4),
  ('Panetón Nº 5', '', 5);

-- ---------------------------------------------------------------------
-- Comandos útiles (descomentar y ejecutar cuando se necesiten)
-- ---------------------------------------------------------------------

-- Reiniciar SOLO los votos, conservando los panetones:
-- truncate table public.votos restart identity;
-- update public.panetones set total_votos = 0;

-- Añadir un panetón más:
-- insert into public.panetones (nombre, descripcion, orden) values ('Panetón Nº 6', '', 6);

-- Ocultar un panetón sin borrarlo:
-- update public.panetones set activo = false where nombre = 'Panetón Nº 6';

-- Revisar resultados / integridad:
-- select * from public.auditoria_votos;
