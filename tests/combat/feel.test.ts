// What a blow does to the lens (combat/feel.ts): read off a real camera, in degrees, not off the numbers that were asked for.
import { describe, expect, it } from 'vitest';
import { SpringCamera } from '../../src/actors/camera';
import { feel } from '../../src/combat/feel';
import type { FightEvent, Hit } from '../../src/combat/events';
import { M } from '../../src/metrics';
import type { Deck } from '../../src/move/deck';
import { ring } from './ring';

/** the farthest the lens is turned in the third of a second after it (degrees), and how far the picture closes in */
async function after(e: (r: Awaited<ReturnType<typeof ring>>) => FightEvent): Promise<{ turned: number; closed: number }> {
  const r = await ring({ level: 3, seed: 1 }), cam = new SpringCamera(r.fight.phys), feet = { ...r.hero.pos };
  for (let i = 0; i < 90; i++) cam.update(M.tick, feet, 16 / 9);
  const yaw = cam.look.yaw, pitch = cam.look.pitch, { fov } = cam; feel(r.fight, cam); r.fight.emit(e(r)); let turned = 0, closed = 0;
  for (let i = 0; i < 20; i++) { cam.update(M.tick, feet, 16 / 9); turned = Math.max(turned, Math.hypot(cam.look.yaw - yaw, cam.look.pitch - pitch)); closed = Math.max(closed, fov - cam.fov); }
  return { turned: (turned * 180) / Math.PI, closed };
}
const hit = (o: Partial<Hit>) => (r: Awaited<ReturnType<typeof ring>>): FightEvent => {
  const foe = r.fight.spawn('cleaver_boy', 3, { x: 0, y: r.hero.pos.y, z: -2 }), other = r.fight.spawn('cleaver_boy', 3, { x: 3, y: r.hero.pos.y, z: -4 }); other.wake();
  return { type: 'hit', hit: { foe, weapon: 'jian', move: 'cut', amount: 9, crit: false, behind: false, blocked: false, killed: false, heavy: false, dx: 0, dz: -1, at: foe.chest, stop: 4, ...o } };
};

describe('what a blow does to the lens', () => {
  it('a throw against the rail nudges the view with his body, never on behalf of a guard', async () => {
    const event = (speed: number, other = false) => (r: Awaited<ReturnType<typeof ring>>): FightEvent => ({
      type: 'rail_hit', at: r.hero.pos, deck: {} as Deck, dx: 1, dz: 0, speed,
      chain: false, caught: false, wet: 0, foe: other ? r.face(['cleaver_boy'], 2)[0] : undefined,
    });
    const light = await after(event(2)), hard = await after(event(8)), guard = await after(event(8, true));
    expect(guard.turned).toBeLessThan(.01);
    expect(hard.turned).toBeGreaterThan(light.turned + .18);
    expect(hard.turned).toBeLessThan(1.2);
    expect(hard.closed).toBeLessThan(.05);
  });
  it('a tap for a cut, more for the third of a row, and most for a heavy one and the one that ends a man', async () => {
    const cut = await after(hit({})), third = await after(hit({ move: 'thrust', stop: 6 })), ends = await after(hit({ killed: true, stop: 7 })), heavy = await after(hit({ heavy: true, stop: 9 }));
    expect(cut.turned).toBeGreaterThan(0.3); expect(third.turned).toBeGreaterThan(cut.turned * 1.15); expect(ends.turned).toBeGreaterThan(third.turned * 1.1); expect(heavy.turned).toBeGreaterThan(third.turned * 1.1);
    // (never so much that he loses sight of who is next)
    for (const x of [cut, third, ends, heavy]) expect(x.turned).toBeLessThan(3);
    expect(cut.closed).toBeLessThan(0.05); expect(ends.closed).toBeGreaterThan(1); expect(heavy.closed).toBeGreaterThan(ends.closed);
  });
  it('a player who wants no shaking gets none of it', async () => {
    const r = await ring({ level: 3, seed: 1 }), cam = new SpringCamera(r.fight.phys), feet = { ...r.hero.pos }; cam.shakes = 0; for (let i = 0; i < 90; i++) cam.update(M.tick, feet, 16 / 9);
    const { yaw } = cam.look, { fov } = cam; feel(r.fight, cam); r.fight.emit(hit({ heavy: true, stop: 9 })(r)); cam.update(M.tick, feet, 16 / 9);
    expect(cam.look.yaw).toBeCloseTo(yaw, 6); expect(cam.fov).toBeCloseTo(fov, 6);
  });
});
