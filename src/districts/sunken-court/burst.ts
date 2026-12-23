// What the water does on the night of The Other Uncle (src/one/stories/sunken-court/the-other-uncle.ts): it runs out of the seams of the court's wall under the street, then breaks a piece out of that wall and comes in as thick as a
// man is high, and in a few seconds it is over the rim and a river on the street. No body: only to be seen; what it does to him the story says.
import * as THREE from 'three/webgpu';
import { abs, clamp, cos, float, max, mix, positionLocal, positionWorld, sin, smoothstep, texture, uniform, uv, vec2, vec3 } from 'three/tsl';
import { LOW, Z } from './plan';
import { BRIDGE, Y } from '../new-tower/plan';
import type { Lamp, Paint, Shape } from '../../look/parts/shape';
import { plain } from '../../look/things/make';
import { bakeNoise } from '../../look/noise';
import { lampsIn, swell } from '../../look/water';

type N = any; // eslint-disable-line @typescript-eslint/no-explicit-any
/** the piece of wall that goes: beside the stair, between the drain pipe's end and the corner; its middle, half its width, from and to */
export const HOLE = { x: 65.3, half: 1.25, from: LOW + .62, to: LOW + 1.4, z: Z[0] } as const;
/** the river: from the tower's porch down the bridge */
const RIVER = { x0: BRIDGE.x[0] + 1.5, x1: BRIDGE.x[1] + .6, z0: BRIDGE.z[0] + .32, z1: BRIDGE.z[1] - .3 } as const;
const DARK = plain([.004, .005, .006]), CORE: Paint = { scan: 'plain', tint: [.2, .19, .17], grime: .6 }, TILE: Paint = { scan: 'tile-white', tint: [.7, .7, .64], wet: .8, grime: .5 };

/** the hole: black, with a torn rim, a bent iron in it, and what fell out of it on the floor below. Drawn round (HOLE.x, 0, HOLE.z) */
const torn = (s: Shape): void => {
  const { half: w, from: a, to: b } = HOLE, rim: readonly (readonly [number, number])[] = [[-w, a + .2], [-w * .72, a + .02], [-.3, a + .09], [.25, a - .04], [w * .8, a + .06], [w, a + .3], [w * .9, b - .12], [w * .45, b], [-.1, b - .07], [-w * .6, b], [-w * .94, b - .22]], mid = (a + b) / 2;
  for (const [i, p] of rim.entries()) { const q = rim[(i + 1) % rim.length]!; s.quad([p[0], p[1], .012], [q[0], q[1], .012], [0, mid, .012], [0, mid, .012], DARK, { normal: [0, 0, 1] }); const x = (p[0] + q[0]) / 2, y = (p[1] + q[1]) / 2, l = Math.hypot(q[0] - p[0], q[1] - p[1]) / 2; s.box([x - l * .8, y - .045, .004], [x + l * .8, y + .045, .05 + (i % 3) * .02], i % 2 ? CORE : TILE, { bevel: .012 }); }
  for (const x of [-.62, .1, .7]) s.tube([[x, b + .02, .02], [x + .03, b - .2, .1], [x + .12, b - .34, .26]], .011, plain([.12, .06, .035], { grime: .6 }), 5);
  for (const [x, z, l, turn] of [[-.9, .9, .3, 20], [-.1, 1.5, .4, -35], [.7, .8, .26, 60], [1.2, 1.9, .34, 10], [.2, 2.6, .22, -70]] as const) s.at([x, LOW, z], turn, () => { s.box([-l, 0, -l * .7], [l, .17, l * .7], CORE, { bevel: .03 }); s.box([-l, .17, -l * .7], [l, .185, l * .7], TILE); });
};
/** and before that: thin jets out of three seams */
const leaks = (s: Shape): void => { const wet = plain([.42, .47, .5], { wet: 1 }); for (const [x, y, out] of [[-.8, .3, 1], [.2, .62, 1.35], [.95, .42, .8]] as const) s.tube(Array.from({ length: 7 }, (_, i) => { const t = i / 6; return [x + t * .06, HOLE.from + y - .9 * t * t * (y + .6), t * out] as [number, number, number]; }), .012, wet, 5); };

export interface Burst {
  /** seams that run; the wall is out; how deep the river stands on the street (m); where the water in the court stands (world) */ set(now: { leaks: boolean; out: boolean; river: number; high: number }): void;
  draw(dt: number): void; end(): void;
}
export function burst(props: { add(draw: (s: Shape) => void, at?: { x: number; y: number; z: number }): THREE.Group; group: THREE.Group }, lamps: readonly Lamp[], phone: boolean): Burst {
  const t = uniform(0), up = uniform(0), deep = uniform(0), noise = bakeNoise(), seams = props.add(leaks, { x: HOLE.x, y: 0, z: HOLE.z }), hole = props.add(torn, { x: HOLE.x, y: 0, z: HOLE.z }), made: THREE.Mesh[] = [];
  const put = (g: THREE.BufferGeometry, m: THREE.Material, name: string, order: number): THREE.Mesh => { const mesh = new THREE.Mesh(g, m); mesh.name = name; mesh.renderOrder = order; mesh.frustumCulled = false; props.group.add(mesh); made.push(mesh); return mesh; };
  const wild = (): THREE.MeshBasicNodeMaterial => new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }), read = (p: N): N => texture(noise, p) as N;
  // 1. what comes out of the hole: a body of water, round on top, which widens and sinks into the pool four metres out. u: across, v: along
  const g = new THREE.PlaneGeometry(1, 1, 14, 18), gush = wild(), u: N = uv().x, v: N = uv().y, a: N = u.mul(Math.PI), swells: N = read(vec2(u.mul(.8), v.mul(.5).sub((t as N).mul(1.1)))).r.sub(.5).mul(.3).mul(v.add(.25));
  gush.positionNode = (vec3 as N)(cos(a).mul(HOLE.half).mul(v.mul(.5).add(.94)).negate(), sin(a).mul(float(.62).sub(v.mul(.24))).add(v.mul(.5)).sub(v.mul(v).mul(1.12)).add(swells), v.mul(4.1).add(.02));
  const ropes: N = read(vec2(u.mul(2.3), v.mul(.55).sub((t as N).mul(1.35)))).g.mul(.6).add(read(vec2(u.mul(5.1), v.mul(1.2).sub((t as N).mul(2.1)))).b.mul(.4)), white: N = smoothstep(.43, .6, ropes.add(v.mul(.1))), ragged: N = smoothstep(.3, .46, ropes.add(sin(a).mul(.22)).sub(v.mul(.16)));
  gush.colorNode = (mix as N)(vec3(.016, .024, .024), vec3(.46, .46, .42), white); gush.opacityNode = smoothstep(1, .6, v).mul(ragged).mul(white.mul(.3).add(.7)).mul(up); const out = put(g, gush, 'the wall gives way', 5); out.position.set(HOLE.x, 0, HOLE.z);
  // 2. where it lands: foam that turns on the pool
  const boil = wild(), p: N = positionLocal.xz, far: N = max(p.x.abs().div(3.6), p.y.sub(3.1).abs().div(3.3)).toVar(), run: N = read(p.mul(.24).add(vec2((t as N).mul(.05), (t as N).mul(-.34)))).r.mul(.55).add(read(p.mul(.7).add(vec2((t as N).mul(-.09), (t as N).mul(-.5)))).g.mul(.45));
  boil.colorNode = vec3(.3, .31, .29); boil.opacityNode = smoothstep(.4, .72, run.add(float(.24).sub(far.mul(.42)))).mul(smoothstep(1, .55, far)).mul(up).mul(.85); const foam = put(new THREE.PlaneGeometry(7.4, 6.8).rotateX(-Math.PI / 2).translate(0, 0, 3.2), boil, 'foam in the court', 4); foam.position.set(HOLE.x, 0, HOLE.z);
  // 3. the street: water that runs down from the tower, the lamps in it, foam in strings along its way
  const lying = lampsIn(lamps, { phone, many: phone ? 8 : 16, reach: 40, big: .5 }), river = wild(), q: N = positionWorld.xz, flows: N = read(vec2(q.x.mul(.09).add((t as N).mul(.2)), q.y.mul(.62))).r.mul(.55).add(read(vec2(q.x.mul(.27).add((t as N).mul(.52)), q.y.mul(1.9))).g.mul(.45)).toVar(), edge: N = smoothstep(RIVER.x0, RIVER.x0 + 4, q.x).mul(smoothstep(RIVER.x1, RIVER.x1 - 2.2, q.x)).mul(smoothstep(0, .5, abs(q.y.sub(RIVER.z0)))).mul(smoothstep(0, .35, abs(q.y.sub(RIVER.z1))));
  const lean: N = swell(.8).add(vec2(flows.sub(.5).mul(.24), flows.sub(.5).mul(.1))); river.colorNode = vec3(.007, .011, .012).add(lying.light(lean).mul(.6)).add(vec3(.15, .155, .14).mul(smoothstep(.55, .8, flows)));
  river.opacityNode = clamp((deep as N).mul(14), 0, 1).mul(edge).mul(.9); const street = put(new THREE.PlaneGeometry(RIVER.x1 - RIVER.x0, RIVER.z1 - RIVER.z0).rotateX(-Math.PI / 2), river, 'a river on the street', 3); street.position.set((RIVER.x0 + RIVER.x1) / 2, Y, (RIVER.z0 + RIVER.z1) / 2); street.onBeforeRender = lying.follow;
  let is = false;
  return {
    set({ leaks: runs, out: gone, river: r, high }) { is = gone; seams.visible = runs && !gone; hole.visible = gone; out.visible = foam.visible = gone; street.visible = r > .004; deep.value = r; street.position.y = Y + .015 + r; out.position.y = Math.max(HOLE.from + .02, high - .3); foam.position.y = high + .025; },
    draw(dt) { t.value = ((t.value as number) + dt) % 600; up.value = Math.min(1, Math.max(0, (up.value as number) + (is ? dt * 3 : -9))); },
    end() { for (const m of made) { m.removeFromParent(); m.geometry.dispose(); (m.material as THREE.Material).dispose(); } },
  };
}
