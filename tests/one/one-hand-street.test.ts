// People on the square speak of One Hand while he is near its lookout: the runner measures how near from the story's places (src/zone/stories/run.ts, `away`).
import { Group } from 'three/webgpu';
import { expect, it, vi } from 'vitest';
import type { Playing } from '../../pages/one/types';
import { Cabin } from '../../src/one/cabin';
import { finishes, parts, story, was, type Here } from '../../src/one/stories/city/one-hand';
import { story as book } from '../../src/zone/book';
import { LINES } from '../../src/talk/book';
import { CARDS } from '../../src/zone/city/district';
import type { Zone } from '../../src/zone/open';
import onward from '../../src/zone/open/onward';
import { Beats } from '../../src/zone/stories/beats';
import type { Tools } from '../../src/zone/stories/story';
import { City, Visit } from '../../src/zone/visit';

it('keeps the car under the held boarding lens until Ho is ready and the inspection actually plays', async () => {
  const goes = vi.fn(), talk = () => ({ tick: () => 'on', stop() {} });
  const car = { extras: new Set(), him: { body: { s: 1 }, sockets: { sheath: new Group() } }, talk };
  const hand = parts({ o: { game: {} }, scene() {} } as unknown as Tools,
    { line: { game: {}, car, goes }, hall: {} } as unknown as Here)[0]!;
  const actor = vi.spyOn(Cabin, 'of').mockResolvedValue({} as Cabin);
  try {
    const loading = hand.start(false);
    expect(goes).not.toHaveBeenCalled();
    const ready = await loading;
    expect(goes).not.toHaveBeenCalled();
    ready.tick(1 / 60); ready.tick(1 / 60);
    expect(goes).toHaveBeenCalledTimes(1);
    expect(goes).toHaveBeenCalledWith('out');
    ready.stop();
  } finally { actor.mockRestore(); }
});

it('has a place near the square, words for the street, and no step that is done by standing there', () => {
  const at = Object.entries(story.places), { stop } = CARDS.find((c) => c.id === 'dragon-gate')!.spots!; expect(at.length).toBeGreaterThan(0);
  for (const [name, p] of at) { expect(Math.hypot(p.x - stop!.at.x, (p.y - stop!.at.y) * 3, p.z - stop!.at.z)).toBeLessThan(45); expect(book().quests.find((q) => q.id === story.quest)!.steps.map((s) => s.goal.at)).not.toContain(name); }
  expect(LINES[story.quest]!.scenes.map((s) => s.id)).toContain('street-before');
});

/** a new save in which the story has begun, and what its log names as the next goal once a mission is over */
function fresh() {
  const visit = new Visit(new City(null), null), { quests } = visit, logs: { name: string }[][] = []; quests.start('m1');
  const o = { visit, ground: { name: 'the city' }, game: { hero: { pos: { x: 0, y: 250, z: 100 } } }, marks() {}, mmo: { log: (_: string, q: { name: string }[]) => { logs.push(q); } } };
  return { quests, next: () => { onward.begin(o as unknown as Zone)!.end?.(); return logs.at(-2)?.[0]?.name ?? null; } };
}
it('played from its first beat to its last it is over, and The Rent is the next goal', () => {
  // (the roof's step ticked itself off by a place that was gone: he won everything, stood at the first step, and was offered it all again)
  const c = fresh(), done: string[] = [], all = parts({ o: { game: {} } } as unknown as Tools, { line: { game: {}, car: {} }, hall: {} } as unknown as Here); expect(c.quests.step('m1')!.id).toBe('roof'); expect(c.next()).toBeNull();
  const b = new Beats(all.map((p) => ({ ...p, start: () => ({ tick: () => 'done', stop() {} }) as unknown as Playing })), { done: (s) => { expect(c.quests.did('m1', s), s).toBe(true); done.push(s); } });
  let is = 'on'; for (let i = 0; i < 99 && is === 'on'; i++) is = b.playing.tick(1 / 60);
  expect(is).toBe('done'); expect(done).toEqual(book().get('m1')!.steps.map((s) => s.id)); expect(c.quests.done('m1')).toBe(true); expect(c.quests.open(book().get('m2')!)).toBe(true); expect(c.next()).toBeNull();
});
it('counts as over for whoever played it through while it could not be, and for nobody else', () => {
  const heard = (scene: string) => scene === 'm1/ho', { quests } = fresh();
  expect(was(quests, undefined, () => false), 'a new player').toBe(false); expect(was(quests, 'wreck', heard), 'in the middle of it').toBe(false); expect(was(quests, undefined, heard)).toBe(true);
  finishes(quests); expect(quests.done('m1')).toBe(true); expect(was(quests, undefined, heard), 'over').toBe(false);
});
