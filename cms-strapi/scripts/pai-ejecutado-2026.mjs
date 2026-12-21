#!/usr/bin/env node
/**
 * Agencia › Gestión Misional › SAGR › «Programa Anual de Inspecciones (PAI)» — pedido de Fortalecimiento SAGR
 * (Vladimir Ruzynke, COM-FT-002 del 18-dic-2026): «PAI 2026 ejecutado». Llegó en Word; se publica en PDF
 * (convertido con LibreOffice y la fuente Verdana del original: 4 páginas, como en Word). Queda primero en
 * la categoría, como «PAI 2025 ejecutado». Solo añade; lo demás se reenvía tal cual. Es repetible.
 *
 *   STRAPI_URL=http://127.0.0.1:1337 STRAPI_PASSWORD=… PDF=/ruta/al.pdf node scripts/pai-ejecutado-2026.mjs --seco
 */
import fs from 'node:fs';

const BASE = process.env.STRAPI_URL || 'http://127.0.0.1:1337';
const EMAIL = process.env.STRAPI_EMAIL || 'admin@itrc.local';
const PASSWORD = process.env.STRAPI_PASSWORD || '';
const PDF = process.env.PDF || '';
const SECO = process.argv.includes('--seco');
if (!PASSWORD) { console.error('Falta STRAPI_PASSWORD'); process.exit(1); }

const UID = 'api::agencia-gestion-misional.agencia-gestion-misional';
const NUEVO = { name: 'PAI 2026 ejecutado', anio: '2026' };
const NOMBRE = 'Programa-Anual-de-Inspecciones-2026-ejecutado.pdf';

const j = async (r) => { if (!r.ok) throw new Error(`${r.status} ${r.url} ${(await r.text()).slice(0, 300)}`); return r.json(); };
const token = (await j(await fetch(`${BASE}/admin/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: EMAIL, password: PASSWORD }) }))).data.token;
const H = { Authorization: `Bearer ${token}` };
const CM = `${BASE}/content-manager/single-types/${UID}`;
const d = (await j(await fetch(CM, { headers: H }))).data;
const cat = d.subdirecciones.find((s) => s.idLogico === 'sagr')?.categorias.find((c) => c.titulo === 'Programa Anual de Inspecciones (PAI)');
if (!cat) throw new Error('No encuentro la categoría PAI de la SAGR');
if (cat.documentos.some((x) => x.name === NUEVO.name)) { console.log('Ya está.'); process.exit(0); }
console.log(`PAI: + ${NUEVO.name} (primero)\n  antes: ${cat.documentos.slice(0, 4).map((x) => x.name).join(' | ')} …`);
const cuenta = (x) => x.subdirecciones.reduce((a, s) => a + s.categorias.reduce((b, c) => b + c.documentos.length, 0), 0);
if (SECO) { console.log('(en seco: no se guardó nada)'); process.exit(0); }

if (!fs.existsSync(PDF)) { console.error(`Falta el PDF: ${PDF}`); process.exit(1); }
const fd = new FormData();
fd.append('files', new Blob([fs.readFileSync(PDF)], { type: 'application/pdf' }), NOMBRE);
fd.append('fileInfo', JSON.stringify({ name: NOMBRE }));
// si ya se subió en una ejecución anterior, se reutiliza
const previo = (await j(await fetch(`${BASE}/upload/files?${new URLSearchParams({ 'filters[name][$eq]': NOMBRE })}`, { headers: H }))).results?.[0];
const archivo = previo ?? (await j(await fetch(`${BASE}/upload`, { method: 'POST', headers: H, body: fd })))[0];
if (previo) console.log(`  (reutiliza ${previo.url})`);
const doc = ({ id, file, ...x }) => ({ ...x, file: file?.id ?? null });
const subdirecciones = d.subdirecciones.map(({ id, observatorio, categorias, ...s }) => ({
  ...s,
  observatorio: observatorio ? (({ id: _, ...o }) => o)(observatorio) : null,
  categorias: categorias.map((c0) => {
    const { id: _, documentos, ...c } = c0;
    return { ...c, documentos: [...(c0 === cat ? [{ ...NUEVO, file: archivo.id }] : []), ...documentos.map(doc)] };
  }),
}));
if (cuenta({ subdirecciones }) !== cuenta(d) + 1) throw new Error('El documento nuevo no quedó en la categoría: no se guarda nada');
const enlacesRelacionados = (d.enlacesRelacionados ?? []).map(({ id, ...x }) => x);
await j(await fetch(CM, { method: 'PUT', headers: { ...H, 'Content-Type': 'application/json' }, body: JSON.stringify({ title: d.title, slug: d.slug, description: d.description, icon: d.icon, published: d.published, subdirecciones, enlacesRelacionados }) }));
await j(await fetch(`${CM}/actions/publish`, { method: 'POST', headers: H }));
const ok = (await j(await fetch(CM, { headers: H }))).data;
const c2 = ok.subdirecciones.find((s) => s.idLogico === 'sagr').categorias.find((c) => c.titulo === cat.titulo);
console.log(`✓ publicado · ${c2.documentos.slice(0, 3).map((x) => `${x.name} [${x.file?.url ?? 'SIN ARCHIVO'}]`).join(' | ')}`);
console.log(`  documentos ${cuenta(ok)} (antes ${cuenta(d)}) · subdirecciones ${ok.subdirecciones.length} · relacionados ${ok.enlacesRelacionados.length}`);
const sinArchivo = (x) => x.subdirecciones.flatMap((s) => s.categorias.flatMap((c) => c.documentos)).filter((x) => !x.file).length;
console.log(`  documentos sin archivo: ${sinArchivo(ok)} (antes ${sinArchivo(d)})`);
process.exit(0);
