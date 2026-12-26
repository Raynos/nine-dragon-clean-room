// The lens in small rooms with real walls: it never turns by itself, for he walks where the picture looks. With no room behind him it comes closer and higher and looks down at him, and he is back in the picture within half a second. Only the player turns it.
import { appendFileSync } from 'node:fs';
import RAPIER from '@dimforge/rapier3d-compat';
import { describe, expect, it } from 'vitest';
import { SpringCamera } from '../../src/actors/camera';
import type { Vec } from '../../src/core/hook';
import { G_PLATFORM, G_WORLD, groups, Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { M } from '../../src/metrics';
import type { RoomCard } from '../../src/zone/rooms/card';
import { KINDS, roomOf, type KindId } from '../../src/zone/rooms/kinds';
import { solids } from '../../src/zone/rooms/shell';
import { Bot } from '../bot';

const SOLID = groups(0xffff, G_WORLD | G_PLATFORM), WIDE = 2576 / 1236, TALL = 402 / 874;
/** one of every kind, its door at 0, 0, 0 and out along +z */
const door = { at: [0, 50, 0], out: 0 } as const, base = { door, who: 'Somebody', says: ['“One.”', '“Two.”'], find: 'A button.', only: 'x', name: 'A room', cloth: [0.5, 0.1, 0.05], light: [1, 0.7, 0.36] } as const;
const ROOMS = (Object.keys(KINDS) as KindId[]).map((kind) => roomOf({ ...base, kind, id: `lens-${kind}` } as unknown as Parameters<typeof roomOf>[0]));
async function stand(c: RoomCard): Promise<{ place: Place; corners: Vec[]; box: { x: number; z: number; w: number; d: number; low: number; high: number } }> {
  const boxes = solids(c), [w, d, h] = c.size, floor = boxes[0]!, low = floor.y + floor.hy, place = new Place(await Physics.create(), { solids: boxes.map((b) => ({ ...b, tone: 'wall' as const })), anchors: [], updrafts: [], labels: [], spawn: { x: floor.x, y: low, z: floor.z } }); place.phys.step(); place.phys.refreshQueries();
  const free = (x: number, z: number): boolean => !place.phys.world.intersectionWithShape({ x, y: low + 0.9, z }, { x: 0, y: 0, z: 0, w: 1 }, new RAPIER.Capsule(0.5, M.bodyRadius + 0.02), undefined, SOLID), corners: Vec[] = [];
  // (the free spot nearest to each corner, and the middle)
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 0]] as const) { let best: Vec | null = null, far = Infinity; for (let x = -w / 2 + 0.4; x <= w / 2 - 0.4; x += 0.1) for (let z = -d / 2 + 0.4; z <= d / 2 - 0.4; z += 0.1) { const l = sx ? Math.hypot(x - (sx * w) / 2, z - (sz * d) / 2) : Math.hypot(x, z); if (l < far && free(floor.x + x, floor.z + z)) { far = l; best = { x: floor.x + x, y: low + 0.02, z: floor.z + z }; } } if (best) corners.push(best); }
  return { place, corners, box: { x: floor.x, z: floor.z, w, d, low, high: low + h } };
}
const turned = (a: number, b: number): number => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
const only = process.env.LENS_KINDS?.split(',').map(Number);
describe.each(ROOMS.filter((_, i) => !only || (i >= only[0]! && i < only[1]!)).map((c) => ({ kind: c.kit!.kind, c })))('$kind', ({ kind, c }) => {
  // (at 30 pictures a second as well: only there it nodded at him without end)
  it.each([['wide', 60, WIDE], ['phone', 60, TALL], ['wide', 30, WIDE], ['phone', 30, TALL]] as const)('%s, %i pictures a second: standing in each corner and walking from it, nothing but his own hand turns the picture', async (name, rate, aspect) => {
    const STEPS = Math.round(1 / (rate * M.tick)), DT = STEPS * M.tick, S = 1 / DT;
    const { place, corners, box } = await stand(c), { phys } = place; expect(corners.length).toBe(5); let n = 0, over = 0, hidden = 0, flips = 0, unseen = 0, slow = 0; const blind: string[] = []; const wrong: string[] = [];
    const looks = (cam: SpringCamera, what: string, asked: number): void => {
      const e = cam.eye; if (turned(cam.yaw, asked) > 1e-6 || turned(cam.look.yaw, asked) > 0.01) wrong.push(`${what}: turned by ${((turned(cam.look.yaw, asked) * 180) / Math.PI).toFixed(1)} degrees`);
      if (!cam.behind && (phys.world.intersectionWithShape(e, { x: 0, y: 0, z: 0, w: 1 }, new RAPIER.Ball((M.lensRadius - 0.005) * (cam.near / 0.1)), undefined, SOLID) || Math.abs(e.x - box.x) > box.w / 2 || Math.abs(e.z - box.z) > box.d / 2 || e.y > box.high || e.y < box.low)) wrong.push(`${what}: the lens is in a wall or outside`);
    };
    for (const [k, at] of corners.entries()) for (let q = 0; q < 8; q++) {
      const asked = (q * Math.PI) / 4, bot = new Bot(place, at), cam = new SpringCamera(phys); cam.yaw = asked; bot.look.yaw = asked; let was = 0, gone = 0, longest = 0, low = Infinity, high = -Infinity;
      for (let i = 0; i < 5 * S; i++) { for (let t = 0; t < STEPS; t++) bot.tick(); cam.update(DT, bot.hero.pos, aspect, undefined, { x: 0, y: 0 }); looks(cam, `corner ${k}, look ${q * 45}, standing ${i}`, asked); const up = (cam as unknown as { out: { over: number } }).out.over; if (i > S && (up > 0) !== (was > 0)) flips++; was = up; if (i > S) { low = Math.min(low, cam.look.pitch); high = Math.max(high, cam.look.pitch); } gone = cam.sees(bot.hero.pos, aspect) ? 0 : gone + 1; longest = Math.max(longest, gone); }
      /* (he stands, and so does the picture: it nodded 18 degrees down and up again every second and a third, for as long as he stood) */ if (high - low > 0.5 * Math.PI / 180) wrong.push(`corner ${k}, look ${q * 45}: after the first second it still tilts by ${(((high - low) * 180) / Math.PI).toFixed(1)} degrees`);
      if (longest * DT > 0.5) wrong.push(`corner ${k}, look ${q * 45}: out of the picture for ${(longest * DT).toFixed(2)} s`); slow = Math.max(slow, longest * DT);
      n++; if (was > 0) over++; if (!cam.heroShown) hidden++; if (!cam.sees(bot.hero.pos, aspect)) { unseen++; blind.push(`corner ${k}, look ${q * 45}: ${JSON.stringify((cam as unknown as { out: object }).out)} eye ${(cam.eye.x - bot.hero.pos.x).toFixed(2)} ${(cam.eye.y - bot.hero.pos.y).toFixed(2)} ${(cam.eye.z - bot.hero.pos.z).toFixed(2)} tilt ${cam.look.pitch.toFixed(2)}`); }
      // off he goes, W held, for as long as a hand that has just let go of the mouse
      bot.pad.push(0, 1); const from = { ...bot.hero.pos }, dir = { x: -Math.sin(asked), z: -Math.cos(asked) };
      for (let i = 0; i < 1.33 * S; i++) { bot.look.yaw = cam.yaw; for (let t = 0; t < STEPS; t++) bot.tick(); cam.update(DT, bot.hero.pos, aspect, undefined, { x: 0, y: 1 }); looks(cam, `corner ${k}, look ${q * 45}, walking ${i}`, asked); }
      const went = { x: bot.hero.pos.x - from.x, z: bot.hero.pos.z - from.z }; if (went.x * dir.x + went.z * dir.z < -0.05) wrong.push(`corner ${k}, look ${q * 45}: he walks backwards`); bot.remove();
    }
    if (process.env.LENS_OUT) appendFileSync(process.env.LENS_OUT, `${kind} ${c.size.join(' x ')} ${name} ${rate}: ${n} looks, over his head ${over}, he is not drawn ${hidden}, not in the picture ${unseen}, went to and fro ${flips}, longest out of the picture ${slow.toFixed(2)} s\n${blind.map((b) => `   ${b}\n`).join('')}`);
    expect(wrong.slice(0, 5)).toEqual([]); expect(blind, 'he is in the picture').toEqual([]); expect(flips, 'the lens does not go to and fro').toBe(0);
  }, 60_000);
});

