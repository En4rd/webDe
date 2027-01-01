/*
 * Estrellas fugaces: de noche cruzan el cielo del jardín de vez en cuando.
 * Al tocar una se puede pedir un deseo y guardarlo en la lista "Algo nuevo"
 * (la misma de lista.html, guardada en Drive con la palabra clave).
 */
(function () {
    const garden = document.getElementById("garden");
    if (!garden || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const HINT_KEY = "jardinEstrellaPista";
    const random = (min, max) => Math.random() * (max - min) + min;
    let panel, hint, timer;

    function canShowStar() {
        return garden.classList.contains("show") &&
            garden.classList.contains("night-mode") &&
            !garden.matches(".love-page-open, .memories-page-open") &&
            !document.hidden &&
            !(panel && panel.classList.contains("is-open"));
    }

    function schedule(delay) {
        clearTimeout(timer);
        timer = setTimeout(() => {
            if (canShowStar()) launchStar();
            schedule(random(7000, 15000));
        }, delay);
    }

    function launchStar() {
        const star = document.createElement("button");
        star.type = "button";
        star.className = "shooting-star";
        star.setAttribute("aria-label", "Estrella fugaz: toca para pedir un deseo");
        star.style.left = random(38, 92).toFixed(1) + "%";
        star.style.top = random(4, 26).toFixed(1) + "%";
        const travelX = -random(28, 42); // vw: hacia la izquierda
        const travelY = random(16, 26);  // vh: hacia abajo
        star.style.setProperty("--travel-x", travelX.toFixed(1) + "vw");
        star.style.setProperty("--travel-y", travelY.toFixed(1) + "vh");
        // Inclina la estrella según su trayectoria: la cabeza va adelante y la estela queda atrás.
        const dx = travelX / 100 * window.innerWidth;
        const dy = travelY / 100 * window.innerHeight;
        star.style.setProperty("--angle", (Math.atan2(dy, dx) * 180 / Math.PI - 180).toFixed(1) + "deg");
        star.innerHTML = '<span class="shooting-star-tail" aria-hidden="true"></span><span class="shooting-star-head" aria-hidden="true"></span>';
        star.addEventListener("click", () => {
            // Se detiene, brilla un momento y desaparece para no tapar las siguientes estrellas.
            star.classList.add("is-caught");
            star.disabled = true;
            setTimeout(() => star.remove(), 700);
            openPanel();
        }, { once: true });
        star.addEventListener("animationend", () => star.remove(), { once: true });
        garden.appendChild(star);
        maybeShowHint();
    }

    function maybeShowHint() {
        try {
            if (sessionStorage.getItem(HINT_KEY)) return;
            sessionStorage.setItem(HINT_KEY, "1");
        } catch (error) { /* sin almacenamiento: la pista puede repetirse */ }
        if (!hint) {
            hint = document.createElement("div");
            hint.className = "star-hint";
            hint.textContent = "✨ Toca una estrella fugaz para pedir un deseo";
            garden.appendChild(hint);
        }
        hint.classList.add("is-visible");
        setTimeout(() => hint.classList.remove("is-visible"), 5000);
    }

    /* ── Panel para pedir el deseo ── */
    function buildPanel() {
        panel = document.createElement("div");
        panel.className = "wish-panel";
        panel.setAttribute("role", "dialog");
        panel.setAttribute("aria-labelledby", "wishPanelTitle");
        panel.innerHTML = `
            <button type="button" class="wish-panel-close" aria-label="Cerrar">×</button>
            <span class="wish-panel-star" aria-hidden="true">🌠</span>
            <h3 id="wishPanelTitle">Pide un deseo</h3>
            <p class="wish-panel-help">Escribe algo que quieras que hagamos juntos. Si lo guardas, aparecerá en nuestra lista de "Algo nuevo".</p>
            <form class="wish-panel-form" autocomplete="off">
                <label class="visually-hidden" for="wishPanelText">Tu deseo</label>
                <input id="wishPanelText" type="text" maxlength="160" placeholder="Deseo que…" required>
                <label class="visually-hidden" for="wishPanelKey">Palabra clave</label>
                <input id="wishPanelKey" type="password" placeholder="Nuestra palabra clave" autocomplete="current-password" hidden>
                <div class="wish-panel-actions">
                    <button type="button" class="ghost" data-action="secret">Solo pedirlo</button>
                    <button type="submit">Guardar en la lista</button>
                </div>
            </form>
            <p class="wish-panel-status" role="status"></p>`;
        garden.appendChild(panel);

        const form = panel.querySelector("form");
        const textInput = panel.querySelector("#wishPanelText");
        const keyInput = panel.querySelector("#wishPanelKey");
        const status = panel.querySelector(".wish-panel-status");
        const submit = form.querySelector('button[type="submit"]');

        panel.querySelector(".wish-panel-close").addEventListener("click", closePanel);
        panel.querySelector('[data-action="secret"]').addEventListener("click", () => {
            showDone("Tu deseo se fue con la estrella ✨", false);
        });
        form.addEventListener("submit", async (event) => {
            event.preventDefault();
            const text = textInput.value.replace(/\s+/g, " ").trim();
            if (!text) return;
            const key = keyInput.hidden ? getWishlistKey() : keyInput.value.trim();
            if (!key) {
                keyInput.hidden = false;
                keyInput.focus();
                status.textContent = "Escribe la palabra clave para guardarlo. Solo se pide una vez.";
                return;
            }
            submit.disabled = true;
            status.textContent = "Guardando tu deseo…";
            try {
                await sendWishlistAction({ accion: "agregar", text }, key);
                setWishlistKey(key);
                showDone("Tu deseo quedó en nuestra lista ✨", true);
            } catch (error) {
                if (error.code === "clave") {
                    setWishlistKey("");
                    keyInput.hidden = false;
                    keyInput.value = "";
                    keyInput.focus();
                    status.textContent = "Esa no es la clave. Inténtalo otra vez.";
                } else {
                    status.textContent = "No se pudo guardar: " + error.message;
                }
            } finally {
                submit.disabled = false;
            }
        });
        document.addEventListener("keydown", (event) => {
            if (event.key === "Escape" && panel.classList.contains("is-open")) closePanel();
        });
    }

    function openPanel() {
        if (!panel) buildPanel();
        panel.classList.remove("is-done");
        panel.querySelector(".wish-panel-form").hidden = false;
        panel.querySelector(".wish-panel-help").hidden = false;
        panel.querySelector("#wishPanelTitle").textContent = "Pide un deseo";
        panel.querySelector(".wish-panel-status").textContent = "";
        panel.querySelector("#wishPanelText").value = "";
        panel.querySelector("#wishPanelKey").hidden = Boolean(getWishlistKey());
        const old = panel.querySelector(".wish-panel-link");
        if (old) old.remove();
        panel.classList.add("is-open");
        setTimeout(() => panel.querySelector("#wishPanelText").focus(), 50);
    }

    function showDone(message, saved) {
        panel.classList.add("is-done");
        panel.querySelector("#wishPanelTitle").textContent = message;
        panel.querySelector(".wish-panel-form").hidden = true;
        panel.querySelector(".wish-panel-help").hidden = true;
        panel.querySelector(".wish-panel-status").textContent = "";
        if (saved) {
            const link = document.createElement("a");
            link.className = "wish-panel-link";
            link.href = "lista.html";
            link.textContent = "Ver nuestra lista →";
            panel.appendChild(link);
        }
        setTimeout(() => { if (panel.classList.contains("is-done")) closePanel(); }, saved ? 6000 : 3000);
    }

    function closePanel() {
        if (panel) panel.classList.remove("is-open", "is-done");
    }

    // La primera estrella sale pronto; después, cada 7 a 15 segundos.
    schedule(4000);
})();
