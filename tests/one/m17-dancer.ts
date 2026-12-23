// Somebody who dances with Miss Kwan by the keys: for her own test (m17-kwan.test.ts) and for the run through the whole mission. No test is in here.
import { Rng } from '../../src/core/rng';
import type { Dance, Steps, Strike } from '../../src/one/m17/kwan';

export interface Dancer { /** of her strikes he answers */ heeds: number; /** how far off the beat he is, one way or the other (s) */ off: number; /** of the hands she offers, how often he takes the right one */ takes: number; /** how often he tries a blow of his own, a bar */ hits: number; /** of the couples in his way, how many he brushes, a bar */ brushes: number; /** presses the parry all the time, so often (s) */ mash?: number }
export const DANCERS = {
  knows: { heeds: 0.98, off: 0.09, takes: 1, hits: 0.3, brushes: 0 },
  fresh: { heeds: 0.9, off: 0.2, takes: 0.75, hits: 0.2, brushes: 0.03 },
  clumsy: { heeds: 0.75, off: 0.27, takes: 0.5, hits: 0.2, brushes: 0.06 },
  mash: { heeds: 0, off: 0, takes: 0.5, hits: 0, brushes: 0, mash: 0.25 },
  still: { heeds: 0, off: 0, takes: 0, hits: 0, brushes: 0 },
} satisfies Record<string, Dancer>;
/** what he presses, tick by tick */
export function dancer(d: Dance, o: Dancer, seed: number): (dt: number) => Steps {
  const rng = new Rng(seed), due = new Map<Strike, number | null>(); let t = 0, last = 0, bar = -1, light = -1, brush = -1, offered: number | null = null, x = 0, note = -1;
  const near = (): number => (rng.next() + rng.next() - 1) * o.off * 2;
  return (dt) => {
    t += dt; const h: Steps = { parry: false, light: false, x: 0, brushed: false };
    if (o.mash && t - last >= o.mash) { last = t; h.parry = true; }
    const s = d.strike; if (s && !due.has(s)) due.set(s, rng.next() < o.heeds ? t + (s.at - d.at) * d.beat + near() : null);
    const at = s ? due.get(s) : null; if (s && !s.answer && typeof at === 'number' && t >= at) { h.parry = true; due.set(s, null); }
    if (d.bar !== bar) { bar = d.bar; light = d.part === 'hold' && rng.next() < o.hits ? t + (1 - d.inBar) * d.beat + near() : -1; brush = rng.next() < o.brushes ? t + 0.5 : -1; }
    if (light >= 0 && t >= light) { h.light = true; light = -1; } if (brush >= 0 && t >= brush && t < brush + 0.3) h.brushed = true;
    if (d.offers !== offered) { offered = d.offers; if (offered !== null) x = rng.next() < o.takes ? offered : o.takes === 0 ? 0 : -offered; } if (d.offers !== null) h.x = x;
    if (d.part === 'note') { if (note < 0) note = t + 2 * d.beat + near(); if (t >= note && o.heeds > 0) { h.light = true; note = -1; } }
    return h;
  };
}
