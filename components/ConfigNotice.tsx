export default function ConfigNotice({ error }: { error: string }) {
  if (error === "config") {
    return (
      <div className="notice" role="alert">
        <strong>Falta configurar Supabase.</strong>
        <p>
          Define <code>NEXT_PUBLIC_SUPABASE_URL</code> y <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> en{" "}
          <code>.env.local</code> (local) o en <em>Settings → Environment Variables</em> (Vercel) y vuelve a
          desplegar.
        </p>
      </div>
    );
  }
  return (
    <div className="notice" role="alert">
      <strong>No se pudo conectar con la base de datos.</strong>
      <p>{error}</p>
    </div>
  );
}
