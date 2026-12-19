// The camera through the first ten minutes, as the page moves it, on the city's own ground: never in a wall, never
// looking at the floor, and whoever is about to strike in the picture.
import { expect, it } from 'vitest';
import { SpringCamera } from '../../src/actors/camera';
import { Framing } from '../../src/combat/framing';
import type { Foe } from '../../src/foes/foe';
import { Stranger } from '../../src/game/stranger';
import { angDiff } from '../../src/core/rng';
import { M } from '../../src/metrics';
import { inSolid, seen } from '../combat/seen';
import { at } from '../world/town';
import { begin } from './player';

it.each([['402x874', 402 / 874], ['874x402', 874 / 402], ['1440x900', 1440 / 900]] as const)('at %s', async (name, aspect) => {
  const sum = { frames: 0, solid: 0, fight: 0, steep: 0, blows: 0, shown: 0, any: 0 }, low: string[] = [], miss = new Map<string, number>();
  // (three runs say nothing: one fight gone wrong is three points)
  for (const seed of ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten']) {
    const p = await begin(seed), g = p.game, h = p.hero, cam = new SpringCamera(p.city.place.phys), framing = new Framing(cam, g.fight), s = new Stranger(g, p.city.rides, seed).holds(cam);
    cam.yaw = s.look.yaw = Math.PI / 2;
    for (let n = 0; g.time < 420 && !g.log.isDone('doors-that-stick'); n++) {
      if (n % 6 === 0) p.city.near(h.pos);
      s.look.yaw = cam.yaw; s.look.pitch = cam.pitch;
      s.think(); g.tick(s.hand, s.look);
      cam.yaw = s.look.yaw; cam.pitch = s.look.pitch;
      if (n % 2) continue;
      const dt = 2 * M.tick, fighting = g.fight.fighting;
      cam.yaw += g.turned; cam.riding = p.city.rides.carrying !== null;
      framing.update(dt, h.pos, aspect);
      cam.update(dt, h.pos, aspect, fighting ? undefined : { facing: h.facing, speed: Math.hypot(h.vel.x, h.vel.z) });
      sum.frames++;
      if (!cam.riding && inSolid(cam, g.fight.phys)) sum.solid++;
      if (!fighting) continue;
      sum.fight++;
      if (cam.look.pitch < -0.95) { sum.steep++; if (low.length < 5) low.push(`${g.time.toFixed(1)} s ${at(h.pos)} pitch ${cam.look.pitch.toFixed(2)} own ${cam.pitch.toFixed(2)}`); }
      const f = g.fight.director.tells.filter((t) => !t.done && t.foe.alive).map((t) => t.foe)[0] as Foe | undefined;
      if (!f) continue;
      sum.blows++;
      const k = seen(cam, g.fight.phys, aspect, h.pos, f);
      if (k >= 0.5) sum.shown++;
      if (k > 0) sum.any++; else { const why = { off: 0, wall: 0, hero: 0 }; seen(cam, g.fight.phys, aspect, h.pos, f, why); const d = Math.hypot(f.pos.x - h.pos.x, f.pos.z - h.pos.z), key = `${f.kind.id} ${why.wall > 7 ? 'wall' : why.hero > 7 ? 'hero' : 'off'} ${d < 3 ? 'near' : d < 8 ? 'mid' : 'far'} ${f === framing.foe ? 'framed' : framing.foe ? 'other' : 'none'}`; miss.set(key, (miss.get(key) ?? 0) + 1); if (n % 10 === 0) { const t = g.fight.director.tells.find((x) => x.foe === f)!; low.push(`${seed} ${g.time.toFixed(1)} ${f.kind.id} ${t.attack.id} began ${(g.time - t.t0).toFixed(1)} d ${d.toFixed(1)} up ${(f.pos.y - h.pos.y).toFixed(1)} off ${angDiff(cam.yaw, Math.atan2(h.pos.x - f.pos.x, h.pos.z - f.pos.z)).toFixed(2)} half ${g.fight.halfView.toFixed(2)} pitch ${cam.look.pitch.toFixed(2)} idle ${cam.handsOff.toFixed(1)}`); } }
    }
  }
  const pc = (a: number, b: number): string => `${((100 * a) / b).toFixed(1)}%`;
  console.info(`${name}: ${sum.frames} frames, in a wall ${sum.solid}; ${sum.fight} of a fight, too steep ${sum.steep}; attacker half shown ${pc(sum.shown, sum.blows)}, some of him ${pc(sum.any, sum.blows)} of ${sum.blows}`, low, [...miss].sort((a, b) => b[1] - a[1]).slice(0, 12));
  expect(sum.solid).toBe(0);
  expect(sum.steep).toBe(0);
  expect(sum.any / sum.blows).toBeGreaterThan(0.95); // the bar (docs/v2/POLISH.md)
}, 300000);
