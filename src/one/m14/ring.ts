// Mission 14 on the ring itself (missions/m11-m15.md, M14, parts 1, 5, 6 and 8): the district's own street (src/districts/white-wards), standing alone, with
// the tower's floors under it. Three counters in any order; then in the dark, with one arm, down to the breaker; the bench outside; and the second in which all
// signs are out.
//
// Metres from the middle of the tower, y up; bays and marks are the district's (where.ts). From the white door, bay 13, the way goes down to bay 0.
import * as THREE from 'three/webgpu';
import type { Beat, BuildPlace, Extra, Game, Lens, Mark, PlaceParts, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import type { Solid } from '../../core/place';
import { card } from '../../districts/white-wards/card';
import { L } from '../../districts/white-wards/paint';
import { props } from '../../districts/white-wards/props';
import { shapes } from '../../districts/white-wards/shapes';
import tower from '../../districts/white-wards/tower.json';
import { AT, on, RAD, turnOf } from '../../districts/white-wards/where';
import { ZHEN } from '../../duel/body';
import { SERGEANT } from '../../foes/clips/crew';
import type { Foe } from '../../foes/foe';
import { OWN } from '../../foes/kinds';
import type { GangRole } from '../../hero/gang';
import { hairOf } from '../../hero/cuts';
import type { RGB } from '../../hero/garments';
import { STREET } from '../../kit/breath';
import { Less } from '../../kit/less';
import type { Shape } from '../../look/parts/shape';
import { once } from '../m2/talks';
import type { Goes } from '../plain';
import { headed, Standing, shot } from '../standing';
import { arms } from './arms';
import { bound } from './grip';
import { PING } from './staged';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z }), flat = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.z - b.z), away = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
/** a point of a bay, and a mark there; `turn` as in the district: 0 looks out over the hollow, 180 at the front, 90 uphill, -90 down */
const at = (bay: number, x: number, z: number, y = 0.05): Vec => { const [a, b, c] = on(bay, x, y, z); return V(a, b, c); }, mark = (bay: number, x: number, z: number, turn: number): Mark => ({ at: at(bay, x, z), facing: (turnOf(bay) + turn) * RAD });
/** one of the district's own spots */
const spot = (name: string): Mark => { const s = (card.spots as Readonly<Record<string, Mark>>)[name]; return { at: V(s.at.x - AT.x, s.at.y - AT.y, s.at.z - AT.z), facing: s.facing }; };
export const RING14 = {
  /** the three he asks, by the cue of their line; and the sign over each */ counters: [{ id: 'dentist', spot: 'dentist' }, { id: 'midwife', spot: 'midwife' }, { id: 'ward-sister', spot: 'sister' }] as const, asks: 2.1,
  /** the breaker, in bay 0, and the officer before it; so near he shouts (m) */ breaker: { bay: 0, x: -1.7, z: 0.34 }, shouts: 5.5,
  /** who stands in the way: which bay, what, and the level */ stand: [[10, 'baton'], [10, 'baton'], [7, 'shield'], [6, 'baton'], [4, 'hound'], [2, 'shield']] as const, level: 13,
  /** so near they hear him in the dark (m): they have no camp that would wake them */ hears: 8.5, /** s until the right arm begins to wake; s that both pull */ wakes: 60, pulls: 1.4,
} as const;

type Row = readonly [number, number, number, number, number, number, number];
/** What the city has there and a mission has not: slabs, steps, fins and walls of this turn of the tower, solid. A wall with an arch in it is two posts and what they carry */
export function ground(): Solid[] {
  const out: Solid[] = [], box = (x: number, y: number, z: number, l: number, h: number, w: number, turn: number, tone: Solid['tone']): void => { const a = (turn * RAD) / 2; out.push({ x, y, z, hx: l / 2, hy: h / 2, hz: w / 2, rot: { x: 0, y: Math.sin(a), z: 0, w: Math.cos(a) }, tone }); };
  for (const q of tower.boxes as unknown as (readonly unknown[])[]) {
    const [x, y, z, l, h, w, turn] = q as unknown as Row, arch = q[7] as readonly [number, number, number] | undefined; if (y + h / 2 < -3) continue;
    if (!arch) { box(x, y, z, l, h, w, turn, w > 4 || h < 0.6 ? 'floor' : 'wall'); continue; }
    const [half, tall] = arch, c = Math.cos(turn * RAD), s = Math.sin(turn * RAD), side = l / 2 - half; for (const k of [-1, 1]) if (side > 0.02) { const m = k * (half + side / 2); box(x + c * m, y, z - s * m, side, h, w, turn, 'wall'); } if (h > tall) box(x, y - h / 2 + tall + (h - tall) / 2, z, half * 2, h - tall, w, turn, 'wall');
  }
  for (const [x, y, z, l, h, w, turn] of tower.steps as unknown as Row[]) if (y > -3 && y < 24) box(x, y, z, l, h, w, turn, 'floor');
  // (nobody goes on past the two ends of the street: there is nothing yet)
  for (const bay of [-2, 15]) { const p = at(bay, 0, 2.2, 3); box(p.x, p.y, p.z, 0.4, 9, 9, turnOf(bay), 'wall'); } return out;
}
/** what gives light of its own there: how bright, how much of it a breath takes, and which sign it is (the district's own numbers, look.ts) */
const LIT = { 'wards-air': [[0.5, 1, 0.82], 0.85, 0.7], 'wards-cold': [L.cold, 2.3, 0.3], 'wards-tooth': [L.tooth, 2.6, 0.16], 'wards-eye': [L.eye, 2.8, 0.16], 'wards-foot': [L.foot, 2.2, 0.16] } as const;
type Lit = keyof typeof LIT; const off = new Set<Lit>();
/** 'cold': the tubes in every room and over every door, and the small sign with one eye on the pier at bay 4 with them */
export const sign = (name: 'cold' | 'tooth' | 'eye' | 'foot', on: boolean): void => { for (const n of name === 'cold' ? ['wards-cold', 'wards-air'] as const : [`wards-${name}`] as const) if (on) off.delete(n); else off.add(n); };
/** (the district's shapes at their source: what its worker hands to the city is cut already, and no other place can draw on it) */
export const ring: BuildPlace = async (): Promise<PlaceParts> => {
  const phone = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches, made = shapes({ phone, first: true }), drawn: Record<string, Shape> = { ...made.look.shapes }, things: THREE.Object3D[] = [breaker()], lit: { name: Lit; material: THREE.MeshBasicNodeMaterial; now: number }[] = []; off.clear();
  for (const name of Object.keys(LIT) as Lit[]) { const s = drawn[name]; delete drawn[name]; if (!s?.triangles) continue; const material = new THREE.MeshBasicNodeMaterial(), m = new THREE.Mesh(s.build(), material); m.name = name; m.frustumCulled = false; things.push(m); lit.push({ name, material, now: 1 }); }
  let art: Awaited<ReturnType<typeof props>> | null = null; if (typeof document !== 'undefined') try { art = await props({ first: true }); things.push(...art.things); } catch (e) { console.warn('the ring has no beds:', e); }
  const shine = (dt: number): void => { for (const q of lit) { const [c, power, deep] = LIT[q.name]; q.now += ((off.has(q.name) ? 0.04 : 1) - q.now) * Math.min(1, dt * 7); q.material.color.setRGB(c[0], c[1], c[2]).multiplyScalar(power * q.now * (1 - deep * (1 - STREET.swell))); } }; shine(0);
  return {
    look: { ...made.look, shapes: drawn }, things, ground: { solids: [...ground(), ...made.ground.solids] }, solids: made.solids, lamps: made.lamps, lights: { clock: 21, faces: 0.6 }, gone: -8, draw(dt) { STREET.tick(Math.min(dt, 1)); shine(dt); art?.breathes(STREET.swell); },
    marks: { start: mark(3, -1.6, 2.6, 90), dark: mark(13, -1.4, 2.4, -90), breaker: mark(0, -1.7, 1.6, 180), bench: mark(4, 0.2, 2.6, 90), watch: mark(6, -1.4, 2.7, 70), out: mark(6, -1.4, 2.7, -90) }, box: { min: V(-28, -1.5, -28), max: V(28, 17, 28) },
  };
};
/** an iron cupboard with a lever as long as an arm */
function breaker(): THREE.Group {
  const g = new THREE.Group(), iron = new THREE.MeshStandardNodeMaterial({ color: 0x4c5a55, roughness: 0.55, metalness: 0.5 }), red = new THREE.MeshStandardNodeMaterial({ color: 0x9a1f16, roughness: 0.45 }), brass = new THREE.MeshStandardNodeMaterial({ color: 0x9a7638, roughness: 0.35, metalness: 0.9 }), add = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, to: THREE.Object3D = g): THREE.Mesh => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; to.add(o); return o; };
  add(new THREE.BoxGeometry(1.1, 1.75, 0.34), iron, 0, 0.98, 0); add(new THREE.BoxGeometry(0.98, 1.6, 0.03), iron, 0, 0.98, 0.18); for (const x of [-0.32, 0, 0.32]) { add(new THREE.CylinderGeometry(0.05, 0.05, 0.12, 14).rotateX(Math.PI / 2), brass, x, 1.62, 0.22); add(new THREE.BoxGeometry(0.05, 0.5, 0.03), brass, x, 0.45, 0.205); } add(new THREE.CylinderGeometry(0.045, 0.045, 0.5, 16).rotateZ(Math.PI / 2), brass, 0, 1.02, 0.27);
  const lever = new THREE.Group(); lever.name = 'the lever'; lever.position.set(0, 1.02, 0.27); g.add(lever); for (const x of [-0.2, 0.2]) add(new THREE.BoxGeometry(0.035, 0.5, 0.05), iron, x, 0.25, 0, lever); add(new THREE.CylinderGeometry(0.028, 0.028, 0.62, 16).rotateZ(Math.PI / 2), red, 0, 0.52, 0, lever);
  const m = mark(RING14.breaker.bay, RING14.breaker.x, RING14.breaker.z, 0); g.position.set(m.at.x, m.at.y - 0.04, m.at.z); g.rotation.y = m.facing; g.name = 'the breaker'; return g;
}

const INK: RGB = [0.014, 0.012, 0.012], VIOLET: RGB = [0.17, 0.06, 0.26], CLOG: RGB = [0.5, 0.52, 0.48];
const plain = (col: RGB, hair: GangRole['outfit']['hair'], more: Partial<GangRole['outfit']> = {}): GangRole['outfit'] => ({ coat: { col, trim: col.map((v) => v * 0.7) as RGB, hem: 0.76, flare: 0.02, sleeve: 0.6, sash: null, belt: null }, trousers: col, boots: { col: CLOG, top: 1.96, sole: 0.016 }, bracers: null, scarf: null, hat: null, sword: false, hook: false, hair, held: null, ...more });
export const WHO = {
  dentist: { seed: 1451, params: { sex: 0, age: 52, height: 1.72, build: 0.35, muscle: 0.4, skin: 0.42 }, outfit: plain([0.5, 0.3, 0.3], { col: INK, style: 'short' }) }, midwife: { seed: 1452, params: { sex: 1, age: 58, height: 1.58, build: 0.45, muscle: 0.4, skin: 0.44 }, outfit: plain([0.48, 0.42, 0.34], hairOf('knot', 0.7)) },
  sister: { seed: 1453, params: { sex: 1, age: 49, height: 1.64, build: 0.1, muscle: 0.2, skin: 0.4 }, outfit: plain([0.55, 0.6, 0.6], { col: INK, style: 'bun' }) }, coughs: { seed: 1454, params: { sex: 0, age: 74, height: 1.62, build: -0.4, muscle: 0, skin: 0.45 }, outfit: plain([0.2, 0.2, 0.17], hairOf('thin', 0.9)) },
  // the young woman who wants to be like Zhen: very upright, short hair, the left arm tied down
  pupil: { seed: 1455, params: { sex: 1, age: 19, height: 1.65, build: -0.35, muscle: 0.3, skin: 0.37 }, outfit: plain([0.07, 0.07, 0.09], { col: INK, style: 'short' }, { coat: { col: [0.07, 0.07, 0.09], trim: VIOLET, hem: 0.6, flare: 0.05, sleeve: 0.9, sash: VIOLET, belt: null } }) },
} satisfies Record<string, GangRole>;
/** Doctor Lin's torch, at his belt now: he needs the one hand he has. Made with the place, dark, so that no light comes new in a fight */
const torch = once((game: Game) => { const l = new THREE.SpotLight(0xffe9c4, 0, 17, 0.62, 0.7, 1.1), fill = new THREE.PointLight(0xffe2b8, 0, 5, 1.5); l.castShadow = false; l.name = 'the torch at his belt'; game.scene.add(l, l.target, fill); return { l, fill }; });
/** Who stands on the ring in this mission. Made once, before anybody sees it; each is hidden until his beat */
export const folk = once((game: Game) => {
  torch(game);
  const put = (role: GangRole, m: Mark, y = 0): Standing => { const s = new Standing(game.scene, role, { x: m.at.x, y: m.at.y - 0.05 + y, z: m.at.z, facing: m.facing }); game.extras.add(s); return s; };
  const all = { dentist: put(WHO.dentist, mark(9, 0.35, -2.4, -100)), midwife: put(WHO.midwife, mark(1, -1.2, -0.9, 0)), 'ward-sister': put(WHO.sister, mark(5, 1.15, -4.1, 0)), officer: put(SERGEANT, mark(0, -1.7, 1.25, 0)), pupil: put(WHO.pupil, mark(5, -2.2, 0.72, 0)), coughs: put(WHO.coughs, mark(5, -1, 0.72, 0)), ping: put(PING, mark(5, 0.9, 1.1, 20)) };
  if (typeof document !== 'undefined') { void headed(all.ping.body, 'ping'); void headed(all['ward-sister'].body, 'ward-sister'); }
  for (const s of [all.pupil, all.coughs]) { s.st.mode = 'sit'; s.st.seat = 0.46; } all.pupil.st.tied = true; return all;
});
const only = (game: Game, ...names: (keyof ReturnType<typeof folk>)[]): ReturnType<typeof folk> => { const f = folk(game); for (const [k, s] of Object.entries(f)) s.hide(!names.includes(k as never)); return f; };

/** One night with the lamps off. Three counters, in any order, one line each; and he has no answer */
export const counters: Beat = ({ game, fresh }) => {
  if (fresh) game.put('start'); game.light.reset(); const f = only(game, 'dentist', 'midwife', 'ward-sister'), asked = new Set<string>(), where = RING14.counters.map((c) => ({ id: c.id, at: spot(c.spot).at })); let end = 0;
  const near = () => where.find((c) => !asked.has(c.id) && away(c.at, game.hero.pos) < RING14.asks) ?? null; for (const c of RING14.counters) f[c.id].looks = () => (away(f[c.id].pos, game.hero.pos) < 5 ? game.hero.pos : null);
  return Object.assign({
    hands: 'walk' as const, get to() { return where.filter((c) => !asked.has(c.id)).sort((a, b) => away(a.at, game.hero.pos) - away(b.at, game.hero.pos))[0]?.at ?? null; }, get prompt() { return near() ? { press: 'interact' as const, text: 'Ask' } : null; }, get count() { return `Counters ${asked.size} of 3`; },
    tick(dt: number): 'on' | 'done' { const c = near(); if (c && game.hand.consume('interact')) { asked.add(c.id); game.cue(c.id); } return asked.size === 3 && (end += dt) > 4 ? 'done' : 'on'; },
    stop() { for (const s of Object.values(f)) s.looks = null; },
  }, { asked });
};

/** small red lamps over the wards, all of them ringing: thin, and never in step */
class Alarms implements Extra {
  private readonly lamps: THREE.Mesh[] = []; private t = 0; on = true;
  constructor(private readonly game: Game) { for (let bay = 0; bay < 14; bay++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.036, 14, 10), new THREE.MeshBasicNodeMaterial({ color: 0x2a0402 })), p = at(bay, 1.6, 0.16, 3.05); m.position.set(p.x, p.y, p.z); this.lamps.push(m); game.scene.add(m); } game.extras.add(this); }
  draw(dt: number): void { this.t += dt; this.lamps.forEach((m, i) => { const k = this.on ? Math.max(0, Math.sin(this.t * 3.1 + i * 1.7)) ** 2 : 0; (m.material as THREE.MeshBasicNodeMaterial).color.setRGB(0.12 + 1.5 * k, 0.02 + 0.05 * k, 0.015); }); const n = Math.floor(this.t * 1.6); if (this.on && n !== Math.floor((this.t - dt) * 1.6)) { const p = this.lamps[(n * 5) % this.lamps.length].position; this.game.sound('xp_tick', { x: p.x, y: p.y, z: p.z }); } }
  stop(): void { for (const m of this.lamps) m.removeFromParent(); this.game.extras.delete(this); }
}
/** From the white door down to the breaker in the dark, with only his left; and at the end the officer puts his own hand to the lever */
export const round: Beat = ({ game }) => {
  game.put('dark'); game.light.reset(); game.light.blackout(); for (const s of ['tooth', 'eye', 'foot'] as const) sign(s, false); sign('cold', false); const { fight, hero } = game, beam = torch(game); beam.l.intensity = 70; beam.fill.intensity = 5; const f = only(game, 'officer'), alarms = new Alarms(game), less = new Less(fight), worn = arms(game, less), bare = bound(game, { weak: true }), lever = game.scene.getObjectByName('the lever'), men: Foe[] = [], goal = mark(0, -1.7, 1.3, 180).at;
  less.numbs('right'); less.hand = 'left'; void game.readies?.({ baton: 2, shield: 2, hound: 1 }).catch(() => { /* then they are made when they come */ });
  for (const [i, [bay, kind]] of RING14.stand.entries()) men.push(fight.spawn('cleaver_boy', RING14.level, at(bay, i % 2 ? -1.2 : -2.4, i % 2 ? 1.6 : 3.1), { own: OWN[kind], facing: (turnOf(bay) + 90) * RAD }));
  let t = 0, met = 0, pull = 0, up = 0, woke = false; f.officer.looks = () => hero.pos; f.officer.put(at(0, -1.7, 1.25).x, at(0, -1.7, 1.25).z, mark(0, 0, 0, 0).facing);
  const near = (): boolean => men.some((m) => m.alive && !m.gone && away(m.pos, hero.pos) < 9), playing: Goes = {
    get hands() { return up ? 'none' as const : met && !near() ? 'walk' as const : 'all' as const; }, get to() { return up ? null : goal; },
    get prompt() { return met > 5 && !up && !near() && flat(hero.pos, goal) < 1.9 ? { press: 'interact' as const, text: 'Pull it with him', hold: RING14.pulls, far: Math.min(1, pull / RING14.pulls) } : null; },
    lens(): Lens | null { if (!up) return null; const a = at(1, 0.4, 3.9, 2.1), b = at(3, 0, 1, 1.4); return shot(a, up < 1.1 ? { ...goal, y: goal.y + 1.1 } : b, 48, game.camera.aspect); },
    tick(dt) {
      for (const m of men) if (!m.awake && m.alive && away(m.pos, hero.pos) < RING14.hears) m.wake();
      t += dt; if (!woke && t > RING14.wakes) { woke = true; less.wakes('right'); }
      if (!met && away(hero.pos, goal) < RING14.shouts) { met = 0.001; game.enter('breaker'); } if (met) met += dt;
      // he listens to the alarms; then he turns round to the lever himself
      if (met > 4) f.officer.goes(at(0, -1.25, 0.85).x, at(0, -1.25, 0.85).z, mark(0, 0, 0, 180).facing);
      if (!up) { pull = playing.prompt && game.hand.isHeld('interact') ? pull + dt : 0; if (pull >= RING14.pulls) { up = 0.001; game.sound('hit_metal', goal); } if (lever) lever.rotation.x = 1.9 * Math.min(1, pull / RING14.pulls); }
      else { const was = up; up += dt; if (was < 0.5 && up >= 0.5) { game.light.back(); alarms.on = false; } for (const [k, s] of [[0.8, 'cold'], [1.3, 'foot'], [1.8, 'eye'], [2.3, 'tooth']] as const) if (was < k && up >= k) { sign(s, true); game.sound('xp_tick', goal); } }
      return up > 4 ? 'done' : 'on';
    },
    draw() { const p = hero.pos, s = Math.sin(hero.facing), c = Math.cos(hero.facing); beam.l.position.set(p.x + s * 0.25, p.y + 1.15, p.z + c * 0.25); beam.l.target.position.set(p.x + s * 6, p.y + 0.55, p.z + c * 6); beam.fill.position.set(p.x - s * 0.9, p.y + 2, p.z - c * 0.9); },
    stop() { bare(); worn(); less.end(); alarms.stop(); for (const m of men) if (!m.gone) fight.remove(m); f.officer.looks = null; game.light.back(); beam.l.intensity = beam.fill.intensity = 0; if (lever) lever.rotation.x = 0; for (const s of ['cold', 'tooth', 'eye', 'foot'] as const) sign(s, true); },
  };
  return Object.assign(playing, { round: { men, less } });
};
/** Outside her door sit a young woman, very upright, and an old man with a cough. She moves along to let him go first */
export const bench: Beat = ({ game, fresh }) => {
  if (fresh) game.put('bench'); game.light.reset(); const f = only(game, 'pupil', 'coughs', 'ward-sister'); f.pupil.looks = f.coughs.looks = () => game.hero.pos; const bare = bound(game); let t = 0; const door = spot('ward-door').at, ready = (): boolean => t > 9 && away(game.hero.pos, door) < 1.8;
  return { hands: 'walk', to: door, get prompt() { return ready() ? { press: 'interact' as const, text: 'Go in' } : null; }, tick(dt) { t += dt; return ready() && game.hand.consume('interact') ? 'done' : 'on'; }, stop() { bare(); f.pupil.looks = f.coughs.looks = null; } };
};

/** a stick for a sword, and nobody watching: on top of the wall on the other side, between two fins, with the evening behind her. Zhen's own body, without the sash that ties her arm down */
export const ROOF = { bay: 17, /** m from the middle, and up */ r: 27.5, top: 38.3 } as const;
const roof = once((game: Game) => {
  const p = at(ROOF.bay, 0, 20.9 - ROOF.r), s = new Standing(game.scene, { ...ZHEN, outfit: { ...ZHEN.outfit, sword: false, held: null } } as GangRole, { x: p.x, y: ROOF.top, z: p.z, facing: turnOf(ROOF.bay) * RAD }), stick = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 1.05, 10).translate(0, 0.36, 0), new THREE.MeshStandardNodeMaterial({ color: 0x8a6a42, roughness: 0.8 }));
  s.body.sockets.gripL.add(stick); game.extras.add(s); return s;
});
/** All signs go out, teeth, eyes, feet, for one second: and in it, over the hollow on a dark roof, a woman does a sword form with her left hand. The signs come back, and she is still there, until she ties the arm down again.
 *  Then he may go. Ping stands by the bench, for whoever talks to him first */
export const YES = { tooth: 1.2, eye: 1.7, foot: 2.2, /** the lamps too, and the look over the hollow */ dark: 2.6, back: 3.6, ties: 7.2, over: 9, /** so far he goes on (m) */ goes: 7 } as const;
export const yes: Beat = ({ game }) => {
  // (he is in the first picture himself: hidden from the start of a place, he would be drawn for the first time only after the film, and come a second late)
  game.put('watch'); game.light.reset(); const f = only(game, 'ping'), her = roof(game), from = { ...game.hero.pos }, eye = at(6, -1.4, 3.9, 1.7), signs = ['tooth', 'eye', 'foot'] as const; let t = 0, asked = false;
  const lit = (): void => { game.light.back(); for (const s of signs) sign(s, true); }, near = (): boolean => !asked && flat(f.ping.pos, game.hero.pos) < 1.9; f.ping.looks = () => (flat(f.ping.pos, game.hero.pos) < 5 ? game.hero.pos : null); her.st.tied = false;
  return {
    get hands() { return t < YES.over ? 'none' as const : 'walk' as const; }, skip() { if (t < YES.over) { if (t < YES.dark) game.put('out'); t = YES.over; lit(); } },
    get prompt() { return t < YES.over ? null : near() ? { press: 'interact' as const, text: 'Talk to Ping' } : { press: 'walk' as const, text: 'Go on' }; },
    tick(dt) {
      const was = t, now = (k: number): boolean => was < k && t >= k; t += dt; for (const s of signs) if (now(YES[s])) { sign(s, false); game.sound('xp_tick', eye); } if (now(YES.dark)) { game.light.blackout(); game.put('out'); } if (now(YES.back)) lit(); if (now(YES.ties)) her.st.tied = true;
      if (t < YES.over) return 'on'; if (near() && game.hand.consume('interact')) { asked = true; game.cue('talks-to-ping'); } return flat(from, game.hero.pos) > YES.goes ? 'done' : 'on';
    },
    draw() {
      // the form: slow, a cut, a turn of the wrist, a thrust; the arm that is whole is the left one. Then the arm comes down, and is tied
      const u = t * 0.9, p = her.pos, home = turnOf(ROOF.bay) * RAD; if (t >= YES.ties) { her.st.contact = undefined; her.facing = home; return; }
      her.facing = home + 0.7 + 0.5 * Math.sin(u * 0.5); const s = Math.sin(her.facing), c = Math.cos(her.facing), side = 0.45 * Math.sin(u), up = 1.3 + 0.42 * Math.sin(u * 0.7 + 0.6), out = 0.42 + 0.12 * Math.cos(u * 1.4);
      her.st.contact = { weight: 1, left: { x: p.x + c * (0.2 + side) + s * out, y: p.y + up, z: p.z - s * (0.2 + side) + c * out, curl: 0.95 } }; her.st.dips = 0.25 + 0.2 * Math.sin(u * 0.8);
    },
    lens(): Lens | null {
      if (t >= YES.over) return null; if (t < YES.dark) return shot(at(5, 0.2, 1.7, 2.1), at(9, 1.2, 1.4, 2.8), 48, game.camera.aspect);
      const k = Math.min(1, (t - YES.dark) / (YES.ties - YES.dark)); return { ...shot(eye, { ...her.pos, y: her.pos.y + 1.05 }, 9 - 3.6 * k * k * (3 - 2 * k), game.camera.aspect), hero: false };
    },
    stop() { her.st.contact = undefined; f.ping.looks = null; lit(); },
  };
};
