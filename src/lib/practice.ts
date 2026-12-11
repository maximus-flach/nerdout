/** Calendar periods use whole local dates, never a 30-day approximation to a month. */
export function practiceRange(
  today: string,
  period: "week" | "mes" | "ano",
  offset = 0,
) {
  const [year, month, day] = today.split("-").map(Number);
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  if (period === "mes")
    return {
      from: iso(new Date(Date.UTC(year, month - 1 + offset, 1))),
      to: iso(new Date(Date.UTC(year, month + offset, 1))),
    };
  if (period === "ano")
    return { from: `${year + offset}-01-01`, to: `${year + offset + 1}-01-01` };
  const date = new Date(Date.UTC(year, month - 1, day));
  const monday = day - ((date.getUTCDay() + 6) % 7) + offset * 7;
  return {
    from: iso(new Date(Date.UTC(year, month - 1, monday))),
    to: iso(new Date(Date.UTC(year, month - 1, monday + 7))),
  };
}
const validDay = (v: unknown): v is string =>
  typeof v === "string" &&
  /^\d{4}-\d{2}-\d{2}$/.test(v) &&
  Number.isFinite(Date.parse(v)) &&
  new Date(v).toISOString().slice(0, 10) === v;
export function validPracticeRecord(
  value: unknown,
  kind: "session" | "mission",
): boolean {
  if (!value || typeof value !== "object") return false;
  const s = value as Record<string, unknown>;
  if (
    s.version !== 1 ||
    typeof s.id !== "string" ||
    !s.id ||
    s.id.length > 100 ||
    typeof s.title !== "string" ||
    !s.title.trim() ||
    s.title.length > 160 ||
    !Number.isFinite(s.updatedAt) ||
    Number(s.updatedAt) < 0 ||
    (s.deleted !== undefined && typeof s.deleted !== "boolean")
  )
    return false;
  if (kind === "mission")
    return (
      validDay(s.from) &&
      validDay(s.to) &&
      s.from < s.to &&
      ["minutes", "sessions", "days"].includes(String(s.unit)) &&
      Number.isInteger(s.target) &&
      Number(s.target) > 0 &&
      Number(s.target) <= 10000 &&
      (s.interest === undefined || typeof s.interest === "string")
    );
  for (const key of ["startedAt", "endedAt", "runningSince", "updatedAt"]) {
    const value = s[key];
    if (
      value !== undefined &&
      (!Number.isFinite(value) || Number(value) < 0 || Number(value) > 8.64e15)
    )
      return false;
  }
  if (
    typeof s.interest !== "string" ||
    !s.interest ||
    s.interest.length > 100 ||
    typeof s.timezone !== "string" ||
    !Number.isFinite(s.startedAt) ||
    !Number.isFinite(s.seconds) ||
    Number(s.seconds) < 0 ||
    Number(s.seconds) > 43200 ||
    !Number.isFinite(s.targetMinutes) ||
    Number(s.targetMinutes) < 1 ||
    Number(s.targetMinutes) > 720 ||
    !["timer", "manual"].includes(String(s.source)) ||
    !["active", "paused", "review", "completed", "cancelled"].includes(
      String(s.status),
    )
  )
    return false;
  if (
    s.note !== undefined &&
    (typeof s.note !== "string" || s.note.length > 1000)
  )
    return false;
  if (
    s.rating !== undefined &&
    !["again", "neutral", "not-now"].includes(String(s.rating))
  )
    return false;
  if (s.localDate !== undefined && !validDay(s.localDate)) return false;
  if (s.source === "manual" && !validDay(s.localDate)) return false;
  if (s.status === "active" && !Number.isFinite(s.runningSince)) return false;
  if (
    s.status === "completed" &&
    (!Number.isFinite(s.endedAt) || Number(s.seconds) < 1)
  )
    return false;
  try {
    new Intl.DateTimeFormat("en", { timeZone: s.timezone });
  } catch {
    return false;
  }
  return true;
}
/** Private practice events. Catalog completions and XP deliberately remain separate. */
function dayAt(at: number, timezone: string) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(at);
  return ["year", "month", "day"]
    .map((k) => parts.find((p) => p.type === k)!.value)
    .join("-");
}
export function sessionDay(s: PracticeSession) {
  return s.localDate ?? dayAt(s.endedAt ?? s.startedAt, s.timezone);
}
export function manualSession(
  input: SessionInput,
  date: string,
  minutes: number,
  now = Date.now(),
): PracticeSession {
  const s = createSession(input, now);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    !Number.isFinite(Date.parse(date)) ||
    new Date(date).toISOString().slice(0, 10) !== date ||
    date > dayAt(now, input.timezone) ||
    date < "2000-01-01" ||
    !Number.isFinite(minutes) ||
    minutes < 1 ||
    minutes > 720
  )
    throw new Error(
      "Informe uma data válida, não futura, e de 1 a 720 minutos.",
    );
  return {
    ...s,
    source: "manual",
    status: "completed",
    seconds: Math.round(minutes * 60),
    localDate: date,
    runningSince: undefined,
    endedAt: now,
  };
}
export function mergeSessions(a: PracticeSession[], b: PracticeSession[]) {
  const rows = new Map<string, PracticeSession>();
  for (const s of [...a, ...b]) {
    const old = rows.get(s.id);
    if (
      !old ||
      s.updatedAt > old.updatedAt ||
      (s.updatedAt === old.updatedAt &&
        (s.deleted || JSON.stringify(s) > JSON.stringify(old)))
    )
      rows.set(s.id, s);
  }
  return [...rows.values()].sort((a, b) => b.startedAt - a.startedAt);
}
export function summarizePractice(
  sessions: PracticeSession[],
  from: string,
  to: string,
  interest?: string,
) {
  const rows = mergeSessions([], sessions).filter(
    (s) =>
      !s.deleted &&
      s.status === "completed" &&
      s.seconds > 0 &&
      sessionDay(s) >= from &&
      sessionDay(s) < to &&
      (!interest || s.interest === interest),
  );
  const byInterest: Record<string, number> = Object.create(null);
  const byDay: Record<string, number> = {};
  for (const s of rows) {
    byInterest[s.interest] = (byInterest[s.interest] ?? 0) + s.seconds;
    const d = sessionDay(s);
    byDay[d] = (byDay[d] ?? 0) + s.seconds;
  }
  return {
    rows,
    seconds: rows.reduce((n, s) => n + s.seconds, 0),
    timerSeconds: rows
      .filter((s) => s.source === "timer")
      .reduce((n, s) => n + s.seconds, 0),
    manualSeconds: rows
      .filter((s) => s.source === "manual")
      .reduce((n, s) => n + s.seconds, 0),
    days: Object.keys(byDay).length,
    byInterest,
    byDay,
  };
}
export type PersonalMission = {
  id: string;
  version: 1;
  title: string;
  from: string;
  to: string;
  unit: "minutes" | "sessions" | "days";
  target: number;
  interest?: string;
  updatedAt: number;
  deleted?: boolean;
};
export function missionProgress(
  sessions: PracticeSession[],
  mission: Pick<
    PersonalMission,
    "from" | "to" | "unit" | "target" | "interest"
  >,
) {
  const r = summarizePractice(
    sessions,
    mission.from,
    mission.to,
    mission.interest,
  );
  return mission.unit === "minutes"
    ? Math.floor(r.seconds / 60)
    : mission.unit === "days"
      ? r.days
      : r.rows.length;
}
export function timeReceipt(
  baseline: { range: string; declaredAt: number } | undefined,
  days: number,
) {
  const ranges: Record<string, [number, number | null]> = {
    lt1: [0, 1],
    "1-3": [1, 3],
    "3-5": [3, 5],
    "5-7": [5, 7],
    gt7: [7, null],
  };
  if (!baseline || !ranges[baseline.range]) return null;
  const [lo, hi] = ranges[baseline.range];
  return {
    hours: [lo * days, hi === null ? null : hi * days],
    declaredAt: baseline.declaredAt,
    open: baseline.range === "lt1" || baseline.range === "gt7",
  };
}
export type PracticeSession = {
  version: 1;
  id: string;
  interest: string;
  itemId?: string;
  title: string;
  timezone: string;
  source: "timer" | "manual";
  status: "active" | "paused" | "review" | "completed" | "cancelled";
  startedAt: number;
  endedAt?: number;
  runningSince?: number;
  seconds: number;
  targetMinutes: number;
  localDate?: string;
  rating?: "again" | "neutral" | "not-now";
  note?: string;
  updatedAt: number;
  deleted?: boolean;
};
export type SessionInput = Pick<
  PracticeSession,
  "id" | "interest" | "title" | "timezone" | "targetMinutes"
> & { itemId?: string };
export function createSession(
  input: SessionInput,
  now = Date.now(),
): PracticeSession {
  if (
    !input.id ||
    !input.interest ||
    !input.title.trim() ||
    !Number.isFinite(now) ||
    !Number.isFinite(input.targetMinutes) ||
    input.targetMinutes < 1 ||
    input.targetMinutes > 720
  )
    throw new Error("Confira interesse, título e duração (1 a 720 minutos).");
  try {
    new Intl.DateTimeFormat("en", { timeZone: input.timezone });
  } catch {
    throw new Error("Fuso horário inválido.");
  }
  return {
    ...input,
    title: input.title.trim().slice(0, 160),
    version: 1,
    source: "timer",
    status: "active",
    startedAt: now,
    runningSince: now,
    seconds: 0,
    updatedAt: now,
  };
}
export function elapsedSeconds(s: PracticeSession, now = Date.now()) {
  return Math.min(
    43200,
    Math.max(
      0,
      s.seconds +
        (s.status === "active" && s.runningSince !== undefined
          ? Math.floor(Math.max(0, now - s.runningSince) / 1000)
          : 0),
    ),
  );
}
export function transition(
  s: PracticeSession,
  action: "pause" | "resume" | "finish" | "confirm" | "cancel",
  now = Date.now(),
): PracticeSession {
  if (s.deleted || s.status === "cancelled" || s.status === "completed")
    return s;
  if (action === "resume" && s.status === "paused")
    return { ...s, status: "active", runningSince: now, updatedAt: now };
  if (action === "confirm" && s.status === "review" && s.seconds > 0)
    return { ...s, status: "completed", updatedAt: now };
  if (action === "pause" && s.status !== "active") return s;
  if (action === "finish" && !["active", "paused"].includes(s.status)) return s;
  if (action === "confirm" || action === "resume") return s;
  return {
    ...s,
    seconds: elapsedSeconds(s, now),
    runningSince: undefined,
    status:
      action === "pause"
        ? "paused"
        : action === "finish"
          ? "review"
          : "cancelled",
    endedAt: action === "pause" ? undefined : now,
    updatedAt: now,
  };
}
