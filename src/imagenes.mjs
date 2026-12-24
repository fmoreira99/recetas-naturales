// Fotos de las guías: versiones livianas (640 y 1200 px, webp) y la imagen grande con texto que muestran Facebook y WhatsApp.
import { mkdir, stat, copyFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const FUENTE = 'src/fuentes/Montserrat-Black.ttf';

async function conCache(RAIZ, clave, destino, hacer) {
  const guardado = path.join(RAIZ, '.cache', createHash('sha1').update(clave).digest('hex') + path.extname(destino));
  await mkdir(path.dirname(guardado), { recursive: true });
  await mkdir(path.dirname(destino), { recursive: true });
  if (!(await stat(guardado).catch(() => null))) await hacer(guardado);
  await copyFile(guardado, destino);
}

export async function fotosLivianas(RAIZ, DIST) {
  const dir = path.join(RAIZ, 'img', 'g');
  const tareas = [];
  for (const f of (await readdir(dir).catch(() => [])).filter((x) => x.endsWith('.jpg') && !/\.(crudo|tmp)\.jpg$/.test(x))) {
    const origen = path.join(dir, f), { mtimeMs } = await stat(origen);
    // Recetas: además una miniatura cuadrada para la lista «elige una» del artículo.
    if (f.includes('--')) tareas.push(() => conCache(RAIZ, `${f}|${mtimeMs}|mini168|q70`, path.join(DIST, 'img', 'g', f.replace(/\.jpg$/, '-mini.webp')), (s) => sharp(origen).resize(168, 168, { fit: 'cover' }).webp({ quality: 70 }).toFile(s)));
    for (const w of [640, 1200]) tareas.push(() => conCache(RAIZ, `${f}|${mtimeMs}|${w}|q72`, path.join(DIST, 'img', 'g', f.replace(/\.jpg$/, `-${w}.webp`)), (s) => sharp(origen).resize({ width: w }).webp({ quality: 72 }).toFile(s)));
  }
  for (let i = 0; i < tareas.length; i += 4) await Promise.all(tareas.slice(i, i + 4).map((t) => t()));
  return tareas.length;
}

const linea = (RAIZ, texto, color, alto, ancho) => sharp({ text: { text: `<span foreground="${color}">${texto.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</span>`, font: 'Montserrat Black', fontfile: path.join(RAIZ, FUENTE), rgba: true, width: ancho, height: alto } }).png().toBuffer({ resolveWithObject: true });

/** 1200×630: foto + degradado azul + dos líneas grandes, igual que la portada de los videos. */
export async function imagenSocial(RAIZ, DIST, g, lang) {
  const origen = path.join(RAIZ, 'img', 'g', `${g.foto}.jpg`), { mtimeMs } = await stat(origen);
  const [a, b] = g.portada;
  await conCache(RAIZ, `og4|${g.foto}|${mtimeMs}|${a}|${b}`, path.join(DIST, 'og', `${g.id}-${lang}.jpg`), async (s) => {
    const W = 1200, H = 630;
    const [t1, t2] = [await linea(RAIZ, a, '#FFFFFF', 96, W - 112), await linea(RAIZ, b, '#FFD23F', 112, W - 112)];
    const y2 = H - 44 - t2.info.height, y1 = y2 - 20 - t1.info.height;
    const degradado = Buffer.from(`<svg width="${W}" height="${H}"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0.3" stop-color="#07101f" stop-opacity="0"/><stop offset="0.62" stop-color="#07101f" stop-opacity="0.72"/><stop offset="1" stop-color="#07101f" stop-opacity="0.95"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#g)"/></svg>`);
    await sharp(origen).resize(W, H, { fit: 'cover', position: 'centre' })
      .composite([{ input: degradado }, { input: t1.data, left: 56, top: y1 }, { input: t2.data, left: 56, top: y2 }])
      .jpeg({ quality: 82 }).toFile(s);
  });
}
