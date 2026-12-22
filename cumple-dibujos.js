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

    function gift(paper, ribbon) {
        return `<svg class="gift-art" viewBox="0 0 220 230" aria-hidden="true">
            <ellipse cx="110" cy="216" rx="92" ry="9" fill="#5b4636" opacity=".13"/>
            <path class="gift-light" d="M46 104L4 0h212l-42 104z" fill="url(#giftLight)"/>
            <g><rect x="28" y="98" width="164" height="116" rx="7" fill="${paper}"/><path d="M28 98h164v15H28z" fill="#000" opacity=".12"/><path d="M160 98h32v109q0 7-7 7h-25z" fill="#000" opacity=".06"/><rect x="96" y="98" width="28" height="116" fill="${ribbon}"/></g>
            <g class="gift-lid"><rect x="18" y="70" width="184" height="36" rx="7" fill="${paper}"/><path d="M18 96h184v3q0 7-7 7H25q-7 0-7-7z" fill="#000" opacity=".09"/><rect x="96" y="70" width="28" height="36" fill="${ribbon}"/>
            <g fill="${ribbon}"><path d="M110 68C92 26 48 18 46 42c-2 20 36 28 64 26z"/><path d="M110 68c18-42 62-50 64-26 2 20-36 28-64 26z"/><path d="M106 66l-34 28 18-1 5 11 19-36z"/><path d="M114 66l34 28-18-1-5 11-19-36z"/><rect x="98" y="54" width="24" height="20" rx="8"/></g>
            <g fill="#000" opacity=".13"><path d="M102 62C88 42 64 34 60 43c-2 10 22 18 42 19z"/><path d="M118 62c14-20 38-28 42-19 2 10-22 18-42 19z"/></g></g>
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
