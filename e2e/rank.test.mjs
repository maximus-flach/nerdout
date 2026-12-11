// node --test e2e/rank.test.mjs  (Node 24 lê o TypeScript direto)
process.env.TZ = "America/Sao_Paulo";
import test from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
registerHooks({
  resolve(specifier, context, next) {
    return next(specifier === "./day" && context.parentURL?.endsWith("/rank.ts") ? "./day.ts" : specifier, context);
  },
});
const { discipline, localDay, trimLog, RANKS } = await import("../src/lib/rank.ts");
const at = (iso) => new Date(iso).getTime();
const done = (iso, id = "a") => ({ id, status: "done", at: at(iso) });
const days = (n) => Array.from({ length: n }, (_, i) => ({ id: "x" + i, status: "done", at: new Date(2026, 0, 1 + i, 12).getTime() })).reverse();

test("usa o dia local, não UTC", () => {
  assert.equal(localDay(at("2026-03-11T01:30:00Z")), "2026-03-10"); // 22h30 do dia 10 em São Paulo
  assert.equal(discipline([done("2026-03-11T01:30:00Z"), done("2026-03-10T15:00:00Z")]).days, 1);
  assert.equal(discipline([done("2026-03-11T02:59:00Z"), done("2026-03-11T03:01:00Z")]).days, 2);
});
test("repetir no mesmo dia não aumenta; só 'feito' conta", () => {
  const log = [done("2026-03-10T12:00:00Z"), done("2026-03-10T18:00:00Z", "b"), { id: "c", status: "started", at: at("2026-03-12T12:00:00Z") }, { id: "d", status: "saved", at: at("2026-03-13T12:00:00Z") }];
  assert.equal(discipline(log).days, 1);
});
test("tocha acesa só no dia com algo feito", () => {
  const log = [done("2026-03-10T12:00:00Z")];
  assert.equal(discipline(log, at("2026-03-10T23:00:00Z")).lit, true);
  assert.equal(discipline(log, at("2026-03-11T12:00:00Z")).lit, false);
});
test("patentes nos limites e sem punição por pausa", () => {
  for (const [i, r] of RANKS.entries()) {
    assert.equal(discipline(days(r.days)).rank.name, r.name);
    if (i) assert.equal(discipline(days(r.days - 1)).rank.name, RANKS[i - 1].name);
  }
  assert.equal(discipline([done("2026-09-01T12:00:00Z"), done("2026-05-01T12:00:00Z"), done("2026-01-01T12:00:00Z")]).rank.name, "Curioso");
  assert.equal(discipline(days(400)).next, undefined);
  assert.equal(discipline(days(5)).progress, 0.5);
});
test("limite do diário não apaga dias conquistados", () => {
  const recent = Array.from({ length: 500 }, (_, i) => ({ id: "s" + i, status: "saved", at: at("2027-06-01T12:00:00Z") }));
  const full = [...recent, ...days(40), ...days(40)];
  assert.equal(discipline(trimLog(full)).days, 40);
  assert.equal(trimLog(full).length, 540);
});
