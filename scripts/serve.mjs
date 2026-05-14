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

  if (req.method === "GET" && requestUrl.pathname === "/api/events/demo") {
    const now = new Date();
    const stamp = offset => new Date(now.getTime() + offset * 1000).toISOString();
    res.writeHead(200, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
    res.end(JSON.stringify([
      { type:"BRIEF_RECEIVED", jobId:"demo_job_001", cityId:"city_1", location:"village", agent:"광산장", task:"MAS 맵 제작", message:"의뢰서가 마을에 도착했다", timestamp:stamp(0) },
      { type:"WORK_START", jobId:"demo_job_001", cityId:"city_1", location:"mine", agent:"세레스", task:"에셋 분류", message:"광산에서 쓸 에셋을 캐는 중", timestamp:stamp(2) },
      { type:"HANDOFF", jobId:"demo_job_001", cityId:"city_1", location:"road", agent:"운반원", task:"에셋 꾸러미 이동", message:"원석 꾸러미가 대장간으로 이동 중", timestamp:stamp(4) },
      { type:"WORK_START", jobId:"demo_job_001", cityId:"city_1", location:"forge", agent:"대장간장", task:"에디터 구현", message:"대장간에서 에디터 기능을 두드리는 중", timestamp:stamp(6) },
      { type:"WORK_DONE", jobId:"demo_job_001", cityId:"city_1", location:"forge", agent:"대장간장", task:"에디터 구현", message:"완성품이 기록소에 도착했다", timestamp:stamp(8) }
    ], null, 2));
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
