// Every kind of game there is, found by folder, and which of them a step of a story is. The numbers and the names are data:
// story/games.json. A step that is a "play" is looked up by its `what`; any other step by "story/step", so that a step whose goal
// says all there is to say (go there, choose) can still have a game of its own.
import type { Step } from '../zone/quest';
import type { Rng } from '../core/rng';
import type { Game, GameKind } from './game';
import data from '../../story/games.json';

export interface Part { kind: string; [key: string]: unknown }
/** `scenes`: where its lines are (story/lines), so that a cue finds them */
export interface Entry { scenes?: readonly string[]; parts: readonly Part[] }

const files = import.meta.glob<GameKind<never>>('./games/*.ts', { eager: true, import: 'default' });
export const KINDS: ReadonlyMap<string, GameKind> = new Map(Object.values(files).map((k) => [k.kind, k as unknown as GameKind]));
export const GAMES = data.games as unknown as Readonly<Record<string, Entry>>;
/** how a story plays that has no game of its own: what is particular about its fight, or its search */
export const WAYS = data.ways as Readonly<Record<string, string>>;

export const nameOf = (quest: string, step: Pick<Step, 'id' | 'goal'>): string => (step.goal.do === 'play' ? String(step.goal.what) : `${quest}/${step.id}`);
export const gameOf = (quest: string, step: Pick<Step, 'id' | 'goal'>): Entry | null => GAMES[nameOf(quest, step)] ?? null;
export function make(part: Part, rng: Rng): Game {
  const k = KINDS.get(part.kind);
  if (!k) throw new Error(`there is no kind of game "${part.kind}". There are ${[...KINDS.keys()].sort().join(', ')}`);
  return k.make(part, rng);
}

/** what is wrong with one, in plain words */
export function gameFaults(name: string, e: Entry): string[] {
  if (!e.parts?.length) return [`${name}: it has no parts`];
  return e.parts.flatMap((p) => { const k = KINDS.get(p.kind); return (k ? k.faults?.(p) ?? [] : [`there is no kind of game "${p.kind}"`]).map((why) => `${name}: ${why}`); });
}

type Story = { id: string; level: number; steps: readonly Pick<Step, 'id' | 'goal'>[] };
/** how a story plays: its games, and the presses that are a rhythm of their own */
export function playsAs(q: Story, games = GAMES, ways = WAYS): string[] {
  const out = new Set<string>();
  for (const s of q.steps) {
    for (const p of games[nameOf(q.id, s)]?.parts ?? []) out.add(p.kind);
    const how = s.goal.do === 'press' && !games[nameOf(q.id, s)] ? (s.goal.ask as { how?: string } | undefined)?.how : undefined;
    if (how === 'wind' || how === 'squeeze') out.add(how);
  }
  // (a fight at the end is no way of its own: they all may have one)
  out.delete('bout');
  if (ways[q.id]) out.add(ways[q.id]);
  return [...out];
}
/** Next to each other in level, and alike. Those of one level are all next to one another, and to those of the next level there is */
export function alike(stories: readonly Story[], games = GAMES, ways = WAYS): string[] {
  const out: string[] = [], levels = [...new Set(stories.map((q) => q.level))].sort((a, b) => a - b);
  stories.forEach((a, i) => {
    const mine = playsAs(a, games, ways);
    if (!mine.length) out.push(`${a.id}: nothing says how it plays`);
    stories.forEach((b, j) => { const gap = levels.indexOf(b.level) - levels.indexOf(a.level); if (gap < 0 || gap > 1 || (gap === 0 && j <= i)) return; for (const w of playsAs(b, games, ways)) if (mine.includes(w)) out.push(`${a.id} and ${b.id} both play as "${w}"`); });
  });
  return out;
}
