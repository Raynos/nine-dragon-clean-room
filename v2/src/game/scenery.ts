import * as THREE from 'three/webgpu';
import type { Vec } from '../core/hook';
import { LAYER_SMALL } from '../look/kit';
import { ESCAPE } from '../places/stack/escape';
import { ARCHIVE } from '../places/stack/archive';
import { Court } from '../cityscape/court';
import { YardFight } from '../cityscape/yard-fight';
import { Market, MarketGate } from '../cityscape/market';
import { Steps } from '../cityscape/steps';
import { Vein } from '../cityscape/vein';
import { FloodArchive } from '../cityscape/archive';
import { Evacuation } from '../cityscape/evacuation';
import { CounterStock } from '../cityscape/counter-stock';
import { taskLight } from '../cityscape/pharmacy';
import { Waiting } from '../cityscape/waiting';
import { Ward } from '../cityscape/ward';
import { Nearby, sphere } from '../cityscape/nearby';
import type { Stage } from './play';

export type Report = (part: number, task: string) => Promise<void>;

// Steam, spray and smoke must not overwrite opaque normals and motion vectors.
export function weather(stage: Stage, group: THREE.Group): void {
  const post = stage.lights?.look.post;
  if (!post) return;
  group.traverse(o => {
    if (!(o instanceof THREE.Mesh) || !o.material.transparent) return;
    post.transparent(o.material);
    o.layers.set(LAYER_SMALL);
  });
}

// Three overlapping rectangles enclose the ring, cloth street and food deck.
// The approach is a separate mesh on phones. A 43 m draw distance plus
// the prefetch margin is enough to have each section ready around a bend.
function marketGap(p: Vec): number {
  const x = p.x, z = p.z;
  const cloth = Math.hypot(Math.max(0, -93-x, x+75), Math.max(0, 19-z, z-72));
  const ring = Math.hypot(Math.max(0, -62-x, x+34), Math.max(0, 8-z, z-36));
  const stalls = Math.hypot(Math.max(0, -71-x, x-9), Math.max(0, 13-z, z-63));
  return Math.hypot(Math.min(cloth, ring, stalls), Math.max(0, 237-p.y, p.y-263)) - 43;
}

export async function scenery(stage: Stage, report: Report) {
  const { scene, phone, lights, begin } = stage;
  const wet = (group: THREE.Group) => weather(stage, group);
  const clutch = ESCAPE.clutch;
  const gate = phone ? new MarketGate(scene) : null;
  const court = new Nearby(() => new Court(scene, phone), sphere(30, 259, -36, 115));
  const yard = new Nearby(() => new YardFight(scene, phone), sphere(77, 261, 40, 91));
  const market = new Nearby(() => new Market(scene, phone, !!gate), marketGap, wet, 2);
  const steps = new Nearby(() => new Steps(scene, phone), p => Math.max(Math.abs(p.z - 82) - 67, Math.abs(p.y - 240) - 71), wet);
  const vein = new Nearby(() => new Vein(scene, phone, lights?.look.ctx.noise), p =>
    Math.max(p.y - 244, p.x - 96, -81 - p.z, p.z - 124, Math.min(-76 - p.x, -21 - p.z, p.y - 242)), wet);
  const archive = new Nearby(() => new FloodArchive(scene, phone), sphere(9, ARCHIVE.wai.y, -71, 41), wet);
  const evacuation = new Nearby(() => new Evacuation(scene, phone), sphere(clutch.x, clutch.y, clutch.z, 37));
  const lamp = taskLight(lights?.look.lamps);
  const ward = new Nearby(() => new Ward(scene, phone, lamp), sphere(27, 224, -9, 88), wet);
  const waiting = new Nearby(() => new Waiting(scene, phone), sphere(39.8, 256, 34.6, phone ? 31 : 51), wet);
  const counters = new Nearby(() => new CounterStock(scene, phone),
    p => Math.hypot(Math.max(0, -104-p.x,p.x+75), p.y-251,p.z+32) - 19, wet);
  const sets = [court, yard, market, steps, vein, archive, ward];
  const update = (eye: Vec, time: number, escaping: boolean, exploring = false) => {
    // Nothing additional on the title or first film. At the doorway
    // the simple stack is already visible before its close view arrives.
    if (exploring || counters.view) {
      counters.update(eye, time);
      counters.view?.update(eye, time, lights?.look.ctx.showers?.amount.value, lights?.look.ground.water, exploring);
    }
    waiting.update(eye, time);
    waiting.view?.update(eye, time);
    if (!phone) return;
    gate!.update(eye);
    for (const set of sets) set.update(eye, time);
    evacuation.update(eye, time, escaping);
  };
  if (phone) {
    await report(.08, 'Preparing nearby shops and landmarks');
    update(begin.spawn, 0, false);
  } else {
    // Desktop warms all effects behind the title. Yield between large sets.
    const batches = [
      ['Dragon Gate Square and the Goods Yard', court, yard],
      ['West Market · stalls and fish tanks', market],
      ['Eighteen Steps · stairways and shops', steps],
      ['Dragon Vein · tunnels and steam pipes', vein],
      ['Flooded archive and evacuation route', archive, evacuation],
      ['Taiping Ward · clinics and kitchens', ward],
    ] as const;
    for (const [i, [task, ...views]] of batches.entries()) {
      await report(.08 + .116 * i, task);
      for (const v of views) v.update(begin.spawn, 0, true);
    }
  }
  await report(.78, 'Preparing the Courier and the story');
  return { court, yard, market, steps, vein, archive, evacuation, ward, update };
}
