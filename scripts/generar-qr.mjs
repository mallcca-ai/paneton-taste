// Genera el QR imprimible para la mesa.
//   npm run qr                      -> usa https://paneton-taste.vercel.app
//   npm run qr -- https://otra.url  -> usa otra URL
// Salida en /imprimible: qr-mesa.html, qr-mesa.pdf (A4), qr.png y qr.svg
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import QRCode from "qrcode";

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const salida = join(raiz, "imprimible");
mkdirSync(salida, { recursive: true });

const url = (process.argv[2] || "https://paneton-taste.vercel.app").replace(/\/+$/, "") + "/";
const visible = url.replace(/^https?:\/\//, "").replace(/\/$/, "");

const OSCURO = "#1C211E";
const svg = await QRCode.toString(url, { type: "svg", errorCorrectionLevel: "M", margin: 0, color: { dark: OSCURO, light: "#FFFFFF" } });
await QRCode.toFile(join(salida, "qr.png"), url, { errorCorrectionLevel: "M", margin: 4, width: 1200, color: { dark: OSCURO, light: "#FFFFFF" } });
writeFileSync(join(salida, "qr.svg"), svg);

const logo = "data:image/png;base64," + readFileSync(join(raiz, "public", "ukha.png")).toString("base64");

// Tarjeta de 105 x 148 mm (A6). La versión grande es la misma tarjeta ampliada.
const tarjeta = `
<div class="card">
  <div class="tartan">
    <div class="inner">
      <div class="badge"><img src="${logo}" alt="United Kingdom Healthcare Alliance"></div>
      <div class="kicker">&#10022; A VERY BRITISH CHRISTMAS &#10022;</div>
      <div class="title">Panet&oacute;n <em>Taste</em></div>
      <div class="orn">&#10022; &#10086; &#10022;</div>
      <div class="cta">Escanea <em>y califica</em></div>
      <div class="qr">${svg}</div>
      <div class="url">${visible}</div>
      <div class="rule"></div>
      <div class="foot"><span>CATA A CIEGAS</span><span>NOTA DEL 1 AL 10</span></div>
    </div>
  </div>
</div>`;

const html = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<title>Pan&eacute;t&oacute;n Taste — QR para la mesa</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Libre+Caslon+Text:ital,wght@0,400;0,700;1,400&family=IBM+Plex+Mono:wght@400;500&display=swap" rel="stylesheet">
<style>
  @page { size: A4; margin: 0; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  html, body { margin: 0; background: #fff; }
  body { font-family: "Libre Caslon Text", Georgia, serif; color: #1c211e; }
  .page { width: 210mm; height: 297mm; position: relative; page-break-after: always; overflow: hidden; }
  .page:last-child { page-break-after: auto; }

  /* --- Tarjeta (diseño nativo 105 x 148 mm) --- */
  .card { width: 105mm; height: 148mm; padding: 4mm; background: #1f3b30; border-radius: 1.5mm; }
  .tartan {
    width: 100%; height: 100%; padding: 3.2mm; border-radius: 1mm;
    background-color: #fcf9f3;
    background-image:
      repeating-linear-gradient(90deg, rgba(123,33,48,.85) 0 2mm, transparent 2mm 5mm, rgba(31,59,48,.8) 5mm 5.5mm, transparent 5.5mm 8mm),
      repeating-linear-gradient(0deg, rgba(123,33,48,.6) 0 2mm, transparent 2mm 5mm, rgba(31,59,48,.7) 5mm 5.5mm, transparent 5.5mm 8mm);
  }
  .inner {
    height: 100%; background: #fcf9f3; border: .25mm solid #b08d4a; outline: .25mm solid #b08d4a; outline-offset: -1.3mm;
    border-radius: .8mm; padding: 5mm 5mm 4mm; display: flex; flex-direction: column; align-items: center; gap: 1.7mm; text-align: center;
  }
  .badge { width: 15mm; height: 15mm; border-radius: 50%; background: #1f3b30; display: grid; place-items: center;
    box-shadow: inset 0 0 0 .5mm #1f3b30, inset 0 0 0 .75mm #c9a462; }
  .badge img { width: 12.5mm; height: 12.5mm; display: block; }
  .kicker { font: 500 2.1mm "IBM Plex Mono", ui-monospace, monospace; letter-spacing: .38mm; color: #7a5c26; margin-top: .6mm; }
  .title { font-size: 9.6mm; line-height: 1; letter-spacing: -.1mm; }
  .title em, .cta em { color: #7b2130; font-style: italic; }
  .orn { font-size: 3.2mm; color: #b08d4a; letter-spacing: .9mm; }
  .cta { font-size: 5.4mm; line-height: 1.05; margin-top: .5mm; }
  .qr { width: 56mm; height: 56mm; padding: 2.2mm; background: #fff; border: .2mm solid #d8cdb8; border-radius: 1mm; margin-top: .6mm; }
  .qr svg { width: 100%; height: 100%; display: block; }
  .url { font: 500 2.6mm "IBM Plex Mono", ui-monospace, monospace; color: #5a5e58; }
  .rule { width: 100%; height: .2mm; background: #d8cdb8; margin-top: auto; }
  .foot { width: 100%; display: flex; justify-content: space-between; font: 500 2mm "IBM Plex Mono", ui-monospace, monospace; letter-spacing: .2mm; }
  .foot span:last-child { color: #7b2130; }

  /* --- Página 1: una tarjeta grande centrada (A4) --- */
  .big { position: absolute; left: 50%; top: 50%; width: 105mm; height: 148mm; transform: translate(-50%, -50%) scale(1.7); }
  .tip { position: absolute; left: 0; right: 0; bottom: 8mm; text-align: center; font: 400 2.8mm "IBM Plex Mono", ui-monospace, monospace; color: #8a8a80; }

  /* --- Página 2: cuatro tarjetas A6 para recortar --- */
  .grid { position: absolute; inset: 0; display: grid; grid-template-columns: 105mm 105mm; grid-template-rows: 148.5mm 148.5mm; }
  .cell { display: grid; place-items: center; border: 0 dashed #b9b9b0; }
  .cell:nth-child(1) { border-right-width: .3mm; border-bottom-width: .3mm; }
  .cell:nth-child(2) { border-bottom-width: .3mm; }
  .cell:nth-child(3) { border-right-width: .3mm; }
  .cell .card { transform: scale(.95); }
</style>
</head>
<body>
  <section class="page">
    <div class="big">${tarjeta}</div>
    <div class="tip">${visible}</div>
  </section>
  <section class="page">
    <div class="grid">
      <div class="cell">${tarjeta}</div>
      <div class="cell">${tarjeta}</div>
      <div class="cell">${tarjeta}</div>
      <div class="cell">${tarjeta}</div>
    </div>
  </section>
</body>
</html>`;

const archivoHtml = join(salida, "qr-mesa.html");
writeFileSync(archivoHtml, html);
console.log("QR apunta a:", url);
console.log("HTML:", archivoHtml);

// PDF con Edge o Chrome (sin cabeceras ni pies de página)
const navegadores = [
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
];
const navegador = navegadores.find(existsSync);
if (!navegador) {
  console.log("No se encontró Edge/Chrome: abre qr-mesa.html en el navegador e imprime (A4, sin márgenes, con gráficos de fondo).");
} else {
  const pdf = join(salida, "qr-mesa.pdf");
  execFileSync(
    navegador,
    ["--headless=new", "--disable-gpu", "--no-pdf-header-footer", "--virtual-time-budget=15000", `--print-to-pdf=${pdf}`, pathToFileURL(archivoHtml).href],
    { stdio: "ignore", timeout: 90000 },
  );
  console.log("PDF:", pdf);
}
