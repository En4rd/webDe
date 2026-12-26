/*
 * Vales del árbol ya usados. Se guardan en Google Drive junto con la lista "Algo nuevo",
 * con la misma palabra clave, para que se vean rotos en los dos teléfonos.
 * Necesita la versión de drive/apps-script.gs que conoce la acción "usarVale";
 * mientras no esté publicada, "available" es false y el árbol no ofrece usar los vales.
 * En la vista previa (?fecha=...) nada se guarda.
 */
(function () {
    const STORAGE = "valesUsados";
    const { isPreview, now } = window.Cumple;
    let used = isPreview ? {} : readLocal();
    let confirmed = used; // lo último que Drive confirmó: a eso se regresa si algo no se guarda
    let changes = 0;
    let saving = Promise.resolve();

    // Copia en este dispositivo: así aparecen rotos desde el primer momento, aunque Drive tarde.
    function readLocal() {
        try { return JSON.parse(localStorage.getItem(STORAGE)) || {}; } catch (error) { return {}; }
    }

    function accept(data) {
        confirmed = data.vales || {};
        try { localStorage.setItem(STORAGE, JSON.stringify(confirmed)); } catch (error) { /* sin almacenamiento */ }
    }

    window.Vales = {
        available: isPreview,
        /** Fecha ISO en que se usó el vale, o "" si sigue disponible. */
        usedAt: (id) => used[id] || "",
        /** Lee de Drive los vales usados. */
        async load() {
            if (isPreview) return;
            const before = changes;
            const data = await loadWishlist();
            if (!data.vales) return;
            this.available = true;
            if (before === changes) { accept(data); used = confirmed; } // si se usó uno mientras cargaba, manda lo recién guardado
        },
        /** Marca o desmarca un vale. Cambia al instante y se deshace si no se pudo guardar. */
        set(id, isUsed) {
            used = { ...used };
            if (isUsed) used[id] = new Date(now()).toISOString();
            else delete used[id];
            changes += 1;
            if (isPreview) return Promise.resolve();
            const order = changes;
            const save = async () => {
                try {
                    accept(await sendWishlistAction({ accion: "usarVale", vale: id, usado: isUsed }));
                } finally {
                    // Con otro cambio en espera, se deja que ese decida el estado final.
                    if (order === changes) used = confirmed;
                }
            };
            const result = saving.then(save);
            saving = result.catch(() => {});
            return result;
        }
    };
})();
