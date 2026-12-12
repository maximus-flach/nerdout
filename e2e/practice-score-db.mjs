// 018: prática confirmada acende a tocha do perfil público. PGlite isolado; nada toca produção.
// PGLITE_ROOT=... node e2e/practice-score-db.mjs
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require = createRequire(process.env.PGLITE_ROOT + "/package.json");
const { PGlite } = require("@electric-sql/pglite");
const sql = (f) => readFile(new URL("../supabase/" + f, import.meta.url), "utf8");
const db = new PGlite();
const a = "11111111-1111-4111-8111-111111111111";
await db.exec(`create role anon; create role authenticated; create schema auth; create table auth.users(id uuid primary key);
 create function auth.uid() returns uuid language sql as $$ select nullif(current_setting('app.uid',true),'')::uuid $$;
 grant usage on schema auth to authenticated; grant execute on function auth.uid() to authenticated;
 insert into auth.users values ('${a}');
 create table public.nerdout_library(user_id uuid primary key, payload jsonb not null, updated_at timestamptz not null default now());`);
await db.exec(await sql("016-phase-0-compatibility.sql"));
await db.exec(await sql("017-practice.sql"));
const migration = await sql("018-practice-score.sql");
await db.exec(migration);

const day = (d) => new Date(d + "T12:00:00-03:00").getTime();
const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
// biblioteca: um item feito em 2026-01-05 (20 XP)
await db.query("insert into public.nerdout_library(user_id,payload) values($1,$2)", [a, {
  items: { x: { status: "done" } }, log: [{ id: "x", status: "done", at: day("2026-01-05") }],
  personalization: { version: 1, timezone: "America/Sao_Paulo" } }]);
const rows = [
  ["s1", { localDate: "2026-01-06" }],                         // conta (localDate)
  ["s2", { localDate: "2026-01-06" }],                         // mesmo dia: não duplica
  ["s3", { localDate: "2026-01-05" }],                         // mesmo dia do item feito: não duplica
  ["s4", { endedAt: Date.parse("2026-01-08T01:30:00Z") }],     // sem localDate: 22h30 de 07/01 em São Paulo
  ["s5", { localDate: "2026-01-09", status: "cancelled" }],    // cancelada: não conta
  ["s6", { localDate: "2026-01-10", deleted: true }],          // excluída: não conta
  ["s7", { localDate: "2026-01-11", status: "review", seconds: 0 }], // sem tempo confirmado
  ["s8", { localDate: today }],                                // hoje: tocha acesa
];
for (const [id, extra] of rows) {
  const p = { version: 1, id, interest: "desenho", title: "Prática", source: "timer", status: "completed", startedAt: day("2026-01-06") - 600000,
    endedAt: day("2026-01-06"), seconds: 600, targetMinutes: 15, timezone: "America/Sao_Paulo", updatedAt: Date.now() - 1000, ...extra };
  await db.query("insert into public.nerdout_practice_events(user_id,kind,id,payload) values($1,'session',$2,$3)", [a, id, p]);
}
const days = async () => (await db.query("select public.nerdout_done_days($1)::text[] as d", [a])).rows[0].d;
const score = async () => (await db.query("select public.nerdout_social_score($1) as s", [a])).rows[0].s;
assert.deepEqual(await days(), ["2026-01-05", "2026-01-06", "2026-01-07", today].sort());
let s = await score();
assert.equal(s.days, 4, "prática conta e mesmo dia não duplica");
assert.equal(s.xp, 20, "XP não muda");
assert.equal(s.lit, true, "prática de hoje acende a tocha");

// grants: funções continuam fechadas para clientes
for (const role of ["anon", "authenticated"]) {
  const r = await db.query(`select has_function_privilege('${role}','public.nerdout_done_days(uuid)','execute') as ok`);
  assert.equal(r.rows[0].ok, false, role);
}
const def = (await db.query("select prosecdef, proconfig from pg_proc where proname='nerdout_done_days'")).rows[0];
assert.equal(def.prosecdef, true);
assert.deepEqual(def.proconfig, ['search_path=""']);

// rollback documentado no arquivo volta à regra só de itens
const rollback = migration.split("-- ROLLBACK-BEGIN")[1].split("-- ROLLBACK-END")[0].replace(/^-- ?/gm, "");
await db.exec(rollback);
assert.deepEqual(await days(), ["2026-01-05"]);
s = await score();
assert.equal(s.days, 1);
assert.equal(s.xp, 20);
await db.close();
console.log("PASS: 018 prática conta, mesmo dia não duplica, cancelada/excluída/sem tempo não conta, XP igual, grants e rollback (PGlite isolado; sem produção).");
