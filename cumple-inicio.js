/*
 * Inicio en modo celebración: contador, animación de feliz cumpleaños
 * y la tarjeta de los regalos (con candado hasta que termina el contador).
 * Los textos y fechas que se editan están en cumple.js.
 */
(function () {
    const { Cumple, CumpleArt } = window;
    const welcome = document.querySelector(".welcome");
    const grid = document.querySelector(".space-grid");
    if (!Cumple || !CumpleArt || !welcome || !grid) return;

    const name = Cumple.config.nombre;
    const UNITS = [["días", 86400], ["horas", 3600], ["minutos", 60], ["segundos", 1]];
    let phase = null;
    let scene = null;

    function balloons(className, count) {
        const items = Array.from({ length: count }, (_, i) =>
            `<span style="--i:${i}">${CumpleArt.balloon(CumpleArt.COLORS[i % 4])}</span>`).join("");
        return `<div class="${className}" aria-hidden="true">${items}</div>`;
    }

    function renderCountdown() {
        welcome.innerHTML = `
            <div class="fiesta-copy">
                <p class="eyebrow"><span></span> FALTA MUY POCO</p>
                <h1>Se acerca<br><em>tu día.</em></h1>
                <div class="countdown" role="timer" aria-label="Tiempo que falta para tu cumpleaños">
                    ${UNITS.map(([label]) => `<div><b data-unit="${label}">0</b><span>${label}</span></div>`).join("")}
                </div>
                <p class="welcome-copy">El 23 de diciembre es tu cumpleaños, ${name}. Cuando el contador llegue a cero, aquí se va a abrir algo para ti.</p>
            </div>${balloons("fiesta-balloons", 5)}`;
    }

    function renderParty() {
        welcome.innerHTML = `
            <div class="fiesta-copy">
                <p class="eyebrow"><span></span> HOY ES TU DÍA</p>
                <h1>¡Feliz cumpleaños,<br><em>${name}!</em></h1>
                <p class="welcome-copy">Hoy este universo está de fiesta por ti. Tus regalos ya se pueden abrir.</p>
                <div class="fiesta-actions">
                    <a class="fiesta-button" href="${Cumple.giftsUrl()}">Ir a tus regalos</a>
                    <button class="fiesta-link" type="button">Ver el pastel</button>
                </div>
            </div>${balloons("fiesta-balloons", 5)}`;
        welcome.querySelector(".fiesta-link").addEventListener("click", openScene);
    }

    function renderGiftCard(unlocked) {
        const old = document.getElementById("giftCard");
        const card = document.createElement(unlocked ? "a" : "div");
        card.id = "giftCard";
        card.className = "space-card space-card-wide gift-card" + (unlocked ? "" : " is-locked");
        if (unlocked) card.href = Cumple.giftsUrl();
        const gifts = Cumple.config.regalos.map((gift) => CumpleArt.gift(gift)).join("");
        card.innerHTML = `
            <div class="card-art gift-card-art" aria-hidden="true">${gifts}</div>
            <div class="card-content"><span class="card-kicker">${unlocked ? "UN LUGAR NUEVO PARA TI" : "TODAVÍA NO SE PUEDE ABRIR"}</span>
            <h3>Tus regalos <span>${unlocked ? "🎁" : "🔒"}</span></h3>
            <p>${unlocked ? "Hay dos regalos esperándote. Ábrelos cuando quieras." : "Aquí hay algo guardado. Se abre cuando termine el contador."}</p>
            <span class="card-action">${unlocked ? 'Abrir tus regalos <b aria-hidden="true">↗</b>' : "Se abre el 23 de diciembre"}</span></div>`;
        if (old) old.replaceWith(card);
        else grid.prepend(card);
    }

    function updateCountdown() {
        let left = Math.ceil(Cumple.remaining() / 1000);
        welcome.querySelector(".countdown").classList.toggle("is-final", left <= 10);
        UNITS.forEach(([label, size]) => {
            const value = String(Math.floor(left / size)).padStart(label === "días" ? 1 : 2, "0");
            left %= size;
            const node = welcome.querySelector(`[data-unit="${label}"]`);
            if (node.textContent !== value) node.textContent = value;
        });
    }

    /* ───────────── Animación de feliz cumpleaños ───────────── */

    function closeScene() {
        if (!scene) return;
        scene.close();
    }

    function openScene() {
        if (scene) return;
        scene = document.createElement("dialog");
        scene.className = "party";
        scene.setAttribute("aria-labelledby", "partyTitle");
        scene.innerHTML = `
            ${balloons("party-balloons", 12)}
            <button class="party-close" type="button" aria-label="Cerrar">×</button>
            <div class="party-stage">
                <h2 id="partyTitle"><span>¡Feliz cumpleaños,</span> <em>${Cumple.config.nombrePastel}!</em></h2>
                ${CumpleArt.cake()}
                <div class="party-next" aria-live="polite">
                    <p>Cierra los ojos y pide un deseo.</p>
                    <button class="fiesta-button" type="button">Soplar las velas</button>
                </div>
            </div>`;
        document.body.appendChild(scene);
        document.documentElement.classList.add("party-open");
        scene.addEventListener("close", () => {
            scene.remove();
            scene = null;
            document.documentElement.classList.remove("party-open");
        });
        scene.querySelector(".party-close").addEventListener("click", closeScene);
        scene.querySelector(".party-next button").addEventListener("click", blowCandles, { once: true });
        scene.showModal();
        scene.focus();
        Cumple.remember("pastel");
    }

    function blowCandles() {
        const current = scene;
        current.classList.add("is-blown");
        window.setTimeout(() => {
            CumpleArt.confetti(current, { x: .5, y: .5, count: 170 });
            CumpleArt.confetti(current, { x: .05, y: .85, count: 60, power: 1.1 });
            CumpleArt.confetti(current, { x: .95, y: .85, count: 60, power: 1.1 });
        }, 550);
        const next = current.querySelector(".party-next");
        next.innerHTML = `<p>Se abrió un lugar nuevo: hay dos regalos para ti.</p>
            <a class="fiesta-button" href="${Cumple.giftsUrl()}">Ir a tus regalos</a>`;
        next.querySelector("a").focus({ preventScroll: true });
    }

    /* ───────────── Cambio de etapa ───────────── */

    function tick() {
        const next = Cumple.phase();
        if (next !== phase) {
            const wasCounting = phase === "antes";
            const wasParty = phase !== null && next === "despues";
            phase = next;
            if (wasParty) { window.location.reload(); return; }
            document.body.classList.toggle("fiesta", phase !== "despues");
            renderGiftCard(phase !== "antes");
            if (phase === "antes") renderCountdown();
            if (phase === "fiesta") {
                renderParty();
                // Se abre sola al terminar el contador, o la primera vez que entra ese día.
                if (wasCounting || !Cumple.remembers("pastel")) openScene();
            }
        }
        if (phase === "antes") updateCountdown();
    }

    tick();
    if (phase !== "despues") window.setInterval(tick, 250);
})();
