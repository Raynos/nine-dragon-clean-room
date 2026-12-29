import { Scene } from 'three/webgpu';
import { expect, it, vi } from 'vitest';
import { houses } from '../../src/districts/linen-walk/rooms';
import { zone } from '../../src/districts/linen-walk/zone';
import { Mmo } from '../../src/mmo/state';
import type { Offer, Zone } from '../../src/zone/open';
import openRooms from '../../src/zone/open/open-rooms';
import roomReturns from '../../src/zone/open/room-returns';
import taken from '../../src/zone/parts/rooms';
import { STILL, type Round, type plays } from '../../src/zone/rooms/hands';
import { holds, placeIn } from '../../src/zone/rooms/card';
import { activities, type Address } from '../../src/zone/rooms/street/actions';
import { SaveShelf } from './saves/shelf';

const rooms: readonly Address[] = zone.inside!;
const secrets = rooms.filter(q => q.delivered);
const dt = 1 / 60;

it('gives all 46 occupied addresses a distinct real activity at their own furniture', () => {
  expect(rooms.length).toBe(46);
  expect(secrets).toHaveLength(12);
  expect(new Set(rooms.map(q => q.id)).size).toBe(46);
  expect(new Set(rooms.flatMap(q => q.card ? [q.card.only] : [])).size).toBe(39);
  expect(() => activities(houses(), {})).toThrow(/No activity inside/);
  for (const q of rooms) {
    if (!q.card) continue;
    expect(q.card.street, q.id).toBe(true);
    for (const d of q.card.does) {
      expect(holds(q.card, placeIn(q.card, ...d.at)), q.id).toBe(true);
      expect(placeIn(q.card, ...d.at), q.id).toEqual(q.at);
      if (d.hands) {
        expect(d.coins).toBe(1);
        expect(holds(q.card, placeIn(q.card, d.hands.at[0], d.hands.at[2], d.hands.at[1]))).toBe(true);
      } else expect(d.coins).toBeUndefined();
    }
  }
});

function play(shelf: SaveShelf, address: Address, phone: boolean, finish = true) {
  const visit = shelf.visit(), scene = new Scene();
  const saved = visit.file.hero.get(taken), at = address.at, before = visit.earner.person.coins;
  const notes: string[] = [], offers: Offer[] = [], now = { ...STILL };
  const what = address.card?.does[0]?.hands?.what, begins = what?.begins;
  let round: Round | undefined, near = true, currency = 0;
  // Read the real round to drive the same controls as a human player.
  const reader = what && begins ? vi.spyOn(what, 'begins').mockImplementation(r => round = begins(r)) : undefined;
  const o = {
    place: zone.id, visit, ground: { ...zone, inside: [address] }, clock: { day: () => 4 },
    mmo: { note: ({ text }: { text: string }) => notes.push(text) }, near: () => near,
    game: { scene, camera: { aspect: phone ? .46 : 1.6 }, hero: { pos: { ...at } }, sound() {} },
    input: { get move() { return now; }, isHeld: () => now.held, consume: () => now.press, device: phone ? 'touch' : 'desktop' },
    haul: { gives: ({ coins }: { coins: number }) => currency += coins },
    plays(p: ReturnType<typeof plays>) {
      expect(round).toBeDefined();
      let ended = false;
      if (finish) for (let i = 0; i < 70 / dt; i++) {
        Object.assign(now, STILL, p.prompt?.press === 'walk' && i * dt > 9 ? {} : round!.wise());
        if (p.tick(dt) === 'done') { ended = true; break; }
      }
      else p.skip?.();
      p.stop?.();
      expect(ended).toBe(finish);
      return true;
    },
    offers: (rows: Offer[]) => offers.splice(0, offers.length, ...rows), soon() {},
  } as unknown as Zone;
  const run = openRooms.begin(o)!, returns = roomReturns.begin(o);
  try {
    expect(offers.map(q => q.word)).toEqual([address.word]);
    const key = address.delivered?.key;
    if (key) expect(!!scene.getObjectByName(key)).toBe(saved.took.includes(key));
    offers[0]!.press();
    if (key) {
      returns!.draw();
      const item = scene.getObjectByName(key);
      if (finish) {
        expect(item?.visible).toBe(true);
        expect(item?.position.toArray()).toEqual(Object.values(address.delivered!.at));
        near = false; returns!.draw(); expect(item?.visible).toBe(false);
        near = true; returns!.draw(); expect(item?.visible).toBe(true);
      } else expect(item).toBeUndefined();
    } else {
      offers[0]!.press();
      expect(notes.slice(-2)).toEqual(address.card!.does[0]!.says);
    }
    expect(visit.earner.person.coins - before).toBe(currency);
    expect(visit.keep()).toBe('kept');
  } finally {
    reader?.mockRestore();
    run.end?.(); returns?.end?.();
    expect(scene.children).toHaveLength(0);
  }
  return { currency };
}

it('opens all seven food counters at the actual server and charges a single price per order', () => {
  const food = rooms.filter(q => !q.card);
  expect(food.length).toBe(7);
  for (const q of food) {
    const shelf = new SaveShelf('square'), visit = shelf.visit(), mmo = new Mmo();
    const cam = { yaw: Math.atan2(q.at.x - q.by.x, q.at.z - q.by.z), cut() {} };
    const game = { hero: { pos: { ...q.at } }, cam };
    let offers: Offer[] = [];
    const run = openRooms.begin({
      game, visit, mmo, ground: { ...zone, inside: [q] }, offers: (rows: Offer[]) => offers = rows, soon() {},
    } as unknown as Zone)!;
    try {
      run.tick!(dt);
      offers.find(r => r.id === q.id)!.press();
      const menu = mmo.shop!, first = menu.stock[0]!, coins = visit.earner.person.coins;
      expect(menu.buy(first.id), q.id).toBe(true);
      expect(menu.buy(first.id), q.id).toBe(false);
      expect(visit.keep()).toBe('kept');
      expect(shelf.visit().earner.person.coins).toBe(coins - first.price);
    } finally { run.end!(); }
  }
});

it('delivers the second half of every local conversation without paying for it', () => {
  for (const q of rooms.filter(q => q.card && !q.delivered))
    expect(play(new SaveShelf(), q, false).currency).toBe(0);
});

it('leaves no bundle after quitting and serves each puzzle once across a cold old save and a phone return', () => {
  const shelf = new SaveShelf('square'), old = shelf.visit();
  const previous = ['west-market/crickets.listen', ...Array.from({ length: 1200 }, (_, i) => 'old/home-' + i + '.last')];
  old.file.hero.get(taken).took.push(...previous);
  expect(old.keep()).toBe('kept');
  const starting = old.earner.person.coins;
  for (const q of secrets) {
    expect(play(shelf, q, true, false).currency).toBe(0);
    expect(play(shelf, q, false).currency).toBe(1);
    expect(play(shelf, q, true).currency).toBe(0);
  }
  const reloaded = shelf.copy().visit();
  expect(reloaded.earner.person.coins).toBe(starting + 12);
  expect(reloaded.file.hero.get(taken).took).toEqual([...previous, ...secrets.map(q => q.delivered!.key)]);
}, 60_000);
