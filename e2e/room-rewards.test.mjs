// Fase 4: `node --test e2e/room-rewards.test.mjs`
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import Module, { createRequire } from "node:module";
import ts from "typescript";
// mesmo carregador dos outros testes: TypeScript real das libs, alias @/ do app
const req = createRequire(import.meta.url);
const resolve = Module._resolveFilename;
Module._resolveFilename = function (id, ...o) {
  if (id.startsWith("@/")) id = path.resolve(import.meta.dirname, "../src", id.slice(2));
  return resolve.call(this, id, ...o);
};
req.extensions[".ts"] = (m, f) => m._compile(ts.transpileModule(fs.readFileSync(f, "utf8"), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, esModuleInterop: true, resolveJsonModule: true } }).outputText, f);
const { practiceRewards, newRewards, parseRewardRef, rewardRef } = req("../src/lib/rewards.ts");
const { memoryCandidates, interestObject } = req("../src/lib/memories.ts");
const { sanitize, DEFAULT_LAYOUT } = req("../src/lib/room3d.ts");
const { getItem } = req("../src/lib/catalog.ts");

const s = (id, interest, day, min = 25, extra = {}) => ({ version: 1, id, interest, title: "Treino", source: "manual", status: "completed", startedAt: 1, endedAt: 2, seconds: min * 60, targetMinutes: min, timezone: "America/Sao_Paulo", localDate: day, updatedAt: 1, ...extra });

test("Pelé → bola continua", () => {
  const pele = getItem("wd-q105694930");
  assert.ok(pele, "item do Pelé no catálogo");
  assert.equal(memoryCandidates(pele)[0], "bola");
  assert.equal(interestObject("futebol"), "bola");
  assert.equal(interestObject("tema-sem-peca"), "livroAberto");
});

test("novo marco de prática → recompensa definida", () => {
  const four = [1, 2, 3, 4].map((d) => s("f" + d, "futebol", `2026-01-0${d}`));
  assert.deepEqual(practiceRewards(four).map((r) => r.ref), ["pr:futebol:1"]);
  const fifth = s("f5", "futebol", "2026-01-05");
  const fresh = newRewards(four, [...four, fifth]);
  assert.deepEqual(fresh.map((r) => [r.ref, r.obj, r.at]), [["pr:futebol:5s", "bola", "2026-01-05"]]);
  // reenvio da mesma sessão (sync) não gera recompensa de novo
  assert.deepEqual(newRewards([...four, fifth], [...four, fifth, { ...fifth }]), []);
});

test("só sessão confirmada conta; horas e dias distintos", () => {
  const rows = [s("a", "violao", "2026-02-01", 300), s("b", "violao", "2026-02-01", 1, { deleted: true }), s("c", "violao", "2026-02-02", 30, { status: "cancelled" }), s("d", "violao", "2026-02-03", 0)];
  const refs = practiceRewards(rows).map((r) => r.ref);
  assert.deepEqual(refs, ["pr:violao:1", "pr:violao:5h"]);
  const days = Array.from({ length: 10 }, (_, i) => s("x" + i, "xadrez", `2026-03-${String(i + 1).padStart(2, "0")}`, 5));
  assert.ok(practiceRewards(days).some((r) => r.ref === "pr:xadrez:10d"));
  const sameDay = Array.from({ length: 10 }, (_, i) => s("y" + i, "xadrez", "2026-03-01", 5));
  assert.ok(!practiceRewards(sameDay).some((r) => r.tier === "10d"));
});

test("ref de prática validado", () => {
  assert.deepEqual(parseRewardRef(rewardRef("exploracao-espacial", "5h")), { interest: "exploracao-espacial", tier: "5h" });
  for (const bad of ["pr:futebol:99", "pr:FUT:1", "serie-pele", undefined, "pr::1"]) assert.equal(parseRewardRef(bad), null);
});

test("quartos antigos intactos; visibilidade por peça", () => {
  const old = JSON.parse(JSON.stringify(DEFAULT_LAYOUT));
  assert.deepEqual(sanitize(old), DEFAULT_LAYOUT);
  const withMem = { ...old, items: [...old.items, { id: "m1", t: "m-bola", ref: "serie-pele", x: 0, z: 0, r: 0, c: 0 }] };
  assert.deepEqual(sanitize(withMem).items.at(-1), { id: "m1", t: "m-bola", ref: "serie-pele", x: 0, z: 0, r: 0, c: 0 });
  const h = sanitize({ ...old, items: [{ id: "p", t: "m-bola", ref: "pr:futebol:1", x: 0, z: 0, r: 0, h: 2 }, { id: "q", t: "cama", x: 0, z: 0, r: 0, h: 7 }] });
  assert.equal(h.items[0].h, 2); assert.equal(h.items[0].ref, "pr:futebol:1");
  assert.equal("h" in h.items[1], false);
});
