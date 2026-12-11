#!/usr/bin/env node
/**
 * Transparencia 3.3 «Publicación de la ejecución de contratos» — pedido de Martha Lucía Gómez,
 * Proceso de Contratación (9-dic-2026): 25 documentos más en la Vigencia 2026 — Informes Finales
 * de Supervisión ITRC-CPS-004…062-2026 y Actas de Liquidación 027 y 074. El 022 y el 033 de
 * la misma solicitud ya estaban publicados (idénticos). La vigencia queda en orden numérico.
 * Solo añade; las demás vigencias se reenvían tal cual. Los PDF deben estar en
 * public/documentos/transparencia/ (copia local y árbol de trabajo del servidor). Es repetible.
 *
 *   STRAPI_URL=http://127.0.0.1:1337 STRAPI_PASSWORD=… node scripts/ejecucion-contratos-2026-12-09.mjs --seco
 */
const BASE = process.env.STRAPI_URL || 'http://127.0.0.1:1337';
const EMAIL = process.env.STRAPI_EMAIL || 'admin@itrc.local';
const PASSWORD = process.env.STRAPI_PASSWORD || '';
const SECO = process.argv.includes('--seco');
if (!PASSWORD) { console.error('Falta STRAPI_PASSWORD'); process.exit(1); }

const UID = 'api::transparencia-contratacion-ejecucion-contratos.transparencia-contratacion-ejecucion-contratos';
const R = '/documentos/transparencia/';
const ANIO = '2026';
const NUEVOS = [ // en orden numérico
  { numero: '4', titulo: 'Informe Final de Supervisión ITRC-CPS-004-2026', url: `${R}4.-Informe-Final-de-Supervision-ITRC-CPS-004-2026.pdf` },
  { numero: '5', titulo: 'Informe Final de Supervisión ITRC-CPS-005-2026', url: `${R}5.-Informe-Final-de-Supervision-ITRC-CPS-005-2026.pdf` },
  { numero: '8', titulo: 'Informe Final de Supervisión ITRC-CPS-008-2026', url: `${R}8.-Informe-Final-de-Supervision-ITRC-CPS-008-2026.pdf` },
  { numero: '17', titulo: 'Informe Final de Supervisión ITRC-CPS-017-2026', url: `${R}17.-Informe-Final-de-Supervision-ITRC-CPS-017-2026.pdf` },
  { numero: '18', titulo: 'Informe Final de Supervisión ITRC-CPS-018-2026', url: `${R}18.-Informe-Final-de-Supervision-ITRC-CPS-018-2026.pdf` },
  { numero: '20', titulo: 'Informe Final de Supervisión ITRC-CPS-020-2026', url: `${R}20.-Informe-Final-de-Supervision-ITRC-CPS-020-2026.pdf` },
  { numero: '23', titulo: 'Informe Final de Supervisión ITRC-CPS-023-2026', url: `${R}23.-Informe-Final-de-Supervision-ITRC-CPS-023-2026.pdf` },
  { numero: '26', titulo: 'Informe Final de Supervisión ITRC-CPS-026-2026', url: `${R}26.-Informe-Final-de-Supervision-ITRC-CPS-026-2026.pdf` },
  { numero: '27', titulo: 'Acta de Liquidación ITRC-CPS-027-2026', url: `${R}27.-Acta-de-Liquidacion-ITRC-CPS-027-2026.pdf` },
  { numero: '28', titulo: 'Informe Final de Supervisión ITRC-CPS-028-2026', url: `${R}28.-Informe-Final-de-Supervision-ITRC-CPS-028-2026.pdf` },
  { numero: '29', titulo: 'Informe Final de Supervisión ITRC-CPS-029-2026', url: `${R}29.-Informe-Final-de-Supervision-ITRC-CPS-029-2026.pdf` },
  { numero: '30', titulo: 'Informe Final de Supervisión ITRC-CPS-030-2026', url: `${R}30.-Informe-Final-de-Supervision-ITRC-CPS-030-2026.pdf` },
  { numero: '31', titulo: 'Informe Final de Supervisión ITRC-CPS-031-2026', url: `${R}31.-Informe-Final-de-Supervision-ITRC-CPS-031-2026.pdf` },
  { numero: '34', titulo: 'Informe Final de Supervisión ITRC-CPS-034-2026', url: `${R}34.-Informe-Final-de-Supervision-ITRC-CPS-034-2026.pdf` },
  { numero: '35', titulo: 'Informe Final de Supervisión ITRC-CPS-035-2026', url: `${R}35.-Informe-Final-de-Supervision-ITRC-CPS-035-2026.pdf` },
  { numero: '37', titulo: 'Informe Final de Supervisión ITRC-CPS-037-2026', url: `${R}37.-Informe-Final-de-Supervision-ITRC-CPS-037-2026.pdf` },
  { numero: '39', titulo: 'Informe Final de Supervisión ITRC-CPS-039-2026', url: `${R}39.-Informe-Final-de-Supervision-ITRC-CPS-039-2026.pdf` },
  { numero: '44', titulo: 'Informe Final de Supervisión ITRC-CPS-044-2026', url: `${R}44.-Informe-Final-de-Supervision-ITRC-CPS-044-2026.pdf` },
  { numero: '47', titulo: 'Informe Final de Supervisión ITRC-CPS-047-2026', url: `${R}47.-Informe-Final-de-Supervision-ITRC-CPS-047-2026.pdf` },
  { numero: '56', titulo: 'Informe Final de Supervisión ITRC-CPS-056-2026', url: `${R}56.-Informe-Final-de-Supervision-ITRC-CPS-056-2026.pdf` },
  { numero: '57', titulo: 'Informe Final de Supervisión ITRC-CPS-057-2026', url: `${R}57.-Informe-Final-de-Supervision-ITRC-CPS-057-2026.pdf` },
  { numero: '60', titulo: 'Informe Final de Supervisión ITRC-CPS-060-2026', url: `${R}60.-Informe-Final-de-Supervision-ITRC-CPS-060-2026.pdf` },
  { numero: '61', titulo: 'Informe Final de Supervisión ITRC-CPS-061-2026', url: `${R}61.-Informe-Final-de-Supervision-ITRC-CPS-061-2026.pdf` },
  { numero: '62', titulo: 'Informe Final de Supervisión ITRC-CPS-062-2026', url: `${R}62.-Informe-Final-de-Supervision-ITRC-CPS-062-2026.pdf` },
  { numero: '74', titulo: 'Acta de Liquidación ITRC-CPS-074-2026', url: `${R}74.-Acta-de-Liquidacion-ITRC-CPS-074-2026.pdf` },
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
v26.documentos.sort((a, b) => Number(a.numero) - Number(b.numero)); // estable: conserva el orden dentro de un mismo número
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
