#!/usr/bin/env node
/**
 * Contratación (Transparencia 3.2) — pedidos de Martha Lucía Gómez, Proceso de Contratación (21-dic-2026):
 *   1. Relación de contratos suscritos a octubre y noviembre de 2026 (vigencia 2026).
 *   2. Mínimas cuantías nuevas: ITRC-CMC-006-2026 e ITRC-CMC-007-2026, con su invitación pública (PDF a la
 *      mediateca, como las de CMC-005-2026) y su vista pública en SECOP.
 *   3. En «Otros documentos» de CMC-007-2026: Res. 574, que declara desierto el Lote 2.
 * Solo añade; no modifica ninguna otra fila. Los archivos deben estar en public/documentos/transparencia/
 * (copia local y árbol de trabajo del servidor). Es repetible.
 *
 *   STRAPI_URL=http://127.0.0.1:1337 STRAPI_PASSWORD=… node scripts/contratacion-2026-12.mjs --seco
 *
 * Después hay que recompilar el sitio.
 */
import fs from 'node:fs';
import path from 'node:path';

const BASE = process.env.STRAPI_URL || 'http://127.0.0.1:1337';
const EMAIL = process.env.STRAPI_EMAIL || 'admin@itrc.local';
const PASSWORD = process.env.STRAPI_PASSWORD || '';
const SECO = process.argv.includes('--seco');
if (!PASSWORD) { console.error('Falta STRAPI_PASSWORD'); process.exit(1); }

const UID = 'api::transparencia-contratacion-contratacion-suscrita.transparencia-contratacion-contratacion-suscrita';
const DOCS = new URL('../../public/documentos/transparencia/', import.meta.url).pathname;
const RUTA = '/documentos/transparencia/';

const CONTRATOS = [ // de más reciente a más antiguo: van arriba de la lista
  ['Noviembre', 'Contratos-suscritos-a-30-de-noviembre-de-2026.xlsx'],
  ['Octubre', 'Contratos-suscritos-a-31-de-octubre-de-2026.xlsx'],
];
const CATEGORIA = /Mínima Cuantía/i;
const NUEVOS = [ // más reciente primero
  { label: 'ITRC-CMC-007-2026', aviso: '20261113-Invitacion-Publica-ITRC-CMC-007-2026.pdf', secop: 'CO1.NTC.11228420' },
  { label: 'ITRC-CMC-006-2026', aviso: '20261113-Invitacion-Publica-ITRC-CMC-006-2026.pdf', secop: 'CO1.NTC.11228506' },
];
const ADJUDICACION = [ // «Otros documentos» de un proceso (aquí, uno nuevo de esta misma tanda)
  { proceso: 'ITRC-CMC-007-2026', archivo: 'Res.-574-Por-la-cual-se-declara-desierto-el-Lote-2-del-proceso-ITRC-CMC-007-2026.pdf', label: 'Res. 574 - Por la cual se declara desierto el Lote 2 del proceso de selección de mínima cuantía ITRC-CMC-007-2026' },
];

const sinIds = (o) => Array.isArray(o) ? o.map(sinIds)
  : o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).filter(([k]) => k !== 'id').map(([k, v]) => [k, sinIds(v)])) : o;
const j = async (r) => { if (!r.ok) throw new Error(`${r.status} ${r.url} ${(await r.text()).slice(0, 300)}`); return r.json(); };
const token = (await j(await fetch(`${BASE}/admin/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: EMAIL, password: PASSWORD }) }))).data.token;
const H = { Authorization: `Bearer ${token}` };
const CM = `${BASE}/content-manager/single-types/${UID}`;

for (const f of [...CONTRATOS.map((c) => c[1]), ...NUEVOS.map((n) => n.aviso), ...ADJUDICACION.map((a) => a.archivo)])
  if (!fs.existsSync(DOCS + f)) { console.error(`Falta el archivo ${f} en public/documentos/transparencia/`); process.exit(1); }

const doc = (await j(await fetch(CM, { headers: H }))).data;
let cambios = 0;

// ── 1. Contratos suscritos 2026 ─────────────────────────────────────────────────────────
console.log('1. Contratos suscritos 2026');
const vig = doc.contratacionSuscrita.find((v) => String(v.anio) === '2026');
if (!vig) throw new Error('No encuentro la vigencia 2026');
const nuevosContratos = [];
for (const [mes, archivo] of CONTRATOS) {
  const periodo = `Relación de contratos suscritos a ${mes} de 2026`;
  if (vig.contratos.some((c) => c.periodo === periodo || c.url === RUTA + archivo)) { console.log(`   · ya está: ${periodo}`); continue; }
  console.log(`   + ${periodo}`); nuevosContratos.push({ periodo, url: RUTA + archivo }); cambios++;
}
vig.contratos = [...nuevosContratos, ...vig.contratos];

// ── 2. Mínimas cuantías nuevas (invitación en la mediateca) ──────────────────────────────
console.log('\n2. Mínimas cuantías nuevas');
const sel = doc.convocatorias.find((c) => CATEGORIA.test(c.categoria));
if (!sel) throw new Error('No encuentro la categoría Contrataciones Mínima Cuantía');
async function subir(archivo) {
  const ya = await j(await fetch(`${BASE}/upload/files?filters[name][$eq]=${encodeURIComponent(archivo)}`, { headers: H }));
  const hallado = (ya.results ?? ya.data ?? [])[0];
  if (hallado) return hallado.id;
  if (SECO) return -1;
  const fd = new FormData();
  fd.append('files', new Blob([fs.readFileSync(DOCS + archivo)], { type: 'application/pdf' }), archivo);
  fd.append('fileInfo', JSON.stringify({ name: archivo }));
  return (await j(await fetch(`${BASE}/upload`, { method: 'POST', headers: H, body: fd })))[0].id;
}
const nuevosProcesos = [];
for (const n of NUEVOS) {
  if (sel.procesos.some((p) => p.label === n.label)) { console.log(`   · ya está: ${n.label}`); continue; }
  console.log(`   + ${n.label} · SECOP ${n.secop} · aviso ${n.aviso}`);
  nuevosProcesos.push({ label: n.label, anio: '2026', pdfUrl: await subir(n.aviso), secopRef: n.secop, otros: [] }); cambios++;
}

// ── 3. Resoluciones de adjudicación ───────────────────────────────────────────────────────
console.log('\n3. Otros documentos');
for (const a of ADJUDICACION) {
  const p = [...nuevosProcesos, ...sel.procesos].find((x) => x.label === a.proceso);
  if (!p) { console.log(`   ✗ no encuentro ${a.proceso}`); continue; }
  const otros = Array.isArray(p.otros) ? p.otros : [];
  if (otros.some((o) => o.url === RUTA + a.archivo)) { console.log(`   · ya está en ${a.proceso}`); continue; }
  console.log(`   + ${a.proceso}: «${a.label}»`); p.otros = [...otros, { url: RUTA + a.archivo, label: a.label }]; cambios++;
}

if (!cambios) { console.log('\nNada que cambiar (ya está hecho).'); process.exit(0); }
console.log(`\n${cambios} cambios.`);
if (SECO) { console.log('(en seco: no se guardó nada)'); process.exit(0); }

// Se envían los procesos existentes tal cual (el medio por su id) y los nuevos arriba.
const aId = (p) => ({ ...p, pdfUrl: p.pdfUrl && typeof p.pdfUrl === 'object' ? p.pdfUrl.id : p.pdfUrl ?? null });
sel.procesos = [...nuevosProcesos, ...sel.procesos].map(aId);
for (const c of doc.convocatorias) if (c !== sel) c.procesos = c.procesos.map(aId);
const cuerpo = sinIds({ title: doc.title, description: doc.description, icon: doc.icon, intro: doc.intro, secopI: doc.secopI, secopII: doc.secopII,
  convocatorias: doc.convocatorias, contratacionSuscrita: doc.contratacionSuscrita });
await j(await fetch(CM, { method: 'PUT', headers: { ...H, 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) }));
await j(await fetch(`${CM}/actions/publish`, { method: 'POST', headers: H }));
const d2 = (await j(await fetch(CM, { headers: H }))).data;
const s2 = d2.convocatorias.find((c) => CATEGORIA.test(c.categoria));
console.log(`✓ guardado y publicado. Mínimas cuantías: ${s2.procesos.length}; contratos 2026: ${d2.contratacionSuscrita.find((v) => String(v.anio) === '2026').contratos.length}. Falta recompilar el sitio.`);
process.exit(0);
