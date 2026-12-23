// Mission 17 in one go, from the ledge in the cloud to the last lawn, on the page's own runner and with every beat's real code. Whoever plays has the buttons only;
// no beat is skipped. Talks last half a second here, and how it looks this doesn't say. (FROM=ho begins at that beat.)
import { expect, it } from 'vitest';
import type { Beat, Cue, Playing } from '../../pages/one/types';
import type { Vec } from '../../src/core/hook';
import { Rng } from '../../src/core/rng';
import { M } from '../../src/metrics';
import { mission } from '../../src/one/m17';
import { M17 } from '../../src/one/m17/beats';
import type { Dance } from '../../src/one/m17/kwan';
import { hidden, LINES, lineAt, CLOUD } from '../../src/one/m17/ledge';
import type { MokFight } from '../../src/one/m17/mok';
import type { Rank } from '../../src/one/m17/rank';
import { Run } from '../../src/one/run';
import { City, Visit } from '../../src/zone/visit';
import { type Bare, open } from './m12-bare';
import { walk } from './m13-player';
import { dancer, DANCERS } from './m17-dancer';
import { swordsman, WHO } from './m17-swordsman';

const NOBODY = { move: { x: 0, y: 0 }, isHeld: () => false, heldFor: () => 0, consume: () => false };
type P = Playing & { dance?: Dance; rank?: Rank; mok?: MokFight; to?: Vec | null };
it('goes from the cloud to the last lawn in one go', { timeout: 170_000 }, async () => {
  const visit = new Visit(new City(null), null), order: string[] = [], took: Record<string, number> = {}, said: string[] = [], lost: string[] = []; let on: { id: string; g: Bare; p: P; t: number; pressed: number; play: ((t: number) => void) | null; look: unknown } | null = null;
  const plays = (id: string, g: Bare, p: P, tries: number): { play: ((t: number) => void) | null; look: unknown } => {
    const { hand } = g, press = (b: 'parry' | 'attack'): void => { hand.press(b); hand.release(b); };
    if (p.dance) { const does = dancer(p.dance, DANCERS.knows, 40 + tries); return { look: g.cam, play() { const s = does(M.tick); if (s.parry) press('parry'); if (s.light) press('attack'); hand.move.x = s.x; } }; }
    if (p.mok) { const look = { yaw: 0, pitch: 0 }, now = { t: 0 }, b = { rng: new Rng(9 + tries), w: p.mok, hand, hero: g.hero, look, fight: g.fight, get t() { return now.t; } }, does = swordsman(b as never, WHO.knows); return { look, play(t) { now.t = t; does(); } }; }
    if (p.rank) { let down = -1; const r = p.rank; return { look: g.cam, play(t) { const a = r.foe.act, h = g.hero.pos, f = r.foe.pos; g.cam.yaw = Math.atan2(h.x - f.x, h.z - f.z); if (r.state === 'over') { if (p.to) walk(g, p.to.x, p.to.z); return; } if (a && !a.hit && down < 0 && a.tell.strikeAt - g.fight.time < 0.12) { hand.press('parry'); down = t; } if (down >= 0 && t - down > 0.7) { hand.release('parry'); down = -1; } } }; }
    if (id === 'cloud') return { look: g.cam, play() { const z = g.hero.pos.z, use = p.use?.(); if (use) { use.press(); return; } const ahead = LINES.all.findIndex((l) => z > l.z[1] - 1 && z < l.z[0] + 1.6), x = -1.25; if (ahead >= 0) { const at = lineAt(ahead, CLOUD.t), later = lineAt(ahead, CLOUD.t + 0.4); if (Math.abs(at - z) < 1.6 && at < z + 0.3 && hidden({ ...g.hero.pos, x: -1.2 })) { walk(g, x, z); return; } if (at < z && z - at < 1.8 && later > at) { walk(g, x, z + 2); return; } } walk(g, x, z - 3); } };
    return { play: null, look: g.cam };
  };
  const starts = Object.fromEntries(M17.map((b) => [b.id, async (c: { place: Bare; tries: number }) => { const g = c.place, p = (await (mission.starts[b.id] as Beat)({ ...c, game: g } as unknown as Cue)) as P; if (order.at(-1) !== b.id) order.push(b.id); else lost.push(b.id); on = { id: b.id, g, p, t: 0, pressed: -9, ...plays(b.id, g, p, c.tries) }; return p; }]));
  const run = new Run('m17', M17, { visit, starts: starts as never, places: Object.fromEntries(Object.keys(mission.places).map((id) => { let made: Promise<Bare> | null = null; return [id, () => (made ??= open(mission, id, 17).then((g) => { (g as { says: unknown }).says = (line: string) => { said.push(line); return () => {}; }; return g; })) as never]; })) }); run.on((e) => { if (e.type === 'broken') throw e.error; }); const from = process.env.FROM; run.begin(from);
  for (let k = 0; k < 60 * 900 && !run.over; k++) {
    if (run.phase !== 'on') { await new Promise((r) => setTimeout(r)); run.tick(M.tick); continue; }
    const now = on!, { g, p, play } = now, { hero, hand } = g; now.t += M.tick; took[now.id] = +now.t.toFixed(1); const free = (p.hands ?? 'all') !== 'none', to = p.to, use = p.use?.();
    hand.now += M.tick; hand.move.x = hand.move.y = 0; if (play) play(now.t); else if (free) { if (use && now.t - now.pressed > 0.6) { now.pressed = now.t; use.press(); } else if (to) walk(g, to.x, to.z); }
    g.fight.tick(free ? hand : (NOBODY as never), now.look as never); for (const e of [...g.extras]) e.tick?.(M.tick); p.lens?.(M.tick); void p.prompt; void p.count; run.tick(M.tick);
    if (hero.pos.y < g.gone) throw new Error(`${now.id}: he fell at ${hero.pos.x.toFixed(1)}, ${hero.pos.y.toFixed(1)}, ${hero.pos.z.toFixed(1)}`); if (now.t > 200) throw new Error(`${now.id}: still at ${hero.pos.x.toFixed(1)}, ${hero.pos.y.toFixed(1)}, ${hero.pos.z.toFixed(1)}, on his way to ${JSON.stringify(to)}`);
  }
  console.log(`THROUGH17 ${JSON.stringify(took)} begun again: ${lost.join(' ') || 'nothing'}; said ${said.length}: ${[...new Set(said)].join(' ')}`); expect(run.over).toBe(true); if (from) return; expect(order).toEqual(M17.map((b) => b.id)); expect(visit.quests.done('m17')).toBe(true);
});
