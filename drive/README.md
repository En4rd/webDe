# Álbumes desde Google Drive

Las fotos ya no viven en el repositorio. El sitio las lee de una carpeta de Google Drive:

```
Nuestro pequeño universo · Álbumes/        ← carpeta principal (compartida con enlace)
├── 2026-07-11 Nuestro comienzo/           ← sin fotos: sale en la línea del tiempo como momento, sin enlace
├── 2026-09-10 Boda/                       ← con fotos: es un álbum
│   ├── 1 Que hermosa sonrisa.jpeg
│   └── 2 Conexión.jpeg
├── 2026-10-08 Horneando/
└── 2026-11-06 Primer viaje/
```

## Reglas de las carpetas

| Qué | Cómo |
|---|---|
| Nuevo álbum o momento | Crea una subcarpeta llamada `AAAA-MM-DD Título`. |
| Fecha aproximada | En lugar del día puedes poner solo el mes (`2015-11 Título`), solo el año (`2016 Título`) o una temporada (`2016-verano Título`; también primavera, otoño, invierno, principios, mediados, finales). |
| Lapso de tiempo | Dos fechas con "a": `2015-11 a 2016-02 Título`, o `2026-12-24 al 2026-12-26 Título`. |
| "Más o menos" | Un `~` al inicio: `~2015-11 Título` se muestra como "Alrededor de noviembre de 2015". |
| Fotos | Súbelas dentro. Se ordenan por nombre (`1 ...`, `2 ...`). El número del principio no aparece en el pie de foto. |
| Calidad | Sube el archivo original desde la galería, no el que llegó por WhatsApp (lo reduce a 1600 px y lo comprime). Para mejorar una foto que ya está: clic derecho → Información del archivo → Administrar versiones → Subir nueva versión; conserva su nombre y su lugar. |
| Videos | Súbelos igual que las fotos (`.mp4`, `.mov`, etc.); se mezclan con las fotos según su nombre. En el álbum se ven con un botón ▶ y se reproducen dentro del visor con el reproductor de Google Drive. Recién subido, Drive tarda unos minutos en procesarlo: mientras tanto se ve un fondo oscuro sin miniatura y puede que todavía no se reproduzca. |
| Pie de foto | El nombre del archivo sin el número ni la extensión: `3 Momento de descanso.jpeg` → "Momento de descanso". |
| Portada | Nombra una foto `portada.jpeg`. Si no hay, se usa la primera foto. Un video solo es portada si el álbum no tiene fotos (se usa su miniatura). |
| Descripción | En Drive: clic derecho en la carpeta → **Información de la carpeta** → **Descripción**. |
| Momento sin fotos | Una carpeta vacía. Cuando subas fotos o videos, se convierte en álbum sola. |
| Ocultar una carpeta | Empieza su nombre con `_` (por ejemplo `_borradores`). |
| Colores | Si el nombre incluye *viaje*, *cumple* o *aniversario*, el álbum usa ese tema de color. |

Los cambios se ven en el sitio en unos 10 minutos (por la caché). Para verlos al instante, abre cualquier página del sitio con `?actualizar` al final, por ejemplo `linea-del-tiempo.html?actualizar`.

## Instalación (una sola vez)

1. **Comparte la carpeta principal.** En Drive: clic derecho → Compartir → Acceso general → *Cualquier persona con el enlace* → *Lector*. Es necesario para que el sitio pueda mostrar las fotos. Las subcarpetas y fotos nuevas heredan este permiso.
2. **Copia el ID de la carpeta.** Es la parte final del enlace: `https://drive.google.com/drive/folders/`**`ESTE_TEXTO`**.
3. **Crea el script.** Ve a <https://script.google.com> → *Nuevo proyecto*. Borra lo que trae y pega el contenido de `drive/apps-script.gs`. En `ROOT_FOLDER_ID` pega el ID del paso 2. Guarda.
4. **Autoriza.** Arriba elige la función `probar` y presiona *Ejecutar*. Google te pedirá permiso para leer tu Drive (aparece "Google no ha verificado esta app": entra en *Configuración avanzada* → *Ir al proyecto*). En el registro deberías ver tus álbumes.
5. **Publica.** *Implementar* → *Nueva implementación* → tipo *Aplicación web*:
   - Ejecutar como: **Yo**
   - Quién tiene acceso: **Cualquier usuario**

   Copia la URL que termina en `/exec`.
6. **Conecta el sitio.** En `albums-source.js`, reemplaza `PEGA_AQUI_LA_URL_DE_APPS_SCRIPT` por esa URL. Haz commit y push.

Si más adelante cambias el código del script, usa *Implementar* → *Gestionar implementaciones* → editar → *Nueva versión*, así la URL no cambia.

## Lista "Algo nuevo" (lo que queremos hacer)

La lista se edita desde el sitio (`lista.html`) y se guarda en el archivo `_lista-de-deseos.json` dentro de la carpeta principal. El script lo crea solo la primera vez. No lo borres ni lo edites a mano.

- **Ver la lista:** cualquiera que abra el sitio.
- **Editarla** (agregar, marcar, cambiar texto, borrar): hay que escribir la palabra clave una vez en cada dispositivo.

### Configurar la palabra clave (una sola vez)

1. En script.google.com abre el proyecto y ve a **Configuración del proyecto** (el engrane de la izquierda).
2. Baja hasta **Propiedades del script** → **Agregar propiedad del script**.
3. Propiedad: `CLAVE_LISTA`. Valor: la palabra que quieran usar. Guarda.

4. En el editor elige la función `prepararLista` y presiona **Ejecutar** una vez. Crea el archivo de la lista y le da al script permiso para escribir en Drive (acepta los permisos que pida Google).

La clave no está en el código del sitio ni en GitHub, solo en tu proyecto de Apps Script. Si la cambias, cada dispositivo la pedirá de nuevo.

### Actualizar el script

Cuando cambie `drive/apps-script.gs`, pega el código nuevo en el editor y guarda. Después ve a **Implementar → Gestionar implementaciones** → ✏️ editar → en *Versión* elige **Nueva versión** → **Implementar**. La URL `/exec` se mantiene igual.

## Vales del árbol de Navidad

Los vales usados se guardan en el mismo archivo de la lista y con la misma palabra clave. Hasta que publiques la versión del script que los conoce, el árbol funciona igual pero sin el botón "Usar este vale".

## Privacidad

- El script se ejecuta con tu cuenta. Solo **lee** los álbumes; lo único que escribe es el archivo `_lista-de-deseos.json` (la lista y los vales usados).
- Las fotos y videos son visibles para quien tenga el enlace de cada uno. No aparecen en buscadores, pero tampoco son privadas.
- Las fotos que antes estaban en el repositorio se quitaron, pero siguen en el historial de Git de commits anteriores.
