"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getSupabase, isSupabaseConfigured } from "./supabase";
import type { Paneton } from "./types";

type Estado = {
  panetones: Paneton[];
  cargando: boolean;
  error: string | null;
  enVivo: boolean;
  actualizado: Date | null;
};

/**
 * Carga los panetones desde Supabase.
 * Con `live`, se suscribe a Realtime y además refresca periódicamente como respaldo.
 */
export function usePanetones({ live = false, pollMs = 15000 } = {}) {
  const [estado, setEstado] = useState<Estado>({
    panetones: [],
    cargando: true,
    error: null,
    enVivo: false,
    actualizado: null,
  });
  const montado = useRef(true);

  const cargar = useCallback(async () => {
    if (!isSupabaseConfigured()) {
      setEstado((e) => ({ ...e, cargando: false, error: "config" }));
      return;
    }
    const { data, error } = await getSupabase()
      .from("panetones")
      .select("id, nombre, descripcion, orden, imagen_url, total_votos, suma_puntos")
      .order("orden", { ascending: true })
      .order("id", { ascending: true });

    if (!montado.current) return;
    if (error) {
      setEstado((e) => ({ ...e, cargando: false, error: error.message }));
    } else {
      setEstado((e) => ({
        ...e,
        panetones: (data ?? []) as Paneton[],
        cargando: false,
        error: null,
        actualizado: new Date(),
      }));
    }
  }, []);

  useEffect(() => {
    montado.current = true;
    void cargar();

    if (!live || !isSupabaseConfigured()) {
      return () => {
        montado.current = false;
      };
    }

    const supabase = getSupabase();
    const canal = supabase
      .channel("panetones-votos")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "panetones" },
        (payload) => {
          if (payload.eventType === "UPDATE") {
            const nuevo = payload.new as Paneton;
            setEstado((e) => ({
              ...e,
              panetones: e.panetones.map((p) =>
                p.id === nuevo.id ? { ...p, ...nuevo } : p
              ),
              actualizado: new Date(),
            }));
          } else {
            void cargar();
          }
        }
      )
      .subscribe((status) => {
        if (!montado.current) return;
        setEstado((e) => ({ ...e, enVivo: status === "SUBSCRIBED" }));
      });

    const intervalo = window.setInterval(() => void cargar(), pollMs);
    const alVolver = () => {
      if (document.visibilityState === "visible") void cargar();
    };
    document.addEventListener("visibilitychange", alVolver);

    return () => {
      montado.current = false;
      window.clearInterval(intervalo);
      document.removeEventListener("visibilitychange", alVolver);
      void supabase.removeChannel(canal);
    };
  }, [cargar, live, pollMs]);

  return { ...estado, recargar: cargar };
}
