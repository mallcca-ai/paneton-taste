"use client";

import { useRouter } from "next/navigation";
import { Fragment, useEffect, useState, type FormEvent } from "react";
import ConfigNotice from "@/components/ConfigNotice";
import { getSupabase } from "@/lib/supabase";
import type { RegistroResultado } from "@/lib/types";
import { useEvento, type Aporte } from "@/lib/useEvento";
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
          <span className="mono-label">LA VOTACIÓN ESTÁ ABIERTA</span>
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
          <p className="sheet-note">Solo sirve para que cada persona tenga sus propias notas.</p>
        </form>
      )}
    </>
  );
}

const AVISOS: Record<string, string> = {
  repetido: "Ese panetón ya está anotado. Elige otra marca o sabor.",
  cerrado: "Las inscripciones ya se cerraron.",
  datos_invalidos: "Escribe tu nombre (2 a 30 letras) y la marca del panetón (2 a 50).",
};

function Inscripcion({ aportes, recargar }: { aportes: Aporte[]; recargar: () => Promise<void> }) {
  const [nombre, setNombre] = useState("");
  const [marca, setMarca] = useState("");
  const [detalle, setDetalle] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [anotado, setAnotado] = useState("");

  async function anotar(e: FormEvent) {
    e.preventDefault();
    if (enviando) return;
    setEnviando(true);
    setMensaje(null);
    setAnotado("");
    try {
      const { data, error } = await getSupabase().rpc("anotar_paneton", {
        p_nombre: nombre,
        p_marca: marca,
        p_detalle: detalle,
      });
      if (error) throw error;
      const res = data as { ok: boolean; codigo?: string };
      if (res.ok) {
        setAnotado(`✓ Anotado: ${marca.trim()}. ¡Gracias, ${nombre.trim()}!`);
        setMarca("");
        setDetalle("");
      } else {
        setMensaje(AVISOS[res.codigo ?? ""] ?? AVISOS.datos_invalidos);
      }
      await recargar();
    } catch {
      setMensaje("No se pudo anotar. Revisa tu conexión e inténtalo otra vez.");
    } finally {
      setEnviando(false);
    }
  }

  const campos = [
    { etiqueta: "Tu nombre o seudónimo", valor: nombre, poner: setNombre, max: 30, ejemplo: "p. ej. Rodolfo" },
    { etiqueta: "Marca del panetón que traerás", valor: marca, poner: setMarca, max: 50, ejemplo: "p. ej. Donofrio" },
    { etiqueta: "Sabor o detalle (opcional)", valor: detalle, poner: setDetalle, max: 50, ejemplo: "p. ej. con chips de chocolate" },
  ];

  return (
    <>
      <form className="reg-card" onSubmit={anotar} noValidate>
        <span className="mono-label">ANTES DE COMPRAR, MIRA LA LISTA</span>
        <h1>¿Qué panetón traerás?</h1>
        {campos.map((c, i) => (
          <Fragment key={c.etiqueta}>
            <label className="field">
              <span>{c.etiqueta}</span>
              <input
                type="text"
                value={c.valor}
                maxLength={c.max}
                placeholder={c.ejemplo}
                onChange={(ev) => {
                  c.poner(ev.target.value);
                  setMensaje(null);
                }}
              />
            </label>
            {i === 0 && (
              <div className="chips-row" aria-label="Ideas de seudónimo">
                {SUGERENCIAS.map((idea) => (
                  <button
                    key={idea}
                    type="button"
                    className="chip-btn"
                    onClick={() => {
                      setNombre(idea);
                      setMensaje(null);
                    }}
                  >
                    {idea}
                  </button>
                ))}
              </div>
            )}
          </Fragment>
        ))}
        {mensaje && (
          <span className="sheet-error" role="alert">
            {mensaje}
          </span>
        )}
        {anotado && (
          <span className="ok-note" role="status">
            {anotado}
          </span>
        )}
        <button type="submit" className="btn btn-pine btn-lg btn-block" disabled={enviando || !nombre.trim() || !marca.trim()}>
          {enviando ? "Anotando…" : "Anotar mi panetón"}
        </button>
      </form>

      <section className="list-card">
        <h2>Ya están anotados ({aportes.length})</h2>
        {aportes.length === 0 ? (
          <p className="muted">Todavía no hay ninguno. ¡Anota el primero!</p>
        ) : (
          <ol className="rank-list">
            {aportes.map((a) => (
              <li key={a.id} className="list-row">
                <span className="list-brand">
                  {a.marca}
                  {a.detalle && <span className="muted"> · {a.detalle}</span>}
                </span>
                <span className="list-who">Trae {a.nombre}</span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </>
  );
}

export default function HomeClient() {
  const { abierta, aportes, error, recargar } = useEvento();

  if (error && abierta === null) return <ConfigNotice error={error} />;
  if (abierta === null) return <div className="skeleton reg-skeleton" aria-busy="true" />;
  return abierta ? <Registro /> : <Inscripcion aportes={aportes} recargar={recargar} />;
}
