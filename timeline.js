/*
 * Línea del tiempo
 * Cada subcarpeta de la carpeta de Google Drive es un momento (ver albums-source.js).
 *   - Con fotos: la tarjeta abre su álbum.
 *   - Sin fotos todavía: aparece como "Fotos pronto" y no abre nada.
 * La fecha sale del nombre de la carpeta (AAAA-MM-DD Título).
 */
const list = document.getElementById("timelineList");
const statusNode = document.getElementById("timelineStatus");
const statsNode = document.getElementById("timelineStats");

const MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const SHORT_MONTHS = ["ENE", "FEB", "MAR", "ABR", "MAY", "JUN", "JUL", "AGO", "SEP", "OCT", "NOV", "DIC"];

function parseIsoDate(value) {
    const match = String(value || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!match) return null;
    const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    return Number.isNaN(date.getTime()) ? null : date;
}

function formatDate(date) {
    return date.getDate() + " de " + MONTHS[date.getMonth()] + " de " + date.getFullYear();
}

function iconForTheme(theme) {
    return { travel: "✈", birthday: "✦", anniversary: "♡" }[theme] || "✿";
}

function buildEntries(albums) {
    const entries = albums.map((album) => {
        const photos = Array.isArray(album.photos) ? album.photos : [];
        const theme = albumTheme(album);
        const hasPhotos = photos.length > 0;
        return {
            date: parseIsoDate(album.isoDate),
            title: album.title || "Un momento especial",
            description: album.description || "",
            icon: iconForTheme(theme),
            theme,
            albumId: hasPhotos ? album.id : null,
            cover: hasPhotos ? (album.cover || photos[0].src) : "",
            photoCount: photos.length,
            manual: !hasPhotos
        };
    });

    // Orden cronológico; los momentos sin fecha van al final.
    return entries.sort((a, b) => {
        if (!a.date && !b.date) return a.title.localeCompare(b.title, "es");
        if (!a.date) return 1;
        if (!b.date) return -1;
        return a.date - b.date;
    });
}

function createEntry(entry, index) {
    const item = document.createElement("li");
    item.className = "timeline-item " + (index % 2 ? "is-right" : "is-left") + (entry.manual ? " is-manual" : "");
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
        image.src = entry.cover;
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
    if (entry.date) {
        date.dateTime = entry.date.toISOString().slice(0, 10);
        date.textContent = formatDate(entry.date);
    } else {
        date.textContent = "Un momento especial";
    }

    const title = document.createElement("h3");
    title.textContent = entry.title;
    body.append(date, title);

    if (entry.description) {
        const description = document.createElement("p");
        description.textContent = entry.description;
        body.appendChild(description);
    }

    const action = document.createElement("span");
    action.className = "timeline-action";
    if (entry.albumId) {
        action.innerHTML = "<span></span><b aria-hidden=\"true\">↗</b>";
        action.firstChild.textContent = entry.photoCount
            ? "Ver álbum · " + entry.photoCount + (entry.photoCount === 1 ? " foto" : " fotos")
            : "Ver álbum";
    } else {
        action.classList.add("is-pending");
        action.textContent = "Fotos pronto ✧";
    }
    body.appendChild(action);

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
    const parts = [
        [entries.length, entries.length === 1 ? "momento" : "momentos"],
        [albumCount, albumCount === 1 ? "álbum" : "álbumes"],
        [photoCount, photoCount === 1 ? "fotografía" : "fotografías"]
    ];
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
        since.textContent = "desde " + SHORT_MONTHS[first.getMonth()].toLowerCase() + " " + first.getFullYear();
        statsNode.appendChild(since);
    }
}

async function renderTimeline() {
    try {
        const entries = buildEntries(await loadAlbumsFromDrive());
        list.replaceChildren();

        if (!entries.length) {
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
    } catch (error) {
        console.error("Error al cargar la línea del tiempo:", error);
        statusNode.textContent = "No pudimos cargar la línea del tiempo desde Google Drive. Inténtalo de nuevo en un momento.";
    }
}

renderTimeline();
