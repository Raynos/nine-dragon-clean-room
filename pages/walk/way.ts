// The way to a place, drawn on the ground: the trip over gates in blue, and the part he can walk now, corner by corner, in yellow.
import * as THREE from 'three/webgpu';
import type { Vec } from '../../src/core/hook';
import type { Page } from '../../src/page/engine';
import type { Ways } from '../../src/ways/bundle';
import type { Leg } from '../../src/ways/gates';
import { TileNav } from '../../src/ways/nav';
import { cellOf } from '../../src/core/space';

const EVERY = 30;
export function showWay(page: Page, goal: Vec, ways: Ways): void {
  const line = (hex: number, up: number) => {
    const l = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicNodeMaterial({ color: hex, depthTest: false })); l.frustumCulled = false; l.renderOrder = 9; page.drawing.scene.add(l);
    return (p: readonly Vec[]) => { l.geometry.dispose(); l.geometry = new THREE.BufferGeometry().setFromPoints(p.map((q) => new THREE.Vector3(q.x, q.y + up, q.z))); l.visible = p.length > 1; };
  };
  const trip = line(0x3aa0ff, 0.25), walk = line(0xffd23a, 0.15);
  // the goal's piece of ground, asked of its own tile: it need not be in
  const one = new TileNav(), id = cellOf(goal.x, goal.y, goal.z), t = ways.tile(id); if (t) one.put(id, t);
  const key = one.pieceAt(goal); let n = 0, legs: Leg[] | null = null;
  page.ticks.push(() => {
    const { hero, nav } = page; if (n++ % EVERY || !hero.grounded || !key) return;
    legs = nav.trip(hero.pos, goal, key); if (!legs) { trip([]); walk([]); return; }
    trip([hero.pos, ...legs.flatMap((l) => (l.then ? [l.at, l.then] : [l.at]))]);
    // to the farthest of the next few gates that is on ground that is in
    if (nav.waiting) return;
    const from = { ...hero.pos }, near = legs.slice(0, 3).reverse().find((l) => nav.nearest(l.at)); if (near) nav.ask(from, near.at, (way) => { walk(way ? [from, ...way] : []); });
  });
}
