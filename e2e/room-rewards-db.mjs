// 019: peças de prática no quarto + privacidade do visitante. PGlite isolado; nada toca produção.
// PGLITE_ROOT=... node e2e/room-rewards-db.mjs
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require = createRequire(process.env.PGLITE_ROOT + "/package.json");
const { PGlite } = require("@electric-sql/pglite");
const sql = (f) => readFile(new URL("../supabase/" + f, import.meta.url), "utf8");
const db = new PGlite();
const owner = "11111111-1111-4111-8111-111111111111", visitor = "22222222-2222-4222-8222-222222222222";
await db.exec(`create role anon; create role authenticated; create schema auth; create table auth.users(id uuid primary key);
 create function auth.uid() returns uuid language sql as $$ select nullif(current_setting('app.uid',true),'')::uuid $$;
 insert into auth.users values ('${owner}'),('${visitor}');
 create table public.nerdout_library(user_id uuid primary key, payload jsonb not null, updated_at timestamptz not null default now());
 create table public.nerdout_profiles(user_id uuid primary key, username text, theme jsonb, share_formats text[] default '{}', hidden_items text[] default '{}');
 create table public.nerdout_social_catalog(id text primary key, kind text, min_age int);
 create table public.nerdout_room_layouts(user_id uuid primary key, layout jsonb not null, updated_at timestamptz default now());
 create table public.nerdout_room_visits(owner uuid, visitor uuid, day date default current_date, primary key(owner,visitor,day));
 create table public.nerdout_quests(id bigserial primary key, creator uuid, partner uuid, status text, started_at timestamptz, days int, goal int, created_at timestamptz default now());
 create function public.nerdout_social_visible(u uuid) returns boolean language sql as $$ select true $$;
 create function public.nerdout_social_blocked(a uuid, b uuid) returns boolean language sql as $$ select false $$;
 create function public.nerdout_social_min_age(u uuid) returns int language sql as $$ select 18 $$;`);
await db.exec(await sql("016-phase-0-compatibility.sql"));
await db.exec(await sql("017-practice.sql"));
await db.exec(await sql("019-room-rewards.sql"));

await db.query("insert into public.nerdout_profiles values($1,'dono',$2,'{book}','{livro-oculto}')", [owner, { room: "public" }]);
await db.exec(`insert into public.nerdout_social_catalog values ('livro-pub','book',0),('livro-oculto','book',0),('filme-nao-compartilhado','film',0),('serie-pele','series',0),('jogo-nao-colocado','game',0)`);
await db.query("insert into public.nerdout_library(user_id,payload) values($1,$2)", [owner, { items: Object.fromEntries(["livro-pub", "livro-oculto", "filme-nao-compartilhado", "serie-pele", "jogo-nao-colocado"].map((id) => [id, { status: "done", doneAt: 1 }])) }]);
// 5 sessões confirmadas de futebol (25 min cada) + 1 excluída + 1 cancelada; 1 de xadrez
const ses = (id, interest, extra = {}) => ({ version: 1, id, interest, title: "Treino", source: "manual", status: "completed", startedAt: 1, endedAt: 2, seconds: 1500, targetMinutes: 25, timezone: "America/Sao_Paulo", localDate: `2026-01-0${id.slice(-1)}`, updatedAt: 1, ...extra });
for (const s of [ses("f1", "futebol"), ses("f2", "futebol"), ses("f3", "futebol"), ses("f4", "futebol"), ses("f5", "futebol"), ses("f6", "futebol", { deleted: true }), ses("f7", "futebol", { status: "cancelled" }), ses("x1", "xadrez")])
  await db.query("insert into public.nerdout_practice_events(user_id,kind,id,payload) values($1,'session',$2,$3)", [owner, s.id, s]);
const it = (id, t, ref, h) => ({ id, t, x: 0, z: 0, r: 0, ...(ref ? { ref } : {}), ...(h ? { h } : {}) });
await db.query("insert into public.nerdout_room_layouts(user_id,layout) values($1,$2)", [owner, { v: 1, items: [
  it("a", "m-bola", "pr:futebol:1"), it("b", "m-bola", "pr:futebol:5s"), it("c", "m-bola", "pr:futebol:5h"), // 5h falso (125 min)
  it("d", "m-xadrez", "pr:xadrez:1", 1),          // peça escondida
  it("e", "m-tv", "serie-pele", 2),                // motivo escondido
  it("f", "m-livros", "livro-oculto"),             // item oculto na biblioteca: hidden vence
  it("g", "m-claquete", "filme-nao-compartilhado"),// formato não compartilhado, mas colocado visível
  it("h", "cama"),
] }]);

const as = async (uid, handle) => { await db.exec(`set app.uid='${uid}'`); return (await db.query("select public.nerdout_room($1) r", [handle])).rows[0].r; };
const v = await as(visitor, "dono");
const ids = v.layout.items.map((i) => i.id);
assert.deepEqual(ids, ["a", "b", "c", "e", "f", "g", "h"], "peça com h=1 não sai do banco");
assert.equal(v.layout.items.find((i) => i.id === "e").ref, undefined, "h=2 remove o motivo");
assert.deepEqual(v.practice.sort(), ["pr:futebol:1", "pr:futebol:5s"], "só marcos verdadeiros; 5h falso; xadrez oculto não aparece");
const done = v.done.map((d) => d.id).sort();
assert.deepEqual(done, ["filme-nao-compartilhado", "livro-pub"], "visitante vê só o público + colocado visível; oculto e não colocado ficam fora");
assert.ok(!JSON.stringify(v).includes("xadrez"), "interesse de peça escondida não vaza");
assert.ok(!JSON.stringify(v).includes("1500") && !JSON.stringify(v).includes("Treino"), "minutos/títulos da prática não vazam");

const o = await as(owner, null);
assert.equal(o.layout.items.length, 8, "dono vê tudo");
assert.equal(o.done.length, 5, "dono recebe todos os concluídos");
assert.ok(o.practice.includes("pr:xadrez:1"));

// layout antigo (sem h/ref de prática) continua igual para visitante
await db.query("update public.nerdout_room_layouts set layout=$2 where user_id=$1", [owner, { v: 1, wall: "#ffffff", items: [it("z", "cama"), it("y", "m-livros", "livro-pub")] }]);
const old = await as(visitor, "dono");
assert.deepEqual(old.layout, { v: 1, wall: "#ffffff", items: [it("z", "cama"), it("y", "m-livros", "livro-pub")] });
assert.deepEqual(old.practice, []);
// sem layout salvo
await db.query("delete from public.nerdout_room_layouts");
assert.equal((await as(visitor, "dono")).layout, null);
// quarto privado
await db.query("update public.nerdout_profiles set theme='{\"room\":\"private\"}'");
assert.deepEqual(await as(visitor, "dono"), { allowed: false });
console.log("room-rewards-db: ok");
