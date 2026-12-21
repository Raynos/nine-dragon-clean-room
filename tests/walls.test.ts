// A wall is not ground. Rapier's controller calls a body pressed flat against one grounded, and a hero who
// believed it hung there for good, stick or no stick. And where nothing holds the feet, nobody hangs for long.
import { describe, expect, it } from 'vitest';
import { turn, type BoxCol } from '../src/core/physics';
import { Rescue } from '../src/core/rescue';
import { isOpenGround } from '../src/core/safe-ground';
import { M } from '../src/metrics';
import { Bot, box, rig } from './bot';
import { town, Walker } from './world/town';

/** a bot whose every tick runs the rescue where the game does */
class Saved extends Bot {
  readonly rescue = new Rescue(this.hero, () => ({ x: 10, y: 50, z: 10 }));
  cures = 0;
  override tick() {
    this.hero.tick(this.pad, this.look);
    if (this.rescue?.tick()) this.cures++;
    this.place.phys.step();
    this.pad.now += M.tick;
  }
}
/** a flat wall facing +z at z -5, built of 3.5 m storeys as the city's are */
const WALL: BoxCol[] = Array.from({ length: 12 }, (_, k) => box(0, 51.75 + k * 3.5, -8, 8, 1.75, 3));
const HOWS = ['fall', 'glide', 'dive'] as const;
const launch = (b: Bot, how: (typeof HOWS)[number]): void => {
  if (how === 'glide') b.pad.press('jump');
  if (how === 'dive') b.pad.tap('dodge');
};

describe('a flat wall', () => {
  it('in the Throat: a glide into it from (46, 56, -52.9) ends on the floor below', async () => {
    const h = new Walker(await town('climbedOut'), [46, 56, -52.9]);
    h.put([46, 56, -52.9], 0);
    h.stick(0, 1);
    h.pad.press('jump');
    h.run(40, () => { if (h.hero.st === 'glide') h.pad.release('jump'); return h.hero.grounded; });
    h.pad.release('jump');
    h.pad.push(0, 0);
    h.run(8);
    expect(h.hero.grounded).toBe(true);
    const p = h.hero.pos, under = [0, 1, 2, 3, 4, 5, 6, 7].some((k) => {
      const t = (k * Math.PI) / 4, hit = h.place.phys.cast(p.x + Math.sin(t) * 0.3, p.y + 0.3, p.z + Math.cos(t) * 0.3, 0, -1, 0, 0.5);
      return hit !== null && hit.t > 0.01; // (a ray that starts inside the wall says 0)
    });
    expect(under, `rests on something at ${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)}`).toBe(true);
  });

  it('gives a hero who pushes into it no ground, no jumps and no breath', async () => {
    const place = await rig(WALL), bad: string[] = [];
    for (const how of HOWS) for (const y of [63, 70, 74.5, 80, 85]) for (const x of [0, 1.3, -2.7]) {
      const b = new Bot(place, { x, y, z: -1 }), h = b.hero, name = `${how} at x ${x} from ${y}`;
      b.stick(0, -1);
      launch(b, how);
      // spend the air jump well before the wall, so anything that hands one back shows
      if (how === 'fall') b.pad.tap('jump');
      b.run(0.4);
      b.pad.release('jump');
      const left = (): number => (h as unknown as { airJumps: number }).airJumps;
      let jumps = left(), breath = h.stamina, touched = 0, over = false;
      for (let t = 0; t < 14 && h.pos.y > 50.6 && !over; t += M.tick) {
        b.tick();
        if (h.pos.z > -4.55) { jumps = left(); breath = h.stamina; continue; }
        touched++;
        if (h.grounded && h.pos.y > 50.6) { bad.push(`${name}: stands on the wall at ${h.pos.y.toFixed(1)}`); over = true; }
        else if (left() > jumps && h.pos.y > 50.6) { bad.push(`${name}: the wall gave a jump back at ${h.pos.y.toFixed(1)}`); over = true; }
        // (breath comes back in the air anyway, at its own pace: never faster for the wall)
        else if (h.stamina > breath + M.staminaRegen * M.tick + 1e-6) { bad.push(`${name}: the wall gave breath at ${h.pos.y.toFixed(1)}`); over = true; }
        breath = h.stamina;
      }
      if (!touched) bad.push(`${name}: never reached the wall`);
      if (h.pos.y > 50.6 && !over) bad.push(`${name}: still up at ${h.pos.y.toFixed(1)}`);
      b.remove();
    }
    expect(bad).toEqual([]);
  });

  it('and the lip at its top still holds a jump that only just made it', async () => {
    // feet a hand under the edge, pushing on: up and over, as a jump at the limit needs
    const b = new Bot(await rig([box(0, 52, -8, 8, 2, 3)]), { x: 0, y: 53, z: -2 });
    b.hero.teleport({ x: 0, y: 53.9, z: -4.6 });
    b.stick(0, -1);
    expect(b.run(1, () => b.hero.grounded && b.hero.pos.y >= 53.99 && b.hero.pos.z < -5)).toBe(true);
  });
});

describe('between walls, with nothing under the feet', () => {
  const R = M.bodyRadius + M.bodySkin;
  const slots: [string, BoxCol[]][] = [
    ...[0.02, 0, -0.02, -0.05].map((gap): [string, BoxCol[]] => [`parallel walls ${((R + gap) * 2).toFixed(2)} m apart`, [box(R + gap + 1, 57, 0, 1, 6, 6), box(-R - gap - 1, 57, 0, 1, 6, 6)]]),
    // two upright walls that meet in a corner at z 0, open towards +z
    ...[0.15, 0.3, 0.5].map((a): [string, BoxCol[]] => [`a V open ${Math.round((2 * a * 180) / Math.PI)} degrees`, [1, -1].map((s) => ({
      ...box(s * (Math.sin(a) * 4 + Math.cos(a)), 57, Math.cos(a) * 4 - Math.sin(a), 1, 6, 4), rot: turn('y', s * a),
    }))]),
    // leaning walls: a funnel that narrows downwards
    ...[0.06, 0.15, 0.3].map((a): [string, BoxCol[]] => [`a funnel of ${Math.round((a * 180) / Math.PI)} degrees a side`, [1, -1].map((s) => ({ ...box(s * 1.9, 57, 0, 1, 6, 6), rot: turn('z', -s * a) }))]),
  ];
  it.each(slots)('%s: out on open ground within a few seconds', async (_name, boxes) => {
    const place = await rig(boxes), bad: string[] = [];
    for (const how of ['fall', 'dive'] as const) for (const push of [null, 0, 0.5, 1, 1.5] as const) {
      const b = new Saved(place, { x: 0, y: 66, z: 2 }), h = b.hero;
      const open = (): boolean => h.grounded && isOpenGround(place.phys, h.pos.x, h.pos.y, h.pos.z);
      const at = (): string => [h.pos.x, h.pos.y, h.pos.z].map((v) => v.toFixed(2)).join(', ');
      h.teleport({ x: 0, y: 66, z: 2 });
      if (push !== null) b.stick(Math.sin(push * Math.PI), Math.cos(push * Math.PI));
      launch(b, how);
      b.run(0.4);
      b.pad.release('jump');
      // (the clock starts when the fall ends)
      let y = Infinity, still = 0;
      b.run(12, () => { still = Math.abs(h.pos.y - y) < 0.005 ? still + 1 : 0; y = h.pos.y; return open() || still * M.tick > 1; });
      const held = at(), holds = h.grounded;
      if (open()) { b.remove(); continue; }
      // held by air, the rescue has them out with no hand on the stick; on two rims a player steps or hops off
      if (!holds) { b.pad.push(0, 0); if (!b.run(3, open)) bad.push(`${how}, stick ${push}: hung at ${held}, now ${at()}, ${b.cures} rescues`); }
      else {
        let k = 0;
        const ok = b.run(8, () => {
          if (b.n % 60 === 0) { const t = (k++ * Math.PI) / 2 + 0.3; b.stick(Math.sin(t), Math.cos(t)); b.pad.tap('jump'); }
          return open();
        });
        if (!ok) bad.push(`${how}, stick ${push}: cannot leave ${held}, now ${at()}, ${b.cures} rescues`);
      }
      b.remove();
    }
    expect(bad).toEqual([]);
  });
});
