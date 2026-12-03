#!/usr/bin/env node
/**
 * Transparencia 3.3 «Publicación de la ejecución de contratos» — pedido de Martha Lucía Gómez,
 * Proceso de Contratación (3-dic-2026): se abre la Vigencia 2026 (arriba de la 2025) con
 *   22. Informe Final de Supervisión y Acta de Liquidación ITRC-CPS-022-2026
 *   33. Acta de Liquidación e Informe de Supervisión ITRC-CPS-033-2026
 * Solo añade; las demás vigencias se reenvían tal cual. Los PDF deben estar en
 * public/documentos/transparencia/ (copia local y árbol de trabajo del servidor). Es repetible.
 *
 *   STRAPI_URL=http://127.0.0.1:1337 STRAPI_PASSWORD=… node scripts/ejecucion-contratos-2026-12.mjs --seco
 */
const BASE = process.env.STRAPI_URL || 'http://127.0.0.1:1337';
const EMAIL = process.env.STRAPI_EMAIL || 'admin@itrc.local';
const PASSWORD = process.env.STRAPI_PASSWORD || '';
const SECO = process.argv.includes('--seco');
if (!PASSWORD) { console.error('Falta STRAPI_PASSWORD'); process.exit(1); }

const UID = 'api::transparencia-contratacion-ejecucion-contratos.transparencia-contratacion-ejecucion-contratos';
const R = '/documentos/transparencia/';
const ANIO = '2026';
const NUEVOS = [ // en el orden de la solicitud
  { numero: '22', titulo: 'Informe Final de Supervisión ITRC-CPS-022-2026', url: `${R}22.-Informe-Final-de-Supervision-ITRC-CPS-022-2026.pdf` },
  { numero: '22', titulo: 'Acta de Liquidación ITRC-CPS-022-2026', url: `${R}22.-Acta-de-Liquidacion-ITRC-CPS-022-2026.pdf` },
  { numero: '33', titulo: 'Acta de Liquidación ITRC-CPS-033-2026', url: `${R}33.-Acta-de-Liquidacion-ITRC-CPS-033-2026.pdf` },
  { numero: '33', titulo: 'Informe de Supervisión ITRC-CPS-033-2026', url: `${R}33.-Informe-de-Supervision-ITRC-CPS-033-2026.pdf` },
];

const j = async (r) => { if (!r.ok) throw new Error(`${r.status} ${r.url} ${(await r.text()).slice(0, 300)}`); return r.json(); };
const token = (await j(await fetch(`${BASE}/admin/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: EMAIL, password: PASSWORD }) }))).data.token;
const H = { Authorization: `Bearer ${token}` };
const CM = `${BASE}/content-manager/single-types/${UID}`;

const d = (await j(await fetch(CM, { headers: H }))).data;
const limpia = (v) => ({ anio: v.anio, documentos: v.documentos.map(({ id, ...x }) => x) });
let vigencias = d.vigencias.map(limpia);
let v26 = vigencias.find((v) => v.anio === ANIO);
if (!v26) { v26 = { anio: ANIO, documentos: [] }; vigencias = [v26, ...vigencias]; console.log('+ Vigencia 2026 (nueva, arriba)'); }
let cambios = vigencias.length !== d.vigencias.length ? 1 : 0;
for (const n of NUEVOS) {
  if (v26.documentos.some((x) => x.url === n.url)) { console.log(`· ya está: ${n.titulo}`); continue; }
  v26.documentos.push(n); cambios++; console.log(`+ ${n.numero} · ${n.titulo}`);
}
const total = (vs) => vs.reduce((a, v) => a + v.documentos.length, 0);
console.log(`Documentos: ${total(d.vigencias)} → ${total(vigencias)}`);
if (!cambios) { console.log('Nada que cambiar.'); process.exit(0); }
if (SECO) { console.log('(en seco: no se guardó nada)'); process.exit(0); }

const enlacesExternos = (d.enlacesExternos ?? []).map(({ id, ...e }) => e);
await j(await fetch(CM, { method: 'PUT', headers: { ...H, 'Content-Type': 'application/json' }, body: JSON.stringify({ title: d.title, description: d.description, icon: d.icon, intro: d.intro, vigencias, enlacesExternos }) }));
await j(await fetch(`${CM}/actions/publish`, { method: 'POST', headers: H }));
const ok = (await j(await fetch(CM, { headers: H }))).data;
console.log(`✓ publicado · ${ok.vigencias.map((v) => `${v.anio}:${v.documentos.length}`).join(' ')} · externos ${ok.enlacesExternos?.length ?? 0} (antes ${d.enlacesExternos?.length ?? 0})`);
process.exit(0);
