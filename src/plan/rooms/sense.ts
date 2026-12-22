// Would anybody live or work here? What a room holds, asked of what it is for and of who the sheet says is in it. And: is it another
// room over again? Both are answered from the sheet alone.
import type { Laid } from './lay';
import { things, type Job, type Thing } from './sheet';
import { THINGS } from './things';

/** what a room of each job must have one of, for each line, and what to call that */
const NEEDS: Partial<Record<Job, [what: string, any: string[]][]>> = {
  home: [['somewhere to sleep', ['bed', 'bunk', 'bench seat', 'chair']], ['somewhere to cook, eat or wash', ['stove', 'table', 'fridge', 'sink', 'basin', 'counter', 'urn', 'desk']]],
  shop: [['something to sell from or work at', ['counter', 'table', 'rack', 'shelf', 'rail', 'cutting', 'steel', 'bench', 'desk', 'cabinet', 'chair', 'sewing', 'press', 'lathe']]],
};
/** the most of a thing one place has, unless its own text says why there are more. Of anything not named here: SOME */
const MOST: Record<string, number> = { toilet: 1, altar: 2, bed: 3, bunk: 4, stove: 2, fridge: 2, tv: 2, basin: 2, sink: 2, urn: 2, wardrobe: 3, lathe: 2, press: 2, counter: 4, plant: 6, stool: 10, boxes: 10, crate: 10 }, SOME = 6;
/** what may not share a space with a toilet, and jobs that have none */
const CLEAN = new Set(['bed', 'bunk', 'stove', 'table', 'counter', 'cutting', 'altar', 'steel']);
/** things a person walks up to: each needs a free place beside it (walk.ts). The rest may stand behind others */
export const USED = new Set(Object.keys(THINGS).filter((n) => !['boxes', 'bucket', 'crate', 'drum', 'plant', 'sacks', 'fan', 'urn', 'board'].includes(n)));

const named = (l: Laid, n: string): boolean => { const s = l.sheet, stem = n.split(' ')[0].replace(/(?:es|s)$/, ''); return new RegExp(`\\b${stem}(?:s|es)?\\b`, 'i').test([s.who, s.one, s.gives, s.enter, s.outside].join(' ')); };
export function sense(l: Laid, spaceOf: (t: Thing) => string): string[] {
  const out: string[] = [], { all } = things(l.sheet.things, THINGS), jobs = [l.sheet.job, l.sheet.also].filter((j): j is Job => !!j), count = new Map<string, number>(); for (const t of all) count.set(t.name, (count.get(t.name) ?? 0) + 1);
  for (const j of jobs) for (const [what, any] of NEEDS[j] ?? []) if (!any.some((n) => count.has(n))) out.push(`a ${j} without ${what}: ${any.slice(0, 4).join(', ')}`);
  const floor = l.rows.flat(2).filter((c) => /[A-Za-z]/.test(c)).length * l.tx * l.tz;
  for (const [n, c] of count) {
    // a toilet for each 60 m²; and only a shop's goods, or what the sheet itself talks about, come by the dozen
    const most = n === 'toilet' ? Math.max(1, Math.floor(floor / 60)) : (MOST[n] ?? SOME) * (named(l, n) || jobs.includes('shop') && !['bed', 'bunk', 'stove'].includes(n) ? 4 : 1);
    if (c > most) out.push(`${c} of '${n}', where ${most} would do${n === 'toilet' || named(l, n) ? '' : `. If that is the point of the place, 'who' or 'one' should say so`}`);
    else if (all.length >= 8 && c > all.length / 2 && !named(l, n)) out.push(`${c} of its ${all.length} things are '${n}', and it does not say why`);
  }
  for (const t of all) if (t.name === 'toilet') { const mates = all.filter((o) => o !== t && CLEAN.has(o.name) && spaceOf(o) === spaceOf(t)); if (jobs.some((j) => j === 'route' || j === 'fight') && l.sheet.foes?.in === spaceOf(t).split('/')[1]) out.push('a toilet in the middle of a fight'); if (mates.length && l.sheet.job !== 'secret') out.push(`its toilet stands beside a ${mates[0].name}: it needs a space of its own`); }
  if (all.length > floor / 1.2) out.push(`${all.length} things on ${floor.toFixed(0)} m²`);
  return out;
}

interface Kept { name: string; x: number; z: number; floor: number; w: number }
const weigh = (l: Kept[], by: (t: Kept) => number): number => l.reduce((a, t) => a + by(t), 0);
export interface Listed { list: Kept[]; w: number; d: number }
export const listed = (l: Laid): Listed => ({ w: l.w, d: l.d, list: things(l.sheet.things, THINGS).all.map((t) => ({ name: t.name, x: t.x, z: t.z, floor: t.floor, w: t.hx * t.hz * 4 + .1 })) });
/**
 * How far one room is another over again, 0 to 1: half for the same things, half for the same things in the same places, both against
 * the SHORTER list, so that nothing added to a copy hides it. The room may be mirrored, turned, moved or stretched. Counted by
 * number and by size, and the worse of the two is taken: eleven buckets do not outweigh a bed.
 */
export function alike(a: Listed, b: Listed): number {
  let worst = 0; if (!a.list.length || !b.list.length) return 0;
  for (const by of [() => 1, (t: Kept) => t.w]) {
    const least = Math.min(weigh(a.list, by), weigh(b.list, by)), left = [...b.list]; let kind = 0; for (const t of a.list) { const i = left.findIndex((o) => o.name === t.name); if (i >= 0) { left.splice(i, 1); kind += by(t); } }
    kind /= least; if (kind <= worst || kind <= .5) { worst = Math.max(worst, kind / 2); continue; } worst = Math.max(worst, (kind + places(a, b, by) / least) / 2);
  }
  return Math.min(1, worst);
}
/** the most that stands in the same places, however the one room is laid over the other */
function places(a: Listed, b: Listed, by: (t: Kept) => number): number {
  let best = 0;
  for (let m = 0; m < 8; m++) {
    const w = m & 4 ? a.d : a.w, d = m & 4 ? a.w : a.d, laid = a.list.map((t) => { let x = m & 4 ? t.z : t.x, z = m & 4 ? t.x : t.z; if (m & 1) x = w - x; if (m & 2) z = d - z; return { ...t, x, z }; });
    for (const [sx, sz] of [[1, 1], [b.w / w, b.d / d]]) for (const p of laid) for (const q of b.list) if (p.name === q.name) { // laid so that these two meet
      const dx = q.x - p.x * sx, dz = q.z - p.z * sz, left = new Set(b.list); let sum = 0; for (const t of laid) for (const o of left) if (o.name === t.name && o.floor - t.floor === q.floor - p.floor && Math.hypot(t.x * sx + dx - o.x, t.z * sz + dz - o.z) < 1) { left.delete(o); sum += by(t); break; }
      best = Math.max(best, sum);
    }
  }
  return best;
}
