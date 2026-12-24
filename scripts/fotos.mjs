#!/usr/bin/env node
// Genera con Antigravity (gratis) las fotos que falten: img/g/<guia>.jpg y, con --recetas, img/g/<guia>--<receta>.jpg
//   node scripts/fotos.mjs [--recetas] [--max 40] [guias…]
// Los pedidos salen de guias/<id>.es.json (fotoPortada y recetas[].foto) o, si aún no existe, de fotos-portada.json.
// De a una y en orden. Sale con 4 si se agotó la cuota de imágenes: se vuelve a correr más tarde y sigue donde quedó.
import { readFile, readdir, mkdir, access, rename, rm, stat } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import os from 'node:os';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SALIDA = path.join(RAIZ, 'img', 'g');
const AGY = path.join(process.env.LOCALAPPDATA || '', 'agy', 'bin', 'agy.exe');
const BRAIN = path.join(os.homedir(), '.gemini', 'antigravity-cli', 'brain');
const ESTILO = 'Photorealistic food photography, landscape 4:3, deep navy-blue background with a soft gradient, warm golden side light, one clear hero subject in sharp focus, shallow depth of field, fresh, appetizing, natural textures. No text, no letters, no logos, no people, no hands.';
const a = process.argv.slice(2);
const conRecetas = a.includes('--recetas');
const max = Number(a[a.indexOf('--max') + 1]) || 999;
const pedidas = a.filter((x, i) => !x.startsWith('--') && a[i - 1] !== '--max');
const existe = (f) => access(f).then(() => true, () => false);
const leer = async (f) => JSON.parse(await readFile(f, 'utf8'));

await mkdir(SALIDA, { recursive: true });
const respaldo = await leer(path.join(RAIZ, 'scripts', 'fotos-portada.json')).catch(() => ({}));
const deGuias = (await readdir(path.join(RAIZ, 'guias')).catch(() => [])).filter((f) => f.endsWith('.es.json')).map((f) => f.replace('.es.json', ''));
const ids = pedidas.length ? pedidas : [...new Set([...Object.keys(respaldo), ...deGuias])];

const cola = [];
for (const id of ids) {
  const g = await leer(path.join(RAIZ, 'guias', `${id}.es.json`)).catch(() => null);
  cola.push([`${id}.jpg`, respaldo[id] || g?.fotoPortada]);
  if (conRecetas && g) for (const r of g.recetas) cola.push([`${id}--${r.id}.jpg`, r.foto]);
}

/** Pide la foto a agy y espera el archivo, que aparece unos segundos después en su carpeta. 0 lista · 1 falló · 4 cuota agotada. */
async function pedir(desc, salida) {
  const sello = 'img' + Date.now().toString(36), inicio = Date.now() - 2000;
  const cwd = path.join(RAIZ, '.cache', 'agy');
  await mkdir(cwd, { recursive: true });
  const r = spawnSync(AGY, ['--model', 'Gemini Hydrogen (Medium)', '-p', `No ejecutes comandos de terminal. Usa solo generate_image. Nombre base del archivo: ${sello}. Descripción: ${desc}`], { cwd, encoding: 'utf8', timeout: 300_000, maxBuffer: 1 << 24, windowsHide: true });
  if (r.error) return [1, r.error.message];
  for (let t = 0; t < 120; t += 3) {
    for (const d of fs.readdirSync(BRAIN, { withFileTypes: true }).filter((x) => x.isDirectory()).map((x) => path.join(BRAIN, x.name)).filter((x) => fs.statSync(x).mtimeMs >= inicio)) {
      const foto = fs.readdirSync(d, { recursive: true }).find((x) => path.basename(x).startsWith(sello) && /\.(jpe?g|png|webp)$/i.test(x));
      if (foto) { await new Promise((ok) => setTimeout(ok, 1500)); fs.copyFileSync(path.join(d, foto), salida); return [0]; }
      let reg = ''; try { reg = fs.readFileSync(path.join(d, '.system_generated', 'logs', 'transcript.jsonl'), 'utf8'); } catch { continue; }
      if (!reg.includes(sello)) continue;
      const m = reg.match(/image generation quota exceeded[^"\\]*?reset after ([\dhms]+)/);
      if (m || /image generation quota exceeded|RESOURCE_EXHAUSTED/.test(reg)) return [4, `se reinicia en ${m?.[1] || 'una hora'}`];
      const otro = reg.match(/"status": "ERROR", "error": "([^"]{0,200})/);
      if (otro) return [1, otro[1]];
    }
    await new Promise((ok) => setTimeout(ok, 3000));
  }
  return [1, 'no llegó la imagen'];
}

let hechas = 0;
for (const [archivo, pedido] of cola) {
  const destino = path.join(SALIDA, archivo);
  if (!pedido || await existe(destino)) continue;
  if (hechas >= max) break;
  const t0 = Date.now();
  const crudo = destino.replace(/\.jpg$/, '.crudo.jpg');
  const [estado, motivo] = await pedir(`${pedido}. ${ESTILO}`, crudo);
  if (estado === 4) { console.log(`cuota de fotos agotada: ${motivo}`); process.exit(4); }
  if (estado !== 0) { console.log(`✘ ${archivo}: ${motivo}`); continue; }
  // 1200×900, liviana para el celular
  const f = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', crudo, '-vf', 'scale=1200:900:force_original_aspect_ratio=increase,crop=1200:900', '-q:v', '4', `${destino}.tmp.jpg`]);
  if (f.status !== 0) { console.log(`✘ ${archivo}: ffmpeg`); continue; }
  await rename(`${destino}.tmp.jpg`, destino);
  await rm(crudo, { force: true });
  hechas++;
  console.log(`✔ ${archivo} (${Math.round((Date.now() - t0) / 1000)} s, ${Math.round((await stat(destino)).size / 1024)} KB)`);
}
console.log(`fotos nuevas: ${hechas}`);
