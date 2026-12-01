"use client";

import { useCallback, useEffect, useState } from "react";
import { getSupabase, isSupabaseConfigured } from "./supabase";
import type { EstadoVotante } from "./types";
import { getVoterId } from "./voter";

/**
 * Estado de este navegador según la base de datos (registrado, usuario y voto).
 * El navegador solo guarda su identificador; lo demás se consulta en Supabase.
 */
export function useVotante() {
  const [estado, setEstado] = useState<EstadoVotante | null>(null);
  const [error, setError] = useState<string | null>(null);

  const cargar = useCallback(async () => {
    if (!isSupabaseConfigured()) {
      setError("config");
      return;
    }
    const { data, error: rpcError } = await getSupabase().rpc("mi_estado", { p_voter_id: getVoterId() });
    if (rpcError) {
      setError(rpcError.message);
    } else {
      setError(null);
      setEstado(data as EstadoVotante);
    }
  }, []);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  return { estado, error, cargando: estado === null && error === null, setEstado, recargar: cargar };
}
