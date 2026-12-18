#!/usr/bin/env node
// Genera dist/ bilingüe (en/es):
//   /                    → elige idioma según el navegador
//   /<idioma>/           → portada (receta destacada + lista)
//   /<idioma>/r/<id>/    → receta (el link que va en el comentario del video)
//   /r/<id>/             → link sin idioma: manda al idioma del navegador y lleva las vistas previas
// Cada receta es contenido/<id>.<idioma>.md; la foto es img/<id>.(jpg|webp|png) y se comparte entre idiomas.
import { readFile, writeFile, readdir, mkdir, rm, copyFile, access } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';
import { marked } from 'marked';
import config, { textos, idiomas, idiomaPorDefecto } from './config.mjs';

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
  return `<footer class="pie"><div class="ancho"><strong>${esc(config.nombre[lang])}</strong><span>${esc(config.lema[lang])}</span></div></footer>`;
}

function pagina({ lang, titulo, descripcion, ruta, alternas = {}, imagen: img, cuerpo, script = '', tipo = 'website', otraRuta }) {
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
<meta property="og:title" content="${esc(titulo)}">
<meta property="og:description" content="${esc(descripcion)}">
<meta property="og:url" content="${abs(ruta)}">
${img ? `<meta property="og:image" content="${abs(`/img/${img}`)}">` : ''}
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#1f4a34">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='7' fill='%231f4a34'/%3E%3Cpath d='M7 25C7 14 13 8 25 7c0 11-6 17-18 18Z' fill='%23f2c14e'/%3E%3C/svg%3E">
<link rel="preload" href="${u('/fuentes/atkinson-400.woff2')}" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${u('/fuentes/young-serif.woff2')}" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${u('/estilos.css')}">
</head>
<body>
${cabecera(lang, otraRuta)}
<main id="contenido">
${cuerpo}
</main>
${pie(lang)}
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

function paginaInicio(recetas, lang, aviso = '') {
  const T = textos[lang];
  const [destacada, ...resto] = recetas;
  const cats = [...new Set(recetas.map((r) => r.categoria))];
  const alt = Object.fromEntries(idiomas.map((l) => [l, `/${l}/`]));
  const hero = destacada ? `<section class="hero"><div class="ancho hero-fila">
  <div class="hero-texto">
    <p class="hero-etiqueta">${aviso ? '' : T.destacada}</p>
    <h1>${esc(aviso || destacada.titulo)}</h1>
    <p class="hero-entrada">${esc(aviso ? config.lema[lang] : destacada.entrada || '')}</p>
    <a class="boton" href="${u(`/${lang}/r/${destacada.id}/`)}">${T.verReceta} <span aria-hidden="true">→</span></a>
  </div>
  <a class="hero-foto" href="${u(`/${lang}/r/${destacada.id}/`)}" tabindex="-1" aria-hidden="true">${imagen(destacada, { eager: true, ancho: 1000 })}</a>
</div></section>` : '';
  const chips = cats.length > 1
    ? `<div class="chips" role="group" aria-label="${T.ultimas}"><button type="button" aria-pressed="true" data-cat="">${T.todas}</button>${cats.map((c) => `<button type="button" aria-pressed="false" data-cat="${c}">${esc(config.categorias[c][lang])}</button>`).join('')}</div>`
    : '';
  const cuerpo = `${hero}
<section class="ancho lista">
  <h2>${T.ultimas}</h2>
  ${chips}
  ${listaFilas(resto, lang, true)}
</section>`;
  const script = `<script>
(function(){
  var b = document.querySelectorAll('.chips button');
  b.forEach(function(x){ x.addEventListener('click', function(){
    b.forEach(function(o){ o.setAttribute('aria-pressed', String(o === x)); });
    document.querySelectorAll('.feed .fila').forEach(function(f){ f.hidden = !!x.dataset.cat && f.dataset.cat !== x.dataset.cat; });
  }); });
})();
</script>`;
  return pagina({ lang, titulo: `${config.nombre[lang]} · ${config.lema[lang]}`, descripcion: config.lema[lang], ruta: `/${lang}/`, alternas: alt, cuerpo, script });
}

function paginaReceta(r, lang, recetas, porId) {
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
    lang, titulo: `${r.titulo} | ${config.nombre[lang]}`, descripcion: r.entrada || r.titulo, ruta, alternas, imagen: r.imagen, cuerpo, tipo: 'article',
    otraRuta: tieneOtro ? u(`/${otro}/r/${r.id}/`) : null,
  });
}

// /r/<id>/: sin idioma en el link. Lleva las vistas previas para Facebook y manda al idioma del navegador.
function redireccion(id, porId) {
  const versiones = porId.get(id);
  const base = versiones[idiomaPorDefecto] || Object.values(versiones)[0];
  const destinos = Object.fromEntries(Object.keys(versiones).map((l) => [l, u(`/${l}/r/${id}/`)]));
  const porDefecto = destinos[idiomaPorDefecto] || Object.values(destinos)[0];
  return `<!DOCTYPE html>
<html lang="${base.lang}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(base.titulo)} | ${esc(config.nombre[base.lang])}</title>
<meta name="description" content="${esc(base.entrada || base.titulo)}">
<link rel="canonical" href="${abs(`/${base.lang}/r/${id}/`)}">
<meta property="og:type" content="article">
<meta property="og:title" content="${esc(base.titulo)}">
<meta property="og:description" content="${esc(base.entrada || base.titulo)}">
<meta property="og:url" content="${abs(`/r/${id}/`)}">
${base.imagen ? `<meta property="og:image" content="${abs(`/img/${base.imagen}`)}">` : ''}
<meta name="twitter:card" content="summary_large_image">
<meta http-equiv="refresh" content="0;url=${porDefecto}">
<script>var d=${JSON.stringify(destinos)},l=(navigator.language||'en').slice(0,2);location.replace(d[l]||${JSON.stringify(porDefecto)});</script>
</head><body><p><a href="${porDefecto}">${esc(base.titulo)}</a></p></body></html>
`;
}

function raiz() {
  const destinos = JSON.stringify(Object.fromEntries(idiomas.map((l) => [l, u(`/${l}/`)])));
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(config.nombre[idiomaPorDefecto])}</title>
<meta name="description" content="${esc(config.lema[idiomaPorDefecto])}">
<link rel="canonical" href="${abs('/')}">
<meta http-equiv="refresh" content="0;url=${u(`/${idiomaPorDefecto}/`)}">
<script>var d=${destinos},l=(navigator.language||'en').slice(0,2);location.replace(d[l]||d.${idiomaPorDefecto});</script>
</head><body><p><a href="${u('/en/')}">English</a> · <a href="${u('/es/')}">Español</a></p></body></html>
`;
}

async function escribir(rel, contenido) {
  const destino = path.join(DIST, rel);
  await mkdir(path.dirname(destino), { recursive: true });
  await writeFile(destino, contenido);
}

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
for (const lang of idiomas) {
  if (!porIdioma[lang].length) continue;
  await escribir(`${lang}/index.html`, paginaInicio(porIdioma[lang], lang));
  for (const r of porIdioma[lang]) await escribir(`${lang}/r/${r.id}/index.html`, paginaReceta(r, lang, porIdioma[lang], porId));
}
for (const id of porId.keys()) await escribir(`r/${id}/index.html`, redireccion(id, porId));

const urls = [abs('/'), ...idiomas.flatMap((l) => [abs(`/${l}/`), ...porIdioma[l].map((r) => abs(`/${l}/r/${r.id}/`))])];
await escribir('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((x) => `<url><loc>${x}</loc></url>`).join('\n')}\n</urlset>\n`);
await escribir('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${abs('/sitemap.xml')}\n`);
// Links listos para el primer comentario de cada video: una columna por idioma.
await writeFile(path.join(RAIZ, 'links.txt'), [...porId.keys()].map((id) => [id, ...idiomas.map((l) => (porId.get(id)[l] ? abs(`/${l}/r/${id}/`) : '-'))].join('\t')).join('\n') + '\n');

console.log(`Listo: ${porId.size} recetas (${idiomas.map((l) => `${l}: ${porIdioma[l].length}`).join(', ')}) en dist/ · links en links.txt`);
