// What is played for each beat of mission 3, The Door (missions/m01-m05.md, M3), but the two fights that have files of their own: kang.ts and mat.ts.
import type { Beat, Cue, Game, Lens, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { type Filmed, films } from '../../game/talk-view';
import type { Lends } from '../../zone/city/lent';
import { lends } from '../../zone/city/now';
import { send } from '../../foes/kinds';
import type { Foe } from '../../foes/foe';
import { Brought, Cart } from '../../kit/brought';
import { LinesView } from '../../kit/lines-view';
import { sets as knows } from '../../moves/lent';
import { Moves } from '../../moves/moves';
import { beside, Folk, street } from './folk';
import { GATE, downTo } from './gate';
import { sign } from '../../look/terrace/signs';
import { CHEST, groundAt, STAIR } from '../../look/terrace/stair';

const PI = Math.PI, dist = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z), ease = (k: number): number => { const t = Math.min(1, Math.max(0, k)); return t * t * (3 - 2 * t); };
const at = (x: number, z: number, y = 0): Vec => ({ x, y, z });

// ---------------------------------------------------------------- how the place stands
const walls = new WeakMap<Game, ReturnType<Game['fight']['phys']['platform']>>();
/** the door: in its frame, flat in the hall, gone (they have carried it out), or the new one. What is shut stops a body too */
export function door(game: Game, how: 'up' | 'lies' | 'new'): void {
  /* (in the city the district does it: src/districts/red-door/doorway.ts) */ if (game.id === 'door') { game.show('door', how === 'new' ? 'gone' : how); game.show('new door', how === 'new' ? '1' : 'none'); return; }
  let w = walls.get(game); if (!w) walls.set(game, (w = game.fight.phys.platform([{ x: 0, y: 1.45, z: -0.06, hx: 1.15, hy: 1.45, hz: 0.06 }])));
  game.fight.phys.movePlatform(w, 0, how === 'lies' ? -900 : 0, 0); game.show('door', how === 'new' ? 'gone' : how); game.show('new door', how === 'new' ? '1' : 'none');
}
const CARRY = { stands: STAIR.wardrobe, /** where she sets it down: beside the first steps of the upper flight */ to: { x: -3.1, z: 13.9 } } as const;
const chests = new WeakMap<Game, ReturnType<Game['fight']['phys']['platform']>>();
/** the wardrobe there. `rests`: it stands there for good and nobody walks through it; in the fight on the landing it is in nobody's way */
export function wardrobe(game: Game, x: number, y: number, z: number, yaw: number, rests = false): void {
  game.show('wardrobe', [x, y, z, yaw].join()); const { phys } = game.fight; let b = chests.get(game); if (!b && !rests) return;
  if (!b) chests.set(game, (b = phys.platform([{ x: 0, y: CHEST[2] / 2, z: 0, hx: CHEST[0] / 2, hy: CHEST[2] / 2, hz: CHEST[1] / 2 }]))); phys.movePlatform(b, x, rests ? y : -900, z, { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) });
}
/** Kang has taught him by now. (In the city the school knows; this is for a door that stands by itself) */
const stops = (game: Game): void => { knows(game.fight, () => new Moves(game.fight, { does: (id) => id === 'stop' })); };

/** a lamp in the place's own metres */
export interface Edge extends Pick<Lends, 'colour' | 'power'> { at: Vec }
/** A talk of the script, seen from beside the two who have it */
export const told = (id: string, o: { sets?(c: Cue): void | Promise<void>; lens?(c: Cue): Lens | null; then?(game: Game): void; line?(game: Game, line: string | null): void; /** the small lamp for the faces of this talk (zone/city/key-light.ts) */ light?(c: Cue): Omit<Filmed, 'eye'>; /** and one behind them, for an edge that a lit town behind them would leave */ edge?(c: Cue, eye: Vec): Edge }): Beat => async (c) => {
  await o.sets?.(c); const folk = Folk.of(c.game), talk = c.game.talk(id); folk.talks(id); let edged = false;
  const lens = (): Lens | null => { const l = o.lens!(c); if (!l) return l; if (o.light) films({ eye: l.eye, ...o.light(c) }, c.game); if (o.edge && !edged) { edged = true; const e = o.edge(c, l.eye), at = c.game.cityOf?.(e.at) ?? e.at; lends([{ at: [at.x, at.y, at.z], colour: e.colour, power: e.power }]); } return l; };
  return { hands: 'none', ...(talk.skip ? { skip: () => talk.skip!() } : {}), ...(o.lens ? { lens } : {}), tick(dt) { const is = talk.tick(dt); o.line?.(c.game, c.game.line); if (is === 'done') o.then?.(c.game); return is; }, stop() { folk.talks(null); talk.stop(); if (o.light) films(null); if (edged) lends(null); } };
};

// ---------------------------------------------------------------- 1. the stair street
const beforehand = (made: Promise<unknown> | undefined): void => { made?.catch((e: unknown) => { console.warn('not made beforehand:', e); }); };
export const oneStair: Beat = told('one-stair', {
  async sets({ game, fresh }) { if (fresh) game.put('start'); door(game, 'up'); const folk = Folk.of(game), h = game.hero.pos; folk.only('yun', 'peng'); folk.put('yun', h.x - 1.3, h.z - 0.5, 0.9); folk.put('peng', STAIR.wardrobe.x + 0.75, STAIR.wardrobe.z, PI / 2); folk.put('kang', 0, 0.62, 0); await street(game); 
    // (while they talk, the bodies of the fight and of the climb are made: all in one picture they are a jolt of a second and a half)
    const gang: Record<string, number> = {}; for (const [k] of GANG) gang[k] = (gang[k] ?? 0) + 1; beforehand((async () => { await game.readies?.(gang); await folk.readies('big', 'left', 'right'); })()); },
  lens: ({ game }) => beside(game.hero.pos, Folk.of(game).get('yun').pos, { aspect: game.camera.aspect, side: -1, off: 2.3 }),
  then: (game) => Folk.of(game).after('yun', 2.4, -1.2),
});

/** one cart in the place: the one of the last try is taken away */
const carts = new WeakMap<Game, { cart: Cart; brought: Brought; drawn: { removeFromParent(): unknown }[] }>();
function cartOf(game: Game, cart: Cart): Brought {
  const old = carts.get(game), { phys } = game.fight; if (old) { for (const o of old.drawn) o.removeFromParent(); const { body } = old.cart as unknown as { body: Parameters<typeof phys.movePlatform>[0] | null }; if (body) phys.movePlatform(body, 0, -900, 0); game.fight.place.anchors.removeBuilding(old.cart.id); }
  const brought = new Brought(game.fight, [cart]); carts.set(game, { cart, brought, drawn: [] }); return brought;
}
/** The kit draws a cart of plain boxes. The place has a better one (show('cart')), so of the kit's only the ring for his hook is drawn */
const hookOnly = (b: Brought): Brought => Object.create(b, { all: { get: () => b.all.map((c) => ({ ring: c.ring, state: c.state })) } }) as Brought;
/** three who want the wardrobe, two with a torn-off door before them, and one who takes the toll. They look at her until he is there */
const GANG = [['cleaver', -1.2, 16.6], ['cleaver', -0.7, 14.9], ['docker', 1.2, 16.2], ['tollgun', 0.4, 11.4], ['cleaver', 2.2, 14.6], ['docker', -0.2, 12.6]] as const;
export const wardrobeFight: Beat = async ({ game, fresh }) => {
  const { fight, hero } = game, { middle, foot } = STAIR, folk = Folk.of(game); door(game, 'up');
  if (fresh) { game.put('wardrobe'); folk.only('yun', 'peng'); folk.put('yun', -0.8, 33.4, PI); folk.put('peng', STAIR.wardrobe.x + 0.75, STAIR.wardrobe.z, PI / 2); folk.put('kang', 0, 0.62, 0); }
  wardrobe(game, STAIR.wardrobe.x, middle.y, STAIR.wardrobe.z, STAIR.wardrobe.yaw); await street(game);
  const level = fight.fighter.level, men: Foe[] = GANG.map(([k, x, z]) => send(fight, k, level, at(x, z, groundAt(z) + 0.1), { facing: Math.atan2(STAIR.wardrobe.x - x, STAIR.wardrobe.z - z), committed: true })); let awake = 0, quiet = 0, t = 0, rolls = 0;
  folk.get('peng').looks = () => (men.find((f) => f.alive) ?? hero).pos;
  // the cart on the edge of the landing, its brake on: down it goes over whoever stands on the steps under it
  const cart = new Cart({ id: 'cart', way: [at(1.7, 19.3, middle.y), at(1.7, middle.to + 0.1, middle.y), at(1.5, foot.z, foot.y), at(1.3, foot.z + 5, foot.y)], brake: at(1.7, 18.7, middle.y + 1.35) }), brought = cartOf(game, cart), was = new Set(game.scene.children), view = new LinesView({ brought: hookOnly(brought) }, { fight, hero, place: fight.place }, game.scene); carts.get(game)!.drawn = game.scene.children.filter((o) => !was.has(o));
  return {
    hands: 'all', /** the foot of the lower flight, then whoever of them stands nearest */
    get to() { const h = hero.pos, far = (f: Foe): number => Math.hypot(f.pos.x - h.x, f.pos.y - h.y, f.pos.z - h.z), next = men.filter((f) => f.alive && !f.yielded && !f.gone).sort((a, b) => far(a) - far(b))[0]; return h.z > foot.z + 1 ? at(0, foot.z, foot.y + 0.9) : next ? { x: next.pos.x, y: next.pos.y + 0.9, z: next.pos.z } : null; },
    tick(dt) {
      t += dt; brought.tick(game.cam.look); const near = hero.pos.z < middle.to + 3.2 || cart.state !== 'up' || men.some((f) => f.hp < f.maxHp);
      if (near) awake += dt; men.forEach((f, i) => { if (!f.awake && awake > i * 0.9) f.wake(); });
      if (fight.fighter.down || hero.dead) return 'lost'; const left = men.filter((f) => f.alive && !f.yielded && !f.gone).length; quiet = left ? 0 : quiet + dt; if (quiet > 0.9) { game.cue('street-clear'); return 'done'; } return 'on';
    },
    draw(dt) { view.draw(dt, hero.pos, game.camera); const { pos: c, yaw, dips } = cart; game.show('cart', [c.x, c.y, c.z, yaw, dips].join()); if (cart.state === 'falling' && (rolls -= dt) <= 0) { rolls = 0.35; game.sound('cart', c); } },
    stop() { for (const f of men) if (f.alive && !f.gone) fight.remove(f); },
  };
};

/** Two dockers bring a third down past him, a very big man, a hand on his ribs. He makes them stop, turns round, and bows to the top of the stair */
function brings(game: Game): { tick(dt: number): void; stop(): void } {
  const folk = Folk.of(game), { hero } = game, X = 1.55, SIDE = 0.6, all = ['big', 'left', 'right'] as const, [big, left, right] = all.map((w) => folk.put(w, X + (w === 'big' ? 0 : w === 'left' ? SIDE : -SIDE), 4.6, 0)); let z = 4.6, t = 0, bow = -1;
  for (const s of [big!, left!, right!]) s.looks = null;
  return {
    tick(dt) {
      t += dt; if (bow < 0 && z > 5.6 && (hero.pos.z - z < 3.4 || z > 10.4)) bow = 0; else if (bow >= 0) bow += dt;
      const stands = bow >= 0 && bow < 3.4, goes = !stands && t > 0.4 && z < 15.6 ? 0.95 : 0; z += goes * dt; const back = stands ? PI : 0, down = stands ? ease((bow - 0.8) / 0.7) * (1 - ease((bow - 2.3) / 0.7)) : 0;
      for (const [s, x] of [[big!, X], [left!, X + SIDE], [right!, X - SIDE]] as const) { const turn = s === big ? back : 0, off = turn - s.facing; s.put(x, z - (s === big ? 0 : 0.08), s.facing + Math.sign(off) * Math.min(Math.abs(off), 4 * dt)); s.st.vel.z = goes; const e = game.camera.position; s.body.group.visible = Math.hypot(s.pos.x - e.x, s.pos.y + 1.2 - e.y, s.pos.z - e.z) > 1.5; }
      // (his own hand on his ribs, and one of each of theirs on his back)
      const c = Math.sin(big!.facing), d = Math.cos(big!.facing), y = big!.pos.y, p = (a: number, f: number, h: number): Vec => ({ x: big!.pos.x + d * a + c * f, y: y + h, z: big!.pos.z - c * a + d * f });
      big!.st.contact = { weight: 1, bow: 0.18 + 0.75 * down, right: p(0.12, 0.2, 1.12 - 0.12 * down) };
      left!.st.contact = { weight: stands ? 0.5 : 1, right: { x: X + 0.2, y: y + 1.32, z: z - 0.2 } }; right!.st.contact = { weight: stands ? 0.5 : 1, left: { x: X - 0.2, y: y + 1.32, z: z - 0.2 } };
    },
    stop() { for (const s of [big!, left!, right!]) delete s.st.contact; },
  };
}
/** up to the shelf before the red door, between the umbrellas. Behind him she gets her back under ninety kilos */
export const climb: Beat = async ({ game, fresh }) => {
  const { hero } = game, folk = Folk.of(game), { middle, shelf } = STAIR; door(game, 'up'); await street(game);
  if (fresh) { game.put('landing'); folk.only('yun', 'peng'); folk.put('peng', STAIR.wardrobe.x + 0.75, STAIR.wardrobe.z, PI / 2); folk.put('yun', -1.2, 17.4, PI); folk.put('kang', 0, 0.62, 0); }
  const yun = folk.get('yun'), peng = folk.get('peng'), w = STAIR.wardrobe; folk.after(null); peng.looks = () => yun.pos; yun.looks = null; yun.goes(w.x + 0.55, w.z, -PI / 2, 2.6); let t = 0; const three = brings(game);
  return {
    hands: 'walk', /** the shelf before the red door */ to: at(0, 1.8, 0.9),
    tick(dt) {
      // to it; under it; and along the wall with it to the house she says
      if (!yun.walking || t > 0) t += dt; const lift = ease((t - 0.5) / 1.1), go = ease((t - 2) / 3.2), down = ease((t - 5.6) / 0.9), x = w.x + (CARRY.to.x - w.x) * go, z = w.z + (CARRY.to.z - w.z) * go, up = 0.42 * lift * (1 - down);
      wardrobe(game, x, middle.y + up, z, w.yaw); if (t > 2 && t < 5.3) { yun.put(x + 0.62, z, -PI / 2); peng.goes(w.x + 0.9, w.z + 0.5, PI * 0.8, 1); } if (t > 6.6 && yun.st && !yun.walking) yun.facing = 1.2;
      three.tick(dt); if (hero.pos.z < 1.55) hero.carry({ x: hero.pos.x, y: hero.pos.y, z: 1.55 }, 0);
      if (hero.dead) return 'lost'; return hero.grounded && hero.pos.z < shelf - 0.5 && hero.pos.y > -0.2 ? 'done' : 'on';
    },
    stop() { three.stop(); wardrobe(game, CARRY.to.x, middle.y, CARRY.to.z, w.yaw, true); },
  };
};

// ---------------------------------------------------------------- 2. to 4. the red door
export const goodEvening: Beat = told('good-evening', {
  async sets({ game }) { door(game, 'up'); game.put('before-kang'); const folk = Folk.of(game); folk.only('kang'); folk.put('kang', 0, 0.62, 0); await street(game); },
  lens: ({ game }) => beside(game.hero.pos, at(0, 0.62), { aspect: game.camera.aspect, off: 2.7, side: 1, high: 1.25, look: 1.35 }),
  then: (game) => Folk.of(game).only(),
});
/** (his fight brings his own body: the standing one goes) */
export const alone = (fight: Beat): Beat => async (c) => { const { game } = c; Folk.of(game).only(); door(game, 'up'); await street(game); const p = await fight(c), stop = p.stop.bind(p); return Object.assign(p, { stop() { stop(); } }); };
export const oneStep: Beat = told('one-step', {
  async sets({ game, fresh }) { if (fresh) game.put('sill'); stops(game); door(game, 'lies'); const folk = Folk.of(game); folk.only('kang'); folk.put('kang', 0, -0.12, 0, 0); await street(game); /* (for the last fight: five at a time) */ beforehand(game.readies?.({ cleaver: 5, docker: 2 })); if (!fresh && dist(game.hero.pos, at(0, 0)) > 2.6) game.put('sill'); },
  lens: ({ game }) => beside(game.hero.pos, at(0, -0.12), { aspect: game.camera.aspect, off: 2.4, side: 1, high: 0.9, look: 1.3 }),
});
/** past him, over the old door, and through the hall to where it is dark */
export const down: Beat = async ({ game, fresh }) => {
  if (fresh) game.put('sill'); stops(game); door(game, 'lies'); await street(game); const folk = Folk.of(game), { hero } = game; folk.only('kang'); if (!folk.has('kang')) folk.put('kang', 0, -0.12, 0, 0); folk.get('kang').goes(-1.25, 0.75, 0.5, 1.1); folk.get('kang').looks = () => hero.pos;
  return { hands: 'walk', /** the hall's dark end */ to: at(0, STAIR.lobby.z + 1, 0.9), tick: () => (hero.dead ? 'lost' : hero.pos.z < STAIR.lobby.z + 1.5 && Math.abs(hero.pos.x) < 1.8 ? 'done' : 'on'), stop() {} };
};

// ---------------------------------------------------------------- 5. the gate
const WAITS = { x: -0.95, z: 1.5 };
const atGate = (game: Game): Folk => { const folk = Folk.of(game); if (!folk.has('yun')) folk.put('yun', WAITS.x, WAITS.z, 0.4); return folk; };
const family = (folk: Folk): void => { folk.put('father', 0.7, 0.85, -0.75); folk.put('mother', -0.3, 0.75, -0.35); folk.put('boy', 0.12, 0.5, PI); };
export const oldStair: Beat = ({ game, fresh }) => { if (fresh) game.put('start'); const folk = atGate(game), { hero } = game; family(folk); return { hands: 'walk', /** the stair's foot */ to: at(0, GATE.foot, 0.9), tick: () => (hero.dead ? 'lost' : hero.pos.z < GATE.foot + 0.8 ? 'done' : 'on'), stop() {} }; };
/** they touch it for luck, and go up. She waits until they are gone */
export const familyGoes: Beat = ({ game, fresh }) => {
  if (fresh) game.put('foot'); const folk = atGate(game); family(folk); let t = 0, left = false, went = 0; const all = ['boy', 'mother', 'father'] as const; for (const w of all) folk.get(w).looks = () => folk.get('yun').pos;
  return { hands: 'walk', tick(dt) { t += dt; while (went < 3 && t > 9.5 + went * 0.8) { const w = all[went++]; folk.get(w).goes(-1 + went * 0.35, GATE.foot + 6.6, 0, 1.5); } return left || t > 16 ? 'done' : 'on'; }, skip() { left = true; }, stop() { folk.only('yun'); } };
};
export const blueDoor: Beat = told('blue-door', { sets({ game }) { const folk = atGate(game); folk.only('yun'); folk.put('yun', WAITS.x, WAITS.z, 0.6); game.put('foot'); }, lens: ({ game }) => beside(game.hero.pos, Folk.of(game).get('yun').pos, { aspect: game.camera.aspect, side: 1, off: 1.8, high: 1.5, fov: 52 }), light: ({ game }) => { const p = Folk.of(game).get('yun').pos; return { faces: [{ x: p.x, y: p.y + 1.5, z: p.z }], much: 0.35 }; } });
/** the paper under the tape on her wrist */
export const slip: Beat = ({ game, fresh }) => {
  if (fresh) game.put('foot'); const y = atGate(game).get('yun').pos, p = [y.x + 0.34, 1.22, y.z + 0.3] as const, paper = sign('slip', p, 0.6, 0.5); game.scene.add(paper); let t = 0, left = false; /* (upright its first and last letters lay outside the picture: as far off as the whole paper needs) */ const far = (): number => (0.2 - 0.03 * ease(t / 4)) * Math.max(1, 0.8 / game.camera.aspect);
  // (a hand's width from the lens, a little from above, as she holds it out to him)
  return { hands: 'none', tick: (dt) => ((t += dt) > 4 || left ? 'done' : 'on'), skip() { left = true; }, lens: () => { const d = far(), c = Math.cos(0.5); return { eye: { x: p[0] + Math.sin(0.6) * c * d, y: p[1] + Math.sin(0.5) * d, z: p[2] + Math.cos(0.6) * c * d }, look: { yaw: 0.6, pitch: -0.5 }, fov: 34, near: 0.02, hero: false }; }, stop() { paper.removeFromParent(); } };
};

/** He puts his eye to it. Roof below roof, no light in any window, black water. Then a lamp: two short, one long */
export const slit: Beat = ({ game, fresh }) => {
  if (fresh) game.put('foot'); const folk = atGate(game), { slit: s, lamp } = GATE; let t = -1, left = false, ghost: (() => void) | null = null; const { hero } = game; game.show('lamp', 'off'); folk.get('yun').looks = () => hero.pos;
  const eye = at(s.x, 0, s.y), use = (): void => { if (t < 0) { t = 0; game.put('slit'); } }, IN = 1.1, LAMP = 4.4, SAID = 8.8, OUT = 14;
  return {
    get hands() { return t < 0 ? 'walk' as const : 'none' as const; }, /** the slit in the gate */ get to() { return t < 0 ? at(s.x, 0, s.y - 0.6) : null; },
    tick(dt) {
      if (t < 0) return 'on'; t += dt; if (t > LAMP) game.show('lamp', 'on'); if (t > SAID && !ghost) { /* (said over the lens: a line that only waits for its cue would wait for the lens to end, and be lost) */ ghost = game.says?.('m3/lamps.ghost') ?? (() => undefined); folk.put('yun', -0.55, 0.75, PI); folk.get('yun').looks = null; }
      return left || t > OUT + 3.6 ? 'done' : 'on';
    },
    use: () => (t < 0 && dist(hero.pos, { x: s.x, z: 0 }) < 1.5 ? { at: { x: eye.x, y: s.y, z: 0 }, word: 'Look', press: use } : null),
    skip() { if (t < 0) use(); else left = true; },
    lens(dt) {
      void dt; if (t < 0 || t > OUT) return t > OUT ? beside(at(0.35, 0.7), at(-0.55, 0.75), { aspect: game.camera.aspect, side: 1, off: 1.6, high: 1.5, fov: 42 }) : null;
      // up to the slit, and through it: the edge of the steel stays in the picture until he has it right at his eye
      const k = ease(t / IN), z = 0.5 - 0.66 * k, look = ease((t - LAMP + 1) / 3), yaw0 = 0, to = { x: lamp.x - s.x, y: lamp.y - s.y, z: lamp.z - z }, yaw = yaw0 + (Math.atan2(-to.x, -to.z) - yaw0) * (0.15 + 0.85 * look), pitch = -0.12 * k + (Math.atan2(to.y, Math.hypot(to.x, to.z)) + 0.12) * look;
      return { eye: { x: s.x, y: s.y, z }, look: { yaw, pitch }, fov: 48 - 18 * look, near: 0.03, hero: false };
    },
    stop() { ghost?.(); game.show('lamp', 'off'); },
  };
};
/** "The door's down!", and back up */
export const roar: Beat = ({ game, fresh }) => { if (fresh) game.put('foot'); const folk = atGate(game), { hero } = game; folk.only('yun'); folk.after('yun', 1.8, -0.5); game.sound('groan', { x: 0, y: 6, z: 14 }); return { hands: 'walk', /** back up the stair */ to: at(0, GATE.foot + 5.6, downTo(GATE.foot + 5.6) + 0.9), tick: () => (hero.dead ? 'lost' : hero.pos.z > GATE.foot + 4.4 ? 'done' : 'on'), stop() { folk.after(null); } }; };

// ---------------------------------------------------------------- 6. and 7. no door, and a new one
/** in at the hall's dark end, over the old door to the gap, before the first of them is there */
export const toKang: Beat = async ({ game, fresh }) => {
  if (fresh || game.hero.pos.z > -2) game.put('hall'); stops(game); door(game, 'lies'); (await street(game)).gone(true); const folk = Folk.of(game), { hero } = game; folk.only('kang'); folk.put('kang', -0.62, 0.12, 0, 0).looks = null;
  return { hands: 'walk', /** the gap where the door was */ to: at(0, -0.2, 0.9), tick: () => { if (hero.pos.z > 0.6) hero.carry({ x: hero.pos.x, y: hero.pos.y, z: 0.6 }, 0); return hero.pos.z > -0.7 ? 'done' : 'on'; }, stop() {} };
};
/** In a crowd his lens climbs over his head, and in a doorway that is over its beam, with two backs below. Here it stays under the beam: no higher, no steeper and no further off than so. (A getter: it is asked once for each picture, after the fight has set the lens) */
const LOW = { rise: 0.25, tilt: -0.1, boom: 1.05 } as const;
export const under = <P extends Playing>(game: Game, p: P): P => Object.defineProperty(p, 'shot', { configurable: true, get: () => { const { shot } = game.cam; return { rise: Math.min(0, LOW.rise - shot.rise), tilt: Math.max(0, LOW.tilt - shot.tilt), boom: Math.min(1, LOW.boom / shot.boom) }; } });
export const mats = (fight: Beat): Beat => async (c) => { door(c.game, 'lies'); stops(c.game); (await street(c.game)).gone(true); Folk.of(c.game).only('kang'); return under(c.game, await fight(c)); };
/** the queue is back on the stair, and somebody says it */
export const queue: Beat = async ({ game, fresh }) => {
  if (fresh || dist(game.hero.pos, at(0.5, 1)) > 2) game.put('sill'); stops(game); door(game, 'lies'); (await street(game)).gone(false); const folk = Folk.of(game); folk.only('kang'); folk.put('kang', -0.7, 0.9, 0.2, 0); let t = 0, left = false;
  return { hands: 'walk', tick(dt) { t += dt; return left || t > 6 ? 'done' : 'on'; }, skip() { left = true; }, lens: () => ({ eye: at(0.2, -2.6, 1.75), look: { yaw: PI, pitch: -0.16 }, fov: 50, near: 0.08 }), stop() {} };
};
/** where his bar stands meanwhile: by the frame, out of the way */
const BAR = { x: -1.5, z: 0.34, back: 0.27 } as const;
export const uniform: Beat = told('uniform', {
  async sets({ game, fresh }) { if (fresh || dist(game.hero.pos, at(0.5, 1)) > 2) game.put('sill'); stops(game); door(game, 'lies'); await street(game); const folk = Folk.of(game); folk.only('kang'); folk.put('kang', -0.7, 0.9, PI / 2, 0).looks = () => game.hero.pos; /* ("May I, sir?": he has both hands free for the cap) */ folk.leans(BAR); },
  lens: ({ game }) => beside(game.hero.pos, at(-0.7, 0.9), { aspect: game.camera.aspect, off: 2.2, side: -1, high: 1.35, look: 1.35 }),
  // his ticket, and somebody's umbrella
  line(game, line) { const folk = Folk.of(game); folk.holds('kang', line === 'sword' ? 'ticket' : null, 'gripL'); if (line === 'lost') folk.holds('kang', 'umbrella'); if (line === 'still') folk.holds('kang', null); },
  then: (game) => { Folk.of(game).holds('kang', null, 'gripL'); Folk.of(game).leans(null); },
});
/** He holds the button, and the weight; Kang drives the pins */
const LIFT = 2.6;
export const hang: Beat = async ({ game, fresh }) => {
  if (fresh) game.put('sill'); stops(game); door(game, 'lies'); game.show('door', 'gone'); game.show('new door', '0'); await street(game); const folk = Folk.of(game), { hero } = game; folk.only('kang'); folk.put('kang', -1.25, 0.75, PI * 0.7, 0); let k = 0, pins = 0;
  const near = (): boolean => dist(hero.pos, at(0, 0)) < 2.4;
  return {
    hands: 'walk', /** the empty doorway */ get to() { return k < 1 ? at(0, 0, 0.9) : null; },
    tick(dt) {
      const now = near() && game.hand.isHeld('interact'); k = Math.min(1, Math.max(0, k + (now ? dt / LIFT : k < 1 ? -dt * 0.5 : 0))); game.show('new door', k.toFixed(4));
      // two pins, with the flat of his hand
      if (k >= 1) { if (pins === 0) { door(game, 'new'); if (hero.pos.z < 0.7) game.put('outside'); } const was = pins; pins += dt; for (const at_ of [0.25, 0.8]) if (was < at_ && pins >= at_) game.sound('hit_metal', at(-1.1, 0, 1.8)); }
      return pins > 1.5 ? 'done' : 'on';
    },
    get prompt() { return near() && k < 1 ? { press: 'interact' as const, text: 'Lift', hold: LIFT, far: k } : null; },
    stop() {},
  };
};
export const knock: Beat = async ({ game, fresh }) => {
  if (fresh || game.hero.pos.z < 0.5) game.put('outside'); stops(game); door(game, 'new'); await street(game); const folk = Folk.of(game), { hero } = game; folk.only(); let talk: Playing | null = null, wait = -1;
  const press = (): void => { if (wait >= 0) return; wait = 0; game.sound('step_wood', at(0, 0, 1.4)); };
  return {
    get hands() { return wait < 0 ? 'walk' as const : 'none' as const; }, /** the new door */ get to() { return wait < 0 ? at(0, 0, 0.9) : null; },
    tick(dt) { if (wait < 0) return 'on'; const was = wait; wait += dt; for (const k of [0.28, 0.56]) if (was < k && wait >= k) game.sound('step_wood', at(0, 0, 1.4)); if (wait > 1.3 && !talk) talk = game.talk('knock'); return talk?.tick(dt) ?? 'on'; },
    use: () => (wait < 0 && dist(hero.pos, at(0, 0)) < 2.1 ? { at: at(0, 0, 1.4), word: 'Knock', press } : null),
    skip() { if (wait < 0) press(); else talk?.skip?.(); },
    stop() { talk?.stop(); },
  };
};
