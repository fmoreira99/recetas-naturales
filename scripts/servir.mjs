#!/usr/bin/env node
// Servidor local mínimo para revisar dist/ antes de publicar.
//   node scripts/servir.mjs [puerto]
// Respeta SITIO_BASE (por ejemplo /cacao) igual que lo haría el alojamiento real.

import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIST = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const BASE = (process.env.SITIO_BASE || '').replace(/\/+$/, '');
const PUERTO = Number(process.argv[2] || process.env.PORT || 4321);
const TIPOS = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
};

async function resolver(ruta) {
  let archivo = path.join(DIST, ruta);
  if (!archivo.startsWith(DIST)) return null;
  try {
    const info = await stat(archivo);
    if (info.isDirectory()) archivo = path.join(archivo, 'index.html');
    await stat(archivo);
    return archivo;
  } catch {
    return null;
  }
}

createServer(async (req, res) => {
  let ruta = decodeURIComponent(new URL(req.url, 'http://local').pathname);
  if (BASE) {
    if (!ruta.startsWith(BASE)) {
      res.writeHead(302, { Location: `${BASE}/` }).end();
      return;
    }
    ruta = ruta.slice(BASE.length) || '/';
  }
  const archivo = await resolver(ruta);
  if (!archivo) {
    const noEncontrada = await readFile(path.join(DIST, '404.html')).catch(() => 'No encontrada');
    res.writeHead(404, { 'Content-Type': TIPOS['.html'] }).end(noEncontrada);
    return;
  }
  res.writeHead(200, { 'Content-Type': TIPOS[path.extname(archivo)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  res.end(await readFile(archivo));
}).listen(PUERTO, '127.0.0.1', () => console.log(`Sitio local en http://127.0.0.1:${PUERTO}${BASE}/`));
