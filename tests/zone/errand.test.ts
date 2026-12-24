import { Scene } from 'three/webgpu';
import { describe, expect, it } from 'vitest';
import type { Game } from '../../pages/one/types';
import { followed } from '../../src/mmo/hud/quests';
import { Mmo } from '../../src/mmo/state';
import { Haul } from '../../src/zone/haul';
import { Open, type Base } from '../../src/zone/open';
import { AGAIN, Runs, type Way } from '../../src/zone/open/errand';
import type { Shelf } from '../../src/zone/saves';
import { City, Visit } from '../../src/zone/visit';
import { ring } from '../combat/ring';

const shelf = (): Shelf => { const m = new Map<string, string>(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) }; };
/** one place with one errand, in which he stands at both of its ends */
async function open(s: Shelf, place: string) {
  const r = await ring({ level: 1 }), at = { ...r.hero.pos }, visit = new Visit(new City(s), s), mmo = new Mmo(), haul = new Haul(visit, visit.quests.book.get('m1')!);
  const end = (p: string, word: string) => ({ place: p, from: at, stands: [0, 0, 0] as const, word }), way: Way = { id: 'x', name: 'A thing', text: 'Bring it', late: 'Too late', back: 'Back with it', secs: 60, levels: [1, 4], take: end('here', 'Take'), give: end('there', 'Give'), ends: 'End' };
  const game = { scene: new Scene(), hero: r.hero, fight: r.fight, extras: new Set(), light: {}, sound() {} } as unknown as Game;
  const base = { place, game, visit, fight: r.fight, input: {}, clock: visit.city.clock, mmo, haul, ground: { name: place, ways: [{ id: 'out', from: { x: 9, y: 0, z: 0 }, name: 'Out', to: place === 'here' ? 'there' : 'here' }] }, soon: () => visit.keep() } as unknown as Base;
  const zone = await Open.begin(base, [{ id: 'errand', begin: (o) => new Runs(o, [way]) }]), go = (): void => { for (let i = 0; i < 3; i++) zone.tick(1 / 60); };
  const press = (): string | undefined => { go(); const use = zone.playing.use?.(); use?.press(); go(); return use?.word; }; go(); return { visit, mmo, press, go, word: () => { go(); return zone.playing.use?.()?.word; } };
}
describe('an errand between two places', () => {
  it('is taken here, given there and paid here, and keeps where it is when he goes from one to the other', async () => {
    const s = shelf(), one = await open(s, 'here'); expect(one.mmo.marks[0]).toMatchObject({ kind: 'giver', quest: 'new' }); expect(one.press()).toBe('Take'); expect(one.word()).toBeUndefined();
    expect(one.mmo.tasks[0].lines[0].text).toBe('Bring it: 1:00'); expect(one.mmo.marks[0].at.x).toBe(9); one.visit.keep();
    const two = await open(s, 'there'); expect(two.press()).toBe('Give'); expect(two.mmo.tasks[0].lines[0].text).toBe('Back with it'); expect(two.word()).toBeUndefined(); two.visit.keep();
    const three = await open(s, 'here'), { person } = three.visit.earner, coins = person.coins, pays = three.mmo.tasks[0].pays!; expect(three.press()).toBe('End'); expect(person.coins - coins).toBe(pays.coins); expect(three.mmo.tasks).toEqual([]); expect(three.word()).toBeUndefined();
    three.visit.city.clock.tick(AGAIN); expect(three.word()).toBe('Take');
  });
  it('leads him from the moment he takes it, and then back to what he followed before', async () => {
    const s = shelf(), one = await open(s, 'here'), main = { id: 'm1', name: 'Main', kind: 'main' as const, state: 'running' as const, lines: [], at: { x: 890, y: 0, z: 0 } }; one.mmo.log('test', [main]); one.go(); expect(followed(one.mmo)?.id).toBe('m1');
    one.press(); expect(followed(one.mmo)?.id).toBe('x'); one.visit.keep(); const two = await open(s, 'there'); two.mmo.log('test', [main]); two.go(); expect(followed(two.mmo)?.id, 'opened anew on the way').toBe('x');
    two.press(); two.visit.keep(); const three = await open(s, 'here'); three.mmo.log('test', [main]); three.go(); expect(followed(three.mmo)?.id).toBe('x'); three.press(); expect(followed(three.mmo)?.id).toBe('m1');
  });
  it('pays half when he comes too late', async () => {
    const s = shelf(), one = await open(s, 'here'), full = (one.press(), one.mmo.tasks[0].pays!.coins!); one.visit.keep(); const two = await open(s, 'there'); two.visit.city.clock.tick(61); two.go(); expect(two.mmo.tasks[0].lines[0].text).toBe('Too late'); two.press(); two.visit.keep();
    const three = await open(s, 'here'), { person } = three.visit.earner, was = person.coins; three.press(); expect(person.coins - was).toBe(Math.round(full / 2));
  });
});
