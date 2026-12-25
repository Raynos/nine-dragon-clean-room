// The first three beats of mission 3 on the city's own stair under Red Door: Yun says whose stair it is, six men want Mrs Peng's wardrobe, and he climbs past a very big man who is
// carried down. Everything is told in the landing's metres (LANDING): the rock at its back, the flight up to the terrace on his left as he comes out of it, the one down on his right.
import type { Beat, Game, Mark } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import type { Foe } from '../../foes/foe';
import { send } from '../../foes/kinds';
import { Brought, Cart } from '../../kit/brought';
import { LinesView } from '../../kit/lines-view';
import beatPart from '../../zone/parts/beat';
import type { Zone } from '../../zone/open';
import { CHEST } from '../../look/terrace/stair';
import { told, under } from './beats';
import { beside, Folk } from './folk';
import { Doorway } from './where';
import { stillMen } from '../../zone/stories/beats';

const PI = Math.PI, ease = (k: number): number => { const t = Math.min(1, Math.max(0, k)); return t * t * (3 - 2 * t); };
/** the outer edge of the landing, between the two flights; it looks out over the gorge */
export const LANDING = new Doorway({ x: 141.14, y: 189.165, z: 19.88 }, Math.atan2(-0.8414, 0.5404));
/** half the landing's width, how deep it is, how far out a flight goes and how high (m) */
export const FLIGHT = { half: 2.71, deep: 6.58, run: 4.2, rise: 2.835, up: -1.32, down: 1.32 } as const;
/** the ground there: the landing, the two flights, and the next landing below (the terrace above it nobody of ours walks on) */
export const onFlight = (z: number, x: number = FLIGHT.down): number => (z <= 0 ? 0 : z > FLIGHT.run ? -FLIGHT.rise : (x < 0 ? 1 : -1) * FLIGHT.rise * z / FLIGHT.run);
/** The flight up as one climbs it, for the two side stories told here: zero lies on the terrace, 4.8 m before its head, and +z runs down it and over the landing to the rock */
const HEAD = 4.8; export const RUN = new Doorway(LANDING.to(FLIGHT.up, FLIGHT.rise, FLIGHT.run + HEAD), LANDING.out + PI);
/** how high the ground is there; the landing's own is `-FLIGHT.rise` */
export const onRun = (z: number): number => -FLIGHT.rise * Math.min(1, Math.max(0, (z - HEAD) / FLIGHT.run));
/** in the save as long as mission 3 is being played; `amid`: it is, and those who are here for something else step aside */
export const AMID = 'm3 amid'; export const amid = (o: Zone): boolean => !!o.visit.file.mine.get(beatPart).at[AMID];
/** where it stands against the rock, and where she sets it down */
export const WARDROBE = { x: -1.3, z: -6.1, yaw: 0, to: 1.5 } as const;
const PENG = [WARDROBE.x + 1.15, -5.9, 0] as const;
const mark = (x: number, z: number, facing: number): Mark => ({ at: { x, y: onFlight(z, x) + 0.05, z }, facing });
export const MARKS = { start: mark(0.5, 5.7, PI), wardrobe: mark(1.3, 5.1, PI), landing: mark(0.4, -2.2, PI) } as const;
/** three who want the wardrobe, two with a torn-off door before them, and one on the flight above who takes the toll. They look at her until he is there */
const GANG = [['cleaver', -0.9, -3.7], ['cleaver', 0.5, -4.3], ['docker', 0.6, -3.1], ['tollgun', FLIGHT.up, 3.9], ['cleaver', 2, -4.7], ['docker', -1.9, -2.3]] as const;

/** The cart stands by the wall beside the flight down, and a good metre of its head stays free: past it he comes up */ const CART = 1.95;

/** the wardrobe and the cart as they stand: what draws them hears it from `show` */
const chests = new WeakMap<Game, ReturnType<Game['fight']['phys']['platform']>>();
function wardrobe(game: Game, x: number, y: number, rests: boolean): void {
  game.show('wardrobe', [x, y, WARDROBE.z, WARDROBE.yaw].join()); const { phys } = game.fight; let b = chests.get(game); if (!b && !rests) return;
  if (!b) chests.set(game, (b = phys.platform([{ x: 0, y: CHEST[2] / 2, z: 0, hx: CHEST[0] / 2, hy: CHEST[2] / 2, hz: CHEST[1] / 2 }])));
  const at = LANDING.to(x, 0, WARDROBE.z), t = (WARDROBE.yaw + LANDING.out) / 2; phys.movePlatform(b, at.x, rests ? at.y : -900, at.z, { x: 0, y: Math.sin(t), z: 0, w: Math.cos(t) });
}
/** They stand on this stair, whoever asks for them first: made without its ground they stood on the old stair's, and Yun hung in the air beside him */ const folks = (game: Game): Folk => Folk.of(game, onFlight);
/** Mrs Peng beside what is hers, and Yun */
function stand(game: Game, yun: readonly [number, number, number]): Folk { const folk = folks(game); folk.only('yun', 'peng'); folk.put('yun', ...yun); folk.put('peng', ...PENG); return folk; }

/** nobody has begun yet: Yun waits at the foot of the last flight but one */
export const WAITS = { x: -0.7, z: 5.6 } as const;
export const before = (game: Game): void => { stand(game, [WAITS.x, WAITS.z, 1]); wardrobe(game, WARDROBE.x, 0, true); game.show('cart', 'none'); };

export const oneStair: Beat = told('one-stair', {
  sets({ game, fresh }) { if (fresh) game.put('start'); const h = game.hero.pos; stand(game, [h.x - 1.3, h.z - 0.5, 0.9]); wardrobe(game, WARDROBE.x, 0, false);
    // (while they talk, the bodies of the fight and of the climb are made: all in one picture they are a jolt)
    const gang: Record<string, number> = {}; for (const [k] of GANG) gang[k] = (gang[k] ?? 0) + 1; void (async () => { await game.readies?.(gang); await folks(game).readies('big', 'left', 'right'); })().catch((e: unknown) => { console.warn('not made beforehand:', e); }); },
  lens: ({ game }) => beside(game.hero.pos, folks(game).get('yun').pos, { aspect: game.camera.aspect, side: -1, off: 2.3 }),
  // (the whole lit town is behind her, and nothing before her: she was a black shape in it. A little of the town's light along her cheek, and a soft one before her)
  light: ({ game }) => { const p = folks(game).get('yun').pos; return { faces: [{ x: p.x, y: p.y + 1.5, z: p.z }], much: 0.5 }; },
  edge: ({ game }, eye) => { const p = folks(game).get('yun').pos, x = p.x - eye.x, z = p.z - eye.z, l = Math.hypot(x, z) || 1, h = game.hero.pos, off = Math.sign((h.x - p.x) * -z + (h.z - p.z) * x) || 1; return { at: { x: p.x + (x / l) * 0.8 + (z / l) * off * 0.5, y: p.y + 1.9, z: p.z + (z / l) * 0.8 - (x / l) * off * 0.5 }, colour: [1, 0.7, 0.38], power: 1.5 }; },
  then: (game) => folks(game).after('yun', 2.4, -1.2),
});

const carts = new WeakMap<Game, { cart: Cart; drawn: { removeFromParent(): unknown }[] }>();
/** the cart is taken away, with its ring and what is solid of it */
function noCart(game: Game): void {
  const old = carts.get(game), { phys, place } = game.fight; if (!old) return; carts.delete(game); for (const o of old.drawn) o.removeFromParent(); place.anchors.removeBuilding(old.cart.id);
  const { body } = old.cart as unknown as { body: Parameters<typeof phys.movePlatform>[0] | null }; if (body) phys.movePlatform(body, 0, -900, 0);
}
/** the story is taken away: nothing of it is in anybody's way there */
export function clears(game: Game): void { noCart(game); const b = chests.get(game); if (b) game.fight.phys.movePlatform(b, 0, -900, 0); chests.delete(game); }

/** `city`: the game the fight is in, for its ring is drawn in the city's metres */
export const wardrobeFight = (city: Game): Beat => ({ game, fresh }) => {
  const { fight } = city, { hero } = game, level = fight.fighter.level, { run, rise } = FLIGHT, on = (x: number, y: number, z: number): Vec => LANDING.to(x, y, z); if (fresh) game.put('wardrobe'); const folk = stand(game, [-0.8, 6, PI]); wardrobe(game, WARDROBE.x, 0, false);
  const men: Foe[] = GANG.map(([k, x, z]) => send(fight, k, level, on(x, onFlight(z, x) + 0.1, z), { facing: Math.atan2(PENG[0] - x, PENG[1] - z) + LANDING.out, committed: true })); let awake = 0, quiet = 0, t = 0, rolls = 0;
  folk.get('peng').looks = () => { const f = men.find((m) => m.alive); return f ? LANDING.from(f.pos) : hero.pos; };
  // the cart of the last try is taken away. This one stands on the edge of the landing, its brake on: down it goes over whoever is on the steps under it
  noCart(game); const cart = new Cart({ id: 'cart', way: [on(CART, 0, -1.9), on(CART, 0, 0.1), on(CART, -rise, run + 0.1), on(CART - 0.4, -rise, run + 1.9)], brake: on(CART, 1.35, -2.5) }), brought = new Brought(fight, [cart]), was = new Set(city.scene.children);
  /* (the kit draws a cart of plain boxes, and ours is there already: only the ring for his hook) */ const ring = Object.create(brought, { all: { get: () => brought.all.map((c) => ({ ring: c.ring, state: c.state })) } }) as Brought;
  const view = new LinesView({ brought: ring }, { fight, hero: city.hero, place: fight.place }, city.scene); carts.set(game, { cart, drawn: city.scene.children.filter((o) => !was.has(o)) });
  const shows = (): void => { const c = LANDING.from(cart.pos); game.show('cart', [c.x, c.y, c.z, cart.yaw - LANDING.out, cart.dips].join()); }, left = (): Foe[] => men.filter((f) => f.alive && !f.yielded && !f.gone); shows();
  // (the landing lies between two walls, and a lens that climbs out over them sees their tops and not him)
  return under(city, {
    hands: 'all', /** the foot of the flight, then whoever of them stands nearest */
    get to() { const h = hero.pos, all = left().map((f) => LANDING.from(f.pos)), far = (p: Vec): number => Math.hypot(p.x - h.x, p.y - h.y, p.z - h.z), next = all.sort((a, b) => far(a) - far(b))[0]; return h.z > run + 0.6 && h.y < -2 ? { x: 0.7, y: 0.9 - rise, z: run } : next ? { ...next, y: next.y + 0.9 } : null; },
    get still() { return stillMen(left().length, men.length, 'Beat the men on the stair', 'Beat the last man on the stair'); },
    tick(dt) {
      t += dt; brought.tick(city.cam.look); const h = hero.pos, near = (h.y > -1.9 && h.z < run) || cart.state !== 'up' || men.some((f) => f.hp < f.maxHp);
      if (near) awake += dt; men.forEach((f, i) => { if (!f.awake && awake > i * 0.9) f.wake(); });
      if (fight.fighter.down || city.hero.dead) return 'lost'; quiet = left().length ? 0 : quiet + dt; if (quiet > 0.9) { game.cue('street-clear'); return 'done'; } return 'on';
    },
    draw(dt) { view.draw(dt, city.hero.pos, city.camera); shows(); if (cart.state === 'falling' && (rolls -= dt) <= 0) { rolls = 0.35; city.sound('cart', cart.pos); } },
    stop() { for (const f of men) if (f.alive && !f.gone) fight.remove(f); },
  });
};

/** Two dockers bring a third down past him, a very big man, a hand on his ribs. On the landing he makes them stop, turns round, and bows to the top of the stair */
const DOWN: readonly (readonly [number, number])[] = [[FLIGHT.up, 3.4], [FLIGHT.up, -0.3], [-0.5, -1.9], [0.8, -1.7], [FLIGHT.down, -0.2], [FLIGHT.down, 4.4], [0.6, 6.2]], BOWS = 5.4;
function along(s: number): { x: number; z: number; yaw: number } {
  let left = s; for (let i = 1; ; i++) { const [ax, az] = DOWN[i - 1]!, [bx, bz] = DOWN[i]!, l = Math.hypot(bx - ax, bz - az), last = i === DOWN.length - 1; if (left <= l || last) { const k = Math.min(1, left / l); return { x: ax + (bx - ax) * k, z: az + (bz - az) * k, yaw: Math.atan2(bx - ax, bz - az) }; } left -= l; }
}
function brings(game: Game): { tick(dt: number): void; stop(): void } {
  const folk = folks(game), SIDE = 0.58, from = along(0), [big, left, right] = (['big', 'left', 'right'] as const).map((w) => folk.put(w, from.x, from.z, from.yaw)); let s = 0, t = 0, bow = -1; const men = [[big!, 0], [left!, 1], [right!, -1]] as const;
  for (const [m] of men) m.looks = null;
  return {
    tick(dt) {
      t += dt; if (bow < 0 && s >= BOWS) bow = 0; else if (bow >= 0) bow += dt;
      const stands = bow >= 0 && bow < 3.4, p = along(s), goes = !stands && t > 0.4 && s < 16 ? 0.95 : 0, down = stands ? ease((bow - 0.8) / 0.7) * (1 - ease((bow - 2.3) / 0.7)) : 0; s += goes * dt;
      const e = game.camera.position, ax = Math.cos(p.yaw), az = -Math.sin(p.yaw);
      for (const [m, side] of men) {
        // (who bows turns to the flight he was thrown down; the two beside him stay as they are)
        const to = side || !stands ? p.yaw : 0, off = Math.atan2(Math.sin(to - m.facing), Math.cos(to - m.facing)); m.put(p.x + ax * side * SIDE, p.z + az * side * SIDE, m.facing + Math.sign(off) * Math.min(Math.abs(off), 4 * dt)); m.st.vel.z = goes;
        m.body.group.visible = Math.hypot(m.pos.x - e.x, m.pos.y + 1.2 - e.y, m.pos.z - e.z) > 1.5;
      }
      // (his own hand on his ribs, and one of each of theirs on his back)
      const c = Math.sin(big!.facing), d = Math.cos(big!.facing), y = big!.pos.y, q = (a: number, f: number, h: number): Vec => ({ x: big!.pos.x + d * a + c * f, y: y + h, z: big!.pos.z - c * a + d * f }), back = (side: number): Vec => ({ x: p.x + ax * side * 0.2, y: y + 1.32, z: p.z + az * side * 0.2 });
      big!.st.contact = { weight: 1, bow: 0.18 + 0.75 * down, right: q(0.12, 0.2, 1.12 - 0.12 * down) };
      left!.st.contact = { weight: stands ? 0.5 : 1, right: back(1) }; right!.st.contact = { weight: stands ? 0.5 : 1, left: back(-1) };
    },
    stop() { for (const [m] of men) delete m.st.contact; },
  };
}
/** Up to the terrace and along it to the red door. Behind him she gets her back under ninety kilos. `there`: he stands before the door; `to`: the door, in the landing's metres */
export const climb = (there: () => boolean, to: Vec): Beat => ({ game, fresh }) => {
  if (fresh) game.put('landing'); const folk = stand(game, [0.7, -4.3, PI]), yun = folk.get('yun'), peng = folk.get('peng'), w = WARDROBE; folk.after(null); peng.looks = () => yun.pos; yun.looks = null; yun.goes(w.x, w.z + 0.6, PI, 2.6); let t = 0; const three = brings(game), over = LANDING.from({ x: 137, y: 192, z: 20.8 });
  return {
    hands: 'walk', /** the head of the flight, then the door */ get to() { return game.hero.pos.y < 2.4 ? { ...over, y: over.y + 0.9 } : to; },
    tick(dt) {
      // to it; under it; and along the rock with it to where Mrs Peng says
      if (!yun.walking || t > 0) t += dt; const lift = ease((t - 0.5) / 1.1), go = ease((t - 2) / 3.2), down = ease((t - 5.6) / 0.9), x = w.x + (w.to - w.x) * go;
      wardrobe(game, x, 0.42 * lift * (1 - down), false); if (t > 1.6 && !peng.walking && t < 2) peng.goes(PENG[0] - 0.4, -4.4, 0.6, 1); if (t > 2 && t < 5.3) yun.put(x, w.z + 0.66, PI); if (t > 6.6 && !yun.walking) yun.facing = 0.4;
      three.tick(dt); if (game.hero.dead) return 'lost'; return game.hero.grounded && there() ? 'done' : 'on';
    },
    stop() { three.stop(); wardrobe(game, w.to, 0, true); },
  };
};
