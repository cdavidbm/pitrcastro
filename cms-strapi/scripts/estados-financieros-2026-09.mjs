#!/usr/bin/env node
/**
 * Información Financiera — pedido de Juan Pablo Urazán (Gestión Financiera, COM-FT-002 del 16-dic-2026):
 * «Estados Financieros a Septiembre 2026» en la pestaña «Estados Financieros 2026». Se sube a la biblioteca
 * de medios (como «Ejecución Presupuestal Septiembre 2026») y la pestaña queda de la más reciente a la más
 * antigua, como las de los demás años. Solo toca esa pestaña; el resto se reenvía tal cual. Es repetible.
 *
 *   STRAPI_URL=http://127.0.0.1:1337 STRAPI_PASSWORD=… PDF=/ruta/al.pdf node scripts/estados-financieros-2026-09.mjs --seco
 */
import fs from 'node:fs';

const BASE = process.env.STRAPI_URL || 'http://127.0.0.1:1337';
const EMAIL = process.env.STRAPI_EMAIL || 'admin@itrc.local';
const PASSWORD = process.env.STRAPI_PASSWORD || '';
const PDF = process.env.PDF || '';
const SECO = process.argv.includes('--seco');
if (!PASSWORD) { console.error('Falta STRAPI_PASSWORD'); process.exit(1); }

const UID = 'api::agencia-informacion-financiera.agencia-informacion-financiera';
const TAB = 'ef2026';
const TITULO = 'Estados Financieros a Septiembre 2026';
const NOMBRE = 'Estados-Financieros-a-septiembre-2026.pdf';
const ORDEN = ['Septiembre', 'Junio', 'Marzo']; // más reciente primero

const j = async (r) => { if (!r.ok) throw new Error(`${r.status} ${r.url} ${(await r.text()).slice(0, 300)}`); return r.json(); };
const token = (await j(await fetch(`${BASE}/admin/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: EMAIL, password: PASSWORD }) }))).data.token;
const H = { Authorization: `Bearer ${token}` };
const CM = `${BASE}/content-manager/single-types/${UID}`;
const d = (await j(await fetch(CM, { headers: H }))).data;
const tab = d.tabs.find((t) => t.idLogico === TAB);
if (!tab) throw new Error(`No encuentro la pestaña ${TAB}`);
if (tab.items.some((x) => x.titulo === TITULO)) { console.log('Ya está.'); process.exit(0); }
const antes = tab.items.map((x) => x.titulo);
const pos = (t) => { const i = ORDEN.findIndex((m) => t.includes(m)); return i < 0 ? 99 : i; };
const despues = [TITULO, ...antes].sort((a, b) => pos(a) - pos(b));
console.log(`${tab.label}:\n  antes:   ${antes.join(' | ')}\n  después: ${despues.join(' | ')}`);
const total = d.tabs.reduce((a, t) => a + t.items.length, 0);
if (SECO) { console.log('(en seco: no se guardó nada)'); process.exit(0); }

if (!fs.existsSync(PDF)) { console.error(`Falta el PDF: ${PDF}`); process.exit(1); }
const fd = new FormData();
fd.append('files', new Blob([fs.readFileSync(PDF)], { type: 'application/pdf' }), NOMBRE);
fd.append('fileInfo', JSON.stringify({ name: NOMBRE }));
const archivo = (await j(await fetch(`${BASE}/upload`, { method: 'POST', headers: H, body: fd })))[0];
const item = ({ id, file, ...x }) => ({ ...x, file: file?.id ?? null });
const tabs = d.tabs.map(({ id, ...t }) => {
  const items = t.items.map(item);
  if (t.idLogico !== TAB) return { ...t, items };
  items.push({ titulo: TITULO, url: '', file: archivo.id });
  return { ...t, items: items.sort((a, b) => pos(a.titulo) - pos(b.titulo)) };
});
const infoCards = (d.infoCards ?? []).map(({ id, ...x }) => x);
const ctaSection = d.ctaSection ? (({ id, ...x }) => x)(d.ctaSection) : null;
await j(await fetch(CM, { method: 'PUT', headers: { ...H, 'Content-Type': 'application/json' }, body: JSON.stringify({ title: d.title, slug: d.slug, subtitle: d.subtitle, published: d.published, tabs, infoCards, ctaSection }) }));
await j(await fetch(`${CM}/actions/publish`, { method: 'POST', headers: H }));
const ok = (await j(await fetch(CM, { headers: H }))).data;
const t2 = ok.tabs.find((t) => t.idLogico === TAB);
console.log(`✓ publicado · ${t2.items.map((x) => `${x.titulo} [${x.file?.url || x.url}]`).join(' | ')}`);
console.log(`  pestañas ${ok.tabs.length} (antes ${d.tabs.length}) · documentos ${ok.tabs.reduce((a, t) => a + t.items.length, 0)} (antes ${total}) · tarjetas ${ok.infoCards.length} · cta ${ok.ctaSection ? 'sí' : 'no'}`);
process.exit(0);
