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
