/*
 * Nuestro 2026: los momentos del año con sus fotos y, al final, un brindis.
 * Se abre cuando el contador de Año Nuevo llega a cero. Los textos se editan en cumple.js.
 * Las fotos salen de los álbumes de Google Drive: nada se guarda en el repositorio.
 */
(function () {
    const { Cumple, CumpleArt, CuentaRegresiva } = window;
    const config = Cumple.config.recuerdo;
    const newYear = Date.parse(Cumple.config.anioNuevo);
    const year = Number(Cumple.config.anioNuevo.slice(0, 4)) - 1;
    const byId = (id) => document.getElementById(id);
    const stages = [...document.querySelectorAll("[data-stage]")];
    const sky = byId("constellation");
    const photoStack = byId("photos");
    const toast = document.querySelector(".toast");
    const PHOTOS_PER_MOMENT = 3;

    let moments = config.momentos.map((item) => ({ ...item, photos: [] }));
    let mediaCount = null;
    let current = 0;
    let front = 0;

    /* ───────────── Momentos y fotos ───────────── */

    const simplify = (text) => String(text || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
    const dayNumber = (iso) => Date.parse(iso + "T00:00:00Z") / 86400000;

    /** Las fotos elegidas por su nombre; si no hay (o cambiaron de nombre), algunas repartidas del álbum. */
    function choosePhotos(album, names = []) {
        const stills = (album.photos || []).filter((item) => !isVideoItem(item));
        const chosen = names.map((name) => stills.find((item) => simplify(item.caption) === simplify(name))).filter(Boolean);
        if (chosen.length) return chosen;
        const count = Math.min(PHOTOS_PER_MOMENT, stills.length);
        return Array.from({ length: count }, (_, i) => stills[Math.floor((i * stills.length) / count)]);
    }

    /** Une los momentos de cumple.js con los álbumes del año; un álbum nuevo se agrega solo. */
    function mergeAlbums(albums) {
        const ofYear = albums.filter((album) => String(album.isoDate).startsWith(year + "-"));
        const list = config.momentos.map((item) => ({ ...item, photos: [], album: ofYear.find((album) => album.isoDate === item.fecha) || null }));
        const used = new Set(list.map((item) => item.album));
        ofYear.filter((album) => !used.has(album)).forEach((album) => {
            // Un álbum con un día de diferencia (la noche del 24 y Navidad, por ejemplo) es el mismo momento.
            const near = [...list].reverse().find((item) => !item.album && Math.abs(dayNumber(item.fecha) - dayNumber(album.isoDate)) <= 1);
            if (near) near.album = album;
            else list.push({ fecha: album.isoDate, fechaTexto: album.date, titulo: album.title, frase: album.description || config.fraseNueva, photos: [], album });
        });
        list.forEach((item) => { if (item.album) item.photos = choosePhotos(item.album, item.fotos); });
        mediaCount = countMedia(ofYear.flatMap((album) => album.photos || []));
        moments = list.sort((a, b) => a.fecha.localeCompare(b.fecha));
    }

    const ready = loadAlbumsFromDrive().then(mergeAlbums)
        .catch((error) => console.warn("El recuerdo se muestra sin fotos:", error))
        .finally(drawConstellation);

    function preload(index) {
        ((moments[index] || {}).photos || []).forEach((photo) => { new Image().src = driveImage(photo.src, 900); });
    }

    /* ───────────── Constelación ───────────── */

    function drawConstellation() {
        // Contorno del corazón; las estrellas se reparten a la misma distancia una de otra.
        const outline = Array.from({ length: 361 }, (_, degree) => {
            const t = (degree * Math.PI) / 180;
            return [100 + 89.6 * Math.sin(t) ** 3, 80 - 5.6 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))];
        });
        const lengths = [0];
        outline.slice(1).forEach(([x, y], i) => lengths.push(lengths[i] + Math.hypot(x - outline[i][0], y - outline[i][1])));
        const points = moments.map((_, i) => {
            const target = (i / moments.length) * lengths[360];
            return outline[lengths.findIndex((length) => length >= target)].map((value) => value.toFixed(1));
        });
        sky.innerHTML = points.map(([x, y], i) => {
            const [endX, endY] = points[(i + 1) % points.length];
            return `<line pathLength="1" x1="${x}" y1="${y}" x2="${endX}" y2="${endY}"/>`;
        }).join("") + points.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3"/>`).join("");
    }

    function lightStars(count, complete) {
        sky.querySelectorAll("circle").forEach((star, i) => {
            star.classList.toggle("is-on", i < count);
            star.classList.toggle("is-now", !complete && i === count - 1);
        });
        sky.querySelectorAll("line").forEach((line, i) => line.classList.toggle("is-on", complete || i < count - 1));
    }

    /* ───────────── Etapas ───────────── */

    function showStage(name, focus = true) {
        stages.forEach((stage) => { stage.hidden = stage.dataset.stage !== name; });
        sky.classList.toggle("is-hidden", name !== "momento" && name !== "cielo");
        sky.classList.toggle("is-full", name === "cielo");
        window.scrollTo(0, 0);
        const title = stages.find((stage) => !stage.hidden).querySelector("h1, h2");
        if (focus) title.focus({ preventScroll: true });
        if (window.Tv) Tv.focusMain();
    }

    function arrangePhotos() {
        const cards = [...photoStack.children];
        cards.forEach((card, i) => card.style.setProperty("--n", (i - front + cards.length) % cards.length));
        const caption = cards.length ? cards[front].textContent : "";
        photoStack.disabled = cards.length < 2;
        photoStack.setAttribute("aria-label", `Foto ${front + 1} de ${cards.length}` + (caption ? `: ${caption}` : "") + (cards.length > 1 ? ". Ver la siguiente" : ""));
        document.querySelector(".moment").classList.toggle("no-photos", !cards.length);
        // Sin fotos (o si ninguna cargó) se muestra el dibujo del momento.
        const drawing = cards.length ? "" : momentSymbol(moments[current]);
        byId("symbol").innerHTML = drawing;
        byId("symbol").hidden = !drawing;
    }

    function showMoment(index) {
        current = index;
        front = 0;
        const moment = moments[index];
        const [, month, day] = moment.fecha.split("-").map(Number);
        byId("momentDate").textContent = moment.fechaTexto || `${day} de ${DATE_MONTHS[month - 1]}`;
        byId("momentTitle").textContent = moment.titulo;
        byId("momentText").textContent = moment.frase;
        photoStack.replaceChildren(...moment.photos.map((photo, i) => {
            const card = document.createElement("span");
            card.className = "polaroid";
            card.style.cssText = `--turn:${[-2, 5, -7][i % 3]}deg;--dx:${i % 2 ? 26 : -26}px`;
            const image = document.createElement("img");
            image.alt = "";
            image.addEventListener("error", () => { card.remove(); front = 0; arrangePhotos(); }, { once: true });
            image.src = driveImage(photo.src, 900);
            const caption = document.createElement("span");
            caption.textContent = photo.caption || "";
            card.append(image, caption);
            return card;
        }));
        arrangePhotos();
        lightStars(index + 1, false);
        preload(index + 1);
        // Reinicia la animación de entrada en cada momento.
        const stage = document.querySelector(".moment");
        stage.style.animation = "none";
        void stage.offsetWidth;
        stage.style.animation = "";
        showStage("momento");
    }

    function showSky() {
        const together = Math.round(dayNumber(`${year + 1}-01-01`) - dayNumber(config.juntosDesde));
        const parts = [`${together} días juntos`, `${moments.length} momentos`];
        if (mediaCount && mediaCount.photos) parts.push(`${mediaCount.photos} fotos`);
        byId("skyText").textContent = `${parts.slice(0, -1).join(", ")} y ${parts[parts.length - 1]}. ${config.cielo.texto}`;
        lightStars(moments.length, true);
        prepareFilm();
        showStage("cielo");
    }

    function showToast() {
        toast.classList.remove("is-done");
        byId("toastTitle").textContent = config.brindis.titulo;
        byId("glasses").disabled = false;
        showStage("brindis");
    }

    function clink() {
        if (toast.classList.contains("is-done")) return;
        toast.classList.add("is-done");
        byId("glasses").disabled = true;
        byId("toastTitle").textContent = config.brindis.final;
        byId("toastTitle").focus({ preventScroll: true });
        if (window.Tv) Tv.focusMain();
        window.setTimeout(() => {
            CumpleArt.confetti(document.body, { y: .5, count: 120 });
            startFireworks();
        }, CumpleArt.reduceMotion ? 0 : 450);
    }

    /* ───────────── Una última cosa más ───────────── */

    const surprise = config.sorpresa || {};
    const film = byId("film");
    let player = null;
    let seen = false;

    /** Crea el reproductor antes de tiempo para que el video ya vaya cargando durante el brindis. */
    function prepareFilm() {
        if (player || !surprise.video) return;
        player = Cumple.player(surprise.video);
        player.title = "Video";
        if (!(player instanceof HTMLVideoElement)) return;
        player.preload = "auto";
        player.addEventListener("playing", () => film.classList.add("is-playing"));
        player.addEventListener("ended", () => film.close());
        player.addEventListener("error", filmFailed);
    }

    function filmFailed() {
        byId("filmWait").textContent = "El video no cargó. Revisa el internet o ábrelo aquí abajo.";
        film.classList.add("is-failed");
        byId("filmLink").hidden = false;
    }

    function showSurprise() {
        prepareFilm();
        showStage("sorpresa");
    }

    /** La estrella se abre hasta llenar la pantalla. El toque permite que el video empiece con sonido. */
    function openFilm(event) {
        if (speech && !speech.src) speech.src = voice.audio;
        const isFile = player instanceof HTMLVideoElement;
        const box = event.currentTarget.getBoundingClientRect();
        film.style.setProperty("--x", `${box.left + box.width / 2}px`);
        film.style.setProperty("--y", `${box.top + box.height / 2}px`);
        film.className = "film" + (player && !isFile ? " is-embed" : "");
        byId("filmLink").hidden = !player || isFile;
        byId("filmLink").href = surprise.video || "#";
        byId("filmWait").textContent = player ? "Ya casi…" : "Este video todavía viene en camino. 💛";
        byId("filmFrame").replaceChildren(...(player ? [player] : []));
        film.showModal();
        if (!isFile) return;
        // En la tele OK pausa o sigue el video; sin esto el foco queda en la ✕ y OK lo cerraría.
        if (window.Tv) player.focus({ preventScroll: true });
        // Si falló antes de tiempo (sin internet, por ejemplo), se intenta de nuevo.
        if (player.error) player.load();
        player.currentTime = 0;
        // Si el navegador no deja empezar solo, quedan los controles para darle reproducir.
        player.play().catch(() => { if (!player.error) film.classList.add("is-playing"); });
    }

    /** Al terminar o cerrar el video se vuelve al brindis, con los fuegos artificiales. */
    function leaveFilm() {
        if (player instanceof HTMLVideoElement) player.pause();
        byId("filmFrame").replaceChildren();
        seen = true;
        byId("toSurprise").textContent = "Ver el video";
        if (voice.audio || Cumple.isPreview) showVoice();
        else returnToToast();
    }

    function returnToToast() {
        showStage("brindis");
        startFireworks();
    }

    /* ───────────── Su voz ───────────── */

    const voice = config.voz || {};
    const speech = voice.audio ? new Audio() : null;
    const levels = window.VOZ_ONDA || "";
    const LEVELS_PER_SECOND = 20;
    let talking = false;
    let awake = null;

    /** Volumen (0 a 1) del audio en ese segundo. Sin audio todavía, uno inventado para la vista previa. */
    function voiceLevel(seconds) {
        if (!levels) return Math.max(0, Math.sin(seconds * 1.7)) * (.55 + .45 * Math.sin(seconds * 13) * Math.sin(seconds * 7.3));
        const at = seconds * LEVELS_PER_SECOND;
        const value = (index) => (parseInt(levels[index], 36) || 0) / 35;
        return value(Math.floor(at)) + (value(Math.floor(at) + 1) - value(Math.floor(at))) * (at % 1);
    }

    function setTalking(on) {
        talking = on;
        byId("voicePlay").classList.toggle("is-on", on);
        byId("voicePlay").setAttribute("aria-label", on ? "Pausar" : "Escuchar");
    }

    /** Mientras suena el audio la pantalla del teléfono no se apaga. */
    async function keepAwake(on) {
        try {
            if (on && !awake && navigator.wakeLock) {
                awake = await navigator.wakeLock.request("screen");
                awake.addEventListener("release", () => { awake = null; });
                if (speech.paused) await awake.release();
            } else if (!on && awake) await awake.release();
        } catch (error) { /* el navegador no lo permite: se apaga como siempre */ }
    }

    function updateClock() {
        const total = speech.duration;
        if (!Number.isFinite(total)) return;
        const text = (seconds) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
        byId("voiceTime").hidden = false;
        byId("voiceSeek").max = Math.floor(total);
        byId("voiceSeek").value = speech.currentTime;
        byId("voiceSeek").style.setProperty("--done", `${(speech.currentTime / total) * 100}%`);
        byId("voiceSeek").setAttribute("aria-valuetext", `${text(speech.currentTime)} de ${text(total)}`);
        byId("voiceClock").textContent = `${text(speech.currentTime)} / ${text(total)}`;
    }

    function showVoice() {
        byId("voiceNote").textContent = voice.audio ? "" : "Vista previa: aquí va a ir tu audio. 💛";
        showStage("voz");
        drawWave();
    }

    function toggleVoice() {
        if (!speech) { setTalking(!talking); return; }
        if (!speech.paused) { speech.pause(); return; }
        byId("voiceNote").textContent = "";
        if (speech.error) speech.load();
        speech.play().catch(() => { if (speech.error) voiceFailed(); });
    }

    function voiceFailed() {
        setTalking(false);
        byId("voiceNote").textContent = "El audio no cargó. Revisa el internet y tócalo otra vez.";
    }

    function drawWave() {
        const stage = document.querySelector(".voice");
        const canvas = byId("voiceWave");
        const context = canvas.getContext("2d");
        const LINES = [["#ffd45e", 1, 0, 3.4], ["#ff9aa8", .72, 1.9, 2.4], ["#9fc0ff", .5, 3.7, 2]];
        let level = 0;
        let phase = 0;
        let last = performance.now();

        function frame(time) {
            if (stage.hidden) return;
            const step = Math.min(.05, Math.max(0, (time - last) / 1000));
            last = time;
            const target = talking ? voiceLevel(speech ? speech.currentTime : time / 1000) : 0;
            // Sube rápido con la voz y baja con suavidad.
            level += (target - level) * (1 - Math.exp(-step * (target > level ? 22 : 9)));
            if (!CumpleArt.reduceMotion) phase += step * (1.4 + level * 5);

            const ratio = window.Tv ? 1 : Math.min(window.devicePixelRatio || 1, 2);
            const width = canvas.clientWidth;
            const height = canvas.clientHeight;
            if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
                canvas.width = Math.round(width * ratio);
                canvas.height = Math.round(height * ratio);
            }
            context.setTransform(ratio, 0, 0, ratio, 0, 0);
            context.clearRect(0, 0, width, height);
            context.lineCap = "round";
            context.lineJoin = "round";
            [...LINES].reverse().forEach(([color, size, shift, thickness]) => {
                const reach = (height / 2 - 8) * (.05 + level * .95) * size;
                context.beginPath();
                for (let x = 0; x <= width; x += 3) {
                    const along = x / width;
                    // Las puntas quedan quietas y el centro es lo que más se mueve.
                    const taper = Math.sin(Math.PI * along) ** 2;
                    const wave = Math.sin(along * 15 - phase * 2.2 + shift) * .7 + Math.sin(along * 27 - phase * 3.1 + shift * 2) * .3;
                    context.lineTo(x, height / 2 + wave * taper * reach);
                }
                context.strokeStyle = color;
                context.lineWidth = thickness;
                context.globalAlpha = size === 1 ? 1 : .75;
                context.shadowColor = color;
                context.shadowBlur = window.Tv ? 0 : 6 + level * 16;
                context.stroke();
            });
            requestAnimationFrame(frame);
        }
        requestAnimationFrame(frame);
    }

    function move(step) {
        const next = current + step;
        if (next < 0) showStage("portada");
        else if (next < moments.length) showMoment(next);
        else showSky();
    }

    /* ───────────── Copas y fuegos artificiales ───────────── */

    function glasses() {
        const glass = (x, side) => `<g class="glass glass-${side}"><path d="M${x - 24} 96l5 82q2 26 19 26t19-26l5-82z" fill="#fff" opacity=".13"/><path d="M${x - 22} 122l4 56q2 23 18 23t18-23l4-56z" fill="#f3c552"/><path d="M${x - 22} 122h44l-.8 10h-42.4z" fill="#fff0bd"/>
            ${[-9, 6, -2, 11, 1].map((dx, i) => `<circle class="bubble" style="--i:${i}" cx="${x + dx}" cy="190" r="${1.6 + (i % 3) * .5}" fill="#fff8dc"/>`).join("")}
            <path d="M${x - 24} 96l5 82q2 26 19 26t19-26l5-82zM${x} 204v78M${x - 25} 286q25-10 50 0z" fill="none" stroke="#fff4d4" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/><path d="M${x - 15} 108l3 52" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".5"/></g>`;
        const rays = Array.from({ length: 9 }, (_, i) => `<path d="M150 60v-24" transform="rotate(${-80 + i * 20} 150 92)"/>`).join("");
        return `<svg viewBox="40 24 220 272" aria-hidden="true">${glass(105, "left")}${glass(195, "right")}<g class="clink" stroke="#ffe7a6" stroke-width="4" stroke-linecap="round">${rays}</g></svg>`;
    }

    function star() {
        const points = Array.from({ length: 10 }, (_, i) => {
            const angle = (Math.PI * i) / 5 - Math.PI / 2;
            const reach = i % 2 ? 15 : 32;
            return `${(Math.cos(angle) * reach).toFixed(1)},${(Math.sin(angle) * reach).toFixed(1)}`;
        }).join(" ");
        const rays = Array.from({ length: 12 }, (_, i) => `<path d="M0-${i % 2 ? 44 : 42}v-${i % 2 ? 5 : 12}" transform="rotate(${i * 30})"/>`).join("");
        return `<g class="star-rays" stroke="#ffe7a6" stroke-width="2.6" stroke-linecap="round">${rays}</g><polygon class="star-body" points="${points}" fill="#ffd45e" stroke="#ffd45e" stroke-width="9" stroke-linejoin="round"/>`;
    }

    let fireworksOn = false;

    function startFireworks() {
        if (fireworksOn || CumpleArt.reduceMotion) return;
        fireworksOn = true;
        const COLORS = ["#ffd76a", "#fff1b8", "#ff7d92", "#8fb4ff", "#7fe0c3"];
        const canvas = byId("fireworks");
        const context = canvas.getContext("2d");
        const random = (min, max) => Math.random() * (max - min) + min;
        let sparks = [];
        let last = performance.now();
        let nextBurst = 0;
        let width = 0;
        let height = 0;

        function resize() {
            width = canvas.clientWidth;
            height = canvas.clientHeight;
            const ratio = window.Tv ? Tv.ratio(width) : Math.min(window.devicePixelRatio || 1, 2);
            canvas.width = Math.round(width * ratio);
            canvas.height = Math.round(height * ratio);
            context.setTransform(ratio, 0, 0, ratio, 0, 0);
            context.lineCap = "round";
        }

        function burst() {
            const x = random(.06, .94) * width;
            const y = random(.08, .5) * height;
            const color = COLORS[Math.floor(random(0, COLORS.length))];
            const reach = Math.min(width, height) * random(.45, .7);
            const count = (width < 600 ? 46 : 80) * (window.Tv ? Tv.share : 1);
            for (let i = 0; i < count; i += 1) {
                const angle = (Math.PI * 2 * i) / count;
                const speed = reach * (i % 3 ? random(.9, 1.1) : random(.4, .7));
                sparks.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, age: 0, life: random(1.2, 2), color: i % 3 ? color : "#fff1b8" });
            }
        }

        function frame(time) {
            // Al salir del brindis se detienen y se limpia el cielo.
            if (toast.hidden || !toast.classList.contains("is-done")) {
                context.clearRect(0, 0, width, height);
                fireworksOn = false;
                return;
            }
            const step = Math.min(window.Tv ? Tv.maxStep : .04, Math.max(0, (time - last) / 1000));
            last = time;
            if (canvas.clientWidth !== width || canvas.clientHeight !== height) resize();
            if (time > nextBurst) { burst(); nextBurst = time + random(650, 1500); }
            context.clearRect(0, 0, width, height);
            const drag = Math.exp(-2.1 * step);
            sparks = sparks.filter((spark) => {
                spark.age += step;
                spark.vx *= drag;
                spark.vy = spark.vy * drag + 70 * step;
                spark.x += spark.vx * step;
                spark.y += spark.vy * step;
                context.globalAlpha = Math.max(0, Math.min(1, (1 - spark.age / spark.life) * 1.6)) * .85;
                context.strokeStyle = spark.color;
                context.lineWidth = window.Tv ? 3.6 : 2.4;
                context.beginPath();
                context.moveTo(spark.x - spark.vx * .07, spark.y - spark.vy * .07);
                context.lineTo(spark.x, spark.y);
                context.stroke();
                return spark.age < spark.life;
            });
            requestAnimationFrame(frame);
        }
        requestAnimationFrame(frame);
    }

    /* ───────────── Inicio ───────────── */

    const emphasize = (node, text) => {
        // Lo que va entre *asteriscos* se resalta.
        node.replaceChildren(...text.split("*").map((part, i) => {
            if (i % 2 === 0) return document.createTextNode(part);
            const em = document.createElement("em");
            em.textContent = part;
            return em;
        }));
    };

    emphasize(byId("introTitle"), config.portada.titulo);
    byId("introText").append(...config.portada.parrafos.map((text) => {
        const paragraph = document.createElement("p");
        paragraph.textContent = text;
        return paragraph;
    }));
    byId("skyTitle").textContent = config.cielo.titulo;
    byId("toToast").textContent = `Brindar por el ${year + 1}`;
    byId("toastText").textContent = config.brindis.texto;
    byId("toastSign").textContent = config.brindis.firma;
    emphasize(byId("voiceTitle"), voice.titulo || "");
    byId("voicePlay").innerHTML = '<svg viewBox="0 0 48 48" aria-hidden="true"><path class="icon-play" d="M18 12.5v23l19-11.5z"/><path class="icon-pause" d="M17 13v22M31 13v22"/></svg>';
    emphasize(byId("surpriseTitle"), surprise.texto || "");
    // Las palabras aparecen de una en una.
    let word = 0;
    byId("surpriseTitle").replaceChildren(...[...byId("surpriseTitle").childNodes].flatMap((node) =>
        node.textContent.split(/(\s+)/).filter(Boolean).map((text) => {
            if (!text.trim()) return document.createTextNode(" ");
            const span = document.createElement(node.nodeName === "EM" ? "em" : "span");
            span.textContent = text;
            span.style.setProperty("--i", word++);
            return span;
        })));
    byId("surpriseHint").textContent = surprise.pista || "";
    byId("surpriseStar").firstElementChild.innerHTML = star();
    // En la vista previa se muestra aunque el video todavía no esté puesto.
    byId("toSurprise").hidden = !surprise.video && !Cumple.isPreview;
    byId("glasses").innerHTML = glasses();
    byId("sky").innerHTML = Array.from({ length: 70 }, () =>
        `<i style="--x:${(Math.random() * 100).toFixed(1)};--y:${(Math.random() * 90).toFixed(1)};--s:${(1 + Math.random() * 2).toFixed(1)}"></i>`).join("");
    drawConstellation();

    byId("start").addEventListener("click", async () => {
        const button = byId("start");
        const label = button.textContent;
        button.disabled = true;
        button.textContent = "Juntando las fotos…";
        await ready;
        button.disabled = false;
        button.textContent = label;
        showMoment(0);
    });
    byId("next").addEventListener("click", () => move(1));
    byId("previous").addEventListener("click", () => move(-1));
    byId("toToast").addEventListener("click", showToast);
    byId("cheers").addEventListener("click", clink);
    byId("glasses").addEventListener("click", clink);
    byId("toSurprise").addEventListener("click", (event) => (seen ? openFilm(event) : showSurprise()));
    byId("surpriseStar").addEventListener("click", openFilm);
    byId("filmClose").addEventListener("click", () => film.close());
    film.addEventListener("close", leaveFilm);
    byId("voicePlay").addEventListener("click", toggleVoice);
    byId("voiceBack").addEventListener("click", () => { if (speech) speech.pause(); setTalking(false); returnToToast(); });
    if (speech) {
        speech.addEventListener("playing", () => setTalking(true));
        ["pause", "ended", "waiting"].forEach((type) => speech.addEventListener(type, () => setTalking(false)));
        speech.addEventListener("play", () => keepAwake(true));
        ["pause", "ended"].forEach((type) => speech.addEventListener(type, () => keepAwake(false)));
        ["loadedmetadata", "timeupdate", "seeked"].forEach((type) => speech.addEventListener(type, updateClock));
        byId("voiceSeek").addEventListener("input", (event) => { speech.currentTime = Number(event.target.value); });
        document.addEventListener("visibilitychange", () => { if (!document.hidden && !speech.paused) keepAwake(true); });
    }
    byId("again").addEventListener("click", () => showStage("portada"));
    photoStack.addEventListener("click", () => {
        front = (front + 1) % photoStack.children.length;
        arrangePhotos();
    });
    document.addEventListener("keydown", (event) => {
        if (document.querySelector(".moment").hidden || event.altKey || event.ctrlKey || event.metaKey) return;
        if (event.key === "ArrowRight") move(1);
        if (event.key === "ArrowLeft") move(-1);
    });

    // Pasado el 1 de enero se llega aquí desde "Nuestras celebraciones".
    if (Cumple.now() >= Date.parse(Cumple.config.anioNuevoFin)) {
        byId("backLink").href = "celebraciones.html" + (Cumple.isPreview ? window.location.search : "");
        byId("backLink").textContent = "← Celebraciones";
    }

    const isOpen = () => Cumple.now() >= newYear;
    if (isOpen()) {
        showStage("portada", false);
    } else {
        const countdown = byId("lockedCountdown");
        countdown.innerHTML = CuentaRegresiva.html("Tiempo que falta para abrirlo");
        showStage("cerrado", false);
        const tick = () => {
            if (isOpen()) { window.clearInterval(timer); showStage("portada"); return; }
            CuentaRegresiva.update(countdown, newYear - Cumple.now());
        };
        const timer = window.setInterval(tick, 250);
        tick();
    }
})();
