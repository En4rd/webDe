/*
 * Fuente de los álbumes: Google Drive (a través de Apps Script).
 * Pega aquí la URL de tu aplicación web de Apps Script (termina en /exec).
 * Instrucciones completas en drive/README.md.
 */
const ALBUMS_API_URL = "https://script.google.com/macros/s/AKfycbywgfc1XC3d_9J7d_5nNDHCzVXXHQqpgQmk_bizdyX7hSUWH0uqrTcRjFHzI0Bfgx4/exec";

const ALBUMS_CACHE_KEY = "albumsDrive:v2";
const ALBUMS_CACHE_MS = 5 * 60 * 1000;
const ALBUMS_BACKUP_KEY = "albumsDrive:respaldo";
const ALBUMS_TIMEOUT_MS = 10000;

/** true si la página se abrió con ?actualizar: se ignora lo guardado y se lee Drive otra vez. */
const wantsFreshAlbums = () => new URLSearchParams(window.location.search).has("actualizar");

function readAlbumsCache() {
    if (wantsFreshAlbums()) return null;
    try {
        const cached = JSON.parse(sessionStorage.getItem(ALBUMS_CACHE_KEY) || "null");
        if (cached && Date.now() - cached.savedAt < ALBUMS_CACHE_MS && Array.isArray(cached.albums)) return cached.albums;
    } catch (error) { /* sin caché disponible */ }
    return null;
}

function writeAlbumsCache(albums) {
    const value = JSON.stringify({ savedAt: Date.now(), albums });
    try { sessionStorage.setItem(ALBUMS_CACHE_KEY, value); } catch (error) { /* sin caché disponible */ }
    // Respaldo duradero: se usa si Google Drive falla o tarda demasiado.
    try { localStorage.setItem(ALBUMS_BACKUP_KEY, value); } catch (error) { /* sin respaldo disponible */ }
}

function readAlbumsBackup() {
    try {
        const backup = JSON.parse(localStorage.getItem(ALBUMS_BACKUP_KEY) || "null");
        if (backup && Array.isArray(backup.albums)) return backup.albums;
    } catch (error) { /* sin respaldo disponible */ }
    return null;
}

async function fetchAlbums() {
    if (!/^https:\/\/script\.google\.com\//.test(ALBUMS_API_URL)) {
        throw new Error("Falta configurar la URL de Apps Script en albums-source.js.");
    }
    const url = ALBUMS_API_URL + (wantsFreshAlbums() ? "?actualizar=1" : "");
    const controller = typeof AbortController === "function" ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), ALBUMS_TIMEOUT_MS) : null;
    try {
        const response = await fetch(url, { cache: "no-store", signal: controller ? controller.signal : undefined });
        if (!response.ok) throw new Error("Google Drive respondió con el estado " + response.status + ".");
        const data = await response.json();
        if (data.error) throw new Error("Apps Script: " + (data.message || data.error));
        if (!Array.isArray(data.albums)) throw new Error("La respuesta de Drive no tiene álbumes.");
        return data.albums;
    } catch (error) {
        if (error && error.name === "AbortError") throw new Error("Google Drive tardó demasiado en responder.");
        throw error;
    } finally {
        if (timer) clearTimeout(timer);
    }
}

let albumsRequest = null;

/**
 * Devuelve todos los álbumes (incluidos los que aún no tienen fotos). Si Drive falla, usa el último respaldo.
 * Con "onUpdate" no se espera a Drive, que tarda varios segundos: entrega de inmediato lo guardado de la
 * última visita, revisa Drive en segundo plano y llama a onUpdate(álbumes) solo si algo cambió.
 */
function loadAlbumsFromDrive({ onUpdate } = {}) {
    const cached = readAlbumsCache();
    if (cached) return Promise.resolve(normalizeAlbums(cached));
    const saved = onUpdate && !wantsFreshAlbums() ? readAlbumsBackup() : null;
    if (saved) {
        const shown = normalizeAlbums(saved);
        loadAlbumsFromDrive().then((albums) => {
            if (JSON.stringify(albums) !== JSON.stringify(shown)) onUpdate(albums);
        }).catch((error) => console.error("No se pudieron actualizar los álbumes:", error));
        return Promise.resolve(shown);
    }
    if (!albumsRequest) {
        albumsRequest = fetchAlbums().then((albums) => {
            writeAlbumsCache(albums);
            return normalizeAlbums(albums);
        }).catch((error) => {
            const backup = readAlbumsBackup();
            if (backup) {
                console.warn("Se usa el respaldo de álbumes porque Google Drive no respondió:", error);
                return normalizeAlbums(backup);
            }
            throw error;
        }).finally(() => { albumsRequest = null; });
    }
    return albumsRequest;
}

/**
 * Pide a Google Drive la imagen al ancho que realmente se necesita.
 * Las URL de Apps Script terminan en "=w1200"; se cambia ese número.
 */
function driveImage(url, width) {
    if (!url || !/^https:\/\/lh3\.googleusercontent\.com\//.test(url)) return url;
    const clean = url.replace(/=w\d+(-h\d+)?$/, "");
    return clean + "=w" + Math.round(width);
}

/** srcset para una imagen de Drive, en los anchos dados. */
function driveSrcset(url, widths) {
    if (!url || !/^https:\/\/lh3\.googleusercontent\.com\//.test(url)) return "";
    return widths.map((width) => driveImage(url, width) + " " + width + "w").join(", ");
}

/**
 * Las fotos se recortan para llenar su marco (object-fit: cover). Una foto horizontal en un marco
 * vertical necesita más ancho que el marco, o se estira y se ve borrosa. Al cargar se mide la foto
 * y, si hace falta, el navegador baja del srcset una versión más grande.
 */
function keepSharp(image) {
    image.addEventListener("load", () => {
        const box = image.getBoundingClientRect();
        if (!image.srcset || !box.width || !image.naturalHeight) return;
        const needed = box.height * image.naturalWidth / image.naturalHeight;
        if (needed > box.width * 1.05) image.sizes = Math.ceil(needed) + "px";
    }, { once: true });
}

/** true si el elemento del álbum es un video (Apps Script lo marca con type: "video"). */
function isVideoItem(item) {
    return Boolean(item && item.type === "video" && item.video);
}

/** Cuenta fotos y videos: {photos, videos}. */
function countMedia(items) {
    const list = Array.isArray(items) ? items : [];
    const videos = list.filter(isVideoItem).length;
    return { photos: list.length - videos, videos };
}

/** Texto como "12 fotografías y 2 videos". */
function describeMediaCount(items) {
    const { photos, videos } = countMedia(items);
    const parts = [];
    if (photos || !videos) parts.push(photos + (photos === 1 ? " fotografía" : " fotografías"));
    if (videos) parts.push(videos + (videos === 1 ? " video" : " videos"));
    return parts.join(" y ");
}

/* ───────────── Fechas aproximadas en el nombre de la carpeta ─────────────
 * Formatos aceptados al inicio del nombre (después va el título):
 *   2026-09-10            un día exacto
 *   2026-09               un mes
 *   2026                  un año
 *   2016-verano           temporada: primavera, verano, otoño, invierno,
 *                         principios, mediados o finales
 *   2015-11 a 2016-02     un lapso (también "al"); cada extremo en cualquier formato
 *   ~2015-11              "~" o "aprox" al inicio: fecha aproximada
 */
const DATE_MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const DATE_PERIODS = {
    principios: { month: 1, label: "principios de" },
    primavera: { month: 3, label: "la primavera de", plain: "primavera de" },
    mediados: { month: 6, label: "mediados de" },
    verano: { month: 6, label: "el verano de", plain: "verano de" },
    otono: { month: 9, label: "el otoño de", plain: "otoño de" },
    finales: { month: 10, label: "finales de" },
    invierno: { month: 12, label: "el invierno de", plain: "invierno de" }
};
const DATE_POINT = "(\\d{4})(?:-(\\d{1,2})(?:-(\\d{1,2}))?|-(principios|primavera|mediados|verano|otono|otoño|finales|invierno))?";
const DATE_NAME = new RegExp("^\\s*(~|aprox\\.?\\s*)?" + DATE_POINT + "(?:\\s+(?:a|al|hasta)\\s+" + DATE_POINT + ")?(?=[\\s_-]|$)[\\s_-]*(.*)$", "i");

function readDatePoint(year, month, day, period) {
    const y = Number(year);
    if (period) {
        const key = period.toLowerCase().replace("ñ", "n");
        return { year: y, month: DATE_PERIODS[key].month, day: 1, period: key, precision: "period" };
    }
    if (month) {
        const m = Number(month);
        if (m < 1 || m > 12) return null;
        if (day) {
            const d = Number(day);
            if (d < 1 || d > 31) return null;
            return { year: y, month: m, day: d, precision: "day" };
        }
        return { year: y, month: m, day: 1, precision: "month" };
    }
    return { year: y, month: 1, day: 1, precision: "year" };
}

function describeDatePoint(point, withYear = true, forRange = false) {
    const yearText = withYear ? " de " + point.year : "";
    if (point.precision === "day") return point.day + " de " + DATE_MONTHS[point.month - 1] + yearText;
    if (point.precision === "month") return DATE_MONTHS[point.month - 1] + yearText;
    if (point.precision === "period") {
        const period = DATE_PERIODS[point.period];
        return (forRange && period.plain ? period.plain : period.label) + " " + point.year;
    }
    return String(point.year);
}

function describeDateRange(start, end) {
    const sameYear = start.year === end.year;
    if (sameYear && start.precision === "day" && end.precision === "day" && start.month === end.month) {
        return start.day + " al " + end.day + " de " + DATE_MONTHS[start.month - 1] + " de " + start.year;
    }
    if (sameYear && start.precision !== "year" && start.precision !== "period" && end.precision !== "year" && end.precision !== "period") {
        return describeDatePoint(start, false) + " a " + describeDatePoint(end, true);
    }
    return describeDatePoint(start, true, true) + " a " + describeDatePoint(end, true, true);
}

function cleanFolderTitle(value) {
    const text = String(value || "").replace(/[-_]+/g, " ").replace(/\s+/g, " ").trim();
    return text ? text.charAt(0).toLocaleUpperCase("es-MX") + text.slice(1) : "";
}

/** Interpreta el nombre de la carpeta. Devuelve null si no empieza con una fecha. */
function parseFolderDate(folderName) {
    const match = String(folderName || "").match(DATE_NAME);
    if (!match) return null;
    const start = readDatePoint(match[2], match[3], match[4], match[5]);
    const end = match[6] ? readDatePoint(match[6], match[7], match[8], match[9]) : null;
    if (!start || (match[6] && !end)) return null;
    const approx = Boolean(match[1]);
    let text = end ? describeDateRange(start, end) : describeDatePoint(start, true, !approx);
    if (approx) {
        text = end ? "Aproximadamente de " + text
            : start.precision === "period" && DATE_PERIODS[start.period].label.startsWith("el ")
                ? "Alrededor d" + text
                : "Alrededor de " + text;
    }
    const pad = (n) => String(n).padStart(2, "0");
    return {
        title: cleanFolderTitle(match[10]),
        isoDate: start.year + "-" + pad(start.month) + "-" + pad(start.day),
        date: text.charAt(0).toLocaleUpperCase("es-MX") + text.slice(1),
        exact: !approx && !end && start.precision === "day",
        approx,
        range: Boolean(end)
    };
}

/** Aplica las fechas aproximadas y ordena cronológicamente (sin fecha al final). */
function normalizeAlbums(albums) {
    return albums.map((album) => {
        const parsed = parseFolderDate(album.folderName);
        if (!parsed) return album;
        return { ...album, title: parsed.title || album.title || "Un momento especial", isoDate: parsed.isoDate,
            date: parsed.date, dateExact: parsed.exact, dateApprox: parsed.approx, dateRange: parsed.range };
    }).sort((a, b) => (a.isoDate || "9999").localeCompare(b.isoDate || "9999") || String(a.title).localeCompare(String(b.title), "es"));
}

/** Tema de color según el nombre de la carpeta. */
function albumTheme(album) {
    const value = (album.folderName || album.id || "") + " " + (album.title || "");
    if (/viaje|vacacion|aventura/i.test(value)) return "travel";
    if (/cumple|birthday/i.test(value)) return "birthday";
    if (/aniversario|anniversary/i.test(value)) return "anniversary";
    return "romantic";
}

/* ───────────── Lista "Lo que queremos hacer" (también en Drive) ───────────── */
const WISHLIST_KEY_STORAGE = "listaClave";
const WISHLIST_COPY_KEY = "listaRespaldo";
const WISHLIST_TIMEOUT_MS = 20000;

function getWishlistKey() {
    try { return localStorage.getItem(WISHLIST_KEY_STORAGE) || ""; } catch (error) { return ""; }
}

function setWishlistKey(value) {
    try {
        if (value) localStorage.setItem(WISHLIST_KEY_STORAGE, value);
        else localStorage.removeItem(WISHLIST_KEY_STORAGE);
    } catch (error) { /* sin almacenamiento: se pedirá la clave otra vez */ }
}

async function callWishlistApi(options) {
    if (!/^https:\/\/script\.google\.com\//.test(ALBUMS_API_URL)) {
        throw new Error("Falta configurar la URL de Apps Script en albums-source.js.");
    }
    // Solo la lectura tiene límite de tiempo: cortar un guardado dejaría la duda de si se guardó.
    const controller = !options && typeof AbortController === "function" ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), WISHLIST_TIMEOUT_MS) : null;
    let data;
    try {
        const response = await fetch(options ? ALBUMS_API_URL : ALBUMS_API_URL + "?lista=1", options || { cache: "no-store", signal: controller ? controller.signal : undefined });
        if (!response.ok) throw new Error("Google Drive respondió con el estado " + response.status + ".");
        data = await response.json();
    } finally {
        if (timer) clearTimeout(timer);
    }
    if (data.error) {
        const error = new Error(data.message || "No se pudo guardar.");
        error.code = data.error;
        throw error;
    }
    if (Array.isArray(data.items)) {
        try { localStorage.setItem(WISHLIST_COPY_KEY, JSON.stringify(data.items)); } catch (error) { /* sin almacenamiento */ }
    }
    return data;
}

/** La lista como se vio la última vez en este dispositivo (para mostrarla sin esperar a Drive), o null. */
function readWishlistCopy() {
    try {
        const items = JSON.parse(localStorage.getItem(WISHLIST_COPY_KEY) || "null");
        return Array.isArray(items) ? items : null;
    } catch (error) { return null; }
}

/** Devuelve {items: [{id, text, done, createdAt, doneAt}], updatedAt}. */
function loadWishlist() {
    return callWishlistApi();
}

/** Envía una acción (agregar, editar, marcar, borrar, verificar) con la clave guardada. */
function sendWishlistAction(action, key = getWishlistKey()) {
    return callWishlistApi({
        method: "POST",
        // text/plain evita la verificación CORS previa que Apps Script no admite.
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ ...action, clave: key })
    });
}
