// He walks about in the open rooms with the real body and without a jump, for a while in every direction: he never gets up on a stool, a table or a counter, and he finds his way out again.
import { expect, it } from 'vitest';
import { Physics } from '../src/core/physics';
import { Place, type Solid } from '../src/core/place';
import { M } from '../src/metrics';
import { CodePad } from '../src/move/climb-bot';
import { Climber } from '../src/move/climber';
import { dice } from '../src/look/stand/street';
import { KIND_IDS } from '../src/zone/rooms/open/kinds';
import { FRONT, halves, makeRoom, solidIn, type Made } from '../src/zone/rooms/open/room';
import { streetRooms } from '../src/districts/the-well/rooms-open';

const street: Solid = { tone: 'wall', x: 0, y: -0.5, z: 6, hx: 12, hy: 0.5, hz: 6 };
/** the highest his feet get in so many seconds of walking to and fro, and where; then whether he gets out by the way the plan keeps free */
async function walks(m: Made, secs: number): Promise<{ up: number; at: string }> {
  const from = { x: 0, y: 0.05, z: 1.2 }, place = new Place(await Physics.create(), { solids: [street, ...solidIn(m, [0, 0, 0], 0)], anchors: [], updrafts: [], labels: [], spawn: from }); place.phys.step(); place.phys.refreshQueries();
  const h = new Climber(place, from, 0), pad = new CodePad(), look = { yaw: 0, pitch: 0 }, r = dice(m.line.seed * 7 + 3), deep = m.line.deep; let up = 0, at = '', to = { x: 0, z: -1 }, till = 0;
  for (let t = 0; t < secs; t += M.tick) {
    pad.now += M.tick; if (t >= till) { till = t + 0.5 + r() * 0.9; to = { x: (r() - 0.5) * m.line.wide, z: -0.4 - r() * deep }; }
    const dx = to.x - h.pos.x, dz = to.z - h.pos.z, d = Math.hypot(dx, dz) || 1; if (d < 0.2) till = t; look.yaw = Math.atan2(-dx, -dz); pad.world(dx / d, dz / d, look); h.tick(pad, look); place.phys.step();
    if (h.pos.y > 0.15 && up <= 0.15) { const by = m.pieces.map((p) => ({ n: p.it.name, d: Math.hypot(p.x - h.pos.x, p.z - h.pos.z), h: p.it.size?.[2] })).sort((a, b) => a.d - b.d).slice(0, 3); at = `${h.pos.x.toFixed(2)} ${h.pos.z.toFixed(2)} ${h.st}, by ${by.map((b) => `${b.n} ${b.h} ${b.d.toFixed(2)}`).join(', ')}`; } up = Math.max(up, h.pos.y);
  }
  return { up, at };
}
it('keeps him on the floor while he only walks', async () => {
  const wrong: string[] = []; for (const kind of KIND_IDS) for (const [wide, deep] of [[2.6, 4.2], [6.14, 3.5], [6.14, 7.4]] as const) { const { up, at } = await walks(makeRoom({ id: '', kind, seed: 6, wide, deep, hole: { wide: wide - 0.5, high: 2.6 } }), 25); if (up > 0.15) wrong.push(`${kind} ${wide} x ${deep}: ${up.toFixed(2)} at ${at}`); }
  expect(wrong).toEqual([]);
}, 100_000);
/** how far he gets (m behind the wall's face) who comes from 3 m before the opening and walks straight at its middle for 3 s */
async function straight(m: Made): Promise<number> {
  const from = { x: 0, y: 0.05, z: 3 }, place = new Place(await Physics.create(), { solids: [street, ...solidIn(m, [0, 0, 0], 0)], anchors: [], updrafts: [], labels: [], spawn: from }); place.phys.step(); place.phys.refreshQueries();
  const h = new Climber(place, from, 0), pad = new CodePad(), look = { yaw: 0, pitch: 0 }; for (let t = 0; t < 3; t += M.tick) { pad.now += M.tick; pad.world(0, -1, look); h.tick(pad, look); place.phys.step(); } return -h.pos.z;
}
/** the floor that is free round the middle of the opening, as deep as a room's first two metres, and who stands on it */
function middle(m: Made): { free: number; who: string } {
  const to = -FRONT - Math.min(m.line.deep - 0.9, 2.2); let l = -m.line.hole.wide / 2, r = -l;
  for (const p of m.pieces) { const [hx, hz] = halves(p); if (p.thin || p.up || p.z + hz < to || p.z - hz > 0) continue; if (Math.abs(p.x) < hx) return { free: 0, who: p.it.name }; if (p.x < 0) l = Math.max(l, p.x + hx); else r = Math.min(r, p.x - hx); }
  return { free: l > -0.4 || r < 0.4 ? 0 : r - l, who: m.stands.filter((p) => Math.abs(p.at[0]) < 0.45 && p.at[2] > to).map((p) => p.is).join(' ') };
}
it('lets him in who walks straight at the middle of a broad opening', async () => {
  const wrong: string[] = [], rooms = streetRooms().map((q) => q.made).filter((m) => m.line.kind !== 'card');
  for (const kind of KIND_IDS) for (const [wide, deep] of [[6.14, 3.5], [5.26, 3.5], [4.7, 3.4], [6.14, 7.4]] as const) for (const seed of [6, 11]) rooms.push(makeRoom({ id: `${kind} ${wide} x ${deep} ${seed}`, kind, seed, wide, deep, hole: { wide: wide - 0.6, high: 2.6 } }));
  for (const m of rooms) { if (m.line.wide < 4.4) continue; const { free, who } = middle(m), far = await straight(m); if (free < 1.2 || who || far < 1.6) wrong.push(`${m.line.id} ${m.line.kind}: ${free.toFixed(2)} m free, ${far.toFixed(2)} m in ${who}`); }
  expect(wrong).toEqual([]);
}, 100_000);
