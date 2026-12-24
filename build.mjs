#!/usr/bin/env node
// Genera dist/ bilingüe (es/en):
//   /                    → elige idioma según el navegador
//   /<idioma>/           → portada (ingredientes, temas y recetas rápidas)
//   /<idioma>/g/<slug>/  → guía: un ingrediente o tema con varias recetas (el link que va en el comentario del video)
//   /<idioma>/r/<id>/    → receta suelta
//   /es/recetario/       → venta del recetario en PDF; solo existe si config.recetario.es.url tiene el link de cobro (src/recetario.mjs)
//   /g/<id>/ y /r/<id>/  → links sin idioma: mandan al idioma del navegador y llevan las vistas previas
// Guías: guias/<id>.<idioma>.json + img/g/<id>.jpg (src/guias.mjs). Recetas: contenido/<id>.<idioma>.md + img/<id>.jpg.
import { readFile, writeFile, readdir, mkdir, rm, cp, copyFile, access } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';
import { marked } from 'marked';
import config, { textos, idiomas, idiomaPorDefecto } from './config.mjs';
import { leerGuias, plantillas, rutaGuia } from './src/guias.mjs';
import { fotosLivianas, imagenSocial } from './src/imagenes.mjs';
import { legal } from './src/legal.mjs';
import { recetario } from './src/recetario.mjs';

const RAIZ = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.join(RAIZ, 'dist');
const u = (p) => `${config.base}${p}`;
const abs = (p) => `${config.url}${config.base}${p}`;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const existe = (f) => access(f).then(() => true, () => false);
const fechaISO = (f) => (f instanceof Date ? f.toISOString().slice(0, 10) : String(f || '2026-01-01').slice(0, 10));

async function leerRecetas() {
  const dir = path.join(RAIZ, 'contenido');
  const recetas = [];
  for (const archivo of (await readdir(dir)).filter((f) => f.endsWith('.md'))) {
    const m = archivo.match(/^(.+)\.(en|es)\.md$/);
    if (!m) throw new Error(`${archivo}: el nombre debe ser <id>.<en|es>.md`);
    const [, id, lang] = m;
    if (!/^[a-z0-9-]+$/.test(id)) throw new Error(`${archivo}: id inválido (solo a-z, 0-9 y guiones)`);
    const { data, content } = matter(await readFile(path.join(dir, archivo), 'utf8'));
    for (const campo of ['titulo', 'categoria', 'ingredientes', 'pasos']) if (!data[campo]) throw new Error(`${archivo}: falta "${campo}"`);
    if (!config.categorias[data.categoria]) throw new Error(`${archivo}: categoría desconocida "${data.categoria}"`);
    let imagen = null;
    for (const ext of ['jpg', 'webp', 'png']) if (await existe(path.join(RAIZ, 'img', `${id}.${ext}`))) { imagen = `${id}.${ext}`; break; }
    recetas.push({ ...data, id, lang, imagen, cuerpo: content.trim() ? marked.parse(content) : '', fecha: fechaISO(data.fecha) });
  }
  return recetas;
}

const logo = `<svg class="hoja" viewBox="0 0 32 32" width="30" height="30" aria-hidden="true"><path d="M5 27C5 13 13 5 27 5c0 14-8 22-20 22Z" fill="currentColor"/><path d="M5 27C11 19 16 14 22 10" stroke="var(--fondo)" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`;

function imagen(r, { eager = false, ancho = 800 } = {}) {
  if (r.imagen) return `<img src="${u(`/img/${r.imagen}`)}" alt="${esc(r.titulo)}" width="${ancho}" height="${Math.round(ancho * 0.75)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
  return `<div class="sin-foto" aria-hidden="true">${logo}</div>`;
}

function cabecera(lang, otraRuta) {
  const T = textos[lang];
  const otro = idiomas.find((l) => l !== lang);
  return `<a class="saltar" href="#contenido">${T.saltar}</a>
<header class="barra"><div class="ancho barra-fila">
  <a class="marca" href="${u(`/${lang}/`)}">${logo}<span>${esc(config.nombre[lang])}</span></a>
  <nav class="idiomas" aria-label="Idioma / Language">
    <a href="${u(`/${lang}/`)}" aria-current="true" lang="${lang}">${lang.toUpperCase()}</a>
    <a href="${otraRuta || u(`/${otro}/`)}" lang="${otro}" hreflang="${otro}">${otro.toUpperCase()}</a>
  </nav>
</div></header>`;
}

function pie(lang) {
  const T = textos[lang];
  return `<footer class="pie"><div class="ancho"><strong>${esc(config.nombre[lang])}</strong><span>${esc(config.lema[lang])}</span>
  <nav class="pie-links"><a href="${u(`/${lang}/acerca/`)}">${T.legal.acerca}</a><a href="${u(`/${lang}/privacidad/`)}">${T.legal.privacidad}</a><a href="${config.facebook}" target="_blank" rel="noopener">${T.seguir}</a></nav></div></footer>`;
}

// Cuenta la visita sin cookies (functions/v.js): página, video de origen (?v=) y sitio de donde viene.
const contador = `<script>try{navigator.sendBeacon('${u('/v')}',JSON.stringify({p:location.pathname,v:new URLSearchParams(location.search).get('v')||'',r:document.referrer?new URL(document.referrer).hostname:''}))}catch(e){}</script>`;

function pagina({ lang, titulo, tituloCorto = titulo, descripcion, ruta, alternas = {}, og, cuerpo, script = '', cabeza = '', tipo = 'website', otraRuta }) {
  const T = textos[lang];
  const hreflang = Object.entries(alternas).map(([l, r]) => `<link rel="alternate" hreflang="${l}" href="${abs(r)}">`).join('\n');
  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(titulo)}</title>
<meta name="description" content="${esc(descripcion)}">
<link rel="canonical" href="${abs(ruta)}">
${hreflang}
<meta property="og:type" content="${tipo}">
<meta property="og:locale" content="${lang === 'es' ? 'es_LA' : 'en_US'}">
<meta property="og:site_name" content="${esc(config.nombre[lang])}">
<meta property="og:title" content="${esc(tituloCorto)}">
<meta property="og:description" content="${esc(descripcion)}">
<meta property="og:url" content="${abs(ruta)}">
${og ? `<meta property="og:image" content="${abs(og)}">` : ''}
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#1f4a34">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='7' fill='%231f4a34'/%3E%3Cpath d='M7 25C7 14 13 8 25 7c0 11-6 17-18 18Z' fill='%23f2c14e'/%3E%3C/svg%3E">
<link rel="preload" href="${u('/fuentes/atkinson-400.woff2')}" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${u('/fuentes/young-serif.woff2')}" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${u('/estilos.css')}">
${cabeza}
</head>
<body>
${cabecera(lang, otraRuta)}
<main id="contenido">
${cuerpo}
</main>
${pie(lang)}
${contador}
${config.adsterra.socialBar}
${script}
</body>
</html>
`;
}

const anuncio = (lang, html) => (html ? `<aside class="anuncio" aria-label="${textos[lang].publicidad}"><small>${textos[lang].publicidad}</small>${html}</aside>` : '');

function fila(r, lang) {
  const T = textos[lang];
  const cat = config.categorias[r.categoria][lang];
  return `<a class="fila" href="${u(`/${lang}/r/${r.id}/`)}" data-cat="${r.categoria}">
  <div class="fila-foto">${imagen(r, { ancho: 480 })}</div>
  <div class="fila-texto">
    <span class="cat">${esc(cat)}</span>
    <h3>${esc(r.titulo)}</h3>
    ${r.entrada ? `<p>${esc(r.entrada)}</p>` : ''}
    <span class="ver">${T.verReceta} <span aria-hidden="true">→</span></span>
  </div>
</a>`;
}

function listaFilas(recetas, lang, conAnuncio) {
  const items = recetas.map((r) => fila(r, lang));
  const ad = anuncio(lang, config.adsterra.banner300);
  if (conAnuncio && ad && items.length > 4) items.splice(4, 0, `<div class="fila-anuncio">${ad}</div>`);
  return `<div class="feed">${items.join('\n')}</div>`;
}

function paginaReceta(r, lang, recetas, porId, guia) {
  const T = textos[lang];
  const cat = config.categorias[r.categoria][lang];
  const ruta = `/${lang}/r/${r.id}/`;
  const otro = idiomas.find((l) => l !== lang);
  const tieneOtro = porId.get(r.id)?.[otro];
  const alternas = Object.fromEntries(idiomas.filter((l) => porId.get(r.id)?.[l]).map((l) => [l, `/${l}/r/${r.id}/`]));
  const otras = recetas.filter((o) => o.id !== r.id);
  const mas = [...otras.filter((o) => o.categoria === r.categoria), ...otras.filter((o) => o.categoria !== r.categoria)].slice(0, 8);
  const datos = [
    r.tiempo ? `<li><b>${esc(r.tiempo)}</b> ${T.min}</li>` : '',
    r.porciones ? `<li>${esc(T.rinde(r.porciones))}</li>` : '',
  ].join('');
  const adNativo = anuncio(lang, config.adsterra.nativeBanner);
  const adBanner = anuncio(lang, config.adsterra.banner300);
  const cuerpo = `<article class="receta">
  <header class="ancho-lectura receta-cabecera">
    <nav class="miga" aria-label="breadcrumb"><a href="${u(`/${lang}/`)}">${T.inicio}</a> <span aria-hidden="true">/</span> <span>${esc(cat)}</span></nav>
    <h1>${esc(r.titulo)}</h1>
    ${r.entrada ? `<p class="entrada">${esc(r.entrada)}</p>` : ''}
  </header>
  <div class="ancho-foto"><figure class="receta-foto">${imagen(r, { eager: true, ancho: 1200 })}</figure></div>
  <div class="ancho-lectura">
    ${datos ? `<ul class="datos">${datos}</ul>` : ''}
    <section class="ingredientes-caja">
      <h2>${T.necesitas}</h2>
      <ul class="ingredientes">${r.ingredientes.map((i) => `<li><label><input type="checkbox"><span>${esc(i)}</span></label></li>`).join('')}</ul>
    </section>
    ${adNativo}
    <section class="pasos-caja">
      <h2>${T.pasos}</h2>
      <ol class="pasos">${r.pasos.map((p) => `<li><span>${esc(p)}</span></li>`).join('')}</ol>
    </section>
    ${guia ? vista.cruce(guia, lang) : ''}
    ${r.consejo ? `<aside class="consejo"><h2>${T.consejo}</h2><p>${esc(r.consejo)}</p></aside>` : ''}
    ${r.cuerpo ? `<div class="cuerpo">${r.cuerpo}</div>` : ''}
    <a class="compartir" href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(abs(ruta))}" target="_blank" rel="noopener">${T.compartir}</a>
    ${config.conAvisoSalud.includes(r.categoria) ? `<p class="aviso">${T.aviso}</p>` : ''}
  </div>
</article>
<section class="ancho lista lista-mas">
  ${adBanner}
  <h2>${T.masRecetas}</h2>
  ${listaFilas(mas, lang, false)}
  <p class="centro"><a class="boton boton-claro" href="${u(`/${lang}/`)}">${T.verTodas} <span aria-hidden="true">→</span></a></p>
</section>`;
  return pagina({
    lang, titulo: `${r.titulo} | ${config.nombre[lang]}`, tituloCorto: r.titulo, descripcion: r.entrada || r.titulo, ruta, alternas, og: r.imagen ? `/img/${r.imagen}` : null, cuerpo, tipo: 'article',
    otraRuta: tieneOtro ? u(`/${otro}/r/${r.id}/`) : null,
  });
}

// /r/<id>/ y /g/<id>/: sin idioma en el link. Llevan las vistas previas para Facebook y mandan al idioma del navegador.
function redireccion(corta, versiones, ruta, og) {
  const base = versiones[idiomaPorDefecto] || Object.values(versiones)[0];
  const lang = versiones[idiomaPorDefecto] ? idiomaPorDefecto : Object.keys(versiones)[0];
  const destinos = Object.fromEntries(Object.keys(versiones).map((l) => [l, u(ruta(versiones[l], l))]));
  const porDefecto = destinos[idiomaPorDefecto] || Object.values(destinos)[0];
  return `<!DOCTYPE html>
<html lang="${lang}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(base.titulo)} | ${esc(config.nombre[lang])}</title>
<meta name="description" content="${esc(base.entrada || base.titulo)}">
<link rel="canonical" href="${abs(ruta(base, lang))}">
<meta property="og:type" content="article">
<meta property="og:title" content="${esc(base.titulo)}">
<meta property="og:description" content="${esc(base.entrada || base.titulo)}">
<meta property="og:url" content="${abs(corta)}">
${og ? `<meta property="og:image" content="${abs(og)}">` : ''}
<meta name="twitter:card" content="summary_large_image">
<meta http-equiv="refresh" content="0;url=${porDefecto}">
<script>var d=${JSON.stringify(destinos)},l=(navigator.language||'${idiomaPorDefecto}').slice(0,2);location.replace((d[l]||${JSON.stringify(porDefecto)})+location.search);</script>
</head><body><p><a href="${porDefecto}">${esc(base.titulo)}</a></p></body></html>
`;
}

function raiz() {
  const destinos = JSON.stringify(Object.fromEntries(idiomas.map((l) => [l, u(`/${l}/`)])));
  return `<!DOCTYPE html>
<html lang="${idiomaPorDefecto}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(config.nombre[idiomaPorDefecto])}</title>
<meta name="description" content="${esc(config.lema[idiomaPorDefecto])}">
<link rel="canonical" href="${abs('/')}">
<meta http-equiv="refresh" content="0;url=${u(`/${idiomaPorDefecto}/`)}">
<script>var d=${destinos},l=(navigator.language||'${idiomaPorDefecto}').slice(0,2);location.replace((d[l]||d.${idiomaPorDefecto})+location.search);</script>
</head><body><p><a href="${u('/en/')}">English</a> · <a href="${u('/es/')}">Español</a></p></body></html>
`;
}

function paginaLegal(cual, lang) {
  const t = legal[cual][lang];
  return pagina({
    lang, titulo: `${t.titulo} | ${config.nombre[lang]}`, descripcion: t.descripcion, ruta: `/${lang}/${cual}/`,
    alternas: Object.fromEntries(idiomas.map((l) => [l, `/${l}/${cual}/`])), otraRuta: u(`/${idiomas.find((l) => l !== lang)}/${cual}/`),
    cuerpo: `<article class="ancho-lectura legal"><h1>${esc(t.titulo)}</h1>${t.html(config)}</article>`,
  });
}

async function escribir(rel, contenido) {
  const destino = path.join(DIST, rel);
  await mkdir(path.dirname(destino), { recursive: true });
  await writeFile(destino, contenido);
}

const libro = recetario({ config, u, abs, esc, pagina });
const vista = plantillas({ u, abs, esc, anuncio, pagina, listaFilas, libro });
const guias = await leerGuias(RAIZ);
const todas = await leerRecetas();
const porId = new Map();
for (const r of todas) porId.set(r.id, { ...(porId.get(r.id) || {}), [r.lang]: r });
const porIdioma = Object.fromEntries(idiomas.map((l) => [l, todas.filter((r) => r.lang === l).sort((a, b) => b.fecha.localeCompare(a.fecha) || a.titulo.localeCompare(b.titulo))]));

await rm(DIST, { recursive: true, force: true });
await mkdir(path.join(DIST, 'fuentes'), { recursive: true });
const fuentes = {
  'young-serif.woff2': '@fontsource/young-serif/files/young-serif-latin-400-normal.woff2',
  'atkinson-400.woff2': '@fontsource/atkinson-hyperlegible/files/atkinson-hyperlegible-latin-400-normal.woff2',
  'atkinson-700.woff2': '@fontsource/atkinson-hyperlegible/files/atkinson-hyperlegible-latin-700-normal.woff2',
};
for (const [destino, origen] of Object.entries(fuentes)) await copyFile(path.join(RAIZ, 'node_modules', origen), path.join(DIST, 'fuentes', destino));
await copyFile(path.join(RAIZ, 'src', 'estilos.css'), path.join(DIST, 'estilos.css'));
await mkdir(path.join(DIST, 'img'), { recursive: true });
for (const f of new Set(todas.map((r) => r.imagen).filter(Boolean))) await copyFile(path.join(RAIZ, 'img', f), path.join(DIST, 'img', f));

await escribir('index.html', raiz());
await escribir('404.html', `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>404</title><link rel="stylesheet" href="${u('/estilos.css')}"></head><body><main class="ancho lista" style="padding-block:4rem;text-align:center"><h1>${esc(textos.en.noEncontrada)}</h1><p>${esc(textos.es.noEncontrada)}</p><p><a class="boton" href="${u('/en/')}">English</a> <a class="boton boton-claro" href="${u('/es/')}">Español</a></p></main></body></html>
`);
const nFotos = await fotosLivianas(RAIZ, DIST);
const urls = [abs('/')];
const links = [];
for (const lang of idiomas) {
  await escribir(`${lang}/index.html`, vista.paginaInicio(guias, porIdioma[lang], lang));
  urls.push(abs(`/${lang}/`));
  for (const versiones of guias.values()) {
    const g = versiones[lang];
    if (!g) continue;
    if (g.foto) await imagenSocial(RAIZ, DIST, g, lang);
    await escribir(`${rutaGuia(g, lang).slice(1)}index.html`, vista.paginaGuia(g, lang, guias));
    urls.push(abs(rutaGuia(g, lang)));
  }
  for (const r of porIdioma[lang]) {
    await escribir(`${lang}/r/${r.id}/index.html`, paginaReceta(r, lang, porIdioma[lang], porId, guias.get(config.guiaDeReceta[r.id])?.[lang]));
    urls.push(abs(`/${lang}/r/${r.id}/`));
  }
  for (const cual of Object.keys(legal)) { await escribir(`${lang}/${cual}/index.html`, paginaLegal(cual, lang)); urls.push(abs(`/${lang}/${cual}/`)); }
}
if (libro.activo) {
  await cp(path.join(RAIZ, 'img', 'recetario'), path.join(DIST, 'img', 'recetario'), { recursive: true });
  await escribir(`${libro.ruta.slice(1)}index.html`, libro.paginaRecetario([...guias.values()].reduce((n, v) => n + v.es.recetas.length, 0)));
  urls.push(libro.url);
}
for (const [id, v] of guias) {
  await escribir(`g/${id}/index.html`, redireccion(`/g/${id}/`, v, rutaGuia, (v.es || v.en).foto ? `/og/${id}-${v[idiomaPorDefecto] ? idiomaPorDefecto : Object.keys(v)[0]}.jpg` : null));
  links.push([id, ...idiomas.map((l) => (v[l] ? abs(rutaGuia(v[l], l)) : '-'))]);
}
for (const [id, v] of porId) {
  const base = v[idiomaPorDefecto] || Object.values(v)[0];
  await escribir(`r/${id}/index.html`, redireccion(`/r/${id}/`, v, (r, l) => `/${l}/r/${id}/`, base.imagen ? `/img/${base.imagen}` : null));
  links.push([id, ...idiomas.map((l) => (v[l] ? abs(`/${l}/r/${id}/`) : '-'))]);
}

await escribir('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((x) => `<url><loc>${x}</loc></url>`).join('\n')}\n</urlset>\n`);
await escribir('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${abs('/sitemap.xml')}\n`);
// Fotos y fuentes casi no cambian: el celular las guarda. El HTML siempre se pide de nuevo.
await escribir('_headers', `/fuentes/*\n  Cache-Control: public, max-age=31536000, immutable\n/img/*\n  Cache-Control: public, max-age=604800\n/og/*\n  Cache-Control: public, max-age=604800\n`);
await escribir('_redirects', Object.entries(config.retiradas).flatMap(([id, guia]) => {
  const v = guias.get(guia);
  return [...idiomas.filter((l) => v?.[l]).map((l) => `/${l}/r/${id}/* ${u(rutaGuia(v[l], l))} 301`), `/r/${id}/* ${u(`/g/${guia}/`)} 301`];
}).join('\n') + '\n');
// Links listos para el primer comentario de cada video: una columna por idioma.
await writeFile(path.join(RAIZ, 'links.txt'), links.map((x) => x.join('\t')).join('\n') + '\n');

console.log(`Listo: ${guias.size} guías, ${porId.size} recetas, ${nFotos} fotos livianas, ${urls.length} páginas en dist/ · links en links.txt`);
