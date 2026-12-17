-- =====================================================================
--  Contraseña del organizador: 123456789
--  Es la que pide el botón "Ver resultados (admin)" al final de la
--  portada. También abre /resultados y /configuracion.
--  Ejecutar en Supabase → SQL Editor. No borra datos; se puede repetir.
--
--  Para usar otra contraseña (mínimo 8 caracteres), cambia el valor.
-- =====================================================================

update public.panel_config set clave = '123456789' where id;
