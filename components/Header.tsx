"use client";

import Link from "next/link";
import { EVENTO } from "@/lib/config";

export default function Header() {
  return (
    <header className="site-header">
      <div className="header-stripe" aria-hidden="true" />
      <div className="header-row">
        <Link href="/" className="brand" aria-label={`${EVENTO.titulo} — inicio`}>
          <span className="brand-logo">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={EVENTO.logoSrc} alt={EVENTO.logoAlt} width={129} height={28} />
          </span>
          <span className="header-sep" aria-hidden="true" />
          <span className="brand-text">
            <span className="brand-title">{EVENTO.titulo}</span>
            <span className="brand-edition">{EVENTO.edicion}</span>
          </span>
        </Link>
      </div>
    </header>
  );
}
