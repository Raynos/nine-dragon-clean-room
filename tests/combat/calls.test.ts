// What a fight asks of the Mover, on its own: driven speed, a line to a given point, a line cut, holds that
// are not anchors, and how far into a dodge the hero is.
import { describe, expect, it } from 'vitest';
import type { Anchor } from '../../src/core/hook';
import { M } from '../../src/metrics';
import { Bot, box, rig } from '../bot';

const start = { x: 0, y: 50, z: 0 };

describe('the calls on the Mover', () => {
  it('drive: just that speed for one tick, over the stick, and walls still stop it', async () => {
    const b = new Bot(await rig([box(0, 51, -4, 4, 1, 0.2)]), start);
    b.stick(1, 0); b.run(0.5);
    const x = b.hero.pos.x;
    for (let i = 0; i < 30; i++) { b.hero.drive(0, -6); b.tick(); }
    expect(b.hero.pos.x - x).toBeCloseTo(0, 2);
    expect(b.hero.pos.z).toBeCloseTo(-3, 1);
    b.tick();
    expect(b.hero.vel.x).toBeGreaterThan(0.5); // the stick has them again at once
    for (let i = 0; i < 60; i++) { b.hero.drive(0, -6); b.tick(); }
    expect(b.hero.pos.z).toBeGreaterThan(-3.8 + M.bodyRadius - 0.01);
  });
  it('drive does nothing to a hero on a line or in a dodge', async () => {
    const b = new Bot(await rig(), start);
    b.stick(1, 0); b.pad.tap('dodge'); b.tick();
    expect(b.hero.st).toBe('dodge');
    b.hero.drive(0, 9); b.tick();
    expect(Math.abs(b.hero.vel.z)).toBeLessThan(0.01);
  });
  it('hookTo: flies to any point, and comes down on the spot it names', async () => {
    const b = new Bot(await rig([box(0, 52, -10, 2, 2, 2)]), start);
    b.hero.hookTo({ id: 'there', x: 0, y: 54.2, z: -7.8, land: { x: 0, y: 54, z: -9.5 } });
    expect(b.hero.st).toBe('zip');
    expect(b.run(2, () => b.hero.grounded && b.hero.pos.y > 53.9)).toBe(true);
  });
  it('cutLine: the hero falls on, slower than a jump carries, and may hook again', async () => {
    const b = new Bot(await rig(), start);
    b.hero.hookTo({ id: 'up', x: 0, y: 63, z: -6, land: { x: 0, y: 63, z: -7 } });
    b.run(0.35);
    b.hero.cutLine();
    expect(b.hero.zip).toBeNull(); expect(b.hero.st).toBe('move');
    expect(Math.hypot(b.hero.vel.x, b.hero.vel.z)).toBeLessThanOrEqual(M.airCarry + 1e-6);
    expect(b.hero.vel.y).toBeLessThanOrEqual(M.jumpSpeed);
    expect(b.run(3, () => b.hero.grounded)).toBe(true);
    b.hero.cutLine(); // nothing to cut: nothing happens
    expect(b.hero.grounded).toBe(true);
  });
  it('moreHooks: one rule picks among them and the anchors, and a tap does what the hold says', async () => {
    const a: Anchor = { id: 'a', x: 0, y: 55, z: -12, land: { x: 0, y: 55, z: -13 } };
    const b = new Bot(await rig([], { anchors: [a] }), start);
    expect(b.hero.hook?.id).toBe('a');
    let took = 0;
    b.hero.moreHooks = () => [{ id: 'foe', x: 0, y: 51.2, z: -6, land: { x: 0, y: 50, z: -6 }, take: () => void took++ }];
    b.tick();
    expect(b.hero.hook?.id).toBe('foe');
    b.pad.tap('grapple'); b.tick();
    expect(took).toBe(1);
    expect(b.hero.zip).toBeNull(); expect(b.hero.grounded).toBe(true);
  });
  it('dodging: seconds into it, and -1 outside', async () => {
    const b = new Bot(await rig(), start);
    expect(b.hero.dodging).toBe(-1);
    b.pad.tap('dodge'); b.tick();
    expect(b.hero.dodging).toBe(0);
    for (let i = 0; i < 6; i++) b.tick();
    expect(b.hero.dodging).toBeCloseTo(0.1, 5);
    b.run(M.dodgeTime);
    expect(b.hero.dodging).toBe(-1);
  });
});
