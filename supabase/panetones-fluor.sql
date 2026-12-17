-- =====================================================================
--  Panetón Taste · Fluor — LOS 12 PANETONES DE LA CATA
--  Ejecutar en Supabase → SQL Editor (después de reinicio-fluor.sql).
--
--  Crea los números 1 al 12 y reparte las marcas AL AZAR (la cata es a
--  ciegas). Qué número es cada marca solo se ve en /configuracion.
--
--  No toca las inscripciones (tabla aportes) ni los seudónimos ya
--  registrados. Se puede repetir para volver a sortear, pero se detiene
--  si ya hay notas, para no perder votos.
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
