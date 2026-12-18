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
const { kitProducts, itemBuyUrl, shopAge, activityMaterials } = req("../src/lib/shop.ts");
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
  assert.match(itemBuyUrl(id, it.minAge, shopAge("18+")), /^https:\/\/s\.shopee\.com\.br\/an_redir\?origin_link=https%3A%2F%2Fshopee\.com\.br%2F(search%3Fkeyword%3D|product%2F\d+%2F\d+).*&affiliate_id=18395271384&sub_id=site-[a-z0-9]+$/);
  assert.equal(itemBuyUrl("nao-existe", 0, 99), null);
});

test("todo link de compra é de afiliado NerdOut: anúncio revisado ou busca, com sub_id site-<kit>", () => {
  const picks = JSON.parse(fs.readFileSync(new URL("../src/data/shop-picks.json", import.meta.url), "utf8"));
  const check = (url, key, q) => {
    const u = new URL(url);
    assert.equal(u.hostname, "s.shopee.com.br", url);
    assert.equal(u.searchParams.get("affiliate_id"), "18395271384");
    assert.match(u.searchParams.get("sub_id"), /^site-[a-z0-9]{1,40}$/, url);
    const o = new URL(u.searchParams.get("origin_link"));
    if (picks[key]) assert.equal(o.pathname, "/product/" + picks[key]);
    else assert.equal(o.searchParams.get("keyword"), q);
  };
  let n = 0;
  for (const i of INTERESTS) for (const p of kitProducts(i.slug, 99, 99)) { check(p.url, p.k, p.q); n++; }
  for (const id of Object.keys(shop.items)) { const u = itemBuyUrl(id, 0, 99); if (u) { check(u, id, shop.items[id].q); n++; } }
  for (const id of Object.keys(shop.acts)) activityMaterials(id, 99).forEach((m, k) => { check(m.url, `${id}:${k}`, m.q); n++; });
  assert.ok(n > 1200, String(n));
});

test("materiais das atividades: só os seguros para a idade, nunca em atividade grátis", () => {
  const cat = JSON.parse(fs.readFileSync(new URL("../src/data/catalog.json", import.meta.url), "utf8"));
  const byId = Object.fromEntries(cat.items.map((i) => [i.id, i]));
  for (const [id, mats] of Object.entries(shop.acts)) {
    assert.ok(!/^R\$ ?0( se|$)/.test(byId[id].cost), id);
    for (const m of mats) assert.ok(m.a >= (byId[id].minAge ?? 0), id);
    for (const age of [11, 13, 16, 99]) for (const m of activityMaterials(id, age)) assert.ok(m.a <= age);
    for (const m of mats) assert.ok(!/estilete|faca|solda|furadeira|álcool|lâmina|fogo/i.test(m.n + m.q), m.n);
  }
});
