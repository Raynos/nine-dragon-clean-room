// Somebody who runs the race over the stair street with a pad: stick, jump, sprint and hook, no more than a player has.
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import type { Vec } from '../../src/core/hook';
import { Dash } from '../../src/life/dash';
import { M } from '../../src/metrics';
import { CodePad } from '../../src/move/climb-bot';
import { Climber } from '../../src/move/climber';
import { putUp } from '../../src/life/race-posts';
import { COURSE, RACE } from '../../src/one/m3/roof-race';
import { roofs } from '../../src/one/m3/roofs';
import racesPart, { type Races } from '../../src/zone/parts/races';
import personPart from '../../src/zone/parts/person';
import { Clock } from '../../src/zone/clock';
import { Earner } from '../../src/zone/earn';

/** where he goes next; `hook`: with that post's hook, as soon as it is his; `glide`: under the umbrella; `jump`: over what is in his way there */
export interface Go { x: number; z: number; hook?: string; glide?: true; jump?: true; near?: number; /** until his feet are this high */ y?: number }
export const WAY: readonly Go[] = [
  { x: 0.8, z: 0.8, hook: 'theatre' }, { x: 1, z: -2.2, near: 0.8 }, { x: 0, z: 1, jump: true, near: 1.2 },
  { x: 0, z: 9, glide: true }, { x: -1.4, z: 17, glide: true }, { x: 1.2, z: 28, glide: true }, { x: 0, z: 38, glide: true }, { x: 1.4, z: 49.6, near: 1.6 },
  { x: 5, z: 38.2, hook: 'e6' }, { x: 6.4, z: 36.9 }, { x: -5, z: 31.2, hook: 'w5' }, { x: -8.7, z: 29.4 }, { x: -8.7, z: 27, jump: true }, { x: -8.6, z: 24.4 }, { x: -6.2, z: 22.8 },
  { x: 5, z: 15, hook: 'e3' }, { x: 6.6, z: 14.6 }, { x: -5, z: 10.8, hook: 'w2' }, { x: -6.6, z: 9.6 }, { x: -5, z: 7.1, hook: 'w1' }, { x: -6.3, z: 6.9 }, { x: 1.6, z: -0.5, hook: 'theatre' }, { x: 0.4, z: -2.3 },
];
export async function body(at: Vec = COURSE.start): Promise<Climber> {
  const { ground } = await roofs({ gone: 0, speed: 0, to: 0 }), place = new Place(await Physics.create(), { solids: ground.solids, anchors: ground.anchors ?? [], updrafts: [], labels: [], spawn: at });
  putUp(place, RACE); place.setDraft('race', RACE.air!); place.phys.step(); place.phys.refreshQueries(); const h = new Climber(place, at, COURSE.facing, ground.catches); h.umbrella = true; return h;
}
export interface Ran { dash: Dash; log: string[]; stuck: Go | null; saved: Races }
/** `pause`: he stands so long at every turn, as somebody does who has to look for the next one (s) */
export async function runs(way = WAY, pause = 0, saved = racesPart.fresh(), secs = 90): Promise<Ran> {
  const h = await body(), pad = new CodePad(), look = { yaw: 0, pitch: 0 }, dash = new Dash(COURSE, saved, new Earner(personPart.fresh()), new Clock({ t: 0, seed: 1 } as never)), log: string[] = [];
  let n = 0, waits = 0, on = 0, flew = false;
  for (let i = 0; i < 60; i++) { h.tick(pad, look); h.place.phys.step(); }
  for (let t = 0; t < secs && n < way.length && !dash.over; t += M.tick) {
    const g = way[n]!, p = h.pos, flies = h.st === 'glide', dx = g.x - p.x, dz = (flies ? Math.max(g.z, p.z + 6) : g.z) - p.z, d = Math.hypot(dx, dz) || 1; pad.now += M.tick; on += M.tick;
    look.yaw = Math.atan2(-dx, -dz); look.pitch = g.hook ? 0.35 : -0.1; const next = (): void => { log.push(`${dash.t.toFixed(1)} ${n} ${p.x.toFixed(1)} ${p.y.toFixed(1)} ${p.z.toFixed(1)}`); n++; on = 0; waits = pause; pad.release('grapple'); if (!way[n]?.glide) pad.release('jump'); };
    if (waits > 0 && h.grounded) { waits -= M.tick; pad.world(0, 0, look); } else {
      pad.world(dx / d, dz / d, look); if (g.glide || !h.grounded && !g.hook && !g.jump && h.st === 'glide') { if (h.st !== 'glide' && h.vel.y < 1) pad.press('jump'); } else if (d > 3 && !g.hook) pad.press('sprint'); else pad.release('sprint');
      if (g.hook) { if (flew) { if (h.grounded && h.st === 'move') { flew = false; next(); } } else if (h.st === 'zip') { flew = true; pad.release('grapple'); } else if (h.hook?.id === `race ${g.hook}`) pad.press('grapple'); else pad.release('grapple'); }
      else if (g.jump) { if (h.grounded && d > 0.3) { pad.release('jump'); if (on > 0.05) pad.press('jump'); } else if (h.vel.y < 2 && h.vel.y > 1.5) pad.release('jump'); if (d < (g.near ?? 1)) next(); }
      else if (g.glide ? p.z > g.z : d < (g.near ?? 1.1) && h.grounded) next(); else if (flies && !g.glide && p.z > g.z - 2) pad.press('jump');
    }
    const st = h.st; h.tick(pad, look); h.place.phys.step(); if (h.st !== st) log.push(`     ${st} to ${h.st} ${p.x.toFixed(1)} ${p.y.toFixed(1)} ${p.z.toFixed(1)}`); if (dash.tick(M.tick, h.pos)) log.push(`   gate ${dash.next} at ${dash.t.toFixed(2)}`);
  }
  return { dash, log, stuck: dash.over ? null : way[n] ?? null, saved };
}
