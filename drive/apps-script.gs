/**
 * Nuestro pequeño universo · Álbumes desde Google Drive
 *
 * Lee la carpeta principal de Drive y entrega los álbumes como JSON para el sitio.
 *   - Cada subcarpeta es un álbum (o un momento de la línea del tiempo).
 *   - Nombre de la subcarpeta: AAAA-MM-DD Título   (ej. "2026-09-10 Boda")
 *   - Descripción del álbum: la descripción de la carpeta en Drive (clic derecho > Información de la carpeta).
 *   - Portada: la imagen cuyo nombre empiece con "portada"; si no hay, la primera en orden.
 *   - Una carpeta sin fotos aparece en la línea del tiempo como "Fotos pronto".
 *
 * Instalación: mira drive/README.md.
 */

// ID de la carpeta principal (la parte final del enlace de la carpeta en Drive).
const ROOT_FOLDER_ID = "15LilF4grB3BsJv_fklPHkH-zw2J7bPZs";

// Minutos que se guarda la respuesta en caché. Agrega ?actualizar=1 a la URL para forzar una lectura nueva.
const CACHE_MINUTES = 10;

function doGet(e) {
  const params = (e && e.parameter) || {};
  const cache = CacheService.getScriptCache();
  const cacheKey = "albums-v1";

  if (!params.actualizar) {
    const cached = readCache_(cache, cacheKey);
    if (cached) return json_(cached);
  }

  let payload;
  try {
    payload = JSON.stringify({ albums: readAlbums_(), generatedAt: new Date().toISOString() });
    writeCache_(cache, cacheKey, payload);
  } catch (error) {
    payload = JSON.stringify({ error: String(error && error.message || error) });
  }
  return json_(payload);
}

function readAlbums_() {
  const root = DriveApp.getFolderById(ROOT_FOLDER_ID);
  const folders = root.getFolders();
  const albums = [];
  const usedIds = {};

  while (folders.hasNext()) {
    const folder = folders.next();
    const name = folder.getName().trim();
    if (!name || name.charAt(0) === "_" || name.charAt(0) === ".") continue; // _borradores, etc. se ignoran

    const parsed = parseName_(name);
    let id = slug_(name) || folder.getId();
    if (usedIds[id]) id += "-" + folder.getId().slice(0, 6);
    usedIds[id] = true;

    const photos = [];
    const files = folder.getFiles();
    while (files.hasNext()) {
      const file = files.next();
      if (file.getMimeType().indexOf("image/") !== 0) continue;
      photos.push({ fileId: file.getId(), name: file.getName() });
    }
    photos.sort((a, b) => a.name.localeCompare(b.name, "es", { numeric: true }));

    const coverIndex = photos.findIndex((photo) => /^portada/i.test(photo.name));
    const cover = coverIndex >= 0 ? photos[coverIndex] : photos[0];

    albums.push({
      id: id,
      folderName: name,
      title: parsed.title,
      isoDate: parsed.isoDate,
      date: parsed.displayDate,
      description: folder.getDescription() || "",
      cover: cover ? imageUrl_(cover.fileId, 800) : "",
      photos: photos
        .filter((photo, index) => index !== coverIndex || photos.length === 1)
        .map((photo) => ({
          src: imageUrl_(photo.fileId, 1200),
          full: imageUrl_(photo.fileId, 2400),
          caption: captionFromFile_(photo.name)
        }))
    });
  }

  albums.sort((a, b) => (a.isoDate || "9999").localeCompare(b.isoDate || "9999") || a.title.localeCompare(b.title, "es"));
  return albums;
}

function parseName_(name) {
  const MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  const match = name.match(/^(\d{4})-(\d{2})-(\d{2})[\s_-]*(.*)$/);
  if (!match) return { title: cleanText_(name), isoDate: "", displayDate: "" };
  const month = Number(match[2]);
  const day = Number(match[3]);
  const valid = month >= 1 && month <= 12 && day >= 1 && day <= 31;
  return {
    title: cleanText_(match[4]) || "Un momento especial",
    isoDate: valid ? match[1] + "-" + match[2] + "-" + match[3] : "",
    displayDate: valid ? day + " de " + MONTHS[month - 1] + " de " + match[1] : ""
  };
}

function cleanText_(value) {
  const text = String(value || "").replace(/[-_]+/g, " ").replace(/\s+/g, " ").trim();
  return text.charAt(0).toLocaleUpperCase("es-MX") + text.slice(1);
}

function captionFromFile_(fileName) {
  const base = fileName.replace(/\.[^.]+$/, "");
  return cleanText_(base.replace(/^\d+\s*[.)_-]?\s*/, "")); // "1.Noche-de-Pizza" -> "Noche de Pizza"
}

function slug_(value) {
  return value.normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
}

function imageUrl_(fileId, width) {
  return "https://lh3.googleusercontent.com/d/" + fileId + "=w" + width;
}

function json_(text) {
  return ContentService.createTextOutput(text).setMimeType(ContentService.MimeType.JSON);
}

// CacheService guarda máximo 100 KB por clave: se parte en trozos.
function writeCache_(cache, key, text) {
  const size = 90000;
  const parts = Math.ceil(text.length / size);
  const values = { [key + ":n"]: String(parts) };
  for (let i = 0; i < parts; i++) values[key + ":" + i] = text.slice(i * size, (i + 1) * size);
  cache.putAll(values, CACHE_MINUTES * 60);
}

function readCache_(cache, key) {
  const parts = Number(cache.get(key + ":n") || 0);
  if (!parts) return null;
  const keys = [];
  for (let i = 0; i < parts; i++) keys.push(key + ":" + i);
  const values = cache.getAll(keys);
  if (Object.keys(values).length !== parts) return null;
  return keys.map((k) => values[k]).join("");
}

// Ejecuta esta función una vez desde el editor para autorizar el acceso a Drive y ver el resultado en el registro.
function probar() {
  const albums = readAlbums_();
  Logger.log(albums.length + " álbumes encontrados");
  albums.forEach((album) => Logger.log(album.date + " · " + album.title + " · " + album.photos.length + " fotos"));
}
