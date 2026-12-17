"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import ConfigNotice from "@/components/ConfigNotice";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";
import { NOTA_MAX, promedio, type PanelResultado } from "@/lib/types";

const REFRESCO_MS = 4000;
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
  const [nuevo, setNuevo] = useState("");
  const [agregando, setAgregando] = useState(false);
  const [avisoAgregar, setAvisoAgregar] = useState("");
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [nombreEditado, setNombreEditado] = useState("");
  const [guardandoNombre, setGuardandoNombre] = useState(false);
  const [avisoEditar, setAvisoEditar] = useState("");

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

  async function eliminar(username: string, catados: number) {
    if (!clave) return;
    const notas = catados === 1 ? "su nota" : `sus ${catados} notas`;
    if (!window.confirm(`¿Eliminar a "${username}"? Se borra${catados === 1 ? "" : "n"} ${notas} y se restan del ranking.`)) return;
    const { data, error: rpcError } = await getSupabase().rpc("eliminar_votante", { p_clave: clave, p_username: username });
    if (rpcError || !(data as { ok: boolean } | null)?.ok) {
      window.alert("No se pudo eliminar. Inténtalo de nuevo.");
      return;
    }
    await cargar();
  }

  async function agregar(e: FormEvent) {
    e.preventDefault();
    const nombre = nuevo.trim();
    if (!clave || !nombre || agregando) return;
    setAgregando(true);
    setAvisoAgregar("");
    const { data, error: rpcError } = await getSupabase().rpc("agregar_paneton", { p_clave: clave, p_nombre: nombre });
    setAgregando(false);
    const res = data as { ok: boolean; codigo?: string } | null;
    if (rpcError || !res?.ok) {
      setAvisoAgregar(
        res?.codigo === "repetido"
          ? "Ese panetón ya está en la lista."
          : res?.codigo === "datos_invalidos"
            ? "Escribe un nombre de 2 a 120 caracteres."
            : "No se pudo agregar. Inténtalo de nuevo."
      );
      return;
    }
    setNuevo("");
    setAvisoAgregar(`✓ Agregado: ${nombre}`);
    await cargar();
  }

  function empezarEdicion(id: number, nombre: string) {
    setEditandoId(id);
    setNombreEditado(nombre);
    setAvisoEditar("");
  }

  async function guardarNombre(e: FormEvent) {
    e.preventDefault();
    const nombre = nombreEditado.trim();
    if (!clave || editandoId === null || guardandoNombre) return;
    setGuardandoNombre(true);
    setAvisoEditar("");
    const { data, error: rpcError } = await getSupabase().rpc("renombrar_paneton", {
      p_clave: clave,
      p_id: editandoId,
      p_nombre: nombre,
    });
    setGuardandoNombre(false);
    const res = data as { ok: boolean; codigo?: string } | null;
    if (rpcError || !res?.ok) {
      setAvisoEditar(
        res?.codigo === "repetido"
          ? "Ya existe otro panetón con ese nombre."
          : res?.codigo === "datos_invalidos"
            ? "Escribe un nombre de 2 a 120 caracteres."
            : "No se pudo guardar. Inténtalo de nuevo."
      );
      return;
    }
    setEditandoId(null);
    await cargar();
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
          <ol className="rank-list">
            {ranking.map((p, i) => {
              const prom = promedio(p);
              const lidera = i === 0 && p.total_votos > 0;
              const votos = `${p.total_votos} ${p.total_votos === 1 ? "voto" : "votos"}`;
              return (
                <li key={p.id} className={`rank-row${lidera ? " is-lead" : ""}`}>
                  <span className="rank-pos">{i + 1}</span>
                  {editandoId === p.id ? (
                    <form className="rank-name rename-form" onSubmit={guardarNombre}>
                      <input
                        type="text"
                        value={nombreEditado}
                        maxLength={120}
                        autoFocus
                        aria-label={`Nombre del panetón Nº ${p.orden}`}
                        onChange={(ev) => {
                          setNombreEditado(ev.target.value);
                          setAvisoEditar("");
                        }}
                        onKeyDown={(ev) => ev.key === "Escape" && setEditandoId(null)}
                      />
                      <button type="submit" className="btn btn-pine" disabled={!nombreEditado.trim() || guardandoNombre}>
                        {guardandoNombre ? "Guardando…" : "Guardar"}
                      </button>
                      <button type="button" className="link-edit" onClick={() => setEditandoId(null)}>
                        Cancelar
                      </button>
                      {avisoEditar && (
                        <span className="sheet-error" role="alert">
                          {avisoEditar}
                        </span>
                      )}
                    </form>
                  ) : (
                    <span
                      className="rank-name is-editable"
                      role="button"
                      tabIndex={0}
                      title="Toca para editar el nombre"
                      onClick={() => empezarEdicion(p.id, p.nombre)}
                      onKeyDown={(ev) => (ev.key === "Enter" || ev.key === " ") && empezarEdicion(p.id, p.nombre)}
                    >
                      {p.nombre} <span className="link-edit">✎ Editar</span>
                    </span>
                  )}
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

          <form className="add-form" onSubmit={agregar}>
            <label className="field">
              <span>Agregar un panetón</span>
              <input
                type="text"
                value={nuevo}
                maxLength={120}
                placeholder="p. ej. Panetón Wong"
                onChange={(ev) => {
                  setNuevo(ev.target.value);
                  setAvisoAgregar("");
                }}
              />
            </label>
            <button type="submit" className="btn btn-pine" disabled={!nuevo.trim() || agregando}>
              {agregando ? "Agregando…" : "Agregar"}
            </button>
            {avisoAgregar && (
              <span className={avisoAgregar.startsWith("✓") ? "add-ok" : "sheet-error"} role="status">
                {avisoAgregar}
              </span>
            )}
          </form>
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
                    <button type="button" className="link-danger" onClick={() => void eliminar(c.username, c.catados)}>
                      Eliminar
                    </button>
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
