// Lady Sung as she is seen in her two bets: how she stands and cuts, where she looks, and what catches the light when she means it.
// A lie and a true cut begin alike. What differs is her head, and it must be seen from two and a half metres on a phone: at his sword it is turned well
// aside; at him it comes round, and in that moment her glasses flash, and in the first bet both her wrists.
import * as THREE from 'three/webgpu';
import type { Game } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { SUNG_BODY, sungThings, type SungThings } from '../../foes/bosses/sung-body';
import type { Hero } from '../../hero/hero';
import { FoeBody } from '../../yard/bodies';
import { headed } from '../standing';
import { SUNG, type SungFight, type SungMind } from './sung';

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
export function sees(eyes: SungMind['look']['eyes'], h: Vec, facing: number, aside = 1.5): Vec {
  // (his right hand is at -cos, +sin of his facing. Further out than the sword really is: the head has to be seen to turn)
  const s = Math.sin(facing), c = Math.cos(facing), at = (right: number, y: number): Vec => ({ x: h.x - c * right, y: h.y + y, z: h.z + s * right });
  return eyes === 'sword' ? at(aside, 0.75) : eyes === 'arm' ? at(-0.3, 1.2) : eyes === 'leg' ? at(0, 0.2) : at(0, 1.62);
}
export class SungBody {
  readonly body: FoeBody; readonly group = new THREE.Group(); readonly things: SungThings; /** out of the picture: somebody else is drawn for her */ away = false;
  private readonly flashes: { mesh: THREE.Mesh; on: THREE.Object3D; big: number }[] = []; private since = Infinity; private pays = 0; private name = 'sung_lie'; private readonly p = new THREE.Vector3();
  constructor(private readonly w: SungFight, private readonly game: Game) {
    this.body = new FoeBody(w.foe, 'npc', { ...SUNG_BODY, holds: true }); const hero: Hero = this.body.body; this.things = sungThings(hero, 'head'); if (typeof document !== 'undefined') void headed(hero, 'sung'); this.things.bracelets.visible = w.o.bet === 1; const shines = (on: THREE.Object3D, big: number): void => { const mesh = flash(); this.group.add(mesh); this.flashes.push({ mesh, on, big }); };
    shines(this.things.lenses[0], 0.27); if (w.o.bet === 1) for (const o of this.things.wrists) shines(o.children[1], 0.42);
    this.group.add(hero.group); const { update } = hero;
    hero.update = (dt, st = null): void => { if (st) this.poses(dt, st); update.call(hero, dt, st); };
  }
  private poses(dt: number, st: NonNullable<Parameters<Hero['update']>[1]>): void {
    const { mind, o, touches } = this.w, { look, row, hop } = mind, h = this.game.hero; this.since += dt; st.action = null; st.clip = null; st.blow = null; st.mode = 'move';
    if (row) { const s = row.strokes[row.i], k = 1 - Math.max(0, row.left) / row.of; this.name = s.true ? `sung_${s.at}` : 'sung_lie'; st.clip = { name: this.name as never, u: Math.min(0.999, row.i ? 0.3 + 0.7 * k : k) }; this.since = 0; }
    else if (look.stance !== 'open' && look.stance !== 'fooled' && this.since < 0.7) st.clip = { name: this.name as never, u: 1 + (2 * this.since) / 0.7 };
    if (mind.acts) { if (look.stance === 'sits') { st.mode = 'sit'; st.seat = 0.45; st.stance = null; } else st.stance = (look.stance === 'walks' ? 'sung_offers' : 'sung_rest') as never; st.lookAt = look.stance === 'sits' ? { x: st.pos.x + (h.pos.x - st.pos.x) * 0.2, y: st.pos.y + 0.8, z: st.pos.z + 0.6 } : { x: h.pos.x, y: h.pos.y + 1.6, z: h.pos.z }; st.face = null; return; }
    // (how she lies with her guard and how she looks out for a lie is told by all of her, and not by her head alone: that is too small on a phone)
    st.stance = (mind.bluff > 0 && look.stance === 'open' ? 'sung_baits' : mind.watches && look.stance === 'waits' ? 'sung_watches' : look.stance === 'open' ? (o.first === 'his' && !touches && mind.open > 1.2 ? 'sung_offers' : 'sung_open') : look.stance === 'fooled' ? 'sung_fooled' : 'sung_rest') as never;
    // (after a touch: her glasses put straight, and a nod. Over a table: her left hand on it, her legs drawn up as over a railing)
    this.pays = look.stance === 'pays' ? this.pays + dt : 0; if (this.pays > 0 && !row) st.clip = { name: 'sung_pays' as never, u: Math.min(3, (3 * this.pays) / 1.7) };
    if (hop) { st.grounded = false; st.mode = 'vault'; st.clip = { name: 'sung_hop' as never, u: Math.min(3, (3 * hop.t) / SUNG.hop.secs) }; }
    st.lookAt = sees(look.eyes, h.pos, h.facing, mind.bluff > 0 ? 3.2 : 1.5); st.face = look.eyes === 'sword' ? { squint: 0.25 } : row ? { browDown: 0.35, squint: 0.35 } : null;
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
