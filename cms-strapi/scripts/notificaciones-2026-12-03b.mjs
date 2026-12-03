#!/usr/bin/env node
/**
 * Notificaciones y Traslados — pedidos de Miguel David Sanabria, Subdirección de Instrucción
 * Disciplinaria (3-dic-2026, tarde): Traslados 074, 075 y 076 de 2026, entradas nuevas con su PDF.
 * Comprueba por expediente + fecha del auto antes de crear; publica solo el documentId recién creado.
 *
 *   STRAPI_URL=http://127.0.0.1:1337 STRAPI_PASSWORD=… PDF_DIR=/ruta/con/los/pdf \
 *     node scripts/notificaciones-2026-12-03b.mjs --seco
 */
import fs from 'node:fs';
import path from 'node:path';

const BASE = process.env.STRAPI_URL || 'http://127.0.0.1:1337';
const EMAIL = process.env.STRAPI_EMAIL || 'admin@itrc.local';
const PASSWORD = process.env.STRAPI_PASSWORD || '';
const DIR = process.env.PDF_DIR || '';
const SECO = process.argv.includes('--seco');
if (!PASSWORD) { console.error('Falta STRAPI_PASSWORD'); process.exit(1); }

const COMUN = { categoria: 'traslado', tipoNotificacion: 'TRASLADO', dependencia: 'SUBDIRECCION DE INSTRUCCION DISCIPLINARIA', vigencia: 2026 };
const NUEVAS = [
  { nombre: 'TRASLADO 074-2026.pdf', origen: '1/TRASLADO 074-2026_protected (1).pdf', expediente: '1704-00-2025-329', tipoAuto: 'INFORME PATRIMONIAL', fechaAuto: '15/10/2026', desde: '22/10/2026', hasta: '26/10/2026' },
  { nombre: 'TRASLADO 075-2026.pdf', origen: '2/TRASLADO 075-2026 f_protected (1).pdf', expediente: '1704-00-2025-030', tipoAuto: 'CIERRE DE LA INVESTIGACION', fechaAuto: '16/10/2026', desde: '23/10/2026', hasta: '06/11/2026' },
  { nombre: 'TRASLADO 076-2026.pdf', origen: '3/TRASLADO 076-2026 f_protected.pdf', expediente: '1704-00-2025-309', tipoAuto: 'CIERRE DE LA INVESTIGACION', fechaAuto: '16/10/2026', desde: '23/10/2026', hasta: '06/11/2026' },
];

const j = async (r) => { if (!r.ok) throw new Error(`${r.status} ${r.url} ${(await r.text()).slice(0, 300)}`); return r.json(); };
const token = (await j(await fetch(`${BASE}/admin/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: EMAIL, password: PASSWORD }) }))).data.token;
const H = { Authorization: `Bearer ${token}` };
const HJ = { ...H, 'Content-Type': 'application/json' };
const CM = `${BASE}/content-manager/collection-types/api::notificacion.notificacion`;

for (const n of NUEVAS) {
  const { nombre, origen, ...datos } = n;
  const filtro = `filters[expediente][$eq]=${encodeURIComponent(datos.expediente)}&filters[fechaAuto][$eq]=${encodeURIComponent(datos.fechaAuto)}&pageSize=50`;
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
