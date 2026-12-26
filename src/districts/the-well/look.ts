// The Well as the city calls it when he comes near (src/zone/city/district.ts): the art out of the catalogues, and what moves. What is drawn and what is
// solid is in shapes.ts, which a worker reckons; where the art stands, in stands.ts.
import type * as THREE from 'three/webgpu';
import type { Extra, Game } from '../../../pages/one/types';
import { between, some } from '../../core/breath';
import { openKitchenStreet } from '../../look/catalogue/kitchen-street';
import { layLuggage } from '../../look/catalogue/luggage';
import { openNightMarket } from '../../look/catalogue/night-market';
import { openWell } from '../../look/catalogue/well';
import { openWestMarket } from '../../look/catalogue/west-market';
import { Green } from '../../look/green/green';
import { lines } from '../../look/light/lines';
import { bakeNoise } from '../../look/noise';
import type { Lamp, V3 } from '../../look/parts/shape';
import { steamMesh } from '../../look/parts/steam';
import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { card } from './card';
import { GANGWAY } from './guards';
import { henLook } from './hen';
import { hoist } from './hoist';
import { PEEL, SIGN, onSide } from './marks';
import { folkIn } from '../../zone/rooms/open/folk';
import { ROOMS_ON_PHONE } from '../../zone/rooms/open/room';
import { STEAM, tenants } from './rooms-open';
import { moving, type Load } from './ropes';
import { BAGS, KITCHEN, LOADS, NIGHT, WEST, type Put } from './stands';
import { AT, RAD, on } from './where';
import { zone } from './zone';

const lay = <K extends string>(g: Green, props: { put(g: Green, name: K, o?: { dirt?: number }): number }, all: readonly Put<K>[]): Generator<undefined, void> => some(all, ([name, deg, r, turn, y = 0, by = 0]) => { g.at([...on(deg, r, y, by)] as [number, number, number], deg + turn, () => props.put(g, name, { dirt: 0.65 })); });
/** What draws its line in the damp slabs of the first street: the neon, red and green, and the lamps in the open shops. (From the bridge round to the crooked house, up to the first floor) */
const shining = (lamps: readonly Lamp[], most: number): Lamp[] => {
  const turn = (l: Lamp): number => Math.atan2(l.at[0], l.at[2]) / RAD, near = lamps.filter((l) => l.at[1] > 1 && l.at[1] < 6.5 && turn(l) < 6 && turn(l) > -62 && Math.hypot(l.at[0], l.at[2]) < 41.5), neon = near.filter((l) => l.kind === 'sign');
  return [...neon, ...near.filter((l) => l.kind !== 'sign').sort((a, b) => b.power - a.power)].slice(0, most).map((l) => ({ ...l, at: [l.at[0] + AT.x, l.at[1] + AT.y, l.at[2] + AT.z], power: l.kind === 'sign' ? Math.max(8, l.power * 0.65) : l.power * 0.24, wide: l.kind === 'sign' ? 0.3 : 0.14 }));
};
export async function load({ phone }: Pick<Asked, 'phone'>): Promise<Looks> {
  const { prints: _, ...s } = await shapesOf(card.id, { phone });
  const things: THREE.Object3D[] = []; let draw: ((dt: number) => void) | undefined, end: (() => void) | undefined, ride: ReturnType<typeof hoist> | undefined, bird: ReturnType<typeof henLook> | undefined;
  if (typeof document !== 'undefined') try {
    const [west, kitchen, night, own, bags, school] = await Promise.all([openWestMarket(), openKitchenStreet(...KITCHEN.map(([name]) => name)), openNightMarket(...NIGHT.map(([name]) => name), 'bird-cages'), openWell(), layLuggage(BAGS), layLuggage([{ name: 'satchel', at: [0, -0.5, 0], paint: 'brown' }])]);
    await between((function* (): Generator<undefined, void> {
      const [a, b, c, w] = [new Green(), new Green(), new Green(), new Green()];
      yield; yield* lay(a, west, WEST); for (const [name, x, z, turn, y = 0] of LOADS) a.at([x, y, z], turn, () => west.put(a, name, { dirt: 0.65 })); yield; yield* lay(b, kitchen, KITCHEN); yield* lay(c, night, NIGHT); if (GANGWAY.shut) w.at([GANGWAY.at[0], 0, GANGWAY.at[1]], GANGWAY.turn, () => own.put(w, 'lift-gate', { dirt: 0.3 })); onSide(w, () => { for (const [name, { u, y }] of [['rope-neon', SIGN], ['rope-tubes', SIGN], ['teal-peel', PEEL]] as const) w.at([u, y, 0.1], 0, () => own.put(w, name, { dirt: 0.3 })); }); yield;
      /** what hangs on a hook: its own top just under it */
      const hung = <K extends string>(props: { put(g: Green, name: K, o?: { dirt?: number }): number; mesh(g: Green): THREE.Object3D }, all: readonly (readonly [K, V3, number])[]): THREE.Object3D => { const g = new Green(); for (const [name, at, turn] of all) g.at([...at] as [number, number, number], turn, () => props.put(g, name, { dirt: 0.6 })); const m = props.mesh(g); m.frustumCulled = true; return m; };
      const loads: Record<Load, THREE.Object3D> = {
        dinner: hung(west, [['hamper', [0, -0.62, 0], 10]]), chicken: hung(night, [['bird-cages', [0, -1.72, 0], 0]]), school: school.mesh,
        sacks: hung(west, [['crate-sling', [0, -1.82, 0], 0]]), goods: hung(west, [['loading-basket', [0, -0.95, 0], 0], ['greens-basket', [0, -0.42, 0], 30]]), crate: hung(west, [['crate-sling', [0, -1.82, 0], 45]]), basket: hung(own, [['well-basket', [0, 0, 0], 0]]), tin: hung(own, [['well-tin', [0, 0, 0], 0]]), satchel: hung(own, [['well-satchel', [0, 0, 0], 0]]),
      };
      yield; const m = moving(loads), g = new Green(); g.at([0, 0, 0], 0, () => own.put(g, 'hoist-cradle', { dirt: 0.3 })); const cradle = own.mesh(g), up = (ride = hoist(cradle)); const her = (bird = henLook(hung(own, [['well-basket', [0, 0, 0], 0]]))); const pots = phone && !ROOMS_ON_PHONE ? null : steamMesh(STEAM.map((q) => ({ ...q, at: [...q.at], thick: q.thick * 0.7 })), (s.lamps ?? []).map((l) => ({ ...l, power: l.power * 0.55 })), bakeNoise()); if (pots) things.push(pots.mesh); draw = (dt) => { m.draw(dt); up.draw(dt); her.draw(dt); if (pots) pots.time.value += dt; }; end = () => { m.end(); her.end(); }; things.push(m.group, cradle, her.group); for (const made of [() => west.mesh(a), () => kitchen.mesh(b), () => night.mesh(c), () => own.mesh(w), () => bags.mesh]) { yield; const q = made(); q.castShadow = false; things.push(q); }
    })());
  } catch (e) { console.warn('the ropes of The Well hang empty:', e); }
  return { ...s, look: { ...s.look, damp: lines(shining(s.lamps ?? [], phone ? 7 : 14)), movers: ride?.movers ?? [] }, at: AT, things, zone, draw, end, ...(ride && { begin: (game: Game) => { /* (a phone has the rooms' painted fronts, and nobody behind them) */ const all = [ride!.begin(game), bird!.begin(game), ...(phone && !ROOMS_ON_PHONE ? [] : [{ stop: folkIn(game.scene, card.id, tenants()) }])] as Extra[]; return { tick: (dt: number) => { for (const x of all) x.tick?.(dt); }, draw: (dt: number) => { for (const x of all) x.draw?.(dt); }, stop: () => { for (const x of all) x.stop(); } }; } }) };
}
