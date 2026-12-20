import type { Game } from '../game/game';
import { POCKET } from '../game/shop';
import { vec } from '../ground/city';
import { world } from '../ground/atlas';
import { teaLock, LATCH } from '../places/stack/storeroom';
import type { Offer } from './chapter';

export const CACHES = [
  { id: 'square-bell-tin', at: vec(world([7,6,-24.2])), title: 'The bell keeper’s tin', coins: 7, parts: 3 },
  { id: 'square-parts', at: vec(world([-16.4,-8,-27])), title: 'A diver’s spare coil', coins: 3, parts: 5 },
];
export const VISTA = vec(world([55,12,-51.8]));
export const KEY = vec(world([-72.06,0,-34.63]));
export const STORE = vec(world([-64.9,0,-39.35]));
export const FIND_FLAGS = ['second-latch','green-key','tea-room','kite-view','tea-hint','tea-seen', ...CACHES.map((r) => r.id)];

export class Finds {
  private readonly unlock: () => void;
  constructor(private readonly g: Game) { this.unlock = teaLock(g.fight.phys, g.log.flag('second-latch')); }
  get collected(): number { return CACHES.filter((r) => this.g.log.flag(r.id)).length; }

  offer(add: Offer): void {
    const { g } = this, { log } = g;
    for (const c of CACHES) if (!log.flag(c.id)) add(c.at, 1.8, 'Open · ' + c.title, () => {
      if (log.flag(c.id)) return;
      log.raise(c.id); g.earn(c.coins); g.save.gear.parts += c.parts;
      g.say(`${c.title} · ${c.coins} coins and ${c.parts} parts · Square ${this.collected}/2`, 4.5);
    });
    if (!log.flag('kite-view')) add(VISTA, 2.4, 'Look out over the train stop', () => {
      if (log.flag('kite-view')) return;
      log.raise('kite-view'); g.bark('tenant.vista');
      g.say('View found · The lanterns of Covered Road', 4);
    });
    if (!log.flag('green-key')) add(KEY, 1.5, 'Untie the green cord', () => {
      log.raise('green-key'); g.say('A brass key · Tea stores, behind the goods yard', 5);
      g.bark('seven.spare');
    });
    if (!log.flag('second-latch')) add(LATCH, 2, log.flag('green-key') ? 'Turn the brass key' : 'Try the second latch', () => {
      if (!log.flag('green-key')) {
        if (!log.flag('tea-hint')) g.bark('tenant.advice');
        log.raise('tea-hint'); g.say('Locked · Look behind the signs inside Seven’s tea hatch.', 5);
      } else {
        this.unlock(); log.raise('second-latch'); g.say('Tea stores · Unlocked');
      }
    });
    else if (!log.flag('tea-room')) add(STORE, 2, 'Pour some tea', () => {
      if (log.flag('tea-room')) return;
      log.raise('tea-room');
      g.bark(log.flag('shot') ? 'you.secret' : 'shan.secret');
      g.bark('seven.show'); g.earn(8);
      const p = g.progress.save;
      const room = p.buns < POCKET;
      if (room) p.buns++;
      g.say('The Second Latch · 8 coins' + (room ? ' and a hot bun' : ''), 5);
    });
  }
}
