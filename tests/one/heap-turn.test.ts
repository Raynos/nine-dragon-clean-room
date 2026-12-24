// Under the heap (M7): whoever goes only by the arrow comes down to the red door, whether he listens at the forks or not. And where the house turns (M7): whoever drops from the upper floor towards the knocking leans on the lid over the lower passage. His hands must find no edge there: behind a thin
// lid they had the roof's, 7.7 m up, and he hung, leapt against the lid and hung again for ever.
import { expect, it } from 'vitest';
import { M } from '../../src/metrics';
import { BACK, DOOR, type Fork, FORKS, Heap, heap, IN, LOW, W, X0, X1 } from '../../src/kit/bouts/heap';
import { findLip } from '../../src/move/feel-walls';
import { N } from '../../src/move/numbers';
import { knows, leads, LID } from '../../src/one/m7/inside';
import { ring } from '../combat/ring';

it('gives his hands nothing to hold on the lid over the way back', async () => {
  const [{ pieces, frame = [] }] = heap(), r = await ring({ level: 7, boxes: [...frame, LID, ...pieces.filter((p) => p.keeps).map((p) => p.box)], at: { x: X1 - 1, y: LOW - 0.75, z: BACK } }), found: string[] = []; r.tick();
  const x = LID.x + LID.hx + M.bodyRadius + 0.02; for (let z = BACK - W + 0.4; z < BACK + W - 0.3; z += 0.3) for (let y = LOW - 0.8; y < LOW + 5; y += 0.1) { const lip = findLip(r.fight.phys, { x, y, z }, -1, 0, N.handLow, N.handReach, N.handOut); if (lip) found.push(`from ${y.toFixed(1)}, ${z.toFixed(1)}: ${lip.y.toFixed(2)}`); }
  expect(found).toEqual([]);
}, 30000);

it.each([['listens at each fork', true], ['goes on without listening, and falls', false]] as const)('leads whoever %s down to the red door', async (_, listens) => {
  const [{ frame = [] }] = heap(); expect(frame.length).toBeGreaterThan(0); const r = await ring({ level: 7, boxes: [LID], at: { x: 0, y: 30, z: 0 } }), h = new Heap({ fight: r.fight, hero: r.hero, place: r.fight.place } as never, 1), { pos } = r.hero, known = new Set<Fork>(); h.slabs[0] = h.slabs[1] = 1; h.part = 'in';
  r.hero.teleport({ x: X0 + 0.3, y: IN + 0.05, z: 0 }); let secs = 0, held = 0, still = 0, tries = 0, rest = 0; const was = { ...pos }, stuck: string[] = [], deaf = new Map<Fork, number>();
  for (; secs < 90 && (h.part as string) !== 'sill' && stuck.length < 3; secs += 1 / 60) {
    knows(h, known); const f = h.fork, to = leads(pos, (q) => known.has(q)), far = Math.hypot(to.x - pos.x, to.z - pos.z), asks = !!f && !known.has(f) && far < 0.6;
    // (who does not listen takes the wrong lane, two metres of it, and then goes by the arrow again)
    if (asks && !listens && !deaf.has(f)) deaf.set(f, secs); const wrong = !listens && FORKS.find((q) => deaf.has(q) && !known.has(q) && secs - deaf.get(q)! < 4), aim = wrong ? { x: wrong.x + wrong.way * 5, z: wrong.z - wrong.good * 1.05 } : to;
    r.look.yaw = Math.atan2(aim.x - pos.x, aim.z - pos.z) + Math.PI; r.hand.move.y = asks && !wrong ? 0 : 1; if (asks && !wrong) { if (!held) r.hand.press('parry'); held++; } else if (held) { r.hand.release('parry'); held = 0; }
    /* (he jumps where he gets no farther) */ const slow = !held && (r.hero.st === 'hang' || (r.hero.grounded && Math.hypot(r.hero.vel.x, r.hero.vel.z) < 0.6)); if (slow && ++tries % 30 === 1) r.hand.press('jump'); else if (tries && ++rest % 12 === 0) r.hand.release('jump'); r.tick(); h.tick(r.hand as never); if (Math.hypot(pos.x - was.x, pos.y - was.y, pos.z - was.z) > 0.4) { Object.assign(was, pos); still = 0; } else if (++still > 1500) { stuck.push(`${pos.x.toFixed(1)}, ${pos.y.toFixed(1)}, ${pos.z.toFixed(1)}, to ${to.x.toFixed(1)}, ${to.z.toFixed(1)}`); still = 0; }
  }
  expect(h.part, `${secs.toFixed(0)} s, at ${pos.x.toFixed(1)}, ${pos.y.toFixed(1)}, ${pos.z.toFixed(1)}; the door is at ${DOOR.x.toFixed(1)}; ${stuck.join(' | ')}`).toBe('sill'); expect(h.wrong).toBe(listens ? 0 : 3);
}, 60000);
