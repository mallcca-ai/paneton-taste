"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import ConfigNotice from "@/components/ConfigNotice";
import { useApertura } from "@/lib/apertura";
import { NOTA_MAX, porRanking, promedio } from "@/lib/types";
import { usePanetones } from "@/lib/usePanetones";
import { useVotante } from "@/lib/useVotante";

const fmt = (n: number | null) => (n === null ? "—" : n.toFixed(2));

export default function ResultsClient() {
  const router = useRouter();
  const ap = useApertura();
  const { panetones, cargando, error, enVivo } = usePanetones({ live: true });
  const { estado } = useVotante();
  const misNotas = estado?.registrado ? estado.calificaciones : {};

  useEffect(() => {
    if (ap.listo && !ap.puedePasar) router.replace("/");
  }, [ap.listo, ap.puedePasar, router]);

  if (!ap.listo || !ap.puedePasar) return <div className="skeleton" style={{ minHeight: 320 }} />;
  if (error) return <ConfigNotice error={error} />;

  const totalNotas = panetones.reduce((s, p) => s + p.total_votos, 0);
  const ranking = [...panetones].sort(porRanking);
  const lider = ranking[0] && ranking[0].total_votos > 0 ? `Nº ${ranking[0].orden}` : "—";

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
            <span className="stat-k">NOTAS</span>
            <span className="stat-v">{totalNotas}</span>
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
            const prom = promedio(p);
            const lidera = i === 0 && prom !== null;
            const mia = misNotas[String(p.id)];
            return (
              <li key={p.id} className={`rank-row${lidera ? " is-lead" : ""}`}>
                <span className="rank-pos">{i + 1}</span>
                <span className="rank-name">
                  {p.nombre}
                  {mia !== undefined && <span className="mine-tag">TU NOTA: {mia}</span>}
                </span>
                <span className="rank-count">
                  <b>{fmt(prom)}</b>
                  <span>
                    {p.total_votos} {p.total_votos === 1 ? "nota" : "notas"}
                  </span>
                </span>
                <div className="rank-track">
                  <span
                    className={`track-fill${lidera ? " is-lead" : ""}`}
                    style={{ width: `${((prom ?? 0) / NOTA_MAX) * 100}%` }}
                  />
                </div>
              </li>
            );
          })}
        </ol>
      )}
      <p className="muted" style={{ fontSize: 13 }}>
        Promedio de las notas de 1 a {NOTA_MAX}. Desempate: más notas recibidas.
      </p>
    </section>
  );
}
