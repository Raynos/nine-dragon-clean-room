// The long way down (missions/m11-m15.md, M13, 7 and 8): out of Uncle Shing's window under Kang's umbrella, a hundred and fifty metres of rain in four goes, with
// eleven red lights behind him (hunt.ts): on to a ledge of the great arch, a street, a bridge, and down to Kang's door frame. Between two landings a bridge lies across
// the way, high enough to go under. In front of him the New Tower goes dark, floor by floor. A first plain staging, a place of its own; -z is the way he goes.
import * as THREE from 'three/webgpu';
import { abs, color, float, floor, fract, hash, mix, normalView, normalWorld, positionView, positionWorld, smoothstep, step, uniform, vec3 } from 'three/tsl';
import type { Beat, BuildPlace, Game, Mark, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { hash2 } from '../../core/rng';
import { dice } from '../../look/stand/street';
import { flat, once, shot } from '../m2/talks';
import { Set4 } from '../../look/hall/build';
import { Crowd4, type Sits } from '../m4/crowd';
import { FEI, YUN } from '../m4/folk';
import { P, type Paint } from '../../look/hall/paints';
import { among } from '../among';
import { airAt, dressed } from '../../look/terrace/city';
import { painted } from '../../look/terrace/furnish';
import { gives } from '../m7/glide';
import { headed, Standing } from '../standing';
import { HUNT, Hunt } from './hunt';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z }), mark = (x: number, y: number, z: number, facing = Math.PI): Mark => ({ at: V(x, y + 0.05, z), facing });
export interface Landing { x: number; y: number; z: number; hx: number; hz: number }
/** his window, and where each go ends: the arch, a street, a bridge, and Kang's door frame */
export const LANDS: readonly Landing[] = [{ x: 0, y: 150, z: 0, hx: 3, hz: 2 }, { x: -12, y: 106, z: -66, hx: 5, hz: 4.5 }, { x: 14, y: 66, z: -130, hx: 6, hz: 7 }, { x: -8, y: 32, z: -194, hx: 15, hz: 4.5 }, { x: 8, y: 0, z: -252, hx: 9, hz: 8 }];
export const LAST = LANDS.length - 1, FRAME = V(8, 0, -256.5);
/** the bridges across the way: how far along each go, how high over the straight line, and half as deep */
export const OVER = { far: 0.56, up: 6.5, hz: 4.5, thick: 1.6 } as const;
export const SPANS = LANDS.slice(1).map((b, i) => { const a = LANDS[i]!, k = OVER.far; return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k + OVER.up, z: a.z + (b.z - a.z) * k }; });
export const under = (p: Vec): boolean => SPANS.some((s) => Math.abs(p.z - s.z) < OVER.hz && p.y < s.y && p.y > s.y - 16);
/** what the place draws of them, by the beat: how many red lights, the lamp's light, the line, the shots, how much of the tower is dark, and Bo's window */
export const SKY = { reds: 0, spot: null as Vec | null, hot: 0, line: null as Vec | null, fires: 0, dark: 0, bo: 0 };

/** the New Tower: windows, most of them lit, that go out from the top down */
function walls(dark: ReturnType<typeof uniform>, lit: number, top: number): THREE.MeshStandardNodeMaterial {
  const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.8 }), side = step(abs(normalWorld.y), 0.5), along = mix(positionWorld.x, positionWorld.z, step(0.5, abs(normalWorld.x))), u = along.div(2.6), v = positionWorld.y.div(3.2), cell = vec3(floor(u), floor(v), 1);
  const pane = step(0.22, fract(u)).mul(step(fract(u), 0.78)).mul(step(0.3, fract(v))).mul(step(fract(v), 0.78)).mul(side), dice = hash(cell.x.mul(37.7).add(cell.y.mul(911.3)).add(float(5000))), on = step(dice, float(lit)), burns = on.mul(step(floor(v).mul(3.2), float(top).mul(float(1).sub(dark as never))));
  m.colorNode = mix(color(0x23262a), color(0x0b0d10), pane); m.emissiveNode = mix(color(0xffb765), color(0xcfe0ff), step(0.75, fract(dice.mul(17)))).mul(pane).mul(burns).mul(1.3); return m;
}

export const valley: BuildPlace = () => {
  const s = new Set4(), { shape } = s, r = dice(1377), SLAB: Paint = { scan: 'concrete-cast', tint: [0.5, 0.5, 0.48], wet: 0.9, grime: 0.7 }, DOOR: Paint = { scan: 'metal-flaking', tint: [0.62, 0.1, 0.07], wet: 0.6, grime: 0.6 }, RUST: Paint = { scan: 'metal-flaking', tint: [0.45, 0.3, 0.22], wet: 0.7, grime: 0.7 };
  LANDS.forEach(({ x, y, z, hx, hz }, i) => {
    s.floor(x - hx, x + hx, y, z - hz, z + hz, i === 0 ? P.planks : SLAB, i === LAST ? 1 : 2.4, { wet: true }); s.lamp([x + (i % 2 ? hx - 0.6 : 0.6 - hx), y + 2.8, z + (i === LAST ? 2 : 0)], [1, 0.72, 0.4], 40, 14); shape.tube([[x + (i % 2 ? hx - 0.4 : 0.4 - hx), y, z], [x + (i % 2 ? hx - 0.4 : 0.4 - hx), y + 3, z]], 0.05, RUST, 8);
    // (a low kerb at the far edge says where he jumps)
    if (i && i < LAST) shape.box([x - hx, y, z - hz], [x + hx, y + 0.14, z - hz + 0.2], { scan: 'plain', tint: [0.75, 0.62, 0.2] });
  });
  // his window in the company's house, the arch under the first ledge, the houses of the street, the bridge he lands on
  { const [w, a, st, b] = LANDS as readonly [Landing, Landing, Landing, Landing]; s.box(-9, 9, w.y - 40, w.y + 14, 2, 14, { scan: 'concrete-cast', tint: [0.5, 0.42, 0.3], grime: 0.3 }); shape.box([-1.4, w.y, 1.94], [1.4, w.y + 2.6, 1.99], { scan: 'plain', tint: [1, 0.62, 0.26], glow: 0.28 });
    const bow = Array.from({ length: 15 }, (_, i): [number, number, number] => { const k = i / 14 * 2 - 1; return [a.x + k * 46, a.y - 2.4 - 34 * k * k, a.z]; }); shape.tube(bow, 1.7, SLAB, 10); for (let i = 1; i < 14; i++) shape.tube([[bow[i]![0], bow[i]![1], a.z], [bow[i]![0], bow[i]![1] - 60, a.z]], 0.4, RUST, 6);
    s.box(st.x + st.hx, st.x + st.hx + 12, st.y - 60, st.y + 12, st.z - st.hz, st.z + st.hz, P.brick); shape.box([b.x - 60, b.y - 2.4, b.z - b.hz], [b.x + 60, b.y - 0.1, b.z + b.hz], RUST); for (const k of [-1, 1]) for (let i = -8; i <= 8; i++) if (k > 0 || Math.abs(i) > 2) shape.box([b.x + i * 7 - 0.08, b.y, b.z + k * b.hz - 0.08], [b.x + i * 7 + 0.08, b.y + 1.1, b.z + k * b.hz + 0.08], RUST); }
  // the bridges across the way; and what is left of Kang's door
  for (const q of SPANS) { s.box(q.x - 45, q.x + 45, q.y, q.y + OVER.thick, q.z - OVER.hz, q.z + OVER.hz, RUST); for (let i = -6; i <= 6; i++) shape.lamp({ at: [q.x + i * 7, q.y - 0.4, q.z], colour: [1, 0.6, 0.3], power: 9, reach: 9, kind: 'lamp' }); }
  for (const x of [-0.75, 0.75]) shape.box([FRAME.x + x - 0.09, 0, FRAME.z - 0.09], [FRAME.x + x + 0.09, 2.4, FRAME.z + 0.09], DOOR); shape.box([FRAME.x - 0.95, 2.35, FRAME.z - 0.1], [FRAME.x + 0.95, 2.55, FRAME.z + 0.1], DOOR);
  s.lamp([FRAME.x + 3.4, 3, FRAME.z + 0.6], [1, 0.72, 0.4], 46, 13); s.lamp([FRAME.x - 3.6, 3, FRAME.z + 4.6], [1, 0.72, 0.4], 46, 13);
  // the valley: houses that leave the way free, and the New Tower at its end
  const dark = uniform(0), bo = uniform(0), m = new THREE.Matrix4(), rows: [number, number, number, number, number, number][] = [];
  for (let i = 0; rows.length < 150 && i < 4000; i++) { const x = -110 + r() * 220, z = 20 - r() * 330, w = 9 + r() * 9, d = 9 + r() * 9, k = Math.max(0, Math.min(1, -z / 252)), way = 150 * (1 - k), off = Math.abs(x) - w / 2; if (off < 22 && z < 16) { if (r() < 0.7) continue; } const h = off < 26 ? Math.max(6, way - 26 - r() * 12) : way + 10 + r() * 60 - k * 30; if (off < 26 && way < 38) continue; if (z < -225 && off < 30) continue; rows.push([x, h, z, w, h + 60, d]); }
  const way: (readonly [number, number, number])[] = []; LANDS.slice(1).forEach((l, i) => { const from = LANDS[i]!; for (const k of [0, 0.5]) way.push([from.x + (l.x - from.x) * k, from.y + (l.y - from.y) * k + 1.7, from.z + (l.z - from.z) * k]); }); way.push([FRAME.x, 1.7, FRAME.z + 5]);
  const town = rows.map(([x, h, z, w, tall, d], i) => { const c = 0.26 + 0.14 * hash2(i, 7); return [x, h - tall / 2, z, w, tall, d, 16 * (hash2(i, 8) - 0.5), c, c * 0.88, c * 0.8, hash2(i, 9) < 0.6 ? 'h' : 'p', Math.round(tall / 3)] as const; });
  const tower = new THREE.Mesh(new THREE.BoxGeometry(34, 240, 26), walls(dark, 0.82, 190)); tower.position.set(-6, 70, -330); tower.frustumCulled = false; tower.name = 'the New Tower';
  const window = new THREE.MeshBasicNodeMaterial(); window.colorNode = color(0xffb050).mul(bo).mul(2.2).add(color(0x07080a)); const his = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.8), window); his.position.set(FRAME.x - 2.8, 6.4, FRAME.z - 5.4); his.name = "Bo's window"; s.box(FRAME.x - 12, FRAME.x + 12, -10, 22, FRAME.z - 14, FRAME.z - 5.5, P.brick);
  // the eleven, the lamp of one of them, its light, the line that they aim down, and the shots
  const reds = new THREE.InstancedMesh(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshBasicNodeMaterial({ color: new THREE.Color(7, 0.5, 0.35) }), HUNT.reds), hulls = new THREE.InstancedMesh(new THREE.BoxGeometry(1.1, 0.16, 0.5), new THREE.MeshStandardNodeMaterial({ color: 0x14161a, roughness: 0.5 }), HUNT.reds);
  const glow = (hex: number, much: number): THREE.MeshBasicNodeMaterial => new THREE.MeshBasicNodeMaterial({ color: new THREE.Color(hex).multiplyScalar(much), transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const strong = uniform(0), beam = glow(0xdfe8ff, 1), cone = new THREE.Mesh(new THREE.ConeGeometry(HUNT.light.wide, 1, 40, 1, true).translate(0, -0.5, 0).rotateX(-Math.PI / 2), beam), line = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.022, 1).translate(0, 0, 0.5), glow(0xff3020, 6)), shots = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 0.05, 2.2), new THREE.MeshBasicNodeMaterial({ color: new THREE.Color(8, 5, 2) }), 14); (line.material as THREE.MeshBasicNodeMaterial).opacity = 0.8;
  beam.opacityNode = abs(normalView.z).pow(2.5).mul(strong).mul(smoothstep(1.5, 9, positionView.z.negate())); const FAR = new THREE.Vector3(0, -400, 0), all = [reds, hulls, cone, line, shots]; for (const o of all) o.frustumCulled = false; cone.position.copy(FAR); line.position.copy(FAR); for (let i = 0; i < 14; i++) shots.setMatrixAt(i, m.makeTranslation(0, -400, 0)); reds.name = 'the red lights'; const pack = new THREE.Vector3(0, 0, 0), eye = new THREE.Vector3(), to = new THREE.Vector3(); let t = 0, near = false;
  return {
    look: { shapes: { all: shape }, wet: s.wet }, ground: { solids: s.solids }, solids: s.light, lamps: shape.lamps, things: [tower, his, ...all, ...(painted() ? [dressed(way as never, airAt(21, 0.5, 1), 0, town as never)] : [])], lights: { clock: 21, open: 0.6, faces: 1, rain: 1 }, gone: -30,
    marks: { start: mark(0, 150, 0.4), arch: mark(LANDS[1]!.x, LANDS[1]!.y, LANDS[1]!.z), street: mark(LANDS[2]!.x, LANDS[2]!.y, LANDS[2]!.z), bridge: mark(LANDS[3]!.x, LANDS[3]!.y, LANDS[3]!.z), door: mark(FRAME.x + 0.2, 0, FRAME.z + 3.4) }, box: { min: V(-6, -0.5, -262), max: V(20, 2, -243) },
    draw(dt, _k, game) {
      t += dt; dark.value = SKY.dark; bo.value = SKY.bo; const h = game.hero.pos; to.set(h.x, h.y + 5.5, h.z + HUNT.behind); if (!near) { near = true; pack.copy(to); } pack.lerp(to, 1 - Math.exp(-dt * 1.7));
      for (let i = 0; i < HUNT.reds; i++) { const on = i < SKY.reds, x = pack.x + (i - 5) * 2.6 + Math.sin(t * 0.9 + i * 2.1), y = pack.y + Math.abs(i - 5) * 0.5 + 0.6 * Math.sin(t * 1.3 + i), z = pack.z + (i % 3) * 2.2; reds.setMatrixAt(i, m.makeTranslation(x, on ? y : -400, z)); hulls.setMatrixAt(i, m.makeTranslation(x, on ? y + 0.2 : -400, z)); if (i === 5) eye.set(x, y, z); }
      reds.instanceMatrix.needsUpdate = hulls.instanceMatrix.needsUpdate = true; const { spot, line: aim } = SKY; if (spot) { cone.position.copy(eye); to.set(spot.x, spot.y, spot.z); cone.lookAt(to); cone.scale.set(1, 1, eye.distanceTo(to)); strong.value = 0.05 + 0.1 * SKY.hot; } else cone.position.copy(FAR);
      if (aim) { line.position.copy(eye); to.set(aim.x, aim.y + 1, aim.z); line.lookAt(to); line.scale.set(1, 1, eye.distanceTo(to) + 8); } else line.position.copy(FAR);
      if (SKY.fires > 0) { SKY.fires -= dt; for (let i = 0; i < 14; i++) { const far = ((t * 60 + i * 5) % 40) / 40; m.copy(line.matrixWorld).setPosition(eye.x + (h.x - eye.x) * far * 1.3 + (i % 2 ? 0.4 : -0.4), eye.y + (h.y + 1 - eye.y) * far * 1.3, eye.z + (h.z - eye.z) * far * 1.3); shots.setMatrixAt(i, m); } } else for (let i = 0; i < 14; i++) shots.setMatrixAt(i, m.makeTranslation(0, -400, 0)); shots.instanceMatrix.needsUpdate = true;
    },
  };
};

/** the people on the bridge he lands on, on both sides of the way he runs across it. Their screen has just told them about him */
export const watching = once((game: Game) => { const b = LANDS[3]!, all: Sits[] = []; for (let i = 0; i < 34; i++) { const e = i % 2 ? 1 : -1, x = b.x + e * (4.6 + 9.6 * hash2(i, 1)), z = b.z - b.hz + 0.8 + (2 * b.hz - 1.6) * hash2(i, 2); all.push({ at: V(x, b.y, z), facing: -e * (1.1 + 0.9 * hash2(i, 3)), child: hash2(i, 4) < 0.14 }); } const c = new Crowd4(game, all, false); game.extras.add(c); return c; });
const NAMES = ['start', 'arch', 'street', 'bridge'] as const;
/** Four goes. Whoever falls, or is shot down, begins again at the last landing he stood on */
export const glide: Beat = ({ game, fresh }) => {
  const { hero, fight } = game, { fighter } = fight; hero.umbrella = true; watching(game); if (fresh) { game.put('start'); game.cam.pitch = -0.3; } Object.assign(SKY, { reds: HUNT.reds, spot: null, hot: 0, line: null, fires: 0, dark: 0, bo: 0 });
  let on = 1, air = 0, open = 0, flown = false, shut = false, again = 0, word: (() => void) | null = null, asked = false, night = 0; const hunt = new Hunt((what) => { if (what === 'found') game.sound('dry_fire', hero.pos); if (what === 'hit' || what === 'missed') { SKY.fires = 0.5; game.sound('hit_metal', hero.pos); if (what === 'hit') game.cam.shake?.(0.25); } });
  const says = (id: string): void => { word?.(); word = game.says(`m13/glide.${id}`); }, back = (): void => { again++; hero.fold(); game.put(NAMES[on - 1]!); air = open = 0; shut = false; hunt.loses(HUNT.calm); };
  const playing = {
    hunt, get again() { return again; }, get on() { return on; }, hands: 'walk' as const, get to() { return on <= LAST ? LANDS[on]! : FRAME; },
    get todo() { return { text: on > LAST ? 'Go to the door frame' : hero.st === 'glide' ? 'Steer for the next lamp' : 'Jump, and open the umbrella', at: on > LAST ? V(FRAME.x, 1.8, FRAME.z) : V(LANDS[on]!.x, LANDS[on]!.y + 3, LANDS[on]!.z) }; },
    get prompt() { return air > 0.25 && !flown ? { press: 'jump' as const, text: 'Hold: the umbrella' } : null; },
    tick(dt: number) {
      const { pos, vel } = hero, gliding = hero.st === 'glide'; air = hero.grounded || gliding ? 0 : air + dt; if (hero.grounded) { const at = LANDS.findIndex((l) => Math.abs(pos.y - l.y) < 1.2 && Math.abs(pos.x - l.x) < l.hx + 0.6 && Math.abs(pos.z - l.z) < l.hz + 0.6); if (at >= on) { on = at + 1; hunt.loses(0.8); } }
      // (as in mission 7: it carries him level at first, then goes down with him as steeply as the next landing asks for)
      if (gliding && on <= LAST) { const l = LANDS[on]!, { down, on: ahead } = gives(pos.y - l.y, flat(pos, l), (open += dt)); flown = true; vel.y = -down; if (ahead < 1) { vel.x *= ahead ** 0.12; vel.z *= ahead ** 0.12; } if (!shut && open > 0.5 && down > 5) { shut = true; game.sound('umbrella_close', pos); } } else if (!gliding) { open = 0; shut = false; }
      if (on <= LAST) { const cost = hunt.tick(dt, { pos, vel, grounded: hero.grounded, under: under(pos) }); if (cost) fighter.hp = Math.max(0.01 * fighter.maxHp, fighter.hp - cost * fighter.maxHp); if (cost && fighter.hp <= 0.011 * fighter.maxHp) { fighter.hp = fighter.maxHp * 0.6; back(); } } else hunt.loses();
      SKY.spot = hunt.spot; SKY.hot = hunt.hot; SKY.line = hunt.aim?.at ?? null; SKY.reds = on > LAST ? 0 : HUNT.reds;
      if (on >= 2 && !asked) { asked = true; says('asked'); } if (on >= LAST) { if (!night) says('goodnight'); const was = night; night += dt; if (was < 3 && night >= 3) says('all'); SKY.dark = Math.min(1, night / 9); }
      if (on <= LAST && pos.y < LANDS[on]!.y - 6 || hero.dead) back(); return on > LAST && hero.grounded && flat(pos, FRAME) < 2 ? 'done' : 'on';
    },
    skip() { hero.fold(); if (on < LAST) { game.put(NAMES[on]!); on++; } else { on = LAST + 1; game.put('door'); } },
    stop() { word?.(); hero.umbrella = false; hero.fold(); Object.assign(SKY, { reds: 0, spot: null, line: null, dark: 1 }); },
  };
  return playing as unknown as Playing;
};

/** Yun and Fei by the door frame */
export const waiting = once((game: Game) => { const yun = new Standing(game.scene, YUN, { x: FRAME.x + 2.1, y: 0, z: FRAME.z + 2.6, facing: -1.6 }), fei = new Standing(game.scene, FEI, { x: FRAME.x - 1.7, y: 0, z: FRAME.z + 2.2, facing: 1.6 }); for (const w of [yun, fei]) { game.extras.add(w); w.looks = () => game.hero.pos; } void headed(yun.body, 'yun'); void headed(fei.body, 'fei'); return { yun, fei }; });
/** Ten past nine: her phone, and one window lights up */
export const TEN = { do: 1.4, never: 7, lit: 11, over: 13.5 } as const;
export const tenPast: Beat = ({ game, fresh }) => {
  if (fresh) game.put('door'); const { yun, fei } = waiting(game); let t = 0, n = 0, left = false, word: (() => void) | null = null; SKY.dark = 1; SKY.bo = 0; fei.looks = () => yun.pos; yun.looks = () => fei.pos;
  return { hands: 'walk', skip() { left = true; }, tick(dt) { t += dt; if (n < 1 && t > TEN.do) { n = 1; word = game.says('m13/ten-past.do'); } if (n < 2 && t > TEN.never) { n = 2; word?.(); word = game.says('m13/ten-past.never'); } SKY.bo = t > TEN.lit ? 1 : 0; return left || t > TEN.over ? 'done' : 'on'; }, lens: () => (t > TEN.lit - 1 ? shot(V(FRAME.x + 1.9, 1.5, FRAME.z + 6.2), V(FRAME.x - 1.7, 3.6, FRAME.z - 5), 50) : null), stop() { word?.(); SKY.bo = 1; yun.looks = fei.looks = () => game.hero.pos; } } as Playing;
};
/** They'd believe a knock */
export const oneWay: Beat = ({ game }) => { game.put('door'); SKY.dark = 1; SKY.bo = 1; return among(game, 'm13/one-way', waiting(game), 'fei'); };
