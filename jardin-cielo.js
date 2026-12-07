/*
 * El cielo del jardín sigue la hora real del dispositivo.
 *   - Calcula el amanecer y el atardecer según la época del año (latitud de Sonora).
 *   - Mezcla poco a poco los colores: noche → amanecer → día → atardecer → noche.
 *   - El sol cruza el cielo durante el día; de noche aparecen la luna, las estrellas y las luciérnagas.
 *   - El botón de modo noche fija día o noche hasta que se elija "Seguir la hora real".
 */
(function () {
    const LATITUDE = 29.07;      // Hermosillo, Sonora
    const SOLAR_NOON = 12.4;     // ≈ 12:24, mediodía solar en Sonora (UTC-7)
    const STORAGE_KEY = "jardinCielo";

    // Colores del cielo (arriba, 40 %, 70 %, abajo).
    const PALETTES = {
        night: ["#050719", "#0b1030", "#171f45", "#101b20"],
        dawn: ["#2a2d5e", "#7b6aa6", "#e7a3a0", "#ffd3a5"],
        morning: ["#fdf1df", "#f2f6f3", "#c6e6ef", "#b4e1ee"],
        day: ["#fdfdf6", "#e8f7fb", "#b4e3ee", "#bde8f5"],
        golden: ["#fff2d8", "#fbe5c4", "#f4c995", "#eeb27e"],
        dusk: ["#2f2b5e", "#8a4f86", "#ee8a63", "#ffc178"]
    };

    const PHASE_LABELS = { dawn: "Amanecer 🌅", day: "Día ☀️", dusk: "Atardecer 🌇", night: "Noche 🌙" };

    let garden, lovePage, sun, themeToggle, autoButton, statusNode;
    let mode = "auto";

    function readMode() {
        try { return sessionStorage.getItem(STORAGE_KEY) || "auto"; } catch (error) { return "auto"; }
    }

    function saveMode(value) {
        try {
            if (value === "auto") sessionStorage.removeItem(STORAGE_KEY);
            else sessionStorage.setItem(STORAGE_KEY, value);
        } catch (error) { /* sin almacenamiento: dura hasta recargar */ }
    }

    /** Amanecer y atardecer en horas decimales para la fecha dada. */
    function sunTimes(date) {
        const start = new Date(date.getFullYear(), 0, 0);
        const dayOfYear = Math.floor((date - start) / 86400000);
        const declination = 23.44 * Math.sin((2 * Math.PI * (284 + dayOfYear)) / 365) * Math.PI / 180;
        const latitude = LATITUDE * Math.PI / 180;
        const hourAngle = Math.acos(Math.max(-1, Math.min(1, -Math.tan(latitude) * Math.tan(declination))));
        const halfDay = (hourAngle * 180 / Math.PI) / 15;
        return { sunrise: SOLAR_NOON - halfDay, sunset: SOLAR_NOON + halfDay };
    }

    function hexToRgb(hex) {
        const value = parseInt(hex.slice(1), 16);
        return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
    }

    function mix(colorA, colorB, amount) {
        const a = hexToRgb(colorA);
        const b = hexToRgb(colorB);
        return "rgb(" + a.map((channel, index) => Math.round(channel + (b[index] - channel) * amount)).join(",") + ")";
    }

    /** Colores del cielo para una hora: se interpola entre momentos clave del día. */
    function skyColors(hour, sunrise, sunset) {
        const keyframes = [
            [sunrise - 1.0, "night"], [sunrise - 0.25, "dawn"], [sunrise + 0.9, "morning"], [sunrise + 2.2, "day"],
            [sunset - 1.6, "day"], [sunset - 0.7, "golden"], [sunset + 0.05, "dusk"], [sunset + 0.8, "night"]
        ];
        if (hour <= keyframes[0][0] || hour >= keyframes[keyframes.length - 1][0]) return PALETTES.night.slice();
        for (let index = 0; index < keyframes.length - 1; index += 1) {
            const [startHour, startName] = keyframes[index];
            const [endHour, endName] = keyframes[index + 1];
            if (hour >= startHour && hour <= endHour) {
                const amount = (hour - startHour) / (endHour - startHour);
                return PALETTES[startName].map((color, i) => mix(color, PALETTES[endName][i], amount));
            }
        }
        return PALETTES.day.slice();
    }

    function phaseFor(hour, sunrise, sunset) {
        if (hour < sunrise - 0.35 || hour > sunset + 0.45) return "night";
        if (hour <= sunrise + 0.7) return "dawn";
        if (hour >= sunset - 0.5) return "dusk";
        return "day";
    }

    function placeSun(hour, sunrise, sunset, phase) {
        if (phase === "night") {
            // La luna usa la posición original de la hoja de estilos.
            sun.style.removeProperty("right");
            sun.style.removeProperty("top");
            return;
        }
        // El sol se queda del lado derecho (lejos del mensaje): sale bajo, sube al mediodía y baja al atardecer.
        const progress = Math.max(0, Math.min(1, (hour - sunrise) / (sunset - sunrise)));
        const height = Math.sin(Math.PI * progress);
        sun.style.right = (17 - progress * 11).toFixed(2) + "%";
        sun.style.top = (9 + (1 - height) * 34).toFixed(2) + "%";
    }

    function render() {
        const now = new Date();
        const hour = now.getHours() + now.getMinutes() / 60;
        const { sunrise, sunset } = sunTimes(now);

        let phase;
        let colors;
        let sunHour = hour;
        if (mode === "dia") {
            phase = "day";
            colors = PALETTES.day.slice();
            sunHour = SOLAR_NOON + 2.5;
        } else if (mode === "noche") {
            phase = "night";
            colors = PALETTES.night.slice();
        } else {
            phase = phaseFor(hour, sunrise, sunset);
            colors = skyColors(hour, sunrise, sunset);
        }

        colors.forEach((color, index) => garden.style.setProperty("--sky" + (index + 1), color));
        garden.classList.toggle("night-mode", phase === "night");
        garden.classList.toggle("is-twilight", phase === "dawn" || phase === "dusk");
        garden.classList.toggle("manual-night", mode === "noche");
        if (lovePage) lovePage.classList.toggle("night-mode", mode === "noche");
        placeSun(sunHour, sunrise, sunset, phase);

        const isNight = phase === "night";
        themeToggle.setAttribute("aria-pressed", String(isNight));
        themeToggle.setAttribute("aria-label", isNight ? "Activar modo de día" : "Activar modo nocturno");
        themeToggle.querySelector("span").textContent = isNight ? "Modo de día" : "Modo nocturno";
        themeToggle.firstChild.textContent = isNight ? "☀️ " : "🌙 ";
        autoButton.hidden = mode === "auto";
        statusNode.textContent = mode === "auto"
            ? "Ahora: " + PHASE_LABELS[phase] + " · sigue la hora real"
            : "Fijado en " + (mode === "dia" ? "día" : "noche") + " · el cielo no cambia";
    }

    function toggleManual() {
        const isNight = garden.classList.contains("night-mode");
        mode = isNight ? "dia" : "noche";
        saveMode(mode);
        render();
    }

    function followRealTime() {
        mode = "auto";
        saveMode(mode);
        render();
    }

    function createFireflies(container) {
        const fragment = document.createDocumentFragment();
        const random = (min, max) => Math.random() * (max - min) + min;
        for (let index = 0; index < 18; index += 1) {
            const firefly = document.createElement("i");
            firefly.className = "firefly";
            firefly.style.cssText = "left:" + random(2, 98) + "%;top:" + random(48, 92) + "%;" +
                "--dx:" + random(-60, 60).toFixed(0) + "px;--dy:" + random(-50, 30).toFixed(0) + "px;" +
                "--drift:" + random(5, 11).toFixed(1) + "s;--glow:" + random(1.2, 2.8).toFixed(1) + "s;" +
                "animation-delay:" + random(-8, 0).toFixed(1) + "s," + random(-3, 0).toFixed(1) + "s";
            fragment.appendChild(firefly);
        }
        container.replaceChildren(fragment);
    }

    function init(options) {
        garden = options.garden;
        lovePage = options.lovePage;
        themeToggle = options.themeToggle;
        sun = garden.querySelector(".sun");
        autoButton = document.getElementById("skyAutoButton");
        statusNode = document.getElementById("skyStatus");
        mode = readMode();

        const fireflies = document.getElementById("fireflies");
        if (fireflies) createFireflies(fireflies);

        themeToggle.addEventListener("click", toggleManual);
        autoButton.addEventListener("click", followRealTime);

        render();
        // Se actualiza cada minuto; al volver a la pestaña se pone al día de inmediato.
        window.setInterval(render, 60 * 1000);
        document.addEventListener("visibilitychange", () => { if (!document.hidden) render(); });
    }

    window.GardenSky = { init, sunTimes, skyColors, phaseFor };
})();
