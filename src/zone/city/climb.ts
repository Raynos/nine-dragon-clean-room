// A district's hidden climb (`climb` on its card): a way up that no arrow shows, with a view and something to find at its end.
//
// All of it is there already as the district's own things: irons (hooks.ts), holds and boards (its look), the view and the prize (finds.ts). The card only names
// them in their order, so that a test can say whether he gets from each to the next, and so that whoever builds the next one sees what belongs to it.
// Whether he really does it by keys is shown by a walk (tools/walks/climbs.mjs), not by this.
import { M } from '../../metrics';
import type { Hook } from '../hooks';
import type { Finds } from '../finds';

type At = readonly [x: number, y: number, z: number];
/** one piece of the way. `line`: his line takes the iron of that name (`city/12.6_239.35_92.6`: the city's own that stands there, src/zone/city/hooks). `holds`: up by both hands, hatch or ladder, to there. `goes`: on foot, with a leap if need be. `runs`: with a run at the wall, and a leap up it */
export type Step = { line: string } | { holds: At } | { goes: At } | { runs: At };
export interface Climb {
  /** for us */ name: string;
  /** What one can notice from the street without being told: a strip of red cloth, tied where the way goes on. Where it is tied, and which way it looks (degrees, 0 to +z, 90 to +x); it hangs down 2.4 m from there (open/climbs.ts). It is the same all over the city */ sign: { at: At; turn: number };
  /** where he stands when he begins */ from: At; steps: readonly Step[];
  /** the ids in the district's finds.ts */ view: string; prize: string;
}
/** m he may fall from it at most: over 25 it kills (docs/research/v2-for-real/plan/zone.md, "Climbs and falls") */
export const DEEP = 24;
/** m that a run at a wall brings him up at most (Temple Street's walk does 5) */
const RUN = 5.1;
/** m that the view's telescope and the prize keep from where an iron sets him down; the telescope stands so far to his left (src/zone/laid.ts) */
const CLEAR = .8, ASIDE = .85;
const flat = (a: At, b: At): number => Math.hypot(a[0] - b[0], a[2] - b[2]);
/** where he stands after each step; null: there is no such iron */
export const places = (c: Climb, hooks: readonly Hook[]): (At | null)[] => c.steps.map((s) => {
  if ('holds' in s) return s.holds; if ('goes' in s) return s.goes; if ('runs' in s) return s.runs; const h = hooks.find((x) => x.id === s.line); if (!h) return null; const a = h.turn * Math.PI / 180, far = h.in ?? 1.05; return [h.at[0] + Math.sin(a) * far, h.floor, h.at[2] + Math.cos(a) * far];
});
/** what is wrong with it, in words. `high`: m of a step on foot that two leaps still get up */
export function faults(c: Climb, own: { hooks: readonly Hook[]; finds: Finds }, high: number = M.designLedgeDoubleJump): string[] {
  const out: string[] = [], at = places(c, own.hooks); let was = c.from;
  c.steps.forEach((s, i) => {
    const to = at[i]; if (!to) { out.push(`there is no iron ${'line' in s ? s.line : ''}`); return; }
    if ('line' in s) { const ring = own.hooks.find((h) => h.id === s.line)!.at, far = Math.hypot(ring[0] - was[0], ring[1] - was[1] - 1.5, ring[2] - was[2]); if (far > M.grappleRange || far < M.grappleMin) out.push(`the iron ${s.line} is ${far.toFixed(1)} m from where he stands`); }
    if ('goes' in s && to[1] - was[1] > high) out.push(`step ${i + 1} is ${(to[1] - was[1]).toFixed(1)} m high`);
    if ('runs' in s && to[1] - was[1] > RUN) out.push(`the wall at step ${i + 1} is ${(to[1] - was[1]).toFixed(1)} m high`);
    if (to[1] - c.from[1] > DEEP) out.push(`step ${i + 1} is ${(to[1] - c.from[1]).toFixed(1)} m over where he began`); was = to;
  });
  const near = (what: 'view' | 'prize'): void => { const f = (what === 'view' ? own.finds.views : own.finds.hidden).find((x) => x.id === c[what]); if (!f?.on) { out.push(`there is no ${what} ${c[what]}`); return; } const p: At = [f.on.at.x, f.on.at.y, f.on.at.z]; if (!at.some((q) => q && flat(p, q) < 14 && Math.abs(p[1] - q[1]) < 1.5)) out.push(`the ${what} does not lie on the way`);
    /* (an iron with something on its landing is not offered to him: src/zone/open/hooks.ts, `free`) */ const out0 = 'from' in f ? (f.from + f.to) / 2 : null, thing: At = out0 === null ? p : [p[0] + Math.cos(out0) * ASIDE, p[1], p[2] - Math.sin(out0) * ASIDE];
    c.steps.forEach((s, i) => { const q = at[i]; if ('line' in s && q && flat(thing, q) < CLEAR && Math.abs(p[1] - q[1]) < 1.5) out.push(`the ${what} stands where the iron ${s.line} sets him down`); }); }; near('view'); near('prize');
  if (was[1] - c.from[1] < 5) out.push('it goes less than 5 m up'); return out;
}
