// His left hand from the cut in the corridor until Doctor Lin has stitched it (missions/m11-m15.md, M14, part 2): the end of his scarf wound round it, and a grip
// that is weaker, so that the hook slips once in a while. It slips off whoever he throws it at, before it has pulled anybody: he never hangs on it then, and
// nowhere does a slip mean a fall. Only in this mission, and gone with every beat that sets it.
import * as THREE from 'three/webgpu';
import type { Extra, Game } from '../../../pages/one/types';
import { RULES } from '../../combat/data';
import type { Anchor, Vec } from '../../core/hook';
import { once } from '../m2/talks';
import { cityOf } from './where';

export const GRIP = { /** the first throw after the cut slips, and then every so many */ every: 4, /** s: the hook flies there, and falls */ flies: 0.11, falls: 0.42 } as const;
/** counts his throws: true, this one slips */
export class Slips { n = 0; next(): boolean { return this.n++ % GRIP.every === 0; } }
const slips = new Slips(), RED = [0.36, 0.03, 0.018] as const, BLOOD = [0.085, 0.004, 0.003] as const;

/** How far his gloved left hand reaches from the middle of the wraps, at that angle and so far along it: measured on his body. In the frame of the held handle: +y out of the fist at the
 *  thumb, +z the knuckles, +x the back of the hand. It is thicker on the little finger's side, and narrower there at the knuckles */
export const PALM = { x: 0.029, y: -0.012, out: (a: number, z: number): THREE.Vector3 => { const c = Math.cos(a), s = Math.sin(a), k = 1 - 0.16 * Math.max(0, -s) * Math.min(1, Math.max(0, (z + 0.024) / 0.036)); return new THREE.Vector3(PALM.x + k * c * (c < 0 ? 0.029 : 0.036 - 0.003 * s), PALM.y + k * s * (s > 0 ? 0.052 : 0.054), z); } } as const;
const TURNS = 3, LONG = 0.085;
/** a band of cloth: `to` tells for each step along it where its middle is, how wide and which way it lies, and how bloody it is */
function band(many: number, to: (t: number) => { p: THREE.Vector3; side: THREE.Vector3; out: THREE.Vector3; blood: number }): THREE.BufferGeometry {
  const at: number[] = [], colour: number[] = [], index: number[] = [], wide = 6;
  for (let i = 0; i <= many; i++) { const { p, side, out, blood } = to(i / many); for (let j = 0; j <= wide; j++) { const u = j / wide - 0.5, q = p.clone().addScaledVector(side, u).addScaledVector(out, 0.0035 * (1 - 4 * u * u) + 0.0012 * Math.sin(i * 0.9 + j * 2.1)), k = blood * (0.75 + 0.25 * Math.sin(i * 1.7 + j)), dye = 0.8 + 0.2 * Math.sin(j * 2.6 + i * 0.35); at.push(q.x, q.y, q.z); for (let c = 0; c < 3; c++) colour.push((RED[c] * (1 - k) + BLOOD[c] * k) * dye); } }
  for (let i = 0; i < many; i++) for (let j = 0; j < wide; j++) { const a = i * (wide + 1) + j, b = a + wide + 1; index.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3)); g.setIndex(index); g.computeVertexNormals(); return g;
}
const turn = (t: number): THREE.Vector3 => { const a = t * TURNS * Math.PI * 2, p = PALM.out(a, -0.04 + 0.046 * t + 0.003 * Math.sin(a * 2)); p.x += Math.cos(a) * 0.002 * t; p.y += Math.sin(a) * 0.002 * t; return p; };
/** three turns round the palm, from the wrist to the knuckles. The cut lies across the palm: there it has come through */
export const wound = (): THREE.BufferGeometry => band(96, (t) => { const a = t * TURNS * Math.PI * 2; return { p: turn(t), side: new THREE.Vector3(0, 0.003 * Math.cos(a), 0.027), out: new THREE.Vector3(Math.cos(a), 0.6 * Math.sin(a), 0).normalize(), blood: Math.max(0, -Math.cos(a)) ** 0.7 }; });
/** the short end, from the back of the hand: it hangs along its +z */
const loose = (): THREE.BufferGeometry => band(14, (t) => ({ p: new THREE.Vector3(0.004 + 0.006 * Math.sin(t * 2.4), 0, LONG * t), side: new THREE.Vector3(0.006 * t, 0.026 - 0.004 * t, 0), out: new THREE.Vector3(1, 0, 0), blood: 0.35 * (1 - t) }));
const Z = new THREE.Vector3(0, 0, 1);

class Hand implements Extra {
  private readonly cloth = new THREE.Mesh(wound(), new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.94, side: THREE.DoubleSide })); private readonly end = new THREE.Mesh(loose(), this.cloth.material); private readonly down = new THREE.Vector3(); private readonly turned = new THREE.Quaternion();
  private readonly line = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 1, 6).rotateX(Math.PI / 2), new THREE.MeshStandardNodeMaterial({ color: 0x8b8172, roughness: 0.8 }));
  private t = -1; private readonly goal = new THREE.Vector3(); private readonly from = new THREE.Vector3(); private readonly tip = new THREE.Vector3(); private floor = 0;
  constructor(private readonly game: Game) {
    this.end.position.copy(turn(1)); this.cloth.add(this.end); this.cloth.castShadow = this.cloth.receiveShadow = this.end.castShadow = this.end.receiveShadow = true; this.cloth.visible = this.line.visible = false; this.line.frustumCulled = false; game.him.sockets?.gripL.add(this.cloth); game.scene.add(this.line); game.extras.add(this);
  }
  set bound(on: boolean) { this.cloth.visible = on; }
  /** the hook goes out to that place, takes hold of nothing, and falls */
  slip(to: Vec): void { this.t = 0; this.goal.set(to.x, to.y, to.z); this.floor = this.game.hero.pos.y + 0.03; this.game.sound('grapple_zip', this.game.hero.pos); }
  draw(dt: number): void {
    // (the short end hangs, however he holds the hand; only never through it)
    if (this.cloth.visible) { const { down } = this; down.set(0, -1, 0).applyQuaternion(this.cloth.getWorldQuaternion(this.turned).invert()); down.x = Math.max(0.05, down.x); this.end.quaternion.slerp(this.turned.setFromUnitVectors(Z, down.normalize()), 1 - Math.exp(-dt * 9)); }
    this.line.visible = this.t >= 0; if (this.t < 0) return; const was = this.t; this.t += dt; const { flies, falls } = GRIP, out = Math.min(1, this.t / flies), down = Math.max(0, (this.t - flies) / falls); if (was < flies && this.t >= flies) this.game.sound('step_stone', this.goal); if (down >= 1) { this.t = -1; return; }
    const { from, tip } = this, hand = this.game.him.sockets?.gripL; if (hand) hand.getWorldPosition(from); else from.set(this.game.hero.pos.x, this.game.hero.pos.y + 1, this.game.hero.pos.z);
    // (just short of him it comes off, and drops as he pulls it in)
    tip.copy(from).lerp(this.goal, out * 0.94 * (1 - 0.55 * down)); tip.y += (this.floor - tip.y) * down * down; const { line } = this; line.position.copy(from).lerp(tip, 0.5); line.scale.set(1, 1, Math.max(0.01, from.distanceTo(tip))); line.lookAt(tip);
  }
  stop(): void { this.cloth.removeFromParent(); this.line.removeFromParent(); }
}
/** made as the place opens, unseen, so that no fight waits for a shader */
export const hand = once((game: Game) => new Hand(game));

/** The cloth is round his hand from now on; and with `weak` the hook slips. What it gives back ends both, and has to be called on every way out. `fresh`: he has cut himself just now */
export function bound(of: Game, o: { weak?: boolean; fresh?: boolean } = {}): () => void {
  const game = cityOf(of); // (his hand is the city's, whatever room he is in)
  const h = hand(game), { hero, fight } = game; h.bound = true; if (o.fresh) slips.n = 0; if (!o.weak) return () => { h.bound = false; }; const was = hero.moreHooks;
  const mine = (eye: Vec): readonly Anchor[] => was(eye).map((a) => (a.take ? { ...a, take: () => { if (slips.next()) { fight.fighter.hookCool = RULES.hookRest * 0.5; fight.fighter.hookFoe = null; h.slip(a); } else a.take!(); } } : a));
  hero.moreHooks = mine; return () => { h.bound = false; if (hero.moreHooks === mine) hero.moreHooks = was; };
}
