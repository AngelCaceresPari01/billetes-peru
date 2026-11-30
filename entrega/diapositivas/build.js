// Genera Billetes_Peru_Feria2026.pptx (pptxgenjs) y una vista previa HTML con el mismo diseño
// para revisar desbordes de texto sin PowerPoint.
const fs = require('fs');
const path = require('path');
const pptxgen = require('pptxgenjs');
const { applyTheme } = require(process.env.PPTX_SKILL + '/scripts/apply_theme.js');

const THEME = {
  name: 'Billetes Peru',
  headFontFace: 'Arial',
  bodyFontFace: 'Calibri',
  colors: {
    dk1: '111111', lt1: 'FFFFFF', dk2: '3A3A3A', lt2: 'F1F3F4',
    accent1: 'FFD600', accent2: '0E7C86', accent3: 'C8414F', accent4: '2E7D32', accent5: '6B7280', accent6: '1F3A5F',
    hlink: '0E7C86', folHlink: '6B7280',
  },
};
const HEX = { tx1: 'dk1', tx2: 'dk2', bg1: 'lt1', bg2: 'lt2' };
const hex = (c) => THEME.colors[HEX[c] || c.replace('accent', 'accent')] || c;

const pres = new pptxgen();
pres.layout = 'LAYOUT_16x9';
pres.title = 'Billetes Perú — Feria de Proyectos 2026';
pres.author = 'Angel Raul Caceres Pari y Francis Willian Ayamamani Añasco';
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
const C = pres.SchemeColor;
// Clave de color del diseño -> color de esquema de PowerPoint
const K = { tx1: C.text1, tx2: C.text2, bg1: C.background1, bg2: C.background2, accent1: C.accent1, accent2: C.accent2,
  accent3: C.accent3, accent4: C.accent4, accent5: C.accent5, accent6: C.accent6 };

pres.defineSlideMaster({
  title: 'OSCURO',
  background: { color: THEME.colors.dk1 },
});
pres.defineSlideMaster({
  title: 'CONTENIDO',
  background: { color: THEME.colors.lt1 },
  objects: [
    { placeholder: { options: { name: 'title', type: 'title', x: 0.5, y: 0.28, w: 9, h: 0.62, fontFace: 'Arial', fontSize: 26,
      bold: true, color: K.tx1, valign: 'middle', margin: 0 }, text: '' } },
    { text: { text: 'Billetes Perú · Feria de Proyectos 2026 · EPIS – UNSA',
      options: { x: 0.5, y: 5.22, w: 6, h: 0.28, fontSize: 10, color: K.accent5, margin: 0 } } },
  ],
  slideNumber: { x: 8.9, y: 5.22, w: 0.6, h: 0.28, fontSize: 10, color: K.accent5, align: 'right' },
});

// ---- Registro para la vista previa ----
const vista = [];
let actual;

function nueva(master, seccion, titulo) {
  if (seccion) pres.addSection({ title: seccion });
  const s = pres.addSlide({ masterName: master, sectionTitle: seccion || vista[vista.length - 1].seccion });
  actual = { master, seccion: seccion || vista[vista.length - 1].seccion, elementos: [], titulo };
  vista.push(actual);
  if (titulo) s.addText(titulo, { placeholder: 'title' });
  return s;
}

// Texto (con fondo opcional en forma redondeada)
function texto(s, contenido, o) {
  const op = {
    x: o.x, y: o.y, w: o.w, h: o.h, fontSize: o.size || 14, bold: !!o.bold, italic: !!o.italic,
    color: K[o.color || 'tx1'], align: o.align || 'left', valign: o.valign || 'top', isTextBox: true,
    objectName: o.name || 'Texto', paraSpaceAfter: o.para || 0,
  };
  if (o.head) op.fontFace = '+mj-lt';
  if (o.margin === 0) op.margin = 0;
  if (o.fill) {
    op.fill = { color: K[o.fill] };
    op.shape = pres.ShapeType.roundRect;
    op.rectRadius = o.radius ?? 0.08;
  }
  if (o.line) op.line = { color: K[o.line], width: 1 };
  let datos = contenido;
  if (Array.isArray(contenido)) {
    datos = contenido.map((r, i) => {
      const ro = typeof r === 'string' ? { text: r, options: {} } : { text: r.text, options: { ...(r.options || {}) } };
      if (o.bullets) ro.options.bullet = r.options?.bullet ?? { indent: 14 };
      if (ro.options.color) ro.options.color = K[ro.options.color];
      if (i < contenido.length - 1 && ro.options.breakLine !== false) ro.options.breakLine = true;
      return ro;
    });
  }
  s.addText(datos, op);
  actual.elementos.push({ tipo: 'texto', contenido, o });
}

function imagen(s, archivo, o) {
  s.addImage({ path: path.join(__dirname, 'img', archivo), x: o.x, y: o.y, w: o.w, h: o.h, altText: o.alt, objectName: o.alt });
  if (o.borde) s.addShape(pres.ShapeType.rect, { x: o.x, y: o.y, w: o.w, h: o.h, fill: { type: 'none' }, line: { color: K[o.borde], width: 1.5 }, objectName: 'Marco' });
  actual.elementos.push({ tipo: 'imagen', archivo, o });
}

function forma(s, o) {
  const tipo = o.circulo ? pres.ShapeType.ellipse : (o.radius ? pres.ShapeType.roundRect : pres.ShapeType.rect);
  s.addShape(tipo, { x: o.x, y: o.y, w: o.w, h: o.h, fill: { color: K[o.fill] }, line: o.line ? { color: K[o.line], width: 1 } : { type: 'none' },
    rectRadius: o.radius, objectName: o.name || 'Forma' });
  actual.elementos.push({ tipo: 'forma', o });
}

function flecha(s, o) {
  s.addShape(pres.ShapeType.rightArrow, { x: o.x, y: o.y, w: o.w, h: o.h, fill: { color: K[o.fill || 'accent5'] }, line: { type: 'none' }, objectName: 'Flecha' });
  actual.elementos.push({ tipo: 'flecha', o });
}

// Círculo con número o letra (motivo visual del diseño)
function insignia(s, txt, o) {
  texto(s, txt, { ...o, w: o.d, h: o.d, size: o.size || 14, bold: true, align: 'center', valign: 'middle', fill: o.fill || 'accent1',
    color: o.color || 'tx1', radius: o.d / 2, margin: 0, name: 'Insignia' });
}

// ============ 1. Portada ============
let s = nueva('OSCURO', 'Presentación');
texto(s, 'FERIA DE PROYECTOS 2026 · CATEGORÍA III', { x: 0.6, y: 0.55, w: 4.3, h: 0.36, size: 12, bold: true, fill: 'accent1', align: 'center', valign: 'middle', radius: 0.18, margin: 0 });
texto(s, 'Billetes Perú', { x: 0.6, y: 1.1, w: 6.2, h: 0.95, size: 48, bold: true, color: 'bg1', head: true, margin: 0, valign: 'middle' });
texto(s, 'Aplicación móvil accesible que reconoce billetes peruanos con la cámara y dice su valor en voz alta', { x: 0.6, y: 2.1, w: 6.0, h: 0.9, size: 18, color: 'accent1', margin: 0 });
texto(s, [
  { text: 'Angel Raul Caceres Pari · Francis Willian Ayamamani Añasco', options: { bold: true, color: 'bg1' } },
  { text: 'Plataformas Emergentes · Asesor: Ing. R. Fabrizio Calienes R.', options: { color: 'bg2' } },
  { text: 'Escuela Profesional de Ingeniería de Sistemas – UNSA', options: { color: 'bg2' } },
], { x: 0.6, y: 3.55, w: 6.2, h: 1.1, size: 13, margin: 0, para: 4 });
forma(s, { x: 7.12, y: 0.42, w: 2.32, h: 4.83, fill: 'accent1', radius: 0.12 });
imagen(s, 'reconocer_billete_20.jpg', { x: 7.22, y: 0.52, w: 2.12, h: 4.63, alt: 'App reconociendo un billete de 20 soles' });
s.addNotes('Buenos días. Somos Angel Caceres y Francis Ayamamani, de la Escuela de Ingeniería de Sistemas. Presentamos Billetes Perú, una aplicación móvil que reconoce los billetes peruanos con la cámara del celular y dice su valor en voz alta. Está pensada para personas ciegas o con baja visión, y todo el reconocimiento ocurre dentro del teléfono, sin internet.');

// ============ 2. Problema ============
s = nueva('CONTENIDO', 'Problema y objetivos', 'El problema: reconocer billetes sin ver');
const datos = [
  ['2200 millones', 'de personas en el mundo tienen deficiencia visual (OMS, 2019)'],
  ['48,3 %', 'de las personas con discapacidad en el Perú tiene dificultad para ver (INEI, 2017)'],
  ['2 familias', 'de billetes circulan a la vez, con diseños y marcas distintas (BCRP)'],
];
datos.forEach(([n, d], i) => {
  const x = 0.5 + i * 3.05;
  forma(s, { x, y: 1.1, w: 2.85, h: 1.55, fill: 'bg2', radius: 0.1 });
  texto(s, n, { x: x + 0.15, y: 1.18, w: 2.55, h: 0.6, size: 22, bold: true, color: 'accent2', head: true, margin: 0, valign: 'middle' });
  texto(s, d, { x: x + 0.15, y: 1.8, w: 2.55, h: 0.8, size: 12, color: 'tx2', margin: 0 });
});
texto(s, [{ text: 'Causas', options: { bold: true } }, 'Marcas táctiles gastadas', 'Dos familias de billetes', 'Apps de pago o con internet'],
  { x: 0.5, y: 2.95, w: 2.75, h: 1.95, size: 13, fill: 'bg2', margin: 0.1, para: 3 });
flecha(s, { x: 3.35, y: 3.75, w: 0.35, h: 0.35 });
texto(s, 'Personas con discapacidad visual no pueden identificar por sí mismas el valor de los billetes', { x: 3.8, y: 2.95, w: 2.4, h: 1.95, size: 14, bold: true, fill: 'accent1', align: 'center', valign: 'middle' });
flecha(s, { x: 6.3, y: 3.75, w: 0.35, h: 0.35 });
texto(s, [{ text: 'Efectos', options: { bold: true } }, 'Dependen de terceros al pagar', 'Riesgo de engaño en el vuelto', 'Menor autonomía financiera'],
  { x: 6.75, y: 2.95, w: 2.75, h: 1.95, size: 13, fill: 'bg2', margin: 0.1, para: 3 });
s.addNotes('El problema es real. En el Perú, casi la mitad de las personas con discapacidad tiene dificultad para ver, según el censo del INEI. Para ellas, reconocer un billete es difícil: hoy circulan dos familias de billetes con diseños distintos, las marcas táctiles se gastan y las aplicaciones que existen son de pago o necesitan internet. El resultado es que dependen de otras personas al pagar y corren el riesgo de ser engañadas con el vuelto.');

// ============ 3. Justificación ============
s = nueva('CONTENIDO', null, 'Justificación y responsabilidad social');
const valores = [
  ['A', 'Autonomía', 'Paga y revisa su vuelto sin pedir ayuda'],
  ['S', 'Seguridad', 'Reduce el riesgo de engaño con el dinero'],
  ['G', 'Gratis y sin internet', 'Funciona en celulares Android comunes, sin datos'],
  ['P', 'Privacidad', 'Ninguna imagen sale del teléfono'],
];
valores.forEach(([l, t, d], i) => {
  const x = 0.5 + (i % 2) * 3.15, y = 1.15 + Math.floor(i / 2) * 1.95;
  forma(s, { x, y, w: 2.95, h: 1.75, fill: 'bg2', radius: 0.1 });
  insignia(s, l, { x: x + 0.2, y: y + 0.2, d: 0.55, size: 18 });
  texto(s, t, { x: x + 0.2, y: y + 0.85, w: 2.6, h: 0.35, size: 16, bold: true, margin: 0 });
  texto(s, d, { x: x + 0.2, y: y + 1.2, w: 2.6, h: 0.5, size: 12, color: 'tx2', margin: 0 });
});
forma(s, { x: 6.95, y: 1.15, w: 2.55, h: 3.65, fill: 'tx1', radius: 0.1 });
texto(s, 'Alineado con', { x: 7.15, y: 1.3, w: 2.2, h: 0.4, size: 14, bold: true, color: 'accent1', margin: 0 });
texto(s, [{ text: 'ODS 10', options: { bold: true, color: 'bg1', size: 22 } }, { text: 'Reducción de las desigualdades (ONU, Agenda 2030)', options: { color: 'bg2', size: 12 } }],
  { x: 7.15, y: 1.8, w: 2.2, h: 1.3, margin: 0, para: 2 });
texto(s, [{ text: 'Ley N.° 29973', options: { bold: true, color: 'bg1', size: 22 } }, { text: 'Ley General de la Persona con Discapacidad: derecho a la accesibilidad', options: { color: 'bg2', size: 12 } }],
  { x: 7.15, y: 3.15, w: 2.2, h: 1.5, margin: 0, para: 2 });
s.addNotes('¿Por qué es necesario? Porque le da autonomía a la persona: puede pagar y revisar su vuelto sola, con menos riesgo de engaño. Es gratuita, funciona sin internet en celulares comunes y protege la privacidad, porque ninguna imagen sale del teléfono. Además, se alinea con el Objetivo de Desarrollo Sostenible 10, reducción de las desigualdades, y con la Ley 29973, que reconoce el derecho de las personas con discapacidad a la accesibilidad.');

// ============ 4. Objetivos ============
s = nueva('CONTENIDO', null, 'Objetivos');
texto(s, [{ text: 'Objetivo general', options: { bold: true, size: 14 } },
  { text: 'Desarrollar una aplicación móvil accesible que reconozca billetes peruanos con la cámara y anuncie su valor por voz, sin necesidad de internet.', options: { size: 18 } }],
  { x: 0.5, y: 1.15, w: 3.6, h: 3.65, fill: 'accent1', valign: 'middle', margin: 0.2, para: 8 });
const especificos = [
  'Entrenar y evaluar un modelo ligero para S/ 10, 20, 50 y 100',
  'Ejecutarlo dentro del teléfono con TensorFlow Lite',
  'Anunciar por voz tipo dictado sin decir valores dudosos',
  'Implementar sumador con vuelto, historial, cuentas y ajustes',
];
especificos.forEach((e, i) => {
  const y = 1.15 + i * 0.93;
  insignia(s, String(i + 1), { x: 4.45, y: y + 0.12, d: 0.5, fill: 'tx1', color: 'accent1' });
  texto(s, e, { x: 5.1, y, w: 4.4, h: 0.75, size: 15, valign: 'middle', margin: 0 });
});
s.addNotes('Nuestro objetivo general fue desarrollar una aplicación accesible que reconozca billetes peruanos con la cámara y anuncie su valor por voz, sin internet. Para lograrlo nos planteamos cuatro objetivos específicos: entrenar y evaluar un modelo ligero; ejecutarlo dentro del teléfono con TensorFlow Lite; anunciar los valores por voz sin decir nada dudoso; e implementar funciones de uso diario como el sumador con vuelto.');

// ============ 5. Alcance ============
s = nueva('CONTENIDO', 'Metodología y alcance', 'Alcance del proyecto');
texto(s, [{ text: 'Incluye', options: { bold: true, size: 16, color: 'accent4' } },
  'Billetes de S/ 10, 20, 50 y 100 (ambas familias)', 'Voz tipo dictado, tonos y vibración', 'Sumador con monto a pagar y vuelto',
  'Historial, cuentas locales y modo invitado', 'Ajustes de accesibilidad y ayuda hablada', 'Versión Android (APK de 27 MB)'],
  { x: 0.5, y: 1.1, w: 4.4, h: 2.75, size: 13, fill: 'bg2', margin: 0.15, para: 4 });
texto(s, [{ text: 'No incluye (trabajo futuro)', options: { bold: true, size: 16, color: 'accent3' } },
  'Billete de S/ 200 y monedas', 'Clase «sin billete»', 'Detección de billetes falsos', 'Sincronización en la nube', 'Versión iOS probada'],
  { x: 5.1, y: 1.1, w: 4.4, h: 2.75, size: 13, fill: 'bg2', margin: 0.15, para: 4 });
texto(s, [{ text: 'Recursos y plazo: ', options: { bold: true, breakLine: false } },
  { text: '2 estudiantes y un asesor · laptop y celular Android · Colab (GPU T4), Flutter, GitHub y Overleaf gratuitos · S/ 0 en licencias · 12 semanas', options: {} }],
  { x: 0.5, y: 4.07, w: 9, h: 0.78, size: 13, fill: 'tx1', color: 'bg1', valign: 'middle', margin: 0.1 });
s.addNotes('Este es el alcance. Incluye el reconocimiento de los billetes de 10, 20, 50 y 100 soles de ambas familias, la salida por voz, el sumador con vuelto, el historial, las cuentas, los ajustes y la ayuda, en una versión para Android. Dejamos como trabajo futuro el billete de 200 soles, las monedas y la detección de billetes falsos. Usamos solo herramientas gratuitas, con un costo de licencias de cero soles y un plazo de doce semanas.');

// ============ 6. Metodología ============
s = nueva('CONTENIDO', null, 'Metodología: CRISP-DM + prototipado incremental');
const fases = [
  ['F1', 'Análisis', 'S1–S2', 'Requisitos, riesgos, casos de uso'],
  ['F2', 'Datos', 'S3', '9315 fotos, 4 clases'],
  ['F3', 'Modelado', 'S4–S5', 'MobileNetV3 + TFLite'],
  ['F4', 'Diseño', 'S5–S6', 'Arquitectura y diagramas'],
  ['F5', 'Implementación', 'S6–S9', '3 incrementos en Flutter'],
  ['F6', 'Pruebas', 'S9–S10', 'Unitarias, modelo y dispositivo'],
  ['F7', 'Despliegue', 'S11–S12', 'APK, GitHub y artículo'],
];
fases.forEach(([f, n, sem, a], i) => {
  const x = 0.5 + i * 1.29;
  insignia(s, f, { x: x + 0.35, y: 1.15, d: 0.5, size: 13 });
  if (i < fases.length - 1) forma(s, { x: x + 0.87, y: 1.38, w: 0.88, h: 0.04, fill: 'accent5' });
  texto(s, n, { x, y: 1.75, w: 1.2, h: 0.35, size: 12, bold: true, align: 'center', margin: 0 });
  texto(s, sem, { x, y: 2.08, w: 1.2, h: 0.3, size: 11, color: 'accent2', bold: true, align: 'center', margin: 0 });
  texto(s, a, { x, y: 2.45, w: 1.2, h: 0.85, size: 11, color: 'tx2', align: 'center', margin: 0.04, fill: 'bg2' });
});
texto(s, [{ text: 'Incrementos de la app: ', options: { bold: true, breakLine: false } },
  { text: 'I1 cámara, modelo y voz  →  I2 sumador e historial  →  I3 cuentas, ajustes y ayuda', options: {} }],
  { x: 0.5, y: 3.65, w: 9, h: 0.55, size: 14, fill: 'accent1', valign: 'middle', margin: 0.15 });
texto(s, 'CRISP-DM guía el modelo de IA (datos, modelado, evaluación y despliegue); el prototipado incremental guía la aplicación. Cada fase deja artefactos documentados.',
  { x: 0.5, y: 4.35, w: 9, h: 0.6, size: 12, color: 'tx2', margin: 0 });
s.addNotes('Usamos dos metodologías. CRISP-DM para el modelo de inteligencia artificial y prototipado incremental para la aplicación, en tres incrementos: primero cámara, modelo y voz; luego sumador e historial; y al final cuentas, ajustes y ayuda. El proyecto tuvo siete fases documentadas, desde el análisis hasta el despliegue, y cada una dejó sus artefactos.');

// ============ 7. Artefactos de análisis ============
s = nueva('CONTENIDO', 'Artefactos', 'Artefactos de análisis');
const analisis = [['17', 'requisitos: 10 funcionales y 7 no funcionales'], ['9', 'casos de uso con especificación'], ['8', 'riesgos con mitigación'], ['1', 'matriz de trazabilidad: requisito → caso de uso → código → prueba']];
analisis.forEach(([n, d], i) => {
  const y = 1.1 + i * 0.95;
  texto(s, n, { x: 0.5, y, w: 0.95, h: 0.8, size: 30, bold: true, color: 'accent2', head: true, align: 'center', valign: 'middle', margin: 0, fill: 'bg2' });
  texto(s, d, { x: 1.6, y, w: 2.55, h: 0.8, size: 13, valign: 'middle', margin: 0 });
});
imagen(s, 'casos_uso.png', { x: 4.4, y: 1.25, w: 5.1, h: 2.67, alt: 'Diagrama de casos de uso' });
texto(s, 'Elicitación: análisis documental, comparación con apps existentes, WCAG 2.2, Ley 29973 y tres perfiles de usuario.',
  { x: 4.4, y: 4.1, w: 5.1, h: 0.75, size: 12, color: 'tx2', margin: 0 });
s.addNotes('En el análisis obtuvimos los requisitos con análisis documental, comparación con aplicaciones existentes, las pautas de accesibilidad WCAG y la Ley 29973, y tres perfiles de usuario. El resultado es un catálogo de diecisiete requisitos, nueve casos de uso como los del diagrama, ocho riesgos con su mitigación —por ejemplo, la poca luz se resuelve con la linterna automática— y una matriz que traza cada requisito hasta el código y su prueba.');

// ============ 8. Artefactos de diseño ============
s = nueva('CONTENIDO', null, 'Artefactos de diseño');
imagen(s, 'arquitectura_capas.png', { x: 0.5, y: 1.1, w: 6.1, h: 2.57, alt: 'Arquitectura por capas', borde: 'bg2' });
texto(s, 'Arquitectura por capas: presentación, servicios y datos', { x: 0.5, y: 3.72, w: 6.1, h: 0.3, size: 12, bold: true, color: 'accent2', margin: 0 });
texto(s, [{ text: 'También diseñamos', options: { bold: true, size: 15 } }, 'Diagrama de clases', 'Secuencia de «Reconocer billete»', 'Navegación entre pantallas', 'Modelo de datos local'],
  { x: 6.85, y: 1.1, w: 2.65, h: 2.9, size: 13, fill: 'bg2', margin: 0.15, para: 6 });
texto(s, [{ text: 'Decisión clave: ', options: { bold: true, breakLine: false } }, { text: 'la app habla solo si la misma clase aparece en 4 de 5 cuadros con confianza ≥ 0,85', options: {} }],
  { x: 0.5, y: 4.2, w: 9, h: 0.7, size: 14, fill: 'accent1', margin: 0.12, valign: 'middle' });
s.addNotes('En el diseño separamos la aplicación en tres capas: presentación, servicios y datos. El diagrama de secuencia muestra cómo se reconoce un billete: la cámara envía un cuadro cada 150 milisegundos al clasificador, y la app solo habla si la misma clase aparece en cuatro de cinco cuadros con al menos 85 por ciento de confianza. También documentamos el diagrama de clases, la navegación y el modelo de datos.');

// ============ 9. Modelo de IA ============
s = nueva('CONTENIDO', 'Prototipo y resultados', 'Modelo de IA dentro del teléfono');
const pasos = [['9315', 'fotos públicas de billetes (Caytuiro-Silva et al., 2023)'], ['MobileNetV3', 'aprendizaje por transferencia en 2 fases'],
  ['30 min', 'de entrenamiento en Google Colab (GPU T4)'], ['1,13 MB', 'modelo TFLite cuantizado a 8 bits']];
pasos.forEach(([n, d], i) => {
  const y = 1.1 + i * 0.95;
  texto(s, n, { x: 0.5, y, w: 1.75, h: 0.8, size: 20, bold: true, color: 'tx1', head: true, align: 'center', valign: 'middle', fill: 'accent1', margin: 0 });
  texto(s, d, { x: 2.4, y, w: 2.6, h: 0.8, size: 13, valign: 'middle', margin: 0 });
});
imagen(s, 'curvas.png', { x: 5.3, y: 1.1, w: 4.2, h: 3.31, alt: 'Curvas de entrenamiento' });
texto(s, 'La exactitud de validación llega a ~98 % tras el ajuste fino', { x: 5.3, y: 4.5, w: 4.2, h: 0.35, size: 11, color: 'accent5', italic: true, margin: 0 });
s.addNotes('Para el modelo usamos un conjunto público de 9315 fotos de billetes peruanos. Aplicamos aprendizaje por transferencia con MobileNetV3, una red diseñada para celulares, en dos fases, en unos 30 minutos en Google Colab. Luego lo cuantizamos a 8 bits con TensorFlow Lite: el modelo final pesa solo 1,13 megas y corre dentro del teléfono.');

// ============ 10. Prototipo ============
s = nueva('CONTENIDO', null, 'Prototipo funcional');
imagen(s, 'menu_principal.jpg', { x: 0.5, y: 1.05, w: 1.85, h: 4.11, alt: 'Menú principal de la app' });
imagen(s, 'reconocer_billete_20.jpg', { x: 2.5, y: 1.05, w: 1.85, h: 4.11, alt: 'Pantalla Reconocer con un billete de 20 soles' });
texto(s, [{ text: '7 pantallas', options: { bold: true, size: 16 } },
  { text: 'Inicio de sesión · Menú · Reconocer · Sumador · Historial · Ajustes · Ayuda', options: { size: 13, color: 'tx2' } }],
  { x: 4.65, y: 1.05, w: 4.85, h: 0.95, margin: 0, para: 3 });
const usab = [['Ergonomía', 'Botones grandes, contraste 14,9:1; tocar la cámara repite o suma'], ['Ayuda', 'Instrucciones habladas y pantalla de ayuda'],
  ['Entrada', 'Toque y doble toque, TalkBack, teclado y cámara'], ['Salida', 'Voz tipo dictado, tonos, vibración y texto grande']];
usab.forEach(([t, d], i) => {
  const y = 2.15 + i * 0.75;
  texto(s, t, { x: 4.65, y, w: 1.35, h: 0.6, size: 13, bold: true, fill: 'tx1', color: 'accent1', align: 'center', valign: 'middle', margin: 0 });
  texto(s, d, { x: 6.1, y, w: 3.4, h: 0.6, size: 12, valign: 'middle', margin: 0 });
});
s.addNotes('Este es el prototipo funcionando en un celular Android. Tiene siete pantallas. Lo diseñamos para que sea usable sin ver: botones grandes con alto contraste, instrucciones habladas, y puede usarse con toques simples o con el lector de pantalla TalkBack. La salida combina voz pausada tipo dictado, tonos y vibración. En la captura, la app reconoce un billete de 20 soles antiguo y doblado.');

// ============ 11. Resultados ============
s = nueva('CONTENIDO', null, 'Resultados');
const res = [['96,9 %', 'de exactitud en 1237 imágenes de prueba'], ['0,77 %', 'de anuncios erróneos con umbral de 0,85'], ['94,3 %', 'de las veces habla; si duda, calla']];
res.forEach(([n, d], i) => {
  const y = 1.05 + i * 1.05;
  texto(s, n, { x: 0.5, y, w: 2.1, h: 0.9, size: 32, bold: true, color: 'accent2', head: true, valign: 'middle', margin: 0 });
  texto(s, d, { x: 2.65, y, w: 2.45, h: 0.9, size: 13, valign: 'middle', margin: 0 });
});
texto(s, [{ text: 'Pruebas: ', options: { bold: true, breakLine: false } }, { text: '3/3 unitarias aprobadas · 0 errores de análisis · prueba en un celular real', options: {} }],
  { x: 0.5, y: 4.25, w: 4.6, h: 0.65, size: 12, fill: 'bg2', valign: 'middle', margin: 0.12 });
imagen(s, 'cm_test.png', { x: 5.45, y: 1.05, w: 4.05, h: 3.44, alt: 'Matriz de confusión en el conjunto de prueba' });
texto(s, 'Matriz de confusión: el S/ 10 es el billete más difícil', { x: 5.45, y: 4.55, w: 4.05, h: 0.35, size: 11, italic: true, color: 'accent5', margin: 0 });
s.addNotes('Los resultados confirman nuestras hipótesis. El modelo alcanzó 96,9 por ciento de exactitud en 1237 imágenes de prueba. Con el umbral de confianza, la app habla en el 94 por ciento de los casos y solo se equivoca en el 0,77 por ciento de lo que dice: si duda, prefiere callar. En la matriz de confusión se ve que el billete de 10 soles es el más difícil. Además, pasaron todas las pruebas unitarias y la probamos en un celular real.');

// ============ 12. Cierre ============
s = nueva('OSCURO', 'Cierre');
texto(s, 'Conclusiones', { x: 0.6, y: 0.45, w: 4.3, h: 0.5, size: 24, bold: true, color: 'accent1', head: true, margin: 0 });
texto(s, ['Reconoce billetes peruanos sin internet y dice su valor en voz alta', 'Modelo de 1,13 MB con 96,9 % de exactitud y menos de 1 % de errores al hablar', 'Da autonomía real en las compras a personas con discapacidad visual'],
  { x: 0.6, y: 1.05, w: 4.3, h: 2.6, size: 14, color: 'bg1', bullets: true, para: 10, margin: 0 });
texto(s, 'Trabajo futuro', { x: 5.3, y: 0.45, w: 4.2, h: 0.5, size: 24, bold: true, color: 'accent1', head: true, margin: 0 });
texto(s, ['Billete de S/ 200, monedas y clase «sin billete»', 'Pruebas por iluminación y con usuarios ciegos', 'Detectar varios billetes a la vez (YOLO)', 'Publicar en Google Play'],
  { x: 5.3, y: 1.05, w: 4.2, h: 2.6, size: 14, color: 'bg1', bullets: true, para: 10, margin: 0 });
texto(s, [{ text: 'Código, APK y documentos: ', options: { bold: true, breakLine: false } }, { text: 'github.com/AngelCaceresPari01/billetes-peru', options: {} }],
  { x: 0.6, y: 3.95, w: 8.9, h: 0.6, size: 15, fill: 'accent1', valign: 'middle', margin: 0.15 });
texto(s, '¡Gracias!', { x: 0.6, y: 4.7, w: 8.9, h: 0.5, size: 20, bold: true, color: 'bg1', align: 'center', margin: 0 });
s.addNotes('Para concluir: Billetes Perú reconoce billetes sin internet y dice su valor en voz alta, con un modelo de solo 1,13 megas, 96,9 por ciento de exactitud y menos de 1 por ciento de errores al hablar. Como trabajo futuro, agregaremos el billete de 200 soles, las monedas y pruebas con usuarios ciegos. Todo el código, el APK y los documentos están en nuestro repositorio de GitHub. Muchas gracias.');

// ---- Vista previa HTML ----
function previa() {
  const px = 96, pt = 96 / 72;
  const runs = (c, o) => {
    if (!Array.isArray(c)) return esc(c);
    let linea = ''; const lineas = []; c.forEach((r, i) => {
      const t = typeof r === 'string' ? r : r.text; const ro = typeof r === 'string' ? {} : (r.options || {});
      const st = [ro.bold ? 'font-weight:bold' : '', ro.color ? `color:#${hex(ro.color)}` : '', ro.size ? `font-size:${ro.size * pt}px` : ''].join(';');
      const span = `<span style="${st}">${esc(t)}</span>`;
      linea += span; if (ro.breakLine !== false || i === c.length - 1) { lineas.push(linea); linea = ''; }
    });
    return lineas.map((l) => o.bullets ? `<div style="display:flex;gap:6px;margin-bottom:${(o.para || 0) * pt}px"><span>•</span><div>${l}</div></div>` : `<div style="margin-bottom:${(o.para || 0) * pt}px">${l}</div>`).join('');
  };
  const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  let html = `<!doctype html><html><head><meta charset="utf-8"><style>
    body{margin:0;background:#888;font-family:Calibri,Arial,sans-serif} .s{position:relative;width:960px;height:540px;margin:20px auto;overflow:hidden}
    .e{position:absolute;box-sizing:border-box;line-height:1.2} .in{width:100%}
    .of{outline:3px solid red!important}</style></head><body>`;
  vista.forEach((v, i) => {
    html += `<div class="s" id="s${i + 1}" style="background:#${v.master === 'OSCURO' ? THEME.colors.dk1 : THEME.colors.lt1}">`;
    if (v.titulo) html += `<div class="e t" data-n="titulo" style="left:${0.5 * px}px;top:${0.28 * px}px;width:${9 * px}px;height:${0.62 * px}px;font:bold ${26 * pt}px Arial;display:flex;align-items:center"><div class="in">${esc(v.titulo)}</div></div>`;
    if (v.master === 'CONTENIDO') html += `<div class="e" style="left:48px;top:${5.22 * px}px;font-size:${10 * pt}px;color:#6B7280">Billetes Perú · Feria de Proyectos 2026 · EPIS – UNSA</div><div class="e" style="right:48px;top:${5.22 * px}px;font-size:${10 * pt}px;color:#6B7280">${i + 1}</div>`;
    v.elementos.forEach((e) => {
      const o = e.o; const box = `left:${o.x * px}px;top:${o.y * px}px;width:${(o.w ?? o.d) * px}px;height:${(o.h ?? o.d) * px}px;`;
      if (e.tipo === 'forma') html += `<div class="e" style="${box}background:#${hex(o.fill)};border-radius:${o.radius ? o.radius * px : 0}px"></div>`;
      else if (e.tipo === 'flecha') html += `<div class="e" style="${box}background:#${hex(o.fill || 'accent5')};clip-path:polygon(0 30%,60% 30%,60% 0,100% 50%,60% 100%,60% 70%,0 70%)"></div>`;
      else if (e.tipo === 'imagen') html += `<img class="e" src="img/${e.archivo}" style="${box}${o.borde ? 'outline:1.5px solid #' + hex(o.borde) : ''}">`;
      else {
        const m = o.margin === 0 ? '0' : (o.margin != null ? `${o.margin * px}px` : `${0.05 * px}px ${0.1 * px}px`);
        const va = { top: 'flex-start', middle: 'center', bottom: 'flex-end' }[o.valign || 'top'];
        html += `<div class="e x" style="${box}padding:${m};display:flex;flex-direction:column;justify-content:${va};text-align:${o.align || 'left'};font-size:${(o.size || 14) * pt}px;${o.bold ? 'font-weight:bold;' : ''}${o.italic ? 'font-style:italic;' : ''}color:#${hex(o.color || 'tx1')};${o.head ? 'font-family:Arial;' : ''}${o.fill ? `background:#${hex(o.fill)};border-radius:${(o.radius ?? 0.08) * px}px;` : ''}"><div class="in">${runs(e.contenido, o)}</div></div>`;
      }
    });
    html += '</div>';
  });
  html += `<script>const r=[];document.querySelectorAll('.x,.t').forEach(b=>{const i=b.querySelector('.in');const cs=getComputedStyle(b);const disp=b.clientHeight-parseFloat(cs.paddingTop)-parseFloat(cs.paddingBottom);if(i.scrollHeight>disp+1||i.scrollWidth>b.clientWidth+1){b.classList.add('of');r.push(b.closest('.s').id+': '+i.textContent.slice(0,40)+' ('+i.scrollHeight+'>'+Math.round(disp)+')')}});document.title=r.length?'DESBORDES '+r.length:'OK';window.desbordes=r;</script></body></html>`;
  fs.writeFileSync(path.join(__dirname, 'vista_previa.html'), html);
}

(async () => {
  const salida = path.join(__dirname, 'Billetes_Peru_Feria2026.pptx');
  await pres.writeFile({ fileName: salida });
  await applyTheme(salida, THEME);
  previa();
  console.log('ok', vista.length, 'diapositivas');
})();
