"use strict";
const { getSql, isAdmin, sha } = require("../../lib/db");

const TOPICS = ["int", "con", "cla", "cra", "pon", "cco", "sem", "ree"];
const text = (v, max) => typeof v === "string" && v.trim().length > 0 && v.length <= max;
const valid = (q) =>
  q && TOPICS.includes(q.t) && text(q.q, 10000) &&
  Array.isArray(q.alts) && q.alts.length >= 2 && q.alts.length <= 5 &&
  q.alts.every((a) => text(a, 2000)) &&
  Number.isInteger(q.ok) && q.ok >= 0 && q.ok < q.alts.length &&
  (q.exp === undefined || (typeof q.exp === "string" && q.exp.length <= 5000));

module.exports = async (req, res) => {
  try {
    if (req.method === "GET") {
      const sql = await getSql();
      const rows = await sql`SELECT * FROM questions ORDER BY id`;
      return res.status(200).json(rows.map((r) => ({
        id: "s" + r.id, t: r.topic, q: r.statement,
        alts: JSON.parse(r.alternatives), ok: r.correct, exp: r.explanation,
      })));
    }
    if (req.method === "POST") {
      if (!isAdmin(req)) return res.status(401).json({ error: "Senha de administrador inválida." });
      let list;
      try { list = req.body; } catch { list = null; } // JSON malformado lança erro aqui
      if (!Array.isArray(list) || !list.length || list.length > 200 || !list.every(valid)) {
        return res.status(400).json({ error: "Há questão incompleta ou inválida." });
      }
      const sql = await getSql();
      let added = 0;
      for (const q of list) {
        const alts = JSON.stringify(q.alts);
        const rows = await sql`INSERT INTO questions(hash,topic,statement,alternatives,correct,explanation)
          VALUES(${sha(q.q + alts).toString("hex")}, ${q.t}, ${q.q}, ${alts}, ${q.ok}, ${q.exp || ""})
          ON CONFLICT (hash) DO NOTHING RETURNING id`;
        added += rows.length;
      }
      return res.status(201).json({ added });
    }
    return res.status(405).json({ error: "Método não permitido." });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: "Erro no servidor." });
  }
};
