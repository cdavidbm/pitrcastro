#!/usr/bin/env node
/**
 * Observatorio · Eje de Participación — memoria «Jornadas de sensibilización en instituciones
 * educativas»: agrega al final la actividad en la I.E. Isabel La Católica – Sede Surimena (San Carlos de
 * Guaroa, Meta; 20-nov-2026), con sus tres fotografías (41 a 43.jpeg, carpeta material_4). Las fotos deben estar ya en
 * public/documentos/observatorio/eventos/<slug>/ (copia local y árbol de trabajo del servidor).
 * Es repetible: no duplica la actividad.
 *
 *   STRAPI_URL=http://127.0.0.1:1337 STRAPI_PASSWORD=… node scripts/memoria-jornadas-surimena-2026-12.mjs --seco
 */
import fs from 'node:fs';

const BASE = process.env.STRAPI_URL || 'http://127.0.0.1:1337';
const EMAIL = process.env.STRAPI_EMAIL || 'admin@itrc.local';
const PASSWORD = process.env.STRAPI_PASSWORD || '';
const SECO = process.argv.includes('--seco');
if (!PASSWORD) { console.error('Falta STRAPI_PASSWORD'); process.exit(1); }

const UID = 'api::observatorio-eje-de-participacion-memoria.observatorio-eje-de-participacion-memoria';
const SLUG = 'jornadas-de-sensibilizacion-en-instituciones-educativas-educando-para-la-transparencia';
const RUTA = `/documentos/observatorio/eventos/${SLUG}`;
const LUGAR = 'Institución Educativa Isabel La Católica – Sede Surimena, municipio de San Carlos de Guaroa (Meta).';
const TEXTO = 'En el marco de las actividades de promoción de la transparencia, la legalidad y la lucha contra la corrupción, la Agencia ITRC realizó una jornada pedagógica dirigida a 99 estudiantes de los grados 9.º, 10.º y 11.º, con el acompañamiento de 4 docentes. Durante el encuentro se socializó la misión de la entidad, sus canales de atención y las herramientas pedagógicas para fomentar la cultura de la integridad y el cuidado de los recursos públicos desde las instituciones educativas. La actividad se desarrolló el 20 de noviembre de 2026.';
const FOTOS = [41, 42, 43];

for (const n of FOTOS) {
  const p = new URL(`../../public${RUTA}/${n}.jpeg`, import.meta.url).pathname;
  if (!fs.existsSync(p)) { console.error(`Falta la foto ${n}.jpeg`); process.exit(1); }
}

const j = async (r) => { if (!r.ok) throw new Error(`${r.status} ${r.url} ${(await r.text()).slice(0, 300)}`); return r.json(); };
const token = (await j(await fetch(`${BASE}/admin/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: EMAIL, password: PASSWORD }) }))).data.token;
const H = { Authorization: `Bearer ${token}` }; const HJ = { ...H, 'Content-Type': 'application/json' };
const CM = `${BASE}/content-manager/collection-types/${UID}`;
const m = (await j(await fetch(`${CM}?${new URLSearchParams({ 'filters[slug][$eq]': SLUG, pageSize: '1' })}`, { headers: H }))).results?.[0];
if (!m) { console.error('No existe la memoria'); process.exit(1); }
if ((m.contenido || '').includes(`${RUTA}/43.jpeg`)) { console.log('· la actividad ya está'); process.exit(0); }

const alt = (n) => `Jornada pedagógica en la ${LUGAR.replace(/\.$/, '')} — fotografía ${n - FOTOS[0] + 1}`;
const bloque = [`**${LUGAR}**`, TEXTO, ...FOTOS.map((n) => `![${alt(n)}](${RUTA}/${n}.jpeg)`)].join('\n\n');
const contenido = `${(m.contenido || '').trimEnd()}\n\n${bloque}`;
console.log(`+ actividad en San Carlos de Guaroa (Meta) con ${FOTOS.length} fotos; el contenido pasa de ${m.contenido.length} a ${contenido.length} caracteres`);
if (SECO) { console.log('(en seco: no se guardó nada)'); process.exit(0); }

const datos = { titulo: m.titulo, slug: m.slug, fecha: m.fecha, resumen: m.resumen, contenido, imagenDestacada: m.imagenDestacada, galeria: m.galeria ?? [] };
await j(await fetch(`${CM}/${m.documentId}`, { method: 'PUT', headers: HJ, body: JSON.stringify(datos) }));
await j(await fetch(`${CM}/${m.documentId}/actions/publish`, { method: 'POST', headers: H }));
console.log('✓ guardado y publicado. Falta recompilar el sitio.');
process.exit(0);
