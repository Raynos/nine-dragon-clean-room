// Mission 13 in the city (src/one/stories/city/nobody-believes-a-screen.ts), with its beats' real code, each at its own place and turned as it lies there: whoever plays walks out through
// the water, climbs by hook and draws the bolt; whoever falls begins again at his last shelf; nine guards come a few at a time; and he comes down over the landings to Kang's door. The
// city's own ground is told by a few plain boxes here: the walk by keys has the real one. How it looks, this doesn't say.
import { describe, expect, it } from 'vitest';
import type { Beat, Cue, Game, Mark, Mission, Playing } from '../../pages/one/types';
import { type BoxCol, turn } from '../../src/core/physics';
import { block } from '../../src/kit/grey';
import { M } from '../../src/metrics';
import { M13 } from '../../src/one/m13/beats';
import { beam, isItOn, relay, SHOW_MARKS, ten } from '../../src/one/m13/bridge';
import { climb, fall, irons, LEDGES, NINE, type Nine, shaft, WATER } from '../../src/one/m13/falls';
import { HUNT, Hunt, type Prey } from '../../src/one/m13/hunt';
import { type Flight, glide, starts, tenPast } from '../../src/one/m13/valley';
import { CLIMB, CLIMB_MARKS, EDGES, FALL, FALL_MARKS, FRAME_MARKS, LANDS, SHOW_AT, TOP, YARD, YARD_MARKS } from '../../src/one/m13/where';
import { AtDoor, type Doorway } from '../../src/one/m3/where';
import { within } from '../../src/one/m14/where';
import { FRAMED } from '../../src/one/m7/where';
import { solids, story } from '../../src/one/stories/city/nobody-believes-a-screen';
import { type Now, now } from './by-keys';
import { type Bare, open } from './m12-bare';
import { flies, hands13 } from './m13-hands';

const NOBODY = { move: { x: 0, y: 0 }, isHeld: () => false, heldFor: () => 0, consume: () => false };
/** boxes told in a place's metres, in the city */
const lies = (d: Doorway, ...all: BoxCol[]): BoxCol[] => all.map((b) => ({ ...b, ...d.to(b.x, b.y, b.z), rot: turn('y', d.out) }));
/** the game with that much of the city in it, and the place as the story opens it */
async function at(ground: BoxCol[], start: Mark, gone: number, door?: Doorway, marks: Readonly<Record<string, Mark>> = {}): Promise<{ g: Bare; place: Game; tells(b: Beat): Beat }> {
  const box = { min: { x: start.at.x - 60, y: gone, z: start.at.z - 60 }, max: { x: start.at.x + 60, y: start.at.y + 70, z: start.at.z + 60 } };
  const g = await open({ id: 'm13', beats: [], starts: {}, places: { here: { build: async () => ({ ground: { solids: ground, anchors: irons() }, marks: { start }, box, gone }) } } } as unknown as Mission, 'here', 13); if (!door) return { g, place: g as unknown as Game, tells: (b) => b };
  const a = new AtDoor(g as unknown as Game, door, marks); within(a.game, g as unknown as Game); return { g, place: a.game, tells: (b) => a.tells(b) };
}
const begins = async (w: Awaited<ReturnType<typeof at>>, id: string, b: Beat, fresh = true, tries = 0): Promise<Now> => { const n = now(id, w.g, await w.tells(b)({ game: w.place, place: w.place, other: () => null, fresh, tries } as unknown as Cue), tries, w.g.cam); hands13.begins(n); return n; };
/** plays one beat to its end; `also` after each tick */
function plays(n: Now, most: number, also?: () => void): { how: string; t: number } {
  const { g, p } = n; for (; n.t < most; n.t += M.tick) {
    if (p.hands !== 'none') hands13.acts(n); if (p.use?.() && (n.hand as unknown as { consume(a: string): boolean }).consume('interact')) p.use()?.press(); g.fight.tick((p.hands === 'none' ? NOBODY : n.hand) as never, n.look as never); const how = p.tick(M.tick); p.lens?.(M.tick); also?.(); if (g.hero.pos.y < g.gone) throw new Error(`he fell at ${JSON.stringify(g.hero.pos)}`); if (how && how !== 'on') { p.stop(); return { how: String(how), t: +n.t.toFixed(1) }; }
  }
  p.stop(); throw new Error(`still at ${JSON.stringify(g.hero.pos)}, ${g.hero.st}, after ${most} s on his way to ${JSON.stringify((p as { to?: unknown }).to)}`);
}
/** the river's bed, the rock with its trestle left out, the bank's iron rail along its top, and what the story hangs there */
const FALLS = (): BoxCol[] => [...solids('falls'), ...lies(CLIMB, block(-4, 30, 0, TOP, -14, 0), block(-4, 26, TOP, TOP + 1.1, -0.05, 0.05), block(-20, 40, -1, 0, -14, 30, 'floor'))];

describe('out of the First Station', () => {
  it('he walks out through the water', async () => { const w = await at(FALLS(), { at: FALL.to(0, 0.05, 1.6), facing: 0 }, 5, FALL, FALL_MARKS), n = await begins(w, 'fall', fall); expect(plays(n, 20).how).toBe('done'); expect(FALL.from(w.g.hero.pos).z).toBeGreaterThan(WATER.z); });
  it('he climbs beside it by hook and draws the bolt', async () => { const w = await at(FALLS(), { at: CLIMB.to(8, 3, 6.5), facing: 0 }, 5, CLIMB, CLIMB_MARKS), { how, t } = plays(await begins(w, 'climb', climb), 90); console.log(`CLIMB ${t} s`); expect(how).toBe('done'); expect(CLIMB.from(w.g.hero.pos).y).toBeGreaterThan(TOP - 0.5); });
  it('whoever falls begins again at the last shelf he stood on', async () => {
    const w = await at(FALLS(), { at: CLIMB.to(8, 3, 6.5), facing: 0 }, 5, CLIMB, CLIMB_MARKS), n = await begins(w, 'climb', climb), { hero } = w.g, high = CLIMB.at.y + LEDGES[2]!.y; let fell = false, back = 0;
    try { plays(n, 60, () => { if (!fell && hero.grounded && hero.pos.y > high - 0.5) { fell = true; n.think = () => { n.hand.now += M.tick; n.hand.move.y = 0; }; const p = CLIMB.to(11, LEDGES[2]!.y, 9); hero.teleport(p, 0); } else if (fell && hero.grounded && !back) { back = hero.pos.y; throw new Error('back'); } }); } catch (e) { if ((e as Error).message !== 'back') throw e; } n.p.stop(); expect(Math.abs(back - high)).toBeLessThan(0.5);
  });
});
describe('the pit', () => {
  const pit = (): BoxCol[] => [...solids('pit'), ...lies(YARD, block(-9, 9, -1, 0, -10, 9, 'floor'), block(-9, 9, 0, 5, -10.4, -10), block(-9, 9, 0, 5, 9, 9.4), block(-9.4, -9, 0, 5, -10, 9), block(9, 9.4, 0, 5, -10, 9))];
  it('nine wait there, never more than four awake, and an ordinary player can win', async () => {
    const w = await at(pit(), { at: YARD.to(-1, 0.05, 6.8), facing: Math.PI }, 50, YARD, YARD_MARKS); let won = 0, most = 0; const log: string[] = [];
    for (let k = 0; k < 4 && won < 2; k++) { const n = await begins(w, 'shaft', shaft, false, k), { nine } = n.p as unknown as { nine: Nine }; expect(nine.men.length).toBe(9); const { how, t } = plays(n, 150, () => { most = Math.max(most, nine.up.filter((f) => f.awake).length); }); if (how === 'done') won++; log.push(`${how} ${t} s`); w.g.fight.fighter.revive(); }
    console.log(`NINE most awake ${most}: ${log.join('; ')}`); expect(most).toBeLessThanOrEqual(NINE.most); expect(won).toBeGreaterThan(0);
  }, 110_000);
  it('whoever stands still is not struck in the first three and a half seconds', async () => { const w = await at(pit(), { at: YARD.to(-1, 0.05, 6.8), facing: Math.PI }, 50, YARD, YARD_MARKS), n = await begins(w, 'shaft', shaft); let struck = -1; w.g.fight.on((e) => { if (e.type === 'hurt' && struck < 0) struck = n.t; }); for (; n.t < 12 && struck < 0; n.t += M.tick) { w.g.fight.tick(NOBODY as never, n.look as never); n.p.tick(M.tick); } n.p.stop(); expect(struck < 0 || struck > 3.5, `struck after ${struck} s`).toBe(true); });
});
it.each([['relay', relay], ['ten', ten], ['beam', beam], ['is-it-on', isItOn]] as const)('behind the screen %s runs, and leaves no foe behind', async (id, b) => {
  const w = await at(solids('boards'), { at: SHOW_AT.to(-10.5, 0.05, 1.6), facing: 0 }, 300, SHOW_AT, SHOW_MARKS), n = await begins(w, id, b); for (let t = 0; t < 4; t += M.tick) { w.g.fight.tick(NOBODY as never, n.look as never); n.p.tick(M.tick); const eye = n.p.lens?.(M.tick)?.eye; if (eye) expect(Number.isFinite(eye.x + eye.y + eye.z)).toBe(true); }
  expect(SHOW_AT.from(w.g.hero.pos).y).toBeGreaterThan(-0.2); n.p.stop(); expect(w.g.fight.foes).toHaveLength(0);
});

const prey = (o: Partial<Prey>): Prey => ({ pos: { x: 0, y: 50, z: 0 }, vel: { x: 0, y: -3, z: -11 }, grounded: false, under: false, ...o });
/** one shot at somebody who flies: `aside` once the line is drawn */
function shotAt(aside: number, under = false): { hits: number; misses: number; t: number } { const h = new Hunt(), p = prey({}); let t = 0; for (; t < 30 && !h.hits && !h.misses; t += M.tick) { if (h.aim) { p.vel.x = aside; if (under) p.under = true; } h.tick(M.tick, p); p.pos.x += p.vel.x * M.tick; p.pos.y += p.vel.y * M.tick; p.pos.z += p.vel.z * M.tick; } return { hits: h.hits, misses: h.misses, t }; }
describe('the way down', () => {
  /** the crown's deck as it ends there, and a floor at each landing but the arch's, which the story brings */
  const gorge = (): BoxCol[] => [...solids('gorge'), ...solids('frame'), block(-6, 8, 356.3, 357.3, -51, -30, 'floor'), block(-1, 3, 356.3, 357.3, -56, -50.9, 'floor'), block(121, 136, 249, 250, -64, -50, 'floor'), block(107, 123, 210, 211, -18, -8, 'floor'), block(148, 184, 191, 192, 40, 72, 'floor')];
  it('hits whoever flies straight on, and not who turns off the line or goes under a bridge', () => { const on = shotAt(0); expect(on.hits).toBe(1); expect(on.t).toBeGreaterThan(HUNT.calm); expect(shotAt(6).misses).toBe(1); expect(shotAt(0, true).misses).toBe(1); });
  it('a runner on foot is not caught by the light', () => { const h = new Hunt(), p = prey({ grounded: true, vel: { x: 0, y: 0, z: -6 } }); for (let t = 0; t < 12; t += M.tick) { h.tick(M.tick, p); p.pos.z -= 6 * M.tick; } expect(h.hits + h.misses).toBe(0); });
  it.each([true, false])('he comes down over the landings to the door frame (turning off the line: %s)', { timeout: 60_000 }, async (turns) => {
    const w = await at(gorge(), starts(0), 180), came: number[] = [], n = await begins(w, 'glide', glide(w.g as unknown as Game, async (p) => { came.push(p.y); })), p = n.p as unknown as Flight; n.think = flies(n, turns); const { how, t } = plays(n, 170); console.log(`GLIDE turning ${turns}: ${t} s, again ${p.again}, hit ${p.hunt.hits}, missed ${p.hunt.misses}`);
    expect(how).toBe('done'); expect(p.again).toBeLessThan(2); for (const l of LANDS.slice(1)) expect(came).toContain(l.y); if (turns) expect(p.hunt.hits).toBeLessThan(3);
  });
  it('ten past nine: the two of them speak, and he is still by the frame', async () => { const w = await at(gorge(), { at: FRAMED.to(0.2, 0.05, 25.8), facing: 0 }, 180, FRAMED, FRAME_MARKS), said: string[] = []; (w.g as { says: unknown }).says = (id: string) => { said.push(id); return () => {}; }; const n = await begins(w, 'ten-past', tenPast); expect(plays(n, 30).how).toBe('done'); expect(said).toEqual(['m13/ten-past.do', 'm13/ten-past.never']); });
  it('each edge lies on the landing before it', () => { EDGES.forEach((e, i) => { const l = LANDS[i]!; expect(Math.hypot(e.x - l.x, e.z - l.z)).toBeLessThan(l.r + 1); expect(e.y).toBe(l.y); }); });
});
it('it is shut until the missions before it are in the city, and every step of its quest has a beat', () => { expect(story.untried).toBe(true); const steps = M13.flatMap((b) => ('step' in b ? [b.step] : [])); expect(steps).toEqual(['front', 'guards', 'tea', 'ask', 'window', 'fong', 'clinics']); expect(Object.keys(story.acts ?? {})).toEqual(steps); });
