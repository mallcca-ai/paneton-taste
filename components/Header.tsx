"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { EVENTO } from "@/lib/config";
import ThemeToggle from "./ThemeToggle";

const ENLACES = [
  { href: "/", label: "Votar" },
  { href: "/resultados", label: "Ranking" },
  { href: "/qr", label: "Código QR" },
];

export default function Header() {
  const ruta = usePathname();

  return (
    <header className="site-header">
      <div className="header-stripe" aria-hidden="true" />
      <div className="header-row">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={EVENTO.logoSrc} alt={EVENTO.logoAlt} className="brand-logo" />
        <span className="header-sep" aria-hidden="true" />
        <Link href="/" className="brand" aria-label={`${EVENTO.titulo} — inicio`}>
          <span className="brand-seal" aria-hidden="true">
            P
          </span>
          <span className="brand-text">
            <span className="brand-title">{EVENTO.titulo}</span>
            <span className="brand-edition">{EVENTO.edicion}</span>
          </span>
        </Link>
        <ThemeToggle />
      </div>
      <nav className="header-nav" aria-label="Secciones">
        {ENLACES.map((e) => {
          const activo = e.href === "/" ? ruta === "/" : ruta?.startsWith(e.href);
          return (
            <Link key={e.href} href={e.href} className="nav-link" aria-current={activo ? "page" : undefined}>
              {e.label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
