/*
 * Dibujos para los momentos de "Nuestro 2026" que no tienen fotos.
 * En cumple.js se elige uno con simbolo: "mensaje", "platica", "calendario" o "girasoles".
 * Si después se sube un álbum de ese día, salen las fotos en lugar del dibujo.
 */
(function () {
    const GOLD = "#f5c966";
    const CREAM = "#fff6e0";
    const ROSE = "#f08a9b";
    const NIGHT = "#1b2850";
    const heart = (x, y, size, color) => `<path transform="translate(${x} ${y}) scale(${size})" d="M0 9C-14-1-9-11-3.500-9-1-8 0-5 0-5s1-3 3.500-4C9-11 14-1 0 9z" fill="${color}"/>`;
    const step = (i) => `style="--i:${i}"`;
    const svg = (content) => `<svg viewBox="0 0 240 200" aria-hidden="true">${content}</svg>`;

    /** Un teléfono con un solo mensaje, que sale volando. */
    function message() {
        return svg(`<rect x="52" y="12" width="98" height="176" rx="17" fill="#23356b" stroke="${CREAM}" stroke-width="3.500"/>
            <path d="M88 24h26" stroke="${CREAM}" stroke-width="3.500" stroke-linecap="round"/>
            <rect x="65" y="161" width="72" height="14" rx="7" fill="${CREAM}" opacity=".2"/>
            <g class="sym-pop" ${step(1)}><path d="M98 66h82q14 0 14 14v30q0 14-14 14h-4l4 16-22-16H98q-14 0-14-14V80q0-14 14-14z" fill="${GOLD}"/>
            <path d="M101 87h48M101 102h30" stroke="${NIGHT}" stroke-width="5" stroke-linecap="round"/>${heart(171, 95, 1.1, "#d9546a")}</g>`);
    }

    /** Dos globos de plática que se contestan sin parar. */
    function chat() {
        const dots = [0, 1, 2].map((i) => `<circle class="sym-dot" ${step(i)} cx="${136 + i * 20}" cy="137" r="6" fill="${NIGHT}"/>`).join("");
        return svg(`<g class="sym-pop" ${step(0)}><path d="M38 14h112q17 0 17 17v38q0 17-17 17H72L46 106l4-20H38q-17 0-17-17V31q0-17 17-17z" fill="${GOLD}"/><path d="M44 40h94M44 60h58" stroke="${NIGHT}" stroke-width="6" stroke-linecap="round"/></g>
            <g class="sym-pop" ${step(3)}><path d="M112 104h88q17 0 17 17v32q0 17-17 17h-6l5 20-28-20h-59q-17 0-17-17v-32q0-17 17-17z" fill="${ROSE}"/>${dots}</g>`);
    }

    /** La hoja del mes: un corazón en ese día y otros más pequeños en los que siguieron. */
    function calendar(date) {
        const [year, month, day] = date.split("-").map(Number);
        const first = (new Date(year, month - 1, 1).getDay() + 6) % 7; // la semana empieza en lunes
        const total = new Date(year, month, 0).getDate();
        const rows = Math.ceil((first + total) / 7);
        const gap = 116 / rows;
        const cells = Array.from({ length: total }, (_, i) => {
            const x = 55 + ((first + i) % 7) * 21.700;
            const y = 62 + gap / 2 + Math.floor((first + i) / 7) * gap;
            if (i + 1 < day) return `<circle cx="${x}" cy="${y}" r="3.200" fill="${NIGHT}" opacity=".28"/>`;
            if (i + 1 > day) return `<g class="sym-pop" ${step(i + 2 - day)}>${heart(x, y, .72, "#e8697d")}</g>`;
            return `<g class="sym-pop" ${step(0)}>${heart(x, y, 1.75, "#c9405a")}</g>`;
        }).join("");
        return svg(`<rect x="34" y="20" width="172" height="168" rx="15" fill="${CREAM}"/><path d="M34 54V35q0-15 15-15h142q15 0 15 15v19z" fill="${GOLD}"/>
            <path d="M78 10v22M162 10v22" stroke="#c99a35" stroke-width="7" stroke-linecap="round"/>${cells}`);
    }

    /** Dos girasoles que crecen por separado, se cruzan y terminan juntos. */
    function sunflowers() {
        const { sunflower } = window.CumpleArt;
        const stem = (d, color) => `<path class="sym-stem" pathLength="1" d="${d}" fill="none" stroke="${color}" stroke-width="6" stroke-linecap="round"/>`;
        return svg(`${stem("M64 196C70 168 146 158 142 126 139 102 98 104 88 68", "#8fbf86")}${stem("M176 196C170 168 96 158 100 126 103 102 146 112 154 88", "#6fa572")}
            <g class="sym-pop" ${step(3)} fill="#8fbf86"><path d="M74 178q-28 4-38-14 28-6 38 14zM166 178q28 4 38-14-28-6-38 14z"/></g>
            <g class="sym-pop" ${step(4)}>${sunflower(82, 52, 1.75)}</g><g class="sym-pop" ${step(6)}>${sunflower(160, 78, 1.4)}</g>
            <g class="sym-pop" ${step(8)}>${heart(142, 24, 1.3, ROSE)}</g>`);
    }

    const DRAWINGS = {
        mensaje: message,
        platica: chat,
        calendario: calendar,
        girasoles: sunflowers
    };

    /** Dibujo de un momento de cumple.js, o "" si no tiene. */
    window.momentSymbol = (moment) => (DRAWINGS[moment.simbolo] ? DRAWINGS[moment.simbolo](moment.fecha) : "");
})();
