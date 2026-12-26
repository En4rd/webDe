/*
 * Contador de Año Nuevo. Toma el relevo del de Navidad:
 *   24 y 25 dic   una franja discreta debajo de la Navidad, que sigue siendo lo principal
 *   26 al 31 dic  ocupa la portada del inicio
 *   1 de enero    fuegos artificiales a pantalla completa (anio-nuevo-fuegos.js); la portada dice "Feliz Año Nuevo" y abre "Nuestro 2026" (recuerdo.html); también lleva al jardín
 *   desde el 2    el inicio vuelve a la normalidad
 * Las fechas se editan en cumple.js.
 */
(function () {
    const { Cumple, AnioNuevoFuegos, CuentaRegresiva } = window;
    const welcome = document.querySelector(".welcome");
    if (!Cumple || !AnioNuevoFuegos || !CuentaRegresiva || !welcome) return;

    const config = Cumple.config;
    const newYear = Date.parse(config.anioNuevo);
    const end = Date.parse(config.anioNuevoFin);
    const year = Number(config.anioNuevo.slice(0, 4));
    const LABEL = "Tiempo que falta para Año Nuevo";
    let stage = null;
    let root = null;

    function currentStage() {
        const now = Cumple.now();
        if (now >= end) return "fin";
        if (now >= newYear) return "anio";
        if (now >= Date.parse(config.navidadFin)) return "portada";
        // Durante el cumpleaños no aparece: ese día ya está la franja de Navidad.
        return Cumple.phase() === "despues" ? "franja" : "espera";
    }

    /** Un fuego artificial: rayos y chispas alrededor de un centro. */
    function firework(color, spark, rays = 12) {
        const lines = Array.from({ length: rays }, (_, i) => {
            const turn = (360 / rays) * i;
            const far = i % 2 ? 40 : 52;
            return `<g transform="rotate(${turn} 60 60)"><path d="M60 ${60 - far + 7}V${i % 2 ? 42 : 38}" stroke="${color}" stroke-width="3" stroke-linecap="round"/><circle cx="60" cy="${60 - far}" r="${i % 2 ? 2.5 : 3.5}" fill="${spark}"/></g>`;
        }).join("");
        return `<svg viewBox="0 0 120 120" aria-hidden="true">${lines}<circle cx="60" cy="60" r="4" fill="${spark}"/></svg>`;
    }

    function fireworks() {
        const items = [["#d6a22f", "#2f4a80"], ["#2f4a80", "#d6a22f"], ["#c9405a", "#d6a22f"], ["#d6a22f", "#c9405a"], ["#6d83b8", "#d6a22f"]];
        return `<div class="fireworks" aria-hidden="true">${items.map(([color, spark], i) => `<span style="--i:${i}">${firework(color, spark, i % 2 ? 12 : 16)}</span>`).join("")}</div>`;
    }

    function renderStrip() {
        root = document.createElement("section");
        root.className = "christmas-strip new-year-strip";
        root.innerHTML = `<div aria-hidden="true">${firework("#d6a22f", "#2f4a80")}</div>
            <p><strong>Y después, Año Nuevo</strong> Ya estamos contando para recibir el ${year} juntos.</p>
            ${CuentaRegresiva.html(LABEL, 3, "is-small")}`;
        welcome.after(root);
    }

    function renderHero(arrived) {
        root = welcome;
        document.body.classList.add("fiesta", "anio-nuevo");
        const preview = Cumple.isPreview ? "?fecha=" + config.anioNuevo.slice(0, 10) : "";
        welcome.innerHTML = arrived
            ? `<div class="fiesta-copy">
                <p class="eyebrow"><span></span> 1 DE ENERO DE ${year}</p>
                <h1>¡Feliz Año Nuevo,<br><em>${config.apodo}!</em></h1>
                <p class="welcome-copy">Empieza el ${year} y quiero vivirlo contigo. Pero antes, mira todo lo que nos dejó el ${year - 1}.</p>
                <div class="fiesta-actions"><a class="fiesta-button" href="recuerdo.html${preview}">Abrir nuestro ${year - 1}</a><a class="fiesta-link" href="jardin.html${preview}">Ir al jardín</a><button class="fiesta-link" type="button">Repetir los fuegos</button></div>
            </div>${fireworks()}`
            : `<div class="fiesta-copy">
                <p class="eyebrow"><span></span> LOS ÚLTIMOS DÍAS DEL AÑO</p>
                <h1>Ya casi llega<br><em>el ${year}.</em></h1>
                ${CuentaRegresiva.html(LABEL)}
                <p class="welcome-copy">Este fue el año en que empezó nuestra historia. Mientras llega el siguiente, podemos volver a recorrerla.</p>
                <div class="fiesta-actions"><a class="fiesta-button" href="linea-del-tiempo.html">Recorrer nuestro ${year - 1}</a></div>
            </div>${fireworks()}`;
    }

    const openShow = () => AnioNuevoFuegos.open({ year, link: welcome.querySelector(".fiesta-button").getAttribute("href"), still: fireworks() });

    function tick() {
        const next = currentStage();
        if (next !== stage) {
            const previous = stage;
            stage = next;
            // El cambio de día vuelve a cargar el inicio para quitar la decoración anterior.
            if (previous && stage !== "anio") { window.location.reload(); return; }
            if (stage === "franja") renderStrip();
            if (stage === "portada") renderHero(false);
            if (stage === "anio") {
                renderHero(true);
                welcome.querySelector("button.fiesta-link").addEventListener("click", openShow);
                // Se abre sola al terminar el contador, o la primera vez que entra ese día.
                if (previous || !Cumple.remembers("anio-nuevo")) openShow();
            }
        }
        if (stage === "franja" || stage === "portada") CuentaRegresiva.update(root, newYear - Cumple.now());
    }

    tick();
    if (stage !== "fin") window.setInterval(tick, 250);
})();
