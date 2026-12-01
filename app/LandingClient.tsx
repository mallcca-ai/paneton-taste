"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import ConfigNotice from "@/components/ConfigNotice";
import Hero from "@/components/Hero";
import { EVENTO } from "@/lib/config";
import { getSupabase } from "@/lib/supabase";
import type { RegistroResultado } from "@/lib/types";
import { useVotante } from "@/lib/useVotante";
import { getVoterId, normalizarUsername, USERNAME_REGEX } from "@/lib/voter";

const MENSAJES: Record<string, string> = {
  usuario_existe: "Ese usuario ya está registrado. Elige otro nombre.",
  usuario_invalido: "Usa de 3 a 24 caracteres: letras, números, espacios, punto, guion o guion bajo.",
  datos_invalidos: "Escribe un nombre de usuario válido.",
};

export default function LandingClient() {
  const router = useRouter();
  const { estado, error } = useVotante();
  const [username, setUsername] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [mensaje, setMensaje] = useState<string | null>(null);

  const yaRegistrado = estado?.registrado === true;

  useEffect(() => {
    if (yaRegistrado) router.replace("/votar");
  }, [yaRegistrado, router]);

  async function registrar(e: FormEvent) {
    e.preventDefault();
    if (enviando) return;
    const nombre = normalizarUsername(username);
    if (!USERNAME_REGEX.test(nombre)) {
      setMensaje(MENSAJES.usuario_invalido);
      return;
    }
    setEnviando(true);
    setMensaje(null);
    try {
      const { data, error: rpcError } = await getSupabase().rpc("registrar_votante", {
        p_voter_id: getVoterId(),
        p_username: nombre,
      });
      if (rpcError) throw rpcError;
      const res = data as RegistroResultado;
      if (res.ok) {
        router.push("/votar");
      } else {
        setMensaje(MENSAJES[res.codigo] ?? MENSAJES.datos_invalidos);
      }
    } catch {
      setMensaje("No se pudo registrar tu usuario. Revisa tu conexión e inténtalo otra vez.");
    } finally {
      setEnviando(false);
    }
  }

  const chips = ["CATA A CIEGAS", "1 VOTO", ...(EVENTO.cierre ? [`CIERRA ${EVENTO.cierre}`] : [])];

  return (
    <>
      <Hero chips={chips} />

      {error ? (
        <div style={{ marginTop: 20 }}>
          <ConfigNotice error={error} />
        </div>
      ) : estado === null || yaRegistrado ? (
        <div className="skeleton reg-skeleton" aria-busy="true" />
      ) : (
        <form className="reg-card" onSubmit={registrar} noValidate>
          <span className="mono-label">PASO 1 DE 2</span>
          <h2>Primero, dinos quién eres</h2>
          <p className="reg-help">
            Elige un nombre de usuario para votar. Se registra en el momento y cada nombre es único.
          </p>
          <label className="field">
            <span>Nombre de usuario</span>
            <input
              type="text"
              value={username}
              onChange={(ev) => {
                setUsername(ev.target.value);
                setMensaje(null);
              }}
              placeholder="p. ej. maria.lopez"
              autoComplete="nickname"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              maxLength={24}
              aria-invalid={mensaje ? true : undefined}
              autoFocus
            />
          </label>
          {mensaje && (
            <span className="sheet-error" role="alert">
              {mensaje}
            </span>
          )}
          <button type="submit" className="btn btn-pine btn-lg btn-block" disabled={enviando || username.trim().length === 0}>
            {enviando ? "Registrando…" : "Entrar a votar"}
          </button>
          <p className="sheet-note">Solo usamos tu usuario para garantizar un voto por persona.</p>
        </form>
      )}
      <p className="tagline">✦ Keep calm and taste on ✦</p>
    </>
  );
}
