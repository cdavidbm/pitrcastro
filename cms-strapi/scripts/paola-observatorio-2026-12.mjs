#!/usr/bin/env node
/**
 * Observatorio — pedidos de Paola Castro (COM-FT-002 del 17-nov y del 14-dic-2026, reenviados a Comunicaciones el
 * 14-dic; aprobados el 21-dic). Lo que vive en Strapi:
 *   1. Eje de Medición: la tarjeta «Resultados Agencia ITRC» pasa al tablero resumen «La Agencia ITRC en números»
 *      con corte al 30-sep-2026.
 *   2. Encuesta ciudadana: el tablero de Participación Ciudadana 2026 (el enlace anterior, reportEmbed, pedía
 *      iniciar sesión y no abría).
 *   3. CIPREP 2025: el tablero de control (mismo problema) y las memorias en el formato de la Agencia, que se sirven
 *      con nombre nuevo para que nadie vea la versión anterior guardada en caché (7 días).
 *   4. Artículos y publicaciones (Eje de Educación): las mismas memorias.
 *   5. Memorias del Eje de Participación 2025: retira la tarjeta duplicada «Memorias “Socialización Decreto 1600
 *      de 2024”» (misma nota que «Reunión clave — Socialización del Decreto 1600…», del 9-may-2025) y despublica su
 *      página (no la borra).
 * Todo va como enlace que se abre aparte: la política del WAF bloquea los iframes. Es repetible.
 * Lo que no está en Strapi va aparte: el tablero del CIPREP 2026 (ciprep2026.astro) y el tablero de eventos en
 * Memorias del Eje de Participación (memorias.json local).
 *
 *   STRAPI_URL=http://127.0.0.1:1337 STRAPI_PASSWORD=… node scripts/paola-observatorio-2026-12.mjs --seco
 */
import fs from 'node:fs';

const BASE = process.env.STRAPI_URL || 'http://127.0.0.1:1337';
const EMAIL = process.env.STRAPI_EMAIL || 'admin@itrc.local';
const PASSWORD = process.env.STRAPI_PASSWORD || '';
const SECO = process.argv.includes('--seco');
if (!PASSWORD) { console.error('Falta STRAPI_PASSWORD'); process.exit(1); }

const PBI = (r) => `https://app.powerbi.com/view?r=${r}`;
const RESUMEN = PBI('eyJrIjoiM2ZiMWZjNDctNGVkMC00OWM2LWI4MmEtNDY4ZmJmZDMyOTE0IiwidCI6ImE3MjVkMWRjLTNlNjQtNDI4My05NTVlLWRkNGU1MTM2MDhlNiJ9');
const ENCUESTA = PBI('eyJrIjoiMGQ5YmI1NTItNTM4Yi00M2FjLWJkMGEtNjI1NTU0MjAwNzc4IiwidCI6ImE3MjVkMWRjLTNlNjQtNDI4My05NTVlLWRkNGU1MTM2MDhlNiJ9');
const CIPREP25 = PBI('eyJrIjoiYjNjY2VlMzUtZTY2Yi00MTRhLWE2NzItYmI2NzZmYjgzYWEwIiwidCI6ImE3MjVkMWRjLTNlNjQtNDI4My05NTVlLWRkNGU1MTM2MDhlNiJ9');
const PDF_ANTES = '/documentos/ciprep/Memorias-CIPREP-2025.pdf';
const PDF = '/documentos/ciprep/Memorias-CIPREP-2025-v2.pdf';
const DUPLICADA = '/observatorio/eje-de-participacion/memorias/memorias-socializacion-decreto-1600-de-2024';
if (!fs.existsSync(new URL(`../../public${PDF}`, import.meta.url).pathname)) { console.error(`Falta public${PDF}`); process.exit(1); }

const SISTEMA = ['id', 'documentId', 'createdAt', 'updatedAt', 'publishedAt', 'createdBy', 'updatedBy', 'localizations', 'locale', 'status'];
const limpiar = (o) => Array.isArray(o) ? o.map(limpiar)
  : o && typeof o === 'object' ? (o.hash && o.mime ? o.id : Object.fromEntries(Object.entries(o).filter(([k]) => k !== 'id').map(([k, v]) => [k, limpiar(v)]))) : o;
const cuerpo = (d) => limpiar(Object.fromEntries(Object.entries(d).filter(([k]) => !SISTEMA.includes(k))));

const j = async (r) => { if (!r.ok) throw new Error(`${r.status} ${r.url} ${(await r.text()).slice(0, 300)}`); return r.json(); };
const token = (await j(await fetch(`${BASE}/admin/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: EMAIL, password: PASSWORD }) }))).data.token;
const H = { Authorization: `Bearer ${token}` };
const ST = (u) => `${BASE}/content-manager/single-types/api::${u}.${u}`;
const leer = async (u) => (await j(await fetch(ST(u), { headers: H }))).data;
async function guardar(u, d) {
  if (SECO) return;
  await j(await fetch(ST(u), { method: 'PUT', headers: { ...H, 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo(d)) }));
  await j(await fetch(`${ST(u)}/actions/publish`, { method: 'POST', headers: H }));
}
let cambios = 0;
const cambiar = (que, o, k, v) => { if (o[k] === v) return false; console.log(`   ✎ ${que}.${k}: ${String(o[k]).slice(0, 70)} → ${v.slice(0, 70)}`); o[k] = v; return true; };

console.log('1. Eje de Medición · Resultados Agencia ITRC');
const med = await leer('observatorio-eje-de-medicion');
const tr = med.dashboards.find((x) => x.titulo === 'Resultados Agencia ITRC');
if (!tr) throw new Error('No encuentro la tarjeta «Resultados Agencia ITRC»');
const c1 = [cambiar('tarjeta', tr, 'url', RESUMEN), cambiar('tarjeta', tr, 'descripcion', 'Tablero resumen «La Agencia ITRC en números», con información de 2013 al 30 de septiembre de 2026')].some(Boolean);
if (c1) { await guardar('observatorio-eje-de-medicion', med); cambios++; } else console.log('   · ya está');

console.log('2. Encuesta ciudadana · resultados');
const enc = await leer('observatorio-eje-de-participacion-encuesta');
const c2 = [cambiar('resultados', enc.resultados, 'url', ENCUESTA), cambiar('resultados', enc.resultados, 'descripcion', 'Consulte los resultados de la encuesta de participación ciudadana 2026, con corte al 17 de noviembre de 2026.')].some(Boolean);
if (c2) { await guardar('observatorio-eje-de-participacion-encuesta', enc); cambios++; } else console.log('   · ya está');

console.log('3. CIPREP 2025 · tablero y memorias');
const cip = await leer('ciprep');
const rTab = cip.memorias.recursos.find((r) => r.tipo === 'tablero');
const rDoc = cip.memorias.recursos.find((r) => r.titulo === 'Documentos oficiales');
if (!rTab || !rDoc) throw new Error('No encuentro el tablero o «Documentos oficiales» en CIPREP 2025');
const c3 = [cambiar('tablero', rTab, 'url', CIPREP25), cambiar('documentos', rDoc, 'url', PDF)].some(Boolean);
if (c3) { await guardar('ciprep', cip); cambios++; } else console.log('   · ya está');

console.log('4. Artículos y publicaciones · memorias CIPREP 2025');
const art = await leer('observatorio-eje-de-educacion-articulos');
const a = art.articulos.find((x) => x.url === PDF_ANTES || x.url === PDF);
if (!a) throw new Error('No encuentro las memorias del CIPREP 2025 en Artículos');
if (cambiar('articulo', a, 'url', PDF)) { await guardar('observatorio-eje-de-educacion-articulos', art); cambios++; } else console.log('   · ya está');

console.log('5. Memorias Eje de Participación · duplicada Decreto 1600');
const mi = await leer('observatorio-eje-de-participacion-memorias-info');
const g25 = mi.anios.find((x) => x.anio === '2025');
const antes = g25.entradas.length;
g25.entradas = g25.entradas.filter((e) => e.url !== DUPLICADA);
if (g25.entradas.length === antes) console.log('   · la tarjeta ya no está');
else {
  if (antes - g25.entradas.length !== 1 || !g25.entradas.some((e) => e.url.endsWith('/decreto-1600'))) throw new Error('Esperaba quitar 1 tarjeta y conservar la de /decreto-1600');
  console.log(`   − tarjeta «Memorias “Socialización Decreto 1600 de 2024”» (2025: ${antes} → ${g25.entradas.length})`);
  await guardar('observatorio-eje-de-participacion-memorias-info', mi); cambios++;
}
const noti = await leer('observatorio-eje-de-participacion-noticias');
if (noti.noticias.some((n) => n.slug === 'memorias-socializacion-decreto-1600-de-2024')) console.log('   ⚠ las Noticias del Observatorio enlazan la memoria duplicada');
const CM = `${BASE}/content-manager/collection-types/api::observatorio-eje-de-participacion-memoria.observatorio-eje-de-participacion-memoria`;
const dup = (await j(await fetch(`${CM}?${new URLSearchParams({ 'filters[slug][$eq]': 'memorias-socializacion-decreto-1600-de-2024', pageSize: '1' })}`, { headers: H }))).results?.[0];
if (dup?.publishedAt || dup?.status === 'published') {
  console.log(`   − despublica la página ${DUPLICADA}`);
  if (!SECO) await j(await fetch(`${CM}/${dup.documentId}/actions/unpublish`, { method: 'POST', headers: { ...H, 'Content-Type': 'application/json' }, body: '{}' }));
  cambios++;
} else console.log('   · la página ya está despublicada');

console.log(`\n${cambios} cambios${SECO ? ' (en seco: no se guardó nada)' : ' guardados y publicados'}`);
process.exit(0);
