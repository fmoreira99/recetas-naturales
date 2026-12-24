// Cuenta visitas sin cookies ni datos personales: página, video de origen (?v=), sitio de donde viene, país y tipo de aparato.
// Se lee con: node scripts/visitas.mjs [días]
export async function onRequestPost({ request, env }) {
  try {
    const ua = request.headers.get('user-agent') || '';
    // La dirección de prueba no cuenta: ahí solo entramos nosotros.
    if (env.VISITAS && !new URL(request.url).hostname.startsWith('prueba.') && !/bot|crawl|spider|externalhit|preview|headless/i.test(ua)) {
      const d = JSON.parse((await request.text()).slice(0, 600));
      const corto = (x, n) => String(x ?? '').replace(/[^\w\-./]/g, '').slice(0, n);
      const pagina = corto(d.p, 90);
      env.VISITAS.writeDataPoint({
        indexes: [pagina],
        blobs: [pagina, corto(d.v, 24), corto(d.r, 60), request.cf?.country || '', /Mobi|Android|iPhone/i.test(ua) ? 'celular' : 'computadora'],
        doubles: [1],
      });
    }
  } catch { /* una visita sin contar no es un error para quien lee */ }
  return new Response(null, { status: 204 });
}
