#!/usr/bin/env node
/**
 * Notificaciones y Traslados — pedidos de Miguel David Sanabria, Subdirección de Instrucción
 * Disciplinaria (3-dic-2026):
 *   · Edicto 027-2026 (1704-00-2025-079) y Edicto 028-2026 (1704-00-2024-309): ya estaban publicados
 *     desde el 2-sep-2026 con el PDF correcto, pero con categoría «estado» (no salían entre los edictos).
 *     Solo se corrige la categoría a «edicto».
 *   · Estado 103-2026 (1704-00-2023-184, auto de archivo del 16/10/2026): entrada nueva con su PDF.
 * Comprueba por expediente + fecha del auto antes de crear. Es repetible.
 *
 *   STRAPI_URL=http://127.0.0.1:1337 STRAPI_PASSWORD=… ESTADO_103_PDF=/ruta/ESTADO-103-2026.pdf \
 *     node scripts/notificaciones-2026-12-03.mjs --seco
 */
import fs from 'node:fs';

const BASE = process.env.STRAPI_URL || 'http://127.0.0.1:1337';
const EMAIL = process.env.STRAPI_EMAIL || 'admin@itrc.local';
const PASSWORD = process.env.STRAPI_PASSWORD || '';
const PDF = process.env.ESTADO_103_PDF || '';
const SECO = process.argv.includes('--seco');
if (!PASSWORD) { console.error('Falta STRAPI_PASSWORD'); process.exit(1); }

const EDICTOS = [
  { documentId: 'wqciyx5yxum6ua21u9vnodw6', expediente: '1704-00-2025-079', nombre: 'Edicto 027-2026' },
  { documentId: 'likrouqk0bn9k92iskxce65d', expediente: '1704-00-2024-309', nombre: 'Edicto 028-2026' },
];
const ESTADO = {
  categoria: 'estado', tipoNotificacion: 'ESTADO', expediente: '1704-00-2023-184', tipoAuto: 'AUTO DE ARCHIVO',
  dependencia: 'SUBDIRECCION DE INSTRUCCION DISCIPLINARIA', fechaAuto: '16/10/2026', desde: '05/11/2026', hasta: '05/11/2026',
  vigencia: 2026,
};
const NOMBRE_PDF = 'ESTADO 103-2026.pdf';

const j = async (r) => { if (!r.ok) throw new Error(`${r.status} ${r.url} ${(await r.text()).slice(0, 300)}`); return r.json(); };
const token = (await j(await fetch(`${BASE}/admin/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: EMAIL, password: PASSWORD }) }))).data.token;
const H = { Authorization: `Bearer ${token}` };
const HJ = { ...H, 'Content-Type': 'application/json' };
const CM = `${BASE}/content-manager/collection-types/api::notificacion.notificacion`;
const CAMPOS = ['categoria', 'tipoNotificacion', 'expediente', 'tipoAuto', 'dependencia', 'fechaAuto', 'desde', 'hasta', 'vigencia'];

// 1. Edictos con la categoría equivocada
for (const e of EDICTOS) {
  const d = (await j(await fetch(`${CM}/${e.documentId}`, { headers: H }))).data;
  if (d.expediente !== e.expediente) throw new Error(`${e.nombre}: el documento ${e.documentId} no es del expediente ${e.expediente}`);
  if (d.categoria === 'edicto') { console.log(`· ${e.nombre}: ya está como edicto`); continue; }
  console.log(`~ ${e.nombre} (${e.expediente}, ${d.desde}–${d.hasta}): categoría ${d.categoria} → edicto · PDF ${d.pdfUrl?.name ?? 'FALTA'}`);
  if (SECO) continue;
  const cuerpo = Object.fromEntries(CAMPOS.map((k) => [k, d[k]]));
  await j(await fetch(`${CM}/${e.documentId}`, { method: 'PUT', headers: HJ, body: JSON.stringify({ ...cuerpo, categoria: 'edicto', pdfUrl: d.pdfUrl?.id ?? null }) }));
  await j(await fetch(`${CM}/${e.documentId}/actions/publish`, { method: 'POST', headers: H }));
  const ok = (await j(await fetch(`${CM}/${e.documentId}`, { headers: H }))).data;
  console.log(`  ✓ ${ok.categoria} · PDF ${ok.pdfUrl?.name ?? 'FALTA'}`);
}

// 2. Estado 103-2026
const filtro = `filters[expediente][$eq]=${encodeURIComponent(ESTADO.expediente)}&filters[fechaAuto][$eq]=${encodeURIComponent(ESTADO.fechaAuto)}&pageSize=50`;
const ya = (await j(await fetch(`${CM}?${filtro}`, { headers: H }))).results ?? [];
if (ya.length) { console.log(`· Estado 103-2026: ya existe (${ya.map((x) => x.documentId).join(', ')})`); }
else {
  console.log(`+ Estado 103-2026 · ${ESTADO.expediente} · ${ESTADO.tipoAuto} · auto ${ESTADO.fechaAuto} · ${ESTADO.desde}–${ESTADO.hasta}`);
  if (!SECO) {
    if (!PDF || !fs.existsSync(PDF)) { console.error('Falta ESTADO_103_PDF'); process.exit(1); }
    const fd = new FormData();
    fd.append('files', new Blob([fs.readFileSync(PDF)], { type: 'application/pdf' }), NOMBRE_PDF);
    fd.append('fileInfo', JSON.stringify({ name: NOMBRE_PDF }));
    const archivo = (await j(await fetch(`${BASE}/upload`, { method: 'POST', headers: H, body: fd })))[0];
    const creado = (await j(await fetch(CM, { method: 'POST', headers: HJ, body: JSON.stringify({ ...ESTADO, pdfUrl: archivo.id }) }))).data;
    await j(await fetch(`${CM}/${creado.documentId}/actions/publish`, { method: 'POST', headers: H }));
    const ok = (await j(await fetch(`${CM}/${creado.documentId}`, { headers: H }))).data;
    console.log(`  ✓ creado y publicado ${creado.documentId} · PDF ${ok.pdfUrl?.url ?? 'FALTA'}`);
  }
}
if (SECO) console.log('(en seco: no se guardó nada)');
process.exit(0);
