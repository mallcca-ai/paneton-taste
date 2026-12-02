"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import ConfigNotice from "@/components/ConfigNotice";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";
import { NOTA_MAX, promedio, type PanelResultado } from "@/lib/types";

const REFRESCO_MS = 4000;
// Contraseña para revelar los nombres (freno para evitar revelarlos por accidente).
const PASS_REVELAR = "12345";
type Datos = Extract<PanelResultado, { ok: true }>;
type Criterio = "puntos" | "promedio" | "probados";
const CRITERIOS: Record<Criterio, string> = { puntos: "Puntos", promedio: "Promedio", probados: "Más probados" };

/** Panel privado del organizador: solo responde con la clave correcta en el enlace (?clave=...). */
export default function ResultsClient() {
  const [clave, setClave] = useState<string | null>(null);
  const [datos, setDatos] = useState<Datos | null>(null);
  const [denegado, setDenegado] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actualizado, setActualizado] = useState("");
  const [criterio, setCriterio] = useState<Criterio>("puntos");
  const [verNombres, setVerNombres] = useState(false);
  const [pidiendo, setPidiendo] = useState(false);
  const [pass, setPass] = useState("");
  const [passMala, setPassMala] = useState(false);

  useEffect(() => {
    setClave(new URLSearchParams(window.location.search).get("clave") ?? "");
  }, []);

  const cargar = useCallback(async () => {
    if (!clave) return;
    if (!isSupabaseConfigured()) {
      setError("config");
      return;
    }
    const { data, error: rpcError } = await getSupabase().rpc("panel_resultados", { p_clave: clave });
    if (rpcError) {
      setError(rpcError.message);
      return;
    }
    const res = data as PanelResultado;
    setError(null);
    if (!res.ok) {
      setDenegado(true);
      return;
    }
    setDenegado(false);
    setDatos(res);
    setActualizado(new Date().toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit", second: "2-digit" }));
  }, [clave]);

  useEffect(() => {
    void cargar();
    const t = window.setInterval(() => void cargar(), REFRESCO_MS);
    return () => window.clearInterval(t);
  }, [cargar]);

  if (clave === "" || denegado) {
    return (
      <div className="notice" role="alert">
        <strong>Página reservada al organizador.</strong>
        <p>Abre el enlace completo del panel para ver los resultados.</p>
      </div>
    );
  }
  if (error && !datos) return <ConfigNotice error={error} />;
  if (!datos) return <div className="skeleton" style={{ minHeight: 320 }} aria-busy="true" />;

  function alternarNombres() {
    if (verNombres) setVerNombres(false);
    else setPidiendo((v) => !v);
    setPass("");
    setPassMala(false);
  }

  function revelar(e: FormEvent) {
    e.preventDefault();
    if (pass !== PASS_REVELAR) {
      setPassMala(true);
      return;
    }
    setVerNombres(true);
    setPidiendo(false);
    setPass("");
  }

  const totalPanetones = datos.panetones.length;
  const valor = (p: Datos["panetones"][number]) =>
    criterio === "puntos" ? p.suma_puntos : criterio === "probados" ? p.total_votos : (promedio(p) ?? 0);
  const ranking = [...datos.panetones].sort(
    (a, b) => valor(b) - valor(a) || (promedio(b) ?? 0) - (promedio(a) ?? 0) || a.orden - b.orden
  );
  const maximo = criterio === "promedio" ? NOTA_MAX : Math.max(1, ...ranking.map(valor));
  // Panetón más probado = el que recibió más votos (si hay empate se indica cuántos más)
  const maxVotos = Math.max(0, ...datos.panetones.map((p) => p.total_votos));
  const masProbados = maxVotos > 0 ? datos.panetones.filter((p) => p.total_votos === maxVotos) : [];
  const masProbado = masProbados.length
    ? `Nº ${masProbados[0].orden}${masProbados.length > 1 ? ` +${masProbados.length - 1}` : ""}`
    : "—";
  // "Lidera" nunca depende de la vista "Más probados": ahí se usa el líder por puntos.
  const primero = criterio === "probados" ? [...datos.panetones].sort((a, b) => b.suma_puntos - a.suma_puntos || a.orden - b.orden)[0] : ranking[0];
  const lider = primero && primero.total_votos > 0 ? `Nº ${primero.orden}` : "—";
  const completos = datos.catadores.filter((c) => totalPanetones > 0 && c.catados >= totalPanetones).length;

  return (
    <section className="results">
      <div className="results-head">
        <div>
          <span className="mono-label live-label">
            <span className={`live-dot${error ? "" : " is-live"}`} aria-hidden="true" />
            {error ? "SIN CONEXIÓN · REINTENTANDO" : `EN VIVO · ${actualizado}`}
          </span>
          <h1>Resultados</h1>
        </div>
        <div className="stats">
          <div className="stat">
            <span className="stat-k">INSCRITOS</span>
            <span className="stat-v">{datos.inscritos}</span>
          </div>
          <div className="stat">
            <span className="stat-k">VOTOS</span>
            <span className="stat-v">{datos.notas}</span>
          </div>
          <div className="stat">
            <span className="stat-k">LIDERA</span>
            <span className="stat-v is-lead">{lider}</span>
          </div>
          <div className="stat">
            <span className="stat-k">MÁS PROBADO</span>
            <span className="stat-v">{masProbado}</span>
          </div>
        </div>
      </div>

      <div className="panel-grid">
        <div className="panel-col">
          <div className="panel-title">
            <h2>Ranking de panetones</h2>
            <div className="seg" role="group" aria-label="Ordenar por">
              {(Object.keys(CRITERIOS) as Criterio[]).map((c) => (
                <button key={c} type="button" aria-pressed={criterio === c} onClick={() => setCriterio(c)}>
                  {CRITERIOS[c]}
                </button>
              ))}
            </div>
          </div>
          <div className="panel-tools">
            <button type="button" className="btn btn-cran" onClick={alternarNombres}>
              {verNombres ? "Ocultar nombres" : pidiendo ? "Cancelar" : "Revelar nombres"}
            </button>
            {pidiendo && !verNombres && (
              <form className="pass-form" onSubmit={revelar}>
                <input
                  type="password"
                  inputMode="numeric"
                  autoComplete="off"
                  autoFocus
                  value={pass}
                  onChange={(e) => {
                    setPass(e.target.value);
                    setPassMala(false);
                  }}
                  placeholder="Contraseña"
                  aria-label="Contraseña para revelar los nombres"
                  aria-invalid={passMala || undefined}
                />
                <button type="submit" className="btn btn-pine" disabled={!pass}>
                  Confirmar
                </button>
              </form>
            )}
            {passMala && (
              <span className="sheet-error" role="alert">
                Contraseña incorrecta.
              </span>
            )}
          </div>
          <ol className="rank-list">
            {ranking.map((p, i) => {
              const prom = promedio(p);
              const lidera = i === 0 && p.total_votos > 0;
              const votos = `${p.total_votos} ${p.total_votos === 1 ? "voto" : "votos"}`;
              return (
                <li key={p.id} className={`rank-row${lidera ? " is-lead" : ""}`}>
                  <span className="rank-pos">{i + 1}</span>
                  <span className="rank-name">
                    {p.nombre}
                    {verNombres && <span className="rank-brand">{p.marca || "Sin asignar"}</span>}
                  </span>
                  <span className="rank-count">
                    <b>{criterio === "puntos" ? `${p.suma_puntos} pts` : criterio === "probados" ? votos : (prom?.toFixed(2) ?? "—")}</b>
                    <span>
                      {criterio === "puntos"
                        ? `prom. ${prom?.toFixed(2) ?? "—"} · ${votos}`
                        : criterio === "probados"
                          ? `prom. ${prom?.toFixed(2) ?? "—"} · ${p.suma_puntos} pts`
                          : `${p.suma_puntos} pts · ${votos}`}
                    </span>
                  </span>
                  <div className="rank-track">
                    <span className={`track-fill${lidera ? " is-lead" : ""}`} style={{ width: `${(valor(p) / maximo) * 100}%` }} />
                  </div>
                </li>
              );
            })}
          </ol>
        </div>

        <div className="panel-col">
          <div className="panel-title">
            <h2>Quién ha catado más</h2>
            <span className="mono-label">
              COMPLETARON LOS {totalPanetones}: {completos}
            </span>
          </div>
          {datos.catadores.length === 0 ? (
            <div className="rank-list panel-empty">Aún no hay inscritos.</div>
          ) : (
            <ol className="rank-list">
              {datos.catadores.map((c, i) => (
                <li key={c.username} className={`rank-row${i === 0 && c.catados > 0 ? " is-lead" : ""}`}>
                  <span className="rank-pos">{i + 1}</span>
                  <span className="rank-name">{c.username}</span>
                  <span className="rank-count">
                    <b>
                      {c.catados}/{totalPanetones}
                    </b>
                  </span>
                  <div className="rank-track">
                    <span className="track-fill" style={{ width: `${(c.catados / Math.max(1, totalPanetones)) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>
    </section>
  );
}
