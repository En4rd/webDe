/* Animación de feliz cumpleaños: pastel, velas que se apagan, globos y confeti. Se abre con CumplePastel.open(). */
(function () {
    const { Cumple, CumpleArt } = window;
    let scene = null;

    function closeScene() {
        if (!scene) return;
        scene.close();
    }

    function open() {
        if (scene) return;
        scene = document.createElement("dialog");
        scene.className = "party";
        scene.setAttribute("aria-labelledby", "partyTitle");
        scene.innerHTML = `
            ${CumpleArt.balloons("party-balloons", 12)}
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
            <a class="fiesta-button" href="${Cumple.link("regalos.html")}">Ir a tus regalos</a>`;
        next.querySelector("a").focus({ preventScroll: true });
    }

    window.CumplePastel = { open };
})();
