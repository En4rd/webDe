/*
 * Contador de Navidad. Convive con el del cumpleaños:
 *   hasta el 23   una franja discreta debajo del cumpleaños, que sigue siendo lo principal
 *   el 24         ocupa la portada del inicio y lleva a la carta y el árbol (arbol.html)
 *   el 25         la portada dice "Feliz Navidad", con los mismos enlaces
 *   desde el 26   el inicio vuelve a la normalidad
 * Las fechas se editan en cumple.js.
 */
(function () {
    const { Cumple, CumpleArt, CuentaRegresiva } = window;
    const welcome = document.querySelector(".welcome");
    if (!Cumple || !CumpleArt || !CuentaRegresiva || !welcome) return;

    const christmas = Date.parse(Cumple.config.navidad);
    const end = Date.parse(Cumple.config.navidadFin);
    const LABEL = "Tiempo que falta para Navidad";
    let stage = null;
    let root = null;

    function currentStage() {
        if (Cumple.now() >= end) return "fin";
        if (Cumple.now() >= christmas) return "navidad";
        return Cumple.phase() === "despues" ? "portada" : "franja";
    }

    function ornament(color, length) {
        const top = length + 9;
        return `<svg viewBox="0 0 60 ${length + 72}" aria-hidden="true"><path d="M30 0v${length}" stroke="#b99a62" stroke-width="1.5"/><rect x="24" y="${length - 1}" width="12" height="11" rx="2" fill="#d6a93e"/><circle cx="30" cy="${top + 28}" r="27" fill="${color}"/><path d="M4 ${top + 21}q26 13 52 0v13q-26 13-52 0z" fill="#fff3d0" opacity=".85"/><path d="M47 ${top + 7}a27 27 0 0 1-31 44 27 27 0 0 0 31-44z" fill="#000" opacity=".1"/><ellipse cx="20" cy="${top + 13}" rx="5" ry="8" fill="#fff" opacity=".5" transform="rotate(35 20 ${top + 13})"/></svg>`;
    }

    function ornaments() {
        const items = [["#c9405a", 90], ["#2f6b4f", 190], ["#e0a92e", 50], ["#c9405a", 235], ["#2f6b4f", 120]];
        return `<div class="ornaments" aria-hidden="true">${items.map(([color, length], i) => `<span style="--i:${i}">${ornament(color, length)}</span>`).join("")}</div>`;
    }

    function renderStrip() {
        root = document.createElement("section");
        root.className = "christmas-strip";
        root.innerHTML = `<div aria-hidden="true">${ornament("#c9405a", 14)}${ornament("#2f6b4f", 30)}</div>
            <p><strong>Y después, Navidad</strong> La fiesta sigue: también estamos contando para el 25.</p>
            ${CuentaRegresiva.html(LABEL, 3, "is-small")}`;
        welcome.after(root);
    }

    function renderHero(arrived) {
        root = welcome;
        document.body.classList.add("fiesta", "navidad");
        const preview = Cumple.isPreview ? "?fecha=" + (arrived ? "2026-12-25" : "2026-12-24") : "";
        welcome.innerHTML = arrived
            ? `<div class="fiesta-copy">
                <p class="eyebrow"><span></span> 25 DE DICIEMBRE</p>
                <h1>¡Feliz Navidad,<br><em>${Cumple.config.apodo}!</em></h1>
                <p class="welcome-copy">Es nuestra primera Navidad juntos, y tengo algo que enseñarte. Empieza con una carta.</p>
                <div class="fiesta-actions"><a class="fiesta-button" href="arbol.html${preview}">Abrir la carta</a><a class="fiesta-link" href="jardin.html${preview}">Ver nevar en el jardín</a></div>
            </div>${ornaments()}`
            : `<div class="fiesta-copy">
                <p class="eyebrow"><span></span> HOY ES NOCHEBUENA</p>
                <h1>Ya casi es<br><em>Navidad.</em></h1>
                ${CuentaRegresiva.html(LABEL)}
                <p class="welcome-copy">Falta muy poquito para el 25. Mientras tanto, te dejé una carta.</p>
                <div class="fiesta-actions"><a class="fiesta-button" href="arbol.html${preview}">Abrir la carta</a><a class="fiesta-link" href="jardin.html${preview}">Ver nevar en el jardín</a></div>
            </div>${ornaments()}`;
    }

    function tick() {
        const next = currentStage();
        if (next !== stage) {
            const previous = stage;
            stage = next;
            // El cambio de día vuelve a cargar el inicio para quitar la decoración anterior.
            if (previous && (stage === "fin" || stage === "portada")) { window.location.reload(); return; }
            if (stage === "franja") renderStrip();
            if (stage === "portada") renderHero(false);
            if (stage === "navidad") {
                renderHero(true);
                if (previous) CumpleArt.confetti(document.body, { y: .45, count: 160 });
            }
        }
        if (stage === "franja" || stage === "portada") CuentaRegresiva.update(root, christmas - Cumple.now());
    }

    tick();
    if (stage !== "fin") window.setInterval(tick, 250);
})();
