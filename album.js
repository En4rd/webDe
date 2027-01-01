const params = new URLSearchParams(window.location.search);
const albumId = params.get("album");
const titleNode = document.getElementById("albumTitle");
const dateNode = document.getElementById("albumDate");
const descNode = document.getElementById("albumDescription");
const grid = document.getElementById("photoGrid");
const empty = document.getElementById("emptyState");
const lightbox = document.getElementById("albumLightbox");
const lightboxImage = document.getElementById("lightboxImage");
let lightboxVideo = document.getElementById("lightboxVideo");
const lightboxCaption = document.getElementById("lightboxCaption");
const lightboxCounter = document.getElementById("lightboxCounter");
const lightboxPrev = document.getElementById("lightboxPrev");
const lightboxNext = document.getElementById("lightboxNext");

// Tamaños que se piden a Drive: miniatura en la cuadrícula, foto grande en el visor.
const THUMB_WIDTHS = [360, 540, 720, 1080, 1600];
const PREVIEW_WIDTH = 720;
const thumbnails = new Map(); // foto → su <img> en la cuadrícula
const THUMB_SIZES = "(max-width: 640px) 46vw, (max-width: 1000px) 31vw, 340px";
let photos = [];
let current = -1;
let lastFocus = null;
let pendingAlbum = null;

// Si se llegó desde la línea del tiempo, el botón de regreso vuelve a ella.
if (params.get("desde") === "linea") {
    const backLink = document.querySelector(".album-back");
    if (backLink) {
        backLink.href = "linea-del-tiempo.html";
        backLink.textContent = "← Regresar a la línea del tiempo";
    }
}

function fullWidth() {
    const pixels = Math.max(window.innerWidth, window.innerHeight) * Math.min(window.devicePixelRatio || 1, 3);
    return Math.min(3200, Math.max(1600, Math.ceil(pixels / 200) * 200));
}

function fullSrc(photo) {
    return driveImage(photo.full || photo.src, fullWidth());
}

function preload(index) {
    if (index < 0 || index >= photos.length || isVideoItem(photos[index])) return;
    const image = new Image();
    image.decoding = "async";
    image.src = fullSrc(photos[index]);
}

function preloadNeighbors() {
    preload(current + 1);
    preload(current - 1);
}

// Detiene el video cambiando el reproductor de Drive por uno vacío (no hay otra forma de pausar el iframe).
// Cambiar solo su dirección agregaría pasos al historial y "Atrás" dejaría de cerrar el visor.
function stopVideo() {
    lightboxVideo.hidden = true;
    if (!lightboxVideo.getAttribute("src")) return;
    const empty = lightboxVideo.cloneNode();
    empty.removeAttribute("src");
    lightboxVideo.replaceWith(empty);
    lightboxVideo = empty;
}

function showVideo(item) {
    lightboxImage.hidden = true;
    lightboxImage.removeAttribute("src");
    lightboxVideo.hidden = false;
    lightboxVideo.src = item.video;
}

function showPhoto(index, direction) {
    if (!photos.length) return;
    current = (index + photos.length) % photos.length;
    const photo = photos[current];
    stopVideo();
    lightbox.setAttribute("aria-label", isVideoItem(photo) ? "Video ampliado" : "Fotografía ampliada");
    lightboxCaption.textContent = photo.caption || "";
    lightboxCounter.textContent = (current + 1) + " de " + photos.length;
    const single = photos.length < 2;
    lightboxPrev.hidden = single;
    lightboxNext.hidden = single;
    if (isVideoItem(photo)) {
        showVideo(photo);
        preloadNeighbors();
        return;
    }
    lightboxImage.hidden = false;
    lightboxImage.classList.remove("is-loaded", "from-left", "from-right");
    // Mientras baja la versión grande se muestra la miniatura que ya está en caché.
    const thumbnail = thumbnails.get(photo);
    lightboxImage.src = thumbnail && thumbnail.complete && thumbnail.currentSrc || driveImage(photo.src, PREVIEW_WIDTH);
    // Las vecinas bajan después, para que no le quiten velocidad a la que se está viendo.
    const full = new Image();
    full.onload = () => {
        if (photos[current] !== photo) return;
        lightboxImage.src = full.src;
        preloadNeighbors();
    };
    full.src = fullSrc(photo);
    if (direction) lightboxImage.classList.add(direction > 0 ? "from-right" : "from-left");
    requestAnimationFrame(() => lightboxImage.classList.add("is-loaded"));
    lightboxImage.alt = photo.caption || "Fotografía del álbum";
}

function openLightbox(index) {
    lastFocus = document.activeElement;
    lightbox.classList.add("open");
    lightbox.setAttribute("aria-hidden", "false");
    document.body.classList.add("lightbox-open");
    showPhoto(index, 0);
    lightbox.focus();
    // "Atrás" en el teléfono cierra la foto en lugar de salir del álbum (en la tele ya lo hace tv.js).
    if (!window.Tv) window.history.pushState({ photo: true }, "");
}

function closeLightbox({ fromHistory = false } = {}) {
    if (!lightbox.classList.contains("open")) return;
    lightbox.classList.remove("open");
    lightbox.setAttribute("aria-hidden", "true");
    document.body.classList.remove("lightbox-open");
    lightboxImage.removeAttribute("src");
    stopVideo();
    current = -1;
    if (lastFocus && typeof lastFocus.focus === "function") lastFocus.focus();
    if (!window.Tv && !fromHistory) window.history.back();
    if (pendingAlbum) renderAlbum(pendingAlbum);
}

function renderAlbum(album) {
    document.body.dataset.album = albumTheme(album);
    titleNode.textContent = album.title || "Un recuerdo especial";
    dateNode.textContent = album.date || "Un recuerdo especial";
    descNode.textContent = album.description || "Cada fotografía guarda un pedacito de nuestra historia. 💛";
    document.title = titleNode.textContent + " | Nuestros recuerdos";
    empty.hidden = false;
    empty.textContent = "Cargando recuerdos...";
    photos = Array.isArray(album.photos) ? album.photos : [];
    grid.replaceChildren();
    thumbnails.clear();
    pendingAlbum = null;

    photos.forEach((photo, index) => {
        const video = isVideoItem(photo);
        const figure = document.createElement("figure");
        figure.className = "polaroid" + (video ? " is-video" : "");
        const image = document.createElement("img");
        image.src = driveImage(photo.src, 540);
        const srcset = driveSrcset(photo.src, THUMB_WIDTHS);
        if (srcset) {
            image.srcset = srcset;
            image.sizes = THUMB_SIZES;
            keepSharp(image);
        }
        image.alt = (video ? "Video: " : "") + (photo.caption || album.title || album.id);
        image.loading = index < 3 ? "eager" : "lazy";
        image.decoding = "async";
        image.tabIndex = 0;
        image.setAttribute("role", "button");
        thumbnails.set(photo, image);
        image.addEventListener("click", () => openLightbox(photos.indexOf(photo)));
        image.addEventListener("keydown", (event) => {
            if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                openLightbox(photos.indexOf(photo));
            }
        });
        image.addEventListener("error", () => {
            // Drive tarda un rato en generar la miniatura de un video recién subido: se deja el video con un fondo.
            if (video) {
                image.removeAttribute("srcset");
                image.src = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";
                figure.classList.add("no-thumb");
                return;
            }
            figure.remove();
            photos = photos.filter((item) => item !== photo);
            if (!grid.children.length) {
                empty.hidden = false;
                empty.textContent = "No se pudieron cargar las imágenes. Revisa los archivos del álbum.";
            }
        }, { once: true });
        const caption = document.createElement("figcaption");
        caption.textContent = photo.caption || "";
        if (video) {
            // La miniatura y el botón de reproducir van juntos para centrar el botón sobre la imagen.
            const media = document.createElement("span");
            media.className = "polaroid-media";
            const play = document.createElement("span");
            play.className = "play-badge";
            play.setAttribute("aria-hidden", "true");
            media.append(image, play);
            figure.append(media, caption);
        } else {
            figure.append(image, caption);
        }
        grid.appendChild(figure);
    });

    empty.hidden = photos.length > 0;
    if (!photos.length) empty.textContent = "Aún no hay fotografías ni videos de este momento. Pronto llenaremos este espacio. 💛";
}

/** Drive trajo cambios (una foto nueva, por ejemplo). Con una foto abierta se espera a que la cierren. */
function updateAlbum(albums) {
    const album = albums.find((item) => item.id === albumId);
    if (!album) return;
    if (lightbox.classList.contains("open")) pendingAlbum = album;
    else renderAlbum(album);
}

async function loadAlbum() {
    if (!albumId || !/^[a-zA-Z0-9_-]+$/.test(albumId)) {
        titleNode.textContent = "Recuerdo no encontrado";
        empty.hidden = false;
        empty.textContent = "El enlace del álbum no es válido.";
        return;
    }

    try {
        const isThisAlbum = (item) => item.id === albumId;
        const album = (await loadAlbumsFromDrive({ onUpdate: updateAlbum })).find(isThisAlbum)
            || (await loadAlbumsFromDrive()).find(isThisAlbum); // un álbum recién creado aún no está en lo guardado
        if (!album) {
            titleNode.textContent = "Recuerdo no encontrado";
            empty.hidden = false;
            empty.textContent = "No encontramos este álbum en Google Drive.";
            return;
        }

        renderAlbum(album);
    } catch (error) {
        console.error("Error al cargar el álbum:", error);
        empty.hidden = false;
        empty.textContent = "No pudimos cargar el álbum desde Google Drive. Inténtalo de nuevo en un momento.";
    }
}

lightboxPrev.addEventListener("click", (event) => { event.stopPropagation(); showPhoto(current - 1, -1); });
lightboxNext.addEventListener("click", (event) => { event.stopPropagation(); showPhoto(current + 1, 1); });
document.getElementById("lightboxClose").addEventListener("click", () => closeLightbox());
window.addEventListener("popstate", () => { if (!window.Tv) closeLightbox({ fromHistory: true }); });
// Tocar el fondo oscuro cierra; tocar la foto no.
lightbox.addEventListener("click", (event) => {
    if (event.target === lightbox || event.target.classList.contains("lightbox-stage")) closeLightbox();
});

document.addEventListener("keydown", (event) => {
    if (!lightbox.classList.contains("open")) return;
    if (event.key === "Escape") { event.preventDefault(); closeLightbox(); }
    else if (event.key === "ArrowRight") { event.preventDefault(); showPhoto(current + 1, 1); }
    else if (event.key === "ArrowLeft") { event.preventDefault(); showPhoto(current - 1, -1); }
    else if (event.key === "Tab") {
        // Mantiene el foco dentro del visor.
        const controls = [...lightbox.querySelectorAll("button:not([hidden]), iframe:not([hidden])")];
        const position = controls.indexOf(document.activeElement);
        event.preventDefault();
        controls[(position + (event.shiftKey ? -1 : 1) + controls.length) % controls.length].focus();
    }
});

// Deslizar con el dedo: izquierda/derecha cambia de foto, hacia abajo cierra.
let touchStart = null;
lightbox.addEventListener("touchstart", (event) => {
    if (event.touches.length !== 1) { touchStart = null; return; }
    touchStart = { x: event.touches[0].clientX, y: event.touches[0].clientY, time: Date.now() };
}, { passive: true });
lightbox.addEventListener("touchend", (event) => {
    if (!touchStart) return;
    const dx = event.changedTouches[0].clientX - touchStart.x;
    const dy = event.changedTouches[0].clientY - touchStart.y;
    const quick = Date.now() - touchStart.time < 700;
    touchStart = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.3) showPhoto(current + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
    else if (dy > 90 && Math.abs(dy) > Math.abs(dx) * 1.5 && quick) closeLightbox();
}, { passive: true });

loadAlbum();
