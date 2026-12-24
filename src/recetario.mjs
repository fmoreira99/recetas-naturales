// El recetario en PDF que se vende: una franja dentro de cada guía y su página (/es/recetario/).
// Mientras `config.recetario.es.url` esté vacío (falta el link de cobro), no aparece en ninguna parte del sitio.
// Las fotos (tapa y páginas de muestra) salen de `node producto/recetario.mjs` y viven en img/recetario/.
export function recetario({ config, u, abs, esc, pagina }) {
  const R = config.recetario?.es;
  const ruta = '/es/recetario/';
  const activo = (lang) => lang === 'es' && Boolean(R?.url);
  const foto = (n, alt, w, h, extra = 'loading="lazy"') => `<img src="${u(`/img/recetario/${n}.webp`)}" alt="${esc(alt)}" width="${w}" height="${h}" decoding="async" ${extra}>`;

  /** Franja para una guía. `origen` dice desde dónde se abrió (sale en visitas.mjs). */
  function franja(lang, origen) {
    if (!activo(lang)) return '';
    return `<a class="libro" href="${u(`${ruta}?v=libro-${origen}`)}">
  <span class="libro-tapa">${foto('tapa-mini', '', 240, 384)}</span>
  <span class="libro-texto"><b>${esc(R.franja.titulo)}</b><span>${esc(R.franja.texto)}</span><span class="boton">${esc(R.franja.boton)} · ${esc(R.precio)}</span></span>
</a>`;
  }

  function paginaRecetario(recetas) {
    const comprar = (texto) => `<a class="boton" data-compra href="${esc(R.url)}" rel="noopener">${esc(texto)} · ${esc(R.precio)}</a>`;
    const n = (t) => t.replaceAll('{n}', recetas);
    const cuerpo = `<article class="venta">
<header class="venta-cabeza"><div class="ancho venta-fila">
  <div class="venta-tapa">${foto('tapa', R.titulo, 640, 1024, 'fetchpriority="high"')}</div>
  <div>
    <h1>${esc(R.titulo)}</h1>
    <p class="venta-sub">${esc(n(R.subtitulo))}</p>
    ${comprar(R.boton)}
    <p class="venta-nota">${esc(R.nota)}</p>
  </div>
</div></header>
<div class="ancho-lectura">
  <section class="venta-trae"><h2>Qué trae</h2>
    <dl>${R.trae.map(([a, b]) => `<div><dt>${esc(n(a))}</dt><dd>${esc(n(b))}</dd></div>`).join('')}</dl>
  </section>
  <section class="venta-muestra"><h2>Míralo por dentro</h2>
    <div class="hojas">${R.muestra.map(([f, alt]) => foto(f, alt, 540, 960)).join('')}</div>
  </section>
  <section class="venta-dudas"><h2>Antes de comprar</h2>
    ${R.dudas.map(([p, r]) => `<details><summary>${esc(p)}</summary><p>${esc(n(r))}</p></details>`).join('\n    ')}
  </section>
  <section class="guardar"><h2>${esc(R.cierre.titulo)}</h2><p>${esc(n(R.cierre.texto))}</p>
    <p class="guardar-botones">${comprar(R.boton)}</p>
  </section>
  <p class="aviso">${esc(R.aviso)}</p>
</div>
</article>`;
    return pagina({
      lang: 'es', titulo: `${R.titulo} | ${config.nombre.es}`, tituloCorto: R.titulo, descripcion: n(R.subtitulo), ruta, og: '/img/recetario/og.jpg', cuerpo,
      // El link de cobro lleva de qué guía o video vino la compra, y cada toque se cuenta igual que una visita.
      script: `<script>(function(){var v=new URLSearchParams(location.search).get('v')||'sitio';document.querySelectorAll('[data-compra]').forEach(function(a){a.href+=(a.href.indexOf('?')<0?'?':'&')+'src='+encodeURIComponent(v);a.addEventListener('click',function(){try{navigator.sendBeacon('${u('/v')}',JSON.stringify({p:'${ruta}comprar',v:v,r:''}))}catch(e){}})})})()</script>`,
    });
  }

  return { activo: activo('es'), ruta, url: abs(ruta), franja, paginaRecetario };
}
