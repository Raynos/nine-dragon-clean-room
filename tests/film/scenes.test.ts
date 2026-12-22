// The scenes in grey, played whole in the page's own game: they start out of the game and leave it as it should be, however
// they end. What each scene must show is for eyes; what it must never do is here.
import { describe, expect, it } from 'vitest';
import { SCENES } from '../../src/film/scenes';
import { SOUNDS } from '../../src/film/noise';
import { Physics } from '../../src/core/physics';
import { M } from '../../src/metrics';
import { GRACE } from '../../src/scene/player';
import type { SceneData } from '../../src/scene/data';
import { faults, sides } from '../../src/scene/safe';
import { Score } from '../../src/scene/score';
import { FilmRig, stillAt, TALL, WIDE } from './rig';

const TAKES = { take: () => 1, length: () => 0 };
const make = async (id: string) => { const r = await FilmRig.make(id); return r; };
/** he throws his hook, and the scene takes him off the line */
const onHook = async () => { const r = await make('hook'); r.waits = SCENES.hook; r.hand.tap('grapple'); for (let n = 0; n < 200 && !r.scenes.main; n++) r.step(); return r; };

describe('scenes in grey', () => {
  it('has made every sound they ask for', () => {
    for (const d of Object.values(SCENES)) for (const s of d.sounds ?? []) expect(SOUNDS, d.id).toContain(s.sound);
  });

  it('has nothing wrong with any of them, wide or tall', async () => {
    const r = await make('c02');
    for (const d of Object.values(SCENES)) for (const aspect of [WIDE, TALL]) {
      const score = new Score(d, TAKES), live = stillAt(r, d, aspect);
      expect([...faults(r.phys, score, live), ...sides(score, live)], `${d.id}, ${aspect}`).toEqual([]);
    }
  });
  it('sees two people change sides at a cut, and a hand that does not reach', async () => {
    const r = await make('c02'), take = (d: SceneData) => new Score(d, TAKES);
    // (as the press scene once was)
    const flipped = { ...SCENES.answer, shots: SCENES.answer.shots!.map((s, i) => (i === 1 ? { ...s, az: 72 } : s)) };
    expect(sides(take(flipped), stillAt(r, flipped, WIDE)).join()).toMatch(/hero and club change sides as "he looks up at it"/);
    const c02 = SCENES.c02, far = { ...c02, marks: { ...c02.marks, zhen: { ...c02.marks!.zhen, x: c02.marks!.zhen.x - 0.5 } } };
    expect(faults(r.phys, take(far), stillAt(r, far, WIDE)).join()).toMatch(/zhen's hand is .* short/);
  });
  it('refuses a scene that moves the hero through the air without holding him', () => {
    expect(() => new Score({ ...SCENES.hook, holds: undefined }, TAKES)).toThrow(/must hold him/);
  });
  it('refuses a press that does not end on a cut', () => {
    expect(() => new Score({ ...SCENES.answer, presses: [{ t: 1.7, button: 'attack', wait: 2.5 }] }, TAKES)).toThrow(/no cut/);
  });

  // (it once looked where they had been before the cut, for one frame: an empty roof)
  it('looks at the right place from the first frame of every shot', async () => {
    const r = await make('c02');
    for (const d of Object.values(SCENES)) for (const aspect of [WIDE, TALL]) {
      const score = new Score(d, TAKES), live = stillAt(r, d, aspect);
      for (const shot of score.shots) {
        const first = score.lens(shot.t, live).eye;
        for (let i = 1; i < 400; i++) {
          const e = score.lens(shot.t + i * 4.1e-5, live).eye;
          expect(Math.hypot(e.x - first.x, e.y - first.y, e.z - first.z), `${d.id}, "${shot.name}", ${i}`).toBeLessThan(0.35);
        }
      }
    }
  });

  it('C2: every event once and in order, and he is on the riding roof afterwards', async () => {
    const r = await make('c02');
    expect(r.play('c02')).toBeNull();
    r.finish();
    expect(r.told).toEqual(['zhen lands', 'ho is safe', 'talk m01-both-hands']);
    r.run(1.5);
    expect(Math.abs(r.onRoof.y)).toBeLessThan(0.1);
    expect(r.nums.dip).toBeCloseTo(0, 2);
    expect(r.nums.helmet).toBe(0);
  });
  // (skipped in the first shot, Ho once stayed hanging over the edge)
  it('C2: whoever is still there stands where the scene leaves him, though it was skipped at once', async () => {
    const r = await make('c02');
    r.play('c02'); r.run(0.3);
    const c = r.rides.get('roof').cars[0].pose, ho = r.scenes.ends('ho')!;
    expect(ho.pos.x - c.x).toBeCloseTo(0.62, 1);
    expect(Math.hypot(ho.held!.lean.x, ho.held!.lean.z)).toBeLessThan(1);
  });
  it('C2: a skip at any moment leaves the same game as watching it', async () => {
    const whole = await make('c02'); whole.play('c02'); whole.finish(); whole.run(1.5);
    for (let at = 0; at < 10.6; at += 0.7) {
      const r = await make('c02');
      r.play('c02'); r.run(at); r.scenes.stop('skip');
      expect(r.scenes.main, `skipped at ${at}`).toBeNull();
      r.run(1.5);
      expect(r.told, `skipped at ${at}`).toEqual(whole.told);
      for (const a of ['x', 'y', 'z'] as const) expect(Math.abs(r.onRoof[a] - whole.onRoof[a]), `${a}, skipped at ${at}`).toBeLessThan(0.1);
      for (const n of ['dip', 'helmet', 'drums']) expect(r.nums[n], `${n}, skipped at ${at}`).toBeCloseTo(whole.nums[n], 2);
      expect(r.hero.st).toBe('move');
    }
  });
  it('C2: watched again, nothing happens twice and he is back where he stood', async () => {
    const r = await make('c02');
    r.play('c02'); r.finish(); r.run(1.5);
    const told = [...r.told], was = r.onRoof;
    expect(r.play('c02', true)).toBeNull();
    r.run(3);
    r.finish(); r.run(0.5);
    expect(r.told).toEqual(told);
    for (const a of ['x', 'y', 'z'] as const) expect(Math.abs(r.onRoof[a] - was[a]), a).toBeLessThan(0.1);
  });

  it('starts on a hook and ends in a fight', async () => {
    const r = await onHook();
    expect(r.scenes.main?.data.id).toBe('hook');
    expect(r.hero.pos.y).toBeGreaterThan(101);
    r.finish();
    expect(r.fight.foes).toHaveLength(2);
    expect(r.hero.grounded).toBe(true);
    // (they are foes as soon as he has his stick, and may not strike yet) nothing hurts him for a second, and then somebody does
    const hp = r.fight.fighter.maxHp;
    expect(r.fight.fighter.hp).toBe(hp);
    r.run(GRACE - 0.05);
    expect(r.fight.fighter.hp).toBe(hp);
    expect(r.fight.director.tells).toHaveLength(0);
    r.run(12);
    expect(r.fight.fighter.hp).toBeLessThan(hp);
  });
  it('skipped in the air, it still ends on the ground with both of them there', async () => {
    const r = await onHook();
    r.run(0.4); r.scenes.stop('skip'); r.run(0.5);
    expect(r.fight.foes).toHaveLength(2);
    expect(r.hero.pos.y).toBeCloseTo(100, 1);
  });
  // The last shot ends in the very camera the game goes on with. What the eye takes for a jump is not speed but a change of
  // speed: no more than so many metres a frame, a frame. (It found 1.8 m on a phone, and the fight's camera setting off late.)
  it('hands the picture over without a jolt', async () => {
    for (const id of Object.keys(SCENES)) for (const aspect of [WIDE, TALL]) {
      const r = new FilmRig(await Physics.create(), aspect); r.ready(id); r.run(0.6);
      if (id === 'hook') { r.waits = SCENES.hook; r.hand.tap('grapple'); while (!r.scenes.main) r.step(); } else r.play(id);
      const last = r.scenes.main!.score.shots.at(-1)!;
      // (one that ends in black, with the next thing somewhere else, hands nothing over: then it must be black from its last cut to its end)
      if (!last.follow) { while (r.scenes.main!.t < last.t + 0.05) r.step(); while (r.scenes.main) { expect(r.scenes.dark, `${id} at ${r.scenes.main.t.toFixed(2)} s`).toBe(1); r.step(); } continue; }
      while (r.scenes.main!.t < last.t + last.follow!.into![0] - 0.1) r.step();
      let was = r.lens, by = r.hero.pos.z, v = -1, worst = 0, over = 0;
      while (over < 5) {
        r.step();
        if (!r.scenes.main) over++;
        const l = r.lens, n = Math.hypot(l.eye.x - was.eye.x, l.eye.y - was.eye.y, l.eye.z - was.eye.z - (r.hero.pos.z - by));
        if (v >= 0) worst = Math.max(worst, Math.abs(n - v));
        v = n; was = l; by = r.hero.pos.z;
      }
      expect(worst, `${id}, ${aspect === WIDE ? 'wide' : 'tall'}`).toBeLessThan(0.04); // (to 5 frames after the end; the 3 s after that are watched in tests/steady/steady.test.ts)
    }
  });
  it('gives him his stick back before the picture', async () => {
    const r = await onHook();
    let began = -1, t = 0;
    r.hand.move = { x: 1, y: 0 };
    let x = r.hero.pos.x;
    r.finish(() => { t += M.tick; if (began < 0 && r.scenes.given && Math.abs(r.hero.pos.x - x) > 0.05) began = t; if (!r.scenes.given) x = r.hero.pos.x; });
    expect(began).toBeGreaterThan(0);
    expect(began).toBeLessThan(t - 0.8);
  });

  it('a press cuts the wait short, and without one the scene goes on to the same end', async () => {
    const wait = await make('answer'); wait.play('answer');
    const slow = wait.finish();
    const quick = await make('answer'); quick.play('answer');
    let pressed = false;
    const fast = quick.finish(() => { if (!pressed && quick.scenes.asks && quick.scenes.asks.k > 0.2) { quick.hand.tap('attack'); pressed = true; } });
    expect(slow - fast).toBeGreaterThan(2);
    expect(quick.told).toEqual(wait.told);
    expect(quick.fight.foes).toHaveLength(1);
    for (const a of ['x', 'z'] as const) expect(quick.fight.foes[0].pos[a]).toBeCloseTo(wait.fight.foes[0].pos[a], 1);
  });
  it('another button does not answer for it', async () => {
    const r = await make('answer'); r.play('answer');
    const slow = r.finish(() => { r.hand.tap('jump'); });
    expect(slow).toBeGreaterThan(7.5);
  });
});
