const params = new URLSearchParams(window.location.search);
const albumId = params.get("album");
const titleNode = document.getElementById("albumTitle");
const dateNode = document.getElementById("albumDate");
const descNode = document.getElementById("albumDescription");
const grid = document.getElementById("photoGrid");
const empty = document.getElementById("emptyState");
const lightbox = document.getElementById("albumLightbox");
const lightboxImage = document.getElementById("lightboxImage");

// Si se llegó desde la línea del tiempo, el botón de regreso vuelve a ella.
if (params.get("desde") === "linea") {
    const backLink = document.querySelector(".album-back");
    if (backLink) {
        backLink.href = "linea-del-tiempo.html";
        backLink.textContent = "← Regresar a la línea del tiempo";
    }
}

async function readAlbum() {
    const albums = await loadAlbumsFromDrive();
    return albums.find((item) => item.id === albumId) || null;
}

function closeLightbox() {
    lightbox.classList.remove("open");
    lightbox.setAttribute("aria-hidden", "true");
    lightboxImage.removeAttribute("src");
}

function openLightbox(image) {
    lightboxImage.src = image.dataset.full || image.src;
    lightboxImage.alt = image.alt;
    lightbox.classList.add("open");
    lightbox.setAttribute("aria-hidden", "false");
    lightbox.focus();
}

async function loadAlbum() {
    if (!albumId || !/^[a-zA-Z0-9_-]+$/.test(albumId)) {
        titleNode.textContent = "Recuerdo no encontrado";
        empty.hidden = false;
        empty.textContent = "El enlace del álbum no es válido.";
        return;
    }

    try {
        const album = await readAlbum();
        if (!album) {
            titleNode.textContent = "Recuerdo no encontrado";
            empty.hidden = false;
            empty.textContent = "No encontramos este álbum en Google Drive.";
            return;
        }

        document.body.dataset.album = albumTheme(album);
        titleNode.textContent = album.title || "Un recuerdo especial";
        dateNode.textContent = album.date || "Un recuerdo especial";
        descNode.textContent = album.description || "Cada fotografía guarda un pedacito de nuestra historia. 💛";
        document.title = titleNode.textContent + " | Nuestros recuerdos";
        empty.hidden = false;
        empty.textContent = "Cargando fotografías...";
        const photos = Array.isArray(album.photos) ? album.photos : [];
        grid.replaceChildren();

        photos.forEach((photo) => {
            const figure = document.createElement("figure");
            figure.className = "polaroid";
            const image = document.createElement("img");
            image.src = photo.src;
            if (photo.full) image.dataset.full = photo.full;
            image.alt = photo.caption || album.title || album.id;
            image.loading = "lazy";
            image.tabIndex = 0;
            image.addEventListener("click", () => openLightbox(image));
            image.addEventListener("keydown", (event) => {
                if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    openLightbox(image);
                }
            });
            image.addEventListener("error", () => {
                figure.remove();
                if (!grid.children.length) {
                    empty.hidden = false;
                    empty.textContent = "No se pudieron cargar las imágenes. Revisa los archivos del álbum.";
                }
            }, { once: true });
            const caption = document.createElement("figcaption");
            caption.textContent = photo.caption || "";
            figure.append(image, caption);
            grid.appendChild(figure);
        });

        empty.hidden = photos.length > 0;
        if (!photos.length) empty.textContent = "Aún no hay fotografías de este momento. Pronto llenaremos este espacio. 💛";
    } catch (error) {
        console.error("Error al cargar el álbum:", error);
        empty.hidden = false;
        empty.textContent = "No pudimos cargar el álbum desde Google Drive. Inténtalo de nuevo en un momento.";
    }
}

lightbox.addEventListener("click", closeLightbox);
lightbox.addEventListener("keydown", (event) => {
    if (event.key === "Escape" || event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        closeLightbox();
    }
});
document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && lightbox.classList.contains("open")) closeLightbox();
});

loadAlbum();
