// P7: on his way to his place under a ledge he goes round what stands before the wall, not through it.
import { describe, expect, it } from 'vitest';
import RAPIER from '@dimforge/rapier3d-compat';
import { G_PLATFORM, G_WORLD, groups } from '../../src/core/physics';
import { Rng } from '../../src/core/rng';
import { BODY_C, M } from '../../src/metrics';
import { box, floor, Hands, yard as bare } from './hands';

const slim = new RAPIER.Capsule(M.bodyHalfHeight, M.bodyRadius - 0.05);

/** wild leaps at a wall 3.6 m high, with a door's leaf standing out from it and a cart before it: how often he hung, and how often in one of them */
async function leaps(broken: boolean): Promise<{ hangs: number; wrong: string[] }> {
  const rng = new Rng(324), wrong: string[] = []; let hangs = 0, tried = 0;
  for (let k = 0; k < 40; k++) {
    const leaf = rng.range(-1.2, 1.2), high = rng.range(1, 3.5), cart = leaf + rng.range(0.8, 2.2) * (k % 2 ? 1 : -1), top = rng.range(0.8, 3);
    const place = await bare([floor(0), box(0, 1.8, -1, 5, 1.8, 1), box(leaf, high / 2, 0.75, 0.05, high / 2, 0.7), box(cart, top / 2, 0.85, 0.4, top / 2, 0.4)]);
    for (let n = 0; n < 40; n++) {
      const a = rng.range(-1.1, 1.1), z = rng.range(0.5, 2.2), at = { x: leaf + rng.range(-1.4, 1.4), y: rng.range(1, 3), z }, h = new Hands(place, at, {}, Math.PI - a), { hero } = h; hero.umbrella = false;
      if (broken) Object.assign(hero, { wayUnder: () => null, noRoom: () => false });
      // (he may start in the open only)
      if (place.phys.world.intersectionWithShape({ ...at, y: at.y + BODY_C }, { x: 0, y: 0, z: 0, w: 1 }, new RAPIER.Capsule(M.bodyHalfHeight, M.bodyRadius + 0.15), undefined, groups(0xffff, G_WORLD | G_PLATFORM))) { h.remove(); continue; }
      tried++; let held = 0; h.stick(Math.sin(a), -Math.cos(a)); if (n % 2) h.pad.tap('jump');
      for (let i = 0; i < 70; i++) {
        h.tick(); if (hero.st !== 'hang') { held = 0; continue; } if (!held++) hangs++;
        const p = hero.pos; if (held < 9 && place.phys.world.intersectionWithShape({ x: p.x, y: p.y + BODY_C, z: p.z }, { x: 0, y: 0, z: 0, w: 1 }, slim, undefined, groups(0xffff, G_WORLD | G_PLATFORM))) { wrong.push(`wall ${k}, leap ${n}, at ${p.x.toFixed(2)} ${p.y.toFixed(2)} ${p.z.toFixed(2)}`); break; }
      }
      h.remove();
    }
  }
  if (process.env.SAY) console.log(broken ? 'straight there:' : 'round it:', tried, 'leaps, hung', hangs, 'times, in something', wrong.length, JSON.stringify(wrong.slice(0, 6)));
  return { hangs, wrong };
}

describe('drawn to a ledge', () => {
  it('never through a door leaf or a cart before the wall, however wild the leap', async () => { const r = await leaps(false); expect(r.hangs).toBeGreaterThan(60); expect(r.wrong).toEqual([]); }, 60000);
  it('the broken one: straight there he is in them', async () => { expect((await leaps(true)).wrong.length).toBeGreaterThan(2); }, 60000);
});
