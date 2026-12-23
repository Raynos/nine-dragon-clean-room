// Mission 17 in one go, from the ledge in the cloud to the last lawn, on the page's own runner and with every beat's real code. Whoever plays (m17-hands.ts) has the
// buttons only; no beat is skipped. Talks last half a second here, and how it looks this doesn't say. (FROM=ho begins at that beat.)
import { expect, it } from 'vitest';
import type { Beat, Cue } from '../../pages/one/types';
import { M } from '../../src/metrics';
import { mission } from '../../src/one/m17';
import { M17 } from '../../src/one/m17/beats';
import { Run } from '../../src/one/run';
import { City, Visit } from '../../src/zone/visit';
import { now, type Now } from './by-keys';
import { type Bare, open } from './m12-bare';
import { hands17, type Of17 } from './m17-hands';

const NOBODY = { move: { x: 0, y: 0 }, isHeld: () => false, heldFor: () => 0, consume: () => false };
it('goes from the cloud to the last lawn in one go', { timeout: 170_000 }, async () => {
  const visit = new Visit(new City(null), null), order: string[] = [], took: Record<string, number> = {}, said: string[] = [], lost: string[] = [], from = process.env.FROM; let on: Now | null = null;
  const starts = Object.fromEntries(M17.map((b) => [b.id, async (c: { place: Bare; tries: number }) => { const g = c.place, p = await (mission.starts[b.id] as Beat)({ ...c, game: g } as unknown as Cue), n = now(b.id, g, p, c.tries, g.cam); if (order.at(-1) !== b.id) order.push(b.id); else lost.push(b.id); hands17.begins(n); g.hand = n.hand; on = n; return p; }]));
  const run = new Run('m17', M17, { visit, starts: starts as never, places: Object.fromEntries(Object.keys(mission.places).map((id) => { let made: Promise<Bare> | null = null; return [id, () => (made ??= open(mission, id, 17).then((g) => { (g as { says: unknown }).says = (line: string) => { said.push(line); return () => {}; }; return g; })) as never]; })) }); run.on((e) => { if (e.type === 'broken') throw e.error; }); run.begin(from);
  for (let k = 0; k < 60 * 900 && !run.over; k++) {
    if (run.phase !== 'on') { await new Promise((r) => setTimeout(r)); run.tick(M.tick); continue; }
    const n = on! as Now, { g, p } = n, h = g.hero.pos; n.t += M.tick; took[n.id] = +n.t.toFixed(1); hands17.acts(n); const use = p.use?.(); if (use && n.hand.consume('interact')) use.press();
    g.fight.tick(p.hands === 'none' ? (NOBODY as never) : n.hand, n.look as never); for (const e of [...g.extras]) e.tick?.(M.tick); p.lens?.(M.tick); void p.prompt; void p.count; run.tick(M.tick);
    const at = `${h.x.toFixed(1)}, ${h.y.toFixed(1)}, ${h.z.toFixed(1)}`; if (h.y < g.gone) throw new Error(`${n.id}: he fell at ${at}`); if (n.t > 200) throw new Error(`${n.id}: still at ${at}, on his way to ${JSON.stringify((p as Of17).to)}`);
  }
  console.log(`THROUGH17 ${JSON.stringify(took)} begun again: ${lost.join(' ') || 'nothing'}; said ${said.length}: ${[...new Set(said)].join(' ')}`); expect(run.over).toBe(true); if (from) return; expect(order).toEqual(M17.map((b) => b.id)); expect(visit.quests.done('m17')).toBe(true);
});
