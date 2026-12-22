// What a quest, a street or a camp may wait for, as data. A condition only asks about things that are kept: what is
// over, which steps are past, what was chosen, the level, a flag. So the same save always gives the same city.

export type When =
  | { all: readonly When[] } | { any: readonly When[] } | { not: When }
  /** played to an end */
  | { done: string }
  /** begun and not yet over */
  | { on: string }
  /** that step was done: [quest, step] */
  | { past: readonly [string, string] }
  /** [quest, choice, option] */
  | { chose: readonly [string, string, string] }
  /** its last moment went by before anything was decided, begun or not */
  | { late: string }
  /** the hero is at least this level */
  | { level: number }
  | { flag: string };

/** what the conditions are asked of: one hero's own story */
export interface Known {
  done(quest: string): boolean;
  on(quest: string): boolean;
  past(quest: string, step: string): boolean;
  chose(quest: string, choice: string): string | null;
  late(quest: string): boolean;
  level(): number;
  flag(name: string): boolean;
}

export function holds(w: When | undefined, k: Known): boolean {
  if (!w) return true;
  if ('all' in w) return w.all.every((x) => holds(x, k));
  if ('any' in w) return w.any.some((x) => holds(x, k));
  if ('not' in w) return !holds(w.not, k);
  if ('done' in w) return k.done(w.done);
  if ('on' in w) return k.on(w.on);
  if ('past' in w) return k.past(...w.past);
  if ('chose' in w) return k.chose(w.chose[0], w.chose[1]) === w.chose[2];
  if ('late' in w) return k.late(w.late);
  if ('level' in w) return k.level() >= w.level;
  return k.flag(w.flag);
}

const NAMES = ['all', 'any', 'not', 'done', 'on', 'past', 'chose', 'late', 'level', 'flag'];
/** every plain condition inside this one, or a complaint about its shape */
export function parts(w: unknown, bad: (why: string) => void): Exclude<When, { all: unknown } | { any: unknown } | { not: unknown }>[] {
  const keys = w && typeof w === 'object' && !Array.isArray(w) ? Object.keys(w) : [];
  if (keys.length !== 1 || !NAMES.includes(keys[0])) { bad(`a condition has exactly one of ${NAMES.join(', ')}, and this is ${JSON.stringify(w)}`); return []; }
  const key = keys[0], x = (w as Record<string, unknown>)[key];
  if (key === 'not') return parts(x, bad);
  if (key === 'all' || key === 'any') {
    if (Array.isArray(x) && x.length) return x.flatMap((y) => parts(y, bad));
    bad(`"${key}" needs a list with something in it`); return [];
  }
  const strings = (n: number): boolean => Array.isArray(x) && x.length === n && x.every((s) => typeof s === 'string');
  const right = key === 'past' ? strings(2) : key === 'chose' ? strings(3) : key === 'level' ? Number.isInteger(x) : typeof x === 'string';
  if (!right) { bad(`"${key}" cannot be ${JSON.stringify(x)}`); return []; }
  return [w as { done: string }];
}
