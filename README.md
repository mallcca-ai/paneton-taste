# 🎄 Panetón Taste — App de votación

Aplicación web (Next.js + Supabase) para la cata navideña de panetones de **Fluor**.

| Ruta | Para qué sirve |
| ---- | -------------- |
| `/` | **Votación:** la persona elige un seudónimo (solo la primera vez) y califica cada panetón del 1 al 10, a ciegas y por número. Al final hay un botón **Ver resultados (admin)** que pide la contraseña del organizador. |
| `/configuracion?clave=…` | Organizador: qué marca es cada número (se puede reordenar o sortear de nuevo). |
| `/resultados?clave=…` (la clave es la contraseña del organizador) | Organizador: ranking en vivo. **Revelar nombres** pide la contraseña `PASS_REVELAR` de `app/resultados/ResultsClient.tsx`. |

## Puesta en marcha en Supabase

En el SQL Editor:

1. [`supabase/reinicio-fluor.sql`](supabase/reinicio-fluor.sql), una sola vez. **Borra para siempre** seudónimos, notas, panetones y marcas.
2. [`supabase/panetones-fluor.sql`](supabase/panetones-fluor.sql): crea los 12 números y sortea las marcas. Se puede repetir para volver a sortear, siempre que aún no haya notas.

3. [`supabase/clave-admin.sql`](supabase/clave-admin.sql): fija la contraseña del organizador (`123456789`), la que pide el botón de resultados.

Las inscripciones de la etapa anterior quedan guardadas en la tabla `aportes` (la app ya no la usa).

En un proyecto Supabase nuevo, ejecuta antes y en este orden: `schema.sql`, `panel.sql` (reemplaza `__CLAVE__` por tu clave secreta) y `marcas.sql`. Si vuelves a ejecutar `panel.sql`, ejecuta después `marcas.sql`.


## Correr en local

```bash
npm install
cp .env.example .env.local   # NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_ANON_KEY
npm run dev
```

Nunca uses la `service_role` / `secret` key en esta app. Vercel despliega desde la rama `main`.

## Imprimibles

`npm run qr` genera el QR de la mesa y `npm run numeros -- 12` los números para las fuentes, en [`imprimible/`](imprimible/).
