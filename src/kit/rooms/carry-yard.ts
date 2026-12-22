// K7, the yard: anybody here can be picked up, and there is something to try each weight on. Then all four to the green floor.
import type { Solid } from '../../core/place';
import type { Page } from '../../page/engine';
import type { Built } from '../../page/ground';
import type { Carrier, Person } from '../carry';
import { KitPad, type Buttons } from '../pad';
import { LadenBody } from '../people';
import type { Game, Room } from '../room';
import { Waiters, type Waiting } from '../waiting';

const block = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, tone: Solid['tone'] = 'wall'): Solid => ({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2, tone });
export const PEOPLE: Record<string, Person> = {
  granny: { id: 'granny', kilos: 48, how: 'back' }, peng: { id: 'peng', kilos: 61, how: 'front' },
  lok: { id: 'lok', kilos: 27, how: 'arm' }, sister: { id: 'sister', kilos: 18, how: 'arm' }, laundry: { id: 'laundry', kilos: 31, how: 'arm' },
};
const HOME = { x: 0, y: 0, z: -15 };

function built(): Built {
  const solids: Solid[] = [block(-22, 22, -1, 0, -22, 14, 'floor'), block(-22, 22, 0, 4, -23, -22)];
  // steps, a deck to jump on to and off, two gaps and marked holds: each load does something else with them
  for (let i = 0; i < 9; i++) solids.push(block(-16, -12, 0, 0.33 * (i + 1), -2 - i * 0.42, -1.58 - i * 0.42 + 0.02, 'floor'));
  solids.push(block(-16, -8, 0, 2.97, -10, -5.78, 'floor'), block(-4.8, -1.8, 0, 2.97, -10, -6, 'floor'));
  for (const [i, h] of [0.6, 1.1, 1.6, 2.1].entries()) solids.push(block(8 + i * 2.6, 10.2 + i * 2.6, 0, h, -7, -4, 'floor'));
  solids.push(block(12, 17, 0, 9, -14, -11));
  return {
    geo: { solids, anchors: [{ id: 'h', x: 5, y: 8, z: -11.8, land: { x: 14, y: 9, z: -12.5 } }] as never, updrafts: [], labels: [
      { text: '0.6   1.1   1.6   2.1 m', x: 13, y: 2.9, z: -3.9 }, { text: 'Set them down here', x: HOME.x, y: 2.6, z: HOME.z - 2.4 }], spawn: { x: 0, y: 0, z: 9 } },
    catches: { holds: [{ id: 'up', x: 14.5, z: -11, nx: 0, nz: 1, half: 2, y0: 0, y1: 9 }] },
    stations: [{ id: 'yard', name: 'The yard', at: { x: 0, y: 0, z: 9 }, facing: Math.PI }],
  };
}

class Yard implements Game {
  readonly said: string[] = [];
  readonly wait: Waiters;
  ended: Game['ended'] = null;
  constructor(readonly hero: Carrier) {
    const at = (id: string, x: number, z: number, as: Waiting['as'] = 'stand'): Waiting => ({ person: PEOPLE[id], at: { x, y: 0, z }, facing: 0, as });
    this.wait = new Waiters([at('granny', -6, 3), at('peng', -2, 3), at('lok', 2, 3), at('sister', 3.4, 3), at('laundry', 7, 3, 'cower')], [{ at: HOME, r: 3 }]);
    hero.onCarry = (e) => { if (e.type === 'winded') this.said.push('Out of breath'); };
  }
  get goal(): string { return `Take everybody to the green floor (${this.wait.safe.length} of 5)`; }
  get offer() { return this.wait.offer(this.hero); }
  tick(c: Buttons): void { this.wait.tick(this.hero, c); if (this.wait.safe.length === 5) this.ended = 'done'; }
}

export const rooms: Room[] = [{
  id: 'carry', row: 'K7', name: 'Carrying: anybody in the yard', keys: '{interact} picks somebody up and sets them down. {dodge} hurries.',
  built, begin: (_p, hero) => new Yard(hero),
  bot: (g, hero) => {
    const pad = new KitPad(), game = g as Yard;
    return { pad, think(look) {
      const left = game.wait.list.filter((w) => !game.wait.safe.includes(w.person.id)), far = (w: Waiting) => Math.hypot(w.at.x - hero.pos.x, w.at.z - hero.pos.z);
      // a second child on the other arm, if there is one
      const next = left.filter((w) => !hero.how || (hero.how === 'arm' && w.person.how === 'arm')).sort((a, b) => far(a) - far(b))[0], full = hero.people.length && !next;
      const to = full || !next ? HOME : next.at;
      const d = pad.to(hero.pos, to.x, to.z, look, 0.95);
      if (d < 1.3) { pad.move.x = pad.move.y = 0; if (!hero.busy && pad.now % 0.5 < 0.02) pad.tap('interact'); }
    } };
  },
  view: (g, hero, page: Page) => {
    const game = g as Yard, body = page.body as LadenBody; void hero;
    page.drawing.sheet(HOME.x, 0.02, HOME.z, 3, 0.02, 3, 0x4a9a70);
    return { draw(dt) { for (const w of game.wait.list) body.stand(w.person.id, w.at, w.facing, dt, w.as === 'cower' ? 'cower' : 'move', { lookAt: { x: page.feet.x, y: page.feet.y + 1.5, z: page.feet.z } }); } };
  },
}];
