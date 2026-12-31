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
 *   recuerdo.html?fecha=2027-01-01  "Nuestro 2026" ya abierto, con los momentos del año y el brindis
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
            // El id identifica al vale en Drive cuando se usa: no lo cambies aunque cambies el texto.
            vales: [
                { id: "cena", icono: "🍽️", texto: "una cena donde tú elijas" },
                { id: "peliculas", icono: "🎬", texto: "una noche de películas, tú escoges todas" },
                { id: "abrazo", icono: "🤗", texto: "un abrazo sin límite de tiempo" },
                { id: "desayuno", icono: "🍳", texto: "un desayuno hecho por mí" },
                { id: "cita", icono: "🌹", texto: "una cita sorpresa" },
                { id: "tienes-razon", icono: "😄", texto: "un “tienes razón”, sin discutir" },
                { id: "deseo", icono: "⭐", texto: "un deseo, el que tú quieras" }
            ],
            valeNota: "No vence nunca. Enséñamelo cuando lo quieras cobrar.",
            // La punta del árbol, que se enciende al abrir todas las esferas.
            punta: {
                titulo: "Feliz Navidad, mi girasol",
                texto: "En la punta de otros árboles va una estrella. En el nuestro va un girasol, porque la luz de mi vida eres tú."
            }
        },

        // Nuestro 2026 (recuerdo.html): se abre cuando el contador de Año Nuevo llega a cero.
        recuerdo: {
            juntosDesde: "2026-07-11",
            portada: {
                titulo: "Nuestro *2026*", // lo que va entre *asteriscos* sale en dorado
                parrafos: [
                    "Mi amor, antes de empezar el año nuevo quiero que volvamos a pasar por este.",
                    "Cada momento va a encender una estrella. Ve despacio, son nuestras."
                ]
            },
            // Un momento por fecha (AAAA-MM-DD). Si hay un álbum de Drive de ese día, salen sus fotos.
            // fotos: nombres de las que quieres mostrar, sin el número; sin esta línea se eligen solas.
            // simbolo: dibujo para un momento sin fotos (recuerdo-simbolos.js): "mensaje", "platica", "calendario" o "girasoles".
            // Los álbumes de 2026 que no estén aquí se agregan solos, con fraseNueva.
            momentos: [
                { fecha: "2026-06-09", titulo: "Te mandé mi nuevo número", frase: "Era solo un mensaje. No tenía idea de todo lo que venía detrás.", simbolo: "mensaje" },
                { fecha: "2026-06-15", titulo: "Nos volvimos a hablar", frase: "Y desde ese día ya no quise que se acabara la plática.", simbolo: "platica" },
                { fecha: "2026-06-25", titulo: "Nuestra primera cita", frase: "Ese día supe que quería una segunda, una tercera y todas las que siguieran.", simbolo: "calendario" },
                { fecha: "2026-07-11", titulo: "Nuestro comienzo", frase: "El día en que tú y yo volvimos a ser nosotros.", simbolo: "girasoles" },
                { fecha: "2026-09-10", titulo: "La boda", frase: "Fuimos a celebrar el amor de otros y yo no podía dejar de mirar el mío.", fotos: ["Solo Nosotros", "Reflejo", "Instante Feliz"] },
                { fecha: "2026-10-08", titulo: "Noche de pizza", frase: "Gorros de colores, harina y tú. No me hacía falta nada más.", fotos: ["Noche de Pizza", "Modo chef"] },
                { fecha: "2026-11-06", titulo: "Nuestro primer viaje", frase: "El mar estaba precioso, y aun así la mejor vista eras tú.", fotos: ["Beso De Mar", "En La Orilla", "Detras De Camaras"] },
                { fecha: "2026-11-28", titulo: "El zoológico, nuestro segundo viaje", frase: "Vimos linces, osos y un tigre blanco, y mis fotos favoritas son en las que sales tú.", fotos: ["Besito en la mejilla", "Juntos bajo la palapa", "Beso de despedida"] },
                { fecha: "2026-12-23", titulo: "Tu cumpleaños", frase: "Un día entero para celebrar que existes.", fotos: ["Tu sonrisa de cumpleaños", "Tu pastel de Snoopy", "Entre flores y regalos"] },
                { fecha: "2026-12-25", titulo: "Nuestra primera Navidad", frase: "El primero de muchos árboles." }
            ],
            fraseNueva: "Otro día que quiero guardar para siempre.",
            cielo: { titulo: "Mira lo que dibujamos", texto: "Todo eso cupo en un año que ni siquiera empezamos juntos." },
            brindis: {
                titulo: "Levanta tu copa",
                final: "¡Feliz 2027, mi amor!",
                texto: "Por lo que vivimos, por lo que nos falta y porque el próximo lo empezamos juntos desde el primer día.",
                firma: "Carlos"
            },
            // Después del brindis: una pantalla con este texto y una estrella que abre el video.
            // video: enlace directo a un .mp4 (se ve tal cual, en HD) o enlace de Google Drive o YouTube.
            // Sin video, esta parte no aparece.
            sorpresa: {
                texto: "Una última *cosa más*",
                pista: "Toca la estrella",
                video: "https://xfsrtn88obenmuqm.public.blob.vercel-storage.com/tu-y-yo-hd.mp4"
            },
            // Al terminar el video: un audio con tu voz y una onda que se mueve cuando hablas.
            // audio: enlace directo al archivo. onda: el volumen del audio, 20 valores por segundo de 0 a z;
            // sale del mismo audio, así que hay que volver a calcularla si lo cambias.
            // Sin audio, esta parte no aparece.
            voz: {
                titulo: "Y esto quería *decírtelo yo*",
                audio: "",
                onda: ""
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
        /** Convierte el enlace configurado en un reproductor, o null si aún no hay video. */
        player(link) {
            if (!link) return null;
            const drive = link.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:.*&)?id=)([\w-]+)/);
            const youtube = link.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/))([\w-]{11})/);
            if (drive || youtube) {
                const player = document.createElement("iframe");
                // resourcekey: algunos enlaces de Drive lo necesitan para abrirse sin iniciar sesión.
                const key = link.match(/[?&]resourcekey=([\w-]+)/);
                player.src = drive
                    ? "https://drive.google.com/file/d/" + drive[1] + "/preview" + (key ? "?resourcekey=" + key[1] : "")
                    : "https://www.youtube-nocookie.com/embed/" + youtube[1] + "?autoplay=1&playsinline=1&rel=0";
                player.allow = "autoplay; fullscreen; encrypted-media";
                player.allowFullscreen = true;
                return player;
            }
            const player = document.createElement("video");
            player.src = link;
            player.controls = true;
            player.playsInline = true;
            return player;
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
