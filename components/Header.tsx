"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useApertura } from "@/lib/apertura";
import { EVENTO } from "@/lib/config";

const ENLACES = [
  { href: "/votar", label: "Votar" },
  { href: "/resultados", label: "Ranking" },
  { href: "/qr", label: "Código QR" },
];

export default function Header() {
  const ruta = usePathname();
  const ap = useApertura();
  const enlaces = ap.puedePasar ? ENLACES : ENLACES.filter((e) => e.href === "/qr");

  return (
    <header className="site-header">
      <div className="header-stripe" aria-hidden="true" />
      <div className="header-row">
        <Link href="/" className="brand" aria-label={`${EVENTO.titulo} — inicio`}>
          <span className="brand-logo">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={EVENTO.logoSrc} alt={EVENTO.logoAlt} width={44} height={44} />
          </span>
          <span className="header-sep" aria-hidden="true" />
          <span className="brand-text">
            <span className="brand-title">{EVENTO.titulo}</span>
            <span className="brand-edition">{EVENTO.edicion}</span>
          </span>
        </Link>
        {ap.prueba && !ap.abierto && <span className="test-badge">MODO PRUEBA</span>}
      </div>
      <nav className="header-nav" aria-label="Secciones">
        {enlaces.map((e) => (
          <Link
            key={e.href}
            href={e.href}
            className="nav-link"
            aria-current={ruta?.startsWith(e.href) ? "page" : undefined}
          >
            {e.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
