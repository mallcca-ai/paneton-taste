"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import ConfigNotice from "@/components/ConfigNotice";
import Countdown from "@/components/Countdown";
import Hero from "@/components/Hero";
import { useApertura } from "@/lib/apertura";
import { getSupabase } from "@/lib/supabase";
import type { RegistroResultado } from "@/lib/types";
import { useVotante } from "@/lib/useVotante";
import { getVoterId, normalizarUsername, USERNAME_REGEX } from "@/lib/voter";

const MENSAJES: Record<string, string> = {
  usuario_existe: "Ese seudónimo ya está en uso. Elige otro.",
  usuario_invalido: "Usa de 3 a 24 caracteres: letras, números, espacios, punto, guion o guion bajo.",
  datos_invalidos: "Escribe un seudónimo válido.",
};

const SUGERENCIAS = ["El Grinch", "Santa Claus", "Rodolfo", "Duende Goloso", "Mr. Panetón"];

function Registro() {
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
      setMensaje("No se pudo registrar tu seudónimo. Revisa tu conexión e inténtalo otra vez.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <>
      {error ? (
        <div style={{ marginTop: 20 }}>
          <ConfigNotice error={error} />
        </div>
      ) : estado === null || yaRegistrado ? (
        <div className="skeleton reg-skeleton" aria-busy="true" />
      ) : (
        <form className="reg-card" onSubmit={registrar} noValidate>
          <span className="mono-label">PASO 1 DE 2</span>
          <h2>Elige tu seudónimo</h2>
          <p className="reg-help">
            No necesitas dar tu nombre real: inventa un apodo divertido para votar. Se registra en el momento y no puede repetirse.
          </p>
          <label className="field">
            <span>Tu seudónimo</span>
            <input
              type="text"
              value={username}
              onChange={(ev) => {
                setUsername(ev.target.value);
                setMensaje(null);
              }}
              placeholder="p. ej. El Grinch"
              autoComplete="nickname"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              maxLength={24}
              aria-invalid={mensaje ? true : undefined}
              autoFocus
            />
          </label>
          <div className="chips-row" aria-label="Ideas de seudónimo">
            {SUGERENCIAS.map((s) => (
              <button
                key={s}
                type="button"
                className="chip-btn"
                onClick={() => {
                  setUsername(s);
                  setMensaje(null);
                }}
              >
                {s}
              </button>
            ))}
          </div>
          {mensaje && (
            <span className="sheet-error" role="alert">
              {mensaje}
            </span>
          )}
          <button type="submit" className="btn btn-pine btn-lg btn-block" disabled={enviando || username.trim().length === 0}>
            {enviando ? "Registrando…" : "Entrar a votar"}
          </button>
          <p className="sheet-note">Solo sirve para que cada persona tenga sus propias notas. Tu seudónimo no se muestra en el ranking.</p>
        </form>
      )}
    </>
  );
}

const CHIPS = ["CATA A CIEGAS", "NOTAS DEL 1 AL 10"];

export default function LandingClient() {
  const ap = useApertura();

  return (
    <>
      <Hero chips={CHIPS} />
      {!ap.listo ? (
        <div className="skeleton reg-skeleton" aria-busy="true" />
      ) : ap.puedePasar ? (
        <>
          {ap.prueba && !ap.abierto && (
            <p className="test-note" role="status">
              MODO PRUEBA · la votación aún no está abierta al público
            </p>
          )}
          <Registro />
        </>
      ) : (
        <Countdown restante={ap.restante} />
      )}
      <p className="tagline">✦ Keep calm and taste on ✦</p>
    </>
  );
}
