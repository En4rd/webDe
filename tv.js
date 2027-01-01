/*
 * El sitio en la tele
 * Se activa solo cuando el navegador dice que es una tele. Si una tele no lo dice,
 * basta con entrar una vez a nuestrouniverso.site/tv y ese aparato lo recuerda (?tv=0 lo apaga).
 *   - Flechas del control: mueven el foco a lo que esté más cerca en esa dirección, o bajan la página.
 *   - OK / Enter: abre. Atrás: cierra la foto o vuelve a la página anterior.
 * En el celular y la computadora este archivo no hace nada.
 */
(function setupTv() {
    const STORAGE = "modoTele";
    const TV_AGENT = /smart-?tv|vidaa|hisense|tizen.+tv|web0s|webos\.tv|netcast|android tv|google ?tv|googletv|\baft[a-z]+\d*\b|bravia|hbbtv|viera|crkey|\btv\b/i;
    const root = document.documentElement;

    function isTv() {
        const asked = new URLSearchParams(window.location.search).get("tv");
        try {
            if (asked !== null) localStorage.setItem(STORAGE, asked === "0" ? "0" : "1");
            const saved = localStorage.getItem(STORAGE);
            if (saved !== null) return saved === "1";
        } catch (error) { /* sin almacenamiento */ }
        if (asked !== null) return asked !== "0";
        return TV_AGENT.test(navigator.userAgent);
    }

    if (!isTv()) return;
    root.classList.add("tv");

    // Unas teles dicen medir 960 px de ancho y otras 1920: así el texto se ve del mismo tamaño en todas.
    let zoom = 1;
    function fitZoom() {
        zoom = Math.max(1, Math.round((window.innerWidth / 1280) * 100) / 100);
        root.style.setProperty("--tv-zoom", zoom);
    }
    fitZoom();
    window.addEventListener("resize", fitZoom);

    const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),textarea:not([disabled]),select:not([disabled]),summary,iframe,video[controls],[tabindex="0"]';
    const DIRECTIONS = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
    let lastRect = null;
    let lastLayer = null;
    let zoomIsInRects = null;

    // Los navegadores de teles viejas miden los elementos con zoom sin contar ese zoom.
    function rectOf(element) {
        const rect = element.getBoundingClientRect();
        if (zoomIsInRects === null) {
            const probe = document.createElement("div");
            probe.style.cssText = "position:fixed;visibility:hidden;width:100px;height:1px;zoom:2";
            document.body.appendChild(probe);
            zoomIsInRects = probe.getBoundingClientRect().width > 150;
            probe.remove();
        }
        let scale = 1;
        if (!zoomIsInRects) {
            for (let node = element; node && node !== root; node = node.parentElement) {
                scale *= parseFloat(getComputedStyle(node).zoom) || 1;
            }
        }
        return {
            left: rect.left * scale, right: rect.right * scale, top: rect.top * scale, bottom: rect.bottom * scale,
            width: rect.width * scale, height: rect.height * scale
        };
    }

    function isShown(element) {
        if (!element.getClientRects().length) return false;
        const style = getComputedStyle(element);
        return style.visibility !== "hidden" && style.pointerEvents !== "none";
    }

    // Lo que tapa toda la pantalla (una foto abierta, un aviso, los recuerdos) se queda con el control.
    function activeLayer() {
        const dialogs = [...document.querySelectorAll("dialog[open]")];
        if (dialogs.length) return dialogs[dialogs.length - 1];
        const panel = document.querySelector(".album-lightbox.open, .wish-panel.is-open");
        if (panel) return panel;
        let node = document.elementFromPoint(window.innerWidth / 2, window.innerHeight / 2);
        for (; node && node !== document.body && node !== root; node = node.parentElement) {
            if (getComputedStyle(node).position !== "fixed") continue;
            const rect = rectOf(node);
            if (rect.width >= window.innerWidth * 0.95 && rect.height >= window.innerHeight * 0.95) return node;
        }
        return document.body;
    }

    function scrollerFor(element, layer) {
        for (let node = element || layer; node && node !== document.body && node !== root; node = node.parentElement) {
            if (node.scrollHeight > node.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(node).overflowY)) return node;
        }
        return document.scrollingElement || root;
    }

    function scrollPage(scroller, direction) {
        const before = scroller.scrollTop;
        scroller.scrollTop = before + direction * window.innerHeight * 0.45;
        return Math.abs(scroller.scrollTop - before) > 1;
    }

    function onScreen(rect) {
        return rect.bottom > 4 && rect.top < window.innerHeight - 4 && rect.right > 4 && rect.left < window.innerWidth - 4;
    }

    // Distancia hacia donde apunta la flecha; lo que queda de lado pesa más, para no saltar en diagonal.
    function distance(from, to, dx, dy) {
        const vertical = dy !== 0;
        const forward = vertical
            ? (dy > 0 ? to.top - from.bottom : from.top - to.bottom)
            : (dx > 0 ? to.left - from.right : from.left - to.right);
        const advance = vertical
            ? ((to.top + to.bottom) - (from.top + from.bottom)) * dy
            : ((to.left + to.right) - (from.left + from.right)) * dx;
        const size = vertical ? Math.min(from.height, to.height) : Math.min(from.width, to.width);
        if (advance <= 0 || forward < -size * 0.5) return Infinity;
        const gap = vertical
            ? Math.max(0, to.left - from.right, from.left - to.right)
            : Math.max(0, to.top - from.bottom, from.top - to.bottom);
        // Izquierda y derecha prefieren su renglón; si no hay nada, algo cercano (las esferas del árbol no van en fila).
        if (!vertical && gap > window.innerHeight * 0.3) return Infinity;
        const aside = !vertical && gap > 0 ? window.innerWidth : 0;
        const drift = vertical
            ? Math.abs((to.left + to.right) - (from.left + from.right)) / 2
            : Math.abs((to.top + to.bottom) - (from.top + from.bottom)) / 2;
        return Math.max(0, forward) + gap * 2 + drift * 0.2 + aside;
    }

    function focusOn(element) {
        element.focus({ preventScroll: true });
        element.scrollIntoView({ block: rectOf(element).height > window.innerHeight * 0.8 ? "start" : "center", inline: "nearest", behavior: "auto" });
        lastRect = rectOf(element);
    }

    function move(key) {
        const [dx, dy] = DIRECTIONS[key];
        const layer = activeLayer();
        const items = [...layer.querySelectorAll(FOCUSABLE)].filter(isShown);
        const active = document.activeElement;
        const current = items.includes(active) ? active : null;
        const scroller = scrollerFor(current, layer);
        if (layer !== lastLayer) lastRect = null;
        lastLayer = layer;

        let from = current ? rectOf(current) : lastRect;
        if (!current && !(from && onScreen(from))) {
            // En un video, primero el reproductor; en una página, lo primero que se vea debajo del encabezado.
            const near = (item) => { const rect = rectOf(item); return rect.bottom > 4 && rect.top < window.innerHeight * 1.4; };
            const first = items.find((item) => /^(IFRAME|VIDEO)$/.test(item.tagName))
                || items.find((item) => near(item) && !item.closest(".topbar"))
                || items.find(near) || items[0];
            if (first) focusOn(first);
            else if (dy) scrollPage(scroller, dy);
            return;
        }
        if (!onScreen(from)) {
            // Se bajó leyendo y el foco quedó fuera: se retoma desde la orilla de la pantalla.
            const edge = dy > 0 ? 0 : window.innerHeight;
            from = { left: from.left, right: from.right, width: from.width, height: 0, top: edge, bottom: edge };
        }

        // La línea del tiempo va en zigzag: arriba y abajo siguen el orden de los momentos.
        const moments = dy && current && current.matches(".timeline-card") ? items.filter((item) => item.matches(".timeline-card")) : [];
        let best = moments[moments.indexOf(current) + dy] || null;
        let bestDistance = Infinity;
        if (!best) items.forEach((item) => {
            if (item === current) return;
            const value = distance(from, rectOf(item), dx, dy);
            if (value < bestDistance) { best = item; bestDistance = value; }
        });

        if (dy) {
            // Si lo siguiente está lejos, primero se recorre la página para alcanzar a leer.
            const rect = best && rectOf(best);
            const margin = window.innerHeight * 0.3;
            const near = rect && (dy > 0 ? rect.top < window.innerHeight + margin : rect.bottom > -margin);
            if (!near && scrollPage(scroller, dy)) return;
        }
        if (best) focusOn(best);
    }

    // En estos lugares las flechas de los lados ya pasan de foto o de momento.
    function usesSideArrows() {
        return document.querySelector(".album-lightbox.open") || document.querySelector(".moment:not([hidden])");
    }

    /** Igual que Escape: el aviso puede hacer su limpieza al cerrarse. */
    function closeDialog(dialog) {
        if (dialog.dispatchEvent(new Event("cancel", { cancelable: true }))) dialog.close();
    }

    function toggleVideo(video) {
        if (video.paused) video.play().catch(() => {});
        else video.pause();
    }

    function mediaKey(event) {
        const video = document.querySelector("dialog[open] video");
        const voice = document.querySelector("[data-stage=voz]:not([hidden]) #voicePlay");
        if (!video && !voice) return;
        event.preventDefault();
        const playing = video ? !video.paused : voice.classList.contains("is-on");
        if ((event.keyCode === 415 && playing) || (event.keyCode === 19 && !playing)) return;
        if (video) toggleVideo(video);
        else voice.click();
    }

    function goBack() {
        const dialog = document.querySelector("dialog[open]");
        if (dialog) { closeDialog(dialog); return; }
        // El panel del deseo y los ajustes del jardín ya saben cerrarse con Escape.
        if (document.querySelector(".wish-panel.is-open, .settings-menu:not([hidden])")) {
            document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
            return;
        }
        if (window.history.length > 1) window.history.back();
    }

    document.addEventListener("keydown", (event) => {
        if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
        // Botón Atrás del control: 10009 en Samsung, 461 en LG, 8 en Hisense (ahí mismo borra letras al escribir).
        const typing = /^(INPUT|TEXTAREA)$/.test(event.target.tagName) && event.target.type !== "range";
        if (event.keyCode === 10009 || event.keyCode === 461 || (event.keyCode === 8 && !typing)) {
            event.preventDefault();
            goBack();
            return;
        }
        // Botones de reproducir (415), pausa (19) y los dos en uno (463 en Hisense, 10252 en Samsung).
        if ([415, 19, 463, 10252].includes(event.keyCode)) { mediaKey(event); return; }
        if (event.key === "Enter" && event.target.tagName === "VIDEO") {
            event.preventDefault();
            toggleVideo(event.target);
            return;
        }
        if (!DIRECTIONS[event.key]) return;
        const sideways = event.key === "ArrowLeft" || event.key === "ArrowRight";
        const target = event.target;
        if (sideways && (usesSideArrows() || (target.matches && target.matches("input, textarea, select, video")))) return;
        event.preventDefault();
        move(event.key);
    });

    // Al abrir una foto, un video o un aviso se agrega un paso al historial: así Atrás lo cierra y no se sale de la página.
    const OVERLAYS = ".album-lightbox.open, dialog[open]";
    function watchOverlays() {
        let hasStep = false;
        new MutationObserver(() => {
            const open = Boolean(document.querySelector(OVERLAYS));
            if (open && !hasStep) {
                hasStep = true;
                window.history.pushState({ tvOverlay: true }, "");
            } else if (!open && hasStep) {
                hasStep = false;
                window.history.back();
            }
        }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["class", "open"] });
        window.addEventListener("popstate", () => {
            if (!hasStep || !document.querySelector(OVERLAYS)) return;
            hasStep = false;
            const dialog = document.querySelector("dialog[open]");
            if (dialog) closeDialog(dialog);
            else document.getElementById("lightboxClose").click();
        });
    }

    /** Pone el control en el botón principal de la pantalla (data-tv-focus): con OK se avanza. */
    function focusMain() {
        const main = [...activeLayer().querySelectorAll("[data-tv-focus]")].find((item) => !item.disabled && isShown(item));
        if (!main) return;
        main.focus({ preventScroll: true });
        lastLayer = activeLayer();
        lastRect = rectOf(main);
    }
    /**
     * El procesador de una tele es mucho más lento que el de un celular, así que ahí se dibuja menos:
     *   ratio(ancho)  resolución de un <canvas>: a lo mucho 960 px de ancho, que de lejos se ve igual
     *   share         parte de las chispas, el confeti y demás que se queda
     *   maxStep       si un cuadro tarda, el movimiento brinca en lugar de verse en cámara lenta
     */
    const ratio = (width) => Math.min(1, 960 / Math.max(1, width));
    window.Tv = { focusMain, ratio, share: 0.5, maxStep: 0.1 };

    // Los navegadores de teles de 2021 o antes no tienen esta función, que usa todo el sitio.
    if (!Element.prototype.replaceChildren) {
        Element.prototype.replaceChildren = function replaceChildren(...nodes) {
            while (this.firstChild) this.removeChild(this.firstChild);
            this.append(...nodes);
        };
    }

    // Mide los cuadros por segundo; si en dos ratos seguidos van menos de 24, se quitan los adornos en movimiento.
    const SLOW = "modoTeleLento";
    function goSlow() {
        root.classList.add("tv-lenta");
        window.Tv.share = 0.3;
    }
    function watchSpeed() {
        try { if (sessionStorage.getItem(SLOW)) { goSlow(); return; } } catch (error) { /* sin almacenamiento */ }
        let slowTimes = 0;
        const check = () => {
            if (document.hidden || document.querySelector("dialog[open] video")) { window.setTimeout(check, 4000); return; }
            const start = performance.now();
            let frames = 0;
            requestAnimationFrame(function count(time) {
                frames += 1;
                if (time - start < 1500) { requestAnimationFrame(count); return; }
                slowTimes = (frames * 1000) / (time - start) < 24 && !document.hidden ? slowTimes + 1 : 0;
                if (slowTimes < 2) { window.setTimeout(check, slowTimes ? 500 : 4000); return; }
                goSlow();
                try { sessionStorage.setItem(SLOW, "1"); } catch (error) { /* sin almacenamiento */ }
            });
        };
        window.setTimeout(check, 2500);
    }

    document.addEventListener("DOMContentLoaded", () => {
        watchOverlays();
        watchSpeed();
        focusMain();
        // El jardín empieza en "Abrir": con un solo OK ya se entra.
        const open = document.getElementById("openButton");
        if (open && !open.disabled) open.focus({ preventScroll: true });
    });
})();
