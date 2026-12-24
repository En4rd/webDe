/*
 * Fechas especiales del jardín.
 * En estas fechas cambian la portada del jardín, el mensaje y la lluvia de la escena,
 * y la página principal muestra un listón con un enlace al jardín.
 *
 * Para editar: cambia los textos de cada fecha. En los mensajes, {años} se reemplaza
 * por los años que llevan juntos (contando desde START_YEAR).
 * Efectos disponibles: "corazones", "confeti", "nieve", "destellos".
 * Con "fuegos: true" también hay fuegos artificiales en el cielo (jardin-fuegos.js).
 *
 * Para ver cómo se ve una fecha sin esperar: abre jardin.html?fecha=2027-07-11
 * (o index.html?fecha=2027-07-11 para el listón del inicio).
 */
(function () {
    const START_YEAR = 2026; // Juntos desde el 11 de julio de 2026

    const SPECIAL_DATES = [
        {
            id: "aniversario",
            from: [7, 11], to: [7, 11],
            effect: "corazones",
            ribbon: "Hoy es nuestro aniversario 💛",
            intro: { eyebrow: "HOY ES UN DÍA MUY NUESTRO", small: "Feliz aniversario...", emoji: "💛", title: "Un año más contigo", button: "Abrir 💛" },
            message: {
                title: "Feliz aniversario, mi amor 💛",
                paragraphs: [
                    "Hoy cumplimos {años} desde que empezó esta pequeña historia. Gracias por cada día, por cada risa y por elegirme también.",
                    "Este jardín sigue floreciendo, igual que lo nuestro. Y lo mejor todavía está por venir."
                ],
                signature: "Te quiero muchísimo. 🌻"
            }
        },
        {
            id: "cumple-ella",
            from: [12, 23], to: [12, 23],
            effect: "confeti",
            ribbon: "¡Hoy es tu cumpleaños! 🎂",
            intro: { eyebrow: "HOY ES TU DÍA", small: "Hay una fiesta esperándote...", emoji: "🎂", title: "¡Feliz cumpleaños!", button: "Abrir 🎁" },
            message: {
                title: "¡Feliz cumpleaños, mi amor! 🎂",
                paragraphs: [
                    "Hoy el jardín se vistió de fiesta porque es tu día. Ojalá este nuevo año te traiga tantas flores como sonrisas me has regalado.",
                    "Que todo lo bonito que das te regrese multiplicado."
                ],
                signature: "Feliz cumpleaños, mi girasol. 💛"
            }
        },
        {
            id: "cumple-el",
            from: null, to: null, // Pon aquí tu cumpleaños, por ejemplo: from: [5, 9], to: [5, 9]
            effect: "confeti",
            ribbon: "Hoy es mi cumpleaños 🎉",
            intro: { eyebrow: "HOY ES UN DÍA DE FIESTA", small: "Hoy cumplo años...", emoji: "🎉", title: "Mi mejor regalo eres tú", button: "Abrir 💛" },
            message: {
                title: "Hoy es mi cumpleaños 🎉",
                paragraphs: [
                    "Y aunque el festejado sea yo, el mejor regalo ya lo tengo: tenerte cerca.",
                    "Gracias por estar aquí, en este día y en todos los demás."
                ],
                signature: "Con todo mi cariño. 🌻"
            }
        },
        {
            id: "san-valentin",
            from: [2, 14], to: [2, 14],
            effect: "corazones",
            ribbon: "Feliz 14 de febrero 💕",
            intro: { eyebrow: "UN DÍA PARA NOSOTROS", small: "Tengo algo para ti...", emoji: "💕", title: "Feliz San Valentín", button: "Abrir 💕" },
            message: {
                title: "Feliz 14 de febrero 💕",
                paragraphs: [
                    "No necesito una fecha para quererte, pero hoy es un buen pretexto para recordártelo.",
                    "Eres mi persona favorita, hoy y todos los días."
                ],
                signature: "Con amor. 🌻"
            }
        },
        {
            id: "navidad",
            from: [12, 24], to: [12, 25],
            effect: "nieve",
            ribbon: "Feliz Navidad 🎄",
            intro: { eyebrow: "UNA NAVIDAD JUNTOS", small: "El jardín se puso navideño...", emoji: "🎄", title: "Feliz Navidad", button: "Abrir 🎁" },
            message: {
                title: "Feliz Navidad 🎄",
                paragraphs: [
                    "Que esta Navidad esté llena de calma, abrazos y chocolate caliente.",
                    "Mi regalo favorito sigue siendo tenerte cerca."
                ],
                signature: "Feliz Navidad, mi girasol. ✨"
            }
        },
        {
            id: "anio-nuevo",
            from: [12, 31], to: [1, 1],
            effect: "destellos",
            fuegos: true,
            ribbon: "¡Feliz Año Nuevo! ✨",
            intro: { eyebrow: "UN AÑO NUEVO POR DELANTE", small: "Brindemos por lo que viene...", emoji: "🥂", title: "¡Feliz Año Nuevo!", button: "Abrir ✨" },
            message: {
                title: "¡Feliz Año Nuevo! ✨",
                paragraphs: [
                    "Gracias por todo lo que vivimos este año. Lo que venga, quiero vivirlo contigo.",
                    "Ya tenemos una lista de planes esperando; vamos a cumplir muchos."
                ],
                signature: "Por un año más juntos. 🥂"
            }
        }
    ];

    /** Fecha a usar: la de ?fecha=AAAA-MM-DD si existe (vista previa), o la de hoy. */
    function currentDate() {
        const preview = new URLSearchParams(window.location.search).get("fecha");
        const match = preview && preview.match(/^(\d{4})-(\d{2})-(\d{2})$/);
        if (match) return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12);
        return new Date();
    }

    function inRange(date, from, to) {
        const value = (date.getMonth() + 1) * 100 + date.getDate();
        const start = from[0] * 100 + from[1];
        const end = to[0] * 100 + to[1];
        return start <= end ? value >= start && value <= end : value >= start || value <= end; // rango que cruza el año
    }

    function fillYears(text, date) {
        const years = date.getFullYear() - START_YEAR;
        const label = years <= 0 ? "unos meses" : years === 1 ? "1 año" : years + " años";
        return text.replace(/\{años\}/g, label);
    }

    /** La fecha especial de hoy (con {años} ya reemplazado), o null. */
    function today() {
        const date = currentDate();
        const entry = SPECIAL_DATES.find((item) => item.from && item.to && inRange(date, item.from, item.to));
        if (!entry) return null;
        const copy = JSON.parse(JSON.stringify(entry));
        copy.message.title = fillYears(copy.message.title, date);
        copy.message.paragraphs = copy.message.paragraphs.map((text) => fillYears(text, date));
        copy.intro.title = fillYears(copy.intro.title, date);
        return copy;
    }

    window.SpecialDates = { today, currentDate, list: SPECIAL_DATES };
})();
