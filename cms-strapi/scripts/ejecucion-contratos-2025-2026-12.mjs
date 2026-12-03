#!/usr/bin/env node
/**
 * Transparencia 3.3 «Publicación de la ejecución de contratos» — pedido de Martha Lucía Gómez,
 * Proceso de Contratación (3-dic-2026, 14:13), en la Vigencia 2025:
 *   27. Informe Final de Supervisión ITRC-CPS-027-2025
 *   72. Informe de Supervisión y Acta de Liquidación ITRC-CPS-072-2025
 *       (el adjunto del informe venía nombrado «…072-2026», pero el documento es del contrato 072-2025).
 * Se insertan en orden por número de contrato; lo demás se reenvía tal cual. Es repetible.
 *
 *   STRAPI_URL=http://127.0.0.1:1337 STRAPI_PASSWORD=… node scripts/ejecucion-contratos-2025-2026-12.mjs --seco
 */
const BASE = process.env.STRAPI_URL || 'http://127.0.0.1:1337';
const EMAIL = process.env.STRAPI_EMAIL || 'admin@itrc.local';
const PASSWORD = process.env.STRAPI_PASSWORD || '';
const SECO = process.argv.includes('--seco');
if (!PASSWORD) { console.error('Falta STRAPI_PASSWORD'); process.exit(1); }

const UID = 'api::transparencia-contratacion-ejecucion-contratos.transparencia-contratacion-ejecucion-contratos';
const R = '/documentos/transparencia/';
const ANIO = '2025';
const NUEVOS = [
  { numero: '27', titulo: 'Informe Final de Supervisión ITRC-CPS-027-2025', url: `${R}27.-Informe-Final-de-Supervision-ITRC-CPS-027-2025.pdf` },
  { numero: '72', titulo: 'Informe de Supervisión ITRC-CPS-072-2025', url: `${R}72.-Informe-de-Supervision-ITRC-CPS-072-2025.pdf` },
  { numero: '72', titulo: 'Acta de Liquidación ITRC-CPS-072-2025', url: `${R}72.-Acta-de-Liquidacion-ITRC-CPS-072-2025.pdf` },
];

const j = async (r) => { if (!r.ok) throw new Error(`${r.status} ${r.url} ${(await r.text()).slice(0, 300)}`); return r.json(); };
const token = (await j(await fetch(`${BASE}/admin/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: EMAIL, password: PASSWORD }) }))).data.token;
const H = { Authorization: `Bearer ${token}` };
const CM = `${BASE}/content-manager/single-types/${UID}`;

const d = (await j(await fetch(CM, { headers: H }))).data;
const vigencias = d.vigencias.map((v) => ({ anio: v.anio, documentos: v.documentos.map(({ id, ...x }) => x) }));
const v = vigencias.find((x) => x.anio === ANIO);
if (!v) throw new Error(`No encuentro la vigencia ${ANIO}`);
let cambios = 0;
for (const n of NUEVOS) {
  if (v.documentos.some((x) => x.url === n.url)) { console.log(`· ya está: ${n.titulo}`); continue; }
  // después del último documento con número menor o igual
  let pos = v.documentos.length;
  for (let i = v.documentos.length - 1; i >= 0; i--) { if (Number(v.documentos[i].numero) <= Number(n.numero)) { pos = i + 1; break; } if (i === 0) pos = 0; }
  v.documentos.splice(pos, 0, n); cambios++;
  console.log(`+ ${n.numero} · ${n.titulo} (posición ${pos + 1}, entre ${v.documentos[pos - 1]?.numero ?? '—'} y ${v.documentos[pos + 1]?.numero ?? '—'})`);
}
const total = (vs) => vs.reduce((a, x) => a + x.documentos.length, 0);
console.log(`Vigencia ${ANIO}: ${d.vigencias.find((x) => x.anio === ANIO).documentos.length} → ${v.documentos.length} · total ${total(d.vigencias)} → ${total(vigencias)}`);
if (!cambios) { console.log('Nada que cambiar.'); process.exit(0); }
if (SECO) { console.log('(en seco: no se guardó nada)'); process.exit(0); }

const enlacesExternos = (d.enlacesExternos ?? []).map(({ id, ...e }) => e);
await j(await fetch(CM, { method: 'PUT', headers: { ...H, 'Content-Type': 'application/json' }, body: JSON.stringify({ title: d.title, description: d.description, icon: d.icon, intro: d.intro, vigencias, enlacesExternos }) }));
await j(await fetch(`${CM}/actions/publish`, { method: 'POST', headers: H }));
const ok = (await j(await fetch(CM, { headers: H }))).data;
console.log(`✓ publicado · ${ok.vigencias.map((x) => `${x.anio}:${x.documentos.length}`).join(' ')} · externos ${ok.enlacesExternos?.length ?? 0}`);
process.exit(0);
