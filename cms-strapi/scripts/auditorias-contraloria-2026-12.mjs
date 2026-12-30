#!/usr/bin/env node
/**
 * Transparencia 4.7.4 y 4.8 (Oficina Asesora de Control Interno, dic-2026):
 *   1. Planes de Mejoramiento: las auditorías de la Contraloría (vigencias 2014, 2019 y 2021) pasan a los PDF alojados
 *      en /documentos/transparencia/. La Contraloría cambió la dirección de sus documentos.
 *      Los mismos PDF se enlazan en src/pages/auditorias-contraloria.astro (numeral 4.7.4).
 *   2. Transparencia: nombres de los numerales 4.8.1 y 4.8.2.
 * Los PDF deben estar antes en public/documentos/transparencia/ del servidor. Es repetible.
 *
 *   STRAPI_URL=http://127.0.0.1:1337 STRAPI_PASSWORD=… node scripts/auditorias-contraloria-2026-12.mjs --seco
 */
const BASE = process.env.STRAPI_URL || 'http://127.0.0.1:1337';
const EMAIL = process.env.STRAPI_EMAIL || 'admin@itrc.local';
const PASSWORD = process.env.STRAPI_PASSWORD || '';
const SECO = process.argv.includes('--seco');
if (!PASSWORD) { console.error('Falta STRAPI_PASSWORD'); process.exit(1); }

const VIGENCIAS = { 309890: '2014', 312555: '2019', 4209823: '2021' }; // número del documento en la Contraloría → vigencia
const NOMBRES = {
  '4.8.1': 'Informe de evaluación independiente del estado del Sistema de Control Interno',
  '4.8.2': 'Otros Informes', // como lo pide la Procuraduría (30-dic-2026)
};

const j = async (r) => { if (!r.ok) throw new Error(`${r.status} ${r.url} ${(await r.text()).slice(0, 300)}`); return r.json(); };
const token = (await j(await fetch(`${BASE}/admin/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: EMAIL, password: PASSWORD }) }))).data.token;
const H = { Authorization: `Bearer ${token}` };
const sinIds = (o) => Array.isArray(o) ? o.map(sinIds)
  : o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).filter(([k]) => k !== 'id').map(([k, v]) => [k, sinIds(v)])) : o;

async function editar(tipo, cambiar) {
  const CM = `${BASE}/content-manager/single-types/api::${tipo}.${tipo}`;
  const doc = (await j(await fetch(CM, { headers: H }))).data;
  const n = cambiar(doc);
  if (!n) { console.log(`· ${tipo}: ya está`); return; }
  if (SECO) return;
  const cuerpo = sinIds(Object.fromEntries(Object.entries(doc).filter(([k]) => !['documentId', 'createdAt', 'updatedAt', 'publishedAt', 'createdBy', 'updatedBy', 'locale', 'localizations', 'status'].includes(k))));
  await j(await fetch(CM, { method: 'PUT', headers: { ...H, 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) }));
  await j(await fetch(`${CM}/actions/publish`, { method: 'POST', headers: H }));
  console.log(`✓ ${tipo}: guardado y publicado`);
}

await editar('transparencia-planes-mejoramiento', (doc) => {
  let n = 0;
  for (const s of doc.secciones) {
    const vigencia = VIGENCIAS[s.url?.match(/contraloria\.gov\.co.*\/view_file\/(\d+)/)?.[1]];
    if (!vigencia) continue;
    s.url = `/documentos/transparencia/Informe-Auditoria-CGR-ITRC-Vigencia-${vigencia}.pdf`;
    s.tipo = 'pdf'; s.icon = 'fa-file-pdf'; n++;
    console.log(`+ «${s.titulo}» → ${s.url}`);
  }
  return n;
});
await editar('transparencia', (doc) => {
  let n = 0;
  for (const i of doc.secciones.flatMap((s) => s.items ?? []).flatMap((i) => [i, ...(i.children ?? [])])) {
    if (!NOMBRES[i.num] || i.texto === NOMBRES[i.num]) continue;
    console.log(`+ ${i.num}: «${i.texto}» → «${NOMBRES[i.num]}»`);
    i.texto = NOMBRES[i.num]; n++;
  }
  return n;
});
if (SECO) console.log('(en seco: no se guardó nada)');
process.exit(0);
