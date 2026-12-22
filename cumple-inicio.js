/*
 * Inicio en modo celebración: contador, animación de feliz cumpleaños
 * y la tarjeta de los regalos (con candado hasta que termina el contador).
 * Después del cumpleaños, esa tarjeta se cambia por "Nuestras celebraciones".
 * Los textos y fechas que se editan están en cumple.js.
 */
(function () {
    const { Cumple, CumpleArt, CumplePastel } = window;
    const welcome = document.querySelector(".welcome");
    const grid = document.querySelector(".space-grid");
    if (!Cumple || !CumpleArt || !CumplePastel || !welcome || !grid) return;

    const { balloons } = CumpleArt;
    const name = Cumple.config.nombre;
    const UNITS = [["días", 86400], ["horas", 3600], ["minutos", 60], ["segundos", 1]];
    let phase = null;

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
                    <a class="fiesta-button" href="${Cumple.link("regalos.html")}">Ir a tus regalos</a>
                    <button class="fiesta-link" type="button">Ver el pastel</button>
                </div>
            </div>${balloons("fiesta-balloons", 5)}`;
        welcome.querySelector(".fiesta-link").addEventListener("click", CumplePastel.open);
    }

    function renderGiftCard(unlocked) {
        const old = document.getElementById("giftCard");
        const card = document.createElement(unlocked ? "a" : "div");
        card.id = "giftCard";
        card.className = "space-card space-card-wide gift-card" + (unlocked ? "" : " is-locked");
        if (unlocked) card.href = Cumple.link("regalos.html");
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

    /** Al terminar el día, todo queda guardado en celebraciones.html. */
    function renderCelebrationsCard() {
        const card = document.createElement("a");
        card.className = "space-card space-card-wide gift-card";
        card.href = Cumple.link("celebraciones.html");
        card.innerHTML = `
            <div class="card-art gift-card-art" aria-hidden="true">${CumpleArt.cake()}</div>
            <div class="card-content"><span class="card-kicker">DÍAS PARA VOLVER A VIVIR</span>
            <h3>Nuestras celebraciones <span>🎉</span></h3>
            <p>Aquí se guardan las sorpresas de nuestros días especiales.</p>
            <span class="card-action">Ver celebraciones <b aria-hidden="true">↗</b></span></div>`;
        // "Algo nuevo" siempre cierra la cuadrícula.
        grid.insertBefore(card, grid.querySelector(".future-card"));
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

    /* ───────────── Cambio de etapa ───────────── */

    function tick() {
        const next = Cumple.phase();
        if (next !== phase) {
            const wasCounting = phase === "antes";
            const wasParty = phase !== null && next === "despues";
            phase = next;
            if (wasParty) { window.location.reload(); return; }
            document.body.classList.toggle("fiesta", phase !== "despues");
            if (phase === "despues") renderCelebrationsCard();
            else renderGiftCard(phase !== "antes");
            if (phase === "antes") renderCountdown();
            if (phase === "fiesta") {
                renderParty();
                // Se abre sola al terminar el contador, o la primera vez que entra ese día.
                if (wasCounting || !Cumple.remembers("pastel")) CumplePastel.open();
            }
        }
        if (phase === "antes") updateCountdown();
    }

    tick();
    if (phase !== "despues") window.setInterval(tick, 250);
})();
