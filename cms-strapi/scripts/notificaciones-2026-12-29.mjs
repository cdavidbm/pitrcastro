#!/usr/bin/env node
/**
 * Notificaciones y Traslados — pedidos de la Subdirección de Instrucción Disciplinaria (29-dic-2026):
 * Estado 106 y Edicto 031 de 2026, entradas nuevas con su PDF (protegido, como llega, igual que los anteriores).
 * Comprueba por categoría + expediente + fecha del auto antes de crear; publica solo el documentId recién creado.
 *
 *   STRAPI_URL=http://127.0.0.1:1337 STRAPI_PASSWORD=… PDF_DIR=/ruta/con/los/pdf \
 *     node scripts/notificaciones-2026-12-29.mjs --seco
 */
import fs from 'node:fs';
import path from 'node:path';

const BASE = process.env.STRAPI_URL || 'http://127.0.0.1:1337';
const EMAIL = process.env.STRAPI_EMAIL || 'admin@itrc.local';
const PASSWORD = process.env.STRAPI_PASSWORD || '';
const DIR = process.env.PDF_DIR || '';
const SECO = process.argv.includes('--seco');
if (!PASSWORD) { console.error('Falta STRAPI_PASSWORD'); process.exit(1); }

const COMUN = { dependencia: 'SUBDIRECCION DE INSTRUCCION DISCIPLINARIA', vigencia: 2026 };
const NUEVAS = [
  { categoria: 'estado', tipoNotificacion: 'ESTADO', nombre: 'ESTADO 106-2026.pdf', origen: 'ESTADO 106-2026_protected.pdf', expediente: '1704-00-2024-310', tipoAuto: 'AUTO DE PRORROGA', fechaAuto: '27/11/2026', desde: '29/12/2026', hasta: '29/12/2026' },
  { categoria: 'edicto', tipoNotificacion: 'EDICTO', nombre: 'EDICTO 031-2026.pdf', origen: 'EDICTO 031-2026_protected.pdf', expediente: '1704-00-2025-188', tipoAuto: 'AUTO APERTURA INVESTIGACION DISCIPLINARIA', fechaAuto: '07/10/2026', desde: '29/12/2026', hasta: '31/12/2026' },
];

const j = async (r) => { if (!r.ok) throw new Error(`${r.status} ${r.url} ${(await r.text()).slice(0, 300)}`); return r.json(); };
const token = (await j(await fetch(`${BASE}/admin/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: EMAIL, password: PASSWORD }) }))).data.token;
const H = { Authorization: `Bearer ${token}` };
const HJ = { ...H, 'Content-Type': 'application/json' };
const CM = `${BASE}/content-manager/collection-types/api::notificacion.notificacion`;

for (const n of NUEVAS) {
  const { nombre, origen, ...datos } = n;
  const filtro = `filters[categoria][$eq]=${datos.categoria}&filters[expediente][$eq]=${encodeURIComponent(datos.expediente)}&filters[fechaAuto][$eq]=${encodeURIComponent(datos.fechaAuto)}&pageSize=50`;
  const ya = (await j(await fetch(`${CM}?${filtro}`, { headers: H }))).results ?? [];
  if (ya.length) { console.log(`· ${nombre}: ya existe (${ya.map((x) => x.documentId).join(', ')})`); continue; }
  console.log(`+ ${nombre.replace('.pdf', '')} · ${datos.expediente} · ${datos.tipoAuto} · auto ${datos.fechaAuto} · ${datos.desde}–${datos.hasta}`);
  if (SECO) continue;
  const ruta = path.join(DIR, origen);
  if (!fs.existsSync(ruta)) { console.error(`Falta ${ruta}`); process.exit(1); }
  const fd = new FormData();
  fd.append('files', new Blob([fs.readFileSync(ruta)], { type: 'application/pdf' }), nombre);
  fd.append('fileInfo', JSON.stringify({ name: nombre }));
  const archivo = (await j(await fetch(`${BASE}/upload`, { method: 'POST', headers: H, body: fd })))[0];
  const creado = (await j(await fetch(CM, { method: 'POST', headers: HJ, body: JSON.stringify({ ...COMUN, ...datos, pdfUrl: archivo.id }) }))).data;
  await j(await fetch(`${CM}/${creado.documentId}/actions/publish`, { method: 'POST', headers: H }));
  const ok = (await j(await fetch(`${CM}/${creado.documentId}`, { headers: H }))).data;
  console.log(`  ✓ publicado ${creado.documentId} · ${ok.categoria} · PDF ${ok.pdfUrl?.url ?? 'FALTA'}`);
}
if (SECO) console.log('(en seco: no se guardó nada)');
process.exit(0);
