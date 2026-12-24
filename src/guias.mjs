// Guías: un ingrediente o tema con varias recetas (guias/<id>.<idioma>.json). Lectura, plantillas y portada.
import { readFile, readdir, access } from 'node:fs/promises';
import path from 'node:path';
import config, { textos, idiomas } from '../config.mjs';

const existe = (f) => access(f).then(() => true, () => false);
export const rutaGuia = (g, lang) => `/${lang}/g/${g.slug}/`;

/** Map id → { es, en } con las fotos que ya existen en img/g/. */
export async function leerGuias(RAIZ) {
  const dir = path.join(RAIZ, 'guias');
  const orden = [...config.grupos.cocina, ...config.grupos.cuidar];
  const porId = new Map();
  for (const f of await readdir(dir).catch(() => [])) {
    const m = f.match(/^([a-z0-9-]+)\.(es|en)\.json$/);
    if (!m || config.enRevision.includes(m[1])) continue;
    const g = JSON.parse(await readFile(path.join(dir, f), 'utf8'));
    if (g.id !== m[1]) throw new Error(`${f}: el id no coincide`);
    if (!orden.includes(g.id)) throw new Error(`${f}: falta «${g.id}» en config.grupos`);
    g.foto = await existe(path.join(RAIZ, 'img', 'g', `${g.id}.jpg`)) ? g.id : null;
    for (const r of g.recetas) r.foto = await existe(path.join(RAIZ, 'img', 'g', `${g.id}--${r.id}.jpg`)) ? `${g.id}--${r.id}` : null;
    porId.set(g.id, { ...(porId.get(g.id) || {}), [m[2]]: g });
  }
  return new Map([...porId].sort((a, b) => orden.indexOf(a[0]) - orden.indexOf(b[0])));
}

export function plantillas({ u, abs, esc, anuncio, pagina, listaFilas, libro }) {
  const foto = (nombre, alt, { sizes = '100vw', eager = false } = {}) => (nombre
    ? `<img src="${u(`/img/g/${nombre}-1200.webp`)}" srcset="${u(`/img/g/${nombre}-640.webp`)} 640w, ${u(`/img/g/${nombre}-1200.webp`)} 1200w" sizes="${sizes}" alt="${esc(alt)}" width="1200" height="900" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`
    : '<div class="sin-foto" aria-hidden="true"></div>');
  const wa = (texto, ruta) => `https://wa.me/?text=${encodeURIComponent(`${texto} 👉 ${abs(ruta)}`)}`;
  const deIdioma = (guias, lang) => [...guias.values()].map((g) => g[lang]).filter(Boolean);

  function relacionadas(g, guias, lang, n = 3) {
    const todas = deIdioma(guias, lang).filter((o) => o.id !== g.id);
    const pedidas = (g.relacionadas || []).map((id) => todas.find((o) => o.id === id)).filter(Boolean);
    return [...pedidas, ...todas.filter((o) => !pedidas.includes(o))].slice(0, n);
  }

  const cruce = (g, lang) => `<a class="cruce" href="${u(rutaGuia(g, lang))}"><span class="cruce-foto">${foto(g.foto, '', { sizes: '96px' })}</span><span class="cruce-texto"><small>${textos[lang].tambien}</small><b>${esc(g.titulo)}</b></span><span class="cruce-flecha" aria-hidden="true">→</span></a>`;

  const tarjetaGrande = (g, lang) => `<a class="grande" href="${u(rutaGuia(g, lang))}"><span class="grande-foto">${foto(g.foto, g.chip, { sizes: '(max-width: 760px) 100vw, 360px' })}</span><b>${esc(g.titulo)}</b><span class="ver">${textos[lang].verLasRecetas(g.recetas.length)}</span></a>`;

  function datosEstructurados(g, lang, ruta) {
    const autor = { '@type': 'Organization', name: config.nombre[lang], url: abs(`/${lang}/`) };
    const img = (n) => abs(`/img/g/${n}-1200.webp`);
    const recetas = g.recetas.map((r, i) => ({
      '@type': 'ListItem', position: i + 1, url: `${abs(ruta)}#${r.id}`,
      item: {
        '@type': 'Recipe', name: r.nombre, description: r.gancho, url: `${abs(ruta)}#${r.id}`, author: autor, inLanguage: lang,
        ...(r.foto || g.foto ? { image: [img(r.foto || g.foto)] } : {}),
        totalTime: `PT${r.minutos}M`, recipeYield: r.porciones, recipeIngredient: r.ingredientes,
        recipeInstructions: r.pasos.map((p) => ({ '@type': 'HowToStep', text: p })), keywords: g.chip,
      },
    }));
    const grafo = {
      '@context': 'https://schema.org',
      '@graph': [
        { '@type': 'Article', headline: g.titulo, description: g.descripcion, inLanguage: lang, mainEntityOfPage: abs(ruta), author: autor, publisher: autor, datePublished: g.fecha || '2026-12-24', ...(g.foto ? { image: [img(g.foto)] } : {}) },
        { '@type': 'ItemList', numberOfItems: g.recetas.length, itemListElement: recetas },
        { '@type': 'FAQPage', mainEntity: g.respuestas.map((x) => ({ '@type': 'Question', name: x.p, acceptedAnswer: { '@type': 'Answer', text: x.r } })) },
        { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: textos[lang].inicio, item: abs(`/${lang}/`) }, { '@type': 'ListItem', position: 2, name: g.chip, item: abs(ruta) }] },
      ],
    };
    return `<script type="application/ld+json">${JSON.stringify(grafo).replace(/</g, '\\u003c')}</script>`;
  }

  function plato(g, r, i, lang, ruta) {
    const T = textos[lang];
    return `<section class="plato" id="${r.id}">
  <p class="plato-n">${T.recetaDe(i + 1, g.recetas.length)} · ${esc(r.momento)}</p>
  <h2>${esc(r.nombre)}</h2>
  <p class="plato-gancho">${esc(r.gancho)}</p>
  ${r.foto ? `<figure class="plato-foto">${foto(r.foto, r.nombre, { sizes: '(max-width: 920px) 100vw, 880px' })}</figure>` : ''}
  <ul class="datos"><li><b>${r.minutos}</b> ${T.min}</li><li>${esc(r.porciones)}</li></ul>
  <div class="ingredientes-caja"><h3>${T.necesitas}</h3>
    <ul class="ingredientes">${r.ingredientes.map((x) => `<li><label><input type="checkbox"><span>${esc(x)}</span></label></li>`).join('')}</ul></div>
  <div class="pasos-caja"><h3>${T.pasos}</h3>
    <ol class="pasos">${r.pasos.map((p) => `<li><span>${esc(p)}</span></li>`).join('')}</ol></div>
  <p class="truco"><b>${T.truco}.</b> ${esc(r.truco)}</p>
  ${r.cuidado ? `<p class="cuidado"><b>${T.cuidado}.</b> ${esc(r.cuidado)}</p>` : ''}
  <p class="plato-pie"><a class="wa" href="${wa(`${r.nombre} (${g.chip})`, `${ruta}#${r.id}`)}" target="_blank" rel="noopener">${T.whatsapp}</a><a class="volver" href="#carta">${T.volver} <span aria-hidden="true">↑</span></a></p>
</section>`;
  }

  function paginaGuia(g, lang, guias) {
    const T = textos[lang];
    const ruta = rutaGuia(g, lang);
    const otro = idiomas.find((l) => l !== lang);
    const par = guias.get(g.id);
    const alternas = Object.fromEntries(idiomas.filter((l) => par[l]).map((l) => [l, rutaGuia(par[l], l)]));
    const vistas = config.vistas[g.id]?.[lang];
    const rel = relacionadas(g, guias, lang, 5);
    const n = g.recetas.length;
    const nativo = anuncio(lang, config.adsterra.nativeBanner), banner = anuncio(lang, config.adsterra.banner300);

    const platos = g.recetas.map((r, i) => plato(g, r, i, lang, ruta));
    // Entre recetas: el anuncio después de la 1.ª, el recetario (si ya se vende) o un segundo anuncio después de la 5.ª; otra guía después de la 3.ª y la 7.ª.
    const intercalar = { 0: nativo, 2: rel[0] ? cruce(rel[0], lang) : '', 4: libro.franja(lang, g.id) || banner, 6: rel[1] ? cruce(rel[1], lang) : '' };

    const cuerpo = `<article class="guia">
<header class="guia-cabeza"><div class="ancho guia-cabeza-fila">
  <div class="guia-foto">${foto(g.foto, g.titulo, { eager: true, sizes: '(max-width: 760px) 100vw, 560px' })}</div>
  <div class="guia-titulo">
    ${vistas ? `<p class="guia-video"><span aria-hidden="true">▶</span> ${T.delVideo(vistas)}</p>` : ''}
    <h1>${esc(g.titulo)}</h1>
    <p class="entrada">${esc(g.entrada)}</p>
    <a class="boton" href="#carta">${T.verLasRecetas(n)} <span aria-hidden="true">↓</span></a>
  </div>
</div></header>
<div class="ancho-lectura">
  <section class="preguntas">
    <h2>${T.preguntas}</h2>
    ${g.respuestas.map((x, i) => `<details${i === 0 ? ' open' : ''}><summary>${esc(x.p)}</summary><p>${esc(x.r)}</p></details>`).join('\n    ')}
  </section>
  <section class="carta" id="carta">
    <h2>${T.carta}</h2>
    <ol>${g.recetas.map((r, i) => `<li><a href="#${r.id}">${r.foto ? `<span class="carta-foto"><img src="${u(`/img/g/${r.foto}-mini.webp`)}" alt="" width="168" height="168" loading="lazy" decoding="async"><i>${i + 1}</i></span>` : `<span class="carta-n">${i + 1}</span>`}<span class="carta-nombre">${esc(r.nombre)}</span><span class="carta-min">${r.minutos} ${T.min}</span></a></li>`).join('')}</ol>
  </section>
  ${platos.map((p, i) => p + (intercalar[i] || '')).join('\n')}
  <section class="cantidad">
    <h2>${esc(g.cantidad.titulo)}</h2>
    <p>${esc(g.cantidad.texto)}</p>
    <dl>${g.cantidad.filas.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>
  </section>
  <section class="evita"><h2>${T.evita}</h2><ul>${g.evita.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></section>
  <section class="errores"><h2>${T.errores}</h2><ul>${g.errores.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></section>
  <section class="mito"><p><b>${T.mito}:</b> ${esc(g.mito.mito)}</p><p><b>${T.verdad}:</b> ${esc(g.mito.verdad)}</p></section>
  <section class="guardar">
    <h2>${T.guardar}</h2><p>${T.guardarTexto}</p>
    <p class="guardar-botones"><a class="wa wa-grande" href="${wa(g.titulo, ruta)}" target="_blank" rel="noopener">${T.whatsapp}</a>
    <a class="compartir" href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(abs(ruta))}" target="_blank" rel="noopener">${T.compartir}</a></p>
  </section>
  <p class="aviso">${T.aviso}</p>
  <details class="fuentes"><summary>${T.fuentes}</summary><ul>${g.fuentes.map((f) => `<li><a href="${esc(f.url)}" target="_blank" rel="noopener nofollow">${esc(f.nombre)}</a></li>`).join('')}</ul></details>
</div>
</article>
<section class="lista lista-mas"><div class="ancho">
  <h2>${T.sigue}</h2>
  <div class="grandes">${relacionadas(g, guias, lang, 3).map((o) => tarjetaGrande(o, lang)).join('')}</div>
  <p class="centro"><a class="boton boton-claro" href="${u(`/${lang}/`)}">${T.verTodas} <span aria-hidden="true">→</span></a></p>
</div></section>`;
    return pagina({
      lang, titulo: `${g.titulo} | ${config.nombre[lang]}`, tituloCorto: g.titulo, descripcion: g.descripcion, ruta, alternas, og: g.foto ? `/og/${g.id}-${lang}.jpg` : null,
      cuerpo, tipo: 'article', cabeza: datosEstructurados(g, lang, ruta), otraRuta: par[otro] ? u(rutaGuia(par[otro], otro)) : null,
    });
  }

  function paginaInicio(guias, recetas, lang) {
    const T = textos[lang];
    const de = (grupo) => config.grupos[grupo].map((id) => guias.get(id)?.[lang]).filter(Boolean);
    const cocina = de('cocina'), cuidar = de('cuidar');
    const losetas = cocina.map((g, i) => {
      const v = i === 0 && config.vistas[g.id]?.[lang];
      return `<a class="loseta" href="${u(rutaGuia(g, lang))}">${foto(g.foto, '', { eager: i < 3, sizes: i === 0 ? '(max-width: 760px) 100vw, 560px' : '(max-width: 760px) 50vw, 280px' })}<span class="loseta-texto"><b>${esc(g.chip)}</b><span>${v ? T.delVideo(v) : T.recetasN(g.recetas.length)}</span></span></a>`;
    }).join('\n');
    const filas = cuidar.map((g) => `<a class="fila" href="${u(rutaGuia(g, lang))}">
  <div class="fila-foto">${foto(g.foto, '', { sizes: '(max-width: 760px) 7rem, 12rem' })}</div>
  <div class="fila-texto"><h3>${esc(g.titulo)}</h3><p>${esc(g.entrada)}</p><span class="ver">${T.verLasRecetas(g.recetas.length)} <span aria-hidden="true">→</span></span></div>
</a>`).join('\n');
    const ad = anuncio(lang, config.adsterra.banner300), nativo = anuncio(lang, config.adsterra.nativeBanner);
    const cuerpo = `<section class="cocina"><div class="ancho">
  <h1>${T.cocina}</h1><p>${T.cocinaTexto}</p>
  <div class="mosaico">${losetas}</div>
</div></section>
<section class="ancho lista">
  ${ad}
  <h2>${T.cuidar}</h2>
  <div class="feed">${filas}</div>
  ${nativo}
</section>
<section class="ancho lista lista-mas">
  <h2>${T.ultimas}</h2>
  ${listaFilas(recetas, lang, false)}
</section>`;
    return pagina({
      lang, titulo: `${config.nombre[lang]} · ${config.lema[lang]}`, descripcion: config.lema[lang], ruta: `/${lang}/`,
      alternas: Object.fromEntries(idiomas.map((l) => [l, `/${l}/`])), og: cocina[0]?.foto ? `/og/${cocina[0].id}-${lang}.jpg` : null, cuerpo,
    });
  }

  return { paginaGuia, paginaInicio, cruce, foto };
}
