/* Dibujos y confeti que comparten el inicio y la página de regalos. */
(function () {
    const COLORS = ["#f5c542", "#e8697d", "#f29b6b", "#6fb7a8", "#fff0c2"];

    function balloon(color) {
        return `<svg viewBox="0 0 80 190" aria-hidden="true"><path d="M40 98c-9 26 10 42 0 88" fill="none" stroke="currentColor" stroke-width="1.3" opacity=".45"/><path d="M34 101l6-9 6 9z" fill="${color}"/><path d="M40 3c21 0 35 17 35 41 0 27-22 51-35 51S5 71 5 44C5 20 19 3 40 3z" fill="${color}"/><path d="M64 26c8 24-6 52-24 69 13 0 35-24 35-51 0-8-4-14-11-18z" fill="#000" opacity=".08"/><ellipse cx="25" cy="29" rx="7" ry="13" fill="#fff" opacity=".5" transform="rotate(24 25 29)"/></svg>`;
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

    // Caja en forma de libro: la tapa gira sobre el lomo.
    function bookBox({ papel, liston }) {
        return `<path d="M44 34h136q8 0 8 8v156q0 8-8 8H44z" fill="${papel}"/><path d="M44 34h136q8 0 8 8v156q0 8-8 8H44z" fill="#000" opacity=".2"/>
            <path d="M44 42h136v156H44z" fill="#fff8e4"/><path d="M174 42v156M177.500 42v156M44 192h136M44 195.500h136" stroke="#d9c493" stroke-width="1"/>
            <rect x="54" y="52" width="112" height="132" rx="3" fill="#6b4630"/><rect x="54" y="52" width="112" height="132" rx="3" class="gift-light" fill="#ffe08a"/>
            <g class="gift-lid"><path d="M44 28h130q8 0 8 8v156q0 8-8 8H44z" fill="${papel}"/><rect x="64" y="42" width="106" height="144" rx="4" fill="none" stroke="#fff3cf" stroke-width="2" opacity=".75"/>
            <g class="gift-front"><path d="M104 28h22v172h-22zM56 103h126v22H56z" fill="${liston}"/><g transform="translate(115 114)" fill="${liston}">${BOW}</g></g></g>
            <path d="M44 28h6q8 0 8 8v164q0 6-6 6h-8q-10 0-10-10V38q0-10 10-10z" fill="${papel}"/><path d="M44 28h6q8 0 8 8v164q0 6-6 6h-8q-10 0-10-10V38q0-10 10-10z" fill="#000" opacity=".16"/><path d="M34 54h24M34 60h24M34 174h24M34 180h24" stroke="#fff3cf" stroke-width="2" opacity=".75"/>`;
    }

    // Caja rectangular: la tapa es cuadrada y los lados son rectángulos.
    function tallBox({ papel, liston }) {
        return `<path d="M44 82l66 28v104l-66-28z" fill="${papel}"/><path d="M176 82l-66 28v104l66-28z" fill="${papel}"/><path d="M176 82l-66 28v104l66-28z" fill="#000" opacity=".13"/>
            <path d="M67 91.800l20 8.500v104l-20-8.500zM153 91.800l-20 8.500v104l20-8.500z" fill="${liston}"/><path d="M153 91.800l-20 8.500v104l20-8.500z" fill="#000" opacity=".1"/>
            <path d="M110 54l66 28-66 28-66-28z" fill="#6b4630"/><path class="gift-light" d="M44 82L8-20h204l-36 102-66 28z" fill="url(#giftLight)"/>
            <g class="gift-lid"><path d="M39 76l71 30v24l-71-30z" fill="${papel}"/><path d="M181 76l-71 30v24l71-30z" fill="${papel}"/><path d="M181 76l-71 30v24l71-30z" fill="#000" opacity=".17"/><path d="M39 76l71 30v24l-71-30z" fill="#000" opacity=".05"/>
            <path d="M110 46l71 30-71 30-71-30z" fill="${papel}"/><path d="M110 46l71 30-71 30-71-30z" fill="#fff" opacity=".17"/>
            <path d="M64 86.600l71-30 22 9.300-71 30v24l-22-9.300zM156 86.600l-71-30-22 9.300 71 30v24l22-9.300z" fill="${liston}"/><g transform="translate(110 74)" fill="${liston}">${BOW}</g></g>`;
    }

    /** Dibuja un regalo de cumple.js según su forma: "libro" o "caja". */
    function gift(item) {
        const book = item.forma === "libro";
        return `<svg class="gift-art gift-${book ? "libro" : "caja"}" viewBox="0 0 220 230" aria-hidden="true">
            <ellipse cx="110" cy="${book ? 210 : 200}" rx="${book ? 88 : 84}" ry="${book ? 8 : 20}" fill="#5b4636" opacity=".13"/>${book ? bookBox(item) : tallBox(item)}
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
        const ratio = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = width * ratio;
        canvas.height = height * ratio;
        const context = canvas.getContext("2d");
        const pieces = Array.from({ length: count }, () => {
            const angle = -Math.PI / 2 + (Math.random() - .5) * 2.4;
            const speed = (350 + Math.random() * 750) * power;
            return { x: x * width, y: y * height, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
                w: 6 + Math.random() * 6, h: 8 + Math.random() * 8, turn: Math.random() * 6, spin: (Math.random() - .5) * 12,
                color: COLORS[Math.floor(Math.random() * COLORS.length)] };
        });
        let last = performance.now();
        const born = last;
        function frame(time) {
            const step = Math.min(.04, Math.max(0, (time - last) / 1000));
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

    window.CumpleArt = { COLORS, balloon, cake, gift, confetti, reduceMotion };
})();
