// `?scene=dont-go`: "Don't go up there" (tools/hero/scene-data.ts), played by the game. The people, the place, the shots and the
// light are the hero viewer's; what this adds is solid ground, the game's hero and camera, and a way in and out of the scene.
import * as THREE from 'three/webgpu';
import { CAST } from '../hero/cast';
import { DONT_GO } from '../../tools/hero/scene-data';
import { buildSet, buildStage, ground, STAIRS } from '../../tools/hero/stage';
import type { Mover } from '../actors/mover';
import { lengthOf, wordsOf } from '../audio/voices/files';
import { turn } from '../core/physics';
import type { PlaceGeo, Solid } from '../core/place';
import { create } from '../hero/hero';
import type { Tier } from '../render/tier';
import { Bodies } from './bodies';
import type { P3, SceneData } from './data';
import type { ScenePlayer, SceneLens } from './player';
import { Score, type ActorPose } from './score';

/** the viewer's floor is this high in the game, so a fall has somewhere to go */
const Y = 20;
/** how tall they stand: Old Yeung is 1.61, and stoops */
const TALL: Record<string, number> = { courier: 1.75, grandpa: 1.57, girl: 1.53 };

export const DONT_GO_SCENE: SceneData = {
  ...DONT_GO, kind: 'framed', origin: { x: 0, y: Y, z: 0 },
  cast: Object.fromEntries(Object.entries(DONT_GO.cast).map(([who, c]) => [who, { ...c, height: TALL[who] }])),
  // what it leaves behind, whether it is watched or skipped: the first hint that up is wrong, and a guide
  events: [{ t: 'yeung.up-there$', do: 'warned of the stairs' }, { t: 24, do: 'guide', with: 'ling' }],
};

/** what stands on the viewer's stage, as solids: its floor, walls, ramp, stairs and the set's own pieces */
export function proofGeo(): PlaceGeo {
  const solids: Solid[] = [], box = (x: number, y: number, z: number, w: number, h: number, d: number, rot?: Solid['rot']) => { solids.push({ tone: 'wall', x, y: Y + y, z, hx: w / 2, hy: h / 2, hz: d / 2, ...(rot ? { rot } : {}) }); };
  box(0, -1, 2, 34, 2, 34);
  box(0, 5, -14, 40, 10, 1); box(-16, 5, 2, 1, 10, 40); box(16, 5, 2, 1, 10, 40); box(0, 5, 18, 40, 10, 1);
  const a = Math.atan2(2.2, 8);
  box(7.5, 1.1 - 0.1 * Math.cos(a), 2 + 0.1 * Math.sin(a), 3, 0.2, Math.hypot(8, 2.2), turn('x', -a)); box(7.5, 1.1, 7.5, 3, 2.2, 3);
  const mid = (STAIRS.x0 + STAIRS.x1) / 2, wide = STAIRS.x1 - STAIRS.x0, top = STAIRS.n * STAIRS.rise, end = STAIRS.z0 + STAIRS.n * STAIRS.run;
  for (let i = 1; i <= STAIRS.n; i++) box(mid, (i * STAIRS.rise) / 2, STAIRS.z0 + (i - 0.5) * STAIRS.run, wide, i * STAIRS.rise, STAIRS.run);
  box(mid, top / 2, end + 4.5, wide, top, 9);
  // the set: the wall, the rail, the gate, the stall, the lamp post and the shop
  box(-9.6, 5, 1, 1.2, 10, 30);
  const slope = Math.atan2(top, end - STAIRS.z0);
  box(-6.05, top / 2 + 0.5, (STAIRS.z0 + end) / 2, 0.06, 0.96, Math.hypot(top, end - STAIRS.z0), turn('x', -slope)); box(-6.05, top + 0.49, end + 4.5, 0.06, 0.98, 9);
  box(-8.6, top + 1.7, end + 6.2, 0.5, 3.4, 0.5); box(-6.4, top + 1.7, end + 6.2, 0.5, 3.4, 0.5);
  box(-4.7, 0.42, -3.1, 1.7, 0.84, 0.75); box(-4.1, 0.9, -2.3, 0.6, 1.8, 0.7);
  for (const [x, z] of [[-5.6, -3.7], [-3.7, -3.7], [-5.6, -2.3], [-3.7, -2.3]]) box(x, 1.15, z, 0.06, 2.3, 0.06);
  box(-4.4, 1.6, -8, 0.08, 3.2, 0.08); box(-3.6, 1.5, -10.6, 3.2, 3, 0.4);
  // a step or two behind the Courier's first mark
  return { solids, anchors: [], updrafts: [], labels: [], spawn: { x: -7.1, y: Y + 0.03, z: -10.6 } };
}

/** where the lights of a shot stand: a key from the lens's side, a wet rim from behind each shoulder. Set at the cut, so shadows hold still. */
const around = (c: P3, a: number, e: number, d: number): [number, number, number] => [c.x + Math.sin(a) * Math.cos(e) * d, c.y + Math.sin(e) * d, c.z + Math.cos(a) * Math.cos(e) * d];

export interface Show { tick(): void; draw(dt: number, now: Map<string, ActorPose & { talk: number }>, feet: P3, lens: SceneLens, k: number): void }

export function bootProof(scenes: ScenePlayer, into: THREE.Scene, renderer: THREE.WebGPURenderer, hero: Mover, tier: Tier['name']): Show {
  const stage = buildStage(), group = new THREE.Group();
  buildSet(stage.scene);
  group.position.y = Y;
  group.add(...stage.scene.children);
  into.background = stage.scene.background; into.fog = stage.scene.fog;
  into.add(group);
  // the neon, in everything wet
  into.environment = new THREE.PMREMGenerator(renderer).fromScene(into, 0.02, 0.1, 100).texture;

  const bodies = new Bodies(into, (x, z) => Y + ground(x, z));
  for (const [who, c] of Object.entries(DONT_GO.cast)) { const r = CAST[c.role]; bodies.add(who, create(r.params, r.seed, tier === 'phone' ? 'heroPhone' : 'hero', { outfit: r.outfit })); }
  scenes.prime([DONT_GO_SCENE]);

  // before and after the scene its people are still there
  const score = new Score(DONT_GO_SCENE, { take: () => 1, length: lengthOf, words: wordsOf }), live = { aspect: 1, base: { x: 0, y: Y, z: 0, yaw: 0 }, hero: { pos: hero.pos, facing: 0, vel: hero.vel }, floor: (p: P3) => Y + ground(p.x, p.z) };
  const idle = (who: string, t: number): ActorPose => ({ ...score.actor(who, t, live), vel: { x: 0, y: 0, z: 0 }, action: null, line: null });
  const rest = new Map(score.others.map((who) => [who, idle(who, 0)]));
  let left = false, waited = 0, shot = -1, bearing = 0;

  return {
    tick() {
      if (scenes.main) { left = true; return; }
      if (left) { left = false; const done = scenes.last?.why === 'end' || scenes.last?.why === 'skip'; for (const who of score.others) rest.set(who, idle(who, done ? score.length : 0)); }
      // it starts as they walk up, or by itself for someone who only watches
      waited += 1 / 60;
      if (hero.pos.z > -9.6 || waited > 2.5) scenes.play(DONT_GO_SCENE);
    },
    draw(dt, now, feet, lens, k) {
      for (const who of score.others) bodies.act(who, now.get(who) ?? rest.get(who)!, dt);
      bodies.play(score.hero, hero, feet, now.get(score.hero) ?? null, dt, lens.heroShown);

      const L = stage.lights, s = scenes.staged(k), put = (l: THREE.SpotLight, at: [number, number, number], c: P3) => { l.position.set(...at); l.target.position.set(c.x, c.y, c.z); };
      // the stage's lights live in its own frame
      const c = s ? { x: s.centre.x, y: s.centre.y - Y, z: s.centre.z } : { x: feet.x, y: feet.y - Y + 1, z: feet.z }, key = ((s?.shot.key ?? 55) * Math.PI) / 180, way = Math.sign(key) || 1;
      if (s) { if (s.i !== shot) { shot = s.i; bearing = Math.atan2(lens.eye.x - s.centre.x, lens.eye.z - s.centre.z); } } else { shot = -1; bearing = lens.look.yaw; }
      put(L.key, around(c, bearing + key, 0.6, 8), c); put(L.rimA, around(c, bearing + (way * -150 * Math.PI) / 180, 0.42, 7.5), c); put(L.rimB, around(c, bearing + (way * 128 * Math.PI) / 180, 0.5, 7.5), c);
      const f = bearing + key - 1.6 * way;
      L.fill.position.set(c.x + Math.sin(f) * 2.6, c.y + 0.1, c.z + Math.cos(f) * 2.6);
    },
  };
}
