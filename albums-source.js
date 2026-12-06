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
