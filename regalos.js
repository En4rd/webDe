/* Página de los regalos: al tocar uno se abre la caja y después aparece su video (se configuran en cumple.js). */
(function () {
    const { Cumple, CumpleArt } = window;
    const list = document.getElementById("gifts");
    const copy = document.getElementById("giftsCopy");
    const dialog = document.getElementById("giftVideo");
    const title = document.getElementById("giftVideoTitle");
    const frame = document.getElementById("giftVideoFrame");
    const gifts = Cumple.config.regalos;
    const opened = gifts.map((_, index) => Cumple.remembers("regalo-" + index));
    const OPENING_MS = CumpleArt.reduceMotion ? 200 : 1700;
    const letterStage = document.getElementById("letterStage");
    const giftsStage = document.getElementById("giftsStage");
    const envelope = document.getElementById("envelope");
    const letter = document.getElementById("letter");
    const letterTitle = document.getElementById("letterTitle");
    const letterAgain = document.getElementById("letterAgain");
    let locked = null;
    let opening = false;

    function updateCopy() {
        copy.textContent = locked
            ? "Todavía no se pueden abrir. Vuelve cuando el contador llegue a cero."
            : opened.every(Boolean)
                ? "Ya abriste los dos. Puedes volver a ver los videos cuando quieras. Feliz cumpleaños, mi girasol."
                : "Toca un regalo aquí y abre el de verdad al mismo tiempo.";
    }

    /* ───────────── Carta ───────────── */

    function fillLetter() {
        const text = Cumple.config.carta;
        const add = (parent, tag, content) => {
            const node = document.createElement(tag);
            node.textContent = content || "";
            parent.appendChild(node);
            return node;
        };
        const paper = add(letter, "article");
        paper.className = "letter-paper";
        paper.innerHTML = `<svg class="letter-flowers" viewBox="0 0 120 120" aria-hidden="true"><path d="M44 44q22 26 22 72M80 74q-12 14-14 42" fill="none" stroke="#7f9a63" stroke-width="3" stroke-linecap="round"/><path d="M64 92q-20-2-24-16 20-2 24 16z" fill="#8fab72"/>${CumpleArt.sunflower(42, 40, 1.35)}${CumpleArt.sunflower(84, 66, .95)}</svg>`;
        add(paper, "p", text.fecha).className = "letter-date";
        add(paper, "p", text.saludo);
        text.parrafos.forEach((paragraph) => add(paper, "p", paragraph).className = "letter-text");
        add(paper, "p", text.despedida).className = "letter-bye";
        add(paper, "p", text.firma).className = "letter-signature";
        const next = add(letter, "button", "Ver mis regalos");
        next.type = "button";
        next.className = "fiesta-button";
        next.addEventListener("click", () => {
            Cumple.remember("carta");
            showStage("regalos");
            giftsStage.querySelector(".gift").focus({ preventScroll: true });
        });
    }

    /** Etapas de la página: "sobre" (cerrado), "carta" (para leer) o "regalos". */
    function showStage(stage) {
        letterStage.hidden = stage === "regalos";
        giftsStage.hidden = stage !== "regalos";
        envelope.hidden = stage !== "sobre";
        letter.hidden = stage !== "carta";
        letterTitle.hidden = stage === "carta";
        envelope.classList.remove("is-open");
        window.scrollTo(0, 0);
    }

    envelope.addEventListener("click", () => {
        if (envelope.classList.contains("is-open")) return;
        envelope.classList.add("is-open");
        window.setTimeout(() => { showStage("carta"); letter.focus({ preventScroll: true }); }, CumpleArt.reduceMotion ? 100 : 1250);
    });
    letterAgain.addEventListener("click", () => { showStage("carta"); letter.focus({ preventScroll: true }); });

    /** Convierte el enlace configurado en un reproductor, o null si aún no hay video. */
    function createPlayer(link) {
        if (!link) return null;
        const drive = link.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:.*&)?id=)([\w-]+)/);
        const youtube = link.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/))([\w-]{11})/);
        if (drive || youtube) {
            const player = document.createElement("iframe");
            // resourcekey: algunos enlaces de Drive lo necesitan para abrirse sin iniciar sesión.
            const key = link.match(/[?&]resourcekey=([\w-]+)/);
            player.src = drive
                ? "https://drive.google.com/file/d/" + drive[1] + "/preview" + (key ? "?resourcekey=" + key[1] : "")
                : "https://www.youtube-nocookie.com/embed/" + youtube[1] + "?autoplay=1&playsinline=1&rel=0";
            player.allow = "autoplay; fullscreen; encrypted-media";
            player.allowFullscreen = true;
            return player;
        }
        const player = document.createElement("video");
        player.src = link;
        player.controls = true;
        player.playsInline = true;
        return player;
    }

    function showVideo(index) {
        const gift = gifts[index];
        const player = createPlayer(gift.video);
        title.textContent = gift.titulo;
        // Respaldo por si el reproductor de Drive o YouTube no carga dentro de la página.
        const link = document.getElementById("giftVideoLink");
        link.hidden = !(player instanceof HTMLIFrameElement);
        if (!link.hidden) link.href = gift.video;
        frame.className = "gift-video-frame" + (gift.vertical ? " is-vertical" : "") + (player ? "" : " is-empty");
        if (player) {
            player.title = "Video de " + gift.titulo;
            frame.replaceChildren(player);
        } else {
            frame.textContent = "Este video todavía viene en camino. 💛";
        }
        dialog.showModal();
        // Si el navegador no deja empezar solo, quedan los controles para darle reproducir.
        if (player && player.play) player.play().catch(() => {});
    }

    function openGift(index, button) {
        if (locked || opening) return;
        if (button.classList.contains("is-open")) { showVideo(index); return; }
        opening = true;
        button.classList.add("is-open", "is-opening");
        const box = button.getBoundingClientRect();
        window.setTimeout(() => CumpleArt.confetti(document.body, {
            x: (box.left + box.width / 2) / window.innerWidth, y: (box.top + box.height * .45) / window.innerHeight, count: 110, power: .8
        }), CumpleArt.reduceMotion ? 0 : 650);
        window.setTimeout(() => {
            opening = false;
            opened[index] = true;
            Cumple.remember("regalo-" + index);
            button.classList.remove("is-opening");
            button.querySelector(".gift-action").textContent = "Ver el video otra vez";
            updateCopy();
            showVideo(index);
        }, OPENING_MS);
    }

    function render() {
        list.replaceChildren(...gifts.map((gift, index) => {
            const button = document.createElement("button");
            button.type = "button";
            button.className = "gift" + (locked ? " is-locked" : opened[index] ? " is-open" : "");
            button.disabled = locked;
            button.innerHTML = CumpleArt.gift(gift) + '<span class="gift-name"></span><span class="gift-action"></span>';
            button.querySelector(".gift-name").textContent = gift.titulo;
            button.querySelector(".gift-action").textContent = locked ? "Cerrado" : opened[index] ? "Ver el video otra vez" : "Abrir";
            button.addEventListener("click", () => openGift(index, button));
            return button;
        }));
        updateCopy();
    }

    function sync() {
        const next = Cumple.phase() === "antes";
        if (next === locked) return;
        locked = next;
        render();
        letterAgain.hidden = locked;
        // Con candado se ven los regalos cerrados; al desbloquearse, primero va la carta.
        showStage(locked || Cumple.remembers("carta") ? "regalos" : "sobre");
    }

    document.getElementById("giftVideoClose").addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", (event) => { if (event.target === dialog) dialog.close(); });
    // Quitar el reproductor es la única forma segura de detener el video.
    dialog.addEventListener("close", () => frame.replaceChildren());

    // Pasado el cumpleaños se llega aquí desde "Nuestras celebraciones".
    if (Cumple.phase() === "despues") {
        const back = document.getElementById("backLink");
        back.href = Cumple.link("celebraciones.html");
        back.textContent = "← Celebraciones";
    }

    fillLetter();
    sync();
    window.setInterval(sync, 500);
})();
