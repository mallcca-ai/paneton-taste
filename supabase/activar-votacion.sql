-- =====================================================================
--  ACTIVAR LA VOTACIÓN (todo en uno): copiar y pegar TODO en el SQL Editor
--  de Supabase y pulsar Run.
--
--  1) Crea los 12 panetones con las marcas sorteadas al azar.
--  2) Fija la contraseña del organizador: 123456789.
--  No toca las inscripciones ni los seudónimos. Se detiene si ya hay notas.
-- =====================================================================

do $$
declare
  r    record;
  v_id bigint;
begin
  if exists (select 1 from public.calificaciones) then
    raise exception 'Ya hay notas registradas: no se reemplazaron los panetones.';
  end if;

  truncate table public.panetones restart identity cascade;  -- las marcas se borran en cascada

  for r in
    select marca, (row_number() over (order by random()))::int as n
      from unnest(array[
        'Panetón Bimbo',
        'Panetón Todinno',
        'Panetón La Tiendecita',
        'Panetón La Núñez',
        'Panetón Blanca Flor',
        'Panetón San Jorge – Poesía',
        'Panetón Protón – Proteico',
        'Panetón D''Onofrio – Chocotón',
        'Panetón Altalo',
        'Panetón Buon Natale',
        'Panetón Donofrio Tradicional',
        'Panetón de la Mora'
      ]) as marca
     order by 2
  loop
    insert into public.panetones (nombre, orden) values ('Panetón Nº ' || r.n, r.n) returning id into v_id;
    insert into public.paneton_marcas (paneton_id, marca) values (v_id, r.marca);
  end loop;

  -- La app ya no usa la fase de inscripciones; se deja en "votación" por coherencia.
  if to_regclass('public.evento') is not null then
    update public.evento set votacion_abierta = true where id;
  end if;
end;
$$;

-- Contraseña del organizador
update public.panel_config set clave = '123456789' where id;
