const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const PORT = Number(process.env.PORT || 5501);
const MIME_TYPES = {
    ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8",
    ".js": "text/javascript; charset=utf-8", ".json": "application/json; charset=utf-8",
    ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png",
    ".webp": "image/webp", ".gif": "image/gif", ".avif": "image/avif",
    ".mp3": "audio/mpeg", ".svg": "image/svg+xml", ".ico": "image/x-icon"
};

function serveStatic(request, response, pathname) {
    let decoded;
    try { decoded = decodeURIComponent(pathname); }
    catch { response.writeHead(400); response.end("Bad request"); return; }

    const relative = decoded === "/" ? "index.html" : decoded.replace(/^\/+/, "");
    const filePath = path.resolve(ROOT, relative);
    if (!filePath.startsWith(ROOT + path.sep) && filePath !== ROOT) {
        response.writeHead(403); response.end("Forbidden"); return;
    }
    if (relative.split(/[\\/]/).some((part) => part.startsWith(".") || part === "tools")) {
        response.writeHead(404); response.end("Not found"); return;
    }
    fs.stat(filePath, (error, stats) => {
        if (error || !stats.isFile()) { response.writeHead(404); response.end("Not found"); return; }
        const type = MIME_TYPES[path.extname(filePath).toLowerCase()] || "application/octet-stream";
        response.writeHead(200, { "Content-Type": type, "Cache-Control": "no-store" });
        fs.createReadStream(filePath).pipe(response);
    });
}

const server = http.createServer((request, response) => {
    const url = new URL(request.url, "http://localhost");
    if (request.method !== "GET" && request.method !== "HEAD") {
        response.writeHead(405); response.end("Method not allowed"); return;
    }
    serveStatic(request, response, url.pathname);
});

server.listen(PORT, "127.0.0.1", () => {
    console.log("Servidor local listo: http://127.0.0.1:" + PORT);
    console.log("Los álbumes se cargan desde Google Drive (ver drive/README.md).");
    console.log("Presiona Ctrl+C para detenerlo.");
});
