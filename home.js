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

// Carga la lista de álbumes en segundo plano para que la línea del tiempo y los recuerdos abran al instante.
if (typeof loadAlbumsFromDrive === "function") {
  const warmAlbums = () => loadAlbumsFromDrive().catch(() => {});
  if ("requestIdleCallback" in window) window.requestIdleCallback(warmAlbums, { timeout: 3000 });
  else window.setTimeout(warmAlbums, 1200);
}
