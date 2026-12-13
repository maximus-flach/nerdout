// Vitrine: regra de idade mínima por produto. `node --test e2e/shop.test.mjs`
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import Module, { createRequire } from "node:module";
import ts from "typescript";
const req = createRequire(import.meta.url);
const resolve = Module._resolveFilename;
Module._resolveFilename = function (id, ...o) { if (id.startsWith("@/")) id = path.resolve(import.meta.dirname, "../src", id.slice(2)); return resolve.call(this, id, ...o); };
req.extensions[".ts"] = (m, f) => m._compile(ts.transpileModule(fs.readFileSync(f, "utf8"), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, esModuleInterop: true, resolveJsonModule: true } }).outputText, f);
const { kitProducts, itemBuyUrl, shopAge } = req("../src/lib/shop.ts");
const shop = JSON.parse(fs.readFileSync(new URL("../src/data/shop.json", import.meta.url), "utf8"));
const { getItem, INTERESTS } = req("../src/lib/catalog.ts");

test("faixa → idade: desconhecida conta como 11, 18+ sem limite", () => {
  assert.equal(shopAge(null), 11); assert.equal(shopAge(undefined), 11); assert.equal(shopAge("11-12"), 11);
  assert.equal(shopAge("13-15"), 13); assert.equal(shopAge("16-17"), 16); assert.equal(shopAge("18+"), 99);
});

test("nenhum produto acima da idade aparece, em nenhum kit, para nenhuma faixa", () => {
  for (const band of [null, "11-12", "13-15", "16-17", "18+"]) {
    const age = shopAge(band);
    for (const i of INTERESTS) for (const p of kitProducts(i.slug, age, 99)) assert.ok(p.a <= age, `${band} ${i.slug} ${p.n} (${p.a}+)`);
  }
});

test("exemplos de segurança", () => {
  const names = (slug, band) => kitProducts(slug, shopAge(band), 99).map((p) => p.n);
  assert.ok(!names("acampamento", "13-15").some((n) => /canivete/i.test(n)), "canivete 16+ some para 13-15");
  assert.ok(names("acampamento", "18+").some((n) => /canivete/i.test(n)));
  assert.ok(!names("fisica", "11-12").some((n) => /ímã/i.test(n)), "ímã de neodímio 13+ some para 11-12");
  assert.ok(!names("impressao-3d", null).length || !names("impressao-3d", null).some((n) => /impressora/i.test(n)));
  assert.ok(!names("empreendedorismo", "16-17").some((n) => /maquininha/i.test(n)), "18+ some para 16-17");
});

test("todos os kits têm vitrine para adulto; idade mínima do livro/jogo também bloqueia a compra", () => {
  for (const i of INTERESTS) assert.ok(kitProducts(i.slug, 99).length >= 2, i.slug);
  const [id] = Object.keys(shop.items).filter((x) => (getItem(x)?.minAge ?? 0) >= 13);
  const it = getItem(id);
  assert.equal(itemBuyUrl(id, it.minAge, shopAge("11-12")), null);
  assert.match(itemBuyUrl(id, it.minAge, shopAge("18+")), /^https:\/\/shopee\.com\.br\//);
  assert.equal(itemBuyUrl("nao-existe", 0, 99), null);
});
