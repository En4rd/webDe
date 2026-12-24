/*
 * "Nuestras celebraciones": guarda las sorpresas de los días especiales que ya pasaron.
 *
 * Para agregar otra, copia un bloque de EVENTOS y ponlo arriba (la más reciente va primero):
 *   visible   función que dice si ya se puede mostrar, para no revelar una sorpresa antes de tiempo
 *   dibujo    imagen o SVG de la tarjeta
 *   acciones  botones: { texto, enlace } abre una página, { texto, alTocar } ejecuta una función
 */
(function () {
    const { Cumple, CumpleArt, CumplePastel } = window;

    const EVENTOS = [
        {
            titulo: "Nuestro 2026",
            fecha: "1 de enero de 2027",
            texto: "Los momentos de nuestro año, uno por uno, y un brindis por el que empieza.",
            visible: () => Cumple.now() >= Date.parse(Cumple.config.anioNuevo),
            dibujo: () => CumpleArt.toast(),
            acciones: [{ texto: "Volver a verlo", enlace: "recuerdo.html" + (Cumple.isPreview ? "?fecha=2027-01-02" : "") }]
        },
        {
            titulo: "Nuestra primera Navidad",
            fecha: "25 de diciembre de 2026",
            texto: "Una carta y nuestro primer árbol, con un vale en cada esfera.",
            visible: () => Cumple.now() >= Date.parse(Cumple.config.navidad),
            dibujo: () => CumpleArt.tree(),
            acciones: [{ texto: "Ver la carta y el árbol", enlace: "arbol.html" + (Cumple.isPreview ? "?fecha=2026-12-26" : "") }]
        },
        {
            titulo: "Tu cumpleaños",
            fecha: "23 de diciembre de 2026",
            texto: "Una carta, dos regalos con su video y un pastel para pedir otro deseo.",
            visible: () => Cumple.phase() !== "antes",
            dibujo: () => CumpleArt.cake(),
            acciones: [
                { texto: "Ver la carta y los regalos", enlace: Cumple.link("regalos.html") },
                { texto: "Ver el pastel", alTocar: () => CumplePastel.open() }
            ]
        }
    ];

    const list = document.getElementById("partyList");
    const add = (parent, tag, className, text) => {
        const node = document.createElement(tag);
        node.className = className;
        if (text) node.textContent = text;
        parent.appendChild(node);
        return node;
    };

    const events = EVENTOS.filter((event) => event.visible());
    if (!events.length) add(list, "p", "party-empty", "Todavía no hay celebraciones guardadas. Muy pronto habrá una.");

    events.forEach((event) => {
        const card = add(list, "article", "party-card");
        const art = add(card, "div", "party-card-art");
        art.setAttribute("aria-hidden", "true");
        art.innerHTML = event.dibujo();
        const body = add(card, "div", "party-card-body");
        add(body, "p", "party-date", event.fecha);
        add(body, "h2", "", event.titulo);
        add(body, "p", "party-text", event.texto);
        const actions = add(body, "div", "fiesta-actions");
        event.acciones.forEach((action, index) => {
            const node = add(actions, action.enlace ? "a" : "button", index ? "fiesta-link" : "fiesta-button", action.texto);
            if (action.enlace) node.href = action.enlace;
            else { node.type = "button"; node.addEventListener("click", action.alTocar); }
        });
    });
})();
