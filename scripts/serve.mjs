import { createServer } from "node:http";
import { createReadStream, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { extname, join, normalize, resolve } from "node:path";
import { spawn } from "node:child_process";

const root = resolve(process.cwd());
const portArg = process.argv.find((arg) => arg.startsWith("--port="));
const port = Number(portArg?.split("=")[1] ?? process.env.PORT ?? 5173);
const shouldOpen = process.argv.includes("--open");
const mapsDir = join(root, "maps");

const mime = new Map([
  [".html", "text/html; charset=utf-8"],
  [".js", "text/javascript; charset=utf-8"],
  [".json", "application/json; charset=utf-8"],
  [".css", "text/css; charset=utf-8"],
  [".png", "image/png"],
  [".jpg", "image/jpeg"],
  [".jpeg", "image/jpeg"],
  [".webp", "image/webp"],
  [".svg", "image/svg+xml"],
  [".glb", "model/gltf-binary"],
  [".gltf", "model/gltf+json"],
  [".bin", "application/octet-stream"],
  [".zip", "application/zip"]
]);

function resolveRequestPath(url) {
  const decoded = decodeURIComponent(new URL(url, "http://localhost").pathname);
  const requestPath = decoded === "/" ? "/index.html" : decoded;
  const target = normalize(join(root, requestPath));
  if (!target.startsWith(root)) return null;
  return target;
}

const server = createServer((req, res) => {
  const requestUrl = new URL(req.url ?? "/", "http://localhost");

  if (req.method === "GET" && requestUrl.pathname === "/api/maps/default") {
    const file = join(mapsDir, "default.json");
    if (!existsSync(file)) {
      res.writeHead(404, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({ error: "default map not found" }));
      return;
    }
    res.writeHead(200, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
    res.end(readFileSync(file, "utf8"));
    return;
  }

  if (req.method === "POST" && requestUrl.pathname === "/api/maps/default") {
    let body = "";
    req.on("data", chunk => { body += chunk; if (body.length > 8_000_000) req.destroy(); });
    req.on("end", () => {
      try {
        const parsed = JSON.parse(body || "{}");
        mkdirSync(mapsDir, { recursive: true });
        writeFileSync(join(mapsDir, "default.json"), `${JSON.stringify(parsed, null, 2)}\n`);
        res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ ok: true, path: "maps/default.json" }));
      } catch {
        res.writeHead(400, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ error: "invalid json" }));
      }
    });
    return;
  }

  const target = resolveRequestPath(req.url ?? "/");
  if (!target || !existsSync(target) || statSync(target).isDirectory()) {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Not found");
    return;
  }

  res.writeHead(200, {
    "Content-Type": mime.get(extname(target).toLowerCase()) ?? "application/octet-stream",
    "Cache-Control": "no-store"
  });
  createReadStream(target).pipe(res);
});

server.listen(port, "127.0.0.1", () => {
  const url = `http://127.0.0.1:${port}/`;
  console.log(`MAS dev server running at ${url}`);
  if (shouldOpen) {
    spawn("cmd", ["/c", "start", "", url], { detached: true, stdio: "ignore" }).unref();
  }
});
