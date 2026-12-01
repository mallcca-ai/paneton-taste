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
