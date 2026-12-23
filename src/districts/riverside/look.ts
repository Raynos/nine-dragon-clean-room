// Riverside's west quay as the city calls it when he comes near (src/zone/city/district.ts): the river that comes and goes, its bar and boats, and the quay's houses.
import type { Solid } from '../../core/place';
import { Shape } from '../../look/parts/shape';
import { streetLook } from '../../look/street/look';
import type { Asked, Looks } from '../../zone/city/district';
import { bar, edge, solids } from './bar';
import { card } from './card';
import { boats } from './boats';
import { bridges, flight } from './bridges';
import { PLAN, SHINES, byHand, paving, stands } from './quay';
import { riverSheet } from './river';
import { blocks, things } from './things';
import { level } from './tide';
import { zone } from './zone';

/** s of play in an hour of the city */
const HOUR = 120;
export async function load(_: Asked): Promise<Looks> {
  const street = streetLook(PLAN, byHand), shapes: Record<string, Shape> = { ...street.look.shapes }, own = [...stands(), ...blocks()]; paving(street.look.wet); for (const [name, part] of Object.entries({ bar, edge, bridges })) { const s = new Shape(); part(s); shapes[name] = s; }
  // (its round runs on the real time: the city hands its clock to nobody who only draws)
  const river = riverSheet(SHINES), [at, put] = await Promise.all([boats(), things()]); let hour = (Date.now() / 1000 / HOUR) % 24, held: number | null = null, t = 0;
  const draw = (dt: number): void => { t += dt; hour = (hour + dt / HOUR) % 24; const y = level(held ?? hour); river.set(y); at.draw(t, y); }; draw(0);
  return { look: { ...street.look, shapes }, things: [...street.things, ...put, river.mesh, at.group], lamps: Object.values(shapes).flatMap((s) => s.lamps), solids: [...street.solids, ...own], ground: { solids: [...solids(), ...flight(), ...own.map(({ yaw, ...b }): Solid => ({ tone: 'wall', ...b, rot: { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) } }))] }, zone: { ...zone, spots: { ...card.spots } }, draw, end: () => river.end(),
    // for whoever builds here: the river as it stands at an hour, or let go again
    shows(name, how) { if (name !== 'river') return false; held = how === 'high' ? 8 : how === 'low' ? 2 : null; return true; } };
}
