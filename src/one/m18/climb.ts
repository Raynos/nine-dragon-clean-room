// Mission 18, forty floors: up the hollow of the tower from the second landing. Two beats, so that each has its save.
//
//   climb   along the landing, past the doors; where the floor above was never laid stand four crates: up over them
//   lift    along the upper landing to the gap in its rail. The counterweight of the lift comes by out there, and waits, and goes down again. Fei makes it obey:
//           whoever stands on it is taken up eleven floors in one go. A watcher drone's light goes round up there (eye.ts): one runs through it
//
// A piece of the tower, sixteen floors high, in a place of its own; the New Tower's builder makes the real one, and then this moves over.
import * as THREE from 'three/webgpu';
import type { Beat, BuildPlace, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import type { Paint } from '../../look/parts/shape';
import { Shape } from '../../look/parts/shape';
import type { Goes } from '../plain';
import { Lit } from '../roof/lit';
import { Eye } from './eye';
import { Round } from './tower';
import { at, beside, degOf, DOOR, doorAt, mark, on, plain, RAD, RING, up as over } from './where';

const { storey } = RING;
export const CLIMB = {
  /** the crates: behind which angle they stand, and so many degrees of the floor above are open there */ crates: 300, gap: 9, steps: [1.0, 2.0, 2.95] as const,
  /** the counterweight: where it hangs (degrees, m from the middle), its half width; the rail is open there */ weight: { deg: 234, r: 19.9, half: 1.35 }, rail: 2.1,
  /** it stands at the landing so long, and is gone so long (s); and so many floors it takes him up, so fast (m/s) */ waits: 5, away: 3.4, floors: 11, pace: 5.2,
  /** the sheet of paper on the wall that somebody has left there */ sheet: 247,
} as const;
const IRON: Paint = { scan: 'plain', tint: [0.16, 0.15, 0.14], metal: 0.6, wet: 0.4, grime: 0.5 }, CRATE: Paint = { scan: 'wood-planks', tint: [0.95, 0.8, 0.6], wet: 0.12, grime: 0.2 }, PAPER: Paint = { scan: 'plain', tint: [0.66, 0.6, 0.46], wet: 0.02 };
const top = storey * (1 + CLIMB.floors);
export const well: BuildPlace = () => plain(() => {
  const s = new Round(), lit = new Lit(), { crates, gap, steps, weight, sheet } = CLIMB, phone = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
  // the lower landing whole; the upper one with the hole over the crates, and with no rail where the weight comes by; and the one he gets off at
  s.walk(RING.from, RING.to); for (let n = 1; n <= DOOR.many; n++) s.door(n, 0, { wedge: n === 7 }); s.wall(RING.from, doorAt(1) - DOOR.step / 2); s.wall(doorAt(DOOR.many) + DOOR.step / 2, RING.to); s.grilles();
  const open = (CLIMB.rail / RING.rail) / RAD / 2; s.walk(RING.from, weight.deg - open, storey); s.walk(weight.deg - open, weight.deg + open, storey, false, true); s.walk(weight.deg + open, crates - gap / 2, storey); s.walk(crates + gap / 2, RING.to, storey);
  for (let n = 1; n <= DOOR.many; n++) s.door(n, storey, { wedge: n === 3 }); s.wall(RING.from, doorAt(1) - DOOR.step / 2, storey); s.wall(doorAt(DOOR.many) + DOOR.step / 2, RING.to, storey); s.grilles(storey);
  s.walk(224, weight.deg - open, top); s.walk(weight.deg - open, weight.deg + open, top, false, true); s.walk(weight.deg + open, 252, top); for (const n of [1, 2, 3, 4]) s.door(n, top);
  // flat crates with the company's furniture in it, one on another: a step, a step, a step, and up through the hole
  steps.forEach((h, i) => { const x1 = 1.75 - i * 1.12, x0 = i === 2 ? -1.75 : x1 - 1.12; s.solid(crates, x0, x1, 0, h, -1.65, -0.12, 'floor'); s.shape.at([...on(crates, RING.wall)] as never, 90 - crates, () => { for (let y = 0; y < h - 0.02; y += 0.49) s.shape.box([x0 + 0.01, y, -1.65], [x1 - 0.01, Math.min(h, y + 0.48), -0.12], CRATE, { bevel: 0.015 }); }); });
  // a carter's sheet, a year and a half old
  s.shape.at([...on(sheet, RING.wall, storey)] as never, 90 - sheet, () => { s.shape.box([-0.14, 1.32, -0.012], [0.14, 1.72, -0.004], PAPER); for (let i = 0; i < 4; i++) s.shape.box([-0.1, 1.62 - i * 0.07, -0.014], [0.1 - 0.03 * (i % 3), 1.632 - i * 0.07, -0.0125], IRON); });
  // the two rails that the weight runs on, all the way up
  const w = at(weight.deg, weight.r); for (const e of [-1, 1]) { const p = beside(weight.deg, e * (weight.half + 0.12), weight.r - RING.wall); s.shape.tube([[p.x, -storey * 2, p.z], [p.x, top + storey * 2, p.z]], 0.05, IRON, 6); }
  const floors = Array.from({ length: phone ? 9 : 15 }, (_, i) => ({ y: (i - 1) * storey, lit: i < 14 })), near = (d: number): boolean => d > RING.from - 1 && d < RING.to + 1; s.far(floors, (d, y) => near(d) && (y === 0 || Math.abs(y - storey) < 0.1 || (Math.abs(y - top) < 0.1 && d < 253)));
  const deck = new Shape(), h = weight.half; deck.box([-h, -0.16, -h], [h, 0, h], IRON, { bevel: 0.02 }); for (const x of [-0.8, 0, 0.8]) deck.box([x - 0.3, -1.5, -h + 0.2], [x + 0.3, -0.18, h - 0.2], { ...IRON, tint: [0.3, 0.07, 0.04] }, { bevel: 0.03 }); for (const e of [-1, 1]) deck.tube([[e * h * 0.9, 0, 0], [e * h * 0.9, 3.2, 0]], 0.022, IRON, 6); deck.box([-h, 3.15, -0.08], [h, 3.3, 0.08], IRON);
  const low = { ...w, y: storey - 9 }, there = { ...w, y: storey }, high = { ...w, y: top };
  return {
    look: { shapes: { all: s.shape }, movers: [] }, solids: s.light, lamps: s.shape.lamps, things: typeof document === 'undefined' ? [] : [lit.mesh(s.hot, [1.9, 1.15, 0.5], 'the lines under the doors'), lit.mesh(s.glass, [0.62, 0.4, 0.2], 'frosted glass'), named(new THREE.Mesh(deck.build(), new THREE.MeshStandardNodeMaterial({ color: 0x4a4038, roughness: 0.55, metalness: 0.5 })))],
    ground: { solids: s.solids, rides: [{ id: 'weight', kind: 'lift', corners: [low, high], stops: [{ id: 'low', at: low }, { id: 'landing', at: there }, { id: 'high', at: high }], yaw: Math.PI / 2 - weight.deg * RAD, speed: CLIMB.pace, car: { boxes: [{ x: 0, y: -0.08, z: 0, hx: h, hy: 0.08, hz: h }], doors: [], hx: h, hz: h } }] },
    lights: { clock: 20.2, faces: 0.6 }, gone: -7, marks: { start: mark(217.5, RING.mid, 'on'), upper: mark(292, RING.mid, 'back', storey + 0.02), off: mark(weight.deg, RING.mid + 0.3, 'doors', top + 0.02) }, box: { min: { x: -26, y: -1, z: -26 }, max: { x: 22, y: storey + 3, z: -10 } },
  };
});
const named = (m: THREE.Mesh): THREE.Mesh => { m.name = 'the counterweight'; m.castShadow = m.receiveShadow = true; m.rotation.y = Math.PI / 2 - CLIMB.weight.deg * RAD; const w = at(CLIMB.weight.deg, CLIMB.weight.r, storey); m.position.set(w.x, w.y, w.z); return m; };
const flat = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.z - b.z);

/** From crate to crate, and from the highest over the hole's edge. (The arrow stood on the middle one the whole time, and then in the hole over it: whoever followed it went to and fro on the lower two) */
export const overCrates = (): readonly Vec[] => [...CLIMB.steps.map((h, i) => beside(CLIMB.crates, [1.19, 0.07, -1.12][i]!, -0.88, h)), beside(CLIMB.crates, -2.6, -0.9, storey)];
/** the crate he goes to next, and whether the hint asks for a leap there (also while he hangs by his hands on one: it stood there no longer, and he hung) */
const crates = (hero: { readonly pos: Vec; readonly grounded: boolean; readonly st: string }): { /** true once he has stood behind them for a while: from there nothing leads out, they fill the landing, and their back is under the floor */ tick(dt: number): boolean; readonly now: Vec; readonly leap: boolean } => {
  /* (asked here: only now is it known where this place stands) */ const ALL = overCrates(); let n = 0, shut = 0;
  return { tick(dt) { if (hero.grounded) n = CLIMB.steps.filter((h) => hero.pos.y > over(h - 0.15)).length; shut = hero.pos.y < over(1.5) && degOf(hero.pos) > CLIMB.crates + BEHIND ? shut + dt : 0; return shut > 1.5; }, get now() { return ALL[n]!; }, get leap() { return hero.st === 'hang' || (hero.grounded && flat(hero.pos, ALL[n]!) < 2.4 && ALL[n]!.y > hero.pos.y + 0.5); } };
};
/** degrees past their middle where he is behind them */ const BEHIND = 4.4;
const JUMP = { press: 'jump' as const, text: 'Jump' };
/** Past ten doors that are all the same, and up through the floor that was never laid */
export const climb: Beat = ({ game }) => {
  game.put('start'); game.light.reset(); const { hero } = game, up = crates(hero); let t = 0, coughs = 6;
  const playing: Goes = { hands: 'walk', get to() { return up.now; }, /* (it is what the arrow shows then) */ get prompt() { return up.leap ? JUMP : null; }, skip() { t = 999; }, tick(dt) { t += dt; if (up.tick(dt)) return 'lost'; if ((coughs -= dt) <= 0) { coughs = 40; game.sound('rustle', at(256, 26, 1)); } return t >= 999 || (hero.grounded && hero.pos.y > over(storey - 0.1)) ? 'done' : 'on'; }, stop() { /* nothing */ } };
  return playing;
};
/** The weight comes by and waits; whoever is on it goes up */
export const lift: Beat = ({ game, fresh, tries }) => {
  if (fresh || tries) game.put('upper'); game.light.reset(); const { hero } = game, ride = game.rides.get('weight'), mesh = game.scene.getObjectByName('the counterweight'), stop = at(CLIMB.weight.deg, RING.mid, storey), deck = at(CLIMB.weight.deg, CLIMB.weight.r, storey), off = at(CLIMB.weight.deg, RING.mid, top); let t = 0, up = false, out = false, was = 0, there = true, caught = 0; const eye = new Eye(game, storey); /* (fallen back on to the landing below: up over the crates again. The arrow stood over his head there) */ const back = crates(hero), below = (): boolean => !up && hero.pos.y < over(storey - 0.8); const said = new Set<string>(), cue = (n: string): void => { if (!said.has(n)) { said.add(n); game.cue(n); } };
  ride.load({ reached: ['low', 'landing', 'high'], shut: [], at: 'landing' });
  const deckY = (): number => ride.cars[0]!.pose.y - over(), aboard = (): boolean => ride.aboard !== null;
  const playing: Goes & Playing & { readonly weight: { y: number; up: boolean }; eye: Eye } = {
    eye, hands: 'walk', fallLoses: true, get weight() { return { y: deckY(), up }; }, /* (while it stands there the arrow lies on it: it lay on the landing before it, and whoever followed that never got on. Not in its last second: he would step into the gap; nor from afar: over the rail) */ get to() { return below() ? back.now : up ? (ride.at === 2 || !aboard() ? off : /* (on the way up: at his feet, and not at the landing far over him, or he walks off it) */ { ...deck, y: over(deckY()) }) : ride.at === 1 && (aboard() || (t - was < CLIMB.waits - 1 && flat(hero.pos, stop) < 2.6)) ? deck : stop; }, skip() { out = true; },
    get prompt() { return below() ? (back.leap ? JUMP : null) : !up && ride.at === 1 && !aboard() && flat(hero.pos, stop) < 2.6 ? { press: /* (a step, and no jump: that took him up on the railing beside it) */ 'walk' as const, text: 'On to the weight' } : null; },
    draw() { if (mesh) mesh.position.y = deckY(); },
    tick(dt) {
      t += dt; if (back.tick(dt) && !up) return 'lost'; /* (up on the far side of the hole he had it before him, and fell on to the crates again, time after time: he goes on from the near one) */ if (!up && hero.grounded && hero.pos.y > over(storey - 0.1) && degOf(hero.pos) > CLIMB.crates) game.put('upper'); if (eye.found && !up) return (caught += dt) > 0.9 ? 'lost' : 'on'; if (Math.abs(hero.pos.y - over(storey)) < 1 && flat(hero.pos, at(CLIMB.sheet, RING.mid)) < 2.5) cue('a-landing');
      /* (its five seconds from when it stands there: they ran from its setting out below, and it stood for three) */ if (ride.at === 1 && !there) was = t; there = ride.at === 1;
      if (!up && aboard() && hero.grounded && ride.at === 1) { up = true; was = t; ride.send('high'); game.sound('lever', hero.pos); cue('lower-landings'); }
      /* (stepped off again as it left: it comes back for him. It stayed up there, and he stood on the landing for good) */ else if (up && !aboard() && ride.at === 2 && hero.grounded && hero.pos.y < over(storey + 1)) { up = false; was = t; ride.send('landing'); }
      else if (!up && !aboard()) { // it goes down out of reach for a moment, and comes back
        if (ride.at === 1 && t - was > CLIMB.waits) { was = t; ride.send('low'); game.sound('lift', stop); } else if (ride.at === 0 && t - was > CLIMB.away) { was = t; ride.send('landing'); }
      }
      if (up && deckY() > storey * 7) cue('near-thirty'); if (up && ride.at === 2 && hero.grounded && hero.pos.y > over(top - 0.5) && !aboard()) out = true; return out ? 'done' : 'on';
    }, stop() { /* the weight stays where it is */ eye.stop(); },
  };
  return playing;
};
