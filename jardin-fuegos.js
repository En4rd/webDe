/*
 * Fuegos artificiales en el cielo del jardín, detrás de las flores y del mensaje.
 * Salen en las fechas especiales que tienen "fuegos: true" en fechas-especiales.js.
 * De noche brillan más y son más seguidos; de día usan colores intensos para que se vean sobre el cielo claro.
 */
(function () {
    const special = window.SpecialDates && window.SpecialDates.today();
    const garden = document.getElementById("garden");
    if (!special || !special.fuegos || !garden) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const NIGHT_COLORS = ["#ffd76a", "#fff1b8", "#ff7d92", "#8fb4ff", "#7fe0c3", "#d3a4ff"];
    const DAY_COLORS = ["#d99a1c", "#d8405c", "#3563b8", "#1f8f78", "#8a4fc0"];
    const GRAVITY = 70;
    const random = (min, max) => Math.random() * (max - min) + min;
    const pick = (list) => list[Math.floor(Math.random() * list.length)];

    const canvas = document.createElement("canvas");
    canvas.className = "garden-fireworks";
    canvas.setAttribute("aria-hidden", "true");
    garden.querySelector(".stars").after(canvas);
    const context = canvas.getContext("2d");

    let width = 0;
    let height = 0;
    let rockets = [];
    let sparks = [];
    let running = false;
    let last = 0;

    const isNight = () => garden.classList.contains("night-mode");
    const isVisible = () => garden.classList.contains("show") && !document.hidden &&
        !garden.classList.contains("love-page-open") && !garden.classList.contains("memories-page-open");

    function resize() {
        const ratio = Math.min(window.devicePixelRatio || 1, 2);
        width = canvas.clientWidth;
        height = canvas.clientHeight;
        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(height * ratio);
        context.setTransform(ratio, 0, 0, ratio, 0, 0);
        context.lineCap = "round";
    }

    /** Lugar para el estallido: evita el mensaje y el sol o la luna, que lo taparían. */
    function findSpot() {
        const area = garden.getBoundingClientRect();
        const covers = [...garden.querySelectorAll(".message, .sun")]
            .filter((node) => getComputedStyle(node).visibility !== "hidden" && Number(getComputedStyle(node).opacity) > .1)
            .map((node) => node.getBoundingClientRect());
        let spot;
        for (let i = 0; i < 14; i += 1) {
            spot = { x: random(.08, .92) * width, y: random(.1, .5) * height };
            const x = spot.x + area.left;
            const y = spot.y + area.top;
            if (!covers.some((box) => x > box.left - 30 && x < box.right + 30 && y > box.top - 30 && y < box.bottom + 30)) break;
        }
        return spot;
    }

    function launch() {
        if (canvas.clientWidth !== width || canvas.clientHeight !== height) resize();
        const { x, y: targetY } = findSpot();
        const rise = random(.9, 1.3);
        rockets.push({ x, y: height, vy: -(height - targetY) / rise, targetY, color: pick(isNight() ? NIGHT_COLORS : DAY_COLORS) });
        if (!running) {
            running = true;
            last = performance.now();
            requestAnimationFrame(frame);
        }
    }

    function burst(rocket) {
        const night = isNight();
        const colors = night ? NIGHT_COLORS : DAY_COLORS;
        const second = Math.random() < .5 ? rocket.color : pick(colors);
        const reach = Math.min(width, height) * random(.5, .74);
        const count = width < 600 ? 60 : 96;
        for (let i = 0; i < count; i += 1) {
            const angle = (Math.PI * 2 * i) / count + random(-.05, .05);
            const speed = reach * (i % 3 ? random(.92, 1.08) : random(.4, .7));
            sparks.push({ x: rocket.x, y: rocket.y, tailX: rocket.x, tailY: rocket.y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
                age: 0, life: random(1.3, 2.1), size: random(1.8, 3.2), color: i % 3 ? rocket.color : second });
        }
    }

    function line(fromX, fromY, x, y, size, color, alpha) {
        context.globalAlpha = alpha;
        context.strokeStyle = color;
        context.lineWidth = size;
        context.beginPath();
        context.moveTo(fromX, fromY);
        context.lineTo(x, y);
        context.stroke();
    }

    function frame(time) {
        const step = Math.min(.04, Math.max(0, (time - last) / 1000));
        last = time;
        context.globalCompositeOperation = "source-over";
        context.clearRect(0, 0, width, height);
        if (!isVisible()) { rockets = []; sparks = []; }
        if (isNight()) context.globalCompositeOperation = "lighter";
        const strength = isNight() ? 1 : .8;

        rockets = rockets.filter((rocket) => {
            rocket.y += rocket.vy * step;
            if (rocket.y <= rocket.targetY) { burst(rocket); return false; }
            line(rocket.x, rocket.y - rocket.vy * .07, rocket.x, rocket.y, 2.4, rocket.color, .75 * strength);
            return true;
        });
        const drag = Math.exp(-2.1 * step);
        const follow = 1 - Math.exp(-4.5 * step); // la estela alcanza poco a poco a la chispa
        sparks = sparks.filter((spark) => {
            spark.age += step;
            if (spark.age >= spark.life) return false;
            spark.vx *= drag;
            spark.vy = spark.vy * drag + GRAVITY * step;
            spark.x += spark.vx * step;
            spark.y += spark.vy * step;
            spark.tailX += (spark.x - spark.tailX) * follow;
            spark.tailY += (spark.y - spark.tailY) * follow;
            const left = 1 - spark.age / spark.life;
            const alpha = Math.min(1, left * 1.6) * strength;
            line(spark.tailX, spark.tailY, spark.x, spark.y, spark.size * .6, spark.color, alpha * .55);
            line(spark.x, spark.y, spark.x, spark.y, spark.size * 1.5, spark.color, alpha);
            return true;
        });

        running = rockets.length > 0 || sparks.length > 0;
        if (running) requestAnimationFrame(frame);
    }

    function schedule() {
        window.setTimeout(() => {
            if (isVisible()) {
                launch();
                if (isNight() && Math.random() < .4) window.setTimeout(launch, random(200, 500));
            }
            schedule();
        }, isNight() ? random(900, 2000) : random(2200, 4200));
    }

    schedule();
})();
