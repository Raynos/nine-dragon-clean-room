// D8, the climb through three homes on Coffin Row, in grey: does it feel good with the lens in it? The shape and the lens are the district's own (src/districts/coffin-row).
import * as THREE from 'three/webgpu';
import type { Solid } from '../../core/place';
import type { Place } from '../../core/place';
import { type Box, HOMES, INDOORS, LADDER, onTheWay, RISE, shells, STANDS, underBalcony } from '../../districts/coffin-row/climb';
import { DollLens } from '../../districts/coffin-row/lens';
import type { Built } from '../../page/ground';
import type { Page } from '../../page/engine';
import type { Carrier } from '../carry';
import { block } from '../grey';
import { KitPad } from '../pad';
import type { Game, Room } from '../room';

const solid = (b: Box): Solid => block(b.x[0], b.x[1], b.y[0], b.y[1], b.z[0], b.z[1]);
function built(): Built {
  const solids: Solid[] = [block(-20, 20, -0.28, 0, 0.5, 5.1, 'floor'), block(-20, 20, RISE - 0.28, RISE, 0, 4.6, 'floor'), block(-20, 20, -14, 20, -8, 0), block(-20, 20, -14, 0, -1, 0.5)];
  for (let bay = -2; bay <= 2; bay++) for (const u of [-2.1, 2.1]) {
    const x = bay * 5.9 + u, y0 = 4.1, y1 = 7.53, z0 = 0, z1 = 3.3; solids.push(block(x - 0.18, x + 0.18, 7.57, 8.27, -1, 4.4));
    solids.push({ x, y: (y0 + y1) / 2, z: (z0 + z1) / 2, hx: 0.3, hy: 0.25, hz: Math.hypot(y1 - y0, z1 - z0) / 2, tone: 'wall', rot: { x: Math.sin(-Math.atan2(y1 - y0, z1 - z0) / 2), y: 0, z: 0, w: Math.cos(Math.atan2(y1 - y0, z1 - z0) / 2) } });
    // the neighbours, one home high below and two above, as the city has them
    if (bay) solids.push(block(bay * 5.9 + u * 0.7 - 1.3, bay * 5.9 + u * 0.7 + 1.3, 0, 2.6, 0.5, 3.05)); solids.push(block(bay * 5.9 + u * 0.7 - 1.3, bay * 5.9 + u * 0.7 + 1.3, RISE, RISE + 5.2, 0, 2.5));
  }
  return { geo: { solids, anchors: [], updrafts: [], labels: [], spawn: { x: 7, y: 0, z: 4.1 } }, catches: { holds: [LADDER] }, stations: [{ id: 'road', name: 'The lower road', at: { x: 7, y: 0, z: 4.1 }, facing: -Math.PI / 2 }] };
}

export class Climb implements Game {
  readonly said: string[] = []; ended: Game['ended'] = null; inside = false; t = 0;
  /** when he came into each home (s) */ readonly came: number[] = [];
  constructor(place: Place, readonly hero: Carrier) { const body = place.phys.platform([...shells().boxes, ...STANDS].map(solid)); place.phys.movePlatform(body, 0, 0, 0); place.phys.refreshQueries(); }
  get goal(): string { return this.hero.pos.y > RISE - 0.1 ? 'The upper road' : 'Up to the next road, through the homes'; }
  tick(): void {
    const p = this.hero.pos; this.t += 1 / 60; this.inside = onTheWay(p.x, p.y, p.z, this.inside ? 0.35 : 0); /* (at a run he would be through a room of 2.6 m in less than half a second) */ this.hero.wade = this.inside ? INDOORS : 1;
    HOMES.forEach(({ box: b }, i) => { if (this.came[i] === undefined && this.came.length === i && p.x > b.x[0] && p.x < b.x[1] && p.y > b.y[0] - 0.1 && p.y < b.y[1] && p.z > b.z[0] && p.z < b.z[1]) this.came[i] = this.t; });
    if (p.y > RISE - 0.1 && this.hero.grounded && p.z < 4.5) this.ended ??= 'done';
  }
}
/** where a hand would steer him: a point, and a jump when he is near it and higher ground is meant */
export const WAY: readonly { x: number; z: number; y: number; jump?: true }[] = [
  { x: 0.5, z: 4, y: 0 }, { x: 0.45, z: 2.2, y: 0 }, { x: -0.1, z: 2.1, y: 0 }, { x: -0.9, z: 2.1, y: 0.7, jump: true }, { x: -0.9, z: 2.1, y: 0.7 }, { x: -0.9, z: 1.0, y: 2.65, jump: true },
  { x: 0.65, z: 1.7, y: 2.65 }, { x: 0.65, z: 3.5, y: 2.65 }, { x: -0.1, z: 3.7, y: 2.65 }, { x: -0.1, z: 4.9, y: 2.65 }, { x: 0.9, z: 4.9, y: 2.65 }, { x: 0.9, z: 3.6, y: 5.25, jump: true },
  // Start the turn as he clears the hatch. A held key carries him a little further towards the cupboard.
  { x: 0.2, z: 3.6, y: 5.25 }, { x: -0.1, z: 5.3, y: 5.25 }, { x: -0.95, z: 5.2, y: 6.35, jump: true }, { x: -0.95, z: 5.0, y: 6.35 }, { x: -0.95, z: 3.9, y: RISE - 0.1, jump: true },
];
export const rooms: Room[] = [{
  id: 'homes', row: 'D8', name: 'Up through three homes', keys: 'Climb with {jump}.', built,
  begin: (place, hero) => new Climb(place, hero),
  bot: (g, hero) => {
    const pad = new KitPad(); let at = 0, wait = 0; void g;
    return { pad, think(look) {
      const to = WAY[at], p = hero.pos, d = Math.hypot(to.x - p.x, to.z - p.z); wait++;
      if (hero.grounded && p.y > to.y - 0.12 && d < (to.jump ? 0.75 : 0.28) && at < WAY.length - 1) { at++; wait = 0; }
      pad.to(p, WAY[at].x, WAY[at].z, look, 0.6);
      if (WAY[at].jump && p.y < WAY[at].y - 0.1 && wait % 45 === 3 && hero.grounded) pad.tap('jump');
    } };
  },
  view: (g, _hero, page: Page) => {
    const before = new THREE.Group(), c = g as Climb, scene = page.drawing.scene, inner = new THREE.Group(), outer = new THREE.Group(), lens = new DollLens(page.cam, 0), TINT = [0xc9a27a, 0x8fb0a4, 0xb79ab8], m = new THREE.Matrix4(), v = (a: readonly number[]) => new THREE.Vector3(...(a as [number, number, number]));
    for (const f of shells().faces) {
      const [w, h] = f.out[0] ? [f.z[1] - f.z[0], f.y[1] - f.y[0]] : f.out[1] ? [f.x[1] - f.x[0], f.z[1] - f.z[0]] : [f.x[1] - f.x[0], f.y[1] - f.y[0]], n = v(f.out), up = f.out[1] ? new THREE.Vector3(0, 0, -1) : new THREE.Vector3(0, 1, 0);
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardNodeMaterial({ color: TINT[f.home], roughness: 0.9, /* (as if a lamp burned in there: a real one would be one more in every shader) */ emissive: TINT[f.home], emissiveIntensity: f.inner ? 0.28 : 0 })); mesh.position.set((f.x[0] + f.x[1]) / 2, (f.y[0] + f.y[1]) / 2, (f.z[0] + f.z[1]) / 2);
      mesh.quaternion.setFromRotationMatrix(m.lookAt(n, new THREE.Vector3(), up)); mesh.receiveShadow = true; (f.inner ? inner : outer).add(mesh);
    }
    for (const b of STANDS) { const mesh = new THREE.Mesh(new THREE.BoxGeometry(b.x[1] - b.x[0], b.y[1] - b.y[0], b.z[1] - b.z[0]), new THREE.MeshStandardNodeMaterial({ color: 0x6d5a48, roughness: 0.9 })); mesh.position.set((b.x[0] + b.x[1]) / 2, (b.y[0] + b.y[1]) / 2, (b.z[0] + b.z[1]) / 2); (b.what === 'balcony' ? before : inner).add(mesh); }
    for (let y = LADDER.y0; y < LADDER.y1; y += 0.3) { const r = new THREE.Mesh(new THREE.BoxGeometry(LADDER.half * 2, 0.04, 0.05), new THREE.MeshStandardNodeMaterial({ color: 0x3f3a36 })); r.position.set(LADDER.x, y, LADDER.z); before.add(r); }
    scene.add(inner, outer, before);
    return { draw(dt) { lens.update(dt, c.inside && !c.ended, underBalcony(c.hero.pos.y)); page.cam.shot.boom = lens.boom(innerWidth / innerHeight); outer.visible = !c.inside; /* (the lens comes up through the balcony with him: it is not there until he is over its floor) */ before.visible = !c.inside || !underBalcony(c.hero.pos.y - 0.6); } };
  },
}];
