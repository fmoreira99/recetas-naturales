#!/usr/bin/env node
// Crea una receta desde un JSON (lo que produce Fábrica junto al video) y devuelve su link.
//   node scripts/nueva.mjs receta.json [imagen.jpg]
// JSON: { idioma: "en"|"es", id?, titulo, categoria, entrada, tiempo?, porciones?, ingredientes: [], pasos: [], consejo?, cuerpo? }
// Para la traducción de una receta que ya existe, usar el mismo `id` con el otro idioma.
import { readFile, writeFile, copyFile, access } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';
import config, { idiomas } from '../config.mjs';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [entrada, imagen] = process.argv.slice(2);
if (!entrada) { console.error('Uso: node scripts/nueva.mjs receta.json [imagen.jpg]'); process.exit(1); }

const datos = JSON.parse(await readFile(entrada, 'utf8'));
const { idioma, cuerpo = '', ...resto } = datos;
if (!idiomas.includes(idioma)) { console.error(`"idioma" debe ser uno de: ${idiomas.join(', ')}`); process.exit(1); }
const id = (datos.id || datos.titulo).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').split('-').slice(0, 6).join('-');
const destino = path.join(RAIZ, 'contenido', `${id}.${idioma}.md`);
if (await access(destino).then(() => true, () => false)) { console.error(`Ya existe ${id} en ${idioma}`); process.exit(1); }

delete resto.id;
await writeFile(destino, matter.stringify(cuerpo, { ...resto, fecha: new Date().toISOString().slice(0, 10) }));
if (imagen) await copyFile(imagen, path.join(RAIZ, 'img', `${id}${path.extname(imagen).toLowerCase()}`));
console.log(`${config.url}${config.base}/${idioma}/r/${id}/`);
