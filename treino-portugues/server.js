"use strict";
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { DatabaseSync } = require("node:sqlite");

const PORT = process.env.PORT || 3000;
const TOKEN = process.env.ADMIN_TOKEN || "";
const DB_FILE = process.env.DB_FILE || path.join(__dirname, "data", "questoes.db");
const TOPICS = ["int", "con", "cla", "cra", "pon", "cco", "sem", "ree"];

if (TOKEN.length < 12) {
  console.error("Defina ADMIN_TOKEN com pelo menos 12 caracteres.");
  process.exit(1);
}
fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
const db = new DatabaseSync(DB_FILE);
db.exec(`CREATE TABLE IF NOT EXISTS questions(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  hash TEXT UNIQUE NOT NULL,
  topic TEXT NOT NULL,
  statement TEXT NOT NULL,
  alternatives TEXT NOT NULL,
  correct INTEGER NOT NULL,
  explanation TEXT NOT NULL DEFAULT ''
)`);

const hash = (s) => crypto.createHash("sha256").update(s).digest();
const isAdmin = (req) =>
  crypto.timingSafeEqual(hash(req.headers.authorization || ""), hash("Bearer " + TOKEN));

function send(res, status, body, type = "application/json; charset=utf-8") {
  res.writeHead(status, { "Content-Type": type, "X-Content-Type-Options": "nosniff" });
  res.end(typeof body === "string" || Buffer.isBuffer(body) ? body : JSON.stringify(body));
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", (c) => {
      size += c.length;
      if (size > 2e6) { reject(new Error("grande demais")); req.destroy(); }
      else chunks.push(c);
    });
    req.on("end", () => {
      try { resolve(JSON.parse(Buffer.concat(chunks).toString("utf8"))); }
      catch (e) { reject(e); }
    });
    req.on("error", reject);
  });
}

const text = (v, max) => typeof v === "string" && v.trim().length > 0 && v.length <= max;
const valid = (q) =>
  q && TOPICS.includes(q.t) && text(q.q, 10000) &&
  Array.isArray(q.alts) && q.alts.length >= 2 && q.alts.length <= 5 &&
  q.alts.every((a) => text(a, 2000)) &&
  Number.isInteger(q.ok) && q.ok >= 0 && q.ok < q.alts.length &&
  (q.exp === undefined || (typeof q.exp === "string" && q.exp.length <= 5000));

async function handle(req, res) {
  const url = new URL(req.url, "http://x");

  if (req.method === "GET" && url.pathname === "/") {
    return send(res, 200, fs.readFileSync(path.join(__dirname, "public", "index.html")), "text/html; charset=utf-8");
  }
  if (req.method === "GET" && url.pathname === "/api/questions") {
    const rows = db.prepare("SELECT * FROM questions ORDER BY id").all();
    return send(res, 200, rows.map((r) => ({
      id: "s" + r.id, t: r.topic, q: r.statement,
      alts: JSON.parse(r.alternatives), ok: r.correct, exp: r.explanation,
    })));
  }
  if (req.method === "POST" && url.pathname === "/api/questions") {
    if (!isAdmin(req)) return send(res, 401, { error: "Senha de administrador inválida." });
    let list;
    try { list = await readJson(req); } catch { return send(res, 400, { error: "Dados inválidos." }); }
    if (!Array.isArray(list) || !list.length || !list.every(valid)) {
      return send(res, 400, { error: "Há questão incompleta ou inválida." });
    }
    const insert = db.prepare(
      "INSERT OR IGNORE INTO questions(hash,topic,statement,alternatives,correct,explanation) VALUES(?,?,?,?,?,?)");
    let added = 0;
    for (const q of list) {
      const alts = JSON.stringify(q.alts);
      added += Number(insert.run(hash(q.q + alts).toString("hex"), q.t, q.q, alts, q.ok, q.exp || "").changes);
    }
    return send(res, 201, { added });
  }
  const del = url.pathname.match(/^\/api\/questions\/s(\d+)$/);
  if (req.method === "DELETE" && del) {
    if (!isAdmin(req)) return send(res, 401, { error: "Senha de administrador inválida." });
    db.prepare("DELETE FROM questions WHERE id=?").run(Number(del[1]));
    return send(res, 200, { ok: true });
  }
  send(res, 404, { error: "Não encontrado." });
}

http.createServer((req, res) => {
  handle(req, res).catch((e) => {
    console.error(e);
    if (!res.headersSent) send(res, 500, { error: "Erro no servidor." });
  });
}).listen(PORT, () => console.log("Rodando em http://localhost:" + PORT));
