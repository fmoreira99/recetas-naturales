// Visitas del sitio (las cuenta functions/v.js sin cookies).
//   node scripts/visitas.mjs [días=7]          → por día, por página, por video de origen y por país
//   node scripts/visitas.mjs 7 --json          → lo mismo en JSON, para el plan diario
const token = process.env.CLOUDFLARE_API_TOKEN;
if (!token) { console.error('Falta CLOUDFLARE_API_TOKEN en el entorno.'); process.exit(1); }
const dias = Math.max(1, Math.min(90, Number(process.argv[2]) || 7));
const api = 'https://api.cloudflare.com/client/v4';
const cab = { authorization: `Bearer ${token}` };
const cuenta = process.env.CLOUDFLARE_ACCOUNT_ID || (await (await fetch(`${api}/accounts`, { headers: cab })).json()).result?.[0]?.id;

async function sql(q) {
  const r = await fetch(`${api}/accounts/${cuenta}/analytics_engine/sql`, { method: 'POST', headers: cab, body: q });
  const t = await r.text();
  if (!r.ok) throw new Error(`${r.status} ${t.slice(0, 300)}`);
  return JSON.parse(t).data;
}
const desde = `timestamp > NOW() - INTERVAL '${dias}' DAY`;
const n = 'SUM(_sample_interval * double1) AS visitas';
const T = 'FROM visitas_recetas WHERE ' + desde;
const datos = {
  porDia: await sql(`SELECT toDate(timestamp) AS dia, ${n} ${T} GROUP BY dia ORDER BY dia DESC`),
  porPagina: await sql(`SELECT blob1 AS pagina, ${n} ${T} GROUP BY pagina ORDER BY visitas DESC LIMIT 25`),
  porVideo: await sql(`SELECT blob2 AS video, ${n} ${T} AND blob2 != '' GROUP BY video ORDER BY visitas DESC LIMIT 25`),
  porOrigen: await sql(`SELECT blob3 AS origen, ${n} ${T} GROUP BY origen ORDER BY visitas DESC LIMIT 10`),
  porPais: await sql(`SELECT blob4 AS pais, ${n} ${T} GROUP BY pais ORDER BY visitas DESC LIMIT 10`),
};
if (process.argv.includes('--json')) console.log(JSON.stringify(datos, null, 1));
else for (const [k, filas] of Object.entries(datos)) {
  console.log(`\n${k}`);
  if (!filas.length) console.log('  (sin visitas)');
  for (const f of filas) { const [a, b] = Object.values(f); console.log(`  ${String(Math.round(b)).padStart(6)}  ${a || '(directo)'}`); }
}
