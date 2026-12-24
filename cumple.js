/*
 * Sorpresa de cumpleaños.
 * Aquí se edita todo: la hora en que termina el contador, los regalos y sus videos.
 *
 * Para verla sin esperar:
 *   index.html?contador=10          el contador empieza a 10 segundos de terminar
 *   index.html?fecha=2026-12-23     el día del cumpleaños
 *   regalos.html?fecha=2026-12-23   los regalos ya desbloqueados
 *   index.html?fecha=2026-12-24     el día siguiente, con todo guardado en "Nuestras celebraciones"
 *   index.html?navidad=10           el contador de Navidad empieza a 10 segundos de terminar
 *   arbol.html?fecha=2026-12-25     la carta y el árbol de Navidad, como si fuera la primera vez
 *   index.html?anio=10              el contador de Año Nuevo empieza a 10 segundos de terminar
 */
(function () {
    const CONFIG = {
        // Cómo le dices en los contadores, los saludos y el pastel: "¡Feliz cumpleaños, mi amor!"
        apodo: "mi amor",

        // Cuándo termina el contador y cuándo se quita la decoración del inicio.
        // El "-07:00" es la hora de Hermosillo, así termina en el mismo instante en cualquier teléfono.
        inicio: "2026-12-23T00:00:00-07:00",
        fin: "2026-12-24T00:00:00-07:00",

        // Contador de Navidad (navidad.js): cuándo llega a cero y cuándo se quita del inicio.
        navidad: "2026-12-25T00:00:00-07:00",
        navidadFin: "2026-12-26T00:00:00-07:00",

        // Contador de Año Nuevo (anio-nuevo.js): cuándo llega a cero y cuándo se quita del inicio.
        anioNuevo: "2027-01-01T00:00:00-07:00",
        anioNuevoFin: "2027-01-02T00:00:00-07:00",

        // Carta que aparece antes de los regalos y explica cómo abrirlos.
        carta: {
            fecha: "23 de diciembre de 2026",
            saludo: "Mi amor:",
            parrafos: [
                "Hoy es tu día, y quise que abrir tus regalos fuera algo de los dos.",
                "Aquí vas a ver dos regalos, y los mismos dos están contigo de verdad. Elige uno en la pantalla, busca el que tiene la misma forma y ábrelos al mismo tiempo: tócalo aquí mientras abres el tuyo.",
                "Cuando se abra, va a salir un video mío donde te cuento por qué lo elegí para ti. Míralo con calma y después sigue con el otro.",
                "Feliz cumpleaños, mi girasol."
            ],
            despedida: "Con todo mi amor,",
            firma: "Carlos"
        },

        // Árbol de nuestra primera Navidad (arbol.html): primero la carta y después el árbol.
        // Se puede abrir cuando el contador de Navidad llega a cero.
        arbol: {
            carta: {
                fecha: "Navidad de 2026",
                saludo: "Mi amor:",
                parrafos: [
                    "Esta es nuestra primera Navidad juntos, y quería que tuviera su propio árbol.",
                    "Lo que vas a ver ahora es eso: el árbol de nuestra primera Navidad. En cada esfera guardé un vale: un regalito mío que puedes cobrar cuando tú quieras. Tócalas una por una, sin prisa.",
                    "Cuando las hayas abierto todas, mira hasta arriba: la punta se va a encender para ti.",
                    "Ojalá sea el primero de muchos árboles."
                ],
                despedida: "Con todo mi amor,",
                firma: "Carlos"
            },
            // Un vale por esfera (hasta 8). El texto va después de "Vale por"; el icono se queda en la esfera ya abierta.
            vales: [
                { icono: "🍽️", texto: "una cena donde tú elijas" },
                { icono: "🎬", texto: "una noche de películas, tú escoges todas" },
                { icono: "🤗", texto: "un abrazo sin límite de tiempo" },
                { icono: "🍳", texto: "un desayuno hecho por mí" },
                { icono: "🌹", texto: "una cita sorpresa" },
                { icono: "😄", texto: "un “tienes razón”, sin discutir" },
                { icono: "⭐", texto: "un deseo, el que tú quieras" }
            ],
            valeNota: "No vence nunca. Enséñamelo cuando lo quieras cobrar.",
            // La punta del árbol, que se enciende al abrir todas las esferas.
            punta: {
                titulo: "Feliz Navidad, mi girasol",
                texto: "En la punta de otros árboles va una estrella. En el nuestro va un girasol, porque la luz de mi vida eres tú."
            }
        },

        // video: enlace de Google Drive (compartido como "Cualquier persona con el enlace"),
        //        enlace de YouTube, o la ruta de un archivo .mp4.
        // vertical: true si el video se grabó con el teléfono parado.
        // forma: "cuadrada" (plana) o "alargada" (tapa cuadrada y lados rectangulares),
        //        como el regalo de verdad, para que sepa cuál es cuál.
        // papel y liston: colores del regalo.
        regalos: [
            { titulo: "Regalo 1", forma: "cuadrada", papel: "#f3bd3a", liston: "#d9546a", video: "https://drive.google.com/file/d/1z31BpCHvqWUTJKS5oLjFTvFQqgFZCcME/view", vertical: true },
            { titulo: "Regalo 2", forma: "alargada", papel: "#e98a8f", liston: "#fff3d0", video: "https://drive.google.com/file/d/1MDp70KHmqhRq6tXCfP-9uWN8btHk00MN/view", vertical: true }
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
    else if (/^\d+$/.test(params.get("navidad") || "")) offset = Date.parse(CONFIG.navidad) - Number(params.get("navidad")) * 1000 - Date.now();
    else if (/^\d+$/.test(params.get("anio") || "")) offset = Date.parse(CONFIG.anioNuevo) - Number(params.get("anio")) * 1000 - Date.now();
    else if (date) offset = Date.parse(date[1] + "T12:00:00-07:00") - Date.now();
    const isPreview = Number.isFinite(offset) && offset !== 0;
    if (!isPreview) offset = 0;

    const now = () => Date.now() + offset;

    window.Cumple = {
        config: CONFIG,
        isPreview,
        now,
        /** "antes" (contador), "fiesta" (el día) o "despues" (solo quedan los regalos). */
        phase() {
            const time = now();
            return time < start ? "antes" : time < end ? "fiesta" : "despues";
        },
        /** Milisegundos que faltan para que termine el contador. */
        remaining: () => Math.max(0, start - now()),
        /** Enlace a otra página de la sorpresa; en vista previa conserva la etapa desbloqueada. */
        link(page) {
            if (!isPreview) return page;
            return page + "?fecha=" + (now() < end ? CONFIG.inicio : CONFIG.fin).slice(0, 10);
        },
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
