document.addEventListener("DOMContentLoaded", () => {
  const links = document.querySelectorAll('a[href^="#"]');
  links.forEach((link) => {
    link.addEventListener("click", (event) => {
      const target = document.querySelector(link.getAttribute("href"));
      if (!target) return;
      event.preventDefault();
      target.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    });
  });
});

// Vista previa de "Algo nuevo": avance y próximos pendientes de la lista.
function renderWishPreview(data) {
  const items = Array.isArray(data && data.items) ? data.items : [];
  if (!items.length) return;
  const pending = items.filter((item) => !item.done);
  const done = items.length - pending.length;
  const text = document.getElementById("wishPreviewText");
  const list = document.getElementById("wishPreviewList");
  if (!text || !list) return;
  text.textContent = done + " de " + items.length + (items.length === 1 ? " plan cumplido" : " planes cumplidos") +
    (pending.length ? ". Lo que sigue:" : ". ¡Cumplimos todo! ✨");
  list.replaceChildren(...pending.slice(0, 3).map((item) => {
    const li = document.createElement("li");
    li.textContent = item.text;
    return li;
  }));
  list.hidden = pending.length === 0;
}

// Carga la lista de álbumes en segundo plano para que la línea del tiempo y los recuerdos abran al instante.
if (typeof loadAlbumsFromDrive === "function") {
    renderWishPreview({ items: readWishlistCopy() });
  const warmAlbums = () => {
    loadAlbumsFromDrive().catch(() => {});
    if (typeof loadWishlist === "function") loadWishlist().then(renderWishPreview).catch(() => {});
  };
  if ("requestIdleCallback" in window) window.requestIdleCallback(warmAlbums, { timeout: 3000 });
  else window.setTimeout(warmAlbums, 1200);
}

// Listón de fecha especial (aniversario, cumpleaños…) que lleva al jardín.
(function showSpecialRibbon() {
  const special = window.SpecialDates && window.SpecialDates.today();
  const welcome = document.querySelector(".welcome");
  if (!special || !welcome) return;
  const preview = new URLSearchParams(window.location.search).get("fecha");
  const ribbon = document.createElement("a");
  ribbon.className = "special-ribbon special-" + special.id;
  ribbon.href = "jardin.html" + (preview ? "?fecha=" + encodeURIComponent(preview) : "");
  const text = document.createElement("span");
  text.textContent = special.ribbon;
  const action = document.createElement("b");
  action.textContent = "Abrir el jardín →";
  ribbon.append(text, action);
  welcome.prepend(ribbon);
})();


// "Acerca de esta página" está al fondo: al abrirlo, baja lo justo para que se vea el texto.
const about = document.getElementById("acerca-de");
if (about) {
  about.addEventListener("toggle", () => {
    if (!about.open) return;
    about.scrollIntoView({ block: "nearest", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  });
}
