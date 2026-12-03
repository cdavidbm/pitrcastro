#!/usr/bin/env node
/**
 * Contratación (Transparencia 3.2) — pedido de Martha Lucía Gómez, Proceso de Contratación (3-dic-2026,
 * «Favor publicar en Transparencia en procesos públicos de selección»): resoluciones de apertura y de
 * adjudicación de las Selecciones Abreviadas ITRC-SASI-005-2026 e ITRC-SASI-006-2026, en «Otros documentos»
 * de cada proceso (como las de SASI-003 y SASI-004 en noviembre). Solo añade. Los PDF deben estar en
 * public/documentos/transparencia/ (copia local y árbol de trabajo del servidor). Es repetible.
 *
 *   STRAPI_URL=http://127.0.0.1:1337 STRAPI_PASSWORD=… node scripts/sasi-resoluciones-2026-12.mjs --seco
 */
const BASE = process.env.STRAPI_URL || 'http://127.0.0.1:1337';
const EMAIL = process.env.STRAPI_EMAIL || 'admin@itrc.local';
const PASSWORD = process.env.STRAPI_PASSWORD || '';
const SECO = process.argv.includes('--seco');
if (!PASSWORD) { console.error('Falta STRAPI_PASSWORD'); process.exit(1); }

const UID = 'api::transparencia-contratacion-contratacion-suscrita.transparencia-contratacion-contratacion-suscrita';
const RUTA = '/documentos/transparencia/';
const RESOLUCIONES = [ // en orden cronológico dentro de cada proceso
  { proceso: 'ITRC-SASI-005-2026', archivo: 'Res.-510-Por-medio-de-la-cual-se-da-apertura-al-Proceso-ITRC-SASI-005-2026.pdf', label: 'Res. 510 - Por medio de la cual se da apertura al Proceso ITRC-SASI-005-2026' },
  { proceso: 'ITRC-SASI-005-2026', archivo: 'Res.-561-Por-medio-de-la-cual-se-adjudica-el-Proceso-ITRC-SASI-005-2026.pdf', label: 'Res. 561 - Por medio de la cual se adjudica el Proceso ITRC-SASI-005-2026' },
  { proceso: 'ITRC-SASI-006-2026', archivo: 'Res.-516-Por-medio-de-la-cual-se-da-apertura-al-Proceso-ITRC-SASI-006-2026.pdf', label: 'Res. 516 - Por medio de la cual se da apertura al Proceso ITRC-SASI-006-2026' },
  { proceso: 'ITRC-SASI-006-2026', archivo: 'Res.-565-Por-medio-de-la-cual-se-adjudica-el-Proceso-ITRC-SASI-006-2026.pdf', label: 'Res. 565 - Por medio de la cual se adjudica el Proceso ITRC-SASI-006-2026' },
];

const sinIds = (o) => Array.isArray(o) ? o.map(sinIds)
  : o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).filter(([k]) => k !== 'id').map(([k, v]) => [k, sinIds(v)])) : o;
const j = async (r) => { if (!r.ok) throw new Error(`${r.status} ${r.url} ${(await r.text()).slice(0, 300)}`); return r.json(); };
const token = (await j(await fetch(`${BASE}/admin/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: EMAIL, password: PASSWORD }) }))).data.token;
const H = { Authorization: `Bearer ${token}` };
const CM = `${BASE}/content-manager/single-types/${UID}`;

const doc = (await j(await fetch(CM, { headers: H }))).data;
const sel = doc.convocatorias.find((c) => /Selecciones Abreviadas/i.test(c.categoria));
if (!sel) throw new Error('No encuentro la categoría Selecciones Abreviadas');
let cambios = 0;
for (const r of RESOLUCIONES) {
  const p = sel.procesos.find((x) => x.label === r.proceso);
  if (!p) throw new Error(`No encuentro ${r.proceso}`);
  const otros = Array.isArray(p.otros) ? p.otros : [];
  if (otros.some((o) => o.url === RUTA + r.archivo)) { console.log(`· ya está en ${r.proceso}: ${r.label}`); continue; }
  console.log(`+ ${r.proceso}: «${r.label}»`); p.otros = [...otros, { url: RUTA + r.archivo, label: r.label }]; cambios++;
}
if (!cambios) { console.log('Nada que cambiar.'); process.exit(0); }
if (SECO) { console.log('(en seco: no se guardó nada)'); process.exit(0); }

const aId = (p) => ({ ...p, pdfUrl: p.pdfUrl && typeof p.pdfUrl === 'object' ? p.pdfUrl.id : p.pdfUrl ?? null });
for (const c of doc.convocatorias) c.procesos = c.procesos.map(aId);
const cuerpo = sinIds({ title: doc.title, description: doc.description, icon: doc.icon, intro: doc.intro, secopI: doc.secopI, secopII: doc.secopII,
  convocatorias: doc.convocatorias, contratacionSuscrita: doc.contratacionSuscrita });
await j(await fetch(CM, { method: 'PUT', headers: { ...H, 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) }));
await j(await fetch(`${CM}/actions/publish`, { method: 'POST', headers: H }));
const d2 = (await j(await fetch(CM, { headers: H }))).data;
const s2 = d2.convocatorias.find((c) => /Selecciones Abreviadas/i.test(c.categoria));
for (const n of ['ITRC-SASI-005-2026', 'ITRC-SASI-006-2026']) { const p = s2.procesos.find((x) => x.label === n); console.log(`✓ ${n}: aviso ${p.pdfUrl ? 'ok' : 'FALTA'} · otros ${p.otros?.length ?? 0}`); }
console.log(`  convocatorias ${d2.convocatorias.length} (antes ${doc.convocatorias.length}) · procesos en Selecciones ${s2.procesos.length} (antes ${sel.procesos.length})`);
process.exit(0);
