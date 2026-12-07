"use client";

import { useCallback, useEffect, useState } from "react";
import ConfigNotice from "@/components/ConfigNotice";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";
import type { ConfigItem, ConfigResultado } from "@/lib/types";
import { useEvento } from "@/lib/useEvento";

/** Página privada: asigna la marca real a cada número (?clave=...). */
export default function ConfigClient() {
  const [clave, setClave] = useState<string | null>(null);
  const [items, setItems] = useState<ConfigItem[] | null>(null);
  const [denegado, setDenegado] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cambios, setCambios] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [aviso, setAviso] = useState("");

  const { abierta, aportes, recargar } = useEvento();

  useEffect(() => {
    setClave(new URLSearchParams(window.location.search).get("clave") ?? "");
  }, []);

  const cargar = useCallback(async () => {
    if (!clave) return;
    if (!isSupabaseConfigured()) {
      setError("config");
      return;
    }
    const { data, error: rpcError } = await getSupabase().rpc("config_obtener", { p_clave: clave });
    if (rpcError) {
      setError(rpcError.message);
      return;
    }
    const res = data as ConfigResultado;
    if (!res.ok) {
      setDenegado(true);
      return;
    }
    setError(null);
    setItems(res.panetones);
    setCambios(false);
  }, [clave]);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  async function cambiarFase(funcion: "abrir_votacion" | "reabrir_inscripciones", pregunta: string) {
    if (!clave || guardando || !window.confirm(pregunta)) return;
    setGuardando(true);
    setAviso("");
    const { data, error: rpcError } = await getSupabase().rpc(funcion, { p_clave: clave });
    const res = data as { ok: boolean; codigo?: string } | null;
    if (rpcError || !res?.ok) {
      setAviso(
        res?.codigo === "pocos"
          ? "Se necesitan al menos 2 panetones anotados."
          : res?.codigo === "hay_votos"
            ? "Ya hay votos: no se puede volver a inscripciones."
            : "No se pudo cambiar. Inténtalo de nuevo."
      );
    }
    await Promise.all([cargar(), recargar()]);
    setGuardando(false);
  }

  function editar(fn: (lista: ConfigItem[]) => ConfigItem[]) {
    setItems((l) => (l ? fn(l) : l));
    setCambios(true);
    setAviso("");
  }

  const cambiar = (id: number, parte: Partial<ConfigItem>) =>
    editar((l) => l.map((p) => (p.id === id ? { ...p, ...parte } : p)));

  /** Intercambia las marcas de dos posiciones (el número no se mueve). */
  const intercambiar = (i: number, j: number) =>
    editar((l) => l.map((p, k) => (k === i ? { ...p, marca: l[j].marca } : k === j ? { ...p, marca: l[i].marca } : p)));

  function sortear() {
    if (!window.confirm("¿Repartir las marcas al azar entre los números visibles? Luego pulsa Guardar.")) return;
    editar((l) => {
      const marcas = l.filter((p) => p.activo).map((p) => p.marca);
      for (let i = marcas.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [marcas[i], marcas[j]] = [marcas[j], marcas[i]];
      }
      let k = 0;
      return l.map((p) => (p.activo ? { ...p, marca: marcas[k++] } : p));
    });
  }

  async function guardar() {
    if (!items || !clave || guardando) return;
    const conVotos = items.some((p) => p.total_votos > 0);
    if (conVotos && !window.confirm("Ya hay votos. Los votos se quedan en el NÚMERO, no en la marca. ¿Guardar los cambios?"))
      return;
    setGuardando(true);
    const { data, error: rpcError } = await getSupabase().rpc("config_guardar", {
      p_clave: clave,
      p_items: items.map(({ id, marca, activo }) => ({ id, marca, activo })),
    });
    setGuardando(false);
    if (rpcError || !(data as { ok: boolean }).ok) {
      setAviso("No se pudo guardar. Inténtalo de nuevo.");
      return;
    }
    await cargar();
    setAviso("Cambios guardados ✓");
  }

  if (clave === "" || denegado) {
    return (
      <div className="notice" role="alert">
        <strong>Página reservada al organizador.</strong>
        <p>Abre el enlace completo de configuración.</p>
      </div>
    );
  }
  if (error && !items) return <ConfigNotice error={error} />;
  if (!items) return <div className="skeleton" style={{ minHeight: 320 }} aria-busy="true" />;

  if (abierta === false) {
    return (
      <section className="results config">
        <div className="results-head">
          <div>
            <span className="mono-label">SOLO ORGANIZADOR</span>
            <h1>Inscripciones abiertas</h1>
          </div>
        </div>
        <p className="muted">
          Panetones anotados: {aportes.length}. El día de la cata, abre la votación: se sortea un número para cada uno, se
          cierran las inscripciones y aquí verás qué número ponerle a cada panetón.
        </p>
        <div className="config-bar">
          <button
            type="button"
            className="btn btn-pine"
            disabled={guardando || aportes.length < 2}
            onClick={() => cambiarFase("abrir_votacion", "¿Cerrar las inscripciones, sortear los números y abrir la votación?")}
          >
            Abrir la votación
          </button>
          {aviso && <span role="status">{aviso}</span>}
        </div>
      </section>
    );
  }

  return (
    <section className="results config">
      <div className="results-head">
        <div>
          <span className="mono-label">SOLO ORGANIZADOR</span>
          <h1>Configuración</h1>
        </div>
        <a className="btn btn-line" href={`/resultados?clave=${encodeURIComponent(clave ?? "")}`}>
          Ver resultados
        </a>
      </div>
      <p className="muted">
        Asigna qué panetón va en cada número. Los participantes nunca ven estos nombres. Desmarca “Visible” para quitar un
        número de la votación.
      </p>

      <ol className="rank-list">
        {items.map((p, i) => (
          <li key={p.id} className={`config-row${p.activo ? "" : " is-off"}`}>
            <span className={`flag is-small${i % 2 === 1 ? " is-green" : ""}`}>{p.orden}</span>
            <label className="field config-name">
              <span>Panetón Nº {p.orden}</span>
              <input value={p.marca} maxLength={160} placeholder="Sin asignar" onChange={(e) => cambiar(p.id, { marca: e.target.value })} />
            </label>
            <div className="config-actions">
              <label className="config-check">
                <input type="checkbox" checked={p.activo} onChange={(e) => cambiar(p.id, { activo: e.target.checked })} />
                Visible
              </label>
              <button type="button" className="btn btn-line config-move" onClick={() => intercambiar(i, i - 1)} disabled={i === 0} aria-label={`Subir marca del número ${p.orden}`}>
                ↑
              </button>
              <button type="button" className="btn btn-line config-move" onClick={() => intercambiar(i, i + 1)} disabled={i === items.length - 1} aria-label={`Bajar marca del número ${p.orden}`}>
                ↓
              </button>
            </div>
          </li>
        ))}
      </ol>

      <div className="config-bar">
        <button type="button" className="btn btn-pine" onClick={guardar} disabled={!cambios || guardando}>
          {guardando ? "Guardando…" : "Guardar cambios"}
        </button>
        <button type="button" className="btn btn-line" onClick={sortear}>
          Sortear al azar
        </button>
        <button type="button" className="btn btn-line" onClick={() => window.print()}>
          Imprimir lista
        </button>
        {items.every((p) => p.total_votos === 0) && (
          <button
            type="button"
            className="btn btn-line"
            disabled={guardando}
            onClick={() => cambiarFase("reabrir_inscripciones", "¿Volver a inscripciones? Se borran los números sorteados.")}
          >
            Volver a inscripciones
          </button>
        )}
        {aviso && <span role="status">{aviso}</span>}
      </div>
    </section>
  );
}
