// He sets off from the map of the city. The open map holds the game, and the dark over a journey lifts only after the game's next step
// (covered, in pages/one/page.ts): with the map still open he stood in the dark until he shut it himself.
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { BigMap } from '../../src/mmo/hud/bigmap';
import { Mmo, type City } from '../../src/mmo/state';

class El extends EventTarget {
  children: El[] = []; className = ''; textContent = ''; disabled = false; type = ''; style = {}; private readonly on = new Set<string>();
  constructor(readonly tag: string) { super(); }
  classList = { add: (c: string) => void this.on.add(c), toggle: (c: string, is: boolean) => void (is ? this.on.add(c) : this.on.delete(c)) };
  append(...kids: (El | string)[]): void { for (const k of kids) if (typeof k === 'string') this.textContent += k; else this.children.push(k); }
  replaceChildren(...kids: El[]): void { this.children = []; this.append(...kids); }
  setAttribute(): void {} removeAttribute(): void {} getContext(): null { return null; }
  all(tag: string): El[] { return this.children.flatMap((c) => [...(c.tag === tag ? [c] : []), ...c.all(tag)]); }
}
beforeEach(() => { vi.stubGlobal('document', { createElement: (tag: string) => new El(tag) }); vi.stubGlobal('requestAnimationFrame', () => 0); vi.stubGlobal('addEventListener', () => {}); });
afterEach(() => vi.unstubAllGlobals());

it('shuts before he sets off, so that the game goes on and the dark over his journey lifts by itself', async () => {
  let held = false, steps = 0, dark = false, over: Promise<void> | null = null; const seen: string[] = [], mmo = new Mmo(), beat = setInterval(() => { if (!held) steps++; }, 1);
  // (as the page's own cover: dark, the way, one step of the game, light)
  const covered = async (): Promise<void> => { dark = true; const was = steps; while (steps === was) await new Promise((r) => setTimeout(r, 1)); dark = false; };
  mmo.city = { open: ['dragon-gate'], done: () => false, him: { x: 0, z: 0, floor: 1, facing: 0, district: 'dragon-gate' }, goal: null, not: null,
    stops: [{ id: 'there', name: 'There', district: 'dragon-gate', at: { x: 0, z: 0 } }], go: (id) => { seen.push(`${id}, ${held ? 'the map still open' : 'the map shut'}`); over = covered(); } } satisfies City;
  try {
    const map = new BigMap(mmo, 'm1', (on) => { held = on; }), root = map.root as unknown as El; map.turn(); map.wide(true); expect(held).toBe(true);
    const button = root.all('button').find((b) => b.textContent.endsWith(': There'))!; expect(button).toBeDefined(); button.dispatchEvent(new Event('click'));
    expect(seen).toEqual(['there, the map shut']); expect(map.on).toBe(false);
    await vi.waitFor(() => expect(dark).toBe(false), 2000); await over;
  } finally { clearInterval(beat); }
}, 10000);

it('names the boss of a district on its card, from the moment he knows of him', () => {
  const mmo = new Mmo(); mmo.city = { open: ['dragon-gate'], done: () => false, him: { x: 0, z: 0, floor: 1, facing: 0, district: 'dragon-gate' }, goal: null, not: null, stops: [] } satisfies City;
  const map = new BigMap(mmo, 'm1', () => {}), says = (): string[] => (map.root as unknown as El).all('p').map((p) => p.textContent).filter((t) => t.startsWith('Boss')); map.turn(); map.wide(true); expect(says()).toEqual([]);
  const told = (more: object): string[] => { mmo.pin('bosses', [{ id: 'b', kind: 'boss', at: { x: 0, y: 250, z: 0 }, name: 'Someone', level: 5, over: null, district: 'dragon-gate', ...more }]); map.wide(false); map.wide(true); return says(); };
  expect(told({})).toEqual(['Boss: Someone, level 5']); expect(told({ pale: true })).toEqual(['Boss: Someone, level 5, still too strong for you']); expect(told({ done: true })).toEqual(['Boss: Someone, beaten']); expect(told({ district: 'red-door' })).toEqual([]);
});

it('opens at a travel stop where the main quest goes on now, with the stop nearest to it first, and not where the mission began', () => {
  const stop = (id: string, district: string, x: number, here = false) => ({ id, name: id, district, at: { x, z: 0 }, ...(here ? { here } : {}) }), mmo = new Mmo();
  const city = (here: boolean): City => ({ open: ['station-road', 'night-market', 'red-door'], done: () => false, him: { x: 0, z: 0, floor: 1, facing: 0, district: 'station-road' }, goal: { district: 'station-road', name: 'The Rent' }, find: (at) => (at.y < 240 ? 'night-market' : null), go: () => {}, not: here ? null : 'Walk to a travel stop first', stops: [stop('own', 'station-road', 0, here), stop('far', 'night-market', 90), stop('near', 'night-market', 12)] });
  const map = new BigMap(mmo, 'm2', () => {}), el = map.root as unknown as El, opens = (here: boolean, y: number): { goal: string[]; stops: string[] } => { mmo.city = city(here); map.draw(0, {} as Parameters<BigMap['draw']>[1], { x: 10, y, z: 0 }); map.turn(); map.wide(true); const is = { goal: el.all('p').map((p) => p.textContent).filter((t) => t.startsWith('Main quest')), stops: el.all('button').map((b) => b.textContent).filter((t) => t.startsWith('Travel')) }; map.shut(); return is; };
  expect(opens(true, 226)).toEqual({ goal: ['Main quest: The Rent'], stops: ['Travel: near', 'Travel: far'] });
  expect(opens(false, 226).goal, 'away from a stop: at the district he is in, and the quest is not there').toEqual([]);
  expect(opens(true, 285).goal, 'nobody knows that spot: where the mission began').toEqual(['Main quest: The Rent']);
});

it('opens where the side story goes on that he follows, before the main quest, and says that the stop nearest to it comes first', () => {
  const stop = (id: string, district: string, x: number, here = false) => ({ id, name: id, district, at: { x, z: 0 }, ...(here ? { here } : {}) }), mmo = new Mmo(), map = new BigMap(mmo, 'm1', () => {}), el = map.root as unknown as El;
  mmo.city = { open: ['station-road', 'night-market', 'riverside'], done: () => false, him: { x: 0, z: 0, floor: 1, facing: 0, district: 'station-road' }, goal: { district: 'station-road', name: 'One Hand' }, find: (at) => (at.y < 100 ? 'riverside' : 'night-market'), go: () => {}, not: null, stops: [stop('own', 'station-road', 0, true), stop('boats', 'riverside', 90), stop('steps', 'riverside', -80), stop('quay', 'riverside', 40)] };
  const opens = (): string[] => { map.draw(0, {} as Parameters<BigMap['draw']>[1], null); map.turn(); map.wide(true); const is = [...el.all('p').map((p) => p.textContent).filter((t) => t.startsWith('Nearest')), ...el.all('button').map((b) => b.textContent).filter((t) => t.startsWith('Travel: '))]; map.wide(false); map.turn(); return is; };
  mmo.log('t', [{ id: 'the-wall', name: 'The Wall', kind: 'side', state: 'new', at: { x: 50, y: 64, z: 0 }, lines: [] }]); expect(opens(), 'nothing followed: as ever').toEqual([]);
  mmo.followed = 'the-wall'; expect(opens()).toEqual(['Nearest to The Wall first', 'Travel: quay', 'Travel: boats', 'Travel: steps']);
});

it('opens as the map of the whole city at a travel stop, for there he can go, and as the map of his street everywhere else', () => {
  const mmo = new Mmo(), map = new BigMap(mmo, 'm2', () => {}), opens = (here: boolean, not: string | null): boolean => {
    mmo.city = { open: ['dragon-gate'], done: () => false, him: { x: 0, z: 0, floor: 1, facing: 0, district: 'dragon-gate' }, goal: null, go: () => {}, not, stops: [{ id: 'a', name: 'A', district: 'dragon-gate', at: { x: 0, z: 0 }, ...(here ? { here } : {}) }] } satisfies City;
    map.turn(); const is = map.whole; map.turn(); return is;
  };
  expect(opens(true, null)).toBe(true); expect(opens(false, null)).toBe(false); expect(opens(true, 'Not while they are after you')).toBe(false);
});
