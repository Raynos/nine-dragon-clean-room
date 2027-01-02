// The Wall, its second part, after mission 8: the stall under the bricks is open, and the man he says he killed sells him noodles. Up in the flat four men of the
// company clear it out before his wife, who has her back to the hole. Then a hand comes out of it, and on the landing she asks for the first brick.
// The flat and what moves in it is src/districts/riverside/flat.ts; here is who stands where in it, and what comes of what.
import * as THREE from 'three/webgpu';
import type { Vec } from '../../../../core/hook';
import { gable, INTO, TURN } from '../../../../districts/riverside/end-wall';
import * as F from '../../../../districts/riverside/flat';
import type { Foe } from '../../../../foes/foe';
import { OWN } from '../../../../foes/kinds';
import type { OwnKind } from '../../../../foes/mind';
import { GridNav } from '../../../../foes/nav';
import type { Offer } from '../../../../zone/open';
import { placeIn } from '../../../../zone/rooms/card';
import { StoryRoom } from '../../../../zone/rooms/story-room';
import type { Act, Tools } from '../../../../zone/stories/story';
import type { Standing } from '../../../standing';
import { aims, stoops } from './who';
import { shownLevel } from '../../../../zone/quest';

const ID = 'the-wall', PI = Math.PI, OUT = TURN * PI / 180, HER = 'mrs-leung', HIM = 'leung', SELLER = 'old-ming';
interface Up {
  room: StoryRoom; m: F.Moves; stall: THREE.Group; door: THREE.Group; crew: Foe[];
  /** she holds her arms out before the hole: how far now, and whether she does */ wide: number; bars: boolean;
  /** the hand: 0 behind the bricks, 1 over the table, now and soon; and s that it has been feeling about */ out: number; reach: number; feels: number;
  /** on the table, moved out of the hand's way, put into the hole, taken */ soup: 'near' | 'aside' | 'in' | 'taken';
  /** how much of the way out has fallen, 0 to 1; and s since each of the first two bricks moved */ open: number; first: [number, number]; /** he stands bent */ bent: boolean;
}
const ups = new WeakMap<Tools, Up>();

// ---------------------------------------------------------------- the stall
const cart = (u: number, v: number): Vec => gable(u, v, 64.02);
export const MING = cart(0.92, 1.2);
/** from when Shek has opened the stair until everybody eats in the station */
const awake = (t: Tools): boolean => { const { quests } = t.o.visit; return quests.done('m8') && !quests.done('m12'); };
/** he shouts it whenever somebody comes near who might be hungry */
export function ming(t: Tools): Act { let wait = 0; return { tick(dt) { if ((wait -= dt) > 0 || !t.o.calm || !t.o.near(MING, 13)) return; wait = 40; t.scene(null); t.scene('noodle-call'); t.cue('near-the-stall'); } }; }

// ---------------------------------------------------------------- the flat
const spot = (x: number, z: number): Vec => placeIn(F.FLAT, x, z, 0.02), way = (f: number): number => f + F.FLAT.door.out, at = ([x, z]: readonly [number, number], f: number): Vec & { facing: number } => ({ ...placeIn(F.FLAT, x, z), facing: way(f) });
/** where he stands while they speak */
export const stands = {
  [`${ID}/noodles`]: { at: cart(0.75, 2.75), facing: INTO }, [`${ID}/arm`]: { at: spot(-0.5, -0.75), facing: way(PI - 0.6) },
  [`${ID}/landing`]: { at: spot(0.62, 2.2), facing: way(PI / 2) }, [`${ID}/kept`]: { at: spot(-0.35, -0.7), facing: way(PI - 0.7) },
};
/** four men the company has sent. Whoever gives the orders is the one with the most breath */
const CREW: OwnKind = { ...OWN.baton!, name: 'Clearing crew' }, FOREMAN: OwnKind = { ...OWN.baton!, name: 'Foreman', hp: OWN.baton!.hp * 1.7 };
const STAND: readonly (readonly [x: number, z: number, facing: number])[] = [[0.35, 0.35, PI], [-1.15, -0.75, 2.2], [1.15, -0.85, -2.4], [-0.45, -0.35, 2.7]];

/** who and what is there now, inside and out */
export function dress(t: Tools): void {
  const it = ups.get(t); if (!it) return; const { cast } = t, { quests } = t.o.visit, { room, m } = it, step = quests.on(ID) ? quests.step(ID)?.id ?? null : null, chose = quests.chose(ID, 'leung'), over = quests.done(ID), told = over && chose === 'told';
  cast.hide(HIM, HER, SELLER); it.stall.visible = it.door.visible = awake(t); if (it.stall.visible) cast.put(SELLER, { ...MING, facing: OUT }).bears = 'hip';
  const before = step === 'flat' || step === 'crew'; it.bars = room.on && before; it.reach = step === 'arm' || step === 'leung' ? 1 : 0; it.soup = told ? 'aside' : over ? 'taken' : before || step === 'arm' ? 'near' : 'aside'; it.bent = false; it.open = told ? 1 : 0; it.first = told ? [9, 9] : [-1, -1]; m.coat.visible = !told; m.heap.visible = told; if (!room.on) return;
  const her = (p: readonly [number, number], f: number): Standing => { const s = cast.put(HER, at(p, f)); s.bears = null; return s; };
  if (before || step === 'arm') her(F.HERS.hole, 0); else if (step === 'leung') her(F.HERS.landing, -PI / 2 - 0.35).bears = 'before'; else if (step === 'kept' || (over && !told)) her(F.HERS.table, PI - 0.5);
  // (he has come out: he sits on her bed, which is too low for him, and looks at the stove)
  else if (told) { it.bent = true; cast.put(HIM, { ...at([1.62, -0.35], -PI / 2), sits: 0.5 }).looks = () => room.spot(F.STOVE.x, F.STOVE.z, 0.2); }
}

const goesIn = (t: Tools): Offer => ({ id: `${ID} up`, at: F.BEFORE_DOOR, reach: 1.5, word: 'Go up', shut: 'Not with them behind you', press: () => { ups.get(t)!.room.enters(); } });
const goesOut = (t: Tools): Offer => { const { room } = ups.get(t)!; return { id: `${ID} down`, at: room.spot(-0.35, 2.45), reach: 1.15, word: 'Go down', press: () => { room.leaves(); } }; };
/** he is in the room itself, and not out on the landing */
const within = (t: Tools): boolean => { const { room } = ups.get(t)!, a = room.spot(0, F.WALL.z), b = room.spot(0, F.WALL.z - 1), { pos: h } = t.o.game.hero; return room.on && !room.busy && (h.x - a.x) * (b.x - a.x) + (h.z - a.z) * (b.z - a.z) > 0.1; };

/** he is there when he has come up the stair, and not under it */
export function flat(t: Tools): Act { const { room } = ups.get(t)!, in_ = goesIn(t); return { tick() { if (room.on && !room.busy) t.o.knows({ 'walled-up-flat': room.spot(0, 2.2) }); }, offers: () => (room.on ? [] : [in_]), to: () => F.BEFORE_DOOR }; }

/** The door is open, and nobody has told them about the wall. They turn round when he comes in */
export function crew(t: Tools): Act {
  const it = ups.get(t)!, { room } = it, { fight, game } = t.o, in_ = goesIn(t); let begun = false, woken = false, still = -1;
  const gone = (): void => { for (const f of it.crew) if (f.alive && fight.foes.includes(f)) fight.remove(f); it.crew.length = 0; begun = woken = false; still = -1; };
  const comes = (): void => {
    begun = true; const { min, max } = room.ground, nav = new GridNav(fight.phys, { min, max });
    it.crew.push(...STAND.map(([x, z, f], i) => fight.spawn('cleaver_boy', shownLevel(t.quest), room.spot(x, z, 0.05), { own: i ? CREW : FOREMAN, facing: way(f), den: 'clearing-crew', committed: true, nav }))); /* (they have their backs to the stair: whoever has just come up it is not struck while it gets light) */ for (const f of it.crew) f.hold(1e9);
  };
  return {
    tick(dt) {
      if (!room.on || game.hero.dead || fight.fighter.down) { if (begun) { gone(); it.bars = true; it.reach = 0; } return; } if (room.busy) return; if (!begun) { comes(); return; }
      if (!woken) { if (within(t) || it.crew.some((f) => f.hp < f.maxHp)) { woken = true; t.scene(null); t.scene('clearing'); t.cue('winds-up-the-crew'); for (const f of it.crew) { f.hold(0); f.wake(); } } return; }
      if (it.crew.some((f) => f.alive && !f.yielded)) return;
      // when they have gone it is very quiet. Then a hand comes out of the hole
      if (still < 0) { still = 0; it.bars = false; } const was = still; still += dt; if (was < 2.2 && still >= 2.2) it.reach = 1; if (was < 4 && still >= 4) { t.scene('after'); t.cue('they-have-gone'); } if (still > 6 && t.quiet) t.done();
    },
    offers: () => (room.on ? [] : [in_]), to: () => (!room.on ? F.BEFORE_DOOR : woken ? it.crew.find((f) => f.alive && !f.yielded)?.pos ?? null : room.spot(0.4, F.WALL.z - 0.6)), count: () => null, end: gone,
  };
}

/** a talk in there that begins by itself when he is where it is held; broken off, a button takes it up again */
function speaks(t: Tools, step: string, talk: string, first: (time: number) => boolean, then: () => void): Act {
  const { room } = ups.get(t)!, { quests } = t.o.visit, in_ = goesIn(t), down = goesOut(t), her = t.cast.get(HER); let begun = false, time = 0;
  const says = (): boolean => t.talks(`${ID}/${talk}`, () => { if (quests.step(ID)?.id === step) then(); }), again: Offer = { id: `${ID} ${step}`, at: her.pos, reach: 2, word: 'Talk', press: () => { says(); } };
  return { tick(dt) { if (begun || !room.on || room.busy) return; time += dt; if (first(time)) begun = says(); }, offers: () => (!room.on ? [in_] : begun ? [again, down] : [down]), to: () => (room.on ? her.pos : F.BEFORE_DOOR) };
}
/** she moves the soup so that he won't knock it, and doesn't take the hand. Then she goes out onto the landing */
export const arm = (t: Tools): Act => speaks(t, 'arm', 'arm', (time) => { if (time > 1.2) ups.get(t)!.soup = 'aside'; return time > 2.6 && within(t); }, () => { t.done(); const s = t.cast.put(HER, at(F.HERS.hole, 0)), q = spot(...F.HERS.landing); s.bears = null; s.goes(q.x, q.z, way(-PI / 2 - 0.35), 1.3); });
/** out there, low */
export const leung = (t: Tools): Act => speaks(t, 'leung', 'landing', (time) => time > 0.4 && !within(t) && t.o.near(spot(...F.HERS.landing), 2.1) && !t.cast.get(HER).walking, () => t.done());
/** she puts the bowl back into the hole, and the hand takes it in */
export function kept(t: Tools): Act {
  const it = ups.get(t)!, { cast } = t, her = cast.get(HER), moves = her.speaks; let time = -1; const act = speaks(t, 'kept', 'kept', (s) => s > 0.8 && within(t), () => { time = 0; });
  /* (he asks it through the wall: nobody is to be seen of him, so the lens stays on her, and it is not her lips that move) */ cast.changes(HIM, HER); her.speaks = () => t.o.game.line !== 'love' && !!moves?.();
  return { ...act, tick(dt) { if (time < 0) { act.tick?.(dt); return; } const was = time; time += dt; if (was < 0.6 && time >= 0.6) { it.soup = 'in'; it.reach = 0.35; } if (was < 2.6 && time >= 2.6) { it.soup = 'taken'; it.reach = 0; } if (time > 4) t.done(); }, offers: () => (time < 0 ? act.offers!() : []), end() { cast.changes(HIM, HIM); her.speaks = moves; } };
}

/** He told him. A long wait; the radio is off (it goes with the choice); a brick moves and falls on the table, and then another; then he comes out, sideways */
function comesOut(t: Tools): Act {
  const it = ups.get(t)!, { room } = it, { game } = t.o, in_ = goesIn(t), down = goesOut(t), n = it.m.rows.length, ROW = 0.62; let time = 0;
  it.open = 0; it.first = [-1, -1]; it.m.heap.visible = false; it.m.coat.visible = true; t.cast.hide(HIM); { const her = t.cast.put(HER, at(F.HERS.landing, PI)), q = spot(-0.7, 2.5); her.bears = null; her.goes(q.x, q.z, way(-PI / 2), 1.1); }
  return {
    tick(dt) {
      if (!room.on) return; const was = time; time += dt; const now = (s: number): boolean => was < s && time >= s;
      // (her coat is gone from its hook by the time he turns round)
      if (now(2.2)) { t.cast.hide(HER); it.m.coat.visible = false; game.sound('door', room.spot(-1, 2.8, 1)); }
      if (now(4.2)) it.first[0] = 0; if (now(6)) it.first[1] = 0; for (let i = 0; i < n; i++) if (now(7.6 + i * ROW)) { it.open = (i + 1) / n; it.m.heap.visible = true; game.sound('block_fall', room.spot(-0.6, -2.7, 0.5)); }
      if (now(8 + n * ROW)) { const s = t.cast.put(HIM, at(F.HIS.inside, PI / 2)), q = spot(...F.HIS.out); it.bent = true; s.looks = () => room.spot(F.STOVE.x, F.STOVE.z, -0.4); s.goes(q.x, q.z, way(-PI / 2 + 0.5), 0.45); }
      if (now(11.5 + n * ROW)) { t.scene('told'); t.cue('comes-out-sideways'); }
    },
    offers: () => (room.on ? [down] : [in_]), to: () => null,
  };
}
/** it is over, and he comes up again, as long as the block still stands */
export function after(t: Tools, fresh: boolean): Act {
  const { room } = ups.get(t)!, { quests } = t.o.visit; if (fresh && room.on && quests.chose(ID, 'leung') === 'told') return comesOut(t);
  const in_ = goesIn(t), down = goesOut(t); return { offers: () => (room.on ? [down] : awake(t) && !quests.done('m9') ? [in_] : []), to: () => null };
}

// ---------------------------------------------------------------- once a picture
function moves(t: Tools, dt: number): void {
  const it = ups.get(t)!, { room, m } = it; if (!room.on) return; room.draw(); const { game } = t.o, { cast } = t, to = (now: number, want: number, k: number): number => now + Math.max(-dt * k, Math.min(dt * k, want - now));
  m.wall.visible = !F.between(room, game.camera.position, game.hero.pos); /* (and with it what hangs on it) */ for (const c of m.coat.children) c.visible = m.wall.visible; it.out = to(it.out, it.reach, 0.55); it.wide = to(it.wide, it.bars ? 1 : 0, 2); it.feels += dt;
  // the hand feels along the edge of the table
  const { hand, bowl } = m, { HOLE, TABLE, BRICKS } = F, k = it.out, s = it.feels; hand.visible = k > 0.01 && !it.bent; hand.position.set(HOLE.x + Math.sin(s * 0.8) * 0.09 * k + Math.sin(s * 2.1) * 0.012, HOLE.y + 0.05 - 0.055 * k + Math.max(0, Math.sin(s * 2.7)) * 0.012 * k, BRICKS.z - 0.24 + 0.44 * k + Math.sin(s * 1.3) * 0.03 * k); hand.rotation.set(0.1 * k, Math.sin(s * 0.8) * 0.3 * k, Math.sin(s * 1.7) * 0.06);
  const [x, y, z] = it.soup === 'near' ? [HOLE.x - 0.02, TABLE.y + 0.004, TABLE.z1 - 0.34] : it.soup === 'aside' ? [TABLE.x1 - 0.14, TABLE.y + 0.004, TABLE.z1 - 0.2] : [HOLE.x, HOLE.y + 0.014, BRICKS.z + (it.soup === 'in' ? 0.03 : -0.3)], p = bowl.position, far = Math.min(1, dt * 3.2);
  p.set(p.x + (x! - p.x) * far, p.y + (y! - p.y) * far, p.z + (z! - p.z) * far); bowl.visible = it.soup !== 'taken' || p.z > BRICKS.z - 0.2;
  // the bricks: the first two come out over the table and fall on it, the rows of the way out go from the top one down
  const gone = Math.round(it.open * m.rows.length); m.rows.forEach((g, i) => { g.visible = i >= gone; }); m.inside.visible = it.open > 0; m.heap.scale.setScalar(0.35 + 0.65 * it.open);
  m.first.forEach((g, i) => {
    const was = it.first[i as 0 | 1], LOOSE = 1.3; g.visible = was >= 0; if (was < 0) return; const now = (it.first[i as 0 | 1] = was + dt), fall = Math.max(0, now - LOOSE), y0 = HOLE.y + HOLE.high + 0.02 + i * 0.09, y1 = TABLE.y + 0.004 + i * 0.012, lands = Math.sqrt((y0 - y1) / 4.9), q = Math.min(1, fall / lands);
    if (was < LOOSE + lands && now >= LOOSE + lands) game.sound('block_fall', room.spot(HOLE.x, -2.6, TABLE.y)); g.position.set(HOLE.x - 0.2 + i * 0.3, Math.max(y1, y0 - 4.9 * fall * fall), BRICKS.z + Math.min(1, now / LOOSE) * 0.13 + q * 0.14); g.rotation.set(q * 0.9 * (1 - q), i * 1.1 * q, 0);
  });
  if (cast.has(HER) && it.wide > 0.01) { const w = cast.get(HER), f = w.facing; for (const [side, e] of [['L', 1], ['R', -1]] as const) { const x1 = Math.cos(f) * e, z1 = -Math.sin(f) * e, x2 = Math.sin(f), z2 = Math.cos(f); aims(w, `arm${side}`, `fore${side}`, x1 - x2 * 0.12, 0.06, z1 - z2 * 0.12, it.wide); aims(w, `fore${side}`, `hand${side}`, x1 - x2 * 0.3, 0.1, z1 - z2 * 0.3, it.wide); } }
  if (it.bent && cast.has(HIM)) stoops(cast.get(HIM));
}

export const shot = (t: Tools): { readonly boom: number; readonly rise: number } | undefined => ups.get(t)?.room.shot;
/** once, with the story: all of it is there and hidden. What comes back puts it away */
export function makes(t: Tools): () => void {
  const { o, props } = t, { extras } = o.game, room = new StoryRoom(o, props, F.HOME, () => { dress(t); });
  ups.set(t, { room, m: F.furnishes(room), stall: props.add(F.open, gable(-0.5, 1.15, 64.02), OUT), door: props.add(F.ajar, F.DOOR, OUT), crew: [], wide: 0, bars: false, out: 0, reach: 0, feels: 0, soup: 'near', open: 0, first: [-1, -1], bent: false });
  const extra = { tick: (dt: number) => { room.tick(dt); }, draw: (dt: number) => { moves(t, dt); }, stop() {} }; extras.add(extra); return () => { extras.delete(extra); room.stop(); ups.delete(t); };
}
