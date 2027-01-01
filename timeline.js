/*
 * Línea del tiempo
 * Cada subcarpeta de la carpeta de Google Drive es un momento (ver albums-source.js).
 *   - Con fotos: la tarjeta abre su álbum.
 *   - Sin fotos todavía: aparece como momento, sin enlace ni leyenda.
 * La fecha sale del nombre de la carpeta (AAAA-MM-DD Título).
 */
const list = document.getElementById("timelineList");
const statusNode = document.getElementById("timelineStatus");
const statsNode = document.getElementById("timelineStats");

const SHORT_MONTHS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

function parseIsoDate(value) {
    const match = String(value || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!match) return null;
    const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    return Number.isNaN(date.getTime()) ? null : date;
}

function iconForTheme(theme) {
    return { travel: "✈", birthday: "✦", anniversary: "♡" }[theme] || "✿";
}

// Apps Script ya entrega las carpetas en orden cronológico (las que no tienen fecha, al final).
function buildEntries(albums) {
    return albums.map((album) => {
        const photos = Array.isArray(album.photos) ? album.photos : [];
        const theme = albumTheme(album);
        const hasPhotos = photos.length > 0;
        return {
            date: parseIsoDate(album.isoDate),
            isoDate: album.isoDate,
            dateText: album.date || "Un momento especial",
            approx: Boolean(album.dateApprox || album.dateRange || (album.isoDate && album.dateExact === false)),
            title: album.title || "Un momento especial",
            description: album.description || "",
            icon: iconForTheme(theme),
            theme,
            albumId: hasPhotos ? album.id : null,
            cover: hasPhotos ? (album.cover || photos[0].src) : "",
            photoCount: countMedia(photos).photos,
            videoCount: countMedia(photos).videos,
            manual: !hasPhotos
        };
    });
}

function createEntry(entry, index) {
    const item = document.createElement("li");
    item.className = "timeline-item " + (index % 2 ? "is-right" : "is-left") + (entry.manual ? " is-manual" : "");
    if (entry.approx) item.classList.add("is-approx");
    item.dataset.theme = entry.theme;
    item.style.setProperty("--delay", Math.min(index, 10) * 70 + "ms");

    const dot = document.createElement("span");
    dot.className = "timeline-dot";
    dot.setAttribute("aria-hidden", "true");
    dot.textContent = entry.icon;

    const card = document.createElement(entry.albumId ? "a" : "article");
    card.className = "timeline-card";
    if (entry.albumId) {
        card.href = "album.html?album=" + encodeURIComponent(entry.albumId) + "&desde=linea";
        card.setAttribute("aria-label", "Abrir álbum " + entry.title);
    }

    const media = document.createElement("div");
    media.className = "timeline-media";
    if (entry.cover) {
        const image = document.createElement("img");
        image.src = driveImage(entry.cover, 360);
        const srcset = driveSrcset(entry.cover, [240, 360, 480, 720, 1080]);
        if (srcset) { image.srcset = srcset; image.sizes = "118px"; keepSharp(image); }
        image.decoding = "async";
        image.alt = "";
        image.loading = "lazy";
        image.addEventListener("error", () => { image.remove(); media.classList.add("is-empty"); }, { once: true });
        media.appendChild(image);
    } else {
        media.classList.add("is-empty");
    }
    const placeholder = document.createElement("span");
    placeholder.className = "timeline-placeholder";
    placeholder.setAttribute("aria-hidden", "true");
    placeholder.textContent = entry.icon;
    media.appendChild(placeholder);

    const body = document.createElement("div");
    body.className = "timeline-body";

    const date = document.createElement("time");
    date.className = "timeline-date";
    date.textContent = entry.dateText;
    if (entry.date) date.dateTime = entry.isoDate;

    const title = document.createElement("h3");
    title.textContent = entry.title;
    body.append(date, title);

    if (entry.description) {
        const description = document.createElement("p");
        description.textContent = entry.description;
        body.appendChild(description);
    }

    // Solo los momentos con fotos llevan el enlace al álbum; los demás no muestran leyenda.
    if (entry.albumId) {
        const action = document.createElement("span");
        action.className = "timeline-action";
        action.innerHTML = "<span></span><b aria-hidden=\"true\">↗</b>";
        const counts = [];
        if (entry.photoCount) counts.push(entry.photoCount + (entry.photoCount === 1 ? " foto" : " fotos"));
        if (entry.videoCount) counts.push(entry.videoCount + (entry.videoCount === 1 ? " video" : " videos"));
        action.firstChild.textContent = counts.length ? "Ver álbum · " + counts.join(" y ") : "Ver álbum";
        body.appendChild(action);
    }

    card.append(media, body);
    item.append(dot, card);
    return item;
}

function createYearMarker(year) {
    const item = document.createElement("li");
    item.className = "timeline-year";
    item.setAttribute("aria-label", "Año " + year);
    const label = document.createElement("span");
    label.textContent = year;
    item.appendChild(label);
    return item;
}

function renderStats(entries) {
    const dated = entries.filter((entry) => entry.date);
    const albumCount = entries.filter((entry) => entry.albumId).length;
    const photoCount = entries.reduce((sum, entry) => sum + entry.photoCount, 0);
    const videoCount = entries.reduce((sum, entry) => sum + (entry.videoCount || 0), 0);
    const parts = [
        [entries.length, entries.length === 1 ? "momento" : "momentos"],
        [albumCount, albumCount === 1 ? "álbum" : "álbumes"],
        [photoCount, photoCount === 1 ? "fotografía" : "fotografías"]
    ];
    if (videoCount) parts.push([videoCount, videoCount === 1 ? "video" : "videos"]);
    statsNode.replaceChildren(...parts.map(([value, label]) => {
        const stat = document.createElement("span");
        const number = document.createElement("b");
        number.textContent = value;
        stat.append(number, " " + label);
        return stat;
    }));
    if (dated.length) {
        const first = dated[0].date;
        const since = document.createElement("span");
        since.textContent = "desde " + SHORT_MONTHS[first.getMonth()] + " " + first.getFullYear();
        statsNode.appendChild(since);
    }
}

function renderTimeline(albums) {
    const entries = buildEntries(albums);
    list.replaceChildren();

    if (!entries.length) {
        statsNode.replaceChildren();
        statusNode.hidden = false;
        statusNode.textContent = "Todavía no hay momentos. Crea una carpeta en Google Drive para empezar nuestra historia. 💛";
        return;
    }

    let currentYear = null;
    entries.forEach((entry, index) => {
        const year = entry.date ? entry.date.getFullYear() : "Sin fecha";
        if (year !== currentYear) {
            list.appendChild(createYearMarker(year));
            currentYear = year;
        }
        list.appendChild(createEntry(entry, index));
    });

    renderStats(entries);
    statusNode.hidden = true;
    requestAnimationFrame(() => list.classList.add("is-ready"));
}

async function loadTimeline() {
    try {
        renderTimeline(await loadAlbumsFromDrive({ onUpdate: renderTimeline }));
    } catch (error) {
        console.error("Error al cargar la línea del tiempo:", error);
        statusNode.textContent = "No pudimos cargar la línea del tiempo desde Google Drive. Inténtalo de nuevo en un momento.";
    }
}

loadTimeline();
