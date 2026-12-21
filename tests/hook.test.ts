// Which anchor the hook takes: heading first, then camera, then distance, and steady.
import { describe, expect, it } from 'vitest';
import { AnchorIndex, pickAnchor, type Anchor, type HookAim } from '../src/core/hook';
import { M } from '../src/metrics';
import { Bot, box, rig } from './bot';

const anchor = (id: string, x: number, y: number, z: number): Anchor => ({ id, x, y, z, land: { x, y, z } });
/** an anchor `deg` right of north (-z), d away, level with the eye */
const at = (id: string, deg: number, d: number) => { const a = (deg * Math.PI) / 180; return anchor(id, Math.sin(a) * d, 0, -Math.cos(a) * d); };
/** heading and camera in degrees right of north */
const aim = (heading: number, camera = heading, pitch = 0): HookAim => {
  const h = (heading * Math.PI) / 180, c = (camera * Math.PI) / 180, p = (pitch * Math.PI) / 180;
  return { eye: { x: 0, y: 0, z: 0 }, heading: Math.atan2(Math.sin(h), -Math.cos(h)), view: { x: Math.sin(c) * Math.cos(p), y: Math.sin(p), z: -Math.cos(c) * Math.cos(p) } };
};
const clear = () => true;

describe('pickAnchor', () => {
  it('takes only what is in fire range: 3 to 15 m', () => {
    for (const [d, ok] of [[M.grappleMin - 0.1, false], [M.grappleMin + 0.1, true], [M.grappleRange - 0.1, true], [M.grappleRange + 0.1, false]] as const)
      expect(pickAnchor(aim(0), [at('a', 0, d)], clear) !== null).toBe(ok);
  });

  it('goes along the heading, even past a nearer anchor off to the side', () => {
    expect(pickAnchor(aim(0), [at('ahead', 0, 14), at('side', 60, 5)], clear)?.id).toBe('ahead');
  });

  it('turning the camera changes the pick, with the hero standing still', () => {
    const two = [at('left', -35, 10), at('right', 35, 10)];
    expect(pickAnchor(aim(0, -35), two, clear)?.id).toBe('left');
    expect(pickAnchor(aim(0, 35), two, clear)?.id).toBe('right');
    // and even from the one dead ahead, turned far enough
    const wide = [at('ahead', 0, 10), at('side', 80, 10)];
    expect(pickAnchor(aim(0, 0), wide, clear)?.id).toBe('ahead');
    expect(pickAnchor(aim(0, 130), wide, clear)?.id).toBe('side');
  });

  it('looking up takes the higher of two on the same heading', () => {
    const low = anchor('low', 0, 2, -8), high = anchor('high', 0, 9, -8);
    expect(pickAnchor(aim(0, 0, 0), [low, high], clear)?.id).toBe('low');
    expect(pickAnchor(aim(0, 0, 55), [low, high], clear)?.id).toBe('high');
  });

  it('of two alike, takes the nearer', () => {
    expect(pickAnchor(aim(0), [at('far', 10, 13), at('near', -10, 7)], clear)?.id).toBe('near');
  });

  it('offers nothing behind both the hero and the camera', () => {
    expect(pickAnchor(aim(0), [at('behind', 180, 8)], clear)).toBeNull();
    expect(pickAnchor(aim(0, 180), [at('behind', 180, 8)], clear)?.id).toBe('behind');
  });

  it('passes over an anchor whose line is blocked, the held one too', () => {
    const a = at('a', 0, 8), b = at('b', 30, 8);
    expect(pickAnchor(aim(0), [a, b], (x) => x.id !== 'a', a)?.id).toBe('b');
  });

  it('does not flicker: a camera trembling between two even anchors keeps the first pick', () => {
    const two = [at('left', -30, 10), at('right', 30, 10)];
    let held: Anchor | null = null;
    const picks: string[] = [];
    for (let i = 0; i < 240; i++) {
      held = pickAnchor(aim(0, Math.sin(i * 1.7) * 3), two, clear, held);
      picks.push(held!.id);
    }
    expect(new Set(picks).size).toBe(1);
    // a slow sweep across changes it once, not back and forth
    let changes = 0;
    for (let c = -60; c <= 60; c += 0.5) {
      const next = pickAnchor(aim(0, c + Math.sin(c * 9) * 2), two, clear, held);
      if (next!.id !== held!.id) changes++;
      held = next;
    }
    expect(changes).toBeLessThanOrEqual(2); // to the left one if it was not held, then to the right
    expect(held!.id).toBe('right');
  });

  it('does not depend on the order the anchors come in', () => {
    const l = [at('a', -20, 10), at('b', 20, 10), at('c', 5, 14)];
    expect(pickAnchor(aim(0), l, clear)).toBe(pickAnchor(aim(0), [...l].reverse(), clear));
  });
});

describe('the index and the hero', () => {
  it('finds anchors across cell borders and drops them with their cell', () => {
    const ix = new AnchorIndex();
    ix.add([anchor('w', -3, 63, 0.5), anchor('e', 3, 65, -0.5), anchor('far', 40, 64, 0)]);
    expect(ix.near({ x: 0, y: 64, z: 0 }, 10).map((a) => a.id).sort()).toEqual(['e', 'w']);
    ix.removeCell('4,1,3');
    expect(ix.near({ x: 0, y: 64, z: 0 }, 10).map((a) => a.id)).toEqual(['w']);
  });

  it('one tap takes the marked anchor and puts the hero on its spot; a wall between hides it', async () => {
    const a: Anchor = { id: 'a', x: 0, y: 56.2, z: -7.4, land: { x: 0, y: 56, z: -9.5 } };
    const tower = box(0, 53, -11, 2, 3, 3);
    const b = new Bot(await rig([tower], { anchors: [a] }), { x: 0, y: 50, z: 0 });
    expect(b.hero.hook?.id).toBe('a');
    b.pad.tap('grapple');
    expect(b.run(2, () => b.hero.grounded && b.hero.pos.y > 55.9)).toBe(true);
    expect(Math.hypot(b.hero.pos.x, b.hero.pos.z + 9.5)).toBeLessThan(0.5);
    const c = new Bot(await rig([tower, box(0, 53, -4, 4, 3, 0.2)], { anchors: [a] }), { x: 0, y: 50, z: 0 });
    expect(c.hero.hook).toBeNull();
  });
});
