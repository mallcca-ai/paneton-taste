# 🎄 Panetón Taste — App de votación

Aplicación web (Next.js + Supabase) para votar por el panetón favorito en la cata navideña de la oficina.
Diseñada primero para celular: se abre al escanear un QR, se elige un seudónimo y se califica cada panetón.

| Ruta         | Para qué sirve                                                                          |
| ------------- | --------------------------------------------------------------------------------------- |
| `/`           | Portada: cuenta regresiva hasta la apertura (2 dic 2026, 4:00 p. m., hora de Lima). Después: Paso 1: la persona elige un **seudónimo** (p. ej. "El Grinch"; no hace falta su nombre real) y se registra en el momento. |
| `/votar`      | Paso 2: 10 panetones a ciegas (solo número). Se pone una nota del 1 al 10 a cada uno; se guarda al tocar y se puede cambiar. |
| `/resultados?clave=…` | **Panel privado** (sin enlace en la app): inscritos, ranking de panetones por puntos, promedio o más probados y quién ha catado más. Se actualiza cada 4 s. |

**Registro y notas**

1. No hay usuarios previos: cada persona elige un seudónimo (3–24 caracteres, no hace falta su nombre real) y queda registrada en la tabla `votantes`. Los seudónimos son únicos sin distinguir mayúsculas.
2. El navegador guarda solo un identificador anónimo (UUID) en `localStorage`. El estado (seudónimo y notas) se consulta siempre en Supabase.
3. Cada persona pone **una nota de 1 a 10 a cada panetón**. La tabla `calificaciones` tiene `UNIQUE (voter_id, paneton_id)` y `CHECK (puntaje BETWEEN 1 AND 10)`: no puede haber dos notas de la misma persona al mismo panetón.
4. Todo se escribe con funciones RPC (`registrar_votante`, `mi_estado`, `calificar`). `calificar` guarda la nota y ajusta los contadores del panetón (`total_votos` y `suma_puntos`) en una sola transacción, sin condiciones de carrera. Una nota se puede cambiar (el contador se corrige con la diferencia) o quitar tocando de nuevo el mismo número (`borrar_calificacion`; en una base ya creada, ejecuta `supabase/borrar-nota.sql`).
5. **Ranking** = `suma_puntos / total_votos` (promedio). Desempate: más notas recibidas, luego número de panetón.
6. Con RLS, el público solo puede **leer** panetones activos. No puede leer ni escribir `votantes` ni `calificaciones` directamente, así que los seudónimos y las notas individuales no se exponen.

> Es una votación amistosa: alguien que borre los datos del navegador podría registrarse con otro seudónimo y calificar de nuevo. Para una oficina es suficiente.

---

## Cuenta regresiva y acceso de prueba

- Hasta la hora de apertura, `/` solo muestra el contador; `/votar` y `/resultados` redirigen a `/`. El QR para la mesa se genera aparte (ver sección d).
- A la hora indicada, la portada pasa sola a la pantalla de registro, sin recargar.
- La fecha está en `NEXT_PUBLIC_FECHA_APERTURA` (ISO con zona horaria, por defecto `2026-12-02T16:00:00-05:00`). Para cambiarla, edita la variable (en `.env.local` y en Vercel) y vuelve a desplegar.
- **Acceso de prueba para el organizador:** define `NEXT_PUBLIC_ACCESO_PRUEBA=un-codigo` y abre `https://TU-APP/?acceso=un-codigo` una vez en tu navegador. Desde entonces ese navegador se salta el contador y puede registrarse y votar (aparece la etiqueta "MODO PRUEBA"). `/?acceso=salir` lo desactiva.
- El control de la fecha ocurre en el navegador (usa el reloj del dispositivo) y el código viaja en el JavaScript público: sirve para ordenar el evento, no es una barrera de seguridad.
- Los datos de prueba quedan en la base. Antes del evento, límpialos con `supabase/seed.sql` (borra todo) o con el bloque de limpieza comentado al final de ese archivo.

---

## Capacidad (20 personas a la vez)

Una simulación con 20 personas simultáneas (200 notas lanzadas en el mismo instante, nombres repetidos y dobles envíos) no produjo errores ni duplicados, y los contadores quedaron consistentes. Puntos a tener en cuenta:

- **Supabase gratis** pausa el proyecto tras 7 días sin actividad: entra al panel o abre la app unos días antes del evento.
- **Vercel Hobby** es para uso personal/no comercial; para un evento de empresa, revisa su política o usa un plan Pro.
- Las páginas son estáticas y las escrituras son funciones SQL cortas: 20 personas son una carga mínima para ambos.
- Si el Wi-Fi de la oficina bloquea WebSockets, el ranking se sigue actualizando cada 15 s.

---

## Panel privado de resultados

1. Copia `supabase/panel.sql`, reemplaza `__CLAVE__` por una clave secreta y ejecútalo en el SQL Editor (no borra datos). Guarda la versión con tu clave como `supabase/panel.local.sql` (no se sube a GitHub).
2. Abre `https://TU-APP/resultados?clave=TU-CLAVE`. Sin la clave correcta la página no muestra datos.
3. El panel muestra seudónimos: compártelo solo con quien corresponda.

---

### Marcas secretas (/configuracion)

Después de `panel.sql`, ejecuta `supabase/marcas.sql` (no borra votos): sortea las marcas en los números 1–11 y oculta el 12. Edítalo en `/configuracion?clave=TU-CLAVE`. En el panel, el botón **Revelar nombres** pide una contraseña (`PASS_REVELAR` en `app/resultados/ResultsClient.tsx`) y muestra la marca de cada número. Si vuelves a ejecutar `panel.sql`, ejecuta después `marcas.sql`.

---

## Estructura

```
app/
  layout.tsx            Layout y cabecera
  page.tsx              /  → portada y registro de usuario (LandingClient.tsx)
  votar/                /votar → votación (VotingClient.tsx)
  resultados/           /resultados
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
4. Copia tus credenciales desde **Project Settings → API** (o **API Keys**):
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **anon public key** (o la **publishable key** en proyectos nuevos) → `NEXT_PUBLIC_SUPABASE_ANON_KEY`

   Nunca uses la `service_role` / `secret` key en esta app.

**Editar los panetones más adelante:** usa **Table Editor → panetones** en Supabase (columnas `nombre`, `descripcion`, `orden`, `imagen_url`, `activo`). Los cambios aparecen en la app al recargar. No modifiques `total_votos` a mano.

**Comandos útiles** (también están comentados al final de `seed.sql`):

```sql
-- Reiniciar notas y seudónimos (por ejemplo, tras una prueba)
truncate table public.calificaciones, public.votantes restart identity;
update public.panetones set total_votos = 0, suma_puntos = 0;

-- Revisar resultados y que el contador cuadre con los votos registrados
select * from public.auditoria_votos;   -- contadores vs. notas reales, con promedio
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
   | `NEXT_PUBLIC_FECHA_APERTURA`    | (opcional) `2026-12-02T16:00:00-05:00`            |
   | `NEXT_PUBLIC_ACCESO_PRUEBA`     | (opcional) tu código de acceso de prueba         |

5. Pulsa **Deploy**. Si añades o cambias variables después, ve a **Deployments → ⋯ → Redeploy**: las variables `NEXT_PUBLIC_*` se incorporan al compilar.
6. (Opcional) En **Settings → Domains** puedes asignar un dominio más corto o fácil de recordar.

---

## (d) Generar e imprimir el QR para la mesa

La app ya no tiene página de QR: se genera con un script y queda listo para imprimir en la carpeta [`imprimible/`](imprimible/).

```bash
npm run qr                          # apunta a https://paneton-taste.vercel.app
npm run qr -- https://otra-url.app  # si cambias de dominio
```

Archivos generados:

| Archivo | Uso |
| ------- | --- |
| `imprimible/qr-mesa.pdf` | **Para imprimir.** Página 1: una tarjeta grande (A4). Página 2: cuatro tarjetas A6 para recortar con líneas guía. |
| `imprimible/qr-mesa.html` | Misma versión en HTML (si prefieres imprimir desde el navegador: A4, sin márgenes, con "gráficos de fondo"). |
| `imprimible/qr.png` / `qr.svg` | Solo el código QR (PNG 1200 px y vectorial), para insertarlo en otro diseño. |

Consejos: imprime a 100 % de escala (sin "ajustar a página"), en papel mate si es posible, y **prueba el QR con dos o tres celulares** antes del evento. Antes de la apertura, el QR mostrará la cuenta regresiva.

---

## Solución de problemas

| Síntoma                                         | Causa probable / solución                                                                                       |
| ----------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| "Falta configurar Supabase"                     | Faltan las variables de entorno. En Vercel, añádelas y haz **Redeploy**.                                         |
| La lista sale vacía                             | No se ejecutó `seed.sql`, o los panetones tienen `activo = false`.                                               |
| Error al calificar (`function calificar does not exist`) | No se ejecutó `schema.sql` completo. Vuelve a ejecutarlo: es idempotente.                                       |
| Resultados no dicen "En vivo"                   | Realtime no está activo para `panetones`. Ejecuta de nuevo la sección 4 de `schema.sql`. Mientras tanto, la página se refresca cada 15 s. |
| Quiero que alguien califique de nuevo           | Elimina su fila en `votantes` (Table Editor); sus notas se borran en cascada. Luego ejecuta el bloque de reinicio de contadores o recalcula desde `auditoria_votos`. |

## Números para las fuentes

`npm run numeros` genera [`imprimible/numeros-fuentes.pdf`](imprimible/numeros-fuentes.pdf): círculos numerados del 1 al 12 para recortar (páginas 1–2: 9 cm; página 3: 6 cm). Para otra cantidad: `npm run numeros -- 15`. Imprime al 100 % de escala.
