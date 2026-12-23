// Riverside's west quay as the city calls it when he comes near (src/zone/city/district.ts): the river that comes and goes, its bar and boats, and the quay's houses.
import type { Solid } from '../../core/place';
import { Sounds } from '../../kit/sounds';
import { Shape, type Lamp } from '../../look/parts/shape';
import { streetLook } from '../../look/street/look';
import type { Asked, Looks } from '../../zone/city/district';
import { bar, edge, solids } from './bar';
import { card } from './card';
import { board, post } from './board';
import { GLOWS, boats } from './boats';
import { FAR, farBank, ferry, stuff } from './ferry';
import { UNDER, bridges, flight } from './bridges';
import { PLAN, byHand, paving, stands } from './quay';
import { riverSheet } from './river';
import { blocks, things, trestles } from './things';
import { Heard, siren, type Siren } from './siren';
import { level, warns } from './tide';
import { zone } from './zone';

/** s of play in an hour of the city */
const HOUR = 120;
export async function load({ phone }: Asked): Promise<Looks> {
  const street = streetLook(PLAN, byHand), shapes: Record<string, Shape> = { ...street.look.shapes }, own = [...stands(), ...blocks(), ...stuff()]; paving(street.look.wet); for (const [name, part] of Object.entries({ bar, edge, bridges, post, farBank, trestles })) { const s = new Shape(); part(s); shapes[name] = s; }
  // (what hangs on the boats, under the bridge and on the far bank has no lamp of its own, but lies in the water)
  const lamps = Object.values(shapes).flatMap((s) => s.lamps), signs = [...GLOWS, ...UNDER, ...FAR].map(({ at, hue }): Lamp => ({ at: [at[0], at[1], at[2]], colour: hue, power: 16, reach: 8, kind: 'sign' }));
  // (its round runs on the real time: the city hands its clock to nobody who only draws)
  const river = riverSheet([...lamps, ...signs], phone), dial = board(), [at, put, far] = await Promise.all([boats(), things(), ferry()]); let hour = (Date.now() / 1000 / HOUR) % 24, held: number | null = null, t = 0;
  const draw = (dt: number): void => { t += dt; hour = (hour + dt / HOUR) % 24; const y = level(held ?? hour); river.set(y); at.draw(t, y); dial.set(held ?? hour); }; draw(0);
  return { look: { ...street.look, shapes, movers: at.strings }, things: [...street.things, ...put, ...far, river.mesh, at.group, dial.group], lamps, solids: [...street.solids, ...own], ground: { solids: [...solids(), ...flight(), ...own.map(({ yaw, ...b }): Solid => ({ tone: 'wall', ...b, rot: { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) } }))] }, zone: { ...zone, spots: { ...card.spots } }, draw, end: () => river.end(),
    // (there is no sound before his first tap or key, so it is asked for when it is needed)
    begin(game) { let horn: Siren | null = null; const heard = new Heard(); return { draw() { const times = heard.next(warns(held ?? hour)); if (!times) return; const to = Sounds.now?.audio.into('ambience'); if (to) (horn ??= siren(to.ctx, to.to)).calls(times, game.hero.pos); }, stop() { horn?.stop(); horn = null; } }; },
    // for whoever builds here: the river as it stands at an hour, or let go again
    shows(name, how) { if (name !== 'river') return false; held = how === 'high' ? 8 : how === 'low' ? 2 : how === 'warns' ? 5.9 : null; return true; } };
}
