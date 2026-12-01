# 🎄 Panetón Taste — App de votación

Aplicación web (Next.js + Supabase) para votar por el panetón favorito en la cata navideña de la oficina.
Diseñada primero para celular: se abre al escanear un QR y muestra al instante los panetones disponibles.

| Ruta         | Para qué sirve                                                                          |
| ------------- | --------------------------------------------------------------------------------------- |
| `/`           | Portada. Paso 1: la persona escribe su **nombre de usuario** y se registra en el momento. |
| `/votar`      | Paso 2: 10 panetones a ciegas (solo número). Se toca uno, se confirma y se registra el voto. |
| `/resultados` | Ranking en vivo (Supabase Realtime + refresco automático cada 15 s como respaldo).      |
| `/qr`         | Muestra la URL pública y genera el QR descargable (PNG / SVG) e imprimible, apuntando a `/`. |

**Registro y control de votos**

1. No hay usuarios previos: cada persona escribe un nombre de usuario (3–24 caracteres) y queda registrada en la tabla `votantes`. Los nombres son únicos sin distinguir mayúsculas.
2. El navegador guarda solo un identificador anónimo (UUID) en `localStorage`. El estado (usuario registrado y voto emitido) se consulta siempre en Supabase.
3. La tabla `votos` tiene `UNIQUE (voter_id)`: la base rechaza un segundo voto del mismo votante aunque lleguen dos clics a la vez.
4. Registrar usuario, consultar estado y votar se hacen con funciones RPC (`registrar_votante`, `mi_estado`, `votar`). `votar` inserta el voto e incrementa el contador (`total_votos = total_votos + 1`) en una sola transacción, sin condiciones de carrera.
5. Con RLS, el público solo puede **leer** panetones activos. No puede leer ni escribir `votantes` ni `votos` directamente, así que los nombres de usuario no se exponen.

> Es una votación amistosa: alguien que borre los datos del navegador podría registrarse con otro nombre y votar de nuevo. Para una oficina es suficiente.

---

## Estructura

```
app/
  layout.tsx            Layout y cabecera
  page.tsx              /  → portada y registro de usuario (LandingClient.tsx)
  votar/                /votar → votación (VotingClient.tsx)
  resultados/           /resultados
  qr/                   /qr
  globals.css           Estilos (paleta crema, verde pino, arándano, dorado)
components/             Header, Hero, Snow (nieve), Ornament, ConfigNotice
lib/
  config.ts             ← Título del evento, nombre de la empresa y logo
  supabase.ts           Cliente Supabase
  usePanetones.ts       Carga + suscripción en tiempo real
  useVotante.ts         Estado del votante desde Supabase
  voter.ts              Identificador anónimo en localStorage
public/ukha.png         ← Logo de la empresa (original en Diseño/UKHA.png)
supabase/
  schema.sql            Tablas, RLS, funciones RPC, realtime
  seed.sql              10 panetones a ciegas (editables)
  setup.sql             schema + seed juntos, para ejecutar de una vez
```

---

## (a) Crear el proyecto en Supabase y ejecutar el SQL

3. Atajo: copia todo el contenido de [`supabase/setup.sql`](supabase/setup.sql) (esquema + 10 panetones), pégalo y pulsa **Run**. Listo.
   Alternativa en dos pasos: primero [`supabase/schema.sql`](supabase/schema.sql) y luego [`supabase/seed.sql`](supabase/seed.sql) (en el seed puedes editar los panetones antes de ejecutarlo).
   ⚠ `seed.sql` / `setup.sql` borran los panetones, usuarios registrados y votos que existan. Úsalos para la carga inicial o para empezar de cero. Si cambias el seed, regenera `setup.sql` uniendo `schema.sql` + `seed.sql`.
   ⚠ `seed.sql` borra los panetones y votos que existan. Úsalo para la carga inicial o para empezar de cero.
5. Copia tus credenciales desde **Project Settings → API** (o **API Keys**):
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **anon public key** (o la **publishable key** en proyectos nuevos) → `NEXT_PUBLIC_SUPABASE_ANON_KEY`

   Nunca uses la `service_role` / `secret` key en esta app.

**Editar los panetones más adelante:** usa **Table Editor → panetones** en Supabase (columnas `nombre`, `descripcion`, `orden`, `imagen_url`, `activo`). Los cambios aparecen en la app al recargar. No modifiques `total_votos` a mano.

**Comandos útiles** (también están comentados al final de `seed.sql`):

```sql
-- Reiniciar solo los votos (por ejemplo, tras una prueba)
truncate table public.votos restart identity;
update public.panetones set total_votos = 0;

-- Revisar resultados y que el contador cuadre con los votos registrados
select * from public.auditoria_votos;
```

---

## (b) Correr en local

Requisitos: Node.js 20 o superior.

```bash
npm install
cp .env.example .env.local      # en Windows PowerShell: Copy-Item .env.example .env.local
```

Edita `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=tu-anon-o-publishable-key
NEXT_PUBLIC_SITE_URL=
```

```bash
npm run dev          # http://localhost:3000
npm run build        # verifica que compile para producción
npm run typecheck    # comprobación de TypeScript
```

Para probar desde tu celular en la misma red Wi-Fi: `npm run dev -- -H 0.0.0.0` y abre `http://IP-DE-TU-PC:3000`.

> 💡 Si el proyecto está dentro de OneDrive, conviene excluir la carpeta `node_modules` de la sincronización (o mover el proyecto fuera de OneDrive) para que no se sincronicen miles de archivos.

### Personalizar marca

- **Logo:** reemplaza `public/ukha.png` por el logo de la empresa (cuadrado; se muestra dentro de una insignia verde, así que un logo con letras blancas y fondo transparente se ve bien). Si usas otro nombre de archivo, cambia `logoSrc` en `lib/config.ts`.
- **Textos:** título del evento, subtítulo y nombre de la empresa en `lib/config.ts`.
- **Colores:** variables CSS al inicio de `app/globals.css` (`:root`).

---

## (c) Subir a GitHub y desplegar en Vercel

1. Crea un repositorio vacío en GitHub (por ejemplo, `paneton-taste`).
2. Desde la carpeta del proyecto:

   ```bash
   git init
   git add .
   git commit -m "Panetón Taste: app de votación"
   git branch -M main
   git remote add origin https://github.com/TU-USUARIO/paneton-taste.git
   git push -u origin main
   ```

   `.env.local` está en `.gitignore`, así que tus claves **no** se suben.

3. En <https://vercel.com> → **Add New… → Project** → importa el repositorio. Vercel detecta Next.js automáticamente (no cambies los comandos de build).
4. Antes de pulsar **Deploy**, abre **Environment Variables** y añade:

   | Nombre                          | Valor                                            |
   | ------------------------------- | ------------------------------------------------ |
   | `NEXT_PUBLIC_SUPABASE_URL`      | Project URL de Supabase                          |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon / publishable key                           |
   | `NEXT_PUBLIC_SITE_URL`          | (opcional) `https://paneton-taste.vercel.app`    |

5. Pulsa **Deploy**. Si añades o cambias variables después, ve a **Deployments → ⋯ → Redeploy**: las variables `NEXT_PUBLIC_*` se incorporan al compilar.
6. (Opcional) En **Settings → Domains** puedes asignar un dominio más corto o fácil de recordar.

---

## (d) Generar e imprimir el QR del evento

1. Abre `https://TU-APP.vercel.app/qr` **en la URL de producción** (no en localhost; si no, el QR apuntaría a tu computadora).
2. Revisa que la URL mostrada sea la correcta. Puedes editarla en el campo de texto; el QR se regenera al instante.
3. Elige una opción:
   - **Descargar PNG** (1200 × 1200 px): para pegar en una presentación, un correo o Teams.
   - **Descargar SVG**: vectorial, ideal para imprentas o carteles grandes.
   - **Imprimir**: genera un póster A4 con título, QR y la frase "Escanea y vota". En el diálogo de impresión, desactiva encabezados y pies de página.
4. **Prueba el QR** con dos o tres celulares distintos antes del evento. Luego reinicia los votos de prueba con el SQL de la sección (a).

**Consejo para el día del evento:** proyecta `/resultados` en una pantalla. Se actualiza en vivo a medida que llegan los votos.

---

## Solución de problemas

| Síntoma                                         | Causa probable / solución                                                                                       |
| ----------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| "Falta configurar Supabase"                     | Faltan las variables de entorno. En Vercel, añádelas y haz **Redeploy**.                                         |
| La lista sale vacía                             | No se ejecutó `seed.sql`, o los panetones tienen `activo = false`.                                               |
| Error al votar (`function votar does not exist`) | No se ejecutó `schema.sql` completo. Vuelve a ejecutarlo: es idempotente.                                       |
| Resultados no dicen "En vivo"                   | Realtime no está activo para `panetones`. Ejecuta de nuevo la sección 4 de `schema.sql`. Mientras tanto, la página se refresca cada 15 s. |
| Quiero dejar votar de nuevo a un dispositivo    | Borra los datos del sitio en ese navegador **y** elimina su fila en la tabla `votos` (además, resta 1 a `total_votos`). |
