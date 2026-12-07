# 🎄 Panetón Taste — App de votación

Aplicación web (Next.js + Supabase) para la cata navideña de panetones de **Fluor**.

| Ruta | Para qué sirve |
| ---- | -------------- |
| `/` | **Inscripciones:** nombre o seudónimo y panetón que se traerá, con la lista de los ya anotados (no admite repetidos). **Votación abierta:** registro de seudónimo para votar. |
| `/votar` | Cata a ciegas: panetones identificados solo por número, nota del 1 al 10. |
| `/configuracion?clave=…` | Organizador: abre la votación (sortea los números), muestra qué número va en cada panetón y permite volver a inscripciones si aún no hay votos. |
| `/resultados?clave=…` | Organizador: ranking en vivo. **Revelar nombres** pide la contraseña `PASS_REVELAR` de `app/resultados/ResultsClient.tsx`. |

## Puesta en marcha en Supabase

En el SQL Editor, una sola vez: [`supabase/reinicio-fluor.sql`](supabase/reinicio-fluor.sql). **Borra para siempre** seudónimos, notas, panetones y marcas.

En un proyecto Supabase nuevo, ejecuta antes y en este orden: `schema.sql`, `panel.sql` (reemplaza `__CLAVE__` por tu clave secreta) y `marcas.sql`. Si vuelves a ejecutar `panel.sql`, ejecuta después `marcas.sql`.

Para corregir o borrar una inscripción: **Table Editor → aportes** (antes de abrir la votación).

## Correr en local

```bash
npm install
cp .env.example .env.local   # NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_ANON_KEY
npm run dev
```

Nunca uses la `service_role` / `secret` key en esta app. Vercel despliega desde la rama `main`.

## Imprimibles

`npm run qr` genera el QR de la mesa y `npm run numeros -- 12` los números para las fuentes, en [`imprimible/`](imprimible/).
