// What his moves add up to, read off the real controller. The city is laid out by these numbers: a wall the plan calls
// closed must stay closed, whatever he tries, and a way the plan calls open must open.
import { describe, expect, it } from 'vitest';
import { M } from '../../src/metrics';
import { N } from '../../src/move/numbers';
import { patient } from './climb-search';
import { box, floor, Hands, yard } from './hands';
import { furthest, go, highest, type Plan } from './reach';

const near = (v: number, want: number, off: number) => { expect(v).toBeGreaterThan(want - off); expect(v).toBeLessThan(want + off); };
const SAY = !!process.env.SAY, say = (...a: unknown[]) => { if (SAY) console.log(...a); };
/** a wall this high across the way at z = -10, with a roof to stand on */
const wall = (h: number) => yard([floor(0), box(0, h / 2, -14, 20, h / 2, 4)]);
async function gets(h: number, p: Plan): Promise<boolean> {
  const b = new Hands(await wall(h), { x: 0, y: 0, z: 0 });
  b.hero.umbrella = false;
  return go(b, p, -10 + M.bodyRadius, () => b.hero.grounded && b.hero.pos.y > h - 0.1, 5);
}

describe('up', () => {
  it('two jumps and his hands: about 6 m; a run up the wall first: over 8.5 m; 9 m of bare wall is closed', async () => {
    const all = highest(await wall(40), -10);
    const top = (f: (p: Plan) => boolean) => all.find((a) => f(a.plan))!;
    const best = all[0], one = top((p) => p.second === null && p.dash === null);
    say('highest lip', (best.y + N.handReach).toFixed(2), JSON.stringify(best.plan), '| one press of jump', (one.y + N.handReach).toFixed(2), JSON.stringify(one.plan));
    near(best.y + N.handReach, N.lipHighest, 0.1);
    expect(N.lipHighest).toBeLessThan(N.wallCloses - 0.2);
    near(one.y + N.handReach, N.lipOneJump, 0.15);
    // and not only on paper: over a real lip
    expect(await gets(8.5, best.plan)).toBe(true);
    for (const a of all.slice(0, 8)) expect(await gets(N.wallCloses, a.plan)).toBe(false);
    // no run-up at all, from right under it
    const still = await yard([floor(0), box(0, 20, -14, 20, 20, 4)]), h = new Hands(still, { x: 0, y: 0, z: -9.6 });
    h.hero.umbrella = false; h.stick(0, -1); h.run(0.3);
    let y = 0; h.pad.press('jump');
    h.run(0.38); h.pad.release('jump'); h.pad.press('jump'); h.run(0.3); h.pad.release('jump');
    h.run(1, () => { y = Math.max(y, h.hero.pos.y); return h.hero.grounded; });
    say('standing under it', (y + N.handReach).toFixed(2));
    near(y + N.handReach, N.lipStanding, 0.15);
  }, 400_000);

  for (const [name, w, ends] of [['an alley of 3 m', 3, false], ['a light well of 5 m', 5, true]] as const) it(`${name} opens no more: under 9 m`, async () => {
    const h = w / 2, b = [floor(0), box(-h - 1, 30, 0, 1, 30, 40), box(h + 1, 30, 0, 1, 30, 40)];
    if (ends) b.push(box(0, 30, -h - 1, 40, 30, 1), box(0, 30, h + 1, 40, 30, 1));
    const a = patient(await yard(b), { x: 0, y: 0, z: 0 }, process.env.LONG ? 1500 : 160, 5);
    say(name, a.top.toFixed(2));
    expect(a.top).toBeLessThan(N.wallCloses);
  }, 900_000);
});

describe('across', () => {
  it('a gap: two jumps, two jumps and the dash, and two jumps, the dash and his hands', async () => {
    const p = await yard([floor(0, 40, 0, 0), box(0, -30.5, -120, 60, 0.5, 80)]);
    const far = furthest(p, -40);
    say('across, level:', JSON.stringify(far));
    near(far.jumps.m, 14.5, 0.8); near(far.dash.m, N.gapDash, 0.4); near(far.hands.m, N.gapHands, 0.4);
    expect(far.hands.m).toBeLessThan(N.gapCloses);
  }, 400_000);

  it('along a wall: 8 m on it', async () => {
    const p = await yard([floor(0), box(-1, 20, -60, 1, 20, 60)]), h = new Hands(p, { x: 0.5, y: 0, z: 0 });
    h.hero.umbrella = false; h.stick(-0.35, -1); h.pad.press('sprint'); h.run(0.6); h.pad.press('jump');
    let from = 0, far = 0; h.run(3, () => { if (h.hero.st === 'wallrun') { from ||= h.hero.pos.z; far = from - h.hero.pos.z; } return h.hero.grounded; });
    say('along', far.toFixed(2)); expect(far).toBeGreaterThan(7.6); expect(far).toBeLessThan(8.4);
  });
});

describe('the umbrella and the holds', () => {
  it('a full bar under the umbrella: about 230 m across and 52 m down', async () => {
    const p = await yard([floor(0, 4), box(0, -150, 0, 4, 150, 4)]), h = new Hands(p, { x: 0, y: 0, z: 3 });
    h.stick(0, -1); h.run(0.75); h.pad.press('jump'); h.run(0.6); h.pad.release('jump');
    const from = { ...h.hero.pos }; expect(h.hero.st).toBe('glide');
    h.run(60, () => h.hero.st !== 'glide');
    const across = from.z - h.hero.pos.z, down = from.y - h.hero.pos.y;
    say('umbrella', across.toFixed(0), 'm across,', down.toFixed(0), 'm down');
    near(across, N.umbrellaAcross, 4); near(down, N.umbrellaDown, 2);
  });
  it('folded and opened again it takes him no further: his breath comes back only when something holds him', async () => {
    const p = await yard([floor(0, 4)]), h = new Hands(p, { x: 0, y: 0, z: 3 });
    h.stick(0, -1); h.run(0.75); h.pad.press('jump'); h.run(0.6); h.pad.release('jump'); h.run(4);
    const was = h.hero.stamina; h.pad.tap('jump'); h.run(1);
    expect(h.hero.st).toBe('move'); expect(h.hero.stamina).toBeLessThanOrEqual(was);
  });
  it('a full bar on the holds: about 27 m up', async () => {
    const p = await yard([floor(0), box(0, 40, -4, 5, 40, 2)]), h = new Hands(p, { x: 0, y: 0, z: 0 }, { holds: [{ id: 'h', x: 0, z: -2, nx: 0, nz: 1, half: 2, y0: 0, y1: 80 }] });
    h.stick(0, -1); h.run(30, () => h.saw('slip'));
    const top = h.hero.pos.y; say('holds', top.toFixed(1), 'm'); near(top, N.climbBar, 1);
  });
  it('the umbrella takes hold in 8 m of air, from a full fall', async () => {
    const p = await yard([floor(-300, 100), box(0, -150, 0, 3, 150, 3)]);
    for (const [up, lives] of [[9, true], [5, false]] as const) {
      const h = new Hands(p, { x: 0, y: 0, z: 0 }, undefined, 0); h.stick(0, 1); h.run(12, () => h.hero.pos.y < -300 + up);
      h.pad.press('jump'); h.run(4, () => h.hero.grounded || h.hero.dead);
      expect(h.hero.dead, `opened ${up} m up`).toBe(!lives); h.remove();
    }
  });
});
