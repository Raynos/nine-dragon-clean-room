// The hero's own body, at a run, through a hand-built place: what the way-finder says is walkable has to feel so under
// the stick (docs/v2/POLISH.md). Each gives back its faults, none when all is well.
import { SpringCamera } from '../../src/actors/camera';
import type { Vec } from '../../src/core/hook';
import { Physics, type BoxCol } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import type { HandCity } from '../../src/ground/city';
import type { FlatNav } from '../../src/ground/flat-nav';
import type { P3 } from '../../src/places/build';
import type { PlaceDef } from '../../src/places/types';
import { Bot } from '../bot';

const V = (p: P3): Vec => ({ x: p[0], y: p[1], z: p[2] }), DT = 1 / 60, PHONE = 402 / 874;
const say = (v: Vec): string => `${v.x.toFixed(1)} ${v.y.toFixed(1)} ${v.z.toFixed(1)}`;
const start = async (city: HandCity, at: P3): Promise<Bot> => new Bot(new Place(await Physics.create(), city.geo), { x: at[0], y: at[1] + 0.05, z: at[2] });
/** is a point inside a box, turned or not */
const within = (c: Vec, b: BoxCol): boolean => {
  let x = c.x - b.x, y = c.y - b.y, z = c.z - b.z;
  if (b.rot) { const { x: i, y: j, z: k, w } = b.rot, tx = 2 * (y * k - z * j), ty = 2 * (z * i - x * k), tz = 2 * (x * j - y * i); [x, y, z] = [x + w * tx + ty * k - tz * j, y + w * ty + tz * i - tx * k, z + w * tz + tx * j - ty * i]; }
  return Math.abs(x) < b.hx && Math.abs(y) < b.hy && Math.abs(z) < b.hz;
};

/** from each point to the next: stops over half a second, places never come to, and walls the lens was in */
export async function runThrough(city: HandCity, nav: FlatNav, order: readonly P3[]): Promise<string[]> {
  const bot = await start(city, order[0]), h = bot.hero, cam = new SpringCamera(bot.place.phys), bad: string[] = [];
  let was = { ...h.pos };
  for (const to of order.slice(1)) {
    const path = nav.path(nav.nearest(h.pos, 1.5)!, nav.nearest(V(to), 1.5)!); let still = 0;
    if (!path) { bad.push(`no way from ${say(h.pos)} to ${to}`); continue; }
    for (const q of path) for (let t = 0; t < 60 * 40 && Math.hypot(q.x - h.pos.x, q.z - h.pos.z) > 0.45; t++) {
      const dx = q.x - h.pos.x, dz = q.z - h.pos.z, l = Math.hypot(dx, dz); bot.stick(dx / l, dz / l); bot.tick();
      cam.yaw = h.facing + Math.PI; cam.update(DT, h.pos, PHONE, { facing: h.facing, speed: Math.hypot(h.vel.x, h.vel.z) });
      if (city.geo.solids.some((b) => within(cam.eye, b))) bad.push(`camera in a wall at ${say(cam.eye)}`);
      still = Math.hypot(h.pos.x - was.x, h.pos.z - was.z) < 0.02 ? still + DT : 0; was = { ...h.pos };
      if (still > 0.5) { bad.push(`stopped at ${say(h.pos)} on the way to ${to}`); break; }
    }
    if (Math.hypot(h.pos.x - to[0], h.pos.y - to[1], h.pos.z - to[2]) > 2) bad.push(`never came to ${to}: ${say(h.pos)}`);
  }
  return bad;
}
/** from every 12 m of its roads, two seconds' run in each of eight directions: who falls over a rail, or ends where there is no way back */
export async function runAtWalls(city: HandCity, nav: FlatNav, place: PlaceDef, heart: P3): Promise<string[]> {
  const bot = await start(city, heart), h = bot.hero, bad: string[] = [], home = nav.nearest(V(heart), 1.5)!;
  const from = place.roads.flatMap((r) => r.path.slice(1).flatMap((c, i) => { const a = r.path[i], n = Math.max(1, Math.ceil(Math.hypot(c[0] - a[0], c[2] - a[2]) / 12)); return Array.from({ length: n }, (_, k) => [0, 1, 2].map((j) => a[j] + ((c[j] - a[j]) * k) / n) as unknown as P3); }));
  for (const p of from) {
    const g = nav.nearest(V(p), 2); if (!g) { bad.push(`no floor at ${say(V(p))}`); continue; }
    for (let d = 0; d < 8; d++) {
      h.teleport(g); const a = (d * Math.PI) / 4; bot.stick(Math.sin(a), Math.cos(a)); bot.run(2); bot.stick(0, 0); bot.run(1);
      const e = nav.nearest(h.pos, 2), way = e && nav.path(g, e), at = `${say(g)} running ${d * 45}`;
      if (h.pos.y < g.y - 2.5 && (!way || way.some((w) => w.drop))) bad.push(`fell from ${at} to ${say(h.pos)}`); else if (!e || !nav.path(e, home)) bad.push(`shut in from ${at} at ${say(h.pos)}`);
    }
  }
  return bad;
}
/** hooks whose landing has no way back to the heart */
export function noWayDown(nav: FlatNav, place: PlaceDef, heart: P3): string[] {
  const home = nav.nearest(V(heart), 1.5)!;
  return place.build().anchors.filter((a) => { const l = a.land && nav.nearest(a.land, 1.5); return !l || Math.abs(l.y - a.land!.y) > 0.5 || !nav.path(l, home); }).map((a) => a.id);
}
