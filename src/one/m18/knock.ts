// Mission 18, before and behind the sixth door: she stands there with a bag of oranges and does not knock; and after the fight she does, and opens it. He has his
// legs the whole time: he can stand back, or go in after her and look. What she does goes by a clock of its own and waits for nobody but the lines.
// Then the next doors: she knocks, very softly; at the third she doesn't knock; and then it goes up through the tower like gunfire, and nobody wakes up.
import * as THREE from 'three/webgpu';
import type { Beat, Game, Lens, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { clamp } from '../../core/rng';
import { once } from '../m2/talks';
import type { Goes } from '../plain';
import { shot } from '../standing';
import { Hers } from './her';
import { along, landing, swings } from './landings';
import { lays } from './quiet';
import { bowl, orange } from './small';
import { at, beside, DOOR, doorAt, facing, HOME, RING, seen, up } from './where';

const SIXTH = doorAt(DOOR.sixth);
export const KNOCK = {
  /** she stands by the wall and says it; she is at the door; she knocks; the leaf goes; she is in; her palm is on the pipe (s) */ door: 10.5, knocks: 15, opens: 17.4, in: 18.6, pipe: 22.5,
  /** and nine o'clock (s); the dark comes down in so long; the first word in it; her hand comes off the pipe (s) */ nine: 31, falls: 4, word: 36.5, off: 49.5, /** over at the earliest and at the latest (s) */ least: 63, most: 84,
} as const;
export const NEXT = { /** oranges, and s from one to the next */ oranges: 5, each: 1.3, /** she knocks at the seventh and the eighth, not at the ninth: s from the bowl */ seventh: 5.5, eighth: 13, ninth: 20.5, /** then a door every so many s, higher and higher; and the one floor is lit (s) */ bangs: 1.15, lit: 27, over: 33 } as const;
/** the bowl on the table of the sixth home with what goes into it: made with the place */
export const table = once((game: Game) => { const g = new THREE.Group(), b = bowl(), all = Array.from({ length: NEXT.oranges }, (_, i) => { const o = orange(), a = i * 2.2; o.position.set(i === 4 ? 0 : Math.cos(a) * 0.036, i === 4 ? 0.075 : 0.022 + 0.012 * (i % 2), i === 4 ? 0 : Math.sin(a) * 0.036); o.visible = false; g.add(o); return o; }), p = beside(SIXTH, HOME.table.x - 0.12, HOME.table.z - 0.12, HOME.table.h); g.add(b); g.position.set(p.x, p.y, p.z); game.scene.add(g); return { g, all, at: p }; });
/** the paper bag: outside the door, out of the way, from the talk on until she takes it in */
export const bag = once((game: Game) => { const g = new THREE.Group(), paper = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.085, 0.2, 7, 1, true).translate(0, 0.1, 0), new THREE.MeshStandardNodeMaterial({ color: 0x8f6f45, roughness: 0.95, side: THREE.DoubleSide })); paper.castShadow = true; g.add(paper); for (let i = 0; i < 3; i++) { const o = orange(); o.position.set(0.045 * Math.cos(i * 2.1), 0.12, 0.045 * Math.sin(i * 2.1)); g.add(o); } const p = beside(SIXTH, -0.95, -0.22, 0); g.position.set(p.x, p.y, p.z); g.name = 'the oranges'; game.scene.add(g); return g; });
/** everything on this floor at the beginning of a beat: which of the leaves stand open, is there light, is the bag there */
export function floor(game: Game, o: { open?: readonly number[]; dark?: boolean; bag?: boolean; sword?: boolean } = {}): void {
  const { lit, leaves } = landing(game); for (const n of leaves.keys()) if (o.open?.includes(n)) swings(game, n, 1); else if (landing(game).stops) swings(game, n, 0); game.light.reset(); if (o.dark) game.light.blackout(); lit.power.value = 1; lit.down.value = o.dark ? up(-99) : 1e4; bag(game).visible = o.bag ?? true; table(game); if (o.sword) lays(game);
}
/** she knocks: three, with the knuckle of her right hand */
const raps = (game: Game, n: number, t: number, was: number): void => { for (const k of [0, 0.34, 0.68]) if (was < k && t >= k) game.sound('table_tap', beside(doorAt(n), 0, -0.05, 1.45)); };
const inRoom = (p: Vec): boolean => { const q = seen(SIXTH, p); return Math.abs(q.x) < HOME.hx && q.z > 0 && q.z < HOME.z1; };

/** She was going to wait for ten past. She puts the oranges down, out of the way; he reaches past her for the handle, and she puts the sword across it */
export const doorTalk: Beat = ({ game }) => {
  const he = SIXTH - 5.2; game.put({ at: along(he - 8), facing: facing(he, 'on') }); floor(game, { bag: false }); const { hero } = game, her = new Hers(game, along(SIXTH - 1.4, RING.wall - 0.62), facing(SIXTH, 'doors')), stand = along(he, RING.mid + 0.3); her.hand = { at: beside(SIXTH, 0.05, -0.12, 1.42), side: 'right' }; her.bare = true;
  let talk: Playing | null = null, t = 0, last = 0, turned = false; const line = (): string => (game.line ?? '').split('.').pop()!, hers = (): boolean => ['quiet', 'wait'].includes(line()); her.speaks = hers;
  const playing: Goes & { duel: boolean } = {
    duel: true, get hands() { return talk || last ? 'none' as const : 'walk' as const; }, to: stand, skip() { if (talk) talk.skip?.(); else t = 99; },
    lens(dt): Lens | null { const own = talk?.lens?.(dt); if (own) return own; if (!talk && !last) return null; const w = last ? at(SIXTH + 3.2, RING.rail + 0.5, 1.35) : hers() ? at(SIXTH + 1.6, RING.rail + 0.35, 1.5) : at(SIXTH - 0.4, RING.rail + 0.3, 1.55), p = last ? beside(SIXTH, 0.3, -0.3, 1.05) : hers() ? { ...her.pos, y: up(1.5) } : { ...hero.pos, y: up(1.5) }; return shot(w, p, last ? 40 : 33, game.camera.aspect); },
    draw(dt, b) { talk?.draw?.(dt, b); }, body: (dt) => talk?.body?.(dt) ?? null,
    tick(dt) {
      t += dt; if (!talk && !last && (t > 90 || Math.hypot(hero.pos.x - stand.x, hero.pos.z - stand.z) < 1.7)) { hero.teleport(stand, facing(he, 'on')); talk = game.talk('door'); }
      if (talk) { if (!turned && line() === 'oranges') { turned = true; her.looks = () => hero.pos; } if (line() === 'feet') { her.looks = null; her.hand = null; bag(game).visible = true; } if (talk.tick(dt) === 'done') { talk.stop(); talk = null; last = 0.01; bag(game).visible = true; her.bare = false; her.hand = null; her.put(beside(SIXTH, 0.5, -0.75), facing(SIXTH, 'back')); her.does('zhen touch 1', 2.4); her.looks = () => hero.pos; game.sound('hit_metal', beside(SIXTH, -0.4, 0, 1)); } return 'on'; }
      if (last) return (last += dt) > 2 ? 'done' : 'on'; return 'on';
    }, stop() { talk?.stop(); her.stop(); },
  };
  return playing;
};

export const knock: Beat = ({ game, fresh, tries }) => {
  if (fresh || tries) game.put({ at: along(SIXTH - 7), facing: facing(SIXTH - 7, 'on') }); floor(game, { sword: true }); const { hero } = game, { lit } = landing(game), her = new Hers(game, along(SIXTH - 3.4, RING.wall - 0.7), facing(SIXTH, 'well')); her.bare = true; her.looks = () => hero.pos;
  let t = 0, left = false, dark = false; const cues = new Set<string>(), cue = (n: string): void => { if (!cues.has(n)) { cues.add(n); game.cue(n); } }, pipe = beside(SIXTH, HOME.pipe.x - 0.03, HOME.pipe.z - 0.02, 1.18), palm = beside(SIXTH, HOME.pipe.x - 0.42, HOME.pipe.z + 0.42); let page = 0; const box = beside(SIXTH, HOME.sill.x, HOME.sill.z, HOME.sill.y);
  her.speaks = () => /\.(going|asleep|reads|heated|where|one|said|night)$/.test(game.saying ?? '');
  const playing: Goes & { readonly clock: number; readonly dark: boolean } = {
    get clock() { return t; }, get dark() { return dark; }, hands: 'walk', get to() { return t < KNOCK.opens ? beside(SIXTH, -0.9, -1.1) : inRoom(hero.pos) ? null : beside(SIXTH, 0, 1); }, skip() { left = true; },
    tick(dt) {
      const was = t, { door, knocks, opens, pipe: on, nine, falls, word, off } = KNOCK, past = (s: number): boolean => was < s && t >= s; t += dt;
      cue('sword-on-the-floor'); if (past(door)) { her.looks = null; her.goes([beside(SIXTH, 0.12, -0.62)], facing(SIXTH, 'doors')); } if (t > door + 1) cue('at-the-door'); if (t > knocks - 0.5 && t < knocks + 1) her.hand = { at: beside(SIXTH, 0.08, -0.07 - 0.05 * Math.max(0, Math.sin((t - knocks) * 18)), 1.45), side: 'right' }; else if (t < on) her.hand = null; raps(game, DOOR.sixth, t - knocks, was - knocks);
      if (past(opens)) game.sound('door', beside(SIXTH, 0, 0)); if (t >= opens && t < opens + 1.6) swings(game, DOOR.sixth, clamp((t - opens) / 1.5, 0, 1)); if (past(KNOCK.in)) her.goes([beside(SIXTH, 0, 0.55), beside(SIXTH, 0.05, 1.1), palm], facing(SIXTH, 'back') + 0.4, 1.1);
      if (t > on && t < off) { her.hand = { at: pipe, side: 'right' }; her.looks = null; if (t > on + 1) cue('hand-on-the-pipe'); } if (past(off)) { her.hand = null; her.looks = () => hero.pos; }
      // (a page, every four seconds, until nine o'clock: the box stops in the middle of one)
      if (t < nine && (page += dt) > 4.1) { page = 0; game.sound('rustle', box); } if (past(nine)) { game.sound('rustle', box); game.sound('blackout_down', at(SIXTH, 10, 20)); } if (t >= nine && !dark) { lit.down.value = up(24 - 44 * clamp((t - nine) / falls, 0, 1)); if (t >= nine + falls * 0.55) { dark = true; game.light.blackout(); } } if (dark) lit.down.value = up(Math.max(-99, 24 - 44 * ((t - nine) / falls)));
      if (t > word) cue('lamps-out'); if (t > off + 0.6) cue('off-the-pipe'); return left || (t > KNOCK.least && game.said('knock', 'night')) || t > KNOCK.most ? 'done' : 'on';
    }, stop() { her.stop(); },
  };
  return playing;
};

/** The dark room again. The oranges, one at a time; and the next door, and the next */
export const next: Beat = ({ game }) => {
  const { hero } = game; game.put({ at: beside(SIXTH, -0.2, 1.5, 0.02), facing: facing(SIXTH, 'doors') }); floor(game, { open: [6], dark: true, bag: false, sword: true }); const { lit } = landing(game), { all, at: dish } = table(game), her = new Hers(game, beside(SIXTH, HOME.table.x - 0.62, HOME.table.z - 0.5), facing(SIXTH, 'doors') + 1.1), start = 1.4 + NEXT.oranges * NEXT.each; let t = 0, bangs = 0, left = false; for (const o of all) o.visible = false; her.bare = true; const said = new Set<string>(), away = along(222);
  const stand = (n: number): Vec => beside(doorAt(n), 0.1, -0.62), goes = (n: number): void => her.goes(n === 7 ? [beside(SIXTH, 0, 1), beside(SIXTH, 0, -0.6), stand(n)] : [stand(n)], facing(doorAt(n), 'doors'), 1.5);
  const playing: Goes & { readonly clock: number; readonly bangs: number } = {
    get clock() { return t; }, get bangs() { return bangs; }, hands: 'walk', get to() { return t > start ? away : null; }, get prompt() { return null; }, skip() { left = true; },
    tick(dt) {
      const was = t, past = (s: number): boolean => was < s && t >= s; t += dt; const n = Math.floor((t - 1) / NEXT.each); her.hand = t > 0.8 && t < start ? { at: { x: dish.x, y: dish.y + 0.13 + 0.12 * Math.abs(Math.sin(((t - 1) / NEXT.each) * Math.PI)), z: dish.z }, side: 'right' } : her.hand; if (n >= 0 && n < NEXT.oranges && !all[n]!.visible) { all[n]!.visible = true; game.sound('duel_touch', dish); }
      if (past(start)) { her.hand = null; goes(7); } const k = t - start, w = was - start, by = (at_: number, door: number, knocks: boolean): void => { if (knocks) { raps(game, door, k - at_, w - at_); if (k > at_ - 0.4 && k < at_ + 0.9) her.hand = { at: beside(doorAt(door), 0.08, -0.08, 1.45), side: 'right' }; else if (k >= at_ + 0.9 && w < at_ + 0.9) her.hand = null; } const o = at_ + (knocks ? 2.1 : 0), d = knocks ? 1.4 : 0.22; if (w < o && k >= o) game.sound(knocks ? 'door' : 'boss_slam', beside(doorAt(door), 0, 0)); if (k >= o && k < o + d + 0.1) swings(game, door, clamp((k - o) / d, 0, 1)); };
      by(NEXT.seventh, 7, true); if (w < NEXT.seventh + 4.6 && k >= NEXT.seventh + 4.6) goes(8); by(NEXT.eighth, 8, true); if (w < NEXT.eighth + 4.6 && k >= NEXT.eighth + 4.6) goes(9); by(NEXT.ninth, 9, false);
      // (and then only the sound of it, from further and further up)
      if (k > NEXT.ninth + 1) { const m = Math.floor((k - NEXT.ninth - 1) / NEXT.bangs); if (m > bangs) { bangs = m; game.sound('boss_slam', at(doorAt(9) + m * 7, RING.wall, m * 2.2)); } } if (w < NEXT.ninth + 1.2 && k >= NEXT.ninth + 1.2) her.goes([along(RING.to - 2)], facing(RING.to, 'on'), 3);
      if (k > NEXT.lit - 1.5 && !said.has('enter')) { said.add('enter'); game.says('m18/next-one.light'); } if (k > NEXT.lit + 1 && !said.has('floor')) { said.add('floor'); game.says('m18/next-one.floor'); } if (w < NEXT.lit + 3 && k >= NEXT.lit + 3) { lit.down.value = 1e4; game.light.back(); game.sound('blackout_up', hero.pos); }
      return left || (k > NEXT.over && Math.hypot(hero.pos.x - away.x, hero.pos.z - away.z) < 2.2) ? 'done' : 'on';
    }, stop() { her.stop(); },
  };
  return playing;
};
