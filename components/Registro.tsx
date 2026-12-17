"use client";

import { useState, type FormEvent } from "react";
import { getSupabase } from "@/lib/supabase";
import type { RegistroResultado } from "@/lib/types";
import { getVoterId, normalizarUsername, USERNAME_REGEX } from "@/lib/voter";

const MENSAJES: Record<string, string> = {
  usuario_existe: "Ese seudónimo ya está en uso. Elige otro.",
  usuario_invalido: "Usa de 3 a 24 caracteres: letras, números, espacios, punto, guion o guion bajo.",
  datos_invalidos: "Escribe un seudónimo válido.",
};

const SUGERENCIAS = ["El Grinch", "Santa Claus", "Rodolfo", "Duende Goloso", "Mr. Panetón"];

/** Paso previo a votar: cada persona elige un seudónimo (no hace falta su nombre real). */
export default function Registro({ onRegistrado }: { onRegistrado: () => void }) {
  const [username, setUsername] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [mensaje, setMensaje] = useState<string | null>(null);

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
      const { data, error } = await getSupabase().rpc("registrar_votante", {
        p_voter_id: getVoterId(),
        p_username: nombre,
      });
      if (error) throw error;
      const res = data as RegistroResultado;
      if (res.ok) onRegistrado();
      else setMensaje(MENSAJES[res.codigo] ?? MENSAJES.datos_invalidos);
    } catch {
      setMensaje("No se pudo registrar tu seudónimo. Revisa tu conexión e inténtalo otra vez.");
    } finally {
      setEnviando(false);
    }
  }

  return (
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
      <p className="sheet-note">Solo sirve para que cada persona tenga sus propias notas.</p>
    </form>
  );
}
