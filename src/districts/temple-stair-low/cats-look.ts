// How the stair's cats look (cats.ts says where they are): one body drawn twice, standing and sitting, and between the two the shader goes over; it moves the legs, the tail and the head as well.
//
// Cost: one draw for all of them, 1,324 triangles each, nothing at all while he is far from the stair.
import * as THREE from 'three/webgpu';
import type { Extra, Game } from '../../../pages/one/types';
import { attribute, float, max, mix, normalize, positionGeometry, normalGeometry, sin, smoothstep, vec3 } from '../../look/tsl';
import * as TSL from 'three/tsl';
import { body } from '../../look/things/cat-body';
import { CATS, Cats } from './cats';
import { STREETS } from './plan';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any; const { cos, transformNormalToView } = TSL as unknown as Record<string, N>;
/** fur, how strong its stripes are, how white its belly and paws */
const COATS: readonly (readonly [r: number, g: number, b: number, stripes: number, white: number])[] = [[.5, .22, .06, .5, .8], [.025, .025, .028, 0, .1], [.34, .27, .19, .75, .6], [.62, .58, .52, .1, 1], [.2, .2, .21, .6, .9], [.42, .17, .05, .55, .3], [.03, .03, .03, 0, 1]];
/** 0 to 6: which coat each has, so that no two alike sit side by side */ const WEARS = [0, 1, 2, 3, 5, 4, 6, 0, 2, 1, 3, 4, 0, 6] as const;
/** m from the stair within which they are drawn */ const SEEN = 48;

export class CatsLook {
  readonly mesh: THREE.Mesh; readonly cats: Cats; private readonly place: THREE.InterleavedBufferAttribute; private readonly how: THREE.InterleavedBufferAttribute; private readonly where: THREE.InstancedInterleavedBuffer; private t = 0; private him: Game['hero']['pos'] | null = null;
  constructor(phone: boolean) {
    this.cats = new Cats(phone ? 9 : 14); const n = this.cats.all.length, a = body(false), b = body(true), g = new THREE.InstancedBufferGeometry(); g.instanceCount = n; g.setIndex(a.index);
    // (one buffer for the body, one for what each is, one for where each is: the card of a phone takes eight at most, and with one for each of the ten nothing was drawn at all)
    const m1 = a.p.length / 3, whole = new Float32Array(m1 * 18); for (let i = 0; i < m1; i++) [a.p, a.n, b.p, b.n, a.tone, a.moves].forEach((v, k) => { for (let j = 0; j < 3; j++) whole[i * 18 + k * 3 + j] = v[i * 3 + j]!; });
    const one = new THREE.InterleavedBuffer(whole, 18); ['position', 'normal', 'sitP', 'sitN', 'tone', 'moves'].forEach((name, k) => g.setAttribute(name, new THREE.InterleavedBufferAttribute(one, 3, k * 3)));
    this.where = new THREE.InstancedInterleavedBuffer(new Float32Array(n * 8), 8); this.where.setUsage(THREE.DynamicDrawUsage); g.setAttribute('place', (this.place = new THREE.InterleavedBufferAttribute(this.where, 4, 0))); g.setAttribute('how', (this.how = new THREE.InterleavedBufferAttribute(this.where, 4, 4)));
    const is = new THREE.InstancedInterleavedBuffer(new Float32Array(this.cats.all.flatMap((c, i) => { const [x, y, z, stripes, white] = COATS[WEARS[c.n]!]!; return [x, y, z, stripes, white, 1.16 + (i * 7 % 5) * .06]; })), 6); g.setAttribute('fur', new THREE.InterleavedBufferAttribute(is, 4, 0)); g.setAttribute('own', new THREE.InterleavedBufferAttribute(is, 2, 4));
    // `how`: how much it sits, where its legs are (rad), how far they swing, how low its head is
    const at: N = attribute('place', 'vec4'), how: N = attribute('how', 'vec4'), moves: N = attribute('moves', 'vec3'), tone: N = attribute('tone', 'vec3'), fur: N = attribute('fur', 'vec4'), own: N = attribute('own', 'vec2'), sit: N = smoothstep(0, 1, how.x), s: N = sin(at.w), c: N = cos(at.w);
    const turn = (v: N): N => vec3(v.x.mul(c).add(v.z.mul(s)), v.y, v.z.mul(c).sub(v.x.mul(s))), swings: N = moves.y.mul(how.z), legs: N = how.y.add(moves.x), bowl: N = moves.z.mul(how.w), p: N = mix(positionGeometry, attribute('sitP', 'vec3'), sit), tail: N = float(1).sub(smoothstep(-.19, -.17, positionGeometry.z)).mul(smoothstep(.27, .56, positionGeometry.y));
    const moved: N = p.add(vec3(tail.mul(sin(how.y.mul(.5).add(positionGeometry.y.mul(5)).add(at.x.mul(9)))).mul(.045), max(cos(legs), 0).mul(swings).mul(.032).sub(bowl.mul(.2)), sin(legs).mul(swings).mul(.062).add(bowl.mul(.075))));
    const m = new THREE.MeshStandardNodeMaterial({ roughness: .85 }); m.name = 'cats'; m.positionNode = turn(moved.mul(own.y)).add(at.xyz); m.normalNode = normalize(transformNormalToView(turn(normalize(mix(normalGeometry, attribute('sitN', 'vec3'), sit))))).toVarying();
    const stripes: N = smoothstep(.15, .7, sin(positionGeometry.z.mul(78).add(sin(positionGeometry.y.mul(34)).mul(1.1)))).mul(tone.y).mul(fur.w), coat: N = mix(fur.xyz.mul(float(1).sub(stripes.mul(.6))), vec3(.62, .58, .52), tone.x.mul(own.x)); m.colorNode = mix(coat, vec3(.5, .55, .12), tone.z).toVarying(); m.emissiveNode = vec3(.42, .5, .08).mul(tone.z).toVarying();
    this.mesh = new THREE.Mesh(g, m); this.mesh.name = 'the cats of the stair'; this.mesh.frustumCulled = false; this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.visible = false; this.lay();
  }
  private lay(): void { for (const { n, pos, facing, sits, went, pace, eats } of this.cats.all) { this.place.setXYZW(n, pos.x, pos.y, pos.z, facing); this.how.setXYZW(n, sits, went * 19 + this.t * (sits > .5 ? 1.4 : 2.2), Math.min(1, pace * 1.6) * (1 - sits), eats * (.88 + .12 * Math.sin(this.t * 9 + n * 2))); } this.where.needsUpdate = true; }
  begin(game: Game): Extra {
    CATS.is = this.cats; this.him = game.hero.pos; let quiet = 0;
    return { tick: (dt) => { quiet -= dt; if (this.near()) this.cats.tick(dt, game.hero.pos, (at) => { if (quiet > 0) return; quiet = 1.1; game.sound('miaow', { x: at.x, y: at.y + .3, z: at.z }); }); }, stop: () => { this.him = null; } };
  }
  private near(): boolean { const h = this.him; return !!h && Math.hypot(h.x + 104, h.z + 33) < SEEN && h.y > STREETS[0] - SEEN && h.y < STREETS[2] + SEEN; }
  draw(dt: number): void { this.t += dt; if ((this.mesh.visible = this.near())) this.lay(); }
  end(): void { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); if (CATS.is === this.cats) CATS.is = null; }
}
