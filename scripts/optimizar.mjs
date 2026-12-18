#!/usr/bin/env node
// Reduce las fotos de img/ (máx. 1200 px de ancho, JPEG calidad ~82) para que carguen rápido desde el celular.
// Solo toca las que pesan más de 250 KB. Requiere ffmpeg en el PATH.
import { readdir, stat, rename } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'img');
for (const f of await readdir(DIR)) {
  if (!/\.jpe?g$/i.test(f)) continue;
  const p = path.join(DIR, f);
  const antes = (await stat(p)).size;
  if (antes < 250 * 1024) continue;
  const tmp = `${p}.tmp.jpg`;
  const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', p, '-vf', 'scale=min(1200\\,iw):-2', '-q:v', '4', tmp]);
  if (r.status !== 0) { console.error(`✘ ${f}: ${r.stderr}`); continue; }
  await rename(tmp, p);
  console.log(`${f}: ${Math.round(antes / 1024)} KB → ${Math.round((await stat(p)).size / 1024)} KB`);
}
