/**
 * Etiquetas en español para el panel: convierten el nombre técnico de cada campo
 * («fechaPublicacion», «imageAlt», «linkText») en el texto que ve quien edita
 * («Fecha de publicación», «Descripción de la imagen», «Texto del enlace»).
 *
 * Solo se usan cuando el campo conserva la etiqueta por defecto de Strapi (su propio nombre):
 * una etiqueta escrita a mano en el panel o en `formularios()` no se toca.
 */

/** Nombres completos que no salen bien palabra por palabra (sobre todo los que están en inglés). */
const COMPLETOS: Record<string, string> = {
  title: 'Título', subtitle: 'Subtítulo', description: 'Descripción', descriptions: 'Descripciones',
  name: 'Nombre', label: 'Etiqueta', text: 'Texto', content: 'Contenido', items: 'Elementos',
  image: 'Imagen', imageAlt: 'Descripción de la imagen', imageMobile: 'Imagen para celular', thumbnail: 'Miniatura',
  icon: 'Ícono', icons: 'Íconos', logo: 'Logo', photo: 'Foto', poster: 'Póster', media: 'Archivo',
  link: 'Enlace', links: 'Enlaces', linkText: 'Texto del enlace', url: 'Dirección (URL)', external: 'Abre en otra pestaña',
  date: 'Fecha', startDate: 'Fecha de inicio', endDate: 'Fecha de fin', year: 'Año', anio: 'Año', anios: 'Años',
  location: 'Lugar', address: 'Dirección', city: 'Ciudad', phone: 'Teléfono', email: 'Correo electrónico',
  order: 'Orden', active: 'Activo', featured: 'Destacado', highlighted: 'Destacado', archived: 'Archivado',
  published: 'Publicado', disabled: 'Desactivado', overlay: 'Oscurecer la imagen', autoplay: 'Pasan solos',
  interval: 'Intervalo (milisegundos)', slides: 'Diapositivas', cards: 'Tarjetas', tabs: 'Pestañas',
  sections: 'Secciones', section: 'Sección', category: 'Categoría', file: 'Archivo', filename: 'Nombre del archivo',
  size: 'Tamaño', code: 'Código', mode: 'Modo', display: 'Presentación', schedule: 'Horario', speakers: 'Ponentes',
  inscriptionLink: 'Enlace de inscripción', virtualLink: 'Enlace virtual', main: 'Principal', lead: 'Entradilla',
  intro: 'Introducción', cta: 'Llamado a la acción', bio: 'Biografía', id: 'Identificador', ref: 'Referencia',
  keywords: 'Palabras clave', embed: 'Código para incrustar', video: 'Video', videos: 'Videos', docs: 'Documentos',
  documents: 'Documentos', children: 'Subelementos', branch: 'Rama', toll: 'Línea gratuita', free: 'Gratuita',
  idLogico: 'Identificador lógico', jcatid: 'Categoría en el sitio anterior', jslug: 'Dirección en el sitio anterior',
  origenUrl: 'Dirección en el sitio anterior', filenameOrigen: 'Archivo en el sitio anterior', tamano: 'Tamaño',
  mapa: 'Mapa', waze: 'Enlace de Waze', maps: 'Enlace de Google Maps', lat: 'Latitud', lng: 'Longitud',
  fullName: 'Nombre completo', shortName: 'Nombre corto', shortTitle: 'Título corto', mainMenu: 'Menú principal',
  sectionTitle: 'Título de la sección', sectionDescription: 'Descripción de la sección', sectionIcon: 'Ícono de la sección',
  introTitle: 'Título de la introducción', introTexto: 'Texto de la introducción', introContent: 'Contenido de la introducción',
  introEntidades: 'Introducción a las entidades', introGarantias: 'Introducción a las garantías', introPasos: 'Introducción a los pasos',
  infoCards: 'Tarjetas de información', branchDescriptions: 'Descripciones de las ramas', branchIcons: 'Íconos de las ramas',
  featuredVideo: 'Video destacado', displayMode: 'Modo de presentación', emailNotifications: 'Notificaciones por correo',
  embedUrl: 'Enlace para incrustar', postalCode: 'Código postal', tollFree: 'Línea gratuita', speakersIndex: 'Índice de ponentes',
  speakersLead: 'Entradilla de ponentes', agendaLead: 'Entradilla de la agenda', posterImagen: 'Imagen del póster',
  socialMedia: 'Redes sociales', youtubeId: 'Identificador de YouTube', yearCategoria: 'Año de la categoría',
  pdfSize: 'Tamaño del PDF', pdfNombre: 'Nombre del PDF', pdfPaginas: 'Páginas del PDF', ley1712Url: 'Enlace a la Ley 1712',
  originalUrl: 'Enlace original', dia1: 'Día 1', dia2: 'Día 2', texto2: 'Texto 2', secopI: 'SECOP I', secopII: 'SECOP II',
  secopRef: 'Referencia SECOP', ctaDirectorio: 'Llamado a la acción (directorio)', ctaSection: 'Llamado a la acción (sección)',
  cat: 'Categoría', desc: 'Descripción', n: 'Número', badge: 'Distintivo', albums: 'Álbumes', dashboards: 'Tableros',
  slug: 'Dirección (slug)', galeria: 'Galería', edicion: 'Edición', duracion: 'Duración', transcripcion: 'Transcripción',
  proposito: 'Propósito', comoLoHacemos: 'Cómo lo hacemos', porQue: 'Por qué', queHacemos: 'Qué hacemos',
  quienesSomos: 'Quiénes somos', donde: 'Dónde', enlaceLabel: 'Texto del enlace', fechaAuto: 'Fecha del auto', fechaIso: 'Fecha (ISO)',
  resolucionesSeccion: 'Sección de resoluciones', avisoDestacada: 'Aviso destacado', u: 'U',
  linkUrl: 'Dirección del enlace', mapsUrl: 'Enlace de Google Maps', wazeUrl: 'Enlace de Waze',
};

/** Palabra por palabra: tildes y traducciones. */
const PALABRAS: Record<string, string> = {
  titulo: 'título', subtitulo: 'subtítulo', descripcion: 'descripción', publicacion: 'publicación', fijacion: 'fijación',
  desfijacion: 'desfijación', resolucion: 'resolución', resoluciones: 'resoluciones', informacion: 'información',
  direccion: 'dirección', numero: 'número', num: 'número', codigo: 'código', categoria: 'categoría', categorias: 'categorías',
  pagina: 'página', paginas: 'páginas', linea: 'línea', telefono: 'teléfono', ubicacion: 'ubicación', seccion: 'sección',
  secciones: 'secciones', notificacion: 'notificación', notificaciones: 'notificaciones', definicion: 'definición',
  explicacion: 'explicación', revision: 'revisión', confirmacion: 'confirmación', declaracion: 'declaración',
  contratacion: 'contratación', seleccion: 'selección', motivacion: 'motivación', mision: 'misión', vision: 'visión',
  articulos: 'artículos', imagenes: 'imágenes', imagen: 'imagen', icono: 'ícono', boton: 'botón', area: 'área',
  anio: 'año', anios: 'años', dia: 'día', dias: 'días', termino: 'término', terminos: 'términos', interes: 'interés',
  juridica: 'jurídica', politico: 'político', estrategico: 'estratégico', normativo: 'normativo', pqrs: 'PQRS',
  secop: 'SECOP', suin: 'SUIN', faqs: 'preguntas frecuentes', spi: 'SPI', ebi: 'EBI', iso: 'ISO', pdf: 'PDF',
  ley: 'ley', leyes: 'leyes', tramites: 'trámites', paragrafo: 'parágrafo', organizador: 'organizador', capsulas: 'cápsulas',
  epigrafe: 'epígrafe', periodo: 'periodo', diario: 'diario', anonima: 'anónima', garantias: 'garantías', organigrama: 'organigrama',
  // inglés
  title: 'título', subtitle: 'subtítulo', description: 'descripción', image: 'imagen', link: 'enlace', links: 'enlaces',
  text: 'texto', name: 'nombre', date: 'fecha', start: 'inicio', end: 'fin', label: 'etiqueta', icon: 'ícono', url: 'URL',
  mobile: 'para celular', alt: 'texto alternativo', short: 'corto', full: 'completo', social: 'redes sociales',
  info: 'información', menu: 'menú', index: 'índice', items: 'elementos', file: 'archivo', web: 'web', main: 'principal',
  section: 'sección', sections: 'secciones', content: 'contenido', extras: 'adicionales', extension: 'extensión',
  address: 'dirección', phone: 'teléfono', location: 'lugar', postal: 'postal', photo: 'foto', video: 'video', order: 'orden',
  facebook: 'Facebook', instagram: 'Instagram', linkedin: 'LinkedIn', twitter: 'X (Twitter)', tiktok: 'TikTok', youtube: 'YouTube',
};

/** Primeras palabras que piden «de» antes de la siguiente («fecha de publicación», «número de radicado»). */
const CON_DE = new Set(['fecha', 'fechas', 'número', 'tipo', 'tipos', 'nombre', 'texto', 'archivo', 'lista', 'título',
  'descripción', 'enlace', 'enlaces', 'código', 'valor', 'valores', 'periodo', 'horario', 'línea', 'palabras', 'grupo',
  'grupos', 'criterios', 'fichas', 'ficha', 'imagen', 'imágenes', 'documentos', 'hora', 'año', 'años', 'versiones',
  'resultados', 'pasos', 'opciones', 'datos', 'canales', 'informes', 'planes', 'proyectos', 'procesos', 'escala', 'matriz',
  'caja', 'miga', 'derechos', 'radicado', 'columnas']);
const NO_DE = new Set(['de', 'del', 'la', 'el', 'los', 'las', 'por', 'para', 'en', 'sin', 'con', 'que', 'como', 'lo', 'donde',
  'principal', 'corto', 'completo', 'oficial', 'interno', 'externo', 'externos', 'externas', 'adicional', 'destacada', 'destacado',
  'para celular', 'texto alternativo', 'gratuita', 'legal', 'legales', 'nacional', 'natural', 'original', 'web', 'postal', 'i', 'ii', 'u',
  'corta', 'salarial', 'clave', 'locales', 'relacionado', 'relacionados', 'relacionadas', 'suscrita', 'ejecutivo', 'anónima', 'oficial']);

function palabras(campo: string): string[] {
  return campo
    .replace(/_/g, ' ')
    .replace(/([a-z\d])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .split(/\s+/)
    .filter(Boolean)
    .map((p) => p.toLowerCase());
}

/** Prefijos que agrupan campos de una misma pantalla o bloque: «Bloque: asunto». */
const PREFIJOS = new Set(['bloque', 'pantalla', 'aviso']);

export function etiquetaDe(campo: string): string {
  if (COMPLETOS[campo]) return COMPLETOS[campo];
  let ps = palabras(campo).map((p) => PALABRAS[p] ?? p);
  // «consultaUrl», «costosUrl»: un enlace
  if (ps.length > 1 && ps[ps.length - 1] === 'URL') ps = ['enlace', 'de', ...ps.slice(0, -1)];
  if (ps.length > 1 && PREFIJOS.has(ps[0]!)) {
    const resto = ps.slice(1).join(' ');
    return `${ps[0]!.charAt(0).toUpperCase()}${ps[0]!.slice(1)}: ${resto}`;
  }
  const salida: string[] = [];
  ps.forEach((p, i) => {
    salida.push(p);
    const siguiente = ps[i + 1];
    if (i === 0 && siguiente && CON_DE.has(p) && !NO_DE.has(siguiente)) salida.push('de');
  });
  const texto = salida.join(' ').replace(/\s+/g, ' ').trim();
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}
