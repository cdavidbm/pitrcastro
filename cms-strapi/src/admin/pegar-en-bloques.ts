/**
 * Pegar desde Word (o desde una página web, Google Docs, Outlook) en los campos de texto
 * enriquecido del panel (editor de bloques).
 *
 * El editor, al pegar, se queda solo con el texto: separa bien los párrafos pero pierde
 * negrillas, cursivas, subrayados, enlaces, listas y títulos. Aquí se lee la versión con formato
 * del portapapeles, se convierte a los bloques del editor y se le entrega como si se hubiera
 * copiado desde el propio editor, que así lo inserta con su formato.
 *
 * Solo actúa sobre el editor de bloques y cuando el portapapeles trae formato; en cualquier otro
 * caso (o ante cualquier sorpresa) se pega como siempre.
 */

type Texto = { type: 'text'; text: string; bold?: true; italic?: true; underline?: true };
type Enlace = { type: 'link'; url: string; children: Texto[] };
type EnLinea = Texto | Enlace;
type Bloque =
  | { type: 'paragraph'; children: EnLinea[] }
  | { type: 'heading'; level: 2 | 3 | 4; children: EnLinea[] }
  | { type: 'list'; format: 'ordered' | 'unordered'; children: { type: 'list-item'; children: EnLinea[] }[] };

type Marcas = { bold?: true; italic?: true; underline?: true };

const BLOQUES = new Set(['P', 'DIV', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'LI', 'UL', 'OL', 'TABLE', 'TR', 'TD', 'TH', 'BLOCKQUOTE', 'SECTION', 'ARTICLE']);
const IGNORAR = new Set(['STYLE', 'SCRIPT', 'META', 'LINK', 'TITLE', 'XML', 'IMG', 'svg']);

const estilo = (el: Element) => (el.getAttribute('style') ?? '').toLowerCase();

function marcasDe(el: Element, previas: Marcas): Marcas {
  const s = estilo(el);
  const m: Marcas = { ...previas };
  // Google Docs envuelve todo en <b style="font-weight:normal">
  if (/font-weight\s*:\s*(normal|400)/.test(s)) delete m.bold;
  else if (el.tagName === 'B' || el.tagName === 'STRONG' || /font-weight\s*:\s*(bold|[6-9]00)/.test(s)) m.bold = true;
  if (el.tagName === 'I' || el.tagName === 'EM' || /font-style\s*:\s*italic/.test(s)) m.italic = true;
  if (el.tagName === 'U' || /text-decoration[^;]*underline/.test(s)) m.underline = true;
  return m;
}

function enLinea(nodo: Node, marcas: Marcas, salida: EnLinea[]) {
  if (nodo.nodeType === Node.TEXT_NODE) {
    const text = (nodo.textContent ?? '').replace(/\s+/g, ' ').replace(/ /g, ' ');
    if (text) salida.push({ type: 'text', text, ...marcas });
    return;
  }
  if (nodo.nodeType !== Node.ELEMENT_NODE) return;
  const el = nodo as Element;
  if (IGNORAR.has(el.tagName) || /mso-list\s*:\s*ignore/.test(estilo(el))) return; // viñetas que Word escribe a mano
  if (el.tagName === 'BR') {
    salida.push({ type: 'text', text: '\n', ...marcas });
    return;
  }
  const href = el.tagName === 'A' ? el.getAttribute('href') : null;
  if (href && !href.startsWith('#')) {
    const hijos: EnLinea[] = [];
    el.childNodes.forEach((n) => enLinea(n, marcas, hijos));
    const textos = hijos.filter((h): h is Texto => h.type === 'text');
    if (textos.some((t) => t.text.trim())) salida.push({ type: 'link', url: href, children: textos });
    return;
  }
  const m = marcasDe(el, marcas);
  el.childNodes.forEach((n) => enLinea(n, m, salida));
}

/** Quita los espacios de los bordes y une textos vecinos con las mismas marcas. */
function limpiar(hijos: EnLinea[]): EnLinea[] {
  const unidos: EnLinea[] = [];
  for (const h of hijos) {
    const prev = unidos[unidos.length - 1];
    if (h.type === 'text' && prev?.type === 'text' && !!prev.bold === !!h.bold && !!prev.italic === !!h.italic && !!prev.underline === !!h.underline) prev.text += h.text;
    else unidos.push(h.type === 'text' ? { ...h } : h);
  }
  const primero = unidos[0];
  if (primero?.type === 'text') primero.text = primero.text.replace(/^\s+/, '');
  const ultimo = unidos[unidos.length - 1];
  if (ultimo?.type === 'text') ultimo.text = ultimo.text.replace(/\s+$/, '');
  return unidos.filter((h) => h.type !== 'text' || h.text);
}

const tieneTexto = (hijos: EnLinea[]) => hijos.some((h) => (h.type === 'text' ? h.text.trim() : h.children.some((t) => t.text.trim())));

export function aBloques(html: string): Bloque[] {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const bloques: Bloque[] = [];
  const item = (format: 'ordered' | 'unordered', children: EnLinea[]) => {
    const prev = bloques[bloques.length - 1];
    if (prev?.type === 'list' && prev.format === format) prev.children.push({ type: 'list-item', children });
    else bloques.push({ type: 'list', format, children: [{ type: 'list-item', children }] });
  };

  const recorrer = (padre: Element, lista: 'ordered' | 'unordered' | null) => {
    let suelto: EnLinea[] = [];
    const cerrar = () => {
      const c = limpiar(suelto);
      if (tieneTexto(c)) bloques.push({ type: 'paragraph', children: c });
      suelto = [];
    };
    for (const hijo of Array.from(padre.childNodes)) {
      const el = hijo.nodeType === Node.ELEMENT_NODE ? (hijo as Element) : null;
      if (!el || !BLOQUES.has(el.tagName)) {
        enLinea(hijo, {}, suelto);
        continue;
      }
      cerrar();
      const tag = el.tagName;
      if (tag === 'UL' || tag === 'OL') { recorrer(el, tag === 'UL' ? 'unordered' : 'ordered'); continue; }
      const contieneBloques = Array.from(el.children).some((n) => BLOQUES.has(n.tagName));
      if (contieneBloques && tag !== 'LI') { recorrer(el, lista); continue; }
      const c: EnLinea[] = [];
      enLinea(el, {}, c);
      const children = limpiar(c);
      if (!tieneTexto(children)) continue;
      if (/^H[1-6]$/.test(tag)) {
        const level = Math.min(Math.max(Number(tag[1]), 2), 4) as 2 | 3 | 4;
        bloques.push({ type: 'heading', level, children: children.map((h) => (h.type === 'text' ? { type: 'text', text: h.text } : h)) as EnLinea[] });
      } else if (tag === 'LI') item(lista ?? 'unordered', children);
      else if (/MsoListParagraph/i.test(el.getAttribute('class') ?? '')) item('unordered', children);
      else bloques.push({ type: 'paragraph', children });
    }
    cerrar();
  };
  recorrer(doc.body, null);
  return bloques;
}

let instalado = false;

export function instalarPegadoEnBloques() {
  if (instalado || typeof document === 'undefined') return;
  instalado = true;
  document.addEventListener(
    'paste',
    (ev) => {
      if ((ev as ClipboardEvent & { _deWord?: true })._deWord) return;
      const objetivo = ev.target as Element | null;
      const editor = objetivo?.closest?.('[data-slate-editor="true"]') as HTMLElement | null;
      const html = ev.clipboardData?.getData('text/html');
      if (!editor || !html) return;
      let bloques: Bloque[];
      try {
        bloques = aBloques(html);
      } catch {
        return;
      }
      if (!bloques.length) return;
      // Se entrega al editor como un fragmento suyo: así lo inserta con su formato
      const datos = new DataTransfer();
      datos.setData('application/x-slate-fragment', window.btoa(encodeURIComponent(JSON.stringify(bloques))));
      datos.setData('text/plain', ev.clipboardData?.getData('text/plain') ?? '');
      ev.preventDefault();
      ev.stopImmediatePropagation();
      const entrada = new InputEvent('beforeinput', { inputType: 'insertFromPaste', dataTransfer: datos, bubbles: true, cancelable: true });
      editor.dispatchEvent(entrada);
    },
    true,
  );
}
