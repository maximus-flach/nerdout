// 020: afinidade, conexões, "agora não" e missão temática. PGlite isolado; nada toca produção.
// PGLITE_ROOT=... node e2e/community-db.mjs
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require = createRequire(process.env.PGLITE_ROOT + "/package.json");
const { PGlite } = require("@electric-sql/pglite");
const sql = (f) => readFile(new URL("../supabase/" + f, import.meta.url), "utf8");
const db = new PGlite();
const U = Object.fromEntries("A B C D E F G H I T".split(" ").map((k, i) => [k, `00000000-0000-4000-8000-00000000000${i}`]));
const band = { A: "18+", B: "18+", C: "13-15", D: "18+", E: "18+", F: "18+", G: "18+", H: "", I: "18+", T: "16-17" };
await db.exec(`create role anon; create role authenticated; create schema auth;
 create table auth.users(id uuid primary key, raw_user_meta_data jsonb default '{}');
 create function auth.uid() returns uuid language sql as $$ select nullif(current_setting('app.uid',true),'')::uuid $$;
 create table public.nerdout_library(user_id uuid primary key, payload jsonb not null, updated_at timestamptz not null default now());
 create table public.nerdout_profiles(user_id uuid primary key, username text unique, display_name text, bio text default '', interests text[] default '{}',
   visibility text default 'public', searchable boolean default true, show_progress boolean default true, theme jsonb default '{}', share_formats text[] default '{book,series}',
   hidden_items text[] default '{}', avatar_path text, updated_at timestamptz default now());
 create table public.nerdout_social_catalog(id text primary key, title text, kind text, min_age int);
 create table public.nerdout_follows(follower uuid, following uuid, status text, created_at timestamptz default now(), primary key(follower,following));
 create table public.nerdout_blocks(blocker uuid, blocked uuid, created_at timestamptz default now());
 create table public.nerdout_social_media(object_key text, status text);
 create table public.nerdout_room_visits(owner uuid, visitor uuid, at timestamptz default now());
 create table public.nerdout_room_layouts(user_id uuid primary key, layout jsonb);
 create table public.nerdout_quests(id bigserial primary key, creator uuid, partner uuid, goal int, days int, status text default 'invited', created_at timestamptz default now(), started_at timestamptz);
 create function public.nerdout_social_is_approved(u uuid) returns boolean language sql as $$ select true $$;
 create function public.nerdout_social_blocked(a uuid, b uuid) returns boolean language sql as $$ select exists(select 1 from public.nerdout_blocks where (blocker=a and blocked=b) or (blocker=b and blocked=a)) $$;`);
for (const [k, id] of Object.entries(U)) await db.query("insert into auth.users values($1,$2)", [id, band[k] ? { age_band: band[k] } : {}]);
await db.exec(await sql("../e2e/fixtures-social-live.sql"));
await db.exec(await sql("016-phase-0-compatibility.sql"));
await db.exec(await sql("017-practice.sql"));
await db.exec(await sql("019-room-rewards.sql"));
await db.exec(await sql("020-community-affinity.sql"));
await db.exec(await sql("021-connections-avatars.sql"));
await db.exec("insert into public.nerdout_interests values ('futebol','Futebol'),('xadrez','Xadrez'),('astronomia','Astronomia'),('culinaria','Culinária')");

const prof = (k, interests, extra = {}) => db.query("insert into public.nerdout_profiles(user_id,username,display_name,interests,visibility,searchable) values($1,$2,$3,$4,$5,$6)",
  [U[k], k.toLowerCase(), "Pessoa " + k, interests, extra.visibility ?? "public", extra.searchable ?? true]);
await prof("A", ["Futebol", "Xadrez", "Astronomia"]);
await prof("B", ["Futebol", "Xadrez"]);
await prof("C", ["Futebol"]);                       // adolescente: nunca sugerido a adulto
await prof("D", ["Futebol"], { visibility: "private" });
await prof("E", ["Futebol"], { searchable: false });
await prof("F", ["Futebol"]);                       // bloqueado
await prof("G", ["Futebol"]);                       // já seguido
await prof("H", ["Futebol"]);                       // faixa desconhecida
await prof("I", ["Culinária"]);                     // nada em comum
await prof("T", ["Futebol"]);                       // adolescente
await db.exec(`insert into public.nerdout_blocks values('${U.A}','${U.F}');
 insert into public.nerdout_follows values('${U.A}','${U.G}','accepted');
 insert into public.nerdout_social_catalog values('livro-x','Livro X','book',0),('serie-y','Série Y','series',0),('jogo-z','Jogo Z','game',0);
 update public.nerdout_social_catalog set interests='{xadrez}' where id in ('livro-x','jogo-z'); update public.nerdout_social_catalog set interests='{futebol}' where id='serie-y';`);
const now = Date.now();
const lib = (items) => ({ items: Object.fromEntries(items.map((i) => [i, { status: "done", doneAt: now }])), log: items.map((i) => ({ id: i, status: "done", at: now })) });
await db.query("insert into public.nerdout_library(user_id,payload) values($1,$2),($3,$4)", [U.A, lib(["livro-x", "serie-y", "jogo-z"]), U.B, lib(["livro-x", "jogo-z"])]);

const as = async (k, op, args = {}) => { await db.exec(`set app.uid='${U[k]}'`); return (await db.query("select public.nerdout_community($1,$2) r", [op, args])).rows[0].r; };
const names = (r) => r.people.map((p) => p.username).sort();

// afinidade: só B (adulto, público, buscável, em comum, não bloqueado, não seguido)
let a = await as("A", "affinity");
assert.deepEqual(names(a), ["b"]);
assert.deepEqual(a.people[0].shared, ["Futebol", "Xadrez"]);
assert.deepEqual(a.people[0].both_did, ["Livro X"], "jogo-z não é formato compartilhado por B: não aparece");
assert.deepEqual(names(await as("T", "affinity")), ["c"], "adolescente vê só adolescente");
assert.equal((await as("H", "affinity")).reason, "age", "faixa desconhecida não recebe sugestões");
// agora não → some; desfazer → volta
await as("A", "affinity_dismiss", { username: "b" });
a = await as("A", "affinity");
assert.deepEqual(names(a), []); assert.equal(a.hidden, 1);
await as("A", "affinity_reset");
assert.deepEqual(names(await as("A", "affinity")), ["b"]);
// bloqueio depois de sugerido
await db.exec(`insert into public.nerdout_blocks values('${U.B}','${U.A}')`);
assert.deepEqual(names(await as("A", "affinity")), [], "bloqueio em qualquer sentido remove");
await db.exec(`delete from public.nerdout_blocks where blocker='${U.B}'`);

// conexões: mútuo primeiro, com interesses em comum
await db.exec(`insert into public.nerdout_follows values('${U.A}','${U.B}','accepted'),('${U.B}','${U.A}','accepted')`);
const c = await as("A", "connections");
assert.deepEqual(c.map((x) => [x.username, x.mutual]), [["b", true], ["g", false]]);
assert.deepEqual(c[0].shared, ["Futebol", "Xadrez"]);
assert.ok("theme" in c[0] && "avatar_path" in c[0], "conexões trazem avatar");
assert.deepEqual(names(await as("A", "affinity")), [], "quem já sigo sai das sugestões");

// missão temática: tema precisa estar no perfil dos dois
await assert.rejects(as("A", "quest_invite_theme", { username: "b", goal: 3, days: 7, theme: "astronomia" }), /interesse que vocês dois/);
await assert.rejects(as("A", "quest_invite_theme", { username: "g", goal: 3, days: 7, theme: "futebol" }), /mutuamente/);
const { id } = await as("A", "quest_invite_theme", { username: "b", goal: 3, days: 7, theme: "xadrez" });
await assert.rejects(as("A", "quest_invite_theme", { username: "b", goal: 3, days: 7, theme: "futebol" }), /já têm/);
await db.query("update public.nerdout_quests set status='active', started_at=now()-interval '1 hour' where id=$1", [id]);
// prática: A xadrez confirmada (+1), A xadrez excluída (0), A futebol (0); B xadrez (+1)
const s = (sid, interest, extra = {}) => ({ version: 1, id: sid, interest, title: "Treino", source: "manual", status: "completed", startedAt: now - 1000, endedAt: now, seconds: 600, targetMinutes: 10, timezone: "UTC", localDate: new Date(now).toISOString().slice(0, 10), updatedAt: now, ...extra });
for (const [k, row] of [["A", s("a1", "xadrez")], ["A", s("a2", "xadrez", { deleted: true })], ["A", s("a3", "futebol")], ["B", s("b1", "xadrez")]])
  await db.query("insert into public.nerdout_practice_events(user_id,kind,id,payload) values($1,'session',$2,$3)", [U[k], row.id, row]);
await db.exec(`set app.uid='${U.A}'`);
const qj = (await db.query("select public.nerdout_quest_json(q,$1) j from public.nerdout_quests q where id=$2", [U.A, id])).rows[0].j;
// A: livro-x e jogo-z (xadrez, feitos agora) + a1 = 3; B: livro-x, jogo-z + b1 = 3. série (futebol) não conta
assert.equal(qj.theme, "xadrez"); assert.equal(qj.me, 3); assert.equal(qj.them, 3);
assert.ok(!JSON.stringify(qj).includes("Treino") && !JSON.stringify(qj).includes("600"), "sem títulos/minutos da prática");
assert.equal((await db.query("select public.nerdout_quests_won($1) n", [U.A])).rows[0].n, 1, "medalha conta missão temática");
// missão comum (sem tema) continua igual
const plain = (await db.query("insert into public.nerdout_quests(creator,partner,goal,days,status,started_at) values($1,$2,20,7,'active',now()-interval '1 hour') returning *", [U.A, U.G])).rows[0];
assert.equal((await db.query("select public.nerdout_quest_json(q,$1) j from public.nerdout_quests q where id=$2", [U.A, plain.id])).rows[0].j.me, 3, "sem tema: 3 concluídos, prática não entra");

// aviso de "pessoas parecidas": mesma faixa e respeita "agora não"
await db.exec(`delete from public.nerdout_follows where follower='${U.A}' and following='${U.B}'`);
await db.query("update public.nerdout_profiles set interests='{Futebol,Xadrez,Astronomia}' where user_id in ($1,$2)", [U.B, U.C]);
let news = (await db.query("select public.nerdout_news() n")).rows[0].n;
assert.deepEqual(news.similar.map((p) => p.username), ["b"], "adolescente C (3 em comum) não aparece para adulto");
await as("A", "affinity_dismiss", { username: "b" });
news = (await db.query("select public.nerdout_news() n")).rows[0].n;
assert.deepEqual(news.similar, []);
// anônimo não chama
await db.exec("reset app.uid");
await assert.rejects(db.query("select public.nerdout_community('affinity','{}')"), /Entre na conta/);
// dados gerados (020b) aplicam sem erro e não criam itens novos
await db.exec("reset app.uid; delete from public.nerdout_interests;");
await db.exec(await sql("020b-catalog-interests.sql"));
assert.ok((await db.query("select count(*)::int n from public.nerdout_interests")).rows[0].n > 90);
assert.equal((await db.query("select count(*)::int n from public.nerdout_social_catalog")).rows[0].n, 3);
console.log("community-db: ok");
