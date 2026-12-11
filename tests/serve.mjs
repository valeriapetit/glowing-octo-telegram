// Tiny local web server for tests: serves app/ and adds the same headers Vercel will (from app/vercel.json).
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
const root = new URL("../app/", import.meta.url).pathname;
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webmanifest": "application/manifest+json", ".txt": "text/plain", ".json": "application/json" };
export async function serve(port = 0) {
  const headers = JSON.parse(await readFile(join(root, "vercel.json"), "utf8")).headers[0].headers;
  const server = createServer(async (req, res) => {
    let p = normalize(decodeURIComponent(new URL(req.url, "http://x").pathname)).replace(/^\/+/, "");
    if (!p || p.endsWith("/")) p += "index.html";
    if (p.startsWith("..") || p === "vercel.json") { res.writeHead(404).end(); return; }
    try {
      const body = await readFile(join(root, p));
      res.writeHead(200, { "Content-Type": types[extname(p)] || "application/octet-stream", ...Object.fromEntries(headers.map(h => [h.key, h.value])) });
      res.end(body);
    } catch { res.writeHead(404).end(); }
  });
  await new Promise(r => server.listen(port, "127.0.0.1", r));
  return { url: `http://127.0.0.1:${server.address().port}/`, close: () => server.close() };
}
