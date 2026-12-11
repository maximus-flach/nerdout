import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require = createRequire(process.env.PGLITE_ROOT + "/package.json");
const { PGlite } = require("@electric-sql/pglite");
const db = new PGlite();
await db.exec(
  `create role anon; create role authenticated; create schema auth; create table auth.users(id uuid primary key); create function auth.uid() returns uuid language sql as $$ select nullif(current_setting('app.uid',true),'')::uuid $$; grant usage on schema auth to authenticated; grant execute on function auth.uid() to authenticated; insert into auth.users values ('11111111-1111-4111-8111-111111111111'),('22222222-2222-4222-8222-222222222222');`,
);
await db.exec(
  await readFile(
    new URL("../supabase/017-practice.sql", import.meta.url),
    "utf8",
  ),
);
const a = "11111111-1111-4111-8111-111111111111",
  b = "22222222-2222-4222-8222-222222222222";
const payload = {
  version: 1,
  id: "test",
  interest: "desenho",
  title: "Minha prática",
  source: "manual",
  status: "completed",
  startedAt: 1000,
  endedAt: 2000,
  seconds: 900,
  targetMinutes: 15,
  timezone: "America/Sao_Paulo",
  localDate: "2026-01-01",
  updatedAt: Date.now() - 10000,
  note: "PRIVATE",
};
await db.exec(
  `set role authenticated; select set_config('app.uid','${a}',false)`,
);
const put = async (p, owner = a) =>
  db.query(
    "select public.nerdout_practice_put($1,$2::jsonb,$3::uuid) as payload",
    ["session", JSON.stringify(p), owner],
  );
await put(payload);
await put(payload);
assert.equal(
  (await db.query("select * from public.nerdout_practice_events")).rows.length,
  1,
);
await put({ ...payload, seconds: 60, updatedAt: payload.updatedAt - 1 });
assert.equal(
  (await db.query("select payload from public.nerdout_practice_events")).rows[0]
    .payload.seconds,
  900,
);
await put({ ...payload, deleted: true, updatedAt: payload.updatedAt + 1 });
await put(payload);
assert.equal(
  (await db.query("select payload from public.nerdout_practice_events")).rows[0]
    .payload.deleted,
  true,
);
assert.equal(
  (await db.query("select payload from public.nerdout_practice_events")).rows[0]
    .payload.note,
  undefined,
);
await assert.rejects(() => put({ ...payload, seconds: -1 }));
await assert.rejects(() => put({ ...payload, timezone: "Mars/X" }));
await assert.rejects(() => put({ ...payload, localDate: "2026-02-30" }));
await assert.rejects(() => put({ ...payload, note: "x".repeat(1001) }));
await assert.rejects(() =>
  db.query(
    "insert into public.nerdout_practice_events(user_id,kind,id,payload) values($1,'session','forged',$2)",
    [b, payload],
  ),
);
await db.exec(`select set_config('app.uid','${b}',false)`);
assert.equal(
  (await db.query("select * from public.nerdout_practice_events")).rows.length,
  0,
);
await assert.rejects(() => put(payload, a)); // token changed, queued owner did not
await put(payload, b);
assert.equal(
  (await db.query("select * from public.nerdout_practice_events")).rows.length,
  1,
);
await db.exec(`reset role; delete from auth.users where id='${b}'`);
assert.equal(
  (
    await db.query(
      "select * from public.nerdout_practice_events where user_id=$1",
      [b],
    )
  ).rows.length,
  0,
);
await db.exec(`set role anon`);
await assert.rejects(() =>
  db.query("select * from public.nerdout_practice_events"),
);
await assert.rejects(() => put(payload));
await db.exec(
  "reset role; drop function public.nerdout_practice_put(text,jsonb,uuid); drop table public.nerdout_practice_events;",
);
await db.close();
console.log(
  "PASS: migration, authenticated ownership, RLS, anon denial, direct-write denial, UUID retry, stale edit, tombstone, invalid inputs, deletion cascade and rollback (isolated PGlite; no production writes).",
);
