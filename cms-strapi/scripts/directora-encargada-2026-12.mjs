#!/usr/bin/env node
/**
 * Agencia · Equipo Directivo — directora general (e) María Isabel Cruz Montilla, anunciada por Prensa el 23-dic-2026.
 * Solo nombre y cargo; la foto y el perfil quedan pendientes. No toca a los subdirectores. Es repetible.
 *
 *   STRAPI_URL=http://127.0.0.1:1337 STRAPI_PASSWORD=… node scripts/directora-encargada-2026-12.mjs --seco
 */
const BASE = process.env.STRAPI_URL || 'http://127.0.0.1:1337';
const EMAIL = process.env.STRAPI_EMAIL || 'admin@itrc.local';
const PASSWORD = process.env.STRAPI_PASSWORD || '';
const SECO = process.argv.includes('--seco');
if (!PASSWORD) { console.error('Falta STRAPI_PASSWORD'); process.exit(1); }

const NOMBRE = 'María Isabel Cruz Montilla';
const CARGO = 'Directora General (e)';

const j = async (r) => { if (!r.ok) throw new Error(`${r.status} ${r.url} ${(await r.text()).slice(0, 300)}`); return r.json(); };
const sinId = ({ id, ...x }) => x;
const contenido = (d) => JSON.stringify([d.title, d.subtitle, d.directora.nombre, d.directora.cargo, d.directora.imagen, d.directora.bio, d.subdirectores.map((s) => [s.nombre, s.cargo, s.area, s.imagen, s.bio])]);

const token = (await j(await fetch(`${BASE}/admin/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: EMAIL, password: PASSWORD }) }))).data.token;
const H = { Authorization: `Bearer ${token}` };
const CM = `${BASE}/content-manager/single-types/api::agencia-equipo-directivo.agencia-equipo-directivo`;
const d = (await j(await fetch(CM, { headers: H }))).data;
if (d.directora.nombre === NOMBRE && d.directora.cargo === CARGO) { console.log('Ya está.'); process.exit(0); }
// Publicar sube todo el borrador: si tiene cambios de otra persona sin publicar, parar.
const publicado = (await j(await fetch(`${BASE}/api/agencia-equipo-directivo?populate=*`))).data;
if (contenido(d) !== contenido(publicado)) { console.error('El borrador difiere de lo publicado; revisar antes.'); process.exit(1); }
console.log(`directora: «${d.directora.nombre ?? ''}» · ${d.directora.cargo} → «${NOMBRE}» · ${CARGO}`);
if (SECO) { console.log('(en seco: no se guardó nada)'); process.exit(0); }
await j(await fetch(CM, { method: 'PUT', headers: { ...H, 'Content-Type': 'application/json' }, body: JSON.stringify({ title: d.title, subtitle: d.subtitle, directora: { ...sinId(d.directora), nombre: NOMBRE, cargo: CARGO }, subdirectores: d.subdirectores.map(sinId) }) }));
await j(await fetch(`${CM}/actions/publish`, { method: 'POST', headers: H }));
const ok = (await j(await fetch(`${BASE}/api/agencia-equipo-directivo?populate=*`))).data;
if (ok.directora.nombre !== NOMBRE || ok.subdirectores.length !== d.subdirectores.length) throw new Error('Lo publicado no coincide con lo esperado');
console.log(`✓ publicado · ${ok.directora.nombre} · ${ok.directora.cargo} · ${ok.subdirectores.length} subdirectores intactos`);
