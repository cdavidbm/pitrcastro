#!/usr/bin/env node
/**
 * PTEP 2026, versión 002 (aprobada el 28-ago-2026), pedido de Comunicaciones del 2-dic-2026:
 *   1. el segundo banner del home («Programa de Transparencia y Ética Pública») enlaza al Excel de
 *      Acciones Estratégicas V2, que ya está en la biblioteca desde el 17-sep;
 *   2. Participa › Planeación y presupuesto participativo: «Acciones Estratégicas del PTEP 2026»
 *      deja de ofrecer la versión 001 y enlaza a la misma V2; y «Programa de Transparencia y Ética
 *      Pública» pasa del PDF de la versión 1 al V2 (también en la biblioteca desde el 17-sep).
 * Planes institucionales ya usaba la V2. Es repetible.
 *
 *   STRAPI_URL=http://127.0.0.1:1337 STRAPI_PASSWORD=… node scripts/ptep-v2-2026-12.mjs --seco
 */
const BASE = process.env.STRAPI_URL || 'http://127.0.0.1:1337';
const EMAIL = process.env.STRAPI_EMAIL || 'admin@itrc.local';
const PASSWORD = process.env.STRAPI_PASSWORD || '';
const SECO = process.argv.includes('--seco');
if (!PASSWORD) { console.error('Falta STRAPI_PASSWORD'); process.exit(1); }

const V2 = '/uploads/Acciones_Estrategicas_al_Programa_de_Transparencia_y_Etica_Publica_V2_72e67605b1.xlsx';
const V1_PARTICIPA = '/documentos/participa/Acciones-Estrategicas-PTEP-2026.xlsx';
const PDF_V1 = '/documentos/participa/Programa-de-Transparencia-y-Etica-Publica-ITRC.pdf';
const PDF_V2 = '/uploads/Programa_de_Transparencia_y_Etica_Publica_ITRC_V2_0278b672f3.pdf';

const j = async (r) => { if (!r.ok) throw new Error(`${r.status} ${r.url} ${(await r.text()).slice(0, 300)}`); return r.json(); };
const token = (await j(await fetch(`${BASE}/admin/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: EMAIL, password: PASSWORD }) }))).data.token;
const H = { Authorization: `Bearer ${token}` };
const HJ = { ...H, 'Content-Type': 'application/json' };
const ST = (uid) => `${BASE}/content-manager/single-types/${uid}`;

// 1. Banner
{
  const CM = ST('api::slider.slider');
  const d = (await j(await fetch(CM, { headers: H }))).data;
  let cambios = 0;
  const slides = d.slides.map((s) => {
    const { id, image, imageMobile, ...resto } = s;
    const nueva = { ...resto, image: image?.id ?? null, imageMobile: imageMobile?.id ?? null };
    if (/Transparencia y Ética Pública 2027/.test(s.imageAlt ?? '') && s.link !== V2) {
      console.log(`banner: ${s.link} → ${V2}`); nueva.link = V2; nueva.external = false; cambios++;
    }
    return nueva;
  });
  if (!cambios) console.log('banner: ya enlaza a la V2');
  else if (!SECO) {
    await j(await fetch(CM, { method: 'PUT', headers: HJ, body: JSON.stringify({ name: d.name, description: d.description, autoplay: d.autoplay, interval: d.interval, slides }) }));
    await j(await fetch(`${CM}/actions/publish`, { method: 'POST', headers: H }));
    const ok = (await j(await fetch(CM, { headers: H }))).data.slides;
    console.log(`  ✓ publicado · ${ok.length} banners, ${ok.filter((s) => s.image).length} con imagen`);
  }
}

// 2. Participa › Planeación
{
  const CM = ST('api::participa-planeacion.participa-planeacion');
  const d = (await j(await fetch(CM, { headers: H }))).data;
  let cambios = 0;
  const enlaces = d.enlaces.map(({ id, ...e }) => {
    if (e.url === V1_PARTICIPA) { console.log(`participa: «${e.texto}» ${e.url} → ${V2}`); cambios++; return { ...e, url: V2 }; }
    if (e.url === PDF_V1) { console.log(`participa: «${e.texto}» ${e.url} → ${PDF_V2}`); cambios++; return { ...e, url: PDF_V2 }; }
    return e;
  });
  if (!cambios) console.log('participa: ya enlaza a la V2');
  else if (!SECO) {
    const enlacesRelacionados = (d.enlacesRelacionados ?? []).map(({ id, ...e }) => e);
    const { id, documentId, createdAt, updatedAt, publishedAt, createdBy, updatedBy, locale, localizations, status, ...resto } = d;
    await j(await fetch(CM, { method: 'PUT', headers: HJ, body: JSON.stringify({ ...resto, enlaces, enlacesRelacionados }) }));
    await j(await fetch(`${CM}/actions/publish`, { method: 'POST', headers: H }));
    const ok = (await j(await fetch(CM, { headers: H }))).data;
    console.log(`  ✓ publicado · ${ok.enlaces.length} enlaces (antes ${d.enlaces.length}), ${ok.enlacesRelacionados?.length ?? 0} relacionados (antes ${d.enlacesRelacionados?.length ?? 0})`);
  }
}
if (SECO) console.log('(en seco: no se guardó nada)');
process.exit(0);
