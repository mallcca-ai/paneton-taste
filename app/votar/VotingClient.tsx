"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import ConfigNotice from "@/components/ConfigNotice";
import Hero from "@/components/Hero";
import Ornament from "@/components/Ornament";
import { EVENTO } from "@/lib/config";
import { getSupabase } from "@/lib/supabase";
import type { Paneton, VotarResultado } from "@/lib/types";
import { usePanetones } from "@/lib/usePanetones";
import { useVotante } from "@/lib/useVotante";
import { getVoterId } from "@/lib/voter";

const numero = (p: Paneton, i: number) => p.orden || i + 1;
const esVerde = (i: number) => i % 2 === 1;

export default function VotingClient() {
  const router = useRouter();
  const { panetones, cargando, error, enVivo } = usePanetones({ live: true });
  const { estado, error: errorEstado, setEstado } = useVotante();
  const [pantalla, setPantalla] = useState<"votar" | "gracias">("votar");
  const [horaVoto, setHoraVoto] = useState("");
  const [elegido, setElegido] = useState<Paneton | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [errorVoto, setErrorVoto] = useState<string | null>(null);

  const registrado = estado?.registrado === true ? estado : null;

  // Sin registro => volver a la portada para ingresar el usuario.
  useEffect(() => {
    if (estado && !estado.registrado) router.replace("/");
  }, [estado, router]);

  const votoId = registrado?.paneton_id ?? null;
  const votado = panetones.find((p) => p.id === votoId) ?? null;

  function cerrarHoja() {
    if (!enviando) {
      setElegido(null);
      setErrorVoto(null);
    }
  }

  async function confirmar() {
    if (!elegido || !registrado || enviando) return;
    setEnviando(true);
    setErrorVoto(null);
    try {
      const { data, error: rpcError } = await getSupabase().rpc("votar", {
        p_paneton_id: elegido.id,
        p_voter_id: getVoterId(),
      });
      if (rpcError) throw rpcError;
      const res = data as VotarResultado;

      if (res.ok) {
        setEstado({ ...registrado, paneton_id: elegido.id });
        setHoraVoto(new Date().toLocaleTimeString("es", { hour: "2-digit", minute: "2-digit" }));
        setPantalla("gracias");
        setElegido(null);
        window.scrollTo(0, 0);
      } else if (res.codigo === "ya_voto") {
        setEstado({ ...registrado, paneton_id: res.paneton_id });
        setElegido(null);
      } else if (res.codigo === "no_registrado") {
        router.replace("/");
      } else {
        setErrorVoto("Ese panetón ya no está disponible. Actualiza la página e inténtalo de nuevo.");
      }
    } catch {
      setErrorVoto("No se pudo registrar tu voto. Revisa tu conexión e inténtalo otra vez.");
    } finally {
      setEnviando(false);
    }
  }

  const chips = [`${panetones.length || 10} PANETONES`, "1 VOTO", ...(EVENTO.cierre ? [`CIERRA ${EVENTO.cierre}`] : [])];
  const fallo = error ?? errorEstado;

  if (fallo) {
    return (
      <>
        <Hero chips={chips} />
        <div style={{ marginTop: 20 }}>
          <ConfigNotice error={fallo} />
        </div>
      </>
    );
  }

  /* ---------- Gracias + ranking en vivo ---------- */
  if (pantalla === "gracias" && registrado && votado) {
    const total = panetones.reduce((s, p) => s + p.total_votos, 0);
    const max = Math.max(1, ...panetones.map((p) => p.total_votos));
    const ranking = [...panetones].sort((a, b) => b.total_votos - a.total_votos || a.orden - b.orden);

    return (
      <section className="thanks">
        <div className="thanks-badge" aria-hidden="true">
          ✓
        </div>
        <span className="mono-label" style={{ marginTop: 10, letterSpacing: "0.16em" }}>
          VOTO REGISTRADO · {horaVoto}
        </span>
        <h1>
          Cheers, {registrado.username} — <em>Merry Christmas</em>
        </h1>
        <Ornament />
        <p className="lead">
          Gracias por votar por el <strong>{votado.nombre}</strong>. Sírvete otra porción; el voto ya está hecho.
        </p>

        <div className="rank-panel">
          <div className="rank-panel-head">
            <span className={`live-dot${enVivo ? " is-live" : ""}`} aria-hidden="true" />
            <strong>Ranking en vivo</strong>
            <span className="total">{total} VOTOS</span>
          </div>
          {ranking.map((p, i) => (
            <div className="mini-row" key={p.id}>
              <div className="mini-row-top">
                <span className="mini-pos">{i + 1}</span>
                <span className="mini-name">
                  {p.nombre}
                  {p.id === votoId && <span className="mine-tag">TU VOTO</span>}
                </span>
                <span className="mini-pct">{total ? Math.round((p.total_votos / total) * 100) : 0}%</span>
              </div>
              <div className="track">
                <span
                  className={`track-fill${i === 0 && total > 0 ? " is-lead" : ""}`}
                  style={{ width: `${(p.total_votos / max) * 100}%` }}
                />
              </div>
            </div>
          ))}
        </div>

        <button type="button" className="btn btn-line" style={{ marginTop: 10 }} onClick={() => setPantalla("votar")}>
          Volver a las muestras
        </button>
      </section>
    );
  }

  /* ---------- Votar ---------- */
  const listo = registrado !== null && !cargando;
  const yaVoto = votoId !== null;
  const abiertas = listo && !yaVoto;
  const idxElegido = elegido ? panetones.findIndex((p) => p.id === elegido.id) : -1;

  return (
    <>
      <Hero chips={chips} />

      {yaVoto && votado && (
        <div className="banner banner-ok" role="status">
          <span className="banner-check" aria-hidden="true">
            ✓
          </span>
          <span className="banner-text">
            {registrado?.username}, tu voto por el <strong>{votado.nombre}</strong> ya está registrado.
          </span>
          <Link
            href="/resultados"
            className="btn btn-line"
            style={{ height: 34, padding: "0 12px", fontSize: 12, color: "var(--pine-ink)", borderColor: "rgba(247,242,231,.5)" }}
          >
            Ver ranking
          </Link>
        </div>
      )}

      <div className="section-head">
        <span className="mono-label">{registrado ? `HOLA, ${registrado.username.toUpperCase()} · PASO 2 DE 2` : "PASO 2 DE 2"}</span>
        <h2>¿Qué palito te conquistó?</h2>
        <p>Los panetones son anónimos. Busca el número en el palito de tu favorito y tócalo para votar.</p>
      </div>

      {!listo ? (
        <div className="paneton-grid" aria-busy="true">
          {Array.from({ length: 10 }, (_, i) => (
            <div key={i} className="skeleton" />
          ))}
        </div>
      ) : panetones.length === 0 ? (
        <div className="notice">
          Aún no hay panetones cargados. Ejecuta <code>seed.sql</code> en Supabase.
        </div>
      ) : (
        <ul className="paneton-grid">
          {panetones.map((p, i) => {
            const mio = votoId === p.id;
            const bloqueado = !abiertas && !mio;
            return (
              <li key={p.id}>
                <button
                  type="button"
                  className={`paneton-card${mio ? " is-mine" : ""}${bloqueado ? " is-locked" : ""}`}
                  disabled={!abiertas}
                  aria-label={`Votar por ${p.nombre}`}
                  onClick={() => setElegido(p)}
                >
                  <span className={`flag${esVerde(i) ? " is-green" : ""}`}>{numero(p, i)}</span>
                  <span className="stick" aria-hidden="true" />
                  <span className="paneton-code">PANETÓN Nº {numero(p, i)}</span>
                  <span className="paneton-cta">{mio ? "✓ Tu voto" : bloqueado ? "Votado" : "Votar"}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <p className="tagline">✦ Keep calm and taste on ✦</p>

      {elegido && (
        <div className="sheet-root" role="dialog" aria-modal="true" aria-label="Confirmar voto">
          <div className="sheet-scrim" onClick={cerrarHoja} />
          <div className="sheet">
            <div className="sheet-grip" aria-hidden="true" />
            <span className="mono-label">CONFIRMA TU VOTO</span>
            <div className="sheet-who">
              <span
                className="flag is-small"
                style={{ background: esVerde(idxElegido) ? "#1F3B30" : "#7B2130", boxShadow: `inset 0 0 0 3px ${esVerde(idxElegido) ? "#1F3B30" : "#7B2130"}, inset 0 0 0 4px #C9A462` }}
              >
                {numero(elegido, idxElegido)}
              </span>
              <div>
                <h2>{elegido.nombre}</h2>
                <p>Verifica que coincida con el número del palito.</p>
              </div>
            </div>
            {errorVoto && <span className="sheet-error">{errorVoto}</span>}
            <button type="button" className="btn btn-pine btn-lg btn-block" onClick={confirmar} disabled={enviando}>
              {enviando ? "Registrando voto…" : "Confirmar voto"}
            </button>
            <button type="button" className="btn btn-line btn-block" onClick={cerrarHoja} disabled={enviando}>
              Cancelar
            </button>
            <p className="sheet-note">
              Un voto por persona. Queda registrado con tu usuario y no se puede cambiar.
            </p>
          </div>
        </div>
      )}
    </>
  );
}
