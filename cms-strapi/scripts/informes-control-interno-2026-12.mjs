#!/usr/bin/env node
/**
 * Transparencia 4.8.2 (Informes Legales) — pedido de la Oficina Asesora de Control Interno (29-dic-2026):
 * ocho informes en la sección 2026: austeridad (4.º trimestre 2025 a 3.er trimestre 2026), PQRSDF (II semestre 2025 y
 * I semestre 2026), riesgos de corrupción 2026 y gestión institucional 2025.
 * Solo añade. Los PDF van antes en public/documentos/transparencia/ del servidor. Es repetible.
 *
 *   STRAPI_URL=http://127.0.0.1:1337 STRAPI_PASSWORD=… node scripts/informes-control-interno-2026-12.mjs --seco
 */
const BASE = process.env.STRAPI_URL || 'http://127.0.0.1:1337';
const EMAIL = process.env.STRAPI_EMAIL || 'admin@itrc.local';
const PASSWORD = process.env.STRAPI_PASSWORD || '';
const SECO = process.argv.includes('--seco');
if (!PASSWORD) { console.error('Falta STRAPI_PASSWORD'); process.exit(1); }

const RUTA = '/documentos/transparencia/';
const NUEVOS = { // categoría → [nombre, archivo]
  'Informes de Austeridad': [
    ['4to Trimestre 2025', 'Informe-Austeridad-4to-Trim-2025.pdf'],
    ['1er Trimestre 2026', 'Informe-Austeridad-1er-Trim-2026.pdf'],
    ['2do Trimestre 2026', 'Informe-Austeridad-2do-Trim-2026.pdf'],
    ['3er Trimestre 2026', 'Informe-Austeridad-3er-Trim-2026.pdf'],
  ],
  PQRSDF: [
    ['II Semestre 2025', 'Informe_PQRSDF_2Sem2025.pdf'],
    ['I Semestre 2026', 'Informe_PQRSDF_1Sem2026.pdf'],
  ],
  'Riesgos de Corrupción': [['Evaluación Riesgos de Corrupción 2026', 'Evaluacion-Riesgos-Corrupcion-2026.pdf']],
  'Gestión Institucional': [['Evaluación Gestión Institucional 2025', 'Evaluacion-Gestion-Institucional-2025.pdf']],
};

const j = async (r) => { if (!r.ok) throw new Error(`${r.status} ${r.url} ${(await r.text()).slice(0, 300)}`); return r.json(); };
const token = (await j(await fetch(`${BASE}/admin/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: EMAIL, password: PASSWORD }) }))).data.token;
const H = { Authorization: `Bearer ${token}` };
const CM = `${BASE}/content-manager/single-types/api::transparencia-informes-legales.transparencia-informes-legales`;
const sinIds = (o) => Array.isArray(o) ? o.map(sinIds)
  : o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).filter(([k]) => k !== 'id').map(([k, v]) => [k, sinIds(v)])) : o;

const doc = (await j(await fetch(CM, { headers: H }))).data;
if (doc.status !== 'published') throw new Error(`Hay un borrador sin publicar (${doc.status}); revisarlo antes`);
const seccion = doc.secciones.find((s) => s.titulo === '2026');
if (!seccion) throw new Error('No encuentro la sección 2026');
let n = 0;
for (const [cat, items] of Object.entries(NUEVOS)) {
  let grupo = seccion.docs.find((g) => g.cat === cat);
  if (!grupo) seccion.docs.push(grupo = { cat, items: [] });
  for (const [nombre, archivo] of items) {
    if (grupo.items.some((i) => i.u === RUTA + archivo)) { console.log(`· ya está: ${cat} / ${nombre}`); continue; }
    console.log(`+ ${cat} / ${nombre} → ${RUTA}${archivo}`); grupo.items.push({ n: nombre, u: RUTA + archivo }); n++;
  }
}
if (!n || SECO) { console.log(n ? '(en seco: no se guardó nada)' : 'Nada que cambiar.'); process.exit(0); }
const cuerpo = sinIds(Object.fromEntries(Object.entries(doc).filter(([k]) => !['documentId', 'createdAt', 'updatedAt', 'publishedAt', 'createdBy', 'updatedBy', 'locale', 'localizations', 'status'].includes(k))));
await j(await fetch(CM, { method: 'PUT', headers: { ...H, 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) }));
await j(await fetch(`${CM}/actions/publish`, { method: 'POST', headers: H }));
console.log(`✓ guardado y publicado (${n})`);
process.exit(0);
