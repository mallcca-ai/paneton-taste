"use client";

import { useEffect, useState } from "react";
import ConfigNotice from "@/components/ConfigNotice";
import { usePanetones } from "@/lib/usePanetones";
import { getVotoGuardado } from "@/lib/voter";

export default function ResultsClient() {
  const { panetones, cargando, error, enVivo } = usePanetones({ live: true });
  const [miVoto, setMiVoto] = useState<number | null>(null);

  useEffect(() => {
    setMiVoto(getVotoGuardado()?.panetonId ?? null);
  }, []);

  if (error) return <ConfigNotice error={error} />;

  const total = panetones.reduce((s, p) => s + p.total_votos, 0);
  const max = Math.max(1, ...panetones.map((p) => p.total_votos));
  const ranking = [...panetones].sort((a, b) => b.total_votos - a.total_votos || a.orden - b.orden);
  const lider = total > 0 && ranking[0] ? `Nº ${ranking[0].orden}` : "—";

  return (
    <section className="results">
      <div className="results-head">
        <div>
          <span className="mono-label live-label">
            <span className={`live-dot${enVivo ? " is-live" : ""}`} aria-hidden="true" />
            {enVivo ? "EN VIVO · SE ACTUALIZA SOLO" : "ACTUALIZANDO CADA 15 S"}
          </span>
          <h1>Ranking</h1>
        </div>
        <div className="stats">
          <div className="stat">
            <span className="stat-k">VOTOS</span>
            <span className="stat-v">{total}</span>
          </div>
          <div className="stat">
            <span className="stat-k">LIDERA</span>
            <span className="stat-v is-lead">{lider}</span>
          </div>
        </div>
      </div>

      {cargando ? (
        <div className="skeleton" style={{ minHeight: 320 }} />
      ) : (
        <ol className="rank-list">
          {ranking.map((p, i) => {
            const lidera = i === 0 && total > 0;
            return (
              <li key={p.id} className={`rank-row${lidera ? " is-lead" : ""}`}>
                <span className="rank-pos">{i + 1}</span>
                <span className="rank-name">
                  {p.nombre}
                  {miVoto === p.id && <span className="mine-tag">TU VOTO</span>}
                </span>
                <span className="rank-count">
                  <b>{p.total_votos}</b>
                  <span>{total ? Math.round((p.total_votos / total) * 100) : 0}%</span>
                </span>
                <div className="rank-track">
                  <span
                    className={`track-fill${lidera ? " is-lead" : ""}`}
                    style={{ width: `${(p.total_votos / max) * 100}%` }}
                  />
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
