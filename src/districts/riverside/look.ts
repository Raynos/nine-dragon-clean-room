// Riverside's west quay as the city calls it when he comes near (src/zone/city/district.ts): so far the river, the bar, the quay's edge and its boats.
import { Shape } from '../../look/parts/shape';
import type { Asked, Looks } from '../../zone/city/district';
import { bar, edge, solids } from './bar';
import { boats } from './boats';
import { riverSheet } from './river';
import { level } from './tide';

/** s of play in an hour of the city */
const HOUR = 120;
export async function load(_: Asked): Promise<Looks> {
  const shapes: Record<string, Shape> = {}; for (const [name, part] of Object.entries({ bar, edge })) { const s = new Shape(); part(s); shapes[name] = s; }
  // (its round runs on the real time: the city hands its clock to nobody who only draws)
  const river = riverSheet(), at = await boats(); let hour = (Date.now() / 1000 / HOUR) % 24, held: number | null = null, t = 0;
  const draw = (dt: number): void => { t += dt; hour = (hour + dt / HOUR) % 24; const y = level(held ?? hour); river.set(y); at.draw(t, y); }; draw(0);
  return { look: { shapes }, things: [river.mesh, at.group], lamps: Object.values(shapes).flatMap((s) => s.lamps), solids: [], ground: { solids: solids() }, draw, end: () => river.end(),
    // for whoever builds here: the river as it stands at an hour, or let go again
    shows(name, how) { if (name !== 'river') return false; held = how === 'high' ? 8 : how === 'low' ? 2 : null; return true; } };
}
