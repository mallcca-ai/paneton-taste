/**
 * Nieve de página completa: 52 copos con tamaño, duración, posición y desfase
 * deterministas, animados solo con CSS sobre todo el viewport.
 */
const COPOS = Array.from({ length: 52 }, (_, i) => {
  const dur = 9 + ((i * 13) % 9);
  return {
    tam: 3 + ((i * 7) % 4),
    dur,
    izq: (i * 37) % 100,
    desfase: -((i * 1.7) % dur),
    plateado: i % 3 === 0,
  };
});

export default function Snow() {
  return (
    <div className="snow" aria-hidden="true">
      {COPOS.map((c, i) => (
        <span
          key={i}
          className={`flake${c.plateado ? " flake-silver" : ""}`}
          style={{
            left: `${c.izq}%`,
            width: c.tam,
            height: c.tam,
            animationDuration: `${c.dur}s`,
            animationDelay: `${c.desfase.toFixed(2)}s`,
          }}
        />
      ))}
    </div>
  );
}
