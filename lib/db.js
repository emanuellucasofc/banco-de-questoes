"use strict";
const crypto = require("node:crypto");
const { neon } = require("@neondatabase/serverless");

let client, ready;

// Cria a tabela na primeira chamada e devolve o cliente SQL.
async function getSql() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL não configurada");
  client ||= neon(process.env.DATABASE_URL);
  ready ||= client`CREATE TABLE IF NOT EXISTS questions(
    id SERIAL PRIMARY KEY,
    hash TEXT UNIQUE NOT NULL,
    topic TEXT NOT NULL,
    statement TEXT NOT NULL,
    alternatives TEXT NOT NULL,
    correct INTEGER NOT NULL,
    explanation TEXT NOT NULL DEFAULT ''
  )`.catch((e) => { ready = undefined; throw e; });
  await ready;
  return client;
}

const sha = (s) => crypto.createHash("sha256").update(s).digest();

function isAdmin(req) {
  const token = process.env.ADMIN_TOKEN || "";
  if (token.length < 12) return false;
  return crypto.timingSafeEqual(sha(req.headers.authorization || ""), sha("Bearer " + token));
}

module.exports = { getSql, isAdmin, sha };
