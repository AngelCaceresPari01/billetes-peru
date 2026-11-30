// Extrae los logos (UNSA e Ingeniería de Sistemas) del PDF de la plantilla oficial y los guarda
// como PNG con transparencia: el PDF trae cada logo como JPEG + máscara alfa (SMask).
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const { execFileSync } = require('child_process');

const PDF = process.argv[2];
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const salida = path.join(__dirname, 'img', 'plantilla');
fs.mkdirSync(salida, { recursive: true });

// --- Objetos del PDF (los tokens vienen separados por saltos de línea) ---
const buf = fs.readFileSync(PDF);
const txt = buf.toString('latin1');
const objetos = {};
const re = /(\d+)\s+0\s+obj\s*<<([\s\S]*?)>>\s*stream\r?\n/g;
let m;
while ((m = re.exec(txt))) {
  const ini = m.index + m[0].length;
  objetos[m[1]] = { dict: m[2].replace(/\s+/g, ' '), datos: buf.subarray(ini, txt.indexOf('endstream', ini)) };
}

// --- PNG en escala de grises (para la máscara) ---
const tablaCrc = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (b) => { let c = 0xffffffff; for (const x of b) c = tablaCrc[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function trozo(tipo, datos) {
  const t = Buffer.from(tipo, 'latin1');
  const len = Buffer.alloc(4); len.writeUInt32BE(datos.length);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(Buffer.concat([t, datos])));
  return Buffer.concat([len, t, datos, crc]);
}
function pngGris(w, h, pixeles) {
  const filas = Buffer.alloc((w + 1) * h);
  for (let y = 0; y < h; y++) pixeles.copy(filas, y * (w + 1) + 1, y * w, (y + 1) * w);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 0;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), trozo('IHDR', ihdr), trozo('IDAT', zlib.deflateSync(filas)), trozo('IEND', Buffer.alloc(0))]);
}

// --- Componer JPEG + máscara en Chrome y leer el PNG resultante ---
const logos = [];
for (const o of Object.values(objetos)) {
  if (!/\/Subtype \/Image/.test(o.dict) || !/\/DCTDecode/.test(o.dict)) continue;
  const w = +o.dict.match(/\/Width (\d+)/)[1];
  const h = +o.dict.match(/\/Height (\d+)/)[1];
  const mascara = objetos[o.dict.match(/\/SMask (\d+)/)[1]];
  const gris = zlib.inflateSync(mascara.datos);
  logos.push({ w, h, jpg: o.datos.toString('base64'), mascara: pngGris(w, h, gris).toString('base64') });
}
const pagina = `<!doctype html><html><body><pre id="r"></pre><script>
const logos = ${JSON.stringify(logos)};
const cargar = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.src = src; });
(async () => {
  const res = [];
  for (const l of logos) {
    const c = document.createElement('canvas'); c.width = l.w; c.height = l.h; const x = c.getContext('2d');
    x.drawImage(await cargar('data:image/jpeg;base64,' + l.jpg), 0, 0);
    const color = x.getImageData(0, 0, l.w, l.h);
    const m = document.createElement('canvas'); m.width = l.w; m.height = l.h; const mx = m.getContext('2d');
    mx.drawImage(await cargar('data:image/png;base64,' + l.mascara), 0, 0);
    const alfa = mx.getImageData(0, 0, l.w, l.h).data;
    for (let i = 0; i < alfa.length; i += 4) color.data[i + 3] = alfa[i];
    x.putImageData(color, 0, 0);
    res.push(c.toDataURL('image/png'));
  }
  document.getElementById('r').textContent = res.join('\\n');
})();
</script></body></html>`;
const temp = path.join(salida, '_logos.html');
fs.writeFileSync(temp, pagina);
const dom = execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--virtual-time-budget=5000', '--dump-dom', 'file:///' + temp.replace(/\\/g, '/')], { maxBuffer: 50e6 }).toString();
fs.unlinkSync(temp);
const urls = (dom.match(/data:image\/png;base64,[A-Za-z0-9+/=]+/g) || []);
urls.forEach((u, i) => {
  const nombre = logos[i].w > 500 ? 'logo_unsa.png' : 'logo_sistemas.png';
  fs.writeFileSync(path.join(salida, nombre), Buffer.from(u.split(',')[1], 'base64'));
  console.log(nombre, `${logos[i].w}x${logos[i].h}`);
});
