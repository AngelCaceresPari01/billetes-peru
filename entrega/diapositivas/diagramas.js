// Extrae los diagramas SVG del documento de artefactos y los convierte en PNG (vía Chrome headless)
// para usarlos en las diapositivas.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const html = fs.readFileSync(path.join(__dirname, '..', 'artefactos.html'), 'utf8');
const svgs = html.match(/<svg[\s\S]*?<\/svg>/g);
const nombres = ['casos_uso', 'arquitectura_capas', 'clases', 'secuencia', 'navegacion'];
const salida = path.join(__dirname, 'img');
fs.mkdirSync(salida, { recursive: true });

svgs.slice(0, nombres.length).forEach((svg, i) => {
  const [, , , w, h] = svg.match(/viewBox="(\d+) (\d+) (\d+) (\d+)"/).map(Number);
  const pagina = `<!doctype html><html><head><meta charset="utf-8"><style>
    html, body { margin: 0; background: #fff; }
    svg { display: block; width: ${w}px; height: ${h}px; }
    svg text { font-family: Calibri, Arial, sans-serif; }
  </style></head><body>${svg.replace(/width="100%"/, '')}</body></html>`;
  const temp = path.join(salida, `_${nombres[i]}.html`);
  fs.writeFileSync(temp, pagina);
  const png = path.join(salida, `${nombres[i]}.png`);
  execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=2',
    `--window-size=${w},${h}`, `--screenshot=${png}`, 'file:///' + temp.replace(/\\/g, '/')], { stdio: 'ignore' });
  fs.unlinkSync(temp);
  console.log(nombres[i], `${w}x${h}`, fs.statSync(png).size, 'bytes');
});
