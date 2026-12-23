#!/usr/bin/env node
/**
 * Observatorio · Eje de Educación · Artículos y publicaciones — pedido urgente de Paola Castro (COM-FT-002 del
 * 22-dic-2026): Memorias del Segundo Congreso Internacional para la Protección de los Recursos Públicos – CIPREP 2026
 * (3 y 4 de agosto de 2026). Tarjeta al final de la lista, como las del CIPREP 2025, con la portada en
 * /images/ciprep/ y el PDF en /documentos/ciprep/ (copia local y árbol de trabajo del servidor). Es repetible.
 *
 *   STRAPI_URL=http://127.0.0.1:1337 STRAPI_PASSWORD=… node scripts/memorias-ciprep2026-2026-12.mjs --seco
 */
import fs from 'node:fs';

const BASE = process.env.STRAPI_URL || 'http://127.0.0.1:1337';
const EMAIL = process.env.STRAPI_EMAIL || 'admin@itrc.local';
const PASSWORD = process.env.STRAPI_PASSWORD || '';
const SECO = process.argv.includes('--seco');
if (!PASSWORD) { console.error('Falta STRAPI_PASSWORD'); process.exit(1); }

const UID = 'api::observatorio-eje-de-educacion-articulos.observatorio-eje-de-educacion-articulos';
const TARJETA = {
  titulo: 'Memorias del Segundo Congreso Internacional para la Protección de los Recursos Públicos – CIPREP 2026',
  autor: 'Agencia ITRC',
  url: '/documentos/ciprep/Memorias-CIPREP-2026.pdf',
  imagen: '/images/ciprep/memorias-ciprep-2026.png',
};
for (const f of [TARJETA.url, TARJETA.imagen]) if (!fs.existsSync(new URL(`../../public${f}`, import.meta.url).pathname)) { console.error(`Falta public${f}`); process.exit(1); }

const j = async (r) => { if (!r.ok) throw new Error(`${r.status} ${r.url} ${(await r.text()).slice(0, 300)}`); return r.json(); };
const token = (await j(await fetch(`${BASE}/admin/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: EMAIL, password: PASSWORD }) }))).data.token;
const H = { Authorization: `Bearer ${token}` };
const CM = `${BASE}/content-manager/single-types/${UID}`;
const d = (await j(await fetch(CM, { headers: H }))).data;
if (d.articulos.some((a) => a.url === TARJETA.url)) { console.log('Ya está.'); process.exit(0); }
console.log(`Artículos: ${d.articulos.length}\n+ ${TARJETA.titulo}`);
if (SECO) { console.log('(en seco: no se guardó nada)'); process.exit(0); }
const articulos = [...d.articulos.map(({ id, ...x }) => x), TARJETA];
await j(await fetch(CM, { method: 'PUT', headers: { ...H, 'Content-Type': 'application/json' }, body: JSON.stringify({ title: d.title, description: d.description, icon: d.icon, articulos }) }));
await j(await fetch(`${CM}/actions/publish`, { method: 'POST', headers: H }));
const ok = (await j(await fetch(CM, { headers: H }))).data;
if (ok.articulos.length !== d.articulos.length + 1) throw new Error(`Esperaba ${d.articulos.length + 1} artículos y hay ${ok.articulos.length}`);
console.log(`✓ publicado · ${ok.articulos.length} artículos (antes ${d.articulos.length})`);
process.exit(0);
