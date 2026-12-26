/*
 * El árbol de nuestra primera Navidad: primero la carta y después el árbol.
 * Cada esfera guarda un vale; los textos se editan en cumple.js.
 * Un vale usado se rompe y se queda así en su esfera (vales.js guarda cuáles).
 * Todo está cerrado hasta que el contador de Navidad llega a cero.
 * Al abrirlas todas se enciende el girasol de la punta.
 */
(function () {
    const { Cumple, CumpleArt, Vales } = window;
    const config = Cumple.config.arbol;
    const byId = (id) => document.getElementById(id);
    const envelope = byId("envelope");
    const letter = byId("letter");
    const tree = byId("tree");
    const top = byId("treeTop");
    const voucher = byId("voucher");
    const topMessage = byId("topMessage");
    const keyDialog = byId("keyDialog");
    const WIDTH = 400;
    const HEIGHT = 520;
    const CENTER = WIDTH / 2;

    // Dónde cuelga cada esfera, de arriba hacia abajo, en las medidas del dibujo.
    const PLACES = [[194, 132], [238, 192], [152, 214], [206, 268], [276, 300], [120, 312], [184, 356], [250, 372]];
    const COLORS = ["#d8a02a", "#c23550", "#e9d3a2", "#c23550", "#d8a02a", "#c23550", "#d8a02a", "#e9d3a2"];
    const vouchers = config.vales.slice(0, PLACES.length);
    const opened = vouchers.map((_, index) => Cumple.remembers("esfera-" + index));
    let drawnScale = 0;
    let current = 0;
    let justCompleted = false;

    /** Azar repetible: el árbol sale igual en cada visita. */
    function seeded(seed) {
        return () => {
            seed = (seed * 16807) % 2147483647;
            return (seed - 1) / 2147483646;
        };
    }

    /* ───────────── Dibujo del árbol ───────────── */

    const TREE_TOP = 52;
    const TREE_BOTTOM = 420;
    const TIERS = 6;

    /** Mitad del ancho del follaje a cierta altura; los pisos le dan el contorno escalonado. */
    function halfWidth(y) {
        const t = (y - TREE_TOP) / (TREE_BOTTOM - TREE_TOP);
        const tier = (t * TIERS) % 1;
        return 6 + t * 142 + (tier - .45) * (12 + t * 26);
    }

    /** Una rama con agujas, del tronco hacia afuera. */
    function branch(context, x, y, endX, endY, color, needle) {
        const steps = Math.max(5, Math.round(Math.hypot(endX - x, endY - y) / 2.6));
        const bendX = x + (endX - x) * .6;
        const bendY = y + (endY - y) * .3;
        context.strokeStyle = color;
        context.beginPath();
        for (let i = 0; i <= steps; i += 1) {
            const t = i / steps;
            const px = (1 - t) * (1 - t) * x + 2 * t * (1 - t) * bendX + t * t * endX;
            const py = (1 - t) * (1 - t) * y + 2 * t * (1 - t) * bendY + t * t * endY;
            const angle = Math.atan2(2 * (1 - t) * (bendY - y) + 2 * t * (endY - bendY), 2 * (1 - t) * (bendX - x) + 2 * t * (endX - bendX));
            const length = needle * (1.05 - t * .5);
            [-.75, .75, 0].forEach((side) => {
                context.moveTo(px, py);
                context.lineTo(px + Math.cos(angle + side) * length, py + Math.sin(angle + side) * length);
            });
        }
        context.stroke();
    }

    /** Sombra del árbol sobre la nieve (la nieve está en arbol.css, para que llegue a los lados). */
    function drawShade(context) {
        const shade = context.createRadialGradient(CENTER, 476, 10, CENTER, 476, 140);
        shade.addColorStop(0, "rgba(38,62,84,.55)");
        shade.addColorStop(1, "rgba(38,62,84,0)");
        context.fillStyle = shade;
        context.save();
        context.translate(0, 476 * .8);
        context.scale(1, .2);
        context.beginPath();
        context.arc(CENTER, 476, 140, 0, Math.PI * 2);
        context.fill();
        context.restore();
    }

    function drawTree() {
        const canvas = byId("treeCanvas");
        const width = canvas.clientWidth;
        if (!width) return;
        const scale = (width / WIDTH) * Math.min(window.devicePixelRatio || 1, 2);
        if (scale === drawnScale) return;
        drawnScale = scale;
        canvas.width = Math.round(WIDTH * scale);
        canvas.height = Math.round(HEIGHT * scale);
        const context = canvas.getContext("2d");
        const random = seeded(1107);
        context.scale(scale, scale);
        context.lineCap = "round";
        drawShade(context);

        const trunk = context.createLinearGradient(CENTER - 13, 0, CENTER + 13, 0);
        trunk.addColorStop(0, "#4a2f20");
        trunk.addColorStop(.45, "#805539");
        trunk.addColorStop(1, "#3d271b");
        context.fillStyle = trunk;
        context.beginPath();
        context.moveTo(CENTER - 10, 400);
        context.lineTo(CENTER + 10, 400);
        context.lineTo(CENTER + 14, 480);
        context.quadraticCurveTo(CENTER, 486, CENTER - 14, 480);
        context.fill();

        // Fondo oscuro para que no se vea el cielo entre las ramas.
        context.fillStyle = "#0e2f25";
        context.beginPath();
        context.moveTo(CENTER, TREE_TOP);
        for (let y = TREE_TOP; y <= TREE_BOTTOM; y += 3) context.lineTo(CENTER + halfWidth(y) * .84, y);
        for (let y = TREE_BOTTOM; y >= TREE_TOP; y -= 3) context.lineTo(CENTER - halfWidth(y) * .84, y);
        context.fill();

        // De abajo hacia arriba: cada piso cae sobre el anterior, más claro en las puntas.
        for (let y = TREE_BOTTOM; y > TREE_TOP; y -= 6.5) {
            const half = halfWidth(y);
            const tier = (((y - TREE_TOP) / (TREE_BOTTOM - TREE_TOP)) * TIERS) % 1;
            const count = Math.max(4, Math.round(half / 5));
            const order = Array.from({ length: count + 1 }, (_, i) => (i / count) * 2 - 1).sort(() => random() - .5);
            order.forEach((side) => {
                const reach = side * half * (.93 + random() * .14);
                const light = 15 + tier * 13 + random() * 8 - Math.abs(side) * 4 - side * 2;
                const drop = 7 + Math.abs(side) * 7 + random() * 6;
                context.lineWidth = .9 + random() * .5;
                branch(context, CENTER + reach * .5, y - 15 - (1 - Math.abs(side)) * 6, CENTER + reach, y + drop,
                    `hsl(${154 - tier * 14 + random() * 8} ${38 + random() * 10}% ${light}%)`, 7.5);
            });
        }
        // Un poco de nieve sobre las puntas.
        context.fillStyle = "rgba(240,247,252,.8)";
        for (let tier = 1; tier <= TIERS; tier += 1) {
            const y = TREE_TOP + (tier / TIERS) * (TREE_BOTTOM - TREE_TOP) - 4;
            const half = halfWidth(y);
            for (let i = 0; i < 26 + tier * 18; i += 1) {
                const side = random() * 2 - 1;
                context.beginPath();
                context.ellipse(CENTER + side * half * .97, y + Math.abs(side) * 9 - random() * 9, 1 + random() * 2.2, .6 + random() * .8, side * .5, 0, Math.PI * 2);
                context.fill();
            }
        }
    }

    function gifts() {
        const box = (x, y, w, h, paper, ribbon) => `<g transform="translate(${x} ${y})"><path d="M0 0h${w}v${h}H0z" fill="${paper}"/><path d="M${w * .72} 0H${w}v${h}H${w * .72}z" fill="#000" opacity=".1"/><path d="M${w / 2 - 4} 0h8v${h}h-8z" fill="${ribbon}"/><path d="M-3-7h${w + 6}v9H-3z" fill="${paper}"/><path d="M-3 0h${w + 6}v2H-3z" fill="#000" opacity=".13"/><path d="M${w / 2 - 4}-7h8v9h-8z" fill="${ribbon}"/><path d="M${w / 2}-7c-5-13-19-15-19-8 0 6 11 9 19 8zM${w / 2}-7c5-13 19-15 19-8 0 6-11 9-19 8z" fill="${ribbon}"/></g>`;
        // Los mismos dos regalos del cumpleaños, junto a los girasoles del jardín.
        const [first, second] = Cumple.config.regalos;
        return `<svg class="tree-gifts" viewBox="0 0 400 520" aria-hidden="true" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none">
            ${box(98, 452, 56, 32, first.papel, first.liston)}${box(250, 440, 34, 46, second.papel, second.liston)}
            <g stroke="#5c8a58" stroke-width="3" fill="none" stroke-linecap="round"><path d="M318 498q-2-20 2-40M338 500q0-12 6-24M74 500q2-14-2-30"/></g>
            ${CumpleArt.sunflower(320, 454, .74)}${CumpleArt.sunflower(345, 474, .52)}${CumpleArt.sunflower(71, 466, .62)}</svg>`;
    }

    /** Series de luces: curvas que cruzan el árbol y se encienden de abajo hacia arriba. */
    function lights() {
        const rows = [410, 362, 312, 262, 214, 168, 124, 88];
        const items = [];
        rows.forEach((y, row) => {
            const half = halfWidth(y) * .86;
            const count = Math.max(3, Math.round(half / 11));
            for (let i = 0; i < count; i += 1) {
                const side = (i / (count - 1)) * 2 - 1;
                const x = CENTER + side * half;
                const lightY = y + side * (row % 2 ? 9 : -9) + (1 - side * side) * 12;
                items.push(`<i style="left:${(x / WIDTH) * 100}%;top:${(lightY / HEIGHT) * 100}%;--d:${(.3 + row * .24 + i * .02).toFixed(2)};--i:${(i * 5 + row * 3) % 9}"></i>`);
            }
        });
        return items.join("");
    }

    /* ───────────── Esferas ───────────── */

    function ball(index) {
        const color = COLORS[index];
        const button = document.createElement("button");
        button.type = "button";
        button.className = "ball" + (opened[index] ? " is-open" : "");
        button.style.cssText = `left:${(PLACES[index][0] / WIDTH) * 100}%;top:${(PLACES[index][1] / HEIGHT) * 100}%;--i:${index}`;
        button.innerHTML = `<svg viewBox="0 0 60 76" aria-hidden="true"><path d="M30 0v11" stroke="#e8cf92" stroke-width="1.500"/><rect x="24" y="9" width="12" height="9" rx="2" fill="#e8c25a"/><circle cx="30" cy="43" r="27" fill="${color}"/><path d="M51 26a27 27 0 0 1-36 39 27 27 0 0 0 36-39z" fill="#000" opacity=".15"/><ellipse cx="20" cy="31" rx="5" ry="8" fill="#fff" opacity=".5" transform="rotate(35 20 31)"/></svg><span class="ball-icon" aria-hidden="true"><i></i><i></i></span>`;
        // Dos copias del icono: enteras se ven como una; con el vale usado se separan en dos mitades.
        button.querySelectorAll("i").forEach((half) => { half.textContent = vouchers[index].icono; });
        button.addEventListener("click", () => openVoucher(index));
        return button;
    }

    function refreshBall(index) {
        const button = byId("treeBalls").children[index];
        const isUsed = Boolean(Vales.usedAt(vouchers[index].id));
        // Si se usó desde el otro teléfono, aquí también cuenta como abierta.
        if (isUsed) opened[index] = true;
        button.classList.toggle("is-open", opened[index]);
        button.classList.toggle("is-used", isUsed);
        button.setAttribute("aria-label", `Esfera ${index + 1} de ${vouchers.length}` +
            (opened[index] ? `, ${isUsed ? "vale usado" : "abierta"}: vale por ${vouchers[index].texto}` : ""));
    }

    function refreshTree() {
        vouchers.forEach((_, index) => refreshBall(index));
        updateHint();
    }

    function updateHint() {
        const count = opened.filter(Boolean).length;
        const done = count === vouchers.length;
        const spent = vouchers.filter((item) => Vales.usedAt(item.id)).length;
        byId("treeHint").textContent = spent === vouchers.length ? "Todos los vales están usados. Qué bonito fue cumplirlos."
            : done && spent ? `${spent} de ${vouchers.length} vales ${spent === 1 ? "usado" : "usados"}. Los demás te esperan.`
            : done ? "Ya las abriste todas. Ahora toca el girasol de la punta."
            : count ? `Llevas ${count} de ${vouchers.length} vales.` : "Toca una esfera para ver lo que guarda.";
        top.classList.toggle("is-on", done);
        top.disabled = !done;
    }

    function openVoucher(index) {
        const wasDone = opened.every(Boolean);
        opened[index] = true;
        justCompleted = !wasDone && opened.every(Boolean);
        Cumple.remember("esfera-" + index);
        current = index;
        refreshBall(index);
        byId("voucherIcon").textContent = vouchers[index].icono;
        byId("voucherNumber").textContent = `${index + 1} de ${vouchers.length}`;
        byId("voucherText").textContent = vouchers[index].texto;
        showVoucherState();
        voucher.showModal();
    }

    /* ───────────── Usar un vale ───────────── */

    const DATE = new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "long", year: "numeric" });

    /** Muestra el boleto entero o roto. Roto son dos copias, cada una recortada por la misma rasgadura. */
    function showVoucherState({ tearing = false, message = "" } = {}) {
        const pieces = byId("voucherPieces");
        const usedAt = Vales.usedAt(vouchers[current].id);
        pieces.querySelector(".voucher-copy")?.remove();
        pieces.classList.toggle("is-torn", Boolean(usedAt));
        pieces.classList.toggle("is-tearing", Boolean(usedAt) && tearing);
        if (usedAt) {
            const copy = pieces.firstElementChild.cloneNode(true);
            copy.classList.add("voucher-copy");
            copy.setAttribute("aria-hidden", "true");
            copy.querySelectorAll("[id]").forEach((node) => node.removeAttribute("id"));
            pieces.appendChild(copy);
        }
        byId("voucherStatus").textContent = message || (usedAt ? `Usado el ${DATE.format(new Date(usedAt))}` : "");
        byId("voucherUse").hidden = Boolean(usedAt) || !Vales.available;
        byId("voucherUndo").hidden = !usedAt || !Vales.available;
    }

    /** Pide la palabra clave de la lista si este dispositivo aún no la tiene. Devuelve true si ya se puede guardar. */
    function ensureKey() {
        if (Cumple.isPreview || getWishlistKey()) return Promise.resolve(true);
        byId("keyHelp").textContent = "Es la misma de nuestra lista. Solo se pide una vez en este dispositivo.";
        byId("keyInput").value = "";
        byId("keySubmit").disabled = false;
        keyDialog.showModal();
        return new Promise((resolve) => {
            keyDialog.addEventListener("close", () => resolve(Boolean(getWishlistKey())), { once: true });
        });
    }

    byId("keyForm").addEventListener("submit", async (event) => {
        event.preventDefault();
        const key = byId("keyInput").value.trim();
        if (!key) return;
        byId("keySubmit").disabled = true;
        try {
            await sendWishlistAction({ accion: "verificar" }, key);
            if (!keyDialog.open) return; // se canceló mientras se verificaba
            setWishlistKey(key);
            keyDialog.close();
        } catch (error) {
            byId("keyHelp").textContent = error.code === "clave" ? "Esa no es la clave. Inténtalo otra vez." : "No se pudo revisar la clave. Inténtalo en un momento.";
            byId("keySubmit").disabled = false;
            byId("keyInput").select();
        }
    });

    async function changeVoucher(isUsed) {
        const index = current;
        if (!(await ensureKey()) || !voucher.open || current !== index) return;
        const saved = Vales.set(vouchers[index].id, isUsed);
        showVoucherState({ tearing: isUsed });
        refreshTree();
        byId(isUsed ? "voucherUndo" : "voucherUse").focus({ preventScroll: true });
        if (isUsed) {
            const box = byId("voucherPieces").getBoundingClientRect();
            CumpleArt.confetti(voucher, { x: .5, y: (box.top + box.height / 2) / window.innerHeight, count: 70, power: .7 });
        }
        try {
            await saved;
        } catch (error) {
            if (error.code === "clave") setWishlistKey("");
            refreshTree();
            if (current === index) {
                showVoucherState({ message: error.code === "clave" ? "La clave cambió. Inténtalo otra vez para escribirla." : "No se pudo guardar. Inténtalo otra vez en un momento." });
            }
        }
    }

    byId("voucherUse").addEventListener("click", () => changeVoucher(true));
    byId("voucherUndo").addEventListener("click", () => changeVoucher(false));

    /* ───────────── Etapas: sobre, carta y árbol ───────────── */

    function showStage(stage) {
        byId("letterStage").hidden = stage === "arbol";
        byId("treeStage").hidden = stage !== "arbol";
        envelope.hidden = stage !== "sobre";
        letter.hidden = stage !== "carta";
        byId("letterTitle").hidden = stage === "carta";
        envelope.classList.remove("is-open");
        window.scrollTo(0, 0);
        if (stage === "arbol") {
            drawTree();
            window.setTimeout(() => tree.classList.add("is-lit"), 350);
        } else {
            tree.classList.remove("is-lit");
        }
    }

    function openLetter() {
        showStage("carta");
        letter.focus({ preventScroll: true });
    }

    envelope.addEventListener("click", () => {
        if (envelope.classList.contains("is-open")) return;
        envelope.classList.add("is-open");
        window.setTimeout(openLetter, CumpleArt.reduceMotion ? 100 : 1250);
    });
    byId("letterAgain").addEventListener("click", openLetter);

    letter.appendChild(CumpleArt.letterPaper(config.carta));
    const next = letter.appendChild(document.createElement("button"));
    next.type = "button";
    next.className = "fiesta-button";
    next.textContent = "Ver nuestro árbol";
    next.addEventListener("click", () => {
        Cumple.remember("carta-arbol");
        showStage("arbol");
        byId("treeTitle").focus({ preventScroll: true });
    });

    const flower = `<svg viewBox="-26 -26 52 52" aria-hidden="true">${CumpleArt.sunflower(0, 0, 1)}</svg>`;
    top.innerHTML = flower;
    byId("topFlower").innerHTML = flower;
    byId("topTitle").textContent = config.punta.titulo;
    byId("topText").textContent = config.punta.texto;
    byId("voucherNote").textContent = config.valeNota;
    byId("voucherFrom").textContent = `Para ${Cumple.config.apodo}, de ${config.carta.firma}`;
    byId("treeCanvas").insertAdjacentHTML("afterend", gifts());
    byId("treeLights").innerHTML = lights();
    byId("treeBalls").append(...vouchers.map((_, index) => ball(index)));
    refreshTree();
    Vales.load().then(() => {
        refreshTree();
        if (voucher.open) showVoucherState();
    }).catch((error) => console.warn("No se pudieron leer los vales usados:", error));

    top.addEventListener("click", () => topMessage.showModal());
    [voucher, topMessage, keyDialog].forEach((dialog) => {
        dialog.querySelector("[data-close]").addEventListener("click", () => dialog.close());
        dialog.addEventListener("click", (event) => { if (event.target === dialog) dialog.close(); });
    });
    voucher.addEventListener("close", () => {
        updateHint();
        if (justCompleted) CumpleArt.confetti(document.body, { y: .35, count: 150 });
        justCompleted = false;
    });

    const random = seeded(24);
    byId("snow").innerHTML = Array.from({ length: 46 }, () =>
        `<i style="--x:${(random() * 100).toFixed(1)};--s:${(2 + random() * 4).toFixed(1)};--t:${(11 + random() * 12).toFixed(1)};--p:${random().toFixed(2)}"></i>`).join("");

    // Pasada la Navidad se llega aquí desde "Nuestras celebraciones".
    if (Cumple.now() >= Date.parse(Cumple.config.navidadFin)) {
        byId("backLink").href = "celebraciones.html" + (Cumple.isPreview ? window.location.search : "");
        byId("backLink").textContent = "← Celebraciones";
    }

    window.addEventListener("resize", drawTree);
    /** Antes de Navidad solo se ve el sobre cerrado; al llegar la hora se puede abrir sin recargar. */
    function unlock() {
        const ready = Cumple.now() >= Date.parse(Cumple.config.navidad);
        envelope.disabled = !ready;
        byId("letterTitle").innerHTML = ready ? "Primero, <em>una carta</em>" : "Todavía <em>no se abre</em>";
        byId("envelopeAction").textContent = ready ? "Abrir la carta" : "Se abre cuando llegue Navidad";
        return ready;
    }

    if (unlock()) {
        showStage(Cumple.remembers("carta-arbol") ? "arbol" : "sobre");
    } else {
        showStage("sobre");
        const timer = window.setInterval(() => { if (unlock()) window.clearInterval(timer); }, 500);
    }
})();
