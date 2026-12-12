// Anexos de prática são privados e locais: `node --test e2e/practice-media.test.mjs`.
import test from "node:test";
import assert from "node:assert/strict";
import { manualSession, validPracticeRecord } from "../src/lib/practice.ts";
import { keepLocalMedia, MAX_BYTES, mediaProblem, validMedia, withoutMedia, videoProblem } from "../src/lib/practice-media.ts";

const photo = { id: "6f1c2a9e-0b1d-4e5f-9a7b-1c2d3e4f5a6b", type: "image" };
const video = { id: "b-2", type: "video" };
const session = manualSession({ id: "s1", interest: "desenho", title: "Estudo", timezone: "America/Sao_Paulo", targetMinutes: 15 }, "2026-12-10", 15, Date.parse("2026-12-11T15:00:00Z"));

test("sync payload never carries media and stays a valid server record", () => {
  const local = { ...session, media: [photo, video] };
  const sent = withoutMedia(local);
  assert.equal("media" in sent, false);
  assert.deepEqual(sent, session);
  assert.equal(validPracticeRecord(sent, "session"), true);
  assert.equal("media" in local, true, "local copy is untouched");
});

test("server copy (no media) keeps local attachments; tombstone and explicit removal do not", () => {
  const old = { ...session, media: [photo] };
  assert.deepEqual(keepLocalMedia({ ...session, updatedAt: session.updatedAt + 1 }, old).media, [photo]);
  assert.equal(keepLocalMedia({ ...session, deleted: true }, old).media, undefined);
  assert.deepEqual(keepLocalMedia({ ...session, media: [] }, old).media, []);
  assert.equal(keepLocalMedia(session, undefined).media, undefined);
});

test("attachment limits: 4 per record, 100 MB, only photo/video", () => {
  assert.equal(mediaProblem({ type: "image/jpeg", size: 1000 }, 0), null);
  assert.equal(mediaProblem({ type: "video/mp4", size: MAX_BYTES }, 3), null);
  assert.match(mediaProblem({ type: "image/png", size: 1 }, 4), /4/);
  assert.match(mediaProblem({ type: "video/mp4", size: MAX_BYTES + 1 }, 0), /100 MB/);
  assert.ok(mediaProblem({ type: "application/pdf", size: 1 }, 0));
  assert.ok(mediaProblem({ type: "", size: 1 }, 0));
});

test("video duration rejects unknown, broken and overlong metadata before storage", () => {
  assert.equal(videoProblem(60000), null);
  assert.equal(videoProblem(61000), null, "one second camera rounding tolerance matches native");
  for (const value of [undefined, null, NaN, Infinity, -1, 0]) assert.ok(videoProblem(value));
  assert.match(videoProblem(61001), /60/);
  assert.match(videoProblem(90000), /60/);
});

test("media references are local ids, never URLs", () => {
  assert.equal(validMedia([photo, video]), true);
  assert.equal(validMedia([]), true);
  assert.equal(validMedia([photo, photo, photo, photo, photo]), false);
  assert.equal(validMedia([{ id: "https://evil.example/x.jpg", type: "image" }]), false);
  assert.equal(validMedia([{ id: "../x", type: "image" }]), false);
  assert.equal(validMedia([{ ...photo, type: "audio" }]), false);
  assert.equal(validMedia("nope"), false);
});
