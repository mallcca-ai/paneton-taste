"use client";

import { useEffect, useState } from "react";

/**
 * Apertura del evento. Antes de esta hora la app solo muestra la cuenta regresiva.
 * Se puede cambiar con NEXT_PUBLIC_FECHA_APERTURA (formato ISO con zona horaria).
 * Por defecto: 2 de diciembre de 2026, 4:00 p. m., hora de Lima (UTC-5).
 */
export const APERTURA_ISO = process.env.NEXT_PUBLIC_FECHA_APERTURA || "2026-12-02T16:00:00-05:00";
export const APERTURA_MS = Date.parse(APERTURA_ISO);

// Código de acceso de prueba (opcional). Sin él, no hay acceso anticipado.
const CLAVE = process.env.NEXT_PUBLIC_ACCESO_PRUEBA ?? "";
const STORAGE_KEY = "paneton-taste:acceso-prueba";

const TEXTO_BASE = new Intl.DateTimeFormat("es-PE", {
  weekday: "long",
  day: "numeric",
  month: "long",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
  timeZone: "America/Lima",
}).format(APERTURA_MS);

// "miércoles, 2 de diciembre, 4:00 p. m." → primera letra en mayúscula
export const APERTURA_TEXTO = TEXTO_BASE.charAt(0).toUpperCase() + TEXTO_BASE.slice(1);

/**
 * Estado de la apertura.
 * - `?acceso=<código>` activa el modo prueba en este navegador (se guarda en localStorage).
 * - `?acceso=salir` lo desactiva.
 */
export function useApertura() {
  const [ahora, setAhora] = useState<number | null>(null);
  const [prueba, setPrueba] = useState(false);

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const acceso = params.get("acceso");
      if (acceso !== null) {
        if (CLAVE && acceso === CLAVE) localStorage.setItem(STORAGE_KEY, CLAVE);
        else if (acceso === "salir") localStorage.removeItem(STORAGE_KEY);
        params.delete("acceso");
        const qs = params.toString();
        window.history.replaceState(null, "", window.location.pathname + (qs ? `?${qs}` : "") + window.location.hash);
      }
      setPrueba(CLAVE !== "" && localStorage.getItem(STORAGE_KEY) === CLAVE);
    } catch {
      /* almacenamiento no disponible */
    }
  }, []);

  useEffect(() => {
    setAhora(Date.now());
    const t = window.setInterval(() => {
      const n = Date.now();
      setAhora(n);
      if (n >= APERTURA_MS) window.clearInterval(t);
    }, 1000);
    return () => window.clearInterval(t);
  }, []);

  const listo = ahora !== null;
  const abierto = listo && ahora >= APERTURA_MS;
  const restante = listo ? Math.max(0, APERTURA_MS - ahora) : 0;
  return { listo, abierto, prueba, puedePasar: abierto || prueba, restante };
}
