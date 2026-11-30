// Genera guion.html (guion del video de 7 minutos) a partir de las notas de build.js.
const fs = require('fs');
const path = require('path');

const fuente = fs.readFileSync(path.join(__dirname, 'build.js'), 'utf8');
const titulos = [...fuente.matchAll(/\/\/ =+ (\d+)\. ([^=]+?) =+/g)].map((m) => m[2].trim());
const notas = [...fuente.matchAll(/addNotes\('([^']+)'\)/g)].map((m) => m[1]);
const ritmo = 140; // palabras por minuto
let t = 0;
const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;

const filas = notas.map((n, i) => {
  const seg = (n.split(/\s+/).length / ritmo) * 60;
  const fila = `<tr><td>${i + 1}</td><td>${titulos[i] || ''}</td><td>${fmt(t)}–${fmt(t + seg)}</td><td>${n}</td></tr>`;
  t += seg;
  if (i === 9) {
    const demo = 45;
    t += demo;
    return fila + `<tr class="demo"><td>—</td><td>Demostración</td><td>${fmt(t - demo)}–${fmt(t)}</td><td>Mostrar la app en el celular (grabación de pantalla): abrir Reconocer, enfocar un billete y dejar que se escuche la voz; luego sumar dos billetes en el Sumador con un monto a pagar.</td></tr>`;
  }
  return fila;
}).join('\n');

const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Guion del video — Billetes Perú</title>
<style>
  @page { size: A4; margin: 2cm; @top-right { content: counter(page); font: 10pt Calibri, Arial, sans-serif; } }
  body { font: 11pt Calibri, Arial, sans-serif; color: #111; }
  h1 { font-size: 18pt; margin: 0 0 4pt; } p { margin: 0 0 10pt; }
  table { border-collapse: collapse; width: 100%; }
  th, td { border-bottom: 1px solid #bbb; padding: 5pt 6pt; vertical-align: top; text-align: left; }
  th { background: #FFD600; } td:nth-child(1) { width: 18pt; } td:nth-child(2) { width: 90pt; font-weight: bold; } td:nth-child(3) { width: 58pt; white-space: nowrap; }
  tr { break-inside: avoid; } .demo td { background: #f1f3f4; font-style: italic; }
</style></head><body>
<h1>Guion del video — Billetes Perú (máximo 7 minutos)</h1>
<p>Feria de Proyectos 2026 · Categoría III. Lectura a unas ${ritmo} palabras por minuto; duración estimada: <strong>${fmt(t)}</strong>, incluida la demostración. Grabar en MP4 con las diapositivas en pantalla completa; pueden hablar como máximo tres integrantes.</p>
<table><thead><tr><th>#</th><th>Diapositiva</th><th>Tiempo</th><th>Qué decir</th></tr></thead><tbody>
${filas}
</tbody></table>
</body></html>`;
fs.writeFileSync(path.join(__dirname, 'guion.html'), html);
console.log('duración estimada', fmt(t));
