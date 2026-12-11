import test from "node:test";
import assert from "node:assert/strict";
import {
  createSession,
  transition,
  elapsedSeconds,
  manualSession,
  summarizePractice,
  missionProgress,
  timeReceipt,
  mergeSessions,
  practiceRange,
  validPracticeRecord,
} from "../src/lib/practice.ts";
test("timer persists elapsed time across suspension and excludes pauses; completion is explicit", () => {
  const s = createSession(
    {
      id: "a",
      interest: "desenho",
      title: "Desenhar",
      timezone: "America/Sao_Paulo",
      targetMinutes: 15,
    },
    100000,
  );
  assert.equal(elapsedSeconds(s, 160000), 60);
  const paused = transition(s, "pause", 160000);
  assert.equal(elapsedSeconds(paused, 900000), 60);
  const resumed = transition(paused, "resume", 900000);
  const ended = transition(resumed, "finish", 960000);
  assert.equal(ended.seconds, 120);
  assert.equal(ended.status, "review");
  assert.equal(transition(ended, "confirm", 970000).status, "completed");
  assert.equal(transition(s, "cancel", 160000).status, "cancelled");
});
const input = {
  id: "m",
  interest: "desenho",
  title: "Estudo",
  timezone: "America/Sao_Paulo",
  targetMinutes: 15,
};
const now = Date.parse("2026-12-11T15:00:00Z");
test("manual validates real dates and future dates; repeated UUID is idempotent and tombstone wins", () => {
  assert.throws(() => manualSession(input, "2026-02-30", 15, now));
  assert.throws(() => manualSession(input, "2026-12-12", 15, now));
  assert.throws(() => manualSession(input, "2026-12-10", NaN, now));
  const s = manualSession(input, "2026-12-10", 15, now);
  assert.equal(s.source, "manual");
  assert.equal(mergeSessions([s], [s]).length, 1);
  assert.equal(
    mergeSessions([s], [{ ...s, deleted: true, updatedAt: now + 1 }])[0]
      .deleted,
    true,
  );
});
test("reports and missions derive only confirmed sessions; deletion reverses aggregates", () => {
  const s = manualSession(input, "2026-12-10", 15, now);
  const report = summarizePractice([s, s], "2026-12-01", "2027-01-01");
  assert.equal(report.seconds, 900);
  assert.equal(report.manualSeconds, 900);
  assert.equal(report.days, 1);
  assert.equal(report.byInterest.desenho, 900);
  assert.equal(
    missionProgress([s], {
      from: "2026-12-01",
      to: "2027-01-01",
      unit: "minutes",
      target: 15,
    }),
    15,
  );
  assert.equal(
    summarizePractice([{ ...s, deleted: true }], "2026-12-01", "2027-01-01")
      .seconds,
    0,
  );
  assert.equal(
    summarizePractice([{ ...s, status: "review" }], "2026-12-01", "2027-01-01")
      .seconds,
    0,
  );
});
test("calendar ranges handle month lengths, leap year, January and local year", () => {
  assert.deepEqual(practiceRange("2026-03-31", "mes", -1), {
    from: "2026-02-01",
    to: "2026-03-01",
  });
  assert.deepEqual(practiceRange("2026-01-01", "ano", -1), {
    from: "2025-01-01",
    to: "2026-01-01",
  });
  assert.deepEqual(practiceRange("2024-03-01", "mes", -1), {
    from: "2024-02-01",
    to: "2024-03-01",
  });
  assert.deepEqual(practiceRange("2026-12-13", "week"), {
    from: "2026-12-07",
    to: "2026-12-14",
  });
});
test("untrusted imports reject broken dates, timezone, missing fields and oversized private data", () => {
  const s = manualSession(input, "2026-12-10", 15, now);
  assert.equal(validPracticeRecord(s, "session"), true);
  for (const bad of [
    { ...s, timezone: "Mars/X" },
    { ...s, localDate: "2026-02-30" },
    { ...s, note: "x".repeat(1001) },
    { ...s, seconds: -1 },
    { ...s, startedAt: undefined },
    { ...s, startedAt: 1e100 },
    { ...s, endedAt: 1e100 },
  ])
    assert.equal(validPracticeRecord(bad, "session"), false);
});
test("arbitrary private interest identifiers cannot collide with Object prototype", () => {
  const s = manualSession(
    { ...input, interest: "constructor" },
    "2026-12-10",
    15,
    now,
  );
  assert.equal(
    summarizePractice([s], "2026-12-01", "2027-01-01").byInterest.constructor,
    900,
  );
});
test("receipt preserves declared ranges and never invents absent baseline", () => {
  assert.equal(timeReceipt(undefined, 7), null);
  assert.deepEqual(
    timeReceipt({ range: "1-3", declaredAt: now }, 7)?.hours,
    [7, 21],
  );
});
