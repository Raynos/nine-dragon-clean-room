// What is played in the fifth mission, beat by beat, but for Foreman Wu's fight and her collar (m5-hall.ts) and nine o'clock (m5-nine.ts).
import { AboveBox } from '../game/above-box';
import { abs, dot, normalView, normalize, positionView, pow, smoothstep, uv } from 'three/tsl';
import * as THREE from 'three/webgpu';
import type { Beat, Game, Lens, Playing } from '../../pages/one/types';
import type { Vec } from '../core/hook';
import { angDiff } from '../core/rng';
import { M } from '../metrics';
import type { Foe } from '../foes/foe';
import { send } from '../foes/kinds';
import { Box } from '../hack/box';
import { Gate, gate as machine, Gated } from '../hack/gate';
import { BoxView } from '../hack/view';
import { Sweep } from '../kit/sweep';
import { flat, once, shot } from './m2/talks';
import { Cast } from './m4/cast';
import { says } from './cabin';
import { FEI, FONG, GLUE, KANG, PENG, PUBLIC, WU_ROLE, YUN } from './m5-folk';
import { drawnFirst, fighterOf, wuHead } from './m5-hall';
import { nineOf } from './m5-nine';
import { DOOR, FACE_LIGHT, GATE, LEDGE, LOCK, POST, ROOF, TERRACE, TUNNEL } from './m5-places';
import { signs } from '../look/hall/station-signs';
import type { Standing } from './standing';

const PI = Math.PI, V = (x: number, y: number, z: number): Vec => ({ x, y, z });
/** he turns to somebody */
export const turns = (game: Game, to: Vec, dt: number, rate = 5): void => { const h = game.hero, off = angDiff(h.facing, Math.atan2(to.x - h.pos.x, to.z - h.pos.z)); h.facing += Math.sign(off) * Math.min(Math.abs(off), rate * dt); };

/** A talk with some of them round him: whoever has the word is in the picture. `cuts`: other pictures, by the id of the line */
export function round(game: Game, id: string, who: Readonly<Record<string, Standing>>, o: { faces?: string; cuts?: Readonly<Record<string, () => Lens>>; tick?(dt: number, line: string | null): void; over?(): void; side?: number; /** he stands there with his hands empty, and looks at whoever has the word */ calm?: boolean } = {}): Playing {
  const above = new AboveBox(), talk = game.talk(id), quest = `m5/${id}`, first = Object.keys(who)[0], him = () => game.hero.pos; let last = o.faces ?? first, cut: string | null = null; const soft = game.scene.getObjectByName(FACE_LIGHT) as THREE.PointLight | undefined;
  for (const [name, s] of Object.entries(who)) { s.speaks = () => says(quest, game.line) === name; s.looks = () => { const w = says(quest, game.line) ?? last; return w === name || !who[w] ? him() : who[w].pos; }; }
  return {
    ...(o.calm && { body: () => { const p = him(), at = (who[last] ?? who[first]).pos, sits = (who[last] ?? who[first]).st.mode === 'sit'; return { pos: { x: p.x, y: p.y - M.bodySkin, z: p.z }, facing: game.hero.facing, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'move' as const, armed: false, action: null, clip: null, blow: null, lookAt: { x: at.x, y: at.y + (sits ? 0.9 : 1.5), z: at.z } }; } }),
    hands: 'none', skip: () => talk.skip?.(), draw: (dt, k) => talk.draw?.(dt, k), stop() { if (soft) soft.intensity = 0; for (const s of Object.values(who)) s.speaks = null; talk.stop(); o.over?.(); },
    tick(dt) { const w = says(quest, game.line); if (w && who[w]) last = w; if (game.line) cut = game.line; turns(game, (who[last] ?? who[first]).pos, dt); o.tick?.(dt, game.line); return talk.tick(dt); },
    lens() {
      const other = cut && o.cuts?.[cut]; if (other) { if (soft) soft.intensity = 0; return other(); } const his = says(quest, game.line) === 'tao', p = him(), them = (who[last] ?? who[first]), a = his ? p : them.pos, b = his ? them.pos : p, d = Math.max(0.8, flat(a, b)), x = (b.x - a.x) / d, z = (b.z - a.z) / d, sits = !his && them.st.mode === 'sit', high = (his ? 1.52 : them.body.body.rig.m.H * 0.88) - (sits ? 0.62 : 0), far = Math.min(1.75, d * 0.8), side = (o.side ?? 1) * 0.5;
      // (from the other side than the lens and a little above, so that the face has a light and a dark half)
      if (soft) { soft.position.set(a.x + x * 0.95 - z * side * 1.3, a.y + high + 0.32, a.z + z * 0.95 + x * side * 1.3); soft.intensity = FACE.power; }
      return above.over(1 / 60, shot({ x: a.x + x * far + z * side, y: a.y + high + 0.05, z: a.z + z * far - x * side }, { x: a.x, y: a.y + high - 0.17, z: a.z }, 38), [{ x: a.x, y: a.y + high, z: a.z }]);
    },
  };
}
/** how strong the soft light on a face is */
export const FACE = { power: 2.7 };
const waiting = new WeakSet<Standing>();
const put = (game: Game, name: string, role: ConstructorParameters<typeof Standing>[1], mark: string): Standing => {
  const m = game.marks[mark], cast = Cast.in(game), s = cast.put(name, role, { ...m.at, facing: m.facing }); if (role === WU_ROLE) void wuHead(s.body); waiting.delete(s); s.hide(false); return s;
};
/** Whoever comes in later in this place is made now and drawn under the floor, so that he is there at once when it is his turn */
const waitsBelow = (game: Game, name: string, role: ConstructorParameters<typeof Standing>[1], mark: string): void => { if (Cast.in(game).has(name)) return; const s = put(game, name, role, mark); s.hide(true); waiting.add(s); if (role === WU_ROLE) fighterOf(game); /* (a head is some time on its way: whoever waits is drawn once more when it is there) */ void Promise.all([Cast.in(game).whole(), role === WU_ROLE && wuHead(s.body)]).then(() => { lit(game, s); if (waiting.has(s)) s.hide(true); }); };
/** the weak light of a film on a face, from the lens's side (look/light/one.ts): in the switch hall nobody can be read without it. It changes shaders, so it comes with the head */
const lit = (game: Game, ...who: Standing[]): void => { for (const s of who) game.light.edge?.on(s.body.group); };

/** before anybody sees a place: whoever stands in its first picture is there, with a finished head */
export async function peopled(game: Game): Promise<void> {
  const cast = Cast.in(game), names = { home: ['fong', 'yun', 'fei', 'kang'], switch: ['wu'], steps: ['kang'], roof: ['yun', 'fei', 'peng', 'glue'] }[game.id] ?? [];
  if (game.id === 'home') seated(game); if (game.id === 'roof') { nineOf(game); housemates(game); } if (game.id === 'switch') waitsBelow(game, 'wu', WU_ROLE, 'wu'); if (game.id === 'steps') waitsBelow(game, 'kang', KANG, 'kang');
  const who = names.map((n) => cast.has(n)!); await Promise.all([cast.whole(), game.id === 'switch' && wuHead(who[0].body)]); lit(game, ...who);
}
const seated = (game: Game) => ({ fong: put(game, 'fong', FONG, 'fong'), yun: put(game, 'yun', YUN, 'yun'), fei: put(game, 'fei', FEI, 'fei'), kang: put(game, 'kang', KANG, 'door') });

// ---------------------------------------------------------------- 1. Unopened
export const unopened: Beat = ({ game }) => {
  game.put('start'); const { fong, yun, fei, kang } = seated(game), at = game.marks.kang; let came = false;
  const comes = (): void => { if (!came) { came = true; kang.goes(at.at.x, at.at.z, at.facing, 1.5); } };
  const paper = (): Lens => shot(V(0.75, 1.75, 0.35), V(-0.25, 0.95, -1.6), 52), table = (): Lens => shot(V(0.35, 1.42, -0.15), V(0.79, 0.93, -0.88), 34);
  return drawnFirst(game, round(game, 'unopened', { fong, yun, fei, kang }, { cuts: { bills: paper, soles: table }, tick: (_dt, line) => { if (line === 'electricity' || line === 'wu' || line === 'soles') comes(); } }), fong, yun, fei, kang);
};

// ---------------------------------------------------------------- 2. One gate
/** he walks, and the screen marks where to (src/mmo/page.ts) */
type Marked = Playing & { readonly to: { x: number; y: number; z: number } | null };
export const gallery: Beat = ({ game, fresh }) => {
  if (fresh) game.put('start'); let done = false; doors(game); waitsBelow(game, 'yun', YUN, 'bridge'); waitsBelow(game, 'wu', WU_ROLE, 'wu');
  return { /** the bridge at the hall's end */ to: game.marks.bridge.at, tick() { if (game.hero.pos.z < 9.4) done = true; return done ? 'done' : 'on'; }, stop() {} };
};
/** the gate, once for the place: shut till he has had it open */
const doors = once((game: Game) => {
  const g = new Gate(game.fight.phys, { ...GATE }), steel = new THREE.MeshStandardNodeMaterial({ color: 0x59636a, roughness: 0.45, metalness: 0.7 }), bar = new THREE.MeshStandardNodeMaterial({ color: 0xc7a23a, roughness: 0.5, metalness: 0.4 }), mesh = new THREE.Mesh(new THREE.BoxGeometry(GATE.hx * 2, GATE.hy * 2, GATE.hz * 2), steel);
  for (let i = -2; i <= 2; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.1, GATE.hy * 2, GATE.hz * 2 + 0.1), bar); b.position.x = i * 0.5; mesh.add(b); } mesh.add(signs('danger', [{ at: [0.25, 0.25, GATE.hz + 0.06] }]));
  game.scene.add(mesh); const draw = (): void => { mesh.position.set(GATE.x, GATE.y + g.far * 2.7, GATE.z); }; draw(); game.extras.add({ draw, stop() { game.scene.remove(mesh); } }); return g;
});
/** Fei's: a round body the size of a teapot, four arms with their rotors, and a small lamp in front */
const drone = (): THREE.Group => {
  const g = new THREE.Group(), add = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number): THREE.Mesh => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.frustumCulled = false; g.add(o); return o; };
  const coat = new THREE.MeshStandardNodeMaterial({ color: 0xc8641f, roughness: 0.5 }), dark = new THREE.MeshStandardNodeMaterial({ color: 0x15161a, roughness: 0.6 }), blur = new THREE.MeshBasicNodeMaterial({ color: 0xb8c4d0, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide });
  add(new THREE.SphereGeometry(0.1, 20, 12).scale(1, 0.62, 1.15), coat, 0, 0, 0); add(new THREE.SphereGeometry(0.022, 12, 8), new THREE.MeshBasicNodeMaterial({ color: 0xffd9a0 }), 0, 0, 0.12);
  for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { add(new THREE.CylinderGeometry(0.009, 0.012, 0.2, 8).rotateX(PI / 2), dark, x * 0.1, 0.02, z * 0.1).rotation.y = Math.atan2(x, z); add(new THREE.CylinderGeometry(0.018, 0.018, 0.05, 10), dark, x * 0.17, 0.035, z * 0.17); add(new THREE.CircleGeometry(0.105, 24).rotateX(-PI / 2), blur, x * 0.17, 0.065, z * 0.17); }
  return g;
};
const lamp = once((game: Game) => {
  const soft = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide } as const, light = new THREE.MeshBasicNodeMaterial({ color: 0xffe9bd, ...soft });
  // (thick in the middle and nothing at its edge, and thinner the farther it comes)
  light.opacityNode = pow(abs(dot(normalize(normalView), normalize(positionView))), 2.5).mul(uv().y.mul(0.07).add(0.012)); const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 1.9, 1, 40, 1, true).translate(0, -0.5, 0).rotateX(-PI / 2), light);
  const pool = new THREE.Mesh(new THREE.CircleGeometry(1.9, 40).rotateX(-PI / 2), new THREE.MeshBasicNodeMaterial({ color: 0xffe9b0, ...soft })), hers = drone(), all = [beam, pool, hers];
  (pool.material as THREE.MeshBasicNodeMaterial).opacityNode = smoothstep(1, 0.72, uv().sub(0.5).length().mul(2)).mul(0.2);
  for (const o of all) { o.frustumCulled = false; o.visible = false; game.scene.add(o); }
  return { hide() { for (const o of all) o.visible = false; }, draw(s: Sweep, t: number) {
    const a = s.plan.from(), b = s.spot(), l = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z), on = s.on; beam.visible = pool.visible = on; hers.visible = s.blocked > 0;
    beam.position.set(a.x, a.y, a.z); beam.lookAt(b.x, b.y, b.z); beam.scale.set(1, 1, l); pool.position.set(b.x, b.y + 0.03, b.z); (pool.material as THREE.MeshBasicNodeMaterial).color.setRGB(1.2, 1.05 - 0.9 * s.hot, 0.7 - 0.65 * s.hot);
    hers.position.set(a.x + ((b.x - a.x) / l) * 0.9, a.y + ((b.y - a.y) / l) * 0.9 + 0.03 * Math.sin(t * 9), a.z + ((b.z - a.z) / l) * 0.9); hers.rotation.set(0.12 * Math.sin(t * 5), Math.atan2(a.x - b.x, a.z - b.z) + 0.25 * Math.sin(t * 1.7), 0.1 * Math.sin(t * 6.3));
  } };
});
/** her drones, and how long each lasts (s); how far the gate gets by itself, and how long it hangs there till she has it (s) */
export const DRONES = { all: 3, secs: 4 } as const, STUCK = { at: 0.22, secs: 1.5 } as const;
/** where the way goes on, past the gate */
const BEHIND = V(0, 0.9, -16.4);

export const gate: Beat = ({ game, fresh }) => {
  const { fight, hero } = game, g = doors(game), beam = lamp(game), level = fight.fighter.level; if (fresh) { game.put('bridge'); g.open = false; g.far = 0; g.tick(fight); }
  const nav = new Gated(fight.nav, [g]), foes = [send(fight, 'spear', level, V(0, 0, -3), { nav }), send(fight, 'rifle', level, { ...POST }, { nav })] as const, [, rifle] = foes; for (const f of foes) { f.facing = 0; f.wake(); }
  const sweep = new Sweep(fight, { from: () => V(rifle.pos.x, rifle.pos.y + 1.7, rifle.pos.z + 0.3), a: V(0, 0, 5), b: V(0.6, 0, -9), secs: 4, r: 1.9, sure: 0.35 }); let drones: number = DRONES.all, hangs = -1, opened = false, here = false, t = 0; waitsBelow(game, 'yun', YUN, 'bridge'); waitsBelow(game, 'wu', WU_ROLE, 'wu');
  // (he shoots at what his lamp has found, and at nothing else)
  const mind = rifle.mind!, own = mind.fight!.bind(mind); mind.fight = () => (sweep.found ? own() : true);
  const lock = machine(g, V(0, 3.4, -11.9), { at: LOCK, hold: 5, text: 'Open the lock' }), box = new Box(fight, [{ id: 'gate', at: LOCK, text: 'Open the lock', hold: 5, reach: 2, ready: () => !opened && lock.ready(), obeys() { opened = true; hangs = 0; g.open = true; game.sound('lever', LOCK); } }], { drones: () => false });
  const view = new BoxView(box, game.scene, (id) => game.sound(id)), meshes = game.scene.children.slice(-1);
  const fei = (): void => { if (drones <= 0 || !rifle.open) return; if (drones === DRONES.all) game.cue('lamp-crosses'); drones--; sweep.block(DRONES.secs); game.sound('drone_hum', rifle.pos); };
  box.onEvent((e) => { if (e.type === 'starts') fei(); });
  const yun = (): void => { const s = Cast.in(game).put('yun', YUN, { x: 0, y: 0, z: -13.1, facing: 0 }); s.hide(false); here = true; s.looks = () => hero.pos; game.cue('gate-too-heavy'); };
  const playing: Marked = {
    /** the lock, and once it is open the bridge behind the gate */ get to() { return opened ? BEHIND : LOCK; },
    get prompt() { return box.offer; }, get count() { return !opened && drones < DRONES.all ? `${drones} ${drones === 1 ? 'drone' : 'drones'}` : null; },
    tick(dt) {
      t += dt; const was = sweep.blocked, z = hero.pos.z;
      if (rifle.alive) rifle.facing = Math.atan2(sweep.spot().x - rifle.pos.x, sweep.spot().z - rifle.pos.z); sweep.lit = rifle.open; sweep.tick();
      // (the one she sent for the lock is hit after four: the light starts back along the bridge from its far end)
      if (was > 0 && sweep.blocked === 0 && box.on?.id === 'gate') { sweep.restart(); game.sound('drone_zap', rifle.pos); }
      if (!opened && ((drones === 3 && z < 3.5) || (drones === 2 && z < -1 && sweep.hot > 0.2 && !box.asking))) fei();
      box.tick(game.hand, fight.look);
      if (hangs >= 0) { hangs += dt; if (g.far >= STUCK.at && hangs < STUCK.secs) { g.far = STUCK.at; if (!here) yun(); } else g.tick(fight); } else g.tick(fight);
      /* (a fall is not a defeat: he stands on the bridge again, and all goes on) */ if (fight.fighter.down && !hero.dead) return 'lost'; return z < -15.8 ? 'done' : 'on';
    },
    draw(dt) { beam.draw(sweep, t); const p = hero.pos, c = Math.cos(hero.facing), n = Math.sin(hero.facing); view.draw(dt, V(p.x + n * 0.45 - c * 0.2, p.y + 1.25, p.z + c * 0.45 + n * 0.2), game.camera); },
    // (whoever is still on the bridge is on the far side of a gate that comes down again)
    stop() { beam.hide(); for (const m of meshes) game.scene.remove(m); for (const f of foes) if (!(f as Foe).gone) fight.remove(f); if (hero.pos.z < -14) { g.open = false; Cast.in(game).away('yun'); } },
  };
  return playing;
};

// ---------------------------------------------------------------- 3. The hall
export const hall: Beat = ({ game, fresh }) => {
  if (fresh) game.put('inside'); const wu = put(game, 'wu', WU_ROLE, 'wu'), g = doors(game); g.open = false; const { hero } = game; hero.walk = { to: { ...game.marks.inside.at }, pace: 1.6, facing: PI };
  const p = round(game, 'rubber-soles', { 'foreman-wu': wu }, { tick: () => g.tick(game.fight), over() { hero.walk = null; }, cuts: { touch: () => shot(V(-1.7, 0.75, -17.2), V(0.45, 1.05, -19.4), 46) } }); return fresh ? drawnFirst(game, p, wu) : p;
};

// ---------------------------------------------------------------- 5. The strip, and 6. Slow with the lights
/** twenty of them in the dark, and nobody dares to move */
const guards = (game: Game, n: number, below = false): void => { const c = Cast.in(game); for (let i = 0; i < n; i++) { const s = c.put(`guard ${i}`, PUBLIC[(i * 2) % PUBLIC.length], { x: -3.2 + 1.3 * (i % 6), y: 0, z: -17.2 - 1.4 * Math.floor(i / 6), facing: PI }); s.looks = null; s.hide(below); } };
export const strip: Beat = ({ game, fresh }) => {
  game.light.reset(); const was = { ...game.hero.pos, yaw: game.hero.facing }; game.put('strip'); /* (his feet come along: left where they were, they pull him down to the floor) */ game.him.carried(was, { ...game.hero.pos, yaw: game.hero.facing }); const wu = put(game, 'wu', WU_ROLE, 'sits'); wu.st.mode = 'sit'; wu.st.seat = 0.1; guards(game, 6, true); let knocked = false;
  const board = (): Lens => shot(V(0.4, 1.7, -48.6), V(0, 3.9, -53.3), 52), paper = (): Lens => shot(V(-0.75, 1.75, -50.6), V(0.05, 0.62, -52.9), 40);
  const p = round(game, 'strip', { 'foreman-wu': wu }, { side: -1.7, calm: true, cuts: { lamps: paper, polish: board }, tick(_dt, line) { if (line === 'slow' && !knocked) { knocked = true; game.sound('door', game.marks.inside.at); } }, over() { wu.st.mode = 'move'; } });
  // (the grab at her collar ends in a deep bend, and he is two seconds coming up from it: they pass here, before the first picture. And so does her sitting down: the lens is set for her sitting, and cut off her head while she still stood)
  for (let i = 0; i < 75; i++) { game.him.update(1 / 30, p.body!(0)!); wu.draw(1 / 30); } return fresh ? drawnFirst(game, p, wu) : p;
};
const lamps = once((game: Game) => { const m = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 0.05, 0.1), new THREE.MeshBasicNodeMaterial({ color: new THREE.Color(0.25, 1.3, 0.5) }), 12), q = new THREE.Matrix4(); for (let i = 0; i < 12; i++) { const k = i / 11; m.setMatrixAt(i, q.makeTranslation(-0.4 + (TUNNEL.x + 0.1) * k, 0.03, -50.2 - 1 * k)); } m.frustumCulled = false; game.scene.add(m); return m; });
/** out by the cables, while behind him it goes dark */
export const lights: Beat = ({ game, fresh }) => {
  if (fresh) game.put('strip'); const wu = put(game, 'wu', WU_ROLE, 'sits'); wu.looks = () => game.hero.pos; lamps(game); guards(game, 6); let t = 0, dark = false;
  const at = game.marks.tunnel.at;
  return {
    hands: 'walk', to: at,
    tick(dt) { t += dt; if (!dark && t > 1.2) { dark = true; game.light.blackout(); game.sound('blackout_down'); wu.goes(-1.2, -52.2, 0); } return flat(game.hero.pos, at) < 1.15 ? 'done' : 'on'; },
    // (for a moment one looks back: she has her hand on the lever, and down the hall nobody moves)
    lens: () => (t < 2.6 ? shot(V(1.2, 1.7, -51.9), V(-0.6, 1.4, -30), 50) : null), stop() { Cast.in(game).clear('guard'); },
  };
};
/** Out of the hole with a run, and down over the roofs. Whoever comes down short of the terrace is up on the ledge again */
export const glide: Beat = ({ game }) => {
  const { hero } = game; hero.umbrella = true; game.put('start'); waitsBelow(game, 'kang', KANG, 'kang'); let air = 0, flown = false;
  const at = V(0, 0, DOOR.z + 4.4), playing: Marked = {
    hands: 'walk', to: at, get prompt() { return air > 0.25 && !flown ? { press: 'jump' as const, text: 'Hold: the umbrella' } : null; },
    tick(dt) {
      const { pos } = hero; air = hero.grounded || hero.st === 'glide' ? 0 : air + dt; if (hero.st === 'glide') flown = true; const there = pos.z < TERRACE + 0.5;
      if ((!there && (hero.grounded ? pos.y < LEDGE - 4 : pos.y < -6)) || pos.y < -8 || hero.dead) { game.put('ledge'); air = 0; flown = false; }
      return there && hero.grounded && pos.y > -0.5 && (Math.abs(pos.x) < 3.6 ? pos.z < at.z + 1.2 : flat(pos, at) < 3) ? 'done' : 'on';
    }, stop() { hero.umbrella = false; hero.fold(); },
  };
  return playing;
};

// ---------------------------------------------------------------- 7. The step
export const step: Beat = ({ game, fresh }) => {
  game.put('step'); const kang = put(game, 'kang', KANG, 'kang'), lift = game.marks.lift.at, sees = (): Lens => shot(V(-3.2, 2.1, DOOR.z + 0.6), V(lift.x, 17, lift.z), 58); let sat = false; const me = game.hero.pos;
  const p = round(game, 'who-is-it', { kang }, { cuts: { birdcage: sees }, tick(_dt, line) { if (line === 'there') { sat = true; kang.goes(-1.1, DOOR.z + 1.5, 0.2, 0.9); } } });
  const all: Playing = { ...p, tick(dt) { return p.tick(dt); }, lens: (dt) => (sat ? shot(V(1.9, 1.2, DOOR.z + 5.2), V(-0.55, 1.12, DOOR.z + 2), 40) : p.lens!(dt)), body: () => (sat ? { pos: { x: me.x, y: me.y - 0.3, z: me.z + 0.05 }, facing: 0, vel: V(0, 0, 0), grounded: true, mode: 'sit', seat: 0.3, armed: false, action: null, clip: null, blow: null } : null) };
  return fresh ? drawnFirst(game, all, kang) : all;
};

// ---------------------------------------------------------------- 8. Up through the house, and the goodnights
const housemates = once((game: Game) => { const peng = put(game, 'peng', PENG, 'peng'), glue = put(game, 'glue', GLUE, 'glue'), look = (s: Standing) => () => (flat(game.hero.pos, s.pos) < 3.4 ? game.hero.pos : null); peng.looks = look(peng); glue.looks = look(glue); return { peng, glue }; });
export const house: Beat = ({ game, fresh }) => {
  if (fresh || game.hero.pos.z < 20) game.put('start'); const { peng, glue } = housemates(game), { cast } = nineOf(game);
  // (whoever runs up hears the house out: the next beat's words would cut it off. For so long at the most)
  let up = false, t = 0; const p: Marked = { hands: 'walk', /** out on to the roof, and there to her, where the next beat sends him too */ get to() { return up ? game.marks.talk.at : V(0, 0.9, ROOF.mouth - 1.4); }, tick: (dt) => { up ||= game.hero.pos.z < ROOF.mouth - 0.8 && game.hero.pos.y > -0.5; if (up) t += dt; return up && (t > 12 || (game.said?.('house') ?? true)) ? 'done' : 'on'; }, stop() {} };
  return drawnFirst(game, p, cast.has('yun')!, cast.has('fei')!, peng, glue);
};
/** Shing's last words come from every window. She sits there already; he goes to her. She can be spoken to when the block has said goodnight */
export const goodnight: Beat = ({ game, fresh }) => {
  if (fresh) game.put('roof'); const { cast } = nineOf(game), yun = cast.has('yun')!, stands = game.marks.talk.at, GOES = 13; let t = 0, done = false;
  const p: Marked = {
    hands: 'walk', to: stands, use: () => (t > GOES && flat(game.hero.pos, stands) < 3 ? { at: { ...yun.pos, y: yun.pos.y + 1.3 }, word: 'Talk', press() { done = true; } } : null),
    tick(dt) { t += dt; return done || (t > GOES + 1 && flat(game.hero.pos, stands) < 1.1) ? 'done' : 'on'; }, stop() {},
  };
  return fresh ? drawnFirst(game, p, yun, cast.has('fei')!) : p;
};
