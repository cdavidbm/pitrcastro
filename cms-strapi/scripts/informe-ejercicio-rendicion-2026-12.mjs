#!/usr/bin/env node
/**
 * Informe Ejercicio de Rendición de Cuentas 2026 (solicitud del 28-dic-2026). Se publica en:
 *   1. /participa/rendicion-de-cuentas, vigencia 2026 (es la página que enlaza Transparencia 4.7.3).
 *   2. /agencia/direccionamiento-estrategico/informes, «Informes Institucionales» (Transparencia 4.7.1),
 *      junto a los informes de rendición de cuentas de años anteriores.
 * El PDF debe estar antes en public/documentos/participa/ del servidor. Es repetible: no duplica.
 * Guarda en la carpeta del PDF una copia del contenido anterior de cada página (antes-*.json).
 *
 *   STRAPI_URL=http://127.0.0.1:1337 STRAPI_PASSWORD=… node scripts/informe-ejercicio-rendicion-2026-12.mjs <carpeta con el PDF> --seco
 */
import fs from 'node:fs';
import path from 'node:path';

const BASE = process.env.STRAPI_URL || 'http://127.0.0.1:1337';
const EMAIL = process.env.STRAPI_EMAIL || 'admin@itrc.local';
const PASSWORD = process.env.STRAPI_PASSWORD || '';
const SECO = process.argv.includes('--seco');
const CARPETA = process.argv.slice(2).find((a) => !a.startsWith('--'));
if (!CARPETA) { console.error('Falta la carpeta con el PDF'); process.exit(1); }
if (!PASSWORD) { console.error('Falta STRAPI_PASSWORD'); process.exit(1); }

const NOMBRE = 'Informe Ejercicio de Rendición de Cuentas 2026';
const PDF = 'Informe-Ejercicio-de-Rendicion-de-Cuentas-2026.pdf';
const ruta = path.join(CARPETA, PDF);
if (!fs.existsSync(ruta)) { console.error(`No encuentro ${ruta}`); process.exit(1); }

const j = async (r) => { if (!r.ok) throw new Error(`${r.status} ${r.url} ${(await r.text()).slice(0, 300)}`); return r.json(); };
const token = (await j(await fetch(`${BASE}/admin/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: EMAIL, password: PASSWORD }) }))).data.token;
const H = { Authorization: `Bearer ${token}` };
const sinIds = (o) => Array.isArray(o) ? o.map(sinIds)
  : o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).filter(([k]) => k !== 'id').map(([k, v]) => [k, sinIds(v)])) : o;
const cm = (tipo) => `${BASE}/content-manager/single-types/api::${tipo}.${tipo}`;
const leer = async (tipo) => (await j(await fetch(cm(tipo), { headers: H }))).data;

async function guardar(tipo, doc) {
  const cuerpo = sinIds(Object.fromEntries(Object.entries(doc).filter(([k]) => !['documentId', 'createdAt', 'updatedAt', 'publishedAt', 'createdBy', 'updatedBy', 'locale', 'localizations', 'status'].includes(k))));
  await j(await fetch(cm(tipo), { method: 'PUT', headers: { ...H, 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) }));
  await j(await fetch(`${cm(tipo)}/actions/publish`, { method: 'POST', headers: H }));
  console.log('   ✓ guardado y publicado');
}
const respaldar = (tipo, doc) => fs.writeFileSync(path.join(CARPETA, `antes-${tipo}.json`), JSON.stringify(doc, null, 2));

async function subir() {
  const ya = await j(await fetch(`${BASE}/upload/files?filters[name][$eq]=${encodeURIComponent(PDF)}`, { headers: H }));
  const hallado = (ya.results ?? ya.data ?? [])[0];
  if (hallado) return hallado.id;
  const fd = new FormData();
  fd.append('files', new Blob([fs.readFileSync(ruta)], { type: 'application/pdf' }), PDF);
  fd.append('fileInfo', JSON.stringify({ name: PDF }));
  return (await j(await fetch(`${BASE}/upload`, { method: 'POST', headers: H, body: fd })))[0].id;
}

console.log('1. Participa › Rendición de Cuentas › 2026');
{
  const tipo = 'participa-rendicion-de-cuentas';
  const doc = await leer(tipo);
  const anio = doc.anios.find((a) => a.anio === '2026');
  const url = `/documentos/participa/${PDF}`;
  if (!anio) throw new Error('no encuentro la vigencia 2026');
  if (anio.documentos.some((d) => d.url === url)) console.log('   · ya está');
  else {
    console.log(`   + «${NOMBRE}», antes de: ${anio.documentos.map((d) => d.nombre).join(' | ')}`);
    if (!SECO) { respaldar(tipo, doc); anio.documentos.unshift({ nombre: NOMBRE, url, tipo: 'pdf' }); await guardar(tipo, doc); }
  }
}

console.log('2. Direccionamiento Estratégico › Informes › Informes Institucionales');
{
  const tipo = 'agencia-direccionamiento-informes';
  const doc = await leer(tipo);
  const sec = doc.sections.find((s) => s.sectionTitle === 'Informes Institucionales');
  if (!sec) throw new Error('no encuentro la sección');
  if (sec.documents.some((d) => d.name === NOMBRE)) console.log('   · ya está');
  else {
    console.log(`   + «${NOMBRE}» (2026) al inicio; la sección tiene ${sec.documents.length} documentos, ${sec.documents.filter((d) => d.file).length} con archivo`);
    if (!SECO) {
      respaldar(tipo, doc);
      const file = await subir();
      for (const s of doc.sections) s.documents = s.documents.map((d) => ({ ...d, file: d.file?.id ?? d.file ?? null }));
      sec.documents.unshift({ name: NOMBRE, category: 'Rendición de Cuentas', anio: '2026', file });
      await guardar(tipo, doc);
    }
  }
}
console.log(SECO ? '(en seco: no se guardó nada)' : 'Listo.');
process.exit(0);
