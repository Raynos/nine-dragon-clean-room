// The supper basket of the stairs over Coffin Row: it waits at the hoist for whoever comes near, sets off as he does, and goes down past every railing with its lantern under it. By formula, in five draws.
import * as THREE from 'three/webgpu';
import type { Extra, Game } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { HOIST, LOW, on, TOP } from './homes';

/** m/s down (the walk by keys needs 65 s for the 250 m of stairs), and back up again */ export const DOWN = .95, UP = 3.2;
/** how high its rope is tied when it stands: over the railing at the top, and at the foot */ export const HANGS = { top: TOP + 2.75, low: LOW + 2.1 } as const;
/** s it waits at the foot before it goes up, and at the top when nobody is near */ const EATS = 14, IDLE = 25;
const [HX, , HZ] = on(TOP, HOIST.a, 1.6);
/** Where the basket is, without a picture */
export class Basket {
  y: number = HANGS.top; /** -1 down, 1 up, 0 it stands */ goes: -1 | 0 | 1 = 0; private waits = 0; private near = false;
  tick(dt: number, him: Vec): void {
    const d = Math.hypot(him.x - HX, him.z - HZ) + (Math.abs(him.y - TOP) > 1.5 ? 99 : 0);
    // (it comes up to him who stands at the hoist, wherever it is)
    if (d < 3.2) { this.near = true; this.goes = this.y < HANGS.top ? 1 : 0; }
    else if (this.near && d > 4) { this.near = false; if (this.y > HANGS.top - 6) this.goes = -1; }
    if (this.goes) { this.y += dt * (this.goes < 0 ? -DOWN : UP); this.waits = 0; if (this.y <= HANGS.low) { this.y = HANGS.low; this.goes = 0; } else if (this.y >= HANGS.top) { this.y = HANGS.top; this.goes = 0; } return; }
    if (this.near) return; this.waits += dt; if (this.waits > (this.y < HANGS.top ? EATS : IDLE)) this.goes = this.y < HANGS.top ? 1 : -1;
  }
}
/** s it takes from the hoist to the foot */ export const TAKES = (HANGS.top - HANGS.low) / DOWN;

const lathe = (line: readonly (readonly [number, number])[], n = 18): THREE.LatheGeometry => new THREE.LatheGeometry(line.map(([r, y]) => new THREE.Vector2(r, y)), n);
/** a wide basket on three cords, its cloth and three bowls, hung from zero */
function wicker(): THREE.BufferGeometry {
  const p: number[] = [], n: number[] = [], c: number[] = [], add = (g: THREE.BufferGeometry, tint: number, m = new THREE.Matrix4()): void => { const q = (g.index ? g.toNonIndexed() : g).applyMatrix4(m), a = q.getAttribute('position'), b = q.getAttribute('normal'), t = new THREE.Color(tint); for (let i = 0; i < a.count; i++) { const k = tint === 0xa8743a ? .78 + .22 * Math.cos(a.getY(i) * 90) : 1; p.push(a.getX(i), a.getY(i), a.getZ(i)); n.push(b.getX(i), b.getY(i), b.getZ(i)); c.push(t.r * k, t.g * k, t.b * k); } };
  add(lathe([[0, -1.5], [.3, -1.5], [.34, -1.42], [.37, -1.34], [.4, -1.26], [.43, -1.18], [.45, -1.1], [.48, -1.09], [.48, -1.05], [.44, -1.05], [.4, -1.16], [0, -1.18]]), 0xa8743a); add(lathe([[.42, -1.06], [.3, -1.0], [0, -1.02]], 9), 0xb8301f);
  for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3, x = Math.sin(a), z = Math.cos(a), at = new THREE.Matrix4().makeTranslation(x * .2, -1.02, z * .2); add(lathe([[0, 0], [.07, 0], [.13, .1], [.14, .11], [.1, .15], [.03, .17], [.03, .2], [0, .2]], 12), [0xe8e2d2, 0x7fa3a0, 0xd8a24a][i]!, at);
    const cord = new THREE.CylinderGeometry(.009, .009, 1.14, 5), lean = new THREE.Matrix4().compose(new THREE.Vector3(x * .23, -.53, z * .23), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-x * .46, 1.06, -z * .46).normalize()), new THREE.Vector3(1, 1, 1)); add(cord, 0x8a6a3c, lean); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g;
}
export interface Supper { group: THREE.Group; draw(dt: number): void; begin(game: Game): Extra; end(): void }
export function supper(): Supper {
  const group = new THREE.Group(), hangs = new THREE.Group(), it = new Basket(), [x, , z] = on(TOP, HOIST.a, HOIST.out), wheelAt = TOP + HOIST.wheel; group.name = 'the supper basket'; let t = 0;
  const straw = new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: .85, side: THREE.DoubleSide }), paper = new THREE.MeshStandardNodeMaterial({ color: 0xc8481c, emissive: 0xff7a2a, emissiveIntensity: .7, roughness: .8 }), hemp = new THREE.MeshStandardNodeMaterial({ color: 0x8a6a3c, roughness: .95 }), iron = new THREE.MeshStandardNodeMaterial({ color: 0x4c5654, metalness: .7, roughness: .5 });
  const basket = new THREE.Mesh(wicker(), straw), lantern = new THREE.Mesh(lathe([[0, -1.56], [.09, -1.57], [.17, -1.64], [.19, -1.73], [.17, -1.82], [.09, -1.89], [0, -1.9]]), paper), rope = new THREE.Mesh(new THREE.CylinderGeometry(.014, .014, 1, 5).translate(0, .5, 0), hemp);
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(.16, .035, 6, 18), iron), spokes = new THREE.Mesh(new THREE.BoxGeometry(.3, .03, .03), iron); wheel.add(spokes); wheel.position.set(x, wheelAt, z); wheel.rotation.order = 'YXZ'; hangs.add(basket, lantern); group.add(hangs, rope, wheel);
  for (const m of [basket, lantern]) m.castShadow = true;
  const lay = (): void => { const w = Math.sin(t * .9) * .012; hangs.position.set(x, it.y, z); hangs.rotation.set(w, t * .11, w * .7); rope.position.set(x, it.y, z); rope.scale.y = Math.max(.05, wheelAt - .1 - it.y); wheel.rotation.set(0, 45 * Math.PI / 180, it.y / .16); }; lay();
  return {
    group, draw(dt) { t += dt; lay(); },
    begin(game) { let was = 0; return { tick(dt) { it.tick(dt, game.hero.pos); if (it.goes !== was) { was = it.goes; game.sound('bell', { x, y: it.y, z }); } }, stop: () => undefined }; },
    end() { for (const m of [basket, lantern, rope, wheel, spokes]) m.geometry.dispose(); for (const m of [straw, paper, hemp, iron]) m.dispose(); },
  };
}
