/*
 * El jardín crece con nosotros: un girasol especial por cada mes juntos.
 *   - Cada día 11 nace uno nuevo (contando desde el inicio de la relación).
 *   - Siempre aparecen en el mismo lugar, así que el jardín se va llenando con el tiempo.
 *   - Al tocar uno se muestra qué mes representa; el día 11 el nuevo florece con un aviso.
 * Respeta la vista previa ?fecha=AAAA-MM-DD de fechas-especiales.js.
 */
(function () {
    const MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
    let card, cardTimer, badge;

    function today() {
        return window.SpecialDates && window.SpecialDates.currentDate ? window.SpecialDates.currentDate() : new Date();
    }

    /** Meses completos juntos a la fecha dada. */
    function monthsTogether(start, date) {
        let months = (date.getFullYear() - start.getFullYear()) * 12 + (date.getMonth() - start.getMonth());
        if (date.getDate() < start.getDate()) months -= 1;
        return Math.max(0, months);
    }

    function milestoneDate(start, month) {
        return new Date(start.getFullYear(), start.getMonth() + month, start.getDate());
    }

    function formatDate(date) {
        return date.getDate() + " de " + MONTHS[date.getMonth()] + " de " + date.getFullYear();
    }

    function monthLabel(month) {
        if (month % 12 === 0) return month === 12 ? "1 año juntos" : month / 12 + " años juntos";
        return month === 1 ? "1 mes juntos" : month + " meses juntos";
    }

    function showCard(title, text, garden) {
        if (!card) {
            card = document.createElement("div");
            card.className = "growth-card";
            card.setAttribute("role", "status");
            garden.appendChild(card);
        }
        card.replaceChildren();
        const strong = document.createElement("strong");
        strong.textContent = title;
        const small = document.createElement("span");
        small.textContent = text;
        card.append(strong, small);
        card.classList.add("is-visible");
        clearTimeout(cardTimer);
        cardTimer = setTimeout(() => card.classList.remove("is-visible"), 4500);
    }

    function plant({ field, garden, createFlower, startDate }) {
        const date = today();
        const count = monthsTogether(startDate, date);
        const isNewToday = count > 0 && date.getDate() === startDate.getDate();

        for (let month = 1; month <= count; month += 1) {
            const flower = createFlower();
            const isNewest = isNewToday && month === count;
            // Posición fija para cada mes (proporción áurea): no cambia entre visitas.
            const left = 4 + ((month * 0.6180339887) % 1) * 88;
            const scale = 1.12 + ((month * 37) % 10) / 60;
            flower.classList.add("is-milestone");
            if (isNewest) flower.classList.add("is-newest");
            flower.style.left = left.toFixed(2) + "%";
            flower.style.setProperty("--scale", scale.toFixed(2));
            flower.style.setProperty("--layer", String(40 + (month % 5)));
            flower.style.setProperty("--flower-bottom", (-14 + ((month * 13) % 18)) + "px");
            flower.style.setProperty("--delay", isNewest ? "3.2s" : (1.2 + (month % 6) * 0.25).toFixed(2) + "s");

            const when = milestoneDate(startDate, month);
            const hit = document.createElement("button");
            hit.type = "button";
            hit.className = "milestone-hit";
            hit.setAttribute("aria-label", "Girasol de " + monthLabel(month) + ", " + formatDate(when));
            hit.addEventListener("click", () => {
                showCard("🌻 " + monthLabel(month), formatDate(when), garden);
            });
            flower.appendChild(hit);
            // En la tele los girasoles van en filas (script.js); estos van en la del frente.
            (field.querySelector(".flower-row:last-child") || field).appendChild(flower);
        }

        // Contador discreto.
        if (!badge) {
            badge = document.createElement("button");
            badge.type = "button";
            badge.className = "growth-badge";
            garden.appendChild(badge);
            badge.addEventListener("click", () => {
                const next = milestoneDate(startDate, count + 1);
                showCard("Nuestro jardín crece con nosotros", "Cada mes nace un girasol nuevo. El próximo florece el " + formatDate(next) + ".", garden);
            });
        }
        badge.textContent = count === 0
            ? "🌱 Nuestro primer girasol está por nacer"
            : "🌻 " + count + (count === 1 ? " girasol" : " girasoles") + " · uno por cada mes juntos";

        if (isNewToday) {
            setTimeout(() => {
                showCard("Hoy cumplimos " + monthLabel(count).replace(" juntos", "") + " 💛", "Nació un girasol nuevo en nuestro jardín. Búscalo: es el que brilla más.", garden);
            }, 4200);
        }
    }

    window.GardenGrowth = { plant, monthsTogether };
})();
