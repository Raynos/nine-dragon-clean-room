// Riverside's west quay as the city calls it when he comes near (src/zone/city/district.ts): the river that comes and goes, its bar and boats, and the quay's houses.
import type { Solid } from '../../core/place';
import { Sounds } from '../../kit/sounds';
import { Shape, type Lamp } from '../../look/parts/shape';
import { lines } from '../../look/light/lines';
import { streetLook } from '../../look/street/look';
import type { Live } from '../../crowd/view';
import type { Asked, Looks } from '../../zone/city/district';
import { brings } from '../../zone/people';
import { bar, edge, foot, solids } from './bar';
import { card } from './card';
import { caught, caughtBlocks } from './catch';
import { board, post } from './board';
import { GLOWS, HULLS, boats } from './boats';
import { FAR, farBank, ferry, shedSolids, stuff } from './ferry';
import { UNDER, bridges, flight } from './bridges';
import { crossing, crossingPaving, crossingSolids } from './crossing';
import { endSolids, endWall } from './end-wall';
import { PLAN, byHand, paving, stands } from './quay';
import { riverSheet } from './river';
import { blocks, things, trestles } from './things';
import { trade, tradeBlocks } from './trade';
import { Heard, siren, type Siren } from './siren';
import { level, warns } from './tide';
import { BANK, by, over } from './where';
import { yard, yardBlocks, yardFloor, yardPaving } from './yard';
import { zone } from './zone';

/** s of play in an hour of the city */
const HOUR = 120;
export async function load({ phone }: Asked): Promise<Looks> {
  const street = streetLook(PLAN, byHand), shapes: Record<string, Shape> = { ...street.look.shapes }, own = [...stands(), ...blocks(), ...stuff(), ...caughtBlocks(), ...tradeBlocks(), ...yardBlocks()]; paving(street.look.wet); yardPaving(street.look.wet); crossingPaving(street.look.wet); for (const [name, part] of Object.entries({ bar, edge, bridges, post, farBank, trestles, caught, trade, endWall, yard, crossing })) { const s = new Shape(); part(s); shapes[name] = s; }
  for (const at of HULLS) shapes.trestles!.lamp({ at: [at[0], at[1], at[2]], colour: [1, 0.5, 0.26], power: 7, reach: 3.4, kind: 'lamp' });
  // (what hangs on the boats, under the bridge and on the far bank has no lamp of its own, but lies in the water)
  const lamps = Object.values(shapes).flatMap((s) => s.lamps), signs = [...[...GLOWS, ...FAR.slice(3)].map((l) => ({ ...l, sign: false })), ...[...UNDER, ...FAR.slice(0, 3)].map((l) => ({ ...l, sign: true }))].map(({ at, hue, sign }): Lamp => ({ at: [at[0], at[1], at[2]], colour: hue, power: sign ? 16 : 11, reach: 8, kind: sign ? 'sign' : 'lamp' }));
  // (what draws long lines in the damp paving: the posts at the bank, the bulbs of the stalls, the lanterns before the pillars, and the fish on the far bank)
  const near = lamps.filter((l) => l.kind !== 'room' && l.at[0] < -50), damp = lines([...[40, 34, 9.5].flatMap((p) => near.filter((l) => l.power === p)).slice(0, 15).map((l) => ({ ...l, ...(l.colour[1] < 0.3 ? { power: l.power * 0.24 } : { power: l.power * 0.36, colour: [1, 0.55, 0.2] as const }), wide: 0.12 })), ...FAR.slice(0, 1).map(({ at }) => ({ at, colour: [1, 0.12, 0.3] as const, power: 30, reach: 8, wide: 0.1 }))]);
  // (its round runs on the real time: the city hands its clock to nobody who only draws)
  // (only what hangs near the water lies in it: with all the shops' lamps behind him counted as the nearest, the river was empty from the quay)
  const river = riverSheet([...lamps.filter((l) => l.kind !== 'room' && l.at[0] > by(l.at[2], BANK + 4).x), ...signs], phone), dial = board(), [at, put, far] = await Promise.all([boats(), things(), ferry()]); let hour = (Date.now() / 1000 / HOUR) % 24, held: number | null = null, t = 0;
  // (the boatman goes up and down with his boat, which nobody of the crowd can)
  const man: Live = { who: { id: 'riverside/boatman', role: 'sitter', voice: 'tiles', seed: 611, pace: 0, stops: [], walks: [] }, pos: at.man, vel: { x: 0, y: 0, z: 0 }, facing: over(-93.2) + 2.5, doing: 'sit', seat: 0.3, look: null, far: 0, idle: true, act: null, job: null, pose: null, holds: [], wears: { coat: [0.16, 0.09, 0.05], trim: [0.08, 0.05, 0.03], legs: [0.03, 0.035, 0.045] } };
  const draw = (dt: number): void => { t += dt; hour = (hour + dt / HOUR) % 24; const y = level(held ?? hour); river.set(y); at.draw(t, y); dial.set(held ?? hour); }; draw(0);
  return { look: { ...street.look, shapes, movers: at.strings, damp }, things: [...street.things, ...put, ...far, river.mesh, at.group, dial.group], lamps, solids: [...street.solids, ...own], ground: { solids: [...solids(), ...foot(), ...shedSolids(), ...yardFloor(), ...crossingSolids(), ...flight(), ...endSolids().map((b): Solid => ({ tone: 'wall', ...b })), ...own.map(({ yaw, ...b }): Solid => ({ tone: 'wall', ...b, rot: { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) } }))] }, zone: { ...zone, spots: { ...card.spots } }, draw, end: () => river.end(),
    // (there is no sound before his first tap or key, so it is asked for when it is needed)
    begin(game) { let horn: Siren | null = null; const heard = new Heard(), gone = brings(game.scene, { on: card.id, box: card.box, now: () => [man] }); return { draw() { const times = heard.next(warns(held ?? hour)); if (!times) return; const to = Sounds.now?.audio.into('ambience'); if (to) (horn ??= siren(to.ctx, to.to)).calls(times, game.hero.pos); }, stop() { gone(); horn?.stop(); horn = null; } }; },
    // for whoever builds here: the river as it stands at an hour, or let go again
    shows(name, how) { if (name !== 'river') return false; held = how === 'high' ? 8 : how === 'low' ? 2 : how === 'warns' ? 5.9 : null; return true; } };
}
