/*
 * Fuente de los álbumes: Google Drive (a través de Apps Script).
 * Pega aquí la URL de tu aplicación web de Apps Script (termina en /exec).
 * Instrucciones completas en drive/README.md.
 */
const ALBUMS_API_URL = "https://script.google.com/macros/s/AKfycbywgfc1XC3d_9J7d_5nNDHCzVXXHQqpgQmk_bizdyX7hSUWH0uqrTcRjFHzI0Bfgx4/exec";

const ALBUMS_CACHE_KEY = "albumsDrive:v1";
const ALBUMS_CACHE_MS = 5 * 60 * 1000;

function readAlbumsCache() {
    try {
        const cached = JSON.parse(sessionStorage.getItem(ALBUMS_CACHE_KEY) || "null");
        if (cached && Date.now() - cached.savedAt < ALBUMS_CACHE_MS && Array.isArray(cached.albums)) return cached.albums;
    } catch (error) { /* sin caché disponible */ }
    return null;
}

function writeAlbumsCache(albums) {
    try { sessionStorage.setItem(ALBUMS_CACHE_KEY, JSON.stringify({ savedAt: Date.now(), albums })); }
    catch (error) { /* sin caché disponible */ }
}

/** Devuelve todos los álbumes (incluidos los que aún no tienen fotos). */
async function loadAlbumsFromDrive() {
    const cached = readAlbumsCache();
    if (cached) return cached;

    if (!/^https:\/\/script\.google\.com\//.test(ALBUMS_API_URL)) {
        throw new Error("Falta configurar la URL de Apps Script en albums-source.js.");
    }
    const url = ALBUMS_API_URL + (new URLSearchParams(window.location.search).has("actualizar") ? "?actualizar=1" : "");
    const response = await fetch(url, { cache: "no-store" });
    if (!response.ok) throw new Error("Google Drive respondió con el estado " + response.status + ".");
    const data = await response.json();
    if (data.error) throw new Error("Apps Script: " + data.error);
    if (!Array.isArray(data.albums)) throw new Error("La respuesta de Drive no tiene álbumes.");
    writeAlbumsCache(data.albums);
    return data.albums;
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
    const response = await fetch(options ? ALBUMS_API_URL : ALBUMS_API_URL + "?lista=1", options || { cache: "no-store" });
    if (!response.ok) throw new Error("Google Drive respondió con el estado " + response.status + ".");
    const data = await response.json();
    if (data.error) {
        const error = new Error(data.message || "No se pudo guardar.");
        error.code = data.error;
        throw error;
    }
    return data;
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
