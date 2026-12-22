/* Recuadros de días, horas, minutos y segundos que comparten los contadores del inicio. */
(function () {
    const UNITS = [["días", 86400], ["horas", 3600], ["minutos", 60], ["segundos", 1]];

    window.CuentaRegresiva = {
        /** HTML del contador. "units" permite mostrar menos recuadros (3 = sin segundos). */
        html(label, units = UNITS.length, className = "") {
            return `<div class="countdown ${className}" role="timer" aria-label="${label}">
                ${UNITS.slice(0, units).map(([unit]) => `<div><b data-unit="${unit}">0</b><span>${unit}</span></div>`).join("")}
            </div>`;
        },
        /** Actualiza el contador que está dentro de "root" con los milisegundos que faltan. */
        update(root, milliseconds) {
            let left = Math.ceil(milliseconds / 1000);
            root.querySelector(".countdown").classList.toggle("is-final", left <= 10);
            UNITS.forEach(([unit, size]) => {
                const value = String(Math.floor(left / size)).padStart(unit === "días" ? 1 : 2, "0");
                left %= size;
                const node = root.querySelector(`[data-unit="${unit}"]`);
                if (node && node.textContent !== value) node.textContent = value;
            });
        }
    };
})();
