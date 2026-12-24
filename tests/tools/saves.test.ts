// The saves the walks begin from (tools/saves, tools/chain/made) hold nothing that nobody can have at that point: no move a later boss teaches, no level and no blade out of a later mission, no
// thing he was never given. (A save "after mission 2" knew the Stop, which Kang teaches in mission 3. So every walk beat him, and whoever really came to him could not. 24 December 2026)
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { MAX_LEVEL } from '../../src/zone/pay';
import lessons from '../../story/lessons.json';
import forms from '../../story/forms.json';

interface Step { id: string; gives?: string; takes?: string } interface Quest { id: string; steps: Step[] }
interface Saved { level: number; learned: string[]; gear: number[]; heads: string[]; over: string[]; past: Record<string, string[]>; on: Record<string, string>; carry: string[] }
const ROOT = join(import.meta.dirname, '../..'), json = (...at: string[]): unknown => JSON.parse(readFileSync(join(ROOT, ...at), 'utf8'));
const quests = new Map(readdirSync(join(ROOT, 'story/quests')).filter((f) => f.endsWith('.json')).map((f) => { const q = json('story/quests', f) as Quest; return [q.id, q]; }));
/** levels above the one the main missions bring him to: what he fights beside them. A real player had one more after eleven of them; and a rare foe drops a thing one level above his own */ const MORE = 2, RARE = 1;

function read(at: string): Saved | null {
  const { kept = {} } = json(at) as { kept?: Record<string, unknown> }, part = (end: string): Record<string, any> | null => { const v = Object.entries(kept).find(([k]) => k.endsWith(end))?.[1]; return v ? (typeof v === 'string' ? JSON.parse(v) : v).parts : null; };
  const hero = part('.hero.1'), mine = part('.mine.1'); if (!hero || !mine?.story) return null; const { gear, moves, person } = hero, { story, won } = mine;
  return { level: person?.level ?? 1, learned: moves?.learned ?? [], gear: [...Object.values(gear?.worn ?? {}), ...(gear?.bag ?? [])].flatMap((g: any) => g?.level ?? []), heads: won?.heads ?? [], over: story.over.map((o: { id: string }) => o.id), past: story.past ?? {}, on: story.on ?? {}, carry: story.carry ?? [] };
}
/** what is wrong with it, in plain words */
export function faults(s: Saved): string[] {
  const out: string[] = [], mains = s.over.filter((id) => /^m\d+$/.test(id)).length, least = Math.min(MAX_LEVEL, mains + 1), most = Math.min(MAX_LEVEL, mains + 1 + MORE), been = (m: string, step: string): boolean => s.over.includes(m) || !!s.past[m]?.includes(step);
  for (const id of s.learned) {
    const l = lessons.find((x) => x.id === id), f = (forms as { id: string; head: string }[]).find((x) => x.id === id);
    if (l && !been(l.after, l.beat)) out.push(`he knows "${id}", which ${l.from} teaches him only in ${l.after}`); if (f && !s.heads.includes(f.head)) out.push(`he knows "${id}" and has never beaten "${f.head}"`); if (!l && !f) out.push(`he knows "${id}", which nobody teaches`);
  }
  if (s.level > most || (mains && s.level < least)) out.push(`he is of level ${s.level}; after ${mains} main missions it is ${least} to ${most}`);
  for (const g of s.gear) if (g > s.level + RARE) out.push(`he has a thing of level ${g}, and is of level ${s.level}`);
  for (const id of s.carry) if (![...quests.values()].some((q) => q.steps.some((x) => x.gives === id && been(q.id, x.id)))) out.push(`he carries "${id}", which nobody has given him`);
  const n = s.over.flatMap((id) => (/^m\d+$/.test(id) ? [Number(id.slice(1))] : [])); for (let i = 1; i < Math.max(0, ...n); i++) if (!n.includes(i)) out.push(`mission ${Math.max(...n)} is over, and mission ${i} is not`);
  return out;
}

/** (kept: what the one player of the clean run left, really played: from.txt there says when, and on which commit) */ const KEPT = 'tools/chain/kept', all = ['tools/saves', 'tools/chain/made', ...(existsSync(join(ROOT, KEPT)) ? [KEPT] : [])].flatMap((dir) => readdirSync(join(ROOT, dir)).filter((f) => f.endsWith('.json') && f !== 'left.json').map((f) => `${dir}/${f}`));
it('the check sees what nobody can have', () => {
  const him: Saved = { level: 3, learned: ['slide'], gear: [3, 4], heads: [], over: ['m1', 'm2'], past: {}, on: { m3: 'climb' }, carry: [] }; expect(faults(him)).toEqual([]);
  expect(faults({ ...him, learned: ['slide', 'stop'] })).toEqual(['he knows "stop", which Kang teaches him only in m3']); expect(faults({ ...him, learned: ['slide', 'stop'], past: { m3: ['climb', 'one-step'] } })).toEqual([]);
  expect(faults({ ...him, level: 9 })).toHaveLength(1); expect(faults({ ...him, level: 2, gear: [] })).toHaveLength(1); expect(faults({ ...him, gear: [7] })).toHaveLength(1); expect(faults({ ...him, carry: ['lo-sword'] })).toHaveLength(1); expect(faults({ ...him, over: ['m2'], level: 2, gear: [] })).toHaveLength(1);
});
it.each(all)('%s holds nothing that nobody can have there', (at) => { const s = read(at); if (s) expect(faults(s)).toEqual([]); });
it.each(all.filter((f) => f.startsWith(KEPT)))('%s holds the game\'s own data and nothing of the machine it was played on', (f) => {
  expect(f).toMatch(/\/m([1-9]|1\d)\.json$/); const text = readFileSync(join(ROOT, f), 'utf8'), { kept } = JSON.parse(text) as { kept: Record<string, unknown> };
  expect(text).not.toMatch(/\/(Users|home|private|tmp|var)\/|[A-Za-z]:\\\\|[\w.+-]+@[\w-]+\.\w|https?:|localhost|\b\d{1,3}(\.\d{1,3}){3}\b/); for (const k of Object.keys(kept)) expect(k).toMatch(/^(test-one\.|both-hands\.|nine-dragon|loads$)/);
});
