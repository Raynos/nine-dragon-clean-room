// Films fights through the camera and counts what could be seen: an open floor, a lane 1.5 m wide, and attackers above.
import { expect } from 'vitest';
import { ORDINARY } from '../../src/combat/bot';
import { Framing } from '../../src/combat/framing';
import type { Fight } from '../../src/combat/fight';
import type { Foe } from '../../src/foes/foe';
import type { KindId } from '../../src/foes/data';
import { box } from '../bot';
import { arenaRing, ring, type Ring } from './ring';
import { heroCover, inSolid, seen } from './seen';

export const SCREENS = [['402x874', 402 / 874, 30], ['874x402', 874 / 402, 30], ['1440x900', 1440 / 900, 60]] as const;
/** mostly visible: this share of the body */
const MOSTLY = 0.6;
/** the hero is too big in the picture: over this share of it */
export const BIG = 0.2;
/** an attacker this near is the fight in hand */
const NEAR = 5;
export interface Film { frames: number; mostly: number; near: number; nearMostly: number; solid: number; all: number; big: number; ghost: number }

/** whoever's blow comes next */
function attacker(f: Fight): Foe | null {
  let best: Foe | null = null, at = Infinity;
  for (const t of f.director.tells) if (!t.done && t.foe.alive && t.strikeAt < at && Math.hypot(t.foe.pos.x - f.hero.pos.x, t.foe.pos.z - f.hero.pos.z) < 14) { at = t.strikeAt; best = t.foe; }
  return best;
}
const PLACES: Record<string, (seed: number) => Promise<Ring>> = {
  open: async (seed) => { const r = await ring({ level: 3, seed }); r.face((['cleaver_boy', 'cleaver_boy', 'toll_shooter'] as KindId[]), 7); r.play(ORDINARY, seed, { ranged: false, hook: false, heavy: true }); return r; },
  elite: async (seed) => { const r = await ring({ level: 3, seed }); r.face(['red_pole'], 7); r.play(ORDINARY, seed, { ranged: false, hook: false, heavy: true }); return r; },
  lane: async (seed) => {
    const r = await ring({ level: 3, seed, boxes: [box(-0.95, 53, 0, 0.2, 3, 14), box(0.95, 53, 0, 0.2, 3, 14)] });
    for (const [k, z] of [['cleaver_boy', -7], ['cleaver_boy', 9], ['painted_knife', -11], ['visor_blade', 12]] as const) r.fight.spawn(k, 3, { x: 0, y: 50, z }).wake();
    r.play(ORDINARY, seed, { ranged: false, hook: false, heavy: true });
    return r;
  },
  // a strip 3.2 m deep along a wall at the hero's back, foes opposite: nobody can fight their way out of it
  wall: async (seed) => {
    const r = await ring({ level: 3, seed, boxes: [box(0, 53, 0.8, 8, 3, 0.2), box(0, 50.6, -2.8, 8, 0.6, 0.2), box(-8, 53, -1, 0.2, 3, 2), box(8, 53, -1, 0.2, 3, 2)] });
    for (const [k, x, z] of [['cleaver_boy', -2.5, -1.8], ['visor_blade', 2.5, -1.8], ['cleaver_boy', 5, -1]] as const) r.fight.spawn(k, 3, { x, y: 50, z }).wake();
    r.play(ORDINARY, seed, { ranged: false, hook: false, heavy: true });
    return r;
  },
  above: async (seed) => {
    const r = await arenaRing(3, { seed, at: { x: seed % 2 ? -21 : 20.5, y: 20.03, z: seed % 2 ? -10 : -8 } });
    const b = r.play(ORDINARY, seed, { ranged: false, hook: false, heavy: true });
    b.goal = seed % 2 ? { x: -23, y: 20, z: -18 } : { x: 20.5, y: 20, z: -17 };
    return r;
  },
};
export const PLACE_IDS = Object.keys(PLACES);

/** `framed`: with the fight's own framing, or the plain camera */
export async function film(place: string, aspect: number, fps: number, seeds: readonly number[], framed: boolean): Promise<Film> {
  const out: Film = { frames: 0, mostly: 0, near: 0, nearMostly: 0, solid: 0, all: 0, big: 0, ghost: 0 };
  for (const seed of seeds) {
    const r = await PLACES[place](seed);
    let framing: Framing | null = null;
    r.film(aspect, fps, (cam) => {
      out.all++;
      if (inSolid(cam, r.fight.phys, r.hero.pos)) out.solid++;
      const f = attacker(r.fight);
      if (!f) return;
      out.frames++;
      if (!cam.heroShown) out.ghost++;
      else if (heroCover(cam, aspect, r.hero.pos) > BIG) out.big++;
      const close = Math.hypot(f.pos.x - r.hero.pos.x, f.pos.y - r.hero.pos.y, f.pos.z - r.hero.pos.z) < NEAR;
      if (close) out.near++;
      if (seen(cam, r.fight.phys, aspect, r.hero.pos, f) >= MOSTLY) { out.mostly++; if (close) out.nearMostly++; }
    }, framed ? (cam, dt) => (framing ??= new Framing(cam, r.fight)).update(dt, r.hero.pos, aspect) : undefined);
    r.run(40, () => r.fighter.down || (r.fight.time > 4 && !r.fight.fighting));
  }
  return out;
}

/** A scene's length is held to its pictures and never to the clock on the wall, which a busy machine stretches: this long a fight (s of play), one with another. */
const LONG = 30;
export const overrun = (frames: number, fights: number, fps: number): string | null => (frames <= fights * LONG * fps ? null : `${frames} pictures of ${fights} fights: ${(frames / fights / fps).toFixed(0)} s each, over ${LONG}`);

/** every scene on one screen, the plain camera against the framed one */
export async function compare(screen: number): Promise<void> {
  const [name, aspect, fps] = SCREENS[screen], rows: string[] = [], pc = (a: number, b: number) => `${((100 * a) / b).toFixed(0)}%`.padStart(4);
  const sum = { near: [0, 0], nearMostly: [0, 0], all: 0, solid: 0 };
  for (const place of PLACE_IDS) {
    // (in the open the plain camera does well too: six fights are too few to tell the two apart, twenty-four are enough)
    const seeds = Array.from({ length: place === 'open' ? 24 : 6 }, (_, i) => i + 1);
    const was = await film(place, aspect, fps, seeds, false), now = await film(place, aspect, fps, seeds, true);
    rows.push(`${name.padEnd(9)} ${place.padEnd(6)} near ${pc(was.nearMostly, was.near)} -> ${pc(now.nearMostly, now.near)}   all ${pc(was.mostly, was.frames)} -> ${pc(now.mostly, now.frames)}   hero too big or not drawn ${pc(was.big + was.ghost, was.frames)} -> ${pc(now.big + now.ghost, now.frames)}   in a solid ${now.solid} of ${now.all}`);
    for (const x of [was, now]) expect(overrun(x.all, seeds.length, fps), place).toBeNull();
    expect((now.big + now.ghost) / now.frames, `${place}: the hero fills the picture`).toBeLessThan(0.09); // (a blow steps in to its foe: in a lane his back is at the wall a little more often)
    sum.near[0] += was.near; sum.near[1] += now.near; sum.nearMostly[0] += was.nearMostly; sum.nearMostly[1] += now.nearMostly; sum.all += now.all; sum.solid += now.solid;
    expect(now.nearMostly / now.near, place).toBeGreaterThan(Math.max(0.5, was.nearMostly / was.near)); // (a lane, while the thumb itself swings round in it, is the worst)
    expect(now.mostly / now.frames, place).toBeGreaterThan(was.mostly / was.frames);
  }
  console.info(`the attacker mostly visible, share of fight frames\n${rows.join('\n')}\n${name} together: near ${pc(sum.nearMostly[0], sum.near[0])} -> ${pc(sum.nearMostly[1], sum.near[1])}`);
  expect(sum.nearMostly[1] / sum.near[1]).toBeGreaterThan(0.72);
  expect(sum.solid / sum.all).toBeLessThan(0.005);
}
