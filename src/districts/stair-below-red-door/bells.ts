// The seven bells of the stairs under Red Door, and their lanterns. Whoever runs by at the railing takes the cord with him: the bell swings and sounds, each one a step lower than the one above, and its
// lantern over the drop burns from then on. When all seven burn they sound once more, from the top down, and the light runs through them. By formula, in three draws.
import * as THREE from 'three/webgpu';
import { attribute, color, float, mix, sin, smoothstep } from 'three/tsl';
import type { Extra, Game } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { BELLS, CROWN } from './galleries';

/** m: so near he takes the cord with him, and so far he must have been before it sounds again */ export const NEAR = 1.9, AWAY = 4;
/** s between the bells when they all sound, and how long the light takes through one lantern */ const STEP = .32, FLASH = .9;
/** how bright a lantern is before it is rung, and after */ export const DIM = .003, LIT = .55;

/** What the bells know, without a picture: which burn, how far each swings, and when all of them sound */
export class Ringing {
  readonly burns: boolean[] = BELLS.map(() => false); /** 0 to 1: how much each swings still */ readonly swing: number[] = BELLS.map(() => 0); readonly glow: number[] = BELLS.map(() => DIM);
  private readonly by: boolean[] = BELLS.map(() => false); /** s since all of them burn; null: they don't yet, or it is over */ private all: number | null = null;
  get done(): boolean { return this.burns.every(Boolean); }
  /** `rings`: that bell sounds now */
  tick(dt: number, him: Vec, rings: (bell: number) => void): void {
    BELLS.forEach(({ at: [x, y, z] }, i) => {
      const d = Math.hypot(him.x - x, him.z - z) + (Math.abs(him.y - y) > 2 ? 99 : 0); if (d > AWAY) this.by[i] = false;
      if (d < NEAR && !this.by[i]) { this.by[i] = true; this.swing[i] = 1; rings(i); if (!this.burns[i]) { this.burns[i] = true; if (this.done) this.all = -1.2; } }
      this.swing[i]! *= Math.exp(-dt * .7);
      const s = this.all === null ? -1 : this.all - i * STEP, flash = s > 0 && s < FLASH ? Math.sin(Math.PI * s / FLASH) : 0, to = (this.burns[i] ? LIT : DIM) + flash * .9; this.glow[i]! += (to - this.glow[i]!) * Math.min(1, dt * 7);
    });
    if (this.all === null) return; const was = this.all; this.all += dt; BELLS.forEach((_, i) => { const t = i * STEP; if (was <= t && this.all! > t) { this.swing[i] = 1; rings(i); } }); if (this.all > BELLS.length * STEP + FLASH) this.all = null;
  }
}
/** they burn as long as the game is open, also when he comes back */ export const RINGING = new Ringing();

const lathe = (line: readonly (readonly [number, number])[], n: number): THREE.LatheGeometry => new THREE.LatheGeometry(line.map(([r, y]) => new THREE.Vector2(r, y)), n);
export interface Bells { group: THREE.Group; draw(dt: number): void; begin(game: Game): Extra; end(): void }
export function bells(): Bells {
  const group = new THREE.Group(), n = BELLS.length, m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), p = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1); group.name = 'the seven bells'; let t = 0, game: Game | null = null;
  // (hung by their crowns: zero is where they turn)
  const cup = lathe([[0, 0], [.05, -.01], [.06, -.07], [.15, -.11], [.19, -.2], [.21, -.36], [.25, -.46], [.27, -.49], [.24, -.49], [.18, -.35], [.15, -.2], [0, -.13]], 20), bronze = new THREE.MeshStandardNodeMaterial({ color: 0x9a7434, metalness: .85, roughness: .38, side: THREE.DoubleSide });
  const paper = lathe([[.001, 0], [.2, -.02], [.21, -.09], [.4, -.2], [.52, -.4], [.56, -.62], [.52, -.84], [.4, -1.04], [.21, -1.15], [.2, -1.22], [.001, -1.24]], 22), silk = lathe([[.03, -1.22], [.045, -1.3], [.05, -1.7], [.001, -1.72]], 8);
  const glow = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); glow.setUsage(THREE.DynamicDrawUsage); paper.setAttribute('glow', glow);
  const skin = new THREE.MeshStandardNodeMaterial({ roughness: .75 }), lit = attribute<'float'>('glow', 'float'), up = attribute<'vec2'>('uv', 'vec2').y, mid = up.sub(.5).abs(), /* (its paper lies in rings, and both ends are gilded) */ body = smoothstep(float(.33), float(.3), mid), rings = sin(up.mul(110)).mul(.16).add(.84); skin.colorNode = mix(color(0x8a6420), color(0xb3231a).mul(rings), body);
  /* (brightest round its middle, where the flame is) */ skin.emissiveNode = mix(color(0xff3a14), color(0xffa24a), float(1).sub(mid.mul(2.6)).clamp(0, 1)).mul(rings).mul(body).mul(lit).mul(1.5);
  const thread = new THREE.MeshStandardNodeMaterial({ color: 0xc99a3c, roughness: .8 }), all = [new THREE.InstancedMesh(cup, bronze, n), new THREE.InstancedMesh(paper, skin, n), new THREE.InstancedMesh(silk, thread, n)] as const; for (const x of all) { x.castShadow = true; x.frustumCulled = false; group.add(x); }
  const lay = (): void => {
    BELLS.forEach(({ at: [x, y, z], turn, out, high }, i) => {
      const a = turn * Math.PI / 180, s = RINGING.swing[i]!, wind = Math.sin(t * .8 + i * 1.9) * .035;
      all[0].setMatrixAt(i, m.compose(p.set(x, y + CROWN + .12, z), q.setFromEuler(e.set(Math.sin(t * 5.2) * .5 * s, a, 0)), one));
      m.compose(p.set(x + Math.sin(a) * out, y + high + (out ? .04 : -.1), z + Math.cos(a) * out), q.setFromEuler(e.set(wind + Math.sin(t * 3.1 + 1) * .12 * s, a, wind * .6)), one); all[1].setMatrixAt(i, m); all[2].setMatrixAt(i, m); glow.setX(i, RINGING.glow[i]!);
    });
    for (const x of all) x.instanceMatrix.needsUpdate = true; glow.needsUpdate = true;
  }; lay();
  return {
    group, draw(dt) { t += dt; lay(); },
    begin(g) { game = g; return { tick: (dt) => { RINGING.tick(dt, g.hero.pos, (i) => { const [x, y, z] = BELLS[i]!.at; game?.sound(`stair_bell_${i + 1}`, { x, y: y + CROWN, z }); }); }, stop: () => { game = null; } }; },
    end() { for (const x of [cup, paper, silk, bronze, skin, thread]) x.dispose(); for (const x of all) x.dispose(); },
  };
}
