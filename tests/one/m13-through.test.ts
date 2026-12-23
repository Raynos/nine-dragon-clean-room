// Mission 13 in one go, from the bronze doors to the way to the clinics, on the page's own runner and with every beat's real code. Whoever plays has the buttons
// only; no beat is skipped. Talks last half a second here, and how it looks this doesn't say.
import { expect, it } from 'vitest';
import type { Beat, Cue, Playing } from '../../pages/one/types';
import { Bot, type Hand } from '../../src/combat/bot';
import type { Vec } from '../../src/core/hook';
import { M } from '../../src/metrics';
import { mission } from '../../src/one/m13';
import { M13 } from '../../src/one/m13/beats';
import type { Nine } from '../../src/one/m13/falls';
import { Run } from '../../src/one/run';
import { City, Visit } from '../../src/zone/visit';
import { type Bare, open } from './m12-bare';
import { climber, flier, round, walk, type Way } from './m13-player';

const NOBODY = { move: { x: 0, y: 0 }, isHeld: () => false, heldFor: () => 0, consume: () => false };
type Plays = { think(t: number): void; hand: Hand; look: unknown };
it('goes from the bronze doors to the clinics in one go', { timeout: 170_000 }, async () => {
  const visit = new Visit(new City(null), null), order: string[] = [], took: Record<string, number> = {}, said: string[] = [], lost: string[] = []; let on: { id: string; g: Bare; p: Playing; t: number; pressed: number; play: Plays | null } | null = null;
  const starts = Object.fromEntries(M13.map((b) => [b.id, async (c: { place: Bare; tries: number }) => {
    const g = c.place, p = await (mission.starts[b.id] as Beat)({ ...c, game: g } as unknown as Cue); if (order.at(-1) !== b.id) order.push(b.id); else lost.push(b.id); let play: Plays | null = null;
    if (b.id === 'climb') play = { think: climber(g, p), hand: g.hand, look: g.cam }; if (b.id === 'glide') play = { think: flier(g, p as Way, true), hand: g.hand, look: g.cam };
    if (b.id === 'shaft' || b.id === 'beam') { const bot = new Bot(g.fight, undefined, `${b.id} ${c.tries}`, { hook: false }) as unknown as Plays & { think(): void }, nine = (p as { nine?: Nine }).nine; play = { hand: bot.hand, look: bot.look, think(t) { const wall = nine && nine.up.length === 1 && nine.up[0] === nine.men[8] ? nine.up[0] : null; if (wall) { round(g, wall, bot.hand, t); play!.look = g.cam; } else bot.think(); } }; }
    on = { id: b.id, g, p, t: 0, pressed: -9, play }; return p;
  }]));
  const run = new Run('m13', M13, { visit, starts: starts as never, places: Object.fromEntries(Object.keys(mission.places).map((id) => { let made: Promise<Bare> | null = null; return [id, () => (made ??= open(mission, id, 13).then((g) => { (g as { says: unknown }).says = (line: string) => { said.push(line); return () => {}; }; return g; })) as never]; })) }); run.on((e) => { if (e.type === 'broken') throw e.error; }); run.begin();
  for (let k = 0; k < 60 * 900 && !run.over; k++) {
    if (run.phase !== 'on') { await new Promise((r) => setTimeout(r)); run.tick(M.tick); continue; }
    const now = on!, { g, p, play } = now, { hero } = g; now.t += M.tick; took[now.id] = +now.t.toFixed(1); const free = (p.hands ?? 'all') !== 'none', hand = play?.hand ?? g.hand, to = (p as { to?: Vec | null }).to, use = p.use?.();
    if (!play || play.hand === g.hand) { hand.now += M.tick; hand.move.x = hand.move.y = 0; } if (free) { if (play) play.think(now.t); else if (use && now.t - now.pressed > 0.6) { now.pressed = now.t; use.press(); } else if (to) walk(g, to.x, to.z); }
    g.fight.tick(free ? hand : (NOBODY as never), (play?.look ?? g.cam) as never); for (const e of [...g.extras]) e.tick?.(M.tick); p.lens?.(M.tick); p.body?.(M.tick); run.tick(M.tick);
    if (hero.pos.y < g.gone) throw new Error(`${now.id}: he fell at ${hero.pos.x.toFixed(1)}, ${hero.pos.y.toFixed(1)}, ${hero.pos.z.toFixed(1)}`); if (now.t > 220) throw new Error(`${now.id}: still at ${hero.pos.x.toFixed(1)}, ${hero.pos.y.toFixed(1)}, ${hero.pos.z.toFixed(1)}, on his way to ${JSON.stringify(to)}`);
  }
  console.log(`THROUGH13 ${JSON.stringify(took)} begun again: ${lost.join(' ') || 'nothing'}; said ${said.length}: ${[...new Set(said)].join(' ')}`); expect(run.over).toBe(true); expect(order).toEqual(M13.map((b) => b.id)); expect(visit.quests.done('m13')).toBe(true);
});
