// Mission 20, the switch (missions/m16-m20.md, M20, "Step 8"): two buttons, one under each of his hands, and he holds both. If he held out a hand he has one, and the other side goes down
// by itself. Half a minute, and no word:
//
//   it leaves COMPANY        the last three engines are cut off, and go on turning by their own weight
//   it touches STATION       the five seconds start, and nothing lights. Whoever lets go now has it taken back up, and starts from the top
//   two and a half           it falls the last hand's width into the catch. One clack, and no button does anything any more
//   three, four              nothing glows. One low note, a very long way down
//   five                     one street, at the very bottom. On the rim the engines stop, one, two, three
import * as THREE from 'three/webgpu';
import type { Beat, Game, Lens, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { clamp, lerp } from '../../core/rng';
import type { HeroState } from '../../hero/state';
import { once } from '../m2/talks';
import { ROOF, roofOf } from '../roof/roof';
import { shot } from '../standing';
import { AT, hand, stands } from './both-hands';
import { atTheIron, goesDown, SHE, type Chose } from './end';
import { Tags, type Tag } from './tags';
import { onPaper, topOf, UP } from './up';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z }), EAST = Math.PI / 2, { lever: L } = ROOF;
export const PULL = { /** s from the top until it touches; and back up */ down: 1.3, back: 0.55, /** s since it has touched: as long as Master Ren had, and half a second more */ catches: 2.5, note: 3, street: 5, /** one engine after the other */ stops: [6, 7.4, 8.8] as const, over: 10.6, /** a part of the way: it has left COMPANY */ leaves: 0.12 } as const;
/** the lever and the five seconds, with no renderer and no buttons */
export class Pull {
  /** 0 up, 1 it touches, 2 in the catch */ k = 0; /** s since it has touched; below 0: it does not */ s = -1; caught = false; /** how often the weight has taken it back up after it had touched */ lost = 0; /** the engines are cut off */ cut = false;
  get over(): boolean { return this.s >= PULL.over; }
  /** Includes the time on the stop before it clicks into the catch. */
  get progress(): number { return this.caught ? 1 : (this.k * PULL.down + Math.max(0, this.s)) / (PULL.down + PULL.catches); }
  tick(dt: number, held: boolean): void {
    if (this.caught) { this.s += dt; this.k = Math.min(2, this.k + dt / 0.12); return; }
    if (!held) { if (this.s >= 0) this.lost++; this.s = -1; this.k = Math.max(0, this.k - dt / PULL.back); if (this.k < PULL.leaves) this.cut = false; return; }
    if (this.k < 1) { this.k = Math.min(1, this.k + dt / PULL.down); if (this.k > PULL.leaves) this.cut = true; if (this.k < 1) return; this.s = 0; return; }
    this.s += dt; if (this.s >= PULL.catches) this.caught = true;
  }
}

const REDS = 140;
/** the bottom pen: out of the stain and up over the ruled lines. How far it got before stays on the paper */
export const pen = once((game: Game) => {
  const at = (k: number): Vec => onPaper(0.47 + 0.5 * k, 0.24 + 0.68 * k ** 0.75), p = new Float32Array((REDS + 1) * 6), index: number[] = []; for (let i = 0; i <= REDS; i++) { const a = at(i / REDS); p.set([a.x, a.y - 0.0035, a.z, a.x, a.y + 0.0035, a.z], i * 6); if (i < REDS) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setIndex(index); const line = new THREE.Mesh(g, new THREE.MeshBasicNodeMaterial({ color: 0x9a2015, side: THREE.DoubleSide })), nib = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.008, 0.05), new THREE.MeshStandardNodeMaterial({ color: 0x2a2a2c, roughness: 0.4, metalness: 0.7 })); line.name = 'the new line'; line.frustumCulled = nib.frustumCulled = false; line.visible = nib.visible = false; game.scene.add(line, nib); let most = 0;
  return { at, /** where the pen is now, 0 to 1 */ draws(k: number): void { most = Math.max(most, k); line.visible = nib.visible = true; g.setDrawRange(0, Math.floor(most * REDS) * 6); const a = at(k); nib.position.set(a.x - 0.012, a.y, a.z); }, away(): void { most = 0; line.visible = nib.visible = false; } };
});

/** where his two hands are on it, and hers beside him */
const both = (game: Game, k: number, shared: boolean, weight = 1): HeroState['contact'] => { const g = roofOf(game).grip(Math.min(1.99, k)); return { weight, ...(shared ? { left: hand(V(g.x, g.y, g.z - 0.27)), right: hand(V(g.x, g.y, g.z - 0.08)) } : { left: hand(V(g.x, g.y, g.z - 0.2)), right: hand(V(g.x, g.y, g.z + 0.2)) }), lean: 0.2 + 0.7 * Math.min(1, k) }; };
/** the iron comes down nearly to the stones: whoever holds it steps back from it, and goes down with it */ export const down = (k: number): { x: number; dips: number } => { const u = Math.min(1, k); return { x: AT.x - 0.5 * u * u, dips: u * u }; };
export const his = (game: Game, k: number, shared: boolean, weight = 1): HeroState => { const { x, dips } = down(k); return stands(V(x, 0, shared ? AT.z - 0.24 : AT.z), EAST, { armed: false, dips, contact: both(game, k, shared, weight) }); };
export function hersOn(game: Game, k: number, chosen: Chose): void { if (chosen !== 'hand') return; const her = atTheIron(game, chosen), g = roofOf(game).grip(Math.min(1.99, k)), { x, dips } = down(k); her.put(V(x, 0, AT.z + 0.42), EAST); her.st.dips = dips; her.hand = { at: V(g.x, g.y, g.z + 0.22), side: 'left' }; }

export const leverOf = (chosen: () => Chose): Beat => ({ game }) => {
  const which = chosen(), shared = which === 'hand', roof = roofOf(game), top = topOf(game.id), pull = new Pull(), was = game.armed, line = pen(game), heard = new Set<string>(); let t = 0, out = false, low = 0; game.light.reset(); game.armed = false; game.put({ at: { ...AT, y: 0.02 }, facing: EAST }); roof.lever(0); line.away(); top.dawn = 0; atTheIron(game, which);
  const grip = (e: number) => (): Vec => { const g = roof.grip(Math.min(1.99, pull.k)); return V(g.x - 0.05, g.y + 0.12, g.z + e); };
  const sides: Tag[] = shared ? [{ id: 'his', text: 'Pull', act: 'interact', at: grip(-0.75) }] : [{ id: 'left', text: 'Left hand', act: 'interact', at: grip(-0.75) }, { id: 'right', text: 'Right hand', act: 'attack', at: grip(0.75) }], tags = new Tags(game, sides);
  const first = (n: string, does: () => void): void => { if (!heard.has(n)) { heard.add(n); does(); } }, iron = V(L.x, L.y, L.z), CATCH = 0.42;
  const playing: Playing & { readonly pull: Pull; readonly tags: Tags } = {
    pull, tags, hands: 'none', skip() { if (pull.caught) out = true; },
    lens(): Lens {
      const a = game.camera.aspect, { s } = pull, p = UP.paper; if (s < 0) return shot(V(L.x - 1.5, 1.82, L.z + 2.25), V(L.x - 0.5, 1.4, L.z), 46, a);
      if (s < 1.5) { const q = line.at(0.1); return shot(V(p.x - 0.95, q.y + 0.04, q.z - 0.1), V(p.x, q.y, q.z), 36, a); } if (s < 3) return shot(V(L.x - 1.9, 1.25, L.z + 2.3), V(L.x - 0.75, 0.6, L.z), 44, a);
      // (over the edge of the roof and down: nothing there glows. And then one street)
      return shot(V(-2, 2.6, -9.9), V(-2.4 + 0.2 * s, -150, -58), 48, a);
    },
    body: () => his(game, pull.k, shared), draw() { tags.draw(pull.progress); },
    tick(dt) {
      t += dt; const before = pull.s; pull.tick(dt, !pull.caught && tags.pulling()); const { k, s } = pull; roof.lever(k <= 1 ? k : 1 + (k - 1) * CATCH); hersOn(game, k, which);
      if (pull.cut) { if (!heard.has('cut')) { heard.add('cut'); game.sound('lights-out', V(0, 14, -60)); } } else heard.delete('cut');
      if (before < 0 && s >= 0) game.sound('grapple_hit', iron); if (before >= 0 && s < 0) { game.sound('hit_metal', iron); game.sound('hum-back'); }
      if (s >= 0) line.draws(clamp((s / PULL.catches) * 0.16, 0, 0.16)); else if (pull.lost) line.draws(Math.max(0, 0.01));
      if (pull.caught) { first('clack', () => { tags.shows(false); game.sound('steel_snap', iron); game.sound('clack', iron); }); if (which === 'turn' && s > PULL.catches + 0.6) first('hers', () => { goesDown(game); game.sound('duel_touch', SHE); }); if (which === 'turn' && s > PULL.catches + 1.4 && s < 8) { low += dt; if (low > 0.52) { low = 0; game.sound('step_wet', V(lerp(-2, -9, clamp((s - 3.9) / 4, 0, 1)), 0, 3)); } } }
      if (s > PULL.note) first('note', () => { game.sound('hum-stops'); }); if (s > PULL.street) { first('street', () => { game.sound('lantern_pop', V(0, -40, -40)); }); top.dawn = 0.02; }
      PULL.stops.forEach((at, i) => { if (s > at) first(`engine ${i}`, () => { game.sound('hit_metal', V(-20 + 20 * i, 30, 60)); }); });
      return out || pull.over ? 'done' : 'on';
    },
    stop() { tags.stop(); game.armed = was; roof.lever(1 + CATCH); top.dawn = 0.02; },
  };
  return playing;
};
