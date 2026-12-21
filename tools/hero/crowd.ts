// Twelve townsfolk for the viewer, all from the hero's own generator: seeds
// for body, face and clothes. Some stand and talk, some walk a beat.
import type * as THREE from 'three/webgpu';
import { create, type Hero } from '../../src/hero/hero';
import { resolveParams, type Tier } from '../../src/hero/params';
import { townOutfit } from '../../src/hero/outfits';
import type { HeroState } from '../../src/hero/state';
import { ground } from './stage';

interface Person { hero: Hero; st: HeroState; walk: number; x0: number; z0: number; t: number }

export function makeCrowd(scene: THREE.Scene, tier: Tier) {
  const people: Person[] = [];
  let built = false;
  const build = () => {
    built = true;
    for (let i = 0; i < 12; i++) {
      const seed = 101 + i * 17, p = resolveParams({}, seed);
      const hero = create(p, seed, tier, { outfit: townOutfit(seed, p.age) });
      const row = Math.floor(i / 6), col = i % 6;
      const x0 = -3.75 + col * 1.5 + (row ? 0.4 : 0), z0 = 2.2 + row * 1.6;
      const walk = i % 4 === 3 ? 1.1 + (i % 3) * 0.5 : 0;
      const st: HeroState = { pos: { x: x0, y: 0, z: z0 }, facing: Math.PI + (col - 2.5) * 0.12, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'move', talk: 0 };
      hero.ground = (x, z) => ground(x, z);
      scene.add(hero.group);
      people.push({ hero, st, walk, x0, z0, t: i * 1.3 });
    }
  };
  const api = {
    visible: false, people,
    get triangles() { return people.reduce((n, p) => n + p.hero.triangles, 0); },
    show(on: boolean) { if (on && !built) build(); api.visible = on; for (const p of people) p.hero.group.visible = on; },
    update(dt: number) {
      if (!api.visible) return;
      for (const p of people) {
        p.t += dt;
        const s = p.st;
        if (p.walk) {
          // back and forth across the square
          const dir = Math.sin(p.t * 0.25) > 0 ? 1 : -1, want = dir * p.walk;
          s.vel.x += (want - s.vel.x) * Math.min(1, dt * 6);
          s.pos.x += s.vel.x * dt;
          const face = dir > 0 ? Math.PI / 2 : -Math.PI / 2, d = Math.atan2(Math.sin(face - s.facing), Math.cos(face - s.facing));
          s.facing += d * Math.min(1, dt * 6);
        } else s.talk = Math.max(0, Math.sin(p.t * 8.3) * Math.sin(p.t * 1.9)) * (Math.sin(p.t * 0.6) > 0 ? 1 : 0);
        s.pos.y = ground(s.pos.x, s.pos.z);
        p.hero.update(dt, s);
      }
    },
  };
  return api;
}
