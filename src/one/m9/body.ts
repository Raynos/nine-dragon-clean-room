// Lady Sung as she is seen in her two bets: how she stands and cuts, where she looks, and what catches the light when she means it.
// A lie and a true cut begin alike. What differs is her head, and it must be seen from two and a half metres on a phone: at his sword it is turned well
// aside; at him it comes round, and in that moment her glasses flash, and in the first bet both her wrists.
import * as THREE from 'three/webgpu';
import type { Game } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { SUNG_BODY, sungThings, type SungThings } from '../../foes/bosses/sung-body';
import { inChest as keys, type At, type P3 } from '../../foes/clips/key';
import { MORE, type Blow } from '../../hero/anim/blows';
import type { Hero } from '../../hero/hero';
import { FoeBody } from '../../yard/bodies';
import type { SungFight, SungMind } from './sung';

// ---------------------------------------------------------------- her clips
const rest = (t: number, d = 0): At => ({ t, hand: [-0.2, -0.16 + d, 0.36], to: [0.12, 0.5, 0.85], trunk: [-20, -14, 3, 0], hips: [0, 0.05 + d, 0], off: [0.13, -0.3, -0.1] });
/** her sleeve goes up: how every one of them begins */
const LIFTS: At = { t: 0.42, hand: [-0.3, 0.26, 0.14], to: [-0.1, 0.92, -0.2], trunk: [-26, -20, 0, 0], hips: [-0.05, 0.07, -0.02], off: [0.16, -0.16, 0.12] }, HIGH: At = { ...LIFTS, t: 0.78, hand: [-0.32, 0.32, 0.08], to: [-0.12, 0.85, -0.45], trunk: [-29, -23, -2, 0] };
const steps: Blow['steps'] = [{ foot: 'R', from: 0.5, to: 1, at: [-0.12, 0.46, -0.05], lift: 0.05 }, { foot: 'R', from: 2.3, to: 2.8, at: 'home', lift: 0.05 }];
const lands = (hand: P3, to: P3, bend: number, low: number): Blow => ({
  keys: keys([
    rest(0), LIFTS, HIGH, { t: 1, hand, to, trunk: [20, 16, bend, 0], hips: [0.2, low, 0.01], off: [0.22, -0.18, -0.12] }, { t: 1.4, hand: [hand[0] + 0.24, hand[1] - 0.1, hand[2] - 0.12], to: [0.85, to[1], 0.4], trunk: [28, 24, bend, 0], hips: [0.2, low, 0.02], off: [0.22, -0.18, -0.16] },
    { t: 2.2, hand: [0.06, -0.16, 0.36], to: [0.7, 0.2, 0.6], trunk: [12, 10, bend * 0.6, 0], hips: [0.1, low * 0.7, 0], off: [0.18, -0.24, -0.1] }, rest(3),
  ]), steps,
});
/** there and back, and nothing else */
const holds = (a: At, b: Partial<At>, loop: number): Blow => ({ keys: keys([{ ...a, t: 0 }, { ...a, ...b, t: 1.5 }, { ...a, t: 3 }]), steps: [], loop });
export const SUNG_CLIPS: Readonly<Record<string, Blow>> = {
  sung_rest: { keys: keys([rest(0), rest(1.5, -0.012), rest(3)]), steps: [], loop: 3.4 },
  /** the blade starts down, stops short of his, and is back beside her ear */
  sung_lie: {
    keys: keys([
      rest(0), LIFTS, HIGH, { t: 0.93, hand: [-0.2, 0.18, 0.36], to: [0, 0.35, 0.95], trunk: [-8, -6, 7, 0], hips: [0.07, 0.09, 0], off: [0.18, -0.18, 0.02] },
      { t: 1.05, hand: [-0.27, 0.26, 0.2], to: [-0.08, 0.9, 0.2], trunk: [-22, -17, 1, 0], hips: [0, 0.07, 0], off: [0.16, -0.16, 0.1] }, { ...HIGH, t: 1.5 }, rest(3),
    ]), steps: [],
  },
  sung_head: lands([-0.06, 0.2, 0.56], [0.1, 0.12, 1], 10, 0.12), sung_arm: lands([-0.04, -0.02, 0.58], [0.35, -0.05, 1], 14, 0.16), sung_leg: lands([-0.06, -0.32, 0.5], [0.2, -0.55, 0.9], 30, 0.28),
  /** turned aside: her arm is out wide, and all of her front is his */
  sung_open: holds({ t: 0, hand: [-0.52, 0.02, 0.06], to: [-0.9, 0.3, -0.2], trunk: [-14, -12, -6, 4], hips: [-0.08, 0.08, -0.03], off: [0.34, -0.12, 0.06] }, { hand: [-0.5, -0.04, 0.1], trunk: [-12, -10, -3, 3] }, 1.4),
  /** she has gone for a blow that is not there: across to her left, her right side bare */
  sung_fooled: holds({ t: 0, hand: [0.24, 0.2, 0.32], to: [0.5, 0.8, 0.2], trunk: [34, 26, 4, 0], hips: [0.02, 0.1, 0.07], off: [0.3, -0.1, 0.12] }, { hand: [0.27, 0.22, 0.3], trunk: [38, 28, 5, 0] }, 1.2),
  /** the point of her sword at the floor: the first blow is his */
  sung_offers: holds({ t: 0, hand: [-0.3, -0.36, 0.14], to: [-0.15, -0.9, 0.35], trunk: [-6, -4, 2, 0], hips: [0, 0.05, 0], off: [0.2, -0.36, 0.06] }, { hand: [-0.3, -0.35, 0.15], trunk: [-6, -4, 3, 0] }, 3.6),
};
Object.assign(MORE, SUNG_CLIPS);

// ---------------------------------------------------------------- what catches the light
/** a flash as a lens sees one: a hot middle and four thin arms */
let star: THREE.Texture | null = null;
function flash(): THREE.Mesh {
  if (!star) {
    const n = 64, d = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const a = Math.abs((x + 0.5) / n - 0.5) * 2, b = Math.abs((y + 0.5) / n - 0.5) * 2, k = Math.exp(-(a * a + b * b) * 26) + 0.75 * Math.exp(-a * 34) * Math.max(0, 1 - b) ** 2 + 0.75 * Math.exp(-b * 34) * Math.max(0, 1 - a) ** 2, i = (y * n + x) * 4; d[i] = d[i + 1] = d[i + 2] = Math.min(255, 255 * k); d[i + 3] = 255; }
    star = new THREE.DataTexture(d, n, n); star.magFilter = star.minFilter = THREE.LinearFilter; star.needsUpdate = true;
  }
  const m = new THREE.MeshBasicNodeMaterial({ map: star, color: new THREE.Color(4.2, 3.4, 2.1), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false }), o = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m); o.frustumCulled = false; o.renderOrder = 20; o.name = 'a flash'; o.scale.setScalar(0.001); return o;
}

/** where she is looking, as a point in the world */
export function sees(eyes: SungMind['look']['eyes'], h: Vec, facing: number): Vec {
  // (his right hand is at -cos, +sin of his facing. Further out than the sword really is: the head has to be seen to turn)
  const s = Math.sin(facing), c = Math.cos(facing), at = (right: number, y: number): Vec => ({ x: h.x - c * right, y: h.y + y, z: h.z + s * right });
  return eyes === 'sword' ? at(1.5, 0.75) : eyes === 'arm' ? at(-0.3, 1.2) : eyes === 'leg' ? at(0, 0.2) : at(0, 1.62);
}
export class SungBody {
  readonly body: FoeBody; readonly group = new THREE.Group(); readonly things: SungThings; /** out of the picture: somebody else is drawn for her */ away = false;
  private readonly flashes: { mesh: THREE.Mesh; on: THREE.Object3D; big: number }[] = []; private since = Infinity; private name = 'sung_lie'; private readonly p = new THREE.Vector3();
  constructor(private readonly w: SungFight, private readonly game: Game) {
    this.body = new FoeBody(w.foe, 'npc', { ...SUNG_BODY, holds: true }); const hero: Hero = this.body.body; this.things = sungThings(hero); this.things.bracelets.visible = w.o.bet === 1; const shines = (on: THREE.Object3D, big: number): void => { const mesh = flash(); this.group.add(mesh); this.flashes.push({ mesh, on, big }); };
    shines(this.things.lenses[0], 0.27); if (w.o.bet === 1) for (const o of this.things.wrists) shines(o.children[1], 0.42);
    this.group.add(hero.group); const { update } = hero;
    hero.update = (dt, st = null): void => { if (st) this.poses(dt, st); update.call(hero, dt, st); };
  }
  private poses(dt: number, st: NonNullable<Parameters<Hero['update']>[1]>): void {
    const { mind, o, touches } = this.w, { look, row, hop } = mind, h = this.game.hero; this.since += dt; st.action = null; st.clip = null; st.blow = null; st.mode = 'move';
    if (row) { const s = row.strokes[row.i], k = 1 - Math.max(0, row.left) / row.of; this.name = s.true ? `sung_${s.at}` : 'sung_lie'; st.clip = { name: this.name as never, u: Math.min(0.999, row.i ? 0.3 + 0.7 * k : k) }; this.since = 0; }
    else if (look.stance !== 'open' && look.stance !== 'fooled' && this.since < 0.7) st.clip = { name: this.name as never, u: 1 + (2 * this.since) / 0.7 };
    if (mind.acts) { if (look.stance === 'sits') { st.mode = 'sit'; st.seat = 0.45; st.stance = null; } else st.stance = (look.stance === 'walks' ? 'sung_offers' : 'sung_rest') as never; st.lookAt = look.stance === 'sits' ? { x: h.pos.x * 0.2, y: 0.8, z: st.pos.z + 0.6 } : { x: h.pos.x, y: h.pos.y + 1.6, z: h.pos.z }; st.face = null; return; }
    st.stance = (look.stance === 'open' ? (o.first === 'his' && !touches && mind.open > 1.2 ? 'sung_offers' : 'sung_open') : look.stance === 'fooled' ? 'sung_fooled' : 'sung_rest') as never;
    if (hop) { st.grounded = false; st.clip = null; }
    st.lookAt = sees(look.eyes, h.pos, h.facing); st.face = look.eyes === 'sword' ? { squint: 0.25 } : row ? { browDown: 0.35, squint: 0.35 } : null;
  }
  draw(dt: number, him: Vec): void {
    this.body.draw(dt, him, ''); this.body.body.group.visible = !this.away; const k = this.away ? 0 : this.w.mind.look.flash, cam = this.game.camera; this.body.body.group.updateMatrixWorld(true);
    this.things.shine.glass.emissiveIntensity = 6 * k; this.things.shine.gold.emissiveIntensity = 2.5 * k;
    // (toward the lens by a hand, so that nothing of her own stands before it)
    for (const { mesh, on, big } of this.flashes) {
      on.getWorldPosition(this.p); const d = this.p.distanceTo(cam.position); this.p.lerp(cam.position, Math.min(0.2, 0.16 / d)); mesh.position.copy(this.p); mesh.quaternion.copy(cam.quaternion); // (in every picture, however small: its shader is made before it is needed)
           mesh.scale.setScalar(Math.max(0.001, big * Math.sin(Math.min(1, k) * Math.PI * 0.5) * Math.min(2, d / 3)));
    }
  }
}
