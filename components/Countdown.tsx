"use client";

import { APERTURA_TEXTO } from "@/lib/apertura";

export default function Countdown({ restante }: { restante: number }) {
  const total = Math.floor(restante / 1000);
  const dias = Math.floor(total / 86400);
  const horas = Math.floor((total % 86400) / 3600);
  const minutos = Math.floor((total % 3600) / 60);
  const segundos = total % 60;
  const pad = (n: number) => String(n).padStart(2, "0");

  const unidades = [
    { v: String(dias), l: "DÍAS" },
    { v: pad(horas), l: "HORAS" },
    { v: pad(minutos), l: "MIN" },
    { v: pad(segundos), l: "SEG" },
  ];

  return (
    <section className="countdown" aria-label="Cuenta regresiva para la apertura">
      <span className="mono-label">PRONTO ABRIMOS LA VOTACIÓN</span>
      <h2>Falta poco para la cata</h2>
      <div className="countdown-grid" role="timer" aria-live="off">
        {unidades.map((u) => (
          <div key={u.l} className="countdown-box">
            <span className="countdown-num">{u.v}</span>
            <span className="countdown-label">{u.l}</span>
          </div>
        ))}
      </div>
      <p className="countdown-when">
        <strong>{APERTURA_TEXTO}</strong> <span className="muted">(hora de Lima)</span>
      </p>
      <p className="reg-help">
        Vuelve a esta página a esa hora: podrás elegir tu seudónimo y calificar los 10 panetones del 1 al 10.
      </p>
    </section>
  );
}
