"use client";

import QRCode from "qrcode";
import { useEffect, useState } from "react";
import { EVENTO } from "@/lib/config";

const OSCURO = "#1C211E";
const CLARO = "#FFFFFF";

const limpiar = (u: string) => u.trim().replace(/\/+$/, "");

export default function QrClient() {
  const [url, setUrl] = useState("");
  const [svg, setSvg] = useState("");
  const [copiado, setCopiado] = useState(false);
  const [aviso, setAviso] = useState("");

  useEffect(() => {
    setUrl(limpiar(process.env.NEXT_PUBLIC_SITE_URL ?? "") || window.location.origin);
  }, []);

  const destino = url ? `${limpiar(url)}/` : "";

  useEffect(() => {
    if (!destino) return;
    let cancelado = false;
    QRCode.toString(destino, { type: "svg", errorCorrectionLevel: "M", margin: 0, color: { dark: OSCURO, light: CLARO } })
      .then((s) => !cancelado && setSvg(s))
      .catch(() => !cancelado && setSvg(""));
    return () => {
      cancelado = true;
    };
  }, [destino]);

  function avisar(t: string) {
    setAviso(t);
    setTimeout(() => setAviso(""), 2200);
  }

  function bajar(href: string, nombre: string) {
    const a = document.createElement("a");
    a.href = href;
    a.download = nombre;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  async function descargarPng() {
    const png = await QRCode.toDataURL(destino, {
      errorCorrectionLevel: "M",
      margin: 4,
      width: 1200,
      color: { dark: OSCURO, light: CLARO },
    });
    bajar(png, "paneton-taste-qr.png");
    avisar("QR descargado");
  }

  function descargarSvg() {
    const href = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
    bajar(href, "paneton-taste-qr.svg");
    setTimeout(() => URL.revokeObjectURL(href), 1000);
    avisar("SVG descargado");
  }

  async function copiar() {
    try {
      await navigator.clipboard.writeText(destino);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 1800);
    } catch {
      /* portapapeles no disponible */
    }
  }

  return (
    <section className="qr-layout">
      <div className="poster-frame">
        <div className="poster">
          <span className="poster-kicker">{EVENTO.titulo.toUpperCase()} · {EVENTO.edicion.split(" ")[0]}</span>
          <h2>
            Escanea <em>y vota</em>
          </h2>
          {svg ? <div className="qr-box" dangerouslySetInnerHTML={{ __html: svg }} /> : <div className="qr-box skeleton" />}
          <span className="poster-url">{destino.replace(/^https?:\/\//, "")}</span>
          <div className="poster-rule" />
          <div className="poster-foot">
            <span>NOTA DEL 1 AL 10</span>
            <span>LISTO EN 20 S</span>
          </div>
        </div>
      </div>

      <div className="qr-side">
        <div>
          <span className="mono-label">ACCESO RÁPIDO</span>
          <h1>Código QR del evento</h1>
          <p className="lead">
            Imprime la tarjeta y colócala en la mesa de degustación. Al escanearla se abre la portada: eligen su seudónimo y califican.
          </p>
        </div>
        <label className="field">
          <span>Enlace de votación</span>
          <input
            type="url"
            inputMode="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://tu-app.vercel.app"
          />
        </label>
        <div className="btn-row">
          <button type="button" className="btn btn-pine" onClick={copiar} disabled={!destino}>
            {copiado ? "Enlace copiado ✓" : "Copiar enlace"}
          </button>
          <button type="button" className="btn btn-line" onClick={descargarPng} disabled={!destino}>
            Descargar PNG
          </button>
          <button type="button" className="btn btn-line" onClick={descargarSvg} disabled={!svg}>
            Descargar SVG
          </button>
          <button type="button" className="btn btn-line" onClick={() => window.print()} disabled={!svg}>
            Imprimir
          </button>
        </div>
        <div className="url-dash">{destino}</div>
      </div>
      {aviso && <div className="toast" role="status">{aviso}</div>}
    </section>
  );
}
