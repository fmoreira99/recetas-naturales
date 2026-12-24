#!/usr/bin/env node
// Una foto por receta sin gastar cuota: se pide a Flow (Nano Banana, 0 créditos) una sola imagen con 9 platos y se corta en 9.
//   node scripts/cuadricula.mjs pedido ajo chia remolacha    → texto en una línea para pegar en Flow (una cuadrícula por guía, hasta 4)
//   node scripts/cuadricula.mjs cortar ajo foto-descargada.jpg → img/g/ajo--<receta>.jpg (1000×750)
import { readFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const [accion, ...resto] = process.argv.slice(2);
const guia = async (id) => JSON.parse(await readFile(path.join(RAIZ, 'guias', `${id}.es.json`), 'utf8'));

// Deja solo el plato: fuera lo que ya dice el estilo común.
const limpiar = (t) => t.replace(/real(istic)? food photography,?|photorealistic,?|close-up( of)?|no text|no people|no hands|appetizing|fresh and|refreshing|overhead|rustic breakfast table|cozy/gi, '')
  .replace(/,[^,]*\b(light|lighting|background|surface|counter|mood|moody|daylight|condensation)\b[^,]*/gi, '')
  .replace(/\s*,(\s*,)+/g, ',').replace(/^[\s,.]+|[\s,.]+$/g, '').replace(/\s{2,}/g, ' ').replace(/^of /, '');

if (accion === 'pedido') {
  const partes = [];
  for (const [n, id] of resto.entries()) {
    const g = await guia(id);
    const platos = g.recetas.slice(0, 9).map((r) => limpiar(r.foto));
    while (platos.length < 9) platos.push(limpiar(g.fotoPortada)); // la novena sobra: no se usa
    partes.push(`Imagen ${n + 1}: ${platos.map((p, i) => `Cell ${i + 1}: ${p}.`).join(' ')}`);
  }
  const varias = resto.length > 1;
  console.log(`Genera ${varias ? `${resto.length} imágenes distintas, horizontales` : '1 imagen horizontal'} 4:3 con Nano Banana 2.1, ${varias ? 'un resultado cada una' : 'un solo resultado'}, usando este prompt exacto${varias ? ' para cada una' : ''}: A photographic contact sheet: a perfect 3x3 grid of nine separate food photographs, all cells exactly the same size, separated by thin perfectly straight black lines, no outer border, no text, no numbers, no labels, no people, no hands. All nine photos share one style: appetizing real food photography, close-up, dark background, warm side light, the dish centered and fully inside its own cell. Reading order left to right, top to bottom. ${partes.map((p) => (varias ? p : p.replace(/^Imagen 1: /, ''))).join(' ')}`);
} else if (accion === 'cortar') {
  const [id, archivo] = resto;
  const g = await guia(id);
  const { data, info } = await sharp(archivo).greyscale().raw().toBuffer({ resolveWithObject: true });
  const { width: W, height: H } = info;
  // La línea negra: la franja más oscura y pareja cerca de 1/3 y 2/3.
  const linea = (largo, otro, leer, centro) => {
    let mejor = [Infinity, centro];
    for (let p = Math.round(centro - largo * 0.03); p <= centro + largo * 0.03; p++) {
      let s = 0; for (let q = 0; q < otro; q += 3) s += leer(p, q);
      if (s < mejor[0]) mejor = [s, p];
    }
    return mejor[1];
  };
  const xs = [0, ...[1, 2].map((k) => linea(W, H, (x, y) => data[y * W + x], (W * k) / 3)), W];
  const ys = [0, ...[1, 2].map((k) => linea(H, W, (y, x) => data[y * W + x], (H * k) / 3)), H];
  const m = Math.round(W * 0.006);
  await mkdir(path.join(RAIZ, 'img', 'g'), { recursive: true });
  for (const [i, r] of g.recetas.slice(0, 9).entries()) {
    const c = i % 3, f = Math.floor(i / 3);
    await sharp(archivo).extract({ left: xs[c] + m, top: ys[f] + m, width: xs[c + 1] - xs[c] - 2 * m, height: ys[f + 1] - ys[f] - 2 * m })
      .resize(1000, 750, { fit: 'cover', kernel: 'lanczos3' }).sharpen({ sigma: 0.7 }).jpeg({ quality: 82, mozjpeg: true }).toFile(path.join(RAIZ, 'img', 'g', `${id}--${r.id}.jpg`));
  }
  console.log(`${id}: ${Math.min(9, g.recetas.length)} fotos · cortes x ${xs.join(' ')} · y ${ys.join(' ')} (${W}×${H})`);
} else {
  console.log('uso: cuadricula.mjs pedido <guias…> | cortar <guia> <archivo>');
  process.exitCode = 1;
}
