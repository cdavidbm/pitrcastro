#!/usr/bin/env node
/**
 * Observatorio · Eje de Medición — pedido de la SAGR (Vladimir Ruzynke, a Martha Perea, 18-dic-2026,
 * formato COM-FT-002): «Tablero de control de inspecciones aduaneras» (Visor de Aduanas, Power BI), entre
 * «Labor Preventiva» y «Labor Sancionatoria». Llegó como <iframe>; se publica como enlace, igual que las
 * demás tarjetas: la política del WAF bloquea los iframes externos. Es repetible.
 *
 *   STRAPI_URL=http://127.0.0.1:1337 STRAPI_PASSWORD=… node scripts/tablero-aduanas-2026-12.mjs --seco
 */
const BASE = process.env.STRAPI_URL || 'http://127.0.0.1:1337';
const EMAIL = process.env.STRAPI_EMAIL || 'admin@itrc.local';
const PASSWORD = process.env.STRAPI_PASSWORD || '';
const SECO = process.argv.includes('--seco');
if (!PASSWORD) { console.error('Falta STRAPI_PASSWORD'); process.exit(1); }

const UID = 'api::observatorio-eje-de-medicion.observatorio-eje-de-medicion';
const NUEVA = {
  titulo: 'Tablero de control de inspecciones aduaneras',
  descripcion: 'Visor de Aduanas: resultados de las inspecciones a los procesos aduaneros de la DIAN, con información de 2013 a octubre de 2026',
  url: 'https://app.powerbi.com/view?r=eyJrIjoiMjEyNTQyOGUtYjkyNy00ZTBhLThmZTItZmYzM2Y0NWIzOGJjIiwidCI6ImE3MjVkMWRjLTNlNjQtNDI4My05NTVlLWRkNGU1MTM2MDhlNiJ9',
  icon: 'fa-ship',
};

const j = async (r) => { if (!r.ok) throw new Error(`${r.status} ${r.url} ${(await r.text()).slice(0, 300)}`); return r.json(); };
const token = (await j(await fetch(`${BASE}/admin/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: EMAIL, password: PASSWORD }) }))).data.token;
const H = { Authorization: `Bearer ${token}` };
const CM = `${BASE}/content-manager/single-types/${UID}`;
const d = (await j(await fetch(CM, { headers: H }))).data;
const lista = d.dashboards.map(({ id, ...x }) => x);
if (lista.some((x) => x.url === NUEVA.url)) { console.log('Ya está.'); process.exit(0); }
const i = lista.findIndex((x) => x.titulo === 'Labor Sancionatoria');
if (i < 0 || lista[i - 1]?.titulo !== 'Labor Preventiva') throw new Error('No encuentro «Labor Preventiva» seguida de «Labor Sancionatoria»');
const dashboards = [...lista.slice(0, i), NUEVA, ...lista.slice(i)];
console.log(dashboards.map((x) => `  ${x === NUEVA ? '+' : '·'} ${x.titulo}`).join('\n'));
if (SECO) { console.log('(en seco: no se guardó nada)'); process.exit(0); }
const enlacesRelacionados = (d.enlacesRelacionados ?? []).map(({ id, ...x }) => x);
await j(await fetch(CM, { method: 'PUT', headers: { ...H, 'Content-Type': 'application/json' }, body: JSON.stringify({ title: d.title, description: d.description, icon: d.icon, intro: d.intro, dashboards, enlacesRelacionados }) }));
await j(await fetch(`${CM}/actions/publish`, { method: 'POST', headers: H }));
const ok = (await j(await fetch(CM, { headers: H }))).data;
console.log(`✓ publicado · ${ok.dashboards.length} tableros (antes ${d.dashboards.length}) · relacionados ${ok.enlacesRelacionados.length}`);
process.exit(0);
