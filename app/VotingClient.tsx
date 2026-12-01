"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import ConfigNotice from "@/components/ConfigNotice";
import Ornament from "@/components/Ornament";
import Snow from "@/components/Snow";
import { EVENTO } from "@/lib/config";
import { getSupabase } from "@/lib/supabase";
import type { Paneton, VotarResultado } from "@/lib/types";
import { usePanetones } from "@/lib/usePanetones";
import { getVoterId, getVotoGuardado, guardarVoto, type VotoGuardado } from "@/lib/voter";

const numero = (p: Paneton, i: number) => p.orden || i + 1;
const esVerde = (i: number) => i % 2 === 1;

export default function VotingClient() {
  const { panetones, cargando, error, enVivo } = usePanetones({ live: true });
  const [voto, setVoto] = useState<VotoGuardado | null>(null);
  const [listo, setListo] = useState(false);
  const [pantalla, setPantalla] = useState<"votar" | "gracias">("votar");
  const [elegido, setElegido] = useState<Paneton | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [errorVoto, setErrorVoto] = useState<string | null>(null);

  useEffect(() => {
    setVoto(getVotoGuardado());
    setListo(true);
  }, []);

  function cerrarHoja() {
    if (!enviando) {
      setElegido(null);
      setErrorVoto(null);
    }
  }

  async function confirmar() {
    if (!elegido || enviando) return;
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
        const v = { panetonId: elegido.id, nombre: elegido.nombre, fecha: new Date().toISOString() };
        guardarVoto(v);
        setVoto(v);
        setPantalla("gracias");
        setElegido(null);
        window.scrollTo(0, 0);
      } else if (res.codigo === "ya_voto") {
        const previo = panetones.find((p) => p.id === res.paneton_id);
        const v = {
          panetonId: res.paneton_id ?? elegido.id,
          nombre: previo?.nombre ?? "tu panetón elegido",
          fecha: new Date().toISOString(),
        };
        guardarVoto(v);
        setVoto(v);
        setElegido(null);
      } else {
        setErrorVoto("Ese panetón ya no está disponible. Actualiza la página e inténtalo de nuevo.");
      }
    } catch {
      setErrorVoto("No se pudo registrar tu voto. Revisa tu conexión e inténtalo otra vez.");
    } finally {
      setEnviando(false);
    }
  }

  const hero = (
    <>
      <section className="hero-frame">
        <div className="hero">
          <Snow />
          <span className="hero-kicker">✦ {EVENTO.kicker.toUpperCase()} ✦</span>
          <h1>
            Panetón <em>Taste</em>
          </h1>
          <Ornament />
          <p className="hero-intro">{EVENTO.intro}</p>
          <div className="hero-chips">
            <span>{panetones.length} PANETONES</span>
            <span>1 VOTO</span>
            {EVENTO.cierre && <span>CIERRA {EVENTO.cierre}</span>}
          </div>
        </div>
      </section>
      <div className="bunting" aria-hidden="true" />
    </>
  );

  if (error)
    return (
      <>
        {hero}
        <div style={{ marginTop: 20 }}>
          <ConfigNotice error={error} />
        </div>
      </>
    );

  /* ---------- Gracias + ranking en vivo ---------- */
  if (pantalla === "gracias" && voto) {
    const total = panetones.reduce((s, p) => s + p.total_votos, 0);
    const max = Math.max(1, ...panetones.map((p) => p.total_votos));
    const ranking = [...panetones].sort((a, b) => b.total_votos - a.total_votos || a.orden - b.orden);
    const hora = new Date(voto.fecha).toLocaleTimeString("es", { hour: "2-digit", minute: "2-digit" });

    return (
      <section className="thanks">
        <div className="thanks-badge" aria-hidden="true">
          ✓
        </div>
        <span className="mono-label" style={{ marginTop: 10, letterSpacing: "0.16em" }}>
          VOTO REGISTRADO · {hora}
        </span>
        <h1>
          Cheers — y <em>Merry Christmas</em>
        </h1>
        <Ornament />
        <p className="lead">
          Gracias por votar por el <strong>{voto.nombre}</strong>. Sírvete otra porción; el voto ya está hecho.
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
                  {p.id === voto.panetonId && <span className="mine-tag">TU VOTO</span>}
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
  const yaVoto = listo && voto !== null;
  const abiertas = listo && !yaVoto;

  return (
    <>
      {hero}

      {yaVoto && voto && (
        <div className="banner banner-ok" role="status">
          <span className="banner-check" aria-hidden="true">
            ✓
          </span>
          <span className="banner-text">
            Tu voto por el <strong>{voto.nombre}</strong> ya está registrado en este dispositivo.
          </span>
          <Link href="/resultados" className="btn btn-line" style={{ height: 34, padding: "0 12px", fontSize: 12, color: "var(--pine-ink)", borderColor: "rgba(247,242,231,.5)" }}>
            Ver ranking
          </Link>
        </div>
      )}

      <div className="section-head">
        <h2>¿Qué palito te conquistó?</h2>
        <p>Los panetones son anónimos. Busca el número en el palito de tu favorito y tócalo para votar.</p>
      </div>

      {cargando || !listo ? (
        <div className="paneton-grid" aria-busy="true">
          {[0, 1, 2, 3, 4, 5].map((i) => (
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
            const mio = voto?.panetonId === p.id;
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
                className={`flag is-small${esVerde(panetones.findIndex((p) => p.id === elegido.id)) ? "" : " is-red"}`}
                style={{
                  background: esVerde(panetones.findIndex((p) => p.id === elegido.id)) ? "#1F3B30" : "#7B2130",
                }}
              >
                {numero(elegido, panetones.findIndex((p) => p.id === elegido.id))}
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
              Un voto por persona. Queda guardado en este dispositivo y no se puede cambiar.
            </p>
          </div>
        </div>
      )}
    </>
  );
}
