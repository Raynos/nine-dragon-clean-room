// Walks every sheet with the game's own route finder, on the colliders the game would use: from the street, through the door, into
// every space and back out. For the build and tests; never on the page.
import { Physics } from '../../core/physics';
import type { Vec } from '../../core/hook';
import { feel } from '../../ground/feel';
import { FlatNav } from '../../ground/flat-nav';
import type { Graph } from '../../fall/graph';
import type { Plan } from '../plan';
import type { RoomFault } from './check';
import { streetAt, type Laid } from './lay';
import { way } from './sheet';
import { roomSolids } from './solids';

export interface Walked { faults: RoomFault[]; /** spaces walked to, and all of them */ reached: number; spaces: number }
export async function walkRooms(plan: Plan, g: Graph, laid: readonly Laid[]): Promise<Walked> {
  const faults: RoomFault[] = [], houses = new Map<string, Laid[]>(); let reached = 0, spaces = 0; for (const l of laid) houses.set(l.sheet.in, [...houses.get(l.sheet.in) ?? [], l]);
  for (const rooms of houses.values()) {
    const phys = await Physics.create(), boxes = rooms.flatMap(roomSolids), starts: Vec[] = [];
    for (const l of rooms) for (const d of l.sheet.doors) { // a patch of its street before each street door
      const w = way(d); if (!w?.to?.startsWith('street:')) continue; const out = w.line < .3 ? -1 : 1, mid = (w.lo + w.hi) / 2, p = w.ax === 'x' ? l.put(w.line + out * 1.5, mid) : l.put(mid, w.line + out * 1.5), st = streetAt(plan, g, w.to.slice(7), p.x, p.z); if (!st) continue; const wide = (w.hi - w.lo) / 2 + 1;
      boxes.push({ part: 'floor', piece: -1, x: p.x, y: st.y - .5, z: p.z, hx: w.ax === 'x' ? 1.5 : wide, hy: .5, hz: w.ax === 'x' ? wide : 1.5, rot: { x: 0, y: Math.sin(p.yaw / 2), z: 0, w: Math.cos(p.yaw / 2) } }); starts.push({ x: p.x, y: st.y, z: p.z });
    }
    phys.addStatic(boxes); phys.step(); phys.step(); phys.refreshQueries();
    const all = rooms.flatMap((l) => l.rows.flatMap((r, f) => [...new Set(r.flat())].filter((c) => /[A-Za-z]/.test(c)).map((c) => ({ l, f, c })))); spaces += all.length;
    let nav: FlatNav | null = null; if (starts.length) {
      const lo = (k: 'x' | 'z' | 'y', h: 'hx' | 'hz' | 'hy'): number => Math.min(...boxes.map((b) => b[k] - (k === 'y' ? b[h] : Math.hypot(b.hx, b.hz)))), hi = (k: 'x' | 'z' | 'y', h: 'hx' | 'hz' | 'hy'): number => Math.max(...boxes.map((b) => b[k] + (k === 'y' ? b[h] : Math.hypot(b.hx, b.hz))));
      nav = new FlatNav(feel(phys, { min: { x: lo('x', 'hx'), y: lo('y', 'hy'), z: lo('z', 'hz') }, max: { x: hi('x', 'hx'), y: hi('y', 'hy') + 1, z: hi('z', 'hz') } }, starts, []));
    }
    for (const { l, f, c } of all) {
      const y = l.y0 + f * l.high, where = `space ${c}${f ? ` on plan ${f}` : ''}`; let into = false, back = false;
      if (nav) for (let k = 0; k < l.nz && !back; k++) for (let i = 0; i < l.nx && !back; i++) { if (l.rows[f][k][i] !== c) continue; const p = l.put((i + .5) * l.tx, (k + .5) * l.tz), n = nav.nearest({ x: p.x, y, z: p.z }, .45); if (!n || Math.abs(n.y - y) > .3) continue; const from = starts.find((s) => nav!.path(s, n, Infinity)); if (!from) continue; into = true; back = starts.some((s) => !!nav!.path(n, s, Infinity)); }
      if (into && back) reached++; else faults.push({ sheet: l.sheet.id, rule: 'lost', why: into ? `nobody can walk back out of ${where}` : `nobody can walk to ${where}: something is in the way` });
    }
    phys.world.free();
  }
  return { faults, reached, spaces };
}
