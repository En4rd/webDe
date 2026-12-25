/*
 * Fuegos artificiales en el cielo del jardín, detrás de las flores y del mensaje.
 * Salen en las fechas especiales que tienen "fuegos: true" en fechas-especiales.js.
 * De noche brillan más y son más seguidos; de día usan colores intensos para que se vean sobre el cielo claro.
 */
(function () {
    const special = window.SpecialDates && window.SpecialDates.today();
    const garden = document.getElementById("garden");
    if (!special || !special.fuegos || !garden || !window.Fuegos) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const canvas = document.createElement("canvas");
    canvas.className = "garden-fireworks";
    canvas.setAttribute("aria-hidden", "true");
    garden.querySelector(".stars").after(canvas);

    const isNight = () => garden.classList.contains("night-mode");
    const isVisible = () => garden.classList.contains("show") && !document.hidden &&
        !garden.classList.contains("love-page-open") && !garden.classList.contains("memories-page-open");
    const { random } = window.Fuegos;
    const { launch } = window.Fuegos.create(canvas, {
        isDark: isNight,
        canShow: isVisible,
        covers: () => [...garden.querySelectorAll(".message, .sun")]
    });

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
