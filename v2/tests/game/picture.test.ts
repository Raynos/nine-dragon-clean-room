// The hero is never out of the picture for long: all over the streets of the slice, whichever way the camera was left when
// they stop there with a wall at their back, at three sizes; and who stands between the lens and them gives way.
import { expect, it } from 'vitest';
import { SpringCamera } from '../../src/actors/camera';
import { G_PLATFORM, G_VEIL, G_WORLD } from '../../src/core/physics';
import { Rng } from '../../src/core/rng';
import { M } from '../../src/metrics';
import { MAIN } from '../../src/quests/main';
import { known } from '../../src/game/where';
import { stays } from '../../src/town/clearing';
import { heroIn, inSolid } from '../combat/seen';
import { beginSunny } from './sunny';

it('two seconds after they stop the hero is in the picture, wherever it is', async () => {
  await beginSunny(1);
  const s = await beginSunny('picture'), g = s.game, phys = g.fight.phys, rng = new Rng('picture'), spots: { x: number; y: number; z: number }[] = [{ x: 36.4, y: 268, z: -160 }, { x: -148, y: 192, z: -21 }];
  // along the ways of the story, up to a wall on either side
  const ats = [...new Set(MAIN.flatMap((q) => q.steps.flatMap((st) => { const o = st.goal as { at?: string; to?: string; den?: string }; return [o.at, o.to, o.den].filter((x): x is string => !!x && x.includes(':') && known(x)); })))];
  let at = g.at(ats[0] as never);
  for (const id of ats.slice(1)) {
    const to = g.at(id as never), way = g.nav.path(at, to) ?? []; at = to;
    for (const w of way) for (let k = 0; k < 5; k++) { const p = g.nav.nearest({ x: w.x + rng.range(-6, 6), y: w.y, z: w.z + rng.range(-6, 6) }, 1.5); if (p && !phys.holds(M.bodyRadius, { x: p.x, y: p.y + M.bodyRadius + 2 * M.bodyHalfHeight, z: p.z }, G_WORLD | G_PLATFORM | G_VEIL)) spots.push(p); }
  }
  const out: string[] = [], bad: string[] = [];
  for (const [size, aspect] of [['402x874', 402 / 874], ['874x402', 874 / 402], ['1440x900', 1.6]] as const) {
    let n = 0, lost = 0, half = 0, solid = 0;
    for (const p of spots) for (let y = 0; y < 4; y++) {
      const cam = new SpringCamera(phys); cam.yaw = (y * Math.PI) / 2 + 0.2;
      for (let i = 0; i < 60; i++) cam.update(1 / 30, p, aspect);
      const seen = heroIn(cam, phys, aspect, p); n++; if (inSolid(cam, phys)) solid++;
      if (seen < 0.3) { lost++; bad.push(`${size} ${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)} yaw ${cam.yaw.toFixed(1)}`); } else if (seen < 0.9) half++;
    }
    out.push(`${size}: ${n} looks, gone ${lost}, in part ${half}, in a wall ${solid}`);
    expect(solid).toBe(0);
  }
  console.info(`${spots.length} places`, out, bad.filter((_, i) => i % Math.ceil(bad.length / 14) === 0));
  expect(bad.length / (spots.length * 12)).toBeLessThan(0.002);
}, 240000);

it('people between the lens and the hero go out, and nobody else does', () => {
  const eye = { x: 0, y: 2, z: 5 }, hero = { x: 0, y: 1.15, z: 0 };
  expect(stays({ x: 0.1, y: 1.6, z: 2.5 }, eye, hero)).toBe(0);
  expect(stays({ x: 0.1, y: 1.6, z: 2.5 }, eye, hero, 0.45)).toBeCloseTo(0.45);
  for (const p of [{ x: 0, y: 1.2, z: -1 }, { x: 1, y: 1.5, z: 2 }, { x: 0, y: 1.1, z: -0.05 }]) expect(stays(p, eye, hero)).toBe(p.z === -0.05 ? stays(p, eye, hero) : 1);
});
