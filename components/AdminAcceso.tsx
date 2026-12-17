"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { getSupabase } from "@/lib/supabase";
import type { PanelResultado } from "@/lib/types";

/** Botón al final de la página: pide la contraseña del organizador y abre los resultados. */
export default function AdminAcceso() {
  const router = useRouter();
  const [abierto, setAbierto] = useState(false);
  const [pass, setPass] = useState("");
  const [error, setError] = useState("");
  const [verificando, setVerificando] = useState(false);

  async function entrar(e: FormEvent) {
    e.preventDefault();
    if (verificando || !pass) return;
    setVerificando(true);
    setError("");
    try {
      // La contraseña se comprueba en la base de datos: sin ella no hay resultados.
      const { data, error: rpcError } = await getSupabase().rpc("panel_resultados", { p_clave: pass });
      if (rpcError) throw rpcError;
      if ((data as PanelResultado).ok) router.push(`/resultados?clave=${encodeURIComponent(pass)}`);
      else setError("Contraseña incorrecta.");
    } catch {
      setError("No se pudo verificar. Revisa tu conexión e inténtalo otra vez.");
    } finally {
      setVerificando(false);
    }
  }

  return (
    <section className="admin-access">
      {!abierto ? (
        <button type="button" className="btn btn-line" onClick={() => setAbierto(true)}>
          Ver resultados (admin)
        </button>
      ) : (
        <form className="pass-form" onSubmit={entrar}>
          <input
            type="password"
            inputMode="numeric"
            autoComplete="off"
            autoFocus
            value={pass}
            onChange={(ev) => {
              setPass(ev.target.value);
              setError("");
            }}
            placeholder="Contraseña"
            aria-label="Contraseña del organizador"
            aria-invalid={error ? true : undefined}
          />
          <button type="submit" className="btn btn-pine" disabled={!pass || verificando}>
            {verificando ? "Verificando…" : "Entrar"}
          </button>
        </form>
      )}
      {error && (
        <span className="sheet-error" role="alert">
          {error}
        </span>
      )}
    </section>
  );
}
