// Genera los números redondos para recortar y colocar en las fuentes.
//   npm run numeros            -> del 1 al 12
//   npm run numeros -- 15      -> del 1 al 15
// Salida en /imprimible: numeros-fuentes.html y numeros-fuentes.pdf (A4)
//   Primeras páginas: círculos grandes de 9 cm (6 por hoja).
//   Última(s):        círculos medianos de 6 cm (12 por hoja).
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const salida = join(raiz, "imprimible");
mkdirSync(salida, { recursive: true });

const TOTAL = Math.max(1, Number.parseInt(process.argv[2] ?? "12", 10) || 12);
const NUMEROS = Array.from({ length: TOTAL }, (_, i) => i + 1);

// Mismos colores que la app: impares en rojo arándano, pares en verde pino.
const ROJO = "#0a66b2";
const VERDE = "#00386b";
const ORO = "#C9A462";
const CREMA = "#F7F2E7";
const serif = "'Satoshi', 'Segoe UI', sans-serif";
const mono = "'IBM Plex Mono', Consolas, monospace";

function circulo(n, mm) {
  const color = n % 2 === 1 ? ROJO : VERDE;
  // Subrayado para no confundir 6 y 9 al girar el círculo
  const marca = n === 6 || n === 9 ? `<rect x="38" y="70.5" width="24" height="1.6" rx=".8" fill="${ORO}"/>` : "";
  return `
<svg width="${mm}mm" height="${mm}mm" viewBox="0 0 100 100">
  <circle cx="50" cy="50" r="49.6" fill="none" stroke="#9a9a92" stroke-width=".3" stroke-dasharray="1.6 1.4"/>
  <circle cx="50" cy="50" r="47.5" fill="${color}"/>
  <circle cx="50" cy="50" r="43.5" fill="none" stroke="${ORO}" stroke-width=".9"/>
  <circle cx="50" cy="50" r="41.8" fill="none" stroke="${ORO}" stroke-width=".35"/>
  <text x="50" y="22" text-anchor="middle" font-family="${mono}" font-size="5.4" font-weight="500" letter-spacing=".9" fill="#D6B676">PANETÓN Nº</text>
  <text x="50" y="66.5" text-anchor="middle" font-family="${serif}" font-weight="900" font-size="${n > 9 ? 43 : 48}" fill="${CREMA}">${n}</text>
  ${marca}
  <text x="50" y="82.5" text-anchor="middle" font-family="${serif}" font-size="6.2" font-style="italic" fill="#D6B676">Panetón Taste</text>
</svg>`;
}

function paginas(mm, columnas, porHoja) {
  const hojas = [];
  for (let i = 0; i < NUMEROS.length; i += porHoja) {
    const celdas = NUMEROS.slice(i, i + porHoja)
      .map((n) => `<div>${circulo(n, mm)}</div>`)
      .join("");
    hojas.push(`<section class="page"><div class="grid" style="grid-template-columns:repeat(${columnas},${mm + 3}mm);grid-auto-rows:${mm + (mm > 70 ? 2 : 6)}mm">${celdas}</div></section>`);
  }
  return hojas.join("\n");
}

const html = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<title>Panetón Taste — Números para las fuentes</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://api.fontshare.com/v2/css?f[]=satoshi@400,401,500,700,900,901&display=swap" rel="stylesheet">
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@500&display=swap" rel="stylesheet">
<style>
  @page { size: A4; margin: 0; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  html, body { margin: 0; background: #fff; }
  .page { width: 210mm; height: 296.5mm; display: grid; place-items: center; overflow: hidden; page-break-after: always; }
  .page:last-child { page-break-after: auto; }
  .grid { display: grid; justify-content: center; }
  .grid > div { display: grid; place-items: center; }
  svg { display: block; }
</style>
</head>
<body>
${paginas(90, 2, 6)}
${paginas(60, 3, 12)}
</body>
</html>`;

const archivoHtml = join(salida, "numeros-fuentes.html");
writeFileSync(archivoHtml, html);
console.log(`Números del 1 al ${TOTAL}`);
console.log("HTML:", archivoHtml);

const navegador = [
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
].find(existsSync);

if (!navegador) {
  console.log("No se encontró Edge/Chrome: abre el HTML e imprime (A4, sin márgenes, con gráficos de fondo).");
} else {
  const pdf = join(salida, "numeros-fuentes.pdf");
  execFileSync(
    navegador,
    ["--headless=new", "--disable-gpu", "--no-pdf-header-footer", "--virtual-time-budget=15000", `--print-to-pdf=${pdf}`, pathToFileURL(archivoHtml).href],
    { stdio: "ignore", timeout: 90000 },
  );
  console.log("PDF:", pdf);
}
