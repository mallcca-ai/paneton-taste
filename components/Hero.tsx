import { EVENTO } from "@/lib/config";
import Ornament from "./Ornament";

/** Banner con marco tartán y banderines. */
export default function Hero({ chips }: { chips: string[] }) {
  return (
    <>
      <section className="hero-frame">
        <div className="hero">
          <span className="hero-kicker">✦ {EVENTO.kicker.toUpperCase()} ✦</span>
          <h1>
            Panetón <em>Taste</em>
          </h1>
          <Ornament />
          <p className="hero-intro">{EVENTO.intro}</p>
          <div className="hero-chips">
            {chips.map((c) => (
              <span key={c}>{c}</span>
            ))}
          </div>
        </div>
      </section>
      <div className="bunting" aria-hidden="true" />
    </>
  );
}
