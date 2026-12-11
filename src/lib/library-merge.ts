import type { State } from "./store";

export const stable = (value: unknown): string => JSON.stringify(value, (_key, entry) =>
  entry && typeof entry === "object" && !Array.isArray(entry)
    ? Object.fromEntries(Object.keys(entry).sort().map((key) => [key, entry[key]]))
    : entry);

function same(a: unknown, b: unknown) { return stable(a) === stable(b); }
const eventKey = (event: State["log"][number]) => JSON.stringify([event.id, event.status, event.at]);

/** Only call with three copies of the same owner's library. Concurrent edits to the same key keep the local value. */
export function mergeLibrary(base: State, local: State, remote: State): State {
  const choose = <T>(before: T, device: T, cloud: T) => same(before, device) ? cloud : device;
  function map<T>(before: Record<string, T>, device: Record<string, T>, cloud: Record<string, T>) {
    return Object.fromEntries([...new Set([...Object.keys(before), ...Object.keys(device), ...Object.keys(cloud)])]
      .flatMap((key) => {
        const value = choose(Object.hasOwn(before, key) ? before[key] : undefined, Object.hasOwn(device, key) ? device[key] : undefined, Object.hasOwn(cloud, key) ? cloud[key] : undefined);
        return value === undefined ? [] : [[key, value] as const];
      }));
  }
  const events = (log: State["log"]) => Object.fromEntries(log.map((event) => [eventKey(event), event]));
  const items = map(base.items, local.items, remote.items);
  return {
    ...remote,
    onboardedAt: choose(base.onboardedAt, local.onboardedAt, remote.onboardedAt),
    ageBand: choose(base.ageBand, local.ageBand, remote.ageBand),
    formats: choose(base.formats, local.formats, remote.formats),
    freeTime: choose(base.freeTime, local.freeTime, remote.freeTime),
    personalization: choose(base.personalization, local.personalization, remote.personalization) ?? remote.personalization,
    personalJourney: choose(base.personalJourney, local.personalJourney, remote.personalJourney) ?? remote.personalJourney,
    pilotStartedAt: choose(base.pilotStartedAt, local.pilotStartedAt, remote.pilotStartedAt),
    guideFeedback: map(base.guideFeedback ?? {}, local.guideFeedback ?? {}, remote.guideFeedback ?? {}),
    requested: choose(base.requested, local.requested, remote.requested),
    history: choose(base.history, local.history, remote.history),
    topicHistory: choose(base.topicHistory, local.topicHistory, remote.topicHistory),
    interests: map(base.interests, local.interests, remote.interests),
    topics: map(base.topics, local.topics, remote.topics),
    ext: map(base.ext, local.ext, remote.ext),
    items,
    log: Object.values(map(events(base.log), events(local.log), events(remote.log))).sort((a, b) => b.at - a.at),
  };
}

export function libraryOwnerMatches(owner: string | null, user: string) {
  return owner === null || owner === user;
}
