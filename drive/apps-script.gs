/**
 * Nuestro pequeño universo · Álbumes desde Google Drive
 *
 * Lee la carpeta principal de Drive y entrega los álbumes como JSON para el sitio.
 *   - Cada subcarpeta es un álbum (o un momento de la línea del tiempo).
 *   - Nombre de la subcarpeta: AAAA-MM-DD Título   (ej. "2026-09-10 Boda")
 *   - Descripción del álbum: la descripción de la carpeta en Drive (clic derecho > Información de la carpeta).
 *   - Fotos y videos: se aceptan archivos image/* y video/*. Los videos llevan type: "video",
 *     usan la miniatura que genera Drive y se reproducen con el reproductor de Drive.
 *   - Portada: la foto cuyo nombre empiece con "portada"; si no hay, la primera foto en orden.
 *     Solo si el álbum no tiene fotos se usa la miniatura de un video.
 *   - Una carpeta sin fotos ni videos aparece en la línea del tiempo como momento sin enlace.
 *
 * También guarda "Lo que queremos hacer" (la lista de pendientes) en el archivo
 * _lista-de-deseos.json dentro de la misma carpeta. Para editarla se necesita la clave
 * guardada en Configuración del proyecto > Propiedades del script > CLAVE_LISTA.
 *
 * En ese mismo archivo se guardan los vales del árbol de Navidad que ya se usaron ("vales"),
 * con la misma clave.
 *
 * Instalación: mira drive/README.md.
 */

// ID de la carpeta principal (la parte final del enlace de la carpeta en Drive).
const ROOT_FOLDER_ID = "15LilF4grB3BsJv_fklPHkH-zw2J7bPZs";

// Minutos que se guarda la respuesta en caché. Agrega ?actualizar=1 a la URL para forzar una lectura nueva.
const CACHE_MINUTES = 10;

function doGet(e) {
  const params = (e && e.parameter) || {};
  if (params.lista) return json_(JSON.stringify(safe_(readWishlist_)));
  const cache = CacheService.getScriptCache();
  const cacheKey = "albums-v2"; // cambia el número si cambia el formato de la respuesta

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

/* ───────────── Lista "Lo que queremos hacer" ───────────── */

const WISHLIST_FILE = "_lista-de-deseos.json";
const WISHLIST_MAX_ITEMS = 300;
const WISHLIST_MAX_TEXT = 160;

// El sitio envía {accion, clave, ...} como texto plano (evita la verificación CORS previa).
function doPost(e) {
  return json_(JSON.stringify(safe_(() => {
    const body = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    const expected = PropertiesService.getScriptProperties().getProperty("CLAVE_LISTA");
    if (!expected) throw new Error("Falta configurar CLAVE_LISTA en las propiedades del script.");
    if (String(body.clave || "") !== expected) return { error: "clave", message: "La clave no es correcta." };
    if (body.accion === "verificar") return { ok: true };

    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      const file = wishlistFile_();
      const data = parseWishlist_(file.getBlob().getDataAsString());
      applyWishlistAction_(data, body);
      data.updatedAt = new Date().toISOString();
      file.setContent(JSON.stringify(data, null, 1));
      return data;
    } finally {
      lock.releaseLock();
    }
  })));
}

function readWishlist_() {
  return parseWishlist_(wishlistFile_().getBlob().getDataAsString());
}

function wishlistFile_() {
  const root = DriveApp.getFolderById(ROOT_FOLDER_ID);
  const files = root.getFilesByName(WISHLIST_FILE);
  if (files.hasNext()) return files.next();
  return root.createFile(WISHLIST_FILE, JSON.stringify({ items: [], updatedAt: "" }), MimeType.PLAIN_TEXT);
}

function parseWishlist_(text) {
  try {
    const data = JSON.parse(text);
    if (data && Array.isArray(data.items)) {
      data.vales = data.vales || {}; // { idDelVale: fecha en que se usó }
      return data;
    }
  } catch (error) { /* archivo vacío o dañado: se empieza de nuevo */ }
  return { items: [], vales: {}, updatedAt: "" };
}

function cleanItemText_(value) {
  const text = String(value || "").replace(/\s+/g, " ").trim().slice(0, WISHLIST_MAX_TEXT);
  if (!text) throw new Error("El texto no puede estar vacío.");
  return text;
}

function applyWishlistAction_(data, body) {
  const find = () => {
    const item = data.items.find((entry) => entry.id === body.id);
    if (!item) throw new Error("Ese pendiente ya no existe. Recarga la página.");
    return item;
  };
  switch (body.accion) {
    case "agregar":
      if (data.items.length >= WISHLIST_MAX_ITEMS) throw new Error("La lista está llena.");
      data.items.push({
        id: Utilities.getUuid(),
        text: cleanItemText_(body.text),
        done: false,
        createdAt: new Date().toISOString(),
        doneAt: ""
      });
      break;
    case "editar":
      find().text = cleanItemText_(body.text);
      break;
    case "marcar": {
      const item = find();
      item.done = Boolean(body.done);
      item.doneAt = item.done ? new Date().toISOString() : "";
      break;
    }
    case "borrar":
      find();
      data.items = data.items.filter((entry) => entry.id !== body.id);
      break;
    case "usarVale": {
      const vale = String(body.vale || "");
      if (!/^[a-z0-9-]{1,40}$/.test(vale)) throw new Error("Ese vale no existe.");
      if (!body.usado) delete data.vales[vale];
      else if (!data.vales[vale]) data.vales[vale] = new Date().toISOString();
      break;
    }
    default:
      throw new Error("Acción desconocida.");
  }
}

function safe_(fn) {
  try { return fn(); }
  catch (error) { return { error: "servidor", message: String(error && error.message || error) }; }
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
      const mime = file.getMimeType();
      const isVideo = mime.indexOf("video/") === 0;
      if (!isVideo && mime.indexOf("image/") !== 0) continue;
      photos.push({ fileId: file.getId(), name: file.getName(), isVideo: isVideo });
    }
    photos.sort((a, b) => a.name.localeCompare(b.name, "es", { numeric: true }));

    // La portada prefiere una foto: "portada..." primero, luego la primera foto y, si no hay fotos, el primer video.
    const hasStills = photos.some((photo) => !photo.isVideo);
    const coverIndex = photos.findIndex((photo) => photo.isVideo !== hasStills && /^portada/i.test(photo.name));
    const cover = coverIndex >= 0 ? photos[coverIndex] : (photos.find((photo) => !photo.isVideo) || photos[0]);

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
        .map((photo) => photo.isVideo ? {
          type: "video",
          src: imageUrl_(photo.fileId, 1200), // miniatura generada por Drive
          full: imageUrl_(photo.fileId, 2400),
          video: videoUrl_(photo.fileId),
          caption: captionFromFile_(photo.name)
        } : {
          type: "photo",
          src: imageUrl_(photo.fileId, 1200),
          full: imageUrl_(photo.fileId, 2400),
          caption: captionFromFile_(photo.name)
        })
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

// Reproductor de Drive para incrustar en un iframe (el archivo debe ser visible con el enlace).
function videoUrl_(fileId) {
  return "https://drive.google.com/file/d/" + fileId + "/preview";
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
  albums.forEach((album) => {
    const videos = album.photos.filter((item) => item.type === "video").length;
    Logger.log(album.date + " · " + album.title + " · " + (album.photos.length - videos) + " fotos · " + videos + " videos");
  });
}

// Ejecuta esta función una vez para crear el archivo de la lista y autorizar la escritura en Drive.
function prepararLista() {
  Logger.log(wishlistFile_().getName() + " listo");
}
