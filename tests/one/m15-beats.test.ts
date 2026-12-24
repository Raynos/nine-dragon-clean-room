// The fifteenth mission's beats on their own real places, without a picture: each one begins, can be played to its end, and leaves nothing behind.
import { expect, it } from 'vitest';
import type { Beat, Cue, Playing } from '../../pages/one/types';
import { M } from '../../src/metrics';
import { PALACE } from '../../src/one/m15/palace';
import { WAY } from '../../src/one/m15/path';
import { ALONG, ANCHOR, nextAlong, UNDER } from '../../src/one/m15/under';
import { BOARDS } from '../../src/districts/hanging-village/below';
import { type SzeFight, SZE } from '../../src/one/m15/sze';
import { type Bare, open } from './m12-bare';
import { mission } from './m15-places';

const begin = async (id: string, place: string, tries = 0, g?: Bare): Promise<{ g: Bare; p: Playing }> => { g ??= await open(mission, place, 15); return { g, p: await (mission.starts[id] as Beat)({ game: g, place: g, fresh: !tries, tries } as unknown as Cue) }; };
/** plays on until it is over or `secs` are; `does` is what he does in every tick */
const plays = (g: Bare, p: Playing, secs: number, does: (t: number) => void): string => { let is = 'on'; for (let t = 0; t < secs && is === 'on'; t += M.tick) { g.hand.now += M.tick; g.hand.move.x = g.hand.move.y = 0; does(t); g.fight.shield = (p.hands ?? 'all') !== 'all'; g.fight.tick((p.hands === 'none' ? { move: { x: 0, y: 0 }, isHeld: () => false, heldFor: () => 0, consume: () => false } : g.hand) as never, g.cam as never); for (const e of [...g.extras]) e.tick?.(M.tick); p.lens?.(M.tick); is = p.tick(M.tick); } return is; };
const walks = (g: Bare, x: number, z: number): void => { const h = g.hero.pos; g.cam.yaw = Math.atan2(h.x - x, h.z - z); g.hand.move.y = 1; };

it('has a start and a place for every beat', () => { for (const b of mission.beats) { expect(mission.starts[b.id]).toBeTypeOf('function'); expect(mission.places[b.place]).toBeDefined(); } });
it('path: he walks up to her on firm boards, and she speaks', async () => { const { g, p } = await begin('path', 'path'); expect(plays(g, p, 20, () => walks(g, 0.75, 0))).toBe('done'); expect(g.hero.pos.z).toBeGreaterThan(WAY.sits + 1); expect(g.hero.pos.y).toBeGreaterThan(-0.1); p.stop(); });
it('sze: a plank that went is there again at the next try, and her fight ends when both hang there, and hands them on to the talk as they are', async () => {
  const g = await open(mission, 'path', 15), { phys } = g.fight, solids = phys.counts.solids, { p } = await begin('sze', 'path', 0, g), w = (p as unknown as { sze: SzeFight }).sze; g.fight.fighter.hp = 1e6; w.planks.forEach((_, n) => { if (n > 11) w.planks[n] = 'loose'; });
  plays(g, p, 4, () => { g.hero.teleport({ x: 0.7, y: 0.02, z: 5.5 }, Math.PI); }); expect(w.planks[13]).toBe('gone'); expect(phys.counts.solids).toBeLessThan(solids + 1); p.stop(); expect(phys.counts.solids).toBe(solids);
  const next = (await begin('sze', 'path', 1, g)).p, f = (next as unknown as { sze: SzeFight }).sze; f.part = 3; f.hauls = 1; f.rope.comes = true; expect(plays(g, next, 1.5 + SZE.hangs * 3 + 4, () => { if (!f.rope.has) { g.cam.yaw = -Math.PI / 2; g.hand.move.y = 1; } })).toBe('done'); expect(f.rope.over).toBe(true); next.stop(); expect(g.hero.tied).not.toBeNull(); const talk = (await begin('rope', 'path', 0, g)).p; expect((talk as unknown as { sze: SzeFight }).sze).toBe(f); expect(plays(g, talk, 9, () => { /* he hangs there */ })).toBe('done'); talk.stop(); expect(g.hero.tied).toBeNull();
});
it('rope: whoever comes back to the talk hangs beside her at once, and has not to beat her again', async () => {
  const { g, p } = await begin('rope', 'path'), f = (p as unknown as { sze: SzeFight }).sze; let hung = 0; expect(plays(g, p, 12, (t) => { if (!hung && f.state === 'won') hung = t; })).toBe('done'); expect(hung).toBeGreaterThan(0); expect(hung).toBeLessThan(4); expect(f.rope.has && f.rope.over).toBe(true); expect(Math.hypot(f.foe.pos.x - g.hero.pos.x, f.foe.pos.z - g.hero.pos.z), 'm between them').toBeGreaterThan(1.2); expect(Math.cos(f.foe.facing - g.hero.facing), 'each looks at the other').toBeLessThan(-0.6); p.stop(); expect(g.hero.tied).toBeNull(); expect(g.fight.foes).toHaveLength(0);
});
it('square: they make room for him, and the boy brings the card to where he stands', async () => { const { g, p } = await begin('square', 'square'); expect(plays(g, p, 20, () => walks(g, 0, g.hero.pos.z > 1 ? 0 : g.hero.pos.z - 0.01))).toBe('done'); p.stop(); });
it('under: along the boards from one end to the other, and whoever falls off them begins them again', async () => {
  const { g, p } = await begin('under', 'under'); plays(g, p, 3, () => walks(g, UNDER.to.x, UNDER.to.z)); g.hero.teleport({ ...g.hero.pos, y: UNDER.gone - 1 }, 0); plays(g, p, 0.1, () => { /* he falls */ }); expect(Math.hypot(g.hero.pos.x - UNDER.from.x, g.hero.pos.z - UNDER.from.z)).toBeLessThan(1);
  expect(plays(g, p, 40, () => walks(g, UNDER.to.x, UNDER.to.z + 1))).toBe('done'); p.stop();
});
it('under: whoever follows the mark stays on the boards, also with a thumb that is 8 degrees off', () => {
  // (the ends of the struts over them, at the height of his chest, as the built city has them, and half of him)
  const struts = [[-174.02, -113.52], [-174.23, -111.75], [-174.4, -106.96], [-174.71, -105.42], [-174.86, -102.22], [-175.36, -99.9]].map(([x, z]) => [x! + 0.3, z! - 0.47, z! + 0.47] as const), hits = (x: number, z: number): boolean => struts.some(([to, a, b]) => x < to && z > a && z < b);
  const on = (x: number, z: number): boolean => !hits(x, z) && BOARDS.some((b) => z >= b.from && z <= b.to && x <= b.front - 0.1 && x >= b.front - b.deep + 0.1);
  for (const off of [-0.14, 0, 0.14]) { let { x, z } = UNDER.from as { x: number; z: number }, k = 0, t = 0; const y = UNDER.to.y, off_: string[] = [];
    for (; z < UNDER.to.z && t < 900; t++) { const p = ALONG[(k = nextAlong(k, { x, y, z }))] ?? UNDER.to, way = Math.atan2(p.x - x, p.z + (p === UNDER.to ? 0.6 : 0) - z) + off; x += (Math.sin(way) * 6) / 60; z += (Math.cos(way) * 6) / 60; if (!on(x, z)) off_.push(`${x.toFixed(2)} ${z.toFixed(2)}`); }
    expect(off_, `${off}`).toEqual([]); expect(z).toBeGreaterThan(UNDER.to.z); }
});
it('anchor: he catches the tail, winds, and the ratchet keeps what he has won; too slow, and it is over the lip', async () => {
  const { g, p } = await begin('anchor', 'anchor'), q = p as Playing & { wound(): number; tail(): { x: number; z: number } }; let let_go = 0, kept = 0;
  expect(plays(g, p, 60, (t) => { const o = p.prompt; if (o?.press === 'walk') walks(g, q.tail().x, q.tail().z); else if (o?.press === 'interact' && !o.hold) g.hand.tap('interact'); else if (o?.hold) { if (q.wound() > 2 && let_go < 60) { g.hand.release('interact'); if (!let_go++) kept = q.wound(); expect(q.wound()).toBe(kept); } else g.hand.press('interact'); } void t; })).toBe('done'); expect(let_go).toBe(60); expect(q.wound()).toBe(ANCHOR.turns); p.stop();
  const slow = (await begin('anchor', 'anchor', 1, g)).p; expect(plays(g, slow, 40, () => { /* he stands there */ })).toBe('lost'); slow.stop();
});
const taps = (g: Bare, p: Playing): void => { const o = p.prompt; if (o?.press === 'interact' && !o.hold) g.hand.tap('interact'); };
it('supper: three clicks at the door, and a free way to the seat by the window', async () => { const { g, p } = await begin('supper', 'palace'); let clicks = 0; g.click = (() => ++clicks) as never; expect(plays(g, p, 40, () => { taps(g, p); const h = g.hero.pos; walks(g, h.z > -7 ? 1.8 : PALACE.seat.x, h.z > -7 ? -7.6 : PALACE.seat.z); })).toBe('done'); expect(clicks).toBe(3); p.stop(); });
it('table: whoever looks at the eight for a second has seen them, and whoever only eats has not; she speaks after three bites', async () => {
  const { g, p } = await begin('table', 'palace'), marks: string[] = []; g.mark = ((n: string, o: string) => { marks.push(`${n} ${o}`); return true; }) as never; const h = PALACE.seat, e = PALACE.eight; g.cam.yaw = Math.atan2(h.x - e.x, h.z - e.z); expect(plays(g, p, 30, () => taps(g, p))).toBe('done'); expect(marks).toEqual(['eight seen']); p.stop();
  const q = (await begin('table', 'palace', 0, g)).p; g.cam.yaw = 0; expect(plays(g, q, 30, () => taps(g, q))).toBe('done'); expect(marks).toEqual(['eight seen', 'eight unseen']); q.stop(); expect(g.hero.rooted).toBe(false);
});
it('chopsticks: four bites without a clock, and it starts only when he lays them down', async () => { const { g, p } = await begin('chopsticks', 'palace'); let n = 0; expect(plays(g, p, 20, () => { /* he waits */ })).toBe('on'); expect(plays(g, p, 40, () => { if (p.prompt && g.hand.now % 0.5 < 0.02) { n++; g.hand.tap('interact'); } })).toBe('done'); expect(n).toBe(5); p.stop(); });
it('kitchen and ledge: through the kitchens, and along the ledge off its end, with six behind him', async () => {
  const { g, p } = await begin('kitchen', 'palace'), { hatch, kitchen, ledge } = PALACE; expect(plays(g, p, 40, () => walks(g, hatch.x, g.hero.pos.z - 2))).toBe('done'); p.stop(); expect(g.hero.pos.z).toBeLessThan(kitchen.far); expect(g.fight.foes).toHaveLength(0);
  const { g: l, p: q } = await begin('ledge', 'ledge'), marks: string[] = []; l.mark = ((n: string, o: string) => { marks.push(`${n} ${o}`); return true; }) as never;
  expect(plays(l, q, 40, () => { const { z } = l.hero.pos; walks(l, ledge.x1 - 0.6, z - 2); if (z < ledge.end + 1.2 && l.hero.grounded) l.hand.tap('jump'); })).toBe('done'); expect(marks, 'he has not taken it').toEqual(['card left']); q.stop(); expect(l.fight.foes).toHaveLength(0);
});
it('ledge: off its end it is over wherever he lands, on the rock beyond it too, and beside it he is set back', async () => {
  // (24 December 2026: he came down on the cliff 13 m past the end and 0.6 m under it, and nothing went on)
  for (const [x, y, z, how] of [[-8.3, -0.6, PALACE.ledge.end - 13.6, 'done'], [-8.3, 1.4, PALACE.ledge.end - 2.6, 'done'], [-8.3, 0.05, PALACE.ledge.end - 0.3, 'on'], [-6.5, -2, PALACE.ledge.end + 20, 'on']] as const) {
    const { g, p } = await begin('ledge', 'ledge'), { pos } = g.hero; Object.assign(pos, { x, y, z }); g.hero.grounded = true; expect(p.tick(1 / 60), `${y} ${z}`).toBe(how); if (y === -2) expect(g.hero.pos.y).toBeGreaterThan(-0.5); p.stop();
  }
});
it('count: one click, and it is over', async () => { const { g, p } = await begin('count', 'rail'); let out = 0; g.click = ((l: string) => (l === 'out' ? ++out : 0)) as never; expect(plays(g, p, 20, () => taps(g, p))).toBe('done'); expect(out).toBe(1); p.stop(); });
