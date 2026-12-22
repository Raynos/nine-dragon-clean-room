// From near to far (row L10): a flight of 200 m down a gorge of stand-in walls hung with this page's own parts. No city, and no plan of one.
// The gorge is cut into cells of 64 m, as the game cuts its city. A cell farther off than 64 m is its far copy, a mesh by itself with only
// what shows from there; it gives way to the whole one in one picture, as when that has been loaded.
//   ?how=plain   the whole cells everywhere and nothing gets thin: what the flight should look like
//   ?how=was     a hard cut, for judges to find: far cells without whatever is thinner than 24 cm, and nothing gets thin before
//   __flight.at(metres, seconds)   one picture from there, drawn by hand
import * as THREE from 'three/webgpu';
import { awning, awningFrame } from '../../src/look/green/awning';
import { Rock, cliff, rockMaterial, rockSheets } from '../../src/look/green/cliff';
import { goodsMaterial, goodsSheets } from '../../src/look/green/goods';
import { Green } from '../../src/look/green/green';
import { awningMaterial, awningSheets, clothMaterial, clothSheet, leafMaterial, leafSheet, type Leaves } from '../../src/look/green/leaf-material';
import { climber } from '../../src/look/green/plants';
import { line, poles } from '../../src/look/green/washing';
import { HandOver, SHOWS, cut, inOrder, range, ready, thinning, type Many, type Ordered } from '../../src/look/far/hand-over';
import { toSun } from '../../src/look/light/hours';
import { WEATHER } from '../../src/look/light/storm';
import { paneMaterial, paneMesh } from '../../src/look/parts/panes';
import { Shape, type V3 } from '../../src/look/parts/shape';
import { scanMaterial } from '../../src/look/scans/material';
import { farWall } from '../../src/look/stand/gorge';
import { dice } from '../../src/look/stand/street';
import { stall } from '../../src/look/things/market';
import { p } from '../../src/look/things/make';
import type { Shown } from './places';
import type { Spot, Stage } from './stage';

const LONG = 64, HALF = 8.5, HIGH = 30, CELLS = 6, FAR = 64, KINDS = 3, LEAVES: Many = { from: 38, size: .35 };
/** where the flight begins, in the first cell */
const START = 24;
type Skin = 'walls' | 'leaves' | 'washing' | 'awnings' | 'goods' | 'rock';

/** What stands in one cell, its middle at z = 0: on each side a row of houses and, by turns, a piece of the bare gorge */
function drawn(kind: number): { walls: Shape; green: Partial<Record<Skin, Green | Rock>> } {
  const r = dice(kind * 71 + 5), walls = new Shape(), leaves = new Green(), washing = new Green(), awnings = new Green(), goods = new Green(), rock = new Rock(), all = [walls, leaves, washing, awnings, goods, rock];
  const at = (where: V3, turn: number, draw: () => void): void => { all.reduce<() => void>((f, a) => () => a.at(where, turn, f), draw)(); };
  walls.quad([-HALF - 2, 0, LONG / 2], [HALF + 2, 0, LONG / 2], [HALF + 2, 0, -LONG / 2], [-HALF - 2, 0, -LONG / 2], p('paving-slabs', [1.4, 1.35, 1.25], { grime: .5 }));
  for (const side of [-1, 1] as const) {
    const gap = (kind + (side > 0 ? 1 : 0)) % 2, wide = gap ? LONG - 16 : LONG, mid = gap ? side * 8 : 0;
    at([side * HALF, 0, mid], -90 * side, () => farWall(walls, wide, HIGH - 4 + r() * 5, 310 + kind * 7 + side, true, side < 0 ? 1 : -1, true, { day: true }));
    if (gap) at([side * (HALF + .8), 0, side * -(LONG / 2 - 8)], -90 * side, () => cliff(rock, leaves, { seed: kind * 5 + side + 2, wide: 17, high: 26, near: 1 }));
    for (let z = -LONG / 2 + 3; z < LONG / 2 - 3; z += 4.6) {
      const seed = Math.floor(r() * 9000), cloth = (['red', 'teal', 'rose'] as const)[Math.floor(r() * 3)]!; if (gap && Math.abs(z - side * -(LONG / 2 - 8)) < 9.5) continue;
      if (r() < .75) at([side * (HALF - .4), 3.15, z], -90 * side, () => { const o = { seed, wide: 3.9, out: 2.4 + r() * .4, cloth, near: 1 as const, high: 3.15 }; awning(awnings, o); awningFrame(walls, o); });
      if (r() < .7) at([side * (HALF - 1.9), 0, z], -90 * side, () => stall(walls, { seed: seed + 1, wide: 2.7, near: 1 }, goods));
      if (r() < .5) at([side * (HALF - .6), 5 + Math.floor(r() * 6) * 3, z], -90 * side, () => poles(washing, walls, { seed: seed + 2, wide: 2.6, out: .9, near: 1, rows: 1 }));
      if (r() < .4) at([side * (HALF - .7), 7 + Math.floor(r() * 6) * 3.2, z], -90 * side, () => climber(leaves, { seed: seed + 3, wide: 2.4 + r() * 1.4, drop: 2 + r() * 1.4, near: 1, flowers: r() < .4 ? .4 : 0 }));
    }
  }
  for (let i = 0; i < 4; i++) { const z = -LONG / 2 + 9 + i * 15 + r() * 4, y = 8 + r() * 15; line(washing, walls, [-HALF + .3, y, z], [HALF - .3, y + .6, z + 1], { seed: kind * 40 + i, near: 1 }); }
  return { walls, green: { leaves, washing, awnings, goods, rock } };
}

/** The way through: x and height wander, so that things pass close by on both sides */
export const way = (m: number): Spot => { const on = (d: number): V3 => [Math.sin(d * .041) * 3.6, 11 + Math.sin(d * .027 + .6) * 6.5, START - d]; const eye = on(m), to = on(m + 14); return { eye, at: [to[0], to[1] - .6, to[2]], fov: 60 }; };

export function flight(ask: URLSearchParams): Shown {
  const how = ask.get('how') ?? 'new', solids: [V3, V3][] = [[[-40, -1, -LONG * CELLS], [40, -.02, 60]]], floor = new Shape(); floor.quad([-60, -.05, 80], [60, -.05, 80], [60, -.05, LONG / 2], [-60, -.05, LONG / 2], p('paving-slabs', [1.4, 1.35, 1.25], { grime: .5 }));
  for (const side of [-1, 1]) solids.push([[Math.min(side * HALF, side * (HALF + 12)), 0, LONG / 2 - LONG * CELLS], [Math.max(side * HALF, side * (HALF + 12)), HIGH - 2, LONG / 2]]);
  const begin = async (stage: Stage): Promise<void> => {
    const { scans, dirt, now, rooms } = stage.surfaces, over = new HandOver(), sun = { toSun: toSun(stage.hours.hour) }, blown: Leaves[] = [], blow = (m: Leaves): THREE.MeshStandardNodeMaterial => { blown.push(m); return m.material as THREE.MeshStandardNodeMaterial; };
    if (how !== 'new') over.on.value = 0;
    const many = (s: Skin): Many | undefined => s === 'leaves' ? LEAVES : undefined, skins: Record<Skin, THREE.MeshStandardNodeMaterial> = { walls: scanMaterial(scans, dirt, now), leaves: blow(leafMaterial(await leafSheet(), { ...sun, calm: 0 })), washing: blow(clothMaterial(await clothSheet(), sun)), awnings: blow(awningMaterial(await awningSheets(), sun)), goods: goodsMaterial(await goodsSheets()), rock: rockMaterial(await rockSheets()) };
    for (const s of Object.keys(skins) as Skin[]) thinning(skins[s], over, many(s)); const glass = paneMaterial(rooms, dirt.noise, now);
    await ready(); const t0 = performance.now(), kinds = Array.from({ length: KINDS }, (_, k) => { const d = drawn(k), made = {} as Record<Skin, { whole: Ordered; far: Ordered }>; for (const [s, g] of [['walls', d.walls], ...Object.entries(d.green)] as [Skin, Shape | Green | Rock][]) { const whole = inOrder(g.build(), many(s)); made[s] = { whole, far: how === 'was' ? cut({ ...whole, levels: whole.levels.slice(0, 1) }, .24 * SHOWS) : cut(whole, FAR) }; } return { made, panes: paneMesh(d.walls.panes) }; }), took = performance.now() - t0;
    // (corners are shared between cells of a kind; only how much of them is drawn is each cell's own)
    const own = (g: THREE.BufferGeometry): THREE.BufferGeometry => { const c = new THREE.BufferGeometry(); for (const [n, a] of Object.entries(g.attributes)) c.setAttribute(n, a); c.setIndex(g.index); c.boundingBox = g.boundingBox; c.boundingSphere = g.boundingSphere; return c; };
    const cells = Array.from({ length: CELLS }, (_, i) => { const { made, panes } = kinds[i % KINDS]!, z = -LONG * i, low: V3 = [-HALF - 3, 0, z - LONG / 2], high: V3 = [HALF + 3, HIGH + 4, z + LONG / 2], add = (g: THREE.BufferGeometry, m: THREE.Material): THREE.Mesh => { const mesh = new THREE.Mesh(g, m); mesh.position.z = z; mesh.castShadow = mesh.receiveShadow = m !== glass; stage.scene.add(mesh); return mesh; };
      add(panes, glass); return { low, high, near: false, parts: (Object.keys(made) as Skin[]).map((s) => ({ ...made[s], near: add(own(made[s].whole.geometry), skins[s]), away: add(own(made[s].far.geometry), skins[s]) })) }; });
    const swaps: { cell: number; at: number }[] = []; let where = 0, seconds = 0;
    const look = (spot: Spot): void => { over.look(new THREE.Vector3(...spot.eye), spot.fov);
      cells.forEach((c, i) => { const d = Math.hypot(...spot.eye.map((v, k) => Math.max(c.low[k]! - v, 0, v - c.high[k]!))), near = how === 'plain' || d <= FAR; if (near !== c.near) { c.near = near; swaps.push({ cell: i, at: where }); }
        const shows = over.near(c.low, c.high); for (const q of c.parts) { q.near.visible = near; q.away.visible = !near; q.near.geometry.setDrawRange(...range(q.whole, shows)); q.away.geometry.setDrawRange(...range(q.far, shows)); } }); };
    stage.each.push((dt) => { seconds += dt; for (const b of blown) b.wind({ now: WEATHER.dry, gust: 1, time: seconds }); });
    const at = async (m: number, dt = 1 / 60): Promise<void> => { where = m; const s = way(m); look(s); stage.aim(s); await stage.step(dt); }; look(way(Number(ask.get('m') ?? 0))); swaps.length = 0;
    const tri = (o: Ordered): number => range(o, 0)[1] / 3, bytes = (g: THREE.BufferGeometry): number => Object.values(g.attributes).reduce((n, a) => n + (a.array as Uint8Array).byteLength, g.index!.array.byteLength);
    Object.assign(window, { __flight: { at, way, swaps, long: 200, took, info: () => ({ draws: stage.renderer.info.render.drawCalls, triangles: stage.renderer.info.render.triangles, now: cells.map((c) => c.parts.reduce((n, q) => n + (c.near ? q.near : q.away).geometry.drawRange.count / 3, 0)) }),
      kinds: kinds.map(({ made }) => Object.fromEntries(Object.entries(made).map(([s, o]) => [s, { whole: tri(o.whole), far: tri(o.far), kb: Math.round(bytes(o.whole.geometry) / 1024), farKb: Math.round(bytes(o.far.geometry) / 1024), at: [16, 32, 64, 96, 128, 192, 256].map((d) => range(o.whole, d)[1] / 3) }]))) } });
  };
  const spots = Object.fromEntries([['from', way(Number(ask.get('m') ?? 0))], ...[0, 40, 80, 120, 160].map((d) => [`m${d}`, way(d)])]) as Record<string, Spot>;
  return { title: 'From near to far', words: `A flight of 200 m past cells of 64 m. ${how === 'new' ? 'Far cells hold only what shows from there' : how === 'plain' ? 'Every cell whole' : 'Far cells without what is thinner than 24 cm'}.`, next: { New: '?show=flight', Whole: '?show=flight&how=plain', Hard: '?show=flight&how=was' },
    place: { shapes: { floor }, solids, hour: Number(ask.get('hour') ?? 10.4), haze: true, without: 'rain,mirror', sunny: true, exposure: .66, spots, begin } };
}
