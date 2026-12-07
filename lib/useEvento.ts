"use client";

import { useCallback, useEffect, useState } from "react";
import { getSupabase, isSupabaseConfigured } from "./supabase";

const REFRESCO_MS = 8000;

export type Aporte = { id: number; nombre: string; marca: string; detalle: string };

/**
 * Fase del evento (inscripciones o votación) y lista de panetones anotados.
 * Se refresca sola para que los celulares abiertos vean los cambios.
 */
export function useEvento() {
  const [abierta, setAbierta] = useState<boolean | null>(null);
  const [aportes, setAportes] = useState<Aporte[]>([]);
  const [error, setError] = useState<string | null>(null);

  const cargar = useCallback(async () => {
    if (!isSupabaseConfigured()) {
      setError("config");
      return;
    }
    const supabase = getSupabase();
    const [fase, lista] = await Promise.all([
      supabase.from("evento").select("votacion_abierta").single(),
      supabase.from("aportes").select("id, nombre, marca, detalle").order("id"),
    ]);
    const fallo = fase.error ?? lista.error;
    if (fallo) {
      setError(fallo.message);
      return;
    }
    setError(null);
    setAbierta((fase.data as { votacion_abierta: boolean }).votacion_abierta);
    setAportes((lista.data ?? []) as Aporte[]);
  }, []);

  useEffect(() => {
    void cargar();
    const t = window.setInterval(() => void cargar(), REFRESCO_MS);
    return () => window.clearInterval(t);
  }, [cargar]);

  return { abierta, aportes, error, recargar: cargar };
}
