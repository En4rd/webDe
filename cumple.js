/*
 * Sorpresa de cumpleaños.
 * Aquí se edita todo: la hora en que termina el contador, los regalos y sus videos.
 *
 * Para verla sin esperar:
 *   index.html?contador=10          el contador empieza a 10 segundos de terminar
 *   index.html?fecha=2026-12-23     el día del cumpleaños
 *   regalos.html?fecha=2026-12-23   los regalos ya desbloqueados
 */
(function () {
    const CONFIG = {
        nombre: "Mayra Luz",

        // Cuándo termina el contador y cuándo se quita la decoración del inicio.
        // El "-07:00" es la hora de Hermosillo, así termina en el mismo instante en cualquier teléfono.
        inicio: "2026-12-23T00:00:00-07:00",
        fin: "2026-12-24T00:00:00-07:00",

        // Carta que aparece antes de los regalos y explica cómo abrirlos.
        carta: {
            titulo: "Antes de abrir tus regalos",
            inicio: "Mi amor, aquí hay dos regalos, y los mismos dos están contigo de verdad. La idea es abrirlos al mismo tiempo:",
            pasos: [
                "Elige un regalo de la pantalla y busca el de verdad que tiene la misma forma.",
                "Tócalo aquí y abre el de verdad al mismo tiempo.",
                "Mira el video que aparece: ahí te cuento por qué lo elegí para ti. Después sigue con el otro."
            ],
            firma: "Feliz cumpleaños, mi girasol. 🌻"
        },

        // video: enlace de Google Drive (compartido como "Cualquier persona con el enlace"),
        //        enlace de YouTube, o la ruta de un archivo .mp4.
        // vertical: true si el video se grabó con el teléfono parado.
        // forma: "cuadrada" (plana) o "alargada" (tapa cuadrada y lados rectangulares),
        //        como el regalo de verdad, para que sepa cuál es cuál.
        // papel y liston: colores del regalo.
        regalos: [
            { titulo: "Regalo 1", forma: "cuadrada", papel: "#f3bd3a", liston: "#d9546a", video: "", vertical: true },
            { titulo: "Regalo 2", forma: "alargada", papel: "#e98a8f", liston: "#fff3d0", video: "", vertical: true }
        ]
    };

    const start = Date.parse(CONFIG.inicio);
    const end = Date.parse(CONFIG.fin);
    const params = new URLSearchParams(window.location.search);

    // Vista previa: se desplaza el reloj; sin parámetros se usa la hora real.
    let offset = 0;
    const seconds = params.get("contador");
    const date = (params.get("fecha") || "").match(/^(\d{4}-\d{2}-\d{2})$/);
    if (/^\d+$/.test(seconds || "")) offset = start - Number(seconds) * 1000 - Date.now();
    else if (date) offset = Date.parse(date[1] + "T12:00:00-07:00") - Date.now();
    const isPreview = Number.isFinite(offset) && offset !== 0;
    if (!isPreview) offset = 0;

    const now = () => Date.now() + offset;

    window.Cumple = {
        config: CONFIG,
        isPreview,
        /** "antes" (contador), "fiesta" (el día) o "despues" (solo quedan los regalos). */
        phase() {
            const time = now();
            return time < start ? "antes" : time < end ? "fiesta" : "despues";
        },
        /** Milisegundos que faltan para que termine el contador. */
        remaining: () => Math.max(0, start - now()),
        /** Enlace a los regalos; en vista previa conserva la fecha desbloqueada. */
        giftsUrl: () => "regalos.html" + (isPreview ? "?fecha=" + CONFIG.inicio.slice(0, 10) : ""),
        /** Recuerda algo en este navegador. La vista previa no deja rastro. */
        remember(key) {
            if (isPreview) return;
            try { localStorage.setItem("cumple2026:" + key, "1"); } catch (error) { /* sin almacenamiento */ }
        },
        remembers(key) {
            if (isPreview) return false;
            try { return localStorage.getItem("cumple2026:" + key) === "1"; } catch (error) { return false; }
        }
    };
})();
