#!/usr/bin/env node
/**
 * Completa el archivo histórico del portal (dic-2026).
 *   1. PDF de resoluciones del listado (2022: 11; 2023: 3; 2024: 2).
 *   2. SIG: Mapa de Procesos versión 005 (31-mar-2026), en lugar de la 004.
 *   3. Informes 2018: avance PES (trimestres II y III) y avance del Plan de Acción (trimestre III).
 *   4. Planes: Plan de Preservación Digital 2020.
 *   5. Seguimiento PAAC mayo-agosto 2019.
 * Solo llena huecos: si el documento ya tiene archivo, no lo cambia. La única sustitución es el mapa, y va de la versión
 * vieja a la vigente (Listado Maestro del 5-oct-2026: versión 5, 31-mar-2026). Es repetible.
 * El de 5 va antes en public/documentos/transparencia/ del servidor; los demás se suben a la mediateca.
 *
 *   STRAPI_URL=http://127.0.0.1:1337 STRAPI_PASSWORD=… node scripts/documentos-historicos-2026-12.mjs --archivos=<carpeta> --seco
 */
import fs from 'node:fs';
import path from 'node:path';

const BASE = process.env.STRAPI_URL || 'http://127.0.0.1:1337';
const EMAIL = process.env.STRAPI_EMAIL || 'admin@itrc.local';
const PASSWORD = process.env.STRAPI_PASSWORD || '';
const SECO = process.argv.includes('--seco');
const CARPETA = process.argv.find((a) => a.startsWith('--archivos='))?.slice(11);
if (!PASSWORD || !CARPETA) { console.error('Falta STRAPI_PASSWORD o --archivos=<carpeta>'); process.exit(1); }

const RESOLUCIONES = { 2022: [108, 180, 301, 302, 347, 377, 383, 384, 396, 441, 459], 2023: [36, 59, 533], 2024: [261, 277] };
const ESTATICOS = '/documentos/transparencia/';

const j = async (r) => { if (!r.ok) throw new Error(`${r.status} ${r.url} ${(await r.text()).slice(0, 300)}`); return r.json(); };
const token = (await j(await fetch(`${BASE}/admin/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: EMAIL, password: PASSWORD }) }))).data.token;
const H = { Authorization: `Bearer ${token}` };

// Sin ids de componente; los archivos de la mediateca se envían por su id.
const limpio = (o) => Array.isArray(o) ? o.map(limpio)
  : o && typeof o === 'object' ? (o.hash && o.mime ? o.id : Object.fromEntries(Object.entries(o).filter(([k]) => k !== 'id').map(([k, v]) => [k, limpio(v)]))) : o;

async function subir(archivo) {
  const ruta = path.join(CARPETA, archivo);
  if (!fs.existsSync(ruta)) throw new Error(`Falta ${ruta}`);
  if (SECO) return -1;
  const ya = await j(await fetch(`${BASE}/upload/files?filters[name][$eq]=${encodeURIComponent(archivo)}`, { headers: H }));
  if (ya.results?.[0]) return ya.results[0].id;
  const fd = new FormData();
  const type = archivo.endsWith('.pdf') ? 'application/pdf' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  fd.append('files', new Blob([fs.readFileSync(ruta)], { type }), archivo);
  fd.append('fileInfo', JSON.stringify({ name: archivo }));
  return (await j(await fetch(`${BASE}/upload`, { method: 'POST', headers: H, body: fd })))[0].id;
}

async function editar(url, cambiar) {
  const doc = (await j(await fetch(url, { headers: H }))).data;
  if (doc.status !== 'published') throw new Error(`${url}: hay un borrador sin publicar (${doc.status}); revisarlo antes`);
  const n = await cambiar(doc);
  if (!n) { console.log('   · ya está'); return; }
  if (SECO) return;
  const cuerpo = limpio(Object.fromEntries(Object.entries(doc).filter(([k]) => !['documentId', 'createdAt', 'updatedAt', 'publishedAt', 'createdBy', 'updatedBy', 'locale', 'localizations', 'status'].includes(k))));
  await j(await fetch(url, { method: 'PUT', headers: { ...H, 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) }));
  await j(await fetch(`${url}/actions/publish`, { method: 'POST', headers: H }));
  console.log(`   ✓ guardado y publicado (${n})`);
}
const unico = (t) => `${BASE}/content-manager/single-types/api::${t}.${t}`;

/** Inserta un documento detrás de otro de la misma lista, si no está ya. */
async function insertar(secciones, detrasDe, nuevo, archivo) {
  const lista = secciones.map((s) => s.documents).find((d) => d.some((x) => x.name === detrasDe));
  if (!lista) throw new Error(`No encuentro «${detrasDe}»`);
  if (lista.some((x) => x.name === nuevo.name)) return 0;
  const modelo = lista.find((x) => x.name === detrasDe);
  console.log(`   + ${nuevo.name}`);
  lista.splice(lista.indexOf(modelo) + 1, 0, { category: modelo.category, ...nuevo, file: await subir(archivo) });
  return 1;
}

console.log('1. Resoluciones sin PDF');
await editar(unico('normativa-resoluciones'), async (doc) => {
  let n = 0;
  for (const [vigencia, numeros] of Object.entries(RESOLUCIONES)) for (const num of numeros) {
    const filas = doc.actos.filter((a) => a.tipo === 'RESOLUCION' && a.vigencia === Number(vigencia) && Number(a.numero) === num);
    if (filas.length !== 1) throw new Error(`Resolución ${num} de ${vigencia}: ${filas.length} filas`);
    if (filas[0].pdfUrl) continue;
    console.log(`   + ${num} de ${vigencia}: ${filas[0].motivacion.slice(0, 80)}`);
    filas[0].pdfUrl = await subir(`Resolucion-${String(num).padStart(3, '0')}-de-${vigencia}.pdf`); n++;
  }
  return n;
});

console.log('\n2. Mapa de Procesos');
await editar(unico('agencia-sistema-integrado-de-gestion'), async (doc) => {
  const m = doc.sections.flatMap((s) => s.documents).find((d) => d.name === 'Mapa de Procesos');
  if (!m.file?.name.startsWith('GSI-MP-001')) return 0;
  console.log(`   ${m.file.name} → versión 005`);
  m.file = await subir('GSI-MP-005-Mapa-de-Procesos-V005.pdf');
  return 1;
});

console.log('\n3. Informes 2018');
await editar(unico('agencia-direccionamiento-informes'), async ({ sections: s }) =>
  await insertar(s, 'Informe de Avance Plan de Acción 2018 — Trimestre II', { name: 'Informe de Avance Plan de Acción 2018 — Trimestre III', anio: '2018' }, '3.-Informe-Avance-PAA-enero-septiembre-2018.pdf')
  + await insertar(s, 'Informe de Avance PES 2018 — Trimestre I', { name: 'Informe de Avance PES 2018 — Trimestre II', anio: '2018' }, '2.-Informe-de-Avance-PES-enero-junio-2018.pdf')
  + await insertar(s, 'Informe de Avance PES 2018 — Trimestre II', { name: 'Informe de Avance PES 2018 — Trimestre III', anio: '2018' }, '3.-Informe-de-Avance-PES-enero-septiembre-2018.pdf'));

console.log('\n4. Planes');
await editar(unico('agencia-direccionamiento-planes'), ({ sections: s }) =>
  insertar(s, 'Plan de Preservación Digital a Largo Plazo', { name: 'Plan de Preservación Digital 2020', anio: '2020' }, 'Plan-de-Preservacion-Digital-2020.xlsx'));

console.log('\n5. Seguimiento PAAC mayo-agosto 2019');
const INFORMES = `${BASE}/content-manager/collection-types/api::transparencia-informe.transparencia-informe`;
const paac = (await j(await fetch(`${INFORMES}?filters[slug][$eq]=seguimiento-plan-anticorrupcion`, { headers: H }))).results[0];
await editar(`${INFORMES}/${paac.documentId}`, (doc) => {
  const url = `${ESTATICOS}SeguimientoPAAC-ITRC-Ago2019-OACI.xlsx`;
  if (doc.informes.some((i) => i.url === url)) return 0;
  const i = doc.informes.findIndex((x) => x.url.endsWith('SeguimientoPAAC-ITRC-Dic2019-OACI.xlsx'));
  if (i < 0) throw new Error('No encuentro el seguimiento de diciembre de 2019');
  const nuevo = { titulo: 'Seguimiento al Plan Anticorrupción y de Atención al Ciudadano Mayo-Agosto 2019', url };
  doc.informes.splice(i + 1, 0, nuevo); console.log(`   + ${nuevo.titulo}`);
  return 1;
});
if (SECO) console.log('\n(en seco: no se guardó ni se subió nada)');
process.exit(0);
