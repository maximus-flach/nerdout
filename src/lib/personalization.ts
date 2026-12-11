export const COHORTS = ["under18", "18-24", "25-34", "35-44", "45+", "unknown"] as const;
export const BASELINES = ["lt1", "1-3", "3-5", "5-7", "gt7", "unknown"] as const;
export const SATISFACTION = ["low", "mixed", "high"] as const;
export const OBSTACLES = ["time", "money", "materials", "company", "consistency", "start", "interests", "scrolling"] as const;
export const GOALS = ["offscreen", "learn", "create", "relax", "connect", "less-scroll", "knowledge", "discover", "routine"] as const;
export const EXPLORATION = ["video", "book", "activity", "game", "people", "projects"] as const;
export const MINUTES = [5, 15, 30, 60, "open"] as const;
export const COMMITMENTS = [2, 5, 7, 14] as const;
export const ORIGINS = ["instagram", "tiktok", "youtube", "dev-maximus", "google", "friends", "other"] as const;
export const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign"] as const;

type Choice<T extends readonly unknown[]> = T[number];
type Utm = Partial<Record<Choice<typeof UTM_KEYS>, string>>;
export interface Personalization {
  version: 1;
  ageCohort?: Choice<typeof COHORTS>;
  baseline?: { range: Choice<typeof BASELINES>; declaredAt: number };
  satisfaction?: Choice<typeof SATISFACTION>;
  obstacles?: Choice<typeof OBSTACLES>[];
  goals?: Choice<typeof GOALS>[];
  dailyMinutes?: Choice<typeof MINUTES>;
  exploration?: Choice<typeof EXPLORATION>[];
  commitment?: Choice<typeof COMMITMENTS> | null;
  acquisition?: { manual?: Choice<typeof ORIGINS>; utm?: Utm };
  timezone?: string;
}
export interface PersonalJourney { startedAt: number; days: Choice<typeof COMMITMENTS>; interests: string[] }

export const record = (value: unknown): Record<string, unknown> =>
  value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
export const pick = <T extends string | number>(value: unknown, allowed: readonly T[]): T | undefined =>
  allowed.find((entry) => entry === value);
function picks<T extends string>(value: unknown, allowed: readonly T[]) {
  return Array.isArray(value) ? allowed.filter((entry) => value.includes(entry)) : undefined;
}
const validTimestamp = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value) && value > 0 && value <= 8.64e15;

export function safeTimezone(value: unknown): string | undefined {
  if (typeof value !== "string" || !/^[A-Za-z][A-Za-z0-9_+/-]{0,79}$/.test(value)) return;
  try { return new Intl.DateTimeFormat("en", { timeZone: value }).resolvedOptions().timeZone; } catch {}
}

export function sanitizeUtm(value: unknown): Utm | undefined {
  const input = record(value);
  const pairs = UTM_KEYS.flatMap((key) => {
    const token = input[key];
    return typeof token === "string" && /^[a-z0-9][a-z0-9_-]{0,63}$/i.test(token) ? [[key, token]] : [];
  });
  return pairs.length ? Object.fromEntries(pairs) : undefined;
}

export function sanitizePersonalization(value: unknown): Personalization | undefined {
  const input = record(value);
  if (input.version !== 1) return;
  const baseline = record(input.baseline);
  const range = pick(baseline.range, BASELINES);
  const acquisition = record(input.acquisition);
  const manual = pick(acquisition.manual, ORIGINS);
  const utm = sanitizeUtm(acquisition.utm);
  return {
    version: 1,
    ageCohort: pick(input.ageCohort, COHORTS),
    baseline: range && validTimestamp(baseline.declaredAt) ? { range, declaredAt: baseline.declaredAt } : undefined,
    satisfaction: pick(input.satisfaction, SATISFACTION),
    obstacles: picks(input.obstacles, OBSTACLES),
    goals: picks(input.goals, GOALS),
    dailyMinutes: pick(input.dailyMinutes, MINUTES),
    exploration: picks(input.exploration, EXPLORATION),
    commitment: input.commitment === null ? null : pick(input.commitment, COMMITMENTS),
    acquisition: manual || utm ? { manual, utm } : undefined,
    timezone: safeTimezone(input.timezone),
  };
}

export function sanitizeJourney(value: unknown): PersonalJourney | undefined {
  const input = record(value);
  const days = pick(input.days, COMMITMENTS);
  if (!days || !validTimestamp(input.startedAt)) return;
  const interests = Array.isArray(input.interests) ? input.interests.filter(
    (slug): slug is string => typeof slug === "string" && /^[a-z0-9-]{1,90}$/.test(slug),
  ) : [];
  return { startedAt: input.startedAt, days, interests: [...new Set(interests)].slice(0, 100) };
}

