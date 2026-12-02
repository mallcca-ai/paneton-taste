"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import ConfigNotice from "@/components/ConfigNotice";
import Hero from "@/components/Hero";
import { useApertura } from "@/lib/apertura";
import { getSupabase } from "@/lib/supabase";
import { NOTA_MAX, NOTA_MIN, type CalificarResultado, type Paneton } from "@/lib/types";
import { usePanetones } from "@/lib/usePanetones";
import { useVotante } from "@/lib/useVotante";
import { getVoterId } from "@/lib/voter";

const NOTAS = Array.from({ length: NOTA_MAX - NOTA_MIN + 1 }, (_, i) => NOTA_MIN + i);
const numero = (p: Paneton, i: number) => p.orden || i + 1;

export default function VotingClient() {
  const router = useRouter();
  const ap = useApertura();
  const { panetones, cargando, error } = usePanetones();
  const { estado, error: errorEstado, setEstado } = useVotante();
  const [guardando, setGuardando] = useState<Set<number>>(new Set());
  const [errores, setErrores] = useState<Record<number, string>>({});

  const registrado = estado?.registrado === true ? estado : null;

  // Antes de la apertura (y sin acceso de prueba) solo existe la cuenta regresiva.
  useEffect(() => {
    if (ap.listo && !ap.puedePasar) router.replace("/");
  }, [ap.listo, ap.puedePasar, router]);

  // Sin registro => volver a la portada para elegir el seudónimo.
  useEffect(() => {
    if (estado && !estado.registrado) router.replace("/");
  }, [estado, router]);

  const notas = registrado?.calificaciones ?? {};
  const calificados = panetones.filter((p) => notas[String(p.id)] !== undefined).length;
  const completo = panetones.length > 0 && calificados === panetones.length;

  async function calificar(p: Paneton, puntaje: number) {
    if (!registrado || guardando.has(p.id)) return;
    const anterior = notas[String(p.id)];
    // Tocar de nuevo la misma nota la quita.
    const quitar = anterior === puntaje;

    // Actualización optimista: se muestra la nota de inmediato y se revierte si falla.
    const poner = (valor: number | undefined) =>
      setEstado((e) => {
        if (!e || !e.registrado) return e;
        const copia = { ...e.calificaciones };
        if (valor === undefined) delete copia[String(p.id)];
        else copia[String(p.id)] = valor;
        return { ...e, calificaciones: copia };
      });

    poner(quitar ? undefined : puntaje);
    setGuardando((s) => new Set(s).add(p.id));
    setErrores((e) => ({ ...e, [p.id]: "" }));
    try {
      const base = { p_paneton_id: p.id, p_voter_id: getVoterId() };
      const { data, error: rpcError } = quitar
        ? await getSupabase().rpc("borrar_calificacion", base)
        : await getSupabase().rpc("calificar", { ...base, p_puntaje: puntaje });
      if (rpcError) throw rpcError;
      const res = data as CalificarResultado;
      if (!res.ok) {
        poner(anterior);
        if (res.codigo === "no_registrado") router.replace("/");
        else setErrores((e) => ({ ...e, [p.id]: "No se pudo guardar esta nota. Inténtalo de nuevo." }));
      }
    } catch {
      poner(anterior);
      setErrores((e) => ({ ...e, [p.id]: "Sin conexión: la nota no se guardó. Inténtalo de nuevo." }));
    } finally {
      setGuardando((s) => {
        const n = new Set(s);
        n.delete(p.id);
        return n;
      });
    }
  }

  const chips = [
    `${panetones.length || 12} PANETONES`,
    `NOTA ${NOTA_MIN} A ${NOTA_MAX}`,
  ];
  const fallo = error ?? errorEstado;

  if (!ap.listo || !ap.puedePasar) return <Hero chips={chips} />;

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

  const listo = registrado !== null && !cargando;

  return (
    <>
      <Hero chips={chips} />

      <div className="section-head">
        <span className="mono-label">
          {registrado ? `HOLA, ${registrado.username.toUpperCase()} · PASO 2 DE 2` : "PASO 2 DE 2"}
        </span>
        <h2>Pon una nota a cada panetón</h2>
        <p>
          Los panetones son anónimos: busca el número en el palito y califícalo del {NOTA_MIN} al {NOTA_MAX}. Puedes
          cambiar una nota cuando quieras; tócala de nuevo para quitarla.
        </p>
      </div>

      {listo && panetones.length > 0 && (
        <div className="progress" role="status" aria-live="polite">
          <div className="progress-top">
            <span>
              Has calificado <strong>{calificados}</strong> de {panetones.length}
            </span>
          </div>
          <div className="track">
            <span className="track-fill" style={{ width: `${(calificados / panetones.length) * 100}%`, marginLeft: 0 }} />
          </div>
          {completo && <p className="progress-done">✓ ¡Listo, {registrado?.username}! Calificaste todos los panetones. Merry Christmas.</p>}
        </div>
      )}

      {!listo ? (
        <div className="rate-grid" aria-busy="true">
          {Array.from({ length: 12 }, (_, i) => (
            <div key={i} className="skeleton" />
          ))}
        </div>
      ) : panetones.length === 0 ? (
        <div className="notice">
          Aún no hay panetones cargados. Ejecuta <code>seed.sql</code> en Supabase.
        </div>
      ) : (
        <ul className="rate-grid">
          {panetones.map((p, i) => {
            const nota = notas[String(p.id)];
            const ocupado = guardando.has(p.id);
            return (
              <li key={p.id} className={`rate-card${nota !== undefined ? " is-rated" : ""}`}>
                <div className="rate-head">
                  <span className={`flag is-small${i % 2 === 1 ? " is-green" : ""}`}>{numero(p, i)}</span>
                  <div className="rate-title">
                    <span className="paneton-code">PANETÓN Nº {numero(p, i)}</span>
                    <span className="rate-state">
                      {ocupado ? "Guardando…" : nota !== undefined ? `Tu nota: ${nota}` : "Sin calificar"}
                    </span>
                  </div>
                </div>
                <div className="score-grid" role="radiogroup" aria-label={`Nota para ${p.nombre}`}>
                  {NOTAS.map((n) => (
                    <button
                      key={n}
                      type="button"
                      role="radio"
                      aria-checked={nota === n}
                      className={`score${nota === n ? " is-on" : ""}`}
                      onClick={() => calificar(p, n)}
                      disabled={ocupado}
                    >
                      {n}
                    </button>
                  ))}
                </div>
                {errores[p.id] && <span className="sheet-error">{errores[p.id]}</span>}
              </li>
            );
          })}
        </ul>
      )}
      <p className="tagline">✦ Keep calm and taste on ✦</p>
    </>
  );
}
