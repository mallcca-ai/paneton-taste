/**
 * Nieve del hero: 26 copos con tamaño, duración, posición y desfase deterministas
 * (misma fórmula que el diseño de referencia), animados solo con CSS.
 */
const COPOS = Array.from({ length: 26 }, (_, i) => ({
  tam: 2 + ((i * 7) % 4),
  dur: 7 + ((i * 13) % 9),
  izq: (i * 37) % 100,
  desfase: -((i * 1.7) % (7 + ((i * 13) % 9))),
  dorado: i % 4 === 0,
}));

export default function Snow() {
  return (
    <div className="snow" aria-hidden="true">
      {COPOS.map((c, i) => (
        <span
          key={i}
          className={`flake${c.dorado ? " flake-gold" : ""}`}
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
