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

const OSCURO = "#00386b";
const svg = await QRCode.toString(url, { type: "svg", errorCorrectionLevel: "M", margin: 0, color: { dark: OSCURO, light: "#FFFFFF" } });
await QRCode.toFile(join(salida, "qr.png"), url, { errorCorrectionLevel: "M", margin: 4, width: 1200, color: { dark: OSCURO, light: "#FFFFFF" } });
writeFileSync(join(salida, "qr.svg"), svg);

const logo = "data:image/png;base64," + readFileSync(join(raiz, "public", "fluor.png")).toString("base64");

// Tarjeta de 105 x 148 mm (A6). La versión grande es la misma tarjeta ampliada.
const tarjeta = `
<div class="card">
  <header><img src="${logo}" alt="Fluor"></header>
  <main>
    <div class="kicker">CATA NAVIDE&Ntilde;A</div>
    <div class="title">Panet&oacute;n Taste</div>
    <div class="cta">Escanea y califica</div>
    <div class="qr">${svg}</div>
    <div class="url">${visible}</div>
  </main>
  <footer>
    <div><i>1</i>Elige tu seud&oacute;nimo</div>
    <div><i>2</i>Prueba cada panet&oacute;n</div>
    <div><i>3</i>Califica del 1 al 10</div>
  </footer>
</div>`;

const html = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<title>Panet&oacute;n Taste — QR para la mesa</title>
<link href="https://api.fontshare.com/v2/css?f[]=satoshi@400,401,500&display=swap" rel="stylesheet">
<style>
  @page { size: A4; margin: 0; }
  * { box-sizing: border-box; margin: 0; font-style: normal; font-weight: 400; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  html, body { background: #fff; }
  body { font-family: "Satoshi", "Segoe UI", sans-serif; color: #172130; }
  .page { width: 210mm; height: 297mm; position: relative; page-break-after: always; overflow: hidden; }
  .page:last-child { page-break-after: auto; }

  /* --- Tarjeta (diseño nativo 105 x 148 mm) --- */
  .card { width: 105mm; height: 148mm; display: flex; flex-direction: column; background: #00386b; border: .3mm solid #00386b; border-radius: 4mm; overflow: hidden; text-align: center; }
  header { height: 24mm; flex: none; display: grid; place-items: center; background: #fff; }
  header img { width: 40mm; display: block; }
  main { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; color: #fff; border-top: 1.2mm solid #c3ceda; background: radial-gradient(120% 80% at 50% 0%, #0a5596, #00386b 55%, #00223f); }
  .kicker { font-size: 2.6mm; letter-spacing: .9mm; color: #dbe3ee; }
  .title { font-size: 10.5mm; line-height: 1.15; letter-spacing: -.15mm; margin-top: 1mm; }
  .cta { font-size: 4.2mm; color: #cfe0f3; margin-top: .6mm; }
  .qr { width: 58mm; height: 58mm; padding: 4mm; background: #fff; border-radius: 3mm; margin-top: 4mm; }
  .qr svg { width: 100%; height: 100%; display: block; }
  .url { font-size: 3mm; color: #cfe0f3; margin-top: 3mm; }
  footer { height: 20mm; flex: none; display: grid; grid-template-columns: repeat(3, 1fr); align-items: center; padding: 0 3mm; background: #eef2f8; }
  footer div { display: flex; flex-direction: column; align-items: center; gap: 1.2mm; font-size: 2.5mm; }
  footer i { width: 6mm; height: 6mm; display: grid; place-items: center; border-radius: 50%; background: #0a66b2; color: #fff; font-size: 3mm; }

  /* --- Página 1: una tarjeta grande centrada (A4) --- */
  .big { position: absolute; left: 50%; top: 50%; width: 105mm; height: 148mm; transform: translate(-50%, -50%) scale(1.7); }

  /* --- Página 2: cuatro tarjetas A6 para recortar --- */
  .grid { position: absolute; inset: 0; display: grid; grid-template-columns: 105mm 105mm; grid-template-rows: 148.5mm 148.5mm; }
  .cell { display: grid; place-items: center; border: 0 dashed #b9c2cf; }
  .cell:nth-child(1) { border-right-width: .3mm; border-bottom-width: .3mm; }
  .cell:nth-child(2) { border-bottom-width: .3mm; }
  .cell:nth-child(3) { border-right-width: .3mm; }
  .cell .card { transform: scale(.93); }
</style>
</head>
<body>
  <section class="page">
    <div class="big">${tarjeta}</div>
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
