// What the west bank's street looks like: out of its plan (../quarter.ts, ../quarter-look.ts), and with it the boats, the tables in the hall, and the lamps' light in the river.
import * as THREE from 'three/webgpu';
import { attribute, cameraPosition, exp, float, max, mix, sin, time, vec2, vec3 } from 'three/tsl';
import { openDrownedMarket, type DrownedMarketName } from '../../look/catalogue/drowned-market';
import { GAMES, openGames, type GamesName } from '../../look/catalogue/games';
import { Green } from '../../look/green/green';
import type { Asked, Looks } from '../../zone/city/district';
import { lookOf } from '../quarter-look';
import { card } from './card';
import { GLOWS, HALL_AT, TABLES } from './decks';
import { QUARTER } from './plan';
import { edge } from './shapes';
import { WATER, Y, turnAt, west } from './where';
import { zone } from './zone';

/** what lies at the posts and what has just come over the river: name, arch, along, out, degrees off the stream */
const BOATS: readonly (readonly [name: DrownedMarketName, n: number, along: number, out: number, off: number])[] = [
  ['goods-boat', 6, 4.6, 7.9, 4], ['market-boat', 7, 3.2, 8.2, -5], ['goods-boat', 8, 3.6, 8.1, 3], ['noodle-boat', 10, 2.4, 7.9, -3], ['goods-boat', 5, 1.2, 8, -8], ['market-boat', 12, 5, 9.2, 6], ['goods-boat', 14, 2.6, 10.2, -4],
];
const WARES: readonly (readonly [name: DrownedMarketName, n: number, along: number, out: number, turn: number])[] = [
  ['eel-trap', 9, 2.9, 5.7, 20], ['eel-trap', 9, 3.4, 5.6, -30], ['fish-crate', 7, 5.8, 5.2, 8], ['fish-crate', 10, 4.8, 5.4, -12], ['buckets', 8, 2, 5.7, 0], ['lifebuoy', 13, 9, 8.2, 180], ['mooring-post', 7, -.9, 6, 0], ['mooring-post', 10, -.2, 6, 0], ['dried-fish-bar', 7, 3.4, 5.9, 0], ['squid-bundle', 8, .4, 5.9, 0], ['market-scale', 8, 5.6, 5.4, 160], ['price-board', 10, 2.4, 5.2, 0],
];
/** the light of a lamp in black water: a streak from under it toward the eye, broken by the waves. One draw for all of them */
function streaks(): THREE.Mesh {
  const at: number[] = [], hue: number[] = [], corner: number[] = [], idx: number[] = []; GLOWS.forEach(({ at: [x, y, z], hue: h }, i) => { for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) { at.push(x, y - WATER, z); hue.push(...h); corner.push(u, v); } const q = i * 4; idx.push(q, q + 1, q + 2, q, q + 2, q + 3); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('hue', new THREE.Float32BufferAttribute(hue, 3)); g.setAttribute('corner', new THREE.Float32BufferAttribute(corner, 2)); g.setIndex(idx);
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), p = attribute<'vec3'>('position', 'vec3'), c = attribute<'vec2'>('corner', 'vec2'), high = p.y, foot = vec3(p.x, float(WATER + .03), p.z), off = cameraPosition.sub(foot), far = max(vec2(off.x, off.z).length(), .5), dir = vec2(off.x, off.z).div(far), over = max(off.y, .6);
  // (a mirror shows it where the way down and the way up are equally steep; waves draw that point out along the line to the eye)
  const mid = far.mul(high.div(high.add(over))), long = mid.mul(.75).add(.7), wide = mid.mul(.03).add(.32), s = c.y.mul(long).add(mid), w = c.x.mul(wide);
  m.positionNode = vec3(foot.x.add(dir.x.mul(s)).sub(dir.y.mul(w)), foot.y, foot.z.add(dir.y.mul(s)).add(dir.x.mul(w)));
  /* (whoever stands in the river itself isn't blinded) */ const from = off.y.sub(1.2).div(3).clamp(0, 1), wave = sin(s.mul(5.2).add(sin(w.mul(4).add(time.mul(.9))).mul(1.4)).sub(time.mul(2.1))).mul(.5).add(.5), much = exp(c.x.mul(c.x).mul(-4.5)).mul(exp(c.y.mul(c.y).mul(-3.2))).sub(.012);
  m.colorNode = attribute<'vec3'>('hue', 'vec3').mul(max(much, 0)).mul(mix(float(.18), float(1), wave.mul(wave))).mul(from).mul(.62); const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 3; mesh.name = 'lamps in the black river'; return mesh;
}
const base = lookOf(card.id, QUARTER, edge, zone);
export async function load(o: Pick<Asked, 'phone'> = { phone: false }): Promise<Looks> {
  const all = await base(o); if (typeof document === 'undefined') return all; const [market, games] = await Promise.all([openDrownedMarket(), openGames()]), a = new Green(), b = new Green();
  for (const [name, n, along, out, off] of BOATS) { const [x, z] = west(n, along, out); a.at([x, WATER - .16, z], turnAt(n) + 90 + off, () => { market.put(a, name); }); }
  for (const [name, n, along, out, turn] of WARES) { const [x, z] = west(n, along, out); a.at([x, Y + .012, z], turnAt(n) + turn, () => { market.put(a, name); }); }
  const play = (name: GamesName, along: number, out: number, up: number, turn = 0): void => { const [x, z] = west(HALL_AT.n, along, out); b.at([x, Y + .012 + up, z], turnAt(HALL_AT.n) + turn, () => { games.put(b, name); }); }, top = GAMES['dice-table'].size[1] - .012;
  TABLES.forEach(([along, out], i) => {
    play('dice-table', along, out, 0, i * 7); for (const [k, [u, v]] of ([[-1, 0], [1, 0], [0, 1], [0, -1]] as const).entries()) play('low-stool', along + u * 1.02, out + v * 1.02, 0, k * 40);
    play('table-lamp', along + .34, out + .3, top); if (i === 1) play('mahjong', along, out, top); else { play('dice-bowl', along, out, top); play('coins-heap', along - .3, out + .2, top, 50); play(i ? 'cards' : 'dice-lid', along + .2, out - .28, top, 20); play('coins-pile', along - .12, out - .33, top); }
  });
  return { ...all, things: [...all.things ?? [], market.mesh(a), games.mesh(b), streaks()] };
}
