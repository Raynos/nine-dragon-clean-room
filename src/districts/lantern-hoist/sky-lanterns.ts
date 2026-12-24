// The sky lanterns of the gorge: when somebody lights the first one on the hoist's platform (zone.ts), one gallery after the other answers, and for a minute and a half paper lanterns rise on every side of the cage that goes
// up to the terrace. After that, and for whoever has done it before, only a few go up now and then.
//
// Cost: one draw for all of them, moved by the shader alone, and none at all before the first is lit or while he is far away. They light nothing.
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import type { Extra, Game } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { hash2 } from '../../core/rng';
import { attribute, cameraPosition, exp, float, mix, normalize, positionGeometry, normalGeometry, sin, smoothstep, step, uniform, vec3 } from '../../look/tsl';
import { BRIDGE, FOOT, over, Y } from './where';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any; const { mod, select, varying } = TSL as unknown as Record<string, N>;
/** where the first one is lit: at the platform's northern rail, over the open gorge */ export const LIT: Vec = { x: over(24.8, -2.2)[0], y: Y + .05, z: over(24.8, -2.2)[1] };
/** m: up there they are gone. s: how long until the last gallery has answered, and until all of it is over */ export const TOP = 292, ANSWERS = 34, SHOW = 105;
/** of a hundred, so many go up now and then afterwards; s from one time to the next */ const FEW = .09, ROUND = 96; /** m from the platform within which they are drawn */ const SEEN = 260;

/** the open air: the gorge north of the bridge, the one south-west of it, and close round the cage, there only from over the bridge on */
const AIR = [{ x: [-81, -36], z: [112.5, 132], y: [112, 238], share: .42 }, { x: [-95, -66], z: [155, 194], y: [112, 238], share: .3 }, { x: [-61, -39], z: [150, 160.5], y: [168, 246], share: .28 }] as const;
/** none here: the cage's shaft, and the boards at the terrace with those who stand on them */
const shut = (x: number, z: number): boolean => (Math.abs(x - FOOT.x) < 3.4 && Math.abs(z - FOOT.z) < 3.4) || (x > FOOT.x && z > 151.5 && z < 159.4);
export interface Lantern { at: Vec; /** s after the first */ after: number; /** m/s */ rises: number; size: number; turn: number; pick: number }
/** all of them; the first is his */
export function placed(many: number): Lantern[] {
  const all: Lantern[] = [{ at: { x: LIT.x + .35, y: LIT.y + 1.5, z: LIT.z - 1.15 }, after: 0, rises: 1.5, size: 1, turn: 0, pick: 1 }];
  for (let i = 1; all.length < many; i++) {
    const w = hash2(i, 1), air = AIR[w < AIR[0].share ? 0 : w < AIR[0].share + AIR[1].share ? 1 : 2]!, on = ([a, b]: readonly [number, number], k: number): number => a + (b - a) * hash2(i, k), x = on(air.x, 2), z = on(air.z, 3), y = on(air.y, 4); if (shut(x, z)) continue;
    // (whoever is nearest to him answers first; and those in the shaft's air wait until he can be on his way up)
    const far = Math.hypot(x - LIT.x, y - LIT.y, z - LIT.z); all.push({ at: { x, y, z }, after: 2.5 + Math.min(1, far / 110) * ANSWERS * .5 + hash2(i, 5) * ANSWERS * .45, rises: 1.7 + hash2(i, 6) * 1.5, size: .8 + hash2(i, 7) * .5, turn: hash2(i, 8) * 6.28, pick: hash2(i, 9) });
  }
  return all;
}
/** a paper lantern, open below, 1.1 m high */
function paper(): THREE.BufferGeometry { return new THREE.LatheGeometry([[.27, -.5], [.36, -.28], [.42, .05], [.4, .32], [.25, .52], [.001, .6]].map(([r, y]) => new THREE.Vector2(r, y)), 10); }

export class SkyLanterns {
  readonly mesh: THREE.Mesh; /** s since he lit the first; null: he hasn't */ since: number | null = null; private few = false; private him: Vec | null = null; private t = 0;
  private readonly clock: N = uniform(0); private readonly show: N = uniform(0); private readonly some: N = uniform(0);
  constructor(phone: boolean) {
    const all = placed(phone ? 190 : 460), from = paper(), g = new THREE.InstancedBufferGeometry(), a = new Float32Array(all.length * 8); g.setIndex(from.index); g.setAttribute('position', from.getAttribute('position')); g.setAttribute('normal', from.getAttribute('normal')); g.instanceCount = all.length;
    all.forEach(({ at, after, rises, size, turn, pick }, i) => { a.set([at.x, at.y, at.z, after, rises, size, turn, pick], i * 8); }); const one = new THREE.InstancedInterleavedBuffer(a, 8); g.setAttribute('starts', new THREE.InterleavedBufferAttribute(one, 4, 0)); g.setAttribute('own', new THREE.InterleavedBufferAttribute(one, 4, 4));
    const at: N = (/* (not 'where': a word the card keeps for itself) */ attribute('starts', 'vec4')), own: N = attribute('own', 'vec4'), first: N = this.show.sub(at.w), again: N = mod(this.clock.add(at.w.mul(11.7)), ROUND), age: N = (select(this.show.lessThan(SHOW), first, again) as N).max(0), goes: N = select(this.show.lessThan(SHOW), step(0, first), step(own.w, this.some));
    const up: N = at.y.add(own.x.mul(age.sub(float(1.4).mul(float(1).sub(exp(age.div(-1.4))))))), size: N = own.y.mul(smoothstep(0, 1.1, age)).mul(float(1).sub(smoothstep(TOP - 26, TOP, up))).mul(goes), sway: N = age.mul(.36).add(own.z), side: N = smoothstep(0, 6, age).mul(.75);
    const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide, fog: false }); m.name = 'sky lanterns'; const p: N = vec3(at.x.add(sin(sway).mul(side)), up, at.z.add(sin(sway.mul(.8).add(1.9)).mul(side))).add(positionGeometry.mul(size)); m.positionNode = p;
    // (paper with a flame under it: whitest where that is, redder to the top and at its edge)
    const edge: N = varying(normalize(cameraPosition.sub(p)).dot(normalGeometry).abs()), high: N = varying(smoothstep(-.5, .55, positionGeometry.y)), flicker: N = varying(sin(age.mul(9).add(own.z.mul(7))).mul(.07).add(.93)); m.colorNode = mix(vec3(3.4, 1.75, .55), vec3(1.5, .36, .07), high).mul(edge.mul(.55).add(.45)).mul(flicker);
    this.mesh = new THREE.Mesh(g, m); this.mesh.name = 'the sky lanterns'; this.mesh.frustumCulled = false; this.mesh.visible = false; from.dispose();
  }
  /** how far the contract is: 2 he has lit it. `now`: he did it just now */
  tells(have: number, now: boolean): void { this.few = have === 2; if (now) this.since = 0; }
  tick(dt: number): void { this.t += dt; if (this.since !== null && (this.since += dt) > SHOW) this.since = null; }
  begin(game: Game): Extra { this.him = game.hero.pos; return { tick: (dt) => { this.tick(dt); }, stop: () => { this.him = null; } }; }
  draw(): void {
    const h = this.him, lit = this.since !== null; this.mesh.visible = !!h && (lit || this.few) && Math.hypot(h.x - BRIDGE.x, h.y - Y, h.z - BRIDGE.z) < SEEN; if (!this.mesh.visible) return;
    this.clock.value = this.t; this.show.value = this.since ?? SHOW + 1; this.some.value = this.few ? FEW : 0;
  }
  end(): void { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); if (SKY.is === this) SKY.is = null; }
}
/** the ones over this gorge, for who lights the first (zone.ts) */ export const SKY: { is: SkyLanterns | null } = { is: null };
