// Walks every sheet with the game's own route finder, on the colliders the game would use: from the street, through the door, into
// every space and back out: to every place in it where a person fits, to both sides of every door, and up to every bed and table.
// For the build and tests; never on the page.
import { G_PLATFORM, G_WORLD, groups, Physics } from '../../core/physics';
import RAPIER from '@dimforge/rapier3d-compat';
import type { Vec } from '../../core/hook';
import { M } from '../../metrics';
import { feel } from '../../ground/feel';
import { FlatNav } from '../../ground/flat-nav';
import type { Graph } from '../../fall/graph';
import type { Plan } from '../plan';
import type { RoomFault } from './check';
import { at, streetAt, type Laid } from './lay';
import { USED } from './sense';
import { things, way } from './sheet';
import { roomSolids } from './solids';
import { THINGS } from './things';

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
    const both = new Map<string, boolean>(), body = new RAPIER.Capsule(.32, M.bodyRadius + .03), solid = groups(0xffff, G_WORLD | G_PLATFORM), fits = (p: Vec): boolean => !phys.world.intersectionWithShape({ x: p.x, y: p.y + M.stepHeight + .62, z: p.z }, { x: 0, y: 0, z: 0, w: 1 }, body, undefined, solid) && phys.world.intersectionWithShape({ x: p.x, y: p.y + .3, z: p.z }, { x: 0, y: 0, z: 0, w: 1 }, new RAPIER.Ball(.2), undefined, solid) === null;
    /** can somebody walk from a street to here, and back? 0 no, 1 only in, 2 both */
    const gets = (p: Vec): number => { const n = nav?.nearest(p, .5); if (!n || Math.abs(n.y - p.y) > .3) return 0; const key = `${n.x},${n.y},${n.z}`, was = both.get(key); if (was) return 2; if (!starts.some((s) => nav!.joined(s, n))) return 0; const ok = starts.some((s) => nav!.joined(n, s)); both.set(key, ok); return ok ? 2 : 1; };
    // the route finder's floors are half a metre apart, too coarse to say what a person cannot squeeze through: from where it gets to,
    // go on in steps of an eighth, to all places of the same space where a body fits
    const S = .125, got = new Map<string, Uint8Array>(), wide = (l: Laid): number => Math.floor(l.w / S), sheet = (l: Laid, f: number): Uint8Array => { const k = `${l.sheet.id}/${f}`; return got.get(k) ?? got.set(k, new Uint8Array(wide(l) * Math.floor(l.d / S))).get(k)!; };
    for (const { l, f, c } of all) {
      const y = l.y0 + f * l.high, where = `space ${c}${f ? ` on plan ${f}` : ''}`, bad = (why: string): void => { faults.push({ sheet: l.sheet.id, rule: 'lost', why }); }, nu = wide(l), nv = Math.floor(l.d / S), free: number[] = [], mark = sheet(l, f), todo: number[] = [], is = new Uint8Array(nu * nv); let into = false;
      for (let v = 0; v < nv; v++) for (let u = 0; u < nu; u++) { const x = (u + .5) * S, z = (v + .5) * S; if (at(l, x, z, f) !== c) continue; const q = l.put(x, z), p = { x: q.x, y, z: q.z }; if (!fits(p)) continue; const n = v * nu + u; free.push(n); is[n] = 1; if (u % 2 || v % 2) continue; const way = gets(p); if (way) into = true; if (way === 2) { mark[n] = 1; todo.push(n); } }
      if (!into) { bad(`nobody can walk to ${where}: something is in the way`); continue; } if (!todo.length) { bad(`nobody can walk back out of ${where}`); continue; } reached++;
      for (const n of todo) { const u = n % nu; for (const [m, ok] of [[n - 1, u > 0], [n + 1, u < nu - 1], [n - nu, true], [n + nu, true]] as const) if (ok && is[m] && !mark[m]) { mark[m] = 1; todo.push(m); } }
      const cut = free.find((n) => !mark[n]); if (cut !== undefined) bad(`part of ${where} is cut off, at ${((cut % nu + .5) * S).toFixed(1)} ${((Math.floor(cut / nu) + .5) * S).toFixed(1)}: a person fits there and cannot get there`);
    }
    for (const l of rooms) {
      const say = (why: string): void => { faults.push({ sheet: l.sheet.id, rule: 'lost', why }); }, nu = wide(l), stand = (x: number, z: number, f: number): boolean => { const m = sheet(l, f), u0 = Math.floor(x / S), v0 = Math.floor(z / S); for (let v = v0 - 1; v <= v0 + 1; v++) for (let u = u0 - 1; u <= u0 + 1; u++) if (u >= 0 && u < nu && m[v * nu + u]) return true; return false; };
      for (const d of l.sheet.doors) { const w = way(d); if (!w) continue; const m = (w.lo + w.hi) / 2; for (const o of [-1, 1]) { const spot = (r: number): [number, number] => w.ax === 'x' ? [w.line + o * r, m] : [m, w.line + o * r], [x, z] = spot(.7); if (at(l, x, z, w.floor) && ![.5, .7, .9].some((r) => stand(...spot(r), w.floor))) say(`nobody can stand before its door '${d.at}' at ${x.toFixed(1)} ${z.toFixed(1)}`); } }
      for (const t of things(l.sheet.things, THINGS).all) if (USED.has(t.name)) { const c = at(l, t.x, t.z, t.floor), r = M.bodyRadius + .12; let ok = false; for (let u = -1; u <= 1 && !ok; u += .25) for (const [x, z] of [[t.x + u * t.hx, t.z - t.hz - r], [t.x + u * t.hx, t.z + t.hz + r], [t.x - t.hx - r, t.z + u * t.hz], [t.x + t.hx + r, t.z + u * t.hz]]) if (at(l, x, z, t.floor) === c && stand(x, z, t.floor)) { ok = true; break; } if (!ok) say(`nobody can get to its ${t.name} at ${t.x} ${t.z}`); }
    }
    phys.world.free();
  }
  return { faults, reached, spaces };
}
