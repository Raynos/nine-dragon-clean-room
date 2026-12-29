import { expect, it } from 'vitest';
import { conducts } from '../../src/bow/current';
import { Pool, Puddles } from '../../src/bow/surface';
import { box } from '../bot';
import { ring } from '../combat/ring';
import { aim, yard } from './bow-yard';

/** Independently intersect the triangles drawn by the game. Exclude the
 * boundary itself, where a pixel covers both water and exposed stone. */
function painted(pool: Pool, x: number, z: number): boolean {
  const p = pool.geo?.getAttribute('position');
  if (!p) return false;
  const inside = (i: number, j: number) => (p.getZ(j) - p.getZ(i)) * (x - p.getX(i)) > (p.getX(j) - p.getX(i)) * (z - p.getZ(i));
  for (let i = 0; i < p.count; i += 3) if (inside(i, i + 1) && inside(i + 1, i + 2) && inside(i + 2, i)) return true;
  return false;
}

it('matches the drawn edge, including clipped triangles, dry paving, a canopy, a step and the room below', async () => {
  const { fight } = await ring({ boxes: [box(1.7, 52.1, 1.5, .4, .1, .9), box(3.6, 50.19, 1, .48, .19, .54)] });
  const pool = new Pool(fight, 0, 50, 0, .62);
  let wet = 0, dry = 0;
  for (let x = .0132; x < 5; x += .113) for (let z = .0213; z < 5; z += .109) {
    const damp = pool.wet({ x, y: 50, z });
    if (damp) wet++; else dry++;
    expect(damp, x + '/' + z).toBe(painted(pool, x, z));
    expect(pool.wet({ x, y: 49, z })).toBe(false);
  }
  expect(wet).toBeGreaterThan(400); expect(dry).toBeGreaterThan(400);
  expect(pool.wet({ x: 1.7, y: 50, z: 1.5 })).toBe(false);
  expect(pool.wet({ x: 3.6, y: 50, z: 1 })).toBe(false);
  pool.geo?.dispose();
});

it('conducts across the two drawn patches on either side of the tile seam and stops at interrupted water', async () => {
  const { fight } = await ring();
  const left = new Pool(fight, -5, 50, -5, .68), right = new Pool(fight, 0, 50, -5, .68);
  const wet = (p: { x: number; y: number; z: number }) => left.wet(p) || right.wet(p);
  const a = { x: -.64, y: 50, z: -4.9 }, b = { x: 1.2, y: 50, z: -4.9 };
  expect(conducts(fight, wet, a, b)).toBe(true);
  expect(conducts(fight, wet, b, a)).toBe(true);
  const cut = (p: typeof a) => Math.abs(p.x) > .1 && wet(p);
  expect(conducts(fight, cut, a, b)).toBe(false);
  expect(conducts(fight, cut, b, a)).toBe(false);
  left.geo?.dispose(); right.geo?.dispose();
});

it('a paid bolt lands on the open street and can only jump to another visible pool contact', async () => {
  const { r, buy } = await yard(); buy();
  const pools = new Puddles(r.fight), arc = r.fighter.arc!;
  arc.wet = pools.wet;
  const foes = [[0, -4.9], [1.3, -4.9], [-1.3, -2.25]].map(([x, z]) => {
    const f = r.fight.spawn('cleaver_boy', r.fighter.level, { x, y: 50, z });
    f.wake(); f.hold(5); return f;
  });
  const shoot = (s: number) => { for (let i = 0; i < 60 * s; i++) { r.tick(); pools.draw(true); } };
  r.hand.tap('holster'); shoot(.3);
  expect(pools.group.children.length).toBeGreaterThan(0);
  expect(foes.map(f => pools.wet(f.pos))).toEqual([true, true, false]);
  const [first] = foes;
  aim(r, { ...first.pos, y: first.pos.y + 1.32 });
  r.log.length = 0;
  r.hand.press('fire'); shoot(.75); r.hand.release('fire'); shoot(.24);
  expect(r.of('fire')).toHaveLength(1);
  expect(r.of('arc')).toHaveLength(1);
  expect(r.of('hit').map(e => e.hit.foe.id)).toEqual([first.id, foes[1].id]);
  expect(foes[2].hp).toBe(foes[2].maxHp);
  pools.stop();
  expect(pools.group.children).toHaveLength(0);
  expect(foes.some(f => pools.wet(f.pos))).toBe(false);
});
