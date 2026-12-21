#!/usr/bin/env node
/**
 * Observatorio · Eje de Medición — pedido de Paola Castro (Observatorio, COM-FT-002 del 16-dic-2026):
 * Tablero de Control SID (labor de instrucción disciplinaria), con información de 2013 al 30 de septiembre de 2026.
 * Reemplaza el enlace de la tarjeta «Labor de Instrucción Disciplinaria» (el tablero SID anterior). Se publica como enlace,
 * no incrustado: la política del WAF bloquea los iframes externos. Es repetible.
 *   Enlace anterior: https://app.powerbi.com/view?r=eyJrIjoiNDRmODM5M2ItODViNi00Yjc0LWI3YzUtZmIyYzNlODU4ZTg0IiwidCI6ImE3MjVkMWRjLTNlNjQtNDI4My05NTVlLWRkNGU1MTM2MDhlNiJ9
 *
 *   STRAPI_URL=http://127.0.0.1:1337 STRAPI_PASSWORD=… node scripts/tablero-sid-2026-12.mjs --seco
 */
const BASE = process.env.STRAPI_URL || 'http://127.0.0.1:1337';
const EMAIL = process.env.STRAPI_EMAIL || 'admin@itrc.local';
const PASSWORD = process.env.STRAPI_PASSWORD || '';
const SECO = process.argv.includes('--seco');
if (!PASSWORD) { console.error('Falta STRAPI_PASSWORD'); process.exit(1); }

const UID = 'api::observatorio-eje-de-medicion.observatorio-eje-de-medicion';
const NUEVO = 'https://app.powerbi.com/view?r=eyJrIjoiYzZlNWYwYjgtZGY1Yy00NGMwLWEyZTAtZDhmYTE0YTUwZjU2IiwidCI6ImE3MjVkMWRjLTNlNjQtNDI4My05NTVlLWRkNGU1MTM2MDhlNiJ9';
const DESCRIPCION = 'Tablero de Control SID: indicadores de la labor de instrucción disciplinaria, con información de 2013 al 30 de septiembre de 2026';

const j = async (r) => { if (!r.ok) throw new Error(`${r.status} ${r.url} ${(await r.text()).slice(0, 300)}`); return r.json(); };
const token = (await j(await fetch(`${BASE}/admin/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: EMAIL, password: PASSWORD }) }))).data.token;
const H = { Authorization: `Bearer ${token}` };
const CM = `${BASE}/content-manager/single-types/${UID}`;
const d = (await j(await fetch(CM, { headers: H }))).data;
const t = d.dashboards.find((x) => x.titulo === 'Labor de Instrucción Disciplinaria');
if (!t) throw new Error('No encuentro la tarjeta «Labor de Instrucción Disciplinaria»');
if (t.url === NUEVO && t.descripcion === DESCRIPCION) { console.log('Ya está.'); process.exit(0); }
console.log(`Labor de Instrucción Disciplinaria:\n  ${t.url}\n  → ${NUEVO}\n  «${t.descripcion}» → «${DESCRIPCION}»`);
if (SECO) { console.log('(en seco: no se guardó nada)'); process.exit(0); }
const dashboards = d.dashboards.map(({ id, ...x }) => (x.titulo === 'Labor de Instrucción Disciplinaria' ? { ...x, url: NUEVO, descripcion: DESCRIPCION } : x));
const enlacesRelacionados = (d.enlacesRelacionados ?? []).map(({ id, ...x }) => x);
await j(await fetch(CM, { method: 'PUT', headers: { ...H, 'Content-Type': 'application/json' }, body: JSON.stringify({ title: d.title, description: d.description, icon: d.icon, intro: d.intro, dashboards, enlacesRelacionados }) }));
await j(await fetch(`${CM}/actions/publish`, { method: 'POST', headers: H }));
const ok = (await j(await fetch(CM, { headers: H }))).data;
console.log(`✓ publicado · ${ok.dashboards.length} tableros (antes ${d.dashboards.length}) · relacionados ${ok.enlacesRelacionados.length}`);
process.exit(0);
