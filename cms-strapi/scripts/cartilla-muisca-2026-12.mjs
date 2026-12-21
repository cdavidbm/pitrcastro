#!/usr/bin/env node
/**
 * Observatorio · ITRC para niños — pedido de Paola Castro (COM-FT-002 Requerimiento 6, 14-dic-2026; aprobado por
 * Comunicaciones el 21-dic): cartilla «Guardianes Digitales», de seguridad digital para niñas y niños muiscas.
 * Agrega una tarjeta al final de /observatorio/eje-de-educacion/itrc-para-ninos que abre el PDF, servido como estático
 * en /documentos/ninos/ igual que el libro y el cuento (43 MB, demasiado para la biblioteca de medios). Es repetible.
 *
 *   STRAPI_URL=http://127.0.0.1:1337 STRAPI_PASSWORD=… node scripts/cartilla-muisca-2026-12.mjs --seco
 */
const BASE = process.env.STRAPI_URL || 'http://127.0.0.1:1337';
const EMAIL = process.env.STRAPI_EMAIL || 'admin@itrc.local';
const PASSWORD = process.env.STRAPI_PASSWORD || '';
const SECO = process.argv.includes('--seco');
if (!PASSWORD) { console.error('Falta STRAPI_PASSWORD'); process.exit(1); }

const UID = 'api::observatorio-eje-de-educacion-itrc-para-ninos.observatorio-eje-de-educacion-itrc-para-ninos';
const TARJETA = {
  titulo: 'Guardianes Digitales',
  descripcion: 'Cartilla de seguridad digital para niñas y niños muiscas (PDF, 43 MB)',
  icon: 'fa-shield-halved',
  url: '/documentos/ninos/guardianes-digitales-cartilla-muisca.pdf',
  color: '#b38b40',
};

const j = async (r) => { if (!r.ok) throw new Error(`${r.status} ${r.url} ${(await r.text()).slice(0, 300)}`); return r.json(); };
const token = (await j(await fetch(`${BASE}/admin/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: EMAIL, password: PASSWORD }) }))).data.token;
const H = { Authorization: `Bearer ${token}` };
const CM = `${BASE}/content-manager/single-types/${UID}`;
const d = (await j(await fetch(CM, { headers: H }))).data;
if (d.secciones.some((s) => s.url === TARJETA.url)) { console.log('Ya está.'); process.exit(0); }
console.log(`Tarjetas actuales: ${d.secciones.map((s) => s.titulo).join(' · ')}\n+ ${TARJETA.titulo} → ${TARJETA.url}`);
if (SECO) { console.log('(en seco: no se guardó nada)'); process.exit(0); }
const secciones = [...d.secciones.map(({ id, ...x }) => x), TARJETA];
await j(await fetch(CM, { method: 'PUT', headers: { ...H, 'Content-Type': 'application/json' }, body: JSON.stringify({ title: d.title, description: d.description, icon: d.icon, intro: d.intro, secciones }) }));
await j(await fetch(`${CM}/actions/publish`, { method: 'POST', headers: H }));
const ok = (await j(await fetch(CM, { headers: H }))).data;
if (ok.secciones.length !== d.secciones.length + 1) throw new Error(`Esperaba ${d.secciones.length + 1} tarjetas y hay ${ok.secciones.length}`);
console.log(`✓ publicado · ${ok.secciones.length} tarjetas (antes ${d.secciones.length})`);
process.exit(0);
