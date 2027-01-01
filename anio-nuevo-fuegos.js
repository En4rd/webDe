/*
 * Animación de Año Nuevo: el cielo se hace de noche, estallan los fuegos artificiales,
 * aparece "¡Feliz Año Nuevo!" y el botón para abrir el recuerdo del año.
 * La abre anio-nuevo.js con AnioNuevoFuegos.open().
 */
(function () {
    const { Cumple, Fuegos } = window;
    if (!Cumple || !Fuegos) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let scene = null;

    /** Una salva para empezar y después fuegos sin parar hasta que se cierra. */
    function celebrate(current) {
        const { launch } = Fuegos.create(current.querySelector("canvas"), {
            canShow: () => current.isConnected && !document.hidden,
            covers: () => [current.querySelector(".year-show-copy")]
        });
        const fire = () => { if (current.isConnected && !document.hidden) launch(); };
        [0, 180, 420, 800, 1150, 1400, 1900, 2300].forEach((delay) => window.setTimeout(fire, delay));
        const next = () => {
            if (!current.isConnected) return;
            fire();
            if (Math.random() < .45) window.setTimeout(fire, Fuegos.random(150, 400));
            window.setTimeout(next, Fuegos.random(600, 1300));
        };
        window.setTimeout(next, 2900);
    }

    /** year: el año que empieza. link: la página del recuerdo. still: dibujo fijo si se pide menos movimiento. */
    function open({ year, link, still }) {
        if (scene) return;
        scene = document.createElement("dialog");
        scene.className = "year-show";
        scene.setAttribute("aria-labelledby", "yearShowTitle");
        scene.innerHTML = `
            ${reduceMotion ? still : '<canvas aria-hidden="true"></canvas>'}
            <button class="party-close" type="button" aria-label="Cerrar">×</button>
            <div class="year-show-copy">
                <h2 id="yearShowTitle">¡Feliz Año Nuevo, <em>${Cumple.config.apodo}!</em></h2>
                <div class="year-show-next">
                    <p>Ya es ${year}. Antes de empezarlo, mira todo lo que vivimos.</p>
                    <a class="fiesta-button" data-tv-focus href="${link}">Abrir nuestro ${year - 1}</a>
                </div>
            </div>`;
        document.body.appendChild(scene);
        document.documentElement.classList.add("party-open");
        scene.addEventListener("close", () => {
            scene.remove();
            scene = null;
            document.documentElement.classList.remove("party-open");
        });
        scene.querySelector(".party-close").addEventListener("click", () => scene.close());
        scene.showModal();
        scene.focus();
        if (window.Tv) Tv.focusMain();
        Cumple.remember("anio-nuevo");
        if (!reduceMotion) celebrate(scene);
    }

    window.AnioNuevoFuegos = { open };
})();
