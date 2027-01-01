/* Dibujos y confeti que comparten el inicio y la página de regalos. */
(function () {
    const COLORS = ["#f5c542", "#e8697d", "#f29b6b", "#6fb7a8", "#fff0c2"];

    function balloon(color) {
        return `<svg viewBox="0 0 80 190" aria-hidden="true"><path d="M40 98c-9 26 10 42 0 88" fill="none" stroke="currentColor" stroke-width="1.3" opacity=".45"/><path d="M34 101l6-9 6 9z" fill="${color}"/><path d="M40 3c21 0 35 17 35 41 0 27-22 51-35 51S5 71 5 44C5 20 19 3 40 3z" fill="${color}"/><path d="M64 26c8 24-6 52-24 69 13 0 35-24 35-51 0-8-4-14-11-18z" fill="#000" opacity=".08"/><ellipse cx="25" cy="29" rx="7" ry="13" fill="#fff" opacity=".5" transform="rotate(24 25 29)"/></svg>`;
    }

    function balloons(className, count) {
        const items = Array.from({ length: count }, (_, i) =>
            `<span style="--i:${i}">${balloon(COLORS[i % 4])}</span>`).join("");
        return `<div class="${className}" aria-hidden="true">${items}</div>`;
    }

    function sunflower(x, y, size) {
        const petals = Array.from({ length: 14 }, (_, i) =>
            `<ellipse cx="0" cy="-15" rx="4.6" ry="10" fill="${i % 2 ? "#f5c542" : "#ffd95e"}" transform="rotate(${(i * 360) / 14})"/>`).join("");
        return `<g transform="translate(${x} ${y}) scale(${size})">${petals}<circle r="9" fill="#6d4424"/><circle r="5" fill="#8a5a31"/></g>`;
    }

    // Borde de betún escurrido sobre un piso del pastel.
    function icing(x, y, width, drops, color) {
        const step = width / drops.length;
        let path = `M${x} ${y + 12}q0-12 12-12h${width - 24}q12 0 12 12`;
        for (let i = drops.length - 1; i >= 0; i -= 1) {
            path += `v${drops[i]}a${step / 2} ${step / 2} 0 0 1-${step} 0v-${drops[i]}`;
        }
        return `<path d="${path}z" fill="${color}"/>`;
    }

    function cake() {
        const candles = [-52, -26, 0, 26, 52].map((dx, i) => {
            const x = 180 + dx;
            const color = ["#e8697d", "#6fb7a8", "#f29b6b", "#6fb7a8", "#e8697d"][i];
            return `<g class="candle" style="--i:${i}"><rect x="${x - 4}" y="72" width="8" height="40" rx="2" fill="${color}"/><path d="M${x - 4} 84l8-6v6l-8 6zM${x - 4} 98l8-6v6l-8 6z" fill="#fff" opacity=".6"/><path d="M${x} 72v-6" stroke="#5b4636" stroke-width="1.5"/><g class="flame"><circle cx="${x}" cy="54" r="20" fill="#ffc44d" opacity=".2"/><path d="M${x} 39c7 9 8 14 8 18a8 8 0 0 1-16 0c0-4 1-9 8-18z" fill="#ffb02e"/><path d="M${x} 50c3 5 4 7 4 9a4 4 0 0 1-8 0c0-2 1-4 4-9z" fill="#fff4c4"/></g><path class="smoke" d="M${x} 62c-7-9 7-14 0-24s5-13 0-20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></g>`;
        }).join("");
        return `<svg class="cake" viewBox="0 0 360 340" role="img" aria-label="Un pastel de cumpleaños con velas y girasoles">
            <g class="cake-plate"><ellipse cx="180" cy="312" rx="164" ry="17" fill="#d9b978"/><ellipse cx="180" cy="307" rx="164" ry="16" fill="#fff6e0"/></g>
            <g class="cake-tier tier-one"><path d="M48 208h264v86q0 14-14 14H62q-14 0-14-14z" fill="#fff1d2"/><path d="M48 272h264v22q0 14-14 14H62q-14 0-14-14z" fill="#f2a49f"/>${icing(48, 196, 264, [18, 34, 22, 40, 26, 30, 44, 20, 32, 18], "#f5c542")}</g>
            <g class="cake-tier tier-two"><path d="M96 124h168v74H96z" fill="#f2a49f"/><path d="M96 176h168v22H96z" fill="#e98a8f"/>${icing(96, 108, 168, [16, 30, 20, 34, 18, 28, 16], "#fff6e0")}</g>
            <g class="cake-flowers">${sunflower(84, 212, 1.15)}${sunflower(118, 200, .8)}${sunflower(278, 204, 1.05)}${sunflower(180, 284, .72)}${sunflower(120, 288, .5)}${sunflower(240, 288, .5)}</g>
            ${candles}</svg>`;
    }

    const BOW = `<path d="M0 0C-14-32-49-39-51-20c-2 16 29 22 51 20z"/><path d="M0 0c14-32 49-39 51-20 2 16-29 22-51 20z"/><path d="M-3-2l-27 23 15-1 4 9L4 0z"/><path d="M3-2l27 23-15-1-4 9L-4 0z"/><rect x="-10" y="-11" width="20" height="17" rx="7"/><path d="M-6-5c-11-16-30-23-34-15-1 8 18 14 34 15zM6-5c11-16 30-23 34-15 1 8-18 14-34 15z" fill="#000" opacity=".13"/>`;

    // Caja cuadrada y plana: la tapa se abre hacia un lado.
    function squareBox({ papel, liston }) {
        return `<rect x="38" y="46" width="156" height="160" rx="7" fill="${papel}"/><rect x="38" y="46" width="156" height="160" rx="7" fill="#000" opacity=".2"/>
            <rect x="42" y="52" width="140" height="144" rx="3" fill="#6b4630"/><rect x="42" y="52" width="140" height="144" rx="3" class="gift-light" fill="#ffe08a"/>
            <g class="gift-lid"><rect x="30" y="40" width="156" height="158" rx="7" fill="${papel}"/><path d="M30 184h156v7q0 7-7 7H37q-7 0-7-7z" fill="#000" opacity=".07"/>
            <g class="gift-front"><path d="M95 40h26v158H95zM30 106h156v26H30z" fill="${liston}"/><g transform="translate(108 119) scale(1.15)" fill="${liston}">${BOW}</g></g></g>`;
    }

    // Caja alargada: la tapa es cuadrada y los lados son rectángulos.
    function tallBox({ papel, liston }) {
        return `<path d="M62 50l48 20v142l-48-20z" fill="${papel}"/><path d="M158 50l-48 20v142l48-20z" fill="${papel}"/><path d="M158 50l-48 20v142l48-20z" fill="#000" opacity=".13"/>
            <path d="M78 56.700l16 6.600v142l-16-6.600zM142 56.700l-16 6.600v142l16-6.600z" fill="${liston}"/><path d="M142 56.700l-16 6.600v142l16-6.600z" fill="#000" opacity=".1"/>
            <path d="M110 30l48 20-48 20-48-20z" fill="#6b4630"/><path class="gift-light" d="M62 50L36-30h148l-26 80-48 20z" fill="url(#giftLight)"/>
            <g class="gift-lid"><path d="M58 45l52 21.700v22L58 67z" fill="${papel}"/><path d="M162 45l-52 21.700v22L162 67z" fill="${papel}"/><path d="M162 45l-52 21.700v22L162 67z" fill="#000" opacity=".17"/><path d="M58 45l52 21.700v22L58 67z" fill="#000" opacity=".05"/>
            <path d="M110 23.300L162 45l-52 21.700L58 45z" fill="${papel}"/><path d="M110 23.300L162 45l-52 21.700L58 45z" fill="#fff" opacity=".17"/>
            <path d="M76 52.500l52-21.700 16 6.700-52 21.700v22l-16-6.700zM144 52.500L92 30.800l-16 6.700 52 21.700v22l16-6.700z" fill="${liston}"/><g transform="translate(110 43) scale(.86)" fill="${liston}">${BOW}</g></g>`;
    }

    /** Dibuja un regalo de cumple.js según su forma: "cuadrada" o "alargada". */
    function gift(item) {
        const square = item.forma === "cuadrada";
        return `<svg class="gift-art gift-${square ? "cuadrada" : "alargada"}" viewBox="0 0 220 230" aria-hidden="true">
            <ellipse cx="${square ? 114 : 110}" cy="${square ? 208 : 200}" rx="${square ? 88 : 64}" ry="${square ? 8 : 16}" fill="#5b4636" opacity=".13"/>${square ? squareBox(item) : tallBox(item)}
            <defs><linearGradient id="giftLight" x1="0" y1="1" x2="0" y2="0"><stop stop-color="#ffe08a" stop-opacity=".95"/><stop offset="1" stop-color="#ffe08a" stop-opacity="0"/></linearGradient></defs></svg>`;
    }

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    /** Lanza confeti desde un punto (0 a 1) del contenedor y limpia el lienzo al terminar. */
    function confetti(host, { x = .5, y = .5, count = 130, power = 1 } = {}) {
        if (reduceMotion) return;
        const canvas = document.createElement("canvas");
        canvas.className = "cumple-confetti";
        canvas.setAttribute("aria-hidden", "true");
        host.appendChild(canvas);
        const width = canvas.clientWidth;
        const height = canvas.clientHeight;
        const ratio = window.Tv ? Tv.ratio(width) : Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = width * ratio;
        canvas.height = height * ratio;
        const context = canvas.getContext("2d");
        const pieces = Array.from({ length: Math.round(count * (window.Tv ? Tv.share : 1)) }, () => {
            const angle = -Math.PI / 2 + (Math.random() - .5) * 2.4;
            const speed = (350 + Math.random() * 750) * power;
            return { x: x * width, y: y * height, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
                w: 6 + Math.random() * 6, h: 8 + Math.random() * 8, turn: Math.random() * 6, spin: (Math.random() - .5) * 12,
                color: COLORS[Math.floor(Math.random() * COLORS.length)] };
        });
        let last = performance.now();
        const born = last;
        function frame(time) {
            const step = Math.min(window.Tv ? Tv.maxStep : .04, Math.max(0, (time - last) / 1000));
            last = time;
            context.setTransform(ratio, 0, 0, ratio, 0, 0);
            context.clearRect(0, 0, width, height);
            let alive = false;
            pieces.forEach((piece) => {
                piece.vx *= 1 - 1.6 * step;
                piece.vy = piece.vy * (1 - 1.6 * step) + 520 * step;
                piece.x += piece.vx * step;
                piece.y += piece.vy * step;
                piece.turn += piece.spin * step;
                if (piece.y > height + 20) return;
                alive = true;
                context.save();
                context.translate(piece.x, piece.y);
                context.rotate(piece.turn);
                context.scale(1, Math.cos(piece.turn * 1.7));
                context.fillStyle = piece.color;
                context.fillRect(-piece.w / 2, -piece.h / 2, piece.w, piece.h);
                context.restore();
            });
            if (alive && time - born < 9000 && canvas.isConnected) requestAnimationFrame(frame);
            else canvas.remove();
        }
        requestAnimationFrame(frame);
    }

    /** Arbolito para la tarjeta de "Nuestras celebraciones" (el grande se dibuja en arbol.js). */
    function tree() {
        const balls = [[150, 92, "#e0a92e"], [176, 128, "#c9405a"], [128, 146, "#f3dfb0"], [160, 186, "#c9405a"], [204, 200, "#e0a92e"], [108, 212, "#e0a92e"], [144, 246, "#f3dfb0"], [190, 256, "#c9405a"]];
        return `<svg viewBox="0 0 300 330" aria-hidden="true"><ellipse cx="150" cy="306" rx="92" ry="11" fill="#5b4636" opacity=".13"/><path d="M138 268h24v36h-24z" fill="#7a5236"/>
            <path d="M150 128l92 144q-92 26-184 0z" fill="#25573f"/><path d="M150 82l72 122q-72 22-144 0z" fill="#2f6b4f"/><path d="M150 38l52 100q-52 18-104 0z" fill="#3d7f5f"/>
            ${balls.map(([x, y, color]) => `<circle cx="${x}" cy="${y}" r="9" fill="${color}"/>`).join("")}${sunflower(150, 36, 1.1)}</svg>`;
    }

    /** Copas para la tarjeta de "Nuestras celebraciones" (las del brindis se dibujan en recuerdo.js). */
    function toast() {
        const glass = (turn) => `<g transform="rotate(${turn} 150 330) translate(${turn > 0 ? -46 : 46} 0)"><path d="M126 96l6 78q2 26 18 26t18-26l6-78z" fill="#fffdf6"/><path d="M128 122l4 52q2 23 18 23t18-23l4-52z" fill="#f0b93c"/><path d="M150 200v76M124 280q26-10 52 0z" fill="#26375f" stroke="#26375f" stroke-width="4" stroke-linecap="round"/><path d="M126 96l6 78q2 26 18 26t18-26l6-78z" fill="none" stroke="#26375f" stroke-width="4" stroke-linejoin="round"/></g>`;
        return `<svg viewBox="0 0 300 310" aria-hidden="true">${glass(9)}${glass(-9)}<path d="M150 62V34M122 68l-13-24M178 68l13-24" stroke="#c9405a" stroke-width="5" stroke-linecap="round"/></svg>`;
    }

    /** Hoja de una carta con los textos de cumple.js: fecha, saludo, párrafos, despedida y firma. */
    function letterPaper(text) {
        const paper = document.createElement("article");
        paper.className = "letter-paper";
        paper.innerHTML = `<svg class="letter-flowers" viewBox="0 0 120 120" aria-hidden="true"><path d="M44 44q22 26 22 72M80 74q-12 14-14 42" fill="none" stroke="#7f9a63" stroke-width="3" stroke-linecap="round"/><path d="M64 92q-20-2-24-16 20-2 24 16z" fill="#8fab72"/>${sunflower(42, 40, 1.35)}${sunflower(84, 66, .95)}</svg>`;
        const add = (content, className) => {
            const node = document.createElement("p");
            node.className = className;
            node.textContent = content || "";
            paper.appendChild(node);
        };
        add(text.fecha, "letter-date");
        add(text.saludo, "letter-hello");
        text.parrafos.forEach((paragraph) => add(paragraph, "letter-text"));
        add(text.despedida, "letter-bye");
        add(text.firma, "letter-signature");
        return paper;
    }

    window.CumpleArt = { COLORS, letterPaper, tree, toast, sunflower, balloons, cake, gift, confetti, reduceMotion };
})();
