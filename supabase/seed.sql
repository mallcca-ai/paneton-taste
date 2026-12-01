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
