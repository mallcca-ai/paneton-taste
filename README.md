# 🎄 Panetón Taste — App de votación

Aplicación web (Next.js + Supabase) para la cata navideña de panetones de **Fluor**.

| Ruta | Para qué sirve |
| ---- | -------------- |
| `/` | **Votación:** la persona elige un seudónimo (solo la primera vez) y califica cada panetón del 1 al 10, con el nombre de cada panetón. Al final hay un botón **Ver resultados** que pide la contraseña del organizador. |
| `/configuracion?clave=…` | Organizador: corregir el nombre de un panetón u ocultarlo. |
| `/resultados?clave=…` (la clave es la contraseña del organizador) | Organizador: ranking en vivo. Los nombres ya son públicos. |

## Puesta en marcha en Supabase

En el SQL Editor:

1. [`supabase/reinicio-fluor.sql`](supabase/reinicio-fluor.sql), una sola vez. **Borra para siempre** seudónimos, notas, panetones y marcas.
2. [`supabase/panetones-fluor.sql`](supabase/panetones-fluor.sql): crea los 12 panetones con su nombre visible. Se puede repetir, siempre que aún no haya notas.
   Si ya habías ejecutado la versión anterior (con nombres secretos), usa [`supabase/nombres-visibles.sql`](supabase/nombres-visibles.sql): no borra votos.

3. [`supabase/clave-admin.sql`](supabase/clave-admin.sql): fija la contraseña del organizador (`123456789`), la que pide el botón de resultados.

4. [`supabase/borrar-votantes.sql`](supabase/borrar-votantes.sql): habilita el botón **Eliminar** de los resultados (borra a una persona, sus notas y las resta del ranking).

5. [`supabase/agregar-paneton.sql`](supabase/agregar-paneton.sql): habilita el formulario **Agregar un panetón** de los resultados (le asigna el siguiente número y aparece en la votación).
6. [`supabase/renombrar-paneton.sql`](supabase/renombrar-paneton.sql): habilita el botón **Editar** junto a cada panetón en los resultados (cambia su nombre sin perder los votos).

Las inscripciones de la etapa anterior quedan guardadas en la tabla `aportes` (la app ya no la usa).

En un proyecto Supabase nuevo, ejecuta antes y en este orden: `schema.sql`, `panel.sql` (reemplaza `__CLAVE__` por tu clave secreta) y `marcas.sql`. Si vuelves a ejecutar `panel.sql`, ejecuta después `marcas.sql`.


## Seguir editando desde el celular (Claude Code)

1. En la app de Claude (celular) → **Code** → conecta tu cuenta de GitHub (instala la app de Claude en GitHub) y elige el repositorio `mallcca-ai/paneton-taste`.
2. El archivo `.env` ya trae la URL y la clave **pública** de Supabase, así que la app corre sin configurar nada.
3. Cada cambio que se suba a `main` se publica solo en Vercel.
4. Lo que cambie la base de datos (archivos de `supabase/`) hay que pegarlo y ejecutarlo en el SQL Editor de Supabase; desde el repositorio no se puede.

> El repositorio es público: no guardes aquí contraseñas de base de datos, `service_role` ni tokens.

## Correr en local

```bash
npm install
cp .env.example .env.local   # NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_ANON_KEY
npm run dev
```

Nunca uses la `service_role` / `secret` key en esta app. Vercel despliega desde la rama `main`.

## Imprimibles

`npm run qr` genera el QR de la mesa y `npm run numeros -- 12` los números para las fuentes, en [`imprimible/`](imprimible/).
