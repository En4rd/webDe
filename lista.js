/*
 * Lo que queremos hacer
 * La lista vive en Google Drive (_lista-de-deseos.json) y se edita a través de Apps Script.
 * Los cambios se muestran al instante y se guardan en segundo plano; si fallan, se deshacen.
 */
const pendingList = document.getElementById("wishPending");
const doneList = document.getElementById("wishDone");
const doneSection = document.getElementById("wishDoneSection");
const doneCount = document.getElementById("wishDoneCount");
const statusNode = document.getElementById("wishStatus");
const addForm = document.getElementById("wishAddForm");
const addInput = document.getElementById("wishAddInput");
const progress = document.getElementById("wishProgress");
const progressFill = document.getElementById("wishProgressFill");
const progressText = document.getElementById("wishProgressText");
const keyDialog = document.getElementById("wishKeyDialog");
const keyForm = document.getElementById("wishKeyForm");
const keyInput = document.getElementById("wishKeyInput");
const keyHelp = document.getElementById("wishKeyHelp");
const keySubmit = document.getElementById("wishKeySubmit");
const toast = document.getElementById("wishToast");

const DATE_FORMAT = new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "long", year: "numeric" });
let items = [];
let saving = Promise.resolve();
let toastTimer;

function showToast(message) {
    toast.textContent = message;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.hidden = true; }, 4200);
}

/* ── Clave ── */
function askForKey(message) {
    return new Promise((resolve) => {
        keyHelp.textContent = message || "Para editar la lista escribe la clave. Solo te la pediremos una vez en este dispositivo.";
        keyInput.value = "";
        keySubmit.disabled = false;
        const finish = (value) => {
            keyDialog.removeEventListener("close", onClose);
            keyForm.removeEventListener("submit", onSubmit);
            resolve(value);
        };
        const onClose = () => finish("");
        const onSubmit = async (event) => {
            event.preventDefault();
            const candidate = keyInput.value.trim();
            if (!candidate) return;
            keySubmit.disabled = true;
            try {
                await sendWishlistAction({ accion: "verificar" }, candidate);
                setWishlistKey(candidate);
                keyDialog.removeEventListener("close", onClose);
                keyDialog.close();
                finish(candidate);
            } catch (error) {
                keySubmit.disabled = false;
                keyHelp.textContent = error.code === "clave" ? "Esa no es la clave. Inténtalo otra vez." : error.message;
                keyInput.select();
            }
        };
        keyDialog.addEventListener("close", onClose);
        keyForm.addEventListener("submit", onSubmit);
        keyDialog.showModal();
        keyInput.focus();
    });
}

async function ensureKey() {
    return getWishlistKey() || askForKey();
}

/* ── Guardado: cambio local inmediato, petición en cola, se deshace si falla ── */
async function commit(action, applyLocally) {
    if (!(await ensureKey())) return false;
    const previous = structuredClone(items);
    applyLocally();
    render();

    const run = async () => {
        try {
            const data = await sendWishlistAction(action);
            items = data.items;
        } catch (error) {
            items = previous;
            if (error.code === "clave") {
                setWishlistKey("");
                showToast("La clave cambió. Escríbela de nuevo para guardar.");
            } else {
                showToast("No se pudo guardar: " + error.message);
            }
        }
        render();
    };
    saving = saving.then(run, run);
    return saving;
}

/* ── Interfaz ── */
function formatDone(iso) {
    const date = new Date(iso);
    return Number.isNaN(date.getTime()) ? "" : DATE_FORMAT.format(date);
}

function startEditing(item, textNode) {
    const input = document.createElement("input");
    input.type = "text";
    input.maxLength = 160;
    input.value = item.text;
    input.className = "wish-edit";
    input.setAttribute("aria-label", "Editar: " + item.text);
    textNode.replaceWith(input);
    input.focus();
    input.select();

    let closed = false;
    const finish = (save) => {
        if (closed) return;
        closed = true;
        const value = input.value.replace(/\s+/g, " ").trim();
        if (save && value && value !== item.text) {
            commit({ accion: "editar", id: item.id, text: value }, () => {
                items.find((entry) => entry.id === item.id).text = value;
            });
        } else {
            render();
        }
    };
    input.addEventListener("keydown", (event) => {
        if (event.key === "Enter") { event.preventDefault(); finish(true); }
        if (event.key === "Escape") { event.preventDefault(); finish(false); }
    });
    input.addEventListener("blur", () => finish(true));
}

function createItem(item) {
    const li = document.createElement("li");
    li.className = "wish-item" + (item.done ? " is-done" : "");
    if (item.id.startsWith("tmp-")) li.classList.add("is-saving");

    const check = document.createElement("button");
    check.type = "button";
    check.className = "wish-check";
    check.setAttribute("aria-pressed", String(item.done));
    check.setAttribute("aria-label", (item.done ? "Desmarcar: " : "Marcar como hecho: ") + item.text);
    check.innerHTML = '<span aria-hidden="true">✓</span>';
    check.addEventListener("click", () => {
        const done = !item.done;
        commit({ accion: "marcar", id: item.id, done }, () => {
            const entry = items.find((candidate) => candidate.id === item.id);
            entry.done = done;
            entry.doneAt = done ? new Date().toISOString() : "";
        });
    });

    const body = document.createElement("div");
    body.className = "wish-body";
    const text = document.createElement("button");
    text.type = "button";
    text.className = "wish-text";
    text.textContent = item.text;
    text.title = "Toca para editar";
    text.addEventListener("click", async () => {
        if (await ensureKey()) startEditing(item, text);
    });
    body.appendChild(text);
    if (item.done && item.doneAt) {
        const when = document.createElement("span");
        when.className = "wish-when";
        when.textContent = "Lo cumplimos el " + formatDone(item.doneAt);
        body.appendChild(when);
    }

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "wish-remove";
    remove.setAttribute("aria-label", "Borrar: " + item.text);
    remove.textContent = "×";
    remove.addEventListener("click", () => {
        if (!window.confirm("¿Borrar \"" + item.text + "\" de la lista?")) return;
        commit({ accion: "borrar", id: item.id }, () => {
            items = items.filter((entry) => entry.id !== item.id);
        });
    });

    li.append(check, body, remove);
    return li;
}

function render() {
    const pending = items.filter((item) => !item.done);
    const done = items.filter((item) => item.done)
        .sort((a, b) => String(b.doneAt).localeCompare(String(a.doneAt)));

    pendingList.replaceChildren(...pending.map(createItem));
    doneList.replaceChildren(...done.map(createItem));
    doneSection.hidden = done.length === 0;
    doneCount.textContent = done.length;

    statusNode.hidden = items.length > 0;
    if (!items.length) statusNode.textContent = "Todavía no hay planes. Escribe el primero arriba. 💛";
    else if (!pending.length) {
        statusNode.hidden = false;
        statusNode.textContent = "¡Cumplimos todo! Es momento de soñar algo nuevo. ✨";
    }

    progress.hidden = items.length === 0;
    const percent = items.length ? Math.round((done.length / items.length) * 100) : 0;
    progressFill.style.width = percent + "%";
    progressText.textContent = done.length + " de " + items.length + (items.length === 1 ? " plan cumplido" : " planes cumplidos");
}

addForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const text = addInput.value.replace(/\s+/g, " ").trim();
    if (!text) return;
    commit({ accion: "agregar", text }, () => {
        items.push({ id: "tmp-" + Date.now(), text, done: false, createdAt: new Date().toISOString(), doneAt: "" });
        addInput.value = "";
    }).then(() => addInput.focus());
});

document.getElementById("wishKeyCancel").addEventListener("click", () => keyDialog.close());

async function init() {
    try {
        const data = await loadWishlist();
        items = data.items;
        render();
    } catch (error) {
        console.error("Error al cargar la lista:", error);
        statusNode.textContent = "No pudimos abrir la lista desde Google Drive. Inténtalo de nuevo en un momento.";
    }
}

window.addEventListener("beforeunload", (event) => {
    if (items.some((item) => item.id.startsWith("tmp-"))) event.preventDefault();
});

init();
