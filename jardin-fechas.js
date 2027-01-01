/*
 * Aplica la fecha especial de hoy (fechas-especiales.js) al jardín.
 * Debe cargarse antes de script.js, porque script.js lee el mensaje para escribirlo letra por letra.
 */
(function () {
    const special = window.SpecialDates && window.SpecialDates.today();
    if (!special) return;

    const garden = document.getElementById("garden");
    const intro = document.querySelector(".intro");
    const message = document.getElementById("message");
    garden.classList.add("is-special", "special-" + special.id);
    if (intro) intro.classList.add("is-special");

    // Portada antes de abrir el jardín.
    const setText = (selector, text) => {
        const node = intro && intro.querySelector(selector);
        if (node && text) node.textContent = text;
    };
    setText(".intro-eyebrow", special.intro.eyebrow);
    setText(".small-text", special.intro.small);
    setText("h1", special.intro.emoji);
    setText("h2", special.intro.title);
    setText("#openButton", special.intro.button);

    // Mensaje del día (reemplaza el mensaje de siempre solo en esta fecha).
    message.querySelector("h2").textContent = special.message.title;
    message.querySelectorAll("p").forEach((paragraph) => paragraph.remove());
    const signature = message.querySelector("span");
    special.message.paragraphs.forEach((text) => {
        const paragraph = document.createElement("p");
        paragraph.textContent = text;
        message.insertBefore(paragraph, signature);
    });
    signature.textContent = special.message.signature;

    // Lluvia especial: corazones, confeti, nieve o destellos.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const layer = document.createElement("div");
    layer.className = "celebration celebration-" + special.effect;
    layer.setAttribute("aria-hidden", "true");
    garden.appendChild(layer);

    const random = (min, max) => Math.random() * (max - min) + min;
    const pick = (list) => list[Math.floor(Math.random() * list.length)];
    const SETTINGS = {
        corazones: { every: 420, max: 26, chars: ["♥", "♥", "❤", "💛"], colors: ["#f06292", "#e84a6f", "#ff8fab", "#f5c542"] },
        confeti: { every: 160, max: 60, colors: ["#f5c542", "#f06292", "#4fc3f7", "#81c784", "#ba68c8", "#ff8a65"] },
        nieve: { every: 180, max: 70 },
        destellos: { every: 260, max: 34, chars: ["✦", "✧", "✨"], colors: ["#ffd76a", "#fff1b8", "#f5c542"] }
    };
    const config = SETTINGS[special.effect];
    if (!config) return;
    const share = window.Tv ? Tv.share * .6 : 1;

    function spawn() {
        if (document.hidden || garden.matches(".love-page-open, .memories-page-open") || layer.childElementCount >= config.max * share) return;
        const piece = document.createElement("i");
        piece.className = "celebration-piece";
        const duration = special.effect === "nieve" ? random(7, 13) : special.effect === "destellos" ? random(2.5, 4.5) : random(5, 9);
        let style = "left:" + random(0, 100).toFixed(1) + "%;animation-duration:" + duration.toFixed(1) + "s;--sway:" + random(-60, 60).toFixed(0) + "px;";
        if (special.effect === "corazones" || special.effect === "destellos") {
            piece.textContent = pick(config.chars);
            style += "font-size:" + random(14, 30).toFixed(0) + "px;color:" + pick(config.colors) + ";";
            if (special.effect === "destellos") style += "top:" + random(4, 62).toFixed(1) + "%;";
        } else if (special.effect === "confeti") {
            style += "width:" + random(6, 10).toFixed(0) + "px;height:" + random(10, 16).toFixed(0) + "px;background:" + pick(config.colors) + ";--spin:" + random(360, 900).toFixed(0) + "deg;";
        } else {
            const size = random(7, 14).toFixed(0);
            style += "width:" + size + "px;height:" + size + "px;opacity:" + random(.6, 1).toFixed(2) + ";";
        }
        piece.style.cssText = style;
        piece.addEventListener("animationend", () => piece.remove(), { once: true });
        layer.appendChild(piece);
    }

    window.setInterval(spawn, config.every / share);
})();
