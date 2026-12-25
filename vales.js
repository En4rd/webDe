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
    let changes = 0;
    let saving = Promise.resolve();

    // Copia en este dispositivo: así aparecen rotos desde el primer momento, aunque Drive tarde.
    function readLocal() {
        try { return JSON.parse(localStorage.getItem(STORAGE)) || {}; } catch (error) { return {}; }
    }

    function accept(data) {
        used = data.vales || {};
        try { localStorage.setItem(STORAGE, JSON.stringify(used)); } catch (error) { /* sin almacenamiento */ }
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
            if (before === changes) accept(data); // si se usó uno mientras cargaba, manda lo recién guardado
        },
        /** Marca o desmarca un vale. Cambia al instante y se deshace si no se pudo guardar. */
        set(id, isUsed) {
            const previous = used[id];
            const put = (value) => { used = { ...used }; if (value) used[id] = value; else delete used[id]; };
            put(isUsed ? new Date(now()).toISOString() : "");
            changes += 1;
            if (isPreview) return Promise.resolve();
            const order = changes;
            const save = async () => {
                try {
                    const data = await sendWishlistAction({ accion: "usarVale", vale: id, usado: isUsed });
                    if (order === changes) accept(data);
                } catch (error) {
                    if (order === changes) put(previous);
                    throw error;
                }
            };
            const result = saving.then(save);
            saving = result.catch(() => {});
            return result;
        }
    };
})();
