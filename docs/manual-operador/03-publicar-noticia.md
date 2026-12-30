# Capítulo 3 — Publicar una noticia

Las noticias del portal se publican desde el panel. No hace falta tocar código
ni pedirle nada al equipo técnico.

## Dónde están

En el panel, entre a **Contenido del sitio** → sección **Prensa** → grupo
**Noticias**. Ahí aparece el listado completo, de la más reciente a la más
antigua.

Para crear una, pulse **Crear nueva entrada** arriba a la derecha.

La oficina de prensa tiene su propia cuenta, que solo ve las noticias y el
slider de la portada ([capítulo 10](10-autenticacion-strapi.md#b-roles-disponibles)).
Su guía rápida, con capturas en el celular, se entrega aparte.

## Los campos

| Campo | ¿Obligatorio? | Qué va ahí |
|---|---|---|
| **Título** | Sí | El titular completo, tal como debe leerse en el sitio |
| **Fecha de publicación** | Sí | La fecha de la noticia, no la del día en que la carga |
| **Categoría** | Sí | *Noticia* casi siempre. *Periódico* solo para las ediciones del periódico institucional |
| **Resumen** | No | Dos o tres líneas; es lo que se lee en la tarjeta del listado |
| **Imagen principal** | No | La foto de portada. Si la deja vacía se usa la imagen institucional |
| **Contenido** | Sí | El cuerpo de la noticia, en el editor visual (como Word). Se puede pegar desde Word |
| **Contenido (formato anterior)** | — | Solo para las noticias publicadas antes de diciembre de 2026, que guardan aquí su texto en Markdown. En las nuevas se deja vacío |
| **Dirección (slug)** | — | La dirección web. Se genera sola al guardar; no se escribe |

### Sobre el slug

Es la parte final de la dirección: una noticia con slug
`sancion-exfuncionaria-dian` queda publicada en
`www.itrc.gov.co/prensa/noticias/sancion-exfuncionaria-dian`.

Se genera solo a partir del título la primera vez que se guarda la noticia, y
después no cambia aunque se corrija el título: quien haya guardado o compartido
el enlace lo sigue encontrando. Por eso el campo es de solo lectura.

### Sobre la imagen

Formato JPG o WebP, de al menos 800 píxeles de ancho, y por debajo de 500 KB
para que la página cargue rápido.

Si la noticia no tiene foto propia, **deje el campo vacío**. El sitio pone
automáticamente la imagen institucional. No hace falta buscar una imagen de
relleno.

## Ejemplo completo

Supongamos que llega este comunicado para publicar:

> La Agencia ITRC sancionó disciplinariamente a una exfuncionaria de la DIAN
> por hechos relacionados con un presunto fraude en falsos remates. Se adjunta
> una fotografía del edificio de la Agencia.

Así se llena el formulario:

**Título**
```
Agencia ITRC sanciona disciplinariamente a exfuncionaria de la DIAN por hechos
relacionados con un presunto fraude en falsos remates
```

**Slug** — se rellena solo:
```
agencia-itrc-sanciona-disciplinariamente-a-exfuncionaria-de-la-dian
```

**Fecha**: `04/07/2026` — la del comunicado. Con el panel en inglés se escribe
mes/día/año (`07/04/2026`); lo más seguro es elegir el día en el calendario.

**Resumen**
```
La Agencia ITRC profirió dos fallos sancionatorios contra una exservidora
pública de la DIAN: destitución e inhabilidad general por diez años.
```

**Imagen**: se arrastra la fotografía al recuadro.

**Contenido** — el cuerpo, pegado desde Word o escrito en el editor: la ciudad y
la fecha en negrita al inicio («**Bogotá D.C., julio de 2026**»), los párrafos y,
si hace falta, subtítulos como «Las sanciones» o «Qué sigue».

**Categoría**: `noticia`.

Después, **Publicar**.

## Cómo se escribe el contenido

**Contenido** es un editor visual, el mismo de la intranet: el texto se ve con su
formato mientras se escribe. La barra tiene **B** (negrita), *I* (cursiva), U
(subrayado), enlaces, listas y, en el selector de la izquierda, los subtítulos.

### Pegar desde Word

Lo habitual es pegar el texto ya redactado en Word (o en Outlook, Google Docs o
una página web). Al pegar en **Contenido** se conservan los **párrafos**, las
**negritas**, las *cursivas*, los **enlaces**, las **listas** y los **subtítulos**.
No se pegan fotos ni tablas. La conversión la hace
`cms-strapi/src/admin/pegar-en-bloques.ts`.

### Las noticias anteriores

Las noticias publicadas antes de diciembre de 2026 tienen su texto en **Contenido
(formato anterior)**, escrito con símbolos de Markdown (`**negrita**`, `*cursiva*`,
`## Subtítulo`, `[texto](/direccion)`). Para corregir una, se edita ahí mismo; al
pegar en ese campo desde Word el formato también se convierte
(`pegar-desde-word.ts`), y **Modo de vista previa** muestra el resultado.

Si una noticia tiene algo en **Contenido**, el sitio muestra eso; si está vacío,
muestra el formato anterior.

Para insertar una imagen dentro del texto, use el botón de imagen de la barra.
El editor escribe solo la referencia:

```
![Funcionarios en reunión de trabajo](/uploads/nombre-del-archivo.jpg)
```

El texto entre corchetes describe la imagen para quien usa lector de pantalla.
Descríbala en pocas palabras; no lo deje vacío.

## El botón «Descargar PDF»

Al final de cada noticia aparece un botón **Descargar PDF**. Funciona solo, de
una de dos maneras:

- **Si el texto enlaza el comunicado en PDF**, el botón descarga ese archivo.
- **Si no**, el botón abre la ventana del navegador para guardar la noticia como
  PDF, con el logo de la Agencia, el título, la fecha, la imagen y el texto.

Para que descargue el comunicado original:

1. En el panel, abra **Media Library** y suba el PDF del comunicado.
2. Abra el archivo subido y copie su dirección (*Copy link*). Empieza por
   `/uploads/`.
3. En el contenido de la noticia, escriba un enlace con esa dirección:

```
[Descargar el comunicado](/uploads/nombre-del-archivo.pdf)
```

El botón usa el **primer** PDF enlazado en el texto. Si la noticia enlaza varios
documentos, ponga primero el del comunicado.

## Cómo se encuentran las noticias

El listado de `/prensa/noticias` se filtra por **categoría** (Noticias o
Periódico), por **año** y con el buscador por título. Los años del selector
salen solos de las fechas de las noticias publicadas: no hay que configurarlos.
Por eso es importante que la **Fecha** sea la del comunicado.

## Qué pasa al publicar

Al pulsar **Publish**, el sitio se reconstruye solo. La noticia aparece
publicada en **dos o tres minutos**, en tres lugares a la vez:

- El listado de `/prensa/noticias`
- Su propia página, en `/prensa/noticias/<slug>`
- Las "Últimas noticias" de la portada, si es de las tres más recientes

No hay que avisarle a nadie ni ejecutar ningún otro paso.

## Guardar sin publicar

**Save** guarda el trabajo sin que salga al sitio. Sirve para dejar una noticia
a medias y retomarla después. Mientras esté solo guardada, la entrada aparece
marcada como borrador en el listado.

Cuando esté lista, se abre y se pulsa **Publish**.

## Corregir una noticia publicada

Ábrala desde el listado, corrija y pulse **Publish** otra vez. El sitio se
actualiza en los mismos dos o tres minutos.

## Retirar una noticia del sitio

Para que deje de verse sin perderla, use **Unpublish** en el menú de la entrada.
La noticia sale del portal y queda guardada en el panel; se puede volver a
publicar cuando se quiera.

**Borrar** (*Delete*) es distinto: elimina la entrada de forma permanente.
Consulte antes con el equipo técnico: una noticia publicada puede estar
enlazada desde otros sitios.

## El periódico institucional

Las ediciones del Periódico ITRC se publican igual, con dos diferencias:

- La **categoría** es `periodico`, para que aparezcan bajo su propio filtro.
- El **contenido** incluye los botones de descarga y el visor del PDF, que el
  equipo técnico deja preparados en la edición anterior. Lo práctico es abrir
  la edición previa, copiar ese bloque y cambiar el número y el enlace.
