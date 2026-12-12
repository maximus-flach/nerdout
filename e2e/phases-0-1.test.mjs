import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import path from "node:path";
import Module, { createRequire } from "node:module";
import ts from "typescript";

const loadSource = createRequire(import.meta.url);
const directory = import.meta.dirname;

// Match the two app aliases while executing the actual TypeScript normalizers in Node.
const resolve = Module._resolveFilename;
Module._resolveFilename = function (id, ...options) {
  if (id.startsWith("@/data/")) id = path.resolve(directory, "../src", id.slice(2));
  if (id.startsWith("@/shared/")) id = path.resolve(directory, "../../mobile/src", id.slice(2));
  return resolve.call(this, id, ...options);
};
loadSource.extensions[".ts"] = (module, filename) => {
  const source = fs.readFileSync(filename, "utf8");
  module._compile(ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, esModuleInterop: true },
  }).outputText, filename);
};

const storage = new Map();
const storageAdapter = { getItem: async (key) => storage.get(key) ?? null, setItem: async (key, value) => storage.set(key, value) };
let cancellations = 0;
let schedules = 0;
let dismissals = 0;
const load = Module._load;
Module._load = function (id, parent, ...options) {
  if (id === "react-native") return { Platform: { OS: "android" } };
  if (id === "@react-native-async-storage/async-storage") return storageAdapter;
  if (id === "expo-task-manager") return { defineTask() {} };
  if (id === "expo-background-task" || id === "expo-router") return {};
  if (id === "expo-notifications") return {
    setNotificationHandler() {},
    async cancelAllScheduledNotificationsAsync() { cancellations++; },
    async dismissAllNotificationsAsync() { dismissals++; },
    clearLastNotificationResponse() {},
    async scheduleNotificationAsync() { schedules++; },
  };
  if (id === "./practice-store" && parent.filename.endsWith("notifyNative.ts")) return { practiceSessions: async () => [] };
  if (id === "./account" && parent.filename.endsWith("notifyNative.ts")) return {
    supabase: () => ({ auth: { getSession: async () => ({ data: { session: null } }) } }),
  };
  return load.call(this, id, parent, ...options);
};

const web = loadSource("../src/lib/store.ts");
const native = loadSource("../../mobile/src/shared/lib/store.ts");
const { calendarDay } = loadSource("../src/lib/day.ts");
const { wrappedOf, wrappedRange } = loadSource("../src/lib/wrapped.ts");
const { mergeLibrary, libraryOwnerMatches } = loadSource("../src/lib/library-merge.ts");
const { suggestActions, DEFAULT_CONTEXT, journeyDays } = loadSource("../src/lib/next-action.ts");
const { allowedItem } = loadSource("../src/lib/reco.ts");
const { ACTIVITIES } = loadSource("../src/lib/catalog.ts");
const { OBSTACLES, GOALS } = loadSource("../src/lib/personalization.ts");
const { DEFAULT_PREFS, planScheduled, EMPTY_MEMORY, inNotificationHours, socialNotes } = loadSource("../../mobile/src/shared/lib/notify.ts");
const nativeNotify = loadSource("../../mobile/src/shared/lib/notifyNative.ts");
const at = Date.parse("2025-12-31T21:00:00Z");
const id = "act-poesia-1";
const old = { ...web.EMPTY, onboardedAt: at, ageBand: "16-17", interests: { poesia: 1 },
  items: { [id]: { status: "done", doneAt: at, updatedAt: at } }, log: [{ id, status: "done", at }] };

test("both client normalizers round-trip v1 backup and the complete additive contract", () => {
  const personalization = { version: 1, ageCohort: "unknown", baseline: { range: "1-3", declaredAt: at }, satisfaction: "mixed",
    obstacles: [...OBSTACLES], goals: [...GOALS], exploration: ["people", "projects"], commitment: 5, dailyMinutes: 5,
    acquisition: { manual: "dev-maximus", utm: { utm_source: "fixture" } }, timezone: "America/New_York" };
  const personalJourney = { startedAt: at, days: 5, interests: ["poesia"] };
  for (const { normalizeState } of [web, native]) {
    assert.deepEqual(normalizeState(old).log, old.log);
    assert.equal(normalizeState(old).ageBand, "16-17");
    const state = normalizeState(JSON.parse(JSON.stringify({ ...old, ageBand: null, personalization, personalJourney })));
    assert.equal(state.onboardedAt, at);
    assert.equal(state.ageBand, null);
    assert.deepEqual(state.personalization, personalization);
    assert.deepEqual(state.personalJourney, personalJourney);
    assert.equal(normalizeState({ ...old, personalization: { version: 2 } }).personalization, undefined);
    assert.equal(normalizeState({ ...old, personalization: { version: 1, timezone: "+02:00", acquisition: { utm: { utm_source: "a@b" } } } }).personalization.timezone, undefined);
  }
});

test("concurrent same-owner edits merge while another owner never qualifies", () => {
  assert.equal(libraryOwnerMatches("former", "next"), false);
  const merged = mergeLibrary(old, { ...old, items: {}, log: [] }, { ...old, interests: { musica: 1 },
    personalization: { version: 1, goals: ["knowledge"] } });
  assert.deepEqual(merged.items, {});
  assert.deepEqual(merged.log, []);
  assert.deepEqual(merged.interests, { musica: 1 });
  assert.deepEqual(merged.personalization.goals, ["knowledge"]);
});

test("IANA rollover and DST agree with Wrapped periods", () => {
  const now = Date.parse("2026-01-01T05:01:00Z");
  assert.equal(calendarDay(now - 120_000, "America/New_York"), "2025-12-31");
  assert.equal(calendarDay(Date.parse("2026-03-08T04:59Z"), "America/New_York"), "2026-03-07");
  assert.equal(calendarDay(Date.parse("2026-03-08T05:01Z"), "America/New_York"), "2026-03-08");
  assert.equal(calendarDay(Date.parse("2026-03-09T04:01Z"), "America/New_York"), "2026-03-09");
  assert.equal(wrappedRange("ano-passado", now, "America/New_York").label, "Seu 2025");
  assert.equal(wrappedRange("mes-passado", now, "America/New_York").from, "2025-12-01");
  assert.equal(wrappedOf(old, "ano-passado", now).done, 1);
  assert.equal(wrappedOf(old, "ano", now).done, 0);
});

test("action ranking obeys age, time, energy and budget and uses preferences", () => {
  const context = { ...DEFAULT_CONTEXT, minutes: 5, budget: "zero", energy: "low", mode: "offscreen" };
  const results = suggestActions(web.EMPTY, context, true);
  assert.ok(results.length > 0 && results.length <= 3);
  for (const result of results) {
    assert.ok(result.minutes <= 5 && allowedItem(result.item, web.EMPTY));
    assert.equal(result.item.cost, "R$ 0");
  }
  assert.deepEqual(suggestActions(web.EMPTY, { ...context, energy: "high" }, true), []);
  assert.deepEqual(suggestActions(web.EMPTY, { ...context, intent: "continue" }), []);
  const ranked = (p) => suggestActions({ ...web.EMPTY, interests: { poesia: 1 }, personalization: { version: 1, ...p } },
    { ...DEFAULT_CONTEXT, minutes: 30 }, true).map(({ item }) => item.id);
  assert.notDeepEqual(ranked({}), ranked({ obstacles: ["interests", "start", "scrolling"], goals: ["knowledge"] }));
  assert.ok(ACTIVITIES.filter((item) => allowedItem(item, web.EMPTY)).every((item) => item.minAge <= 11));
});

test("journey counts unique active done days and ignores open, started and undo", () => {
  const state = { ...old, personalJourney: { startedAt: at - 1, days: 2, interests: ["poesia"] } };
  assert.equal(journeyDays(state), 1);
  assert.equal(journeyDays({ ...state, log: [...state.log, ...state.log] }), 1);
  assert.equal(journeyDays({ ...state, items: {} }), 0);
  assert.equal(journeyDays({ ...state, log: [{ id, at, status: "started" }] }), 0);
});

test("native complete-off persists preferences, cancels schedules and sends nothing", async () => {
  const off = { ...DEFAULT_PREFS, enabled: false };
  assert.deepEqual(planScheduled(old, off, EMPTY_MEMORY, at), []);
  await nativeNotify.savePrefs(off);
  assert.equal((await nativeNotify.loadPrefs()).enabled, false);
  assert.equal(cancellations, 1);
  assert.equal(dismissals, 1);
  assert.equal(schedules, 0);
  const queued = socialNotes({ requests: Array.from({ length: 6 }, (_, i) => ({ username: `fixture-${i}`, display_name: "Fixture", at: new Date(at).toISOString() })), visits: [], similar: [], quests: [] }, EMPTY_MEMORY, at);
  assert.equal(queued.notes.length, 6);
  assert.deepEqual(queued.mem.sent, {});
});

test("reminder plans obey quiet hours, daily quota and deduplication", () => {
  const now = new Date(2026, 5, 3, 9).getTime();
  const state = { ...web.EMPTY, onboardedAt: now, ageBand: "18+", interests: { astronomia: 1 } };
  const prefs = { ...DEFAULT_PREFS, slots: [[3, 0], [12, 30], [18, 30]], perDay: 3 };
  const plan = planScheduled(state, prefs, EMPTY_MEMORY, now);
  assert.ok(plan.length);
  assert.equal(new Set(plan.map(({ id }) => id)).size, plan.length);
  assert.ok(plan.every(({ at }) => inNotificationHours(at)));
  const stamp = plan[0];
  const guarded = planScheduled(state, prefs, { ...EMPTY_MEMORY, sent: { [stamp.id]: now } }, now);
  assert.ok(guarded.every(({ id }) => id !== stamp.id));
});
