"use strict";
const { getSql, isAdmin } = require("../../lib/db");

module.exports = async (req, res) => {
  try {
    if (req.method !== "DELETE") return res.status(405).json({ error: "Método não permitido." });
    if (!isAdmin(req)) return res.status(401).json({ error: "Senha de administrador inválida." });
    const match = /^s(\d{1,9})$/.exec(req.query.id);
    if (!match) return res.status(404).json({ error: "Não encontrado." });
    const sql = await getSql();
    await sql`DELETE FROM questions WHERE id = ${Number(match[1])}`;
    return res.status(200).json({ ok: true });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: "Erro no servidor." });
  }
};
