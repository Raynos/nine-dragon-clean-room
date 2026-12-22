// The scenes in grey, played whole in the page's own game: they start out of the game and leave it as it should be, however
// they end. What each scene must show is for eyes; what it must never do is here.
import { describe, expect, it } from 'vitest';
import { SCENES } from '../../src/film/scenes';
import { SOUNDS } from '../../src/film/noise';
import { M } from '../../src/metrics';
import { GRACE } from '../../src/scene/player';
import { Score } from '../../src/scene/score';
import { FilmRig } from './rig';

const TAKES = { take: () => 1, length: () => 0 };
const make = async (id: string) => { const r = await FilmRig.make(id); return r; };
/** he throws his hook, and the scene takes him off the line */
const onHook = async () => { const r = await make('hook'); r.waits = SCENES.hook; r.hand.tap('grapple'); for (let n = 0; n < 200 && !r.scenes.main; n++) r.step(); return r; };

describe('scenes in grey', () => {
  it('has made every sound they ask for', () => {
    for (const d of Object.values(SCENES)) for (const s of d.sounds ?? []) expect(SOUNDS, d.id).toContain(s.sound);
  });

  it('refuses a scene that moves the hero through the air without holding him', () => {
    expect(() => new Score({ ...SCENES.hook, holds: undefined }, TAKES)).toThrow(/must hold him/);
  });
  it('refuses a press that does not end on a cut', () => {
    expect(() => new Score({ ...SCENES.answer, presses: [{ t: 1.7, button: 'attack', wait: 2.5 }] }, TAKES)).toThrow(/no cut/);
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
  it('C2: a skip at any moment leaves the same game as watching it', async () => {
    const whole = await make('c02'); whole.play('c02'); whole.finish(); whole.run(1.5);
    for (let at = 0; at < 9.5; at += 0.7) {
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
    // nothing hurts him for a second, and then somebody does
    const hp = r.fight.fighter.hp;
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
