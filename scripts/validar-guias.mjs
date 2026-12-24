#!/usr/bin/env node
// Revisa guias/<id>.<es|en>.json: estructura, medidas, reglas de salud y que las fuentes abran.
//   node scripts/validar-guias.mjs [ids…] [--sin-red]
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'guias');
const args = process.argv.slice(2);
const sinRed = args.includes('--sin-red');
const pedidos = args.filter((a) => !a.startsWith('--'));
const archivos = (await readdir(DIR).catch(() => [])).filter((f) => /^[a-z0-9-]+\.(es|en)\.json$/.test(f));
const ids = pedidos.length ? pedidos : [...new Set(archivos.map((f) => f.split('.')[0]))].sort();

const PROHIBIDO = {
  es: /\b(cura|curan|curar|cur[oó]|milagr\w*|detox|desintoxic\w*|quema\s?grasa|quemagrasa|garantizad\w*|elimina(n)? (las )?(toxinas|el c[aá]ncer|la grasa)|limpia(n)? (el|tu) h[ií]gado|sin (la )?medicina)\b/i,
  en: /\b(cures?|curing|miracle\w*|detox\w*|fat[- ]?burn\w*|burns? fat|guaranteed|flush(es)? (out )?toxins|cleanses? (your|the) liver)\b/i,
};
const MIEL = { es: /\bmiel\b/i, en: /\bhoney\b/i };
const ANIO = { es: /1 a[ñn]o|un a[ñn]o|12 meses/i, en: /1 year|one year|12 months|age 1/i };

const largo = (s) => [...String(s ?? '')].length;
const urlsVistas = new Map();
async function abre(url) {
  if (urlsVistas.has(url)) return urlsVistas.get(url);
  const p = (async () => {
    for (const method of ['HEAD', 'GET']) {
      try {
        const r = await fetch(url, { method, redirect: 'follow', signal: AbortSignal.timeout(15000), headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36', Accept: 'text/html,*/*' } });
        if (r.ok) return 200;
        if (method === 'GET') return r.status;
      } catch (e) { if (method === 'GET') return `sin respuesta (${e.name})`; }
    }
  })();
  urlsVistas.set(url, p);
  return p;
}

let malas = 0;
for (const id of ids) {
  const datos = {};
  const err = [], avi = [];
  for (const lang of ['es', 'en']) {
    try { datos[lang] = JSON.parse(await readFile(path.join(DIR, `${id}.${lang}.json`), 'utf8')); }
    catch (e) { err.push(`${lang}: ${e.code === 'ENOENT' ? 'falta el archivo' : e.message}`); }
  }
  for (const [lang, g] of Object.entries(datos)) {
    const E = (m) => err.push(`${lang}: ${m}`), A = (m) => avi.push(`${lang}: ${m}`);
    const max = (campo, v, n) => { if (!v || typeof v !== 'string') E(`falta ${campo}`); else if (largo(v) > n) E(`${campo} tiene ${largo(v)} caracteres (máx. ${n})`); };
    const lista = (campo, v, a, b) => { if (!Array.isArray(v)) { E(`${campo} debe ser una lista`); return []; } if (v.length < a || v.length > b) E(`${campo}: ${v.length} (deben ser ${a}–${b})`); return v; };
    if (g.id !== id) E(`id «${g.id}» no coincide con el archivo`);
    if (!/^[a-z0-9-]+$/.test(g.slug || '')) E('slug inválido');
    max('chip', g.chip, 26); max('emoji', g.emoji, 8);
    max('titulo', g.titulo, 80); max('entrada', g.entrada, 190); max('descripcion', g.descripcion, 155);
    lista('portada', g.portada, 2, 2).forEach((l, i) => { max(`portada[${i}]`, l, 20); if (l !== l?.toUpperCase()) E(`portada[${i}] va en mayúsculas`); });
    if (lang === 'es') max('fotoPortada', g.fotoPortada, 600);
    lista('respuestas', g.respuestas, 4, 6).forEach((x, i) => { max(`respuestas[${i}].p`, x.p, 90); max(`respuestas[${i}].r`, x.r, 320); });
    const rec = lista('recetas', g.recetas, 7, 10);
    const n = (g.titulo || '').match(/\b(\d{1,2})\s+(recetas|ideas|formas|bebidas|platos|postres|aguas|infusiones|recipes|ways|drinks|dishes|desserts|waters|teas)/i);
    if (n && Number(n[1]) !== rec.length) E(`el título promete ${n[1]} y hay ${rec.length} recetas`);
    const vistos = new Set();
    rec.forEach((r, i) => {
      const t = `receta ${i + 1} (${r.id})`;
      if (!/^[a-z0-9-]+$/.test(r.id || '')) E(`${t}: id inválido`);
      if (vistos.has(r.id)) E(`${t}: id repetido`); vistos.add(r.id);
      max(`${t}.nombre`, r.nombre, 60); max(`${t}.gancho`, r.gancho, 120); max(`${t}.momento`, r.momento, 22); max(`${t}.porciones`, r.porciones, 34); max(`${t}.truco`, r.truco, 220);
      if (!(Number.isInteger(r.minutos) && r.minutos > 0)) E(`${t}: minutos debe ser un número entero`);
      const ing = lista(`${t}.ingredientes`, r.ingredientes, 3, 12);
      if (ing.filter((x) => /\d|½|¼|¾|⅓|⅔|media|pizca|gusto|unas|half|pinch|taste|few/i.test(x)).length < ing.length - 1) A(`${t}: hay ingredientes sin cantidad`);
      lista(`${t}.pasos`, r.pasos, 3, 6).forEach((p, j) => max(`${t}.pasos[${j}]`, p, 220));
      if (r.cuidado) max(`${t}.cuidado`, r.cuidado, 220);
      if (lang === 'es') max(`${t}.foto`, r.foto, 500);
      if (MIEL[lang].test(ing.join(' ')) && !ANIO[lang].test(r.cuidado || '')) E(`${t}: lleva miel y «cuidado» no avisa de los menores de 1 año`);
    });
    max('cantidad.titulo', g.cantidad?.titulo, 60); max('cantidad.texto', g.cantidad?.texto, 420);
    lista('cantidad.filas', g.cantidad?.filas, 2, 6).forEach((f, i) => { if (!Array.isArray(f) || f.length !== 2) E(`cantidad.filas[${i}] debe ser [nombre, cantidad]`); });
    lista('evita', g.evita, 3, 6).forEach((x, i) => max(`evita[${i}]`, x, 260));
    lista('errores', g.errores, 3, 5).forEach((x, i) => max(`errores[${i}]`, x, 260));
    max('mito.mito', g.mito?.mito, 180); max('mito.verdad', g.mito?.verdad, 360);
    lista('relacionadas', g.relacionadas, 3, 3).forEach((x) => { if (x === id) E('relacionadas incluye la propia guía'); });
    for (const f of lista('fuentes', g.fuentes, 3, 6)) {
      if (!/^https:\/\//.test(f?.url || '')) { E(`fuente sin https: ${f?.nombre}`); continue; }
      if (!sinRed) {
        const s = await abre(f.url);
        if (s === 404 || s === 410) E(`fuente no existe (${s}): ${f.url}`);
        else if (s !== 200) A(`fuente responde ${s} (puede bloquear robots; ábrela a mano): ${f.url}`);
      }
    }
    // Palabras prohibidas: se permiten solo dentro del mito o de una pregunta.
    const revisar = JSON.stringify({ ...g, mito: null, fuentes: null, fotoPortada: null, respuestas: (g.respuestas || []).map((x) => x.r), recetas: rec.map((r) => ({ ...r, foto: null })) });
    const mala = revisar.match(PROHIBIDO[lang]);
    if (mala) E(`palabra prohibida: «${mala[0]}» … ${revisar.slice(Math.max(0, mala.index - 40), mala.index + 50)}`);
  }
  if (datos.es && datos.en) {
    const a = (datos.es.recetas || []).map((r) => r.id).join(), b = (datos.en.recetas || []).map((r) => r.id).join();
    if (a !== b) err.push('los ids de las recetas no coinciden entre español e inglés');
    (datos.es.recetas || []).forEach((r, i) => { const o = datos.en.recetas?.[i]; if (o && (r.minutos !== o.minutos || r.ingredientes?.length !== o.ingredientes?.length)) err.push(`receta ${r.id}: minutos o número de ingredientes distintos entre idiomas`); });
  }
  if (err.length) malas++;
  console.log(`${err.length ? 'ERROR' : 'OK   '} ${id}${err.length ? '\n   ✘ ' + err.join('\n   ✘ ') : ''}${avi.length ? '\n   · ' + avi.join('\n   · ') : ''}`);
}
console.log(malas ? `\n${malas} guía(s) con errores` : `\nTodo bien: ${ids.length} guía(s)`);
process.exitCode = malas ? 1 : 0;
