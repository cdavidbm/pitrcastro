#!/usr/bin/env node
/**
 * Notificaciones y Traslados — pedido de Miguel David Sanabria, Subdirección de Instrucción Disciplinaria
 * (23-dic-2026; el correo dice «traslado 080», pero el formato y el PDF son el 082): Traslado 082 de 2026; y el
 * Traslado 080 (Laura Camila Olarte, 18-dic, reenviado por Martha Perea ese día y pasado por alto: se publicó el
 * 23-dic, último día de su término). Entradas nuevas con su PDF (protegido, como llega, igual que los anteriores).
 * Comprueba por categoría + expediente + fecha del auto antes de crear (079 y 104 comparten expediente y auto);
 * publica solo el documentId recién creado.
 *
 *   STRAPI_URL=http://127.0.0.1:1337 STRAPI_PASSWORD=… PDF_DIR=/ruta/con/los/pdf \
 *     node scripts/notificaciones-2026-12-23.mjs --seco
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
const T = { categoria: 'traslado', tipoNotificacion: 'TRASLADO' };
const NUEVAS = [
  { ...T, nombre: 'TRASLADO 080-2026.pdf', origen: 'traslado-080/TRASLADO 080_protected.pdf', expediente: '1704-00-2025-154', tipoAuto: 'CORRE TRASLADO DE INFORME CONTABLE', fechaAuto: '14/12/2026', desde: '21/12/2026', hasta: '23/12/2026' },
  { ...T, nombre: 'TRASLADO 082-2026.pdf', origen: 'traslado-082/Traslado 082-2026_protected.pdf', expediente: '1704-00-2024-200', tipoAuto: 'ALEGATOS PREVIOS', fechaAuto: '20/11/2026', desde: '23/12/2026', hasta: '07/01/2027' },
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
