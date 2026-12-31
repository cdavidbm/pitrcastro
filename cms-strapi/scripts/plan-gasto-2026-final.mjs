#!/usr/bin/env node
/**
 * Transparencia 4.1: Plan de Gasto Público 2026, versión final (Oficina Asesora de Planeación, 30-dic-2026).
 * El PDF debe estar antes en public/documentos/transparencia/ del servidor. Es repetible.
 *
 *   STRAPI_URL=http://127.0.0.1:1337 STRAPI_PASSWORD=… node scripts/plan-gasto-2026-final.mjs --seco
 */
import { writeFileSync } from 'node:fs';
const BASE = process.env.STRAPI_URL || 'http://127.0.0.1:1337';
const EMAIL = process.env.STRAPI_EMAIL || 'admin@itrc.local';
const PASSWORD = process.env.STRAPI_PASSWORD || '';
const SECO = process.argv.includes('--seco');
if (!PASSWORD) { console.error('Falta STRAPI_PASSWORD'); process.exit(1); }

const ANTES = 'uploads/Plan_de_Gasto_2026_adicion_3_200_1_1157bf0b3a.pdf';
const AHORA = '/documentos/transparencia/Plan-de-Gasto-2026-final.pdf';
const CM = `${BASE}/content-manager/single-types/api::transparencia.transparencia`;

const j = async (r) => { if (!r.ok) throw new Error(`${r.status} ${r.url} ${(await r.text()).slice(0, 300)}`); return r.json(); };
const token = (await j(await fetch(`${BASE}/admin/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: EMAIL, password: PASSWORD }) }))).data.token;
const H = { Authorization: `Bearer ${token}` };
const sinIds = (o) => Array.isArray(o) ? o.map(sinIds)
  : o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).filter(([k]) => k !== 'id').map(([k, v]) => [k, sinIds(v)])) : o;

const doc = (await j(await fetch(CM, { headers: H }))).data;
if (process.env.RESPALDO) writeFileSync(process.env.RESPALDO, JSON.stringify(doc, null, 1), { flag: 'wx' });
const item = doc.secciones.flatMap((s) => s.items ?? []).filter((i) => i.num === '4.1');
if (item.length !== 1) throw new Error(`numerales 4.1 encontrados: ${item.length}`);
if (item[0].url === AHORA) { console.log('· ya está'); process.exit(0); }
if (item[0].url !== ANTES) throw new Error(`el 4.1 cambió y no se toca: ${item[0].url}`);
console.log(`+ 4.1 «${item[0].texto}» (${item[0].tipo}, estado ${doc.status}): ${ANTES} → ${AHORA}`);
if (SECO) { console.log('(en seco: no se guardó nada)'); process.exit(0); }
item[0].url = AHORA;
const cuerpo = sinIds(Object.fromEntries(Object.entries(doc).filter(([k]) => !['documentId', 'createdAt', 'updatedAt', 'publishedAt', 'createdBy', 'updatedBy', 'locale', 'localizations', 'status'].includes(k))));
await j(await fetch(CM, { method: 'PUT', headers: { ...H, 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) }));
await j(await fetch(`${CM}/actions/publish`, { method: 'POST', headers: H }));
console.log('✓ guardado y publicado');
