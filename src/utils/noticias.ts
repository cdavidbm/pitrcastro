/**
 * Noticias — lectura desde el CMS.
 *
 * Antes cada noticia era un archivo de texto del repositorio y publicar una
 * exigía editar código y desplegar. Ahora viven en Strapi, donde la redacción
 * las crea sola. Este módulo las trae y las deja listas para las plantillas.
 *
 * Va aparte de `strapi-fetchers.ts` porque ese archivo se regenera solo y
 * borraría cualquier cosa escrita a mano.
 */

import { createMarkdownProcessor } from '@astrojs/markdown-remark';

import { strapiGet } from './strapi';
import { mediaUrl } from './strapi-media';

/** Imagen que se usa cuando la noticia se publica sin una propia. */
export const IMAGEN_POR_DEFECTO = '/images/noticia-placeholder.svg';

export interface Noticia {
  slug: string;
  titulo: string;
  fecha: string;
  resumen: string;
  /** URL de la imagen de portada; ya resuelta, nunca vacía. */
  imagen: string;
  /** Cuerpo en markdown: el del editor visual («Contenido», convertido) o, en las noticias
   *  anteriores, el que se escribió en Markdown («Contenido (formato anterior)»). */
  contenido: string;
  categoria: 'noticia' | 'periodico';
}

/**
 * Trae todas las noticias publicadas, de la más reciente a la más antigua.
 *
 * Se piden 1000 de una vez: el CMS admite hasta 5000 por llamada
 * (`maxLimit` en cms-strapi/config/api.ts) y hoy hay 83.
 */
export async function getNoticias(): Promise<Noticia[]> {
  const datos = await strapiGet<any[]>(
    '/api/noticias?populate=imagen&sort=fecha:desc&pagination[pageSize]=1000'
  );

  if (!Array.isArray(datos)) return [];

  return datos
    .filter((n) => n?.slug)
    .map((n) => ({
      slug: n.slug,
      titulo: n.titulo || '',
      fecha: n.fecha || '',
      resumen: n.resumen || '',
      imagen: mediaUrl(n.imagen) || IMAGEN_POR_DEFECTO,
      contenido: Array.isArray(n.texto) && n.texto.length ? bloquesAMarkdown(n.texto) : n.contenido || '',
      categoria: n.categoria === 'periodico' ? 'periodico' : 'noticia',
    }));
}

// ---------------------------------------------------------------- editor visual → markdown
// Las noticias nuevas se escriben en el editor visual del panel (bloques de Strapi). Se pasan a
// markdown para que todo lo demás —la página, «Descargar PDF», el buscador— las trate igual que a
// las anteriores.
type NodoTexto = { type: 'text'; text: string; bold?: boolean; italic?: boolean; underline?: boolean; strikethrough?: boolean; code?: boolean };
type NodoEnLinea = NodoTexto | { type: 'link'; url: string; children: NodoTexto[] };
type Bloque =
  | { type: 'paragraph' | 'quote'; children: NodoEnLinea[] }
  | { type: 'heading'; level: number; children: NodoEnLinea[] }
  | { type: 'list'; format: 'ordered' | 'unordered'; children: { type: 'list-item'; children: NodoEnLinea[] }[] }
  | { type: 'code'; children: NodoTexto[] }
  | { type: 'image'; image: { url: string; alternativeText?: string | null } };

const escapar = (t: string) => t.replace(/([\\`*_[\]<>])/g, '\\$1');
function marcar(n: NodoTexto): string {
  if (!n.text) return '';
  if (n.code) return '`' + n.text + '`';
  const m = n.text.match(/^(\s*)([\s\S]*?)(\s*)$/)!;
  if (!m[2]) return n.text;
  let t = escapar(m[2]);
  if (n.bold) t = `**${t}**`;
  if (n.italic) t = `*${t}*`;
  if (n.strikethrough) t = `~~${t}~~`;
  if (n.underline) t = `<u>${t}</u>`;
  return m[1] + t + m[3];
}
const enLinea = (hijos: NodoEnLinea[]) =>
  hijos.map((h) => (h.type === 'link' ? `[${h.children.map(marcar).join('')}](${h.url})` : marcar(h))).join('').replace(/\n/g, '  \n');

export function bloquesAMarkdown(bloques: Bloque[]): string {
  return bloques
    .map((b) => {
      switch (b.type) {
        case 'heading': return `${'#'.repeat(Math.min(Math.max(b.level, 2), 4))} ${enLinea(b.children)}`;
        case 'quote': return `> ${enLinea(b.children)}`;
        case 'list': return b.children.map((li, i) => `${b.format === 'ordered' ? `${i + 1}.` : '-'} ${enLinea(li.children)}`).join('\n');
        case 'code': return '```\n' + b.children.map((c) => c.text).join('') + '\n```';
        case 'image': return `![${b.image.alternativeText ?? ''}](${mediaUrl(b.image) ?? b.image.url})`;
        default: return enLinea(b.children);
      }
    })
    .filter((t) => t.trim())
    .join('\n\n');
}

/**
 * Convierte el cuerpo de la noticia a HTML.
 *
 * Usa el mismo motor con el que Astro venía procesando los archivos de texto,
 * para que lo publicado desde el panel se vea exactamente igual que antes.
 * El procesador se crea una sola vez y se reutiliza durante todo el build.
 */
let procesador: Awaited<ReturnType<typeof createMarkdownProcessor>> | null = null;

export async function contenidoAHtml(markdown: string): Promise<string> {
  if (!markdown?.trim()) return '';
  procesador ??= await createMarkdownProcessor({});
  const { code } = await procesador.render(markdown);
  return code;
}
