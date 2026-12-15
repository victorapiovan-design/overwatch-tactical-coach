// OVERWATCH TACTICAL COACH — servidor Node puro (zero dependencias).
// Estrategias salvas em arquivo JSON no DATA_DIR (volume do Railway).
const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const PORT = process.env.PORT || 3000;
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, "data");
const PUBLIC = path.join(__dirname, "public");
const DB_FILE = path.join(DATA_DIR, "strategies.json");
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || ""; // se definido, exige p/ apagar

fs.mkdirSync(DATA_DIR, { recursive: true });
let db = { strategies: [] };
try { db = JSON.parse(fs.readFileSync(DB_FILE, "utf8")); } catch {}
function saveDb() {
  const tmp = DB_FILE + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(db, null, 1));
  fs.renameSync(tmp, DB_FILE);
}

const MIME = { ".html":"text/html; charset=utf-8", ".js":"text/javascript", ".css":"text/css",
  ".json":"application/json", ".webp":"image/webp", ".png":"image/png", ".jpg":"image/jpeg",
  ".svg":"image/svg+xml", ".ico":"image/x-icon" };

function send(res, code, body, type = "application/json") {
  res.writeHead(code, { "Content-Type": type, "Cache-Control": type.includes("image") ? "public, max-age=86400" : "no-cache" });
  res.end(body);
}
const json = (res, code, obj) => send(res, code, JSON.stringify(obj));

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on("data", c => { size += c.length; if (size > 2e6) { reject(new Error("grande demais")); req.destroy(); } else chunks.push(c); });
    req.on("end", () => { try { resolve(JSON.parse(Buffer.concat(chunks).toString() || "{}")); } catch { reject(new Error("json invalido")); } });
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://x");
  const p = decodeURIComponent(url.pathname);
  try {
    if (p === "/healthz") return json(res, 200, { ok: true, strategies: db.strategies.length });
    if (p === "/api/strategies" && req.method === "GET")
      return json(res, 200, db.strategies.map(({ id, name, map, createdAt }) => ({ id, name, map, createdAt })));
    if (p === "/api/strategies" && req.method === "POST") {
      const b = await readBody(req);
      if (!b.name || !b.map || !b.state) return json(res, 400, { error: "name, map e state obrigatorios" });
      const s = { id: crypto.randomUUID(), name: String(b.name).slice(0, 120), map: String(b.map).slice(0, 80),
                  state: b.state, createdAt: new Date().toISOString() };
      db.strategies.unshift(s); saveDb();
      return json(res, 201, { id: s.id });
    }
    const m = p.match(/^\/api\/strategies\/([\w-]+)$/);
    if (m && req.method === "GET") {
      const s = db.strategies.find(x => x.id === m[1]);
      return s ? json(res, 200, s) : json(res, 404, { error: "nao encontrada" });
    }
    if (m && req.method === "DELETE") {
      if (ADMIN_TOKEN && req.headers["x-admin-token"] !== ADMIN_TOKEN)
        return json(res, 401, { error: "token necessario" });
      db.strategies = db.strategies.filter(x => x.id !== m[1]); saveDb();
      return json(res, 200, { ok: true });
    }
    if (p.startsWith("/api/")) return json(res, 404, { error: "rota nao existe" });

    // Arquivos estaticos (com protecao contra path traversal)
    let file = path.join(PUBLIC, p === "/" ? "index.html" : p);
    if (!file.startsWith(PUBLIC)) return send(res, 403, "proibido", "text/plain");
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(PUBLIC, "index.html");
    send(res, 200, fs.readFileSync(file), MIME[path.extname(file)] || "application/octet-stream");
  } catch (e) { json(res, 500, { error: String(e.message || e) }); }
});
server.listen(PORT, () => console.log(`Tactical Coach em http://localhost:${PORT} (dados em ${DATA_DIR})`));
