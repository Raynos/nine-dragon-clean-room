// Somebody who shows one answer by himself, with a stick and buttons as anybody has: for the films, and to try the page (?show=…).
import { Bot, Hand } from '../../src/combat/bot';
import type { Fight } from '../../src/combat/fight';
import type { FightControls } from '../../src/combat/fighter';
import type { Action } from '../../src/core/input';
import { into, out, route } from '../../src/enter/folk';
import type { House } from '../../src/enter/house';
import type { Flat } from '../../src/enter/homes';
import { M } from '../../src/metrics';
import type { Hands } from '../../src/play/ask';
import { plotOf } from '../../tests/enter/lane';

/** in the room's metres: to there along its way; press the button that says so; wait; fight until nobody stands; out again */
export type Step = { to: Flat } | { press: string } | { wait: number } | { fight: true } | { leave: true } | { until: string };
export interface Showing { home: string; hour: number; /** his level, where it comes to blows */ level?: number; /** a lens of the film's own, in the room's metres: the washing hangs before the other one */ lens?: { eye: readonly [number, number, number]; at: readonly [number, number, number] }; steps: readonly Step[] }
export const SHOWS: Readonly<Record<string, Showing>> = {
  out: { home: 'umbrella mender', hour: 20.7, steps: [{ to: [2.5, 2.35] }, { to: [1.75, 2.35] }, { wait: 9.6 }, { leave: true }, { wait: 3 }] },
  tea: { home: 'dentist', hour: 20.7, steps: [{ to: [2.75, 3.6] }, { wait: 1.6 }, { to: [2.8, 1.9] }, { press: 'Sit' }, { press: 'Drink' }, { wait: 5 }, { leave: true }, { wait: 0.4 }] },
  hide: { home: 'radio girl', hour: 20.7, lens: { eye: [0.42, 1.95, 3.72], at: [1.85, 0.85, 1.7] }, steps: [{ to: [1.72, 1.65] }, { wait: 11 }] },
  fight: { home: 'mah-jong den', hour: 20.7, level: 7, lens: { eye: [5.6, 2.2, 5.55], at: [2.7, 0.75, 2.5] }, steps: [{ to: [4.55, 1.7] }, { wait: 2.2 }, { fight: true }, { wait: 3 }, { to: [3.4, 4.3] }, { wait: 1 }] },
  theft: { home: 'noodle shop', hour: 20.7, steps: [{ to: [1.36, 4.4] }, { wait: 1.8 }, { to: [1.36, 2.65] }, { press: 'Take' }, { wait: 3 }, { leave: true }, { wait: 5 }] },
};
export class Pilot {
  private readonly own = new Hand(); private readonly bot: Bot; private i = 0; private t = 0; private path: Flat[] | null = null; private fights = false; private down = 0;
  constructor(readonly show: Showing, private readonly house: House, private readonly fight: Fight, private readonly look: { yaw: number; pitch: number }) { this.bot = new Bot(fight, undefined, 3); }
  get done(): boolean { return this.i >= this.show.steps.length; }
  get hand(): FightControls { return this.fights ? this.bot.hand : this.own; }
  get eyes(): { yaw: number; pitch: number } { return this.fights ? this.bot.look : this.look; }
  get hands(): Hands { return { held: (b) => this.own.isHeld(b as Action), hit: (b, early) => this.own.consume(b as Action, early) }; }
  think(): void {
    const o = this.own, step = this.show.steps[this.i], frame = plotOf(this.show.home).frame, at = into(frame, this.fight.hero.pos); o.now += M.tick; this.t += M.tick; o.move.x = o.move.y = 0; this.fights = false; if (!step) return;
    const next = (): void => { this.i++; this.t = 0; this.path = null; o.release('interact'); };
    if ('wait' in step) { if (this.t > step.wait) next(); return; }
    if ('until' in step) { if (this.house.mood === step.until || this.t > 20) next(); return; }
    if ('fight' in step) { this.fights = this.fight.fighting; if (this.fights) this.bot.think(); else if (this.t > 1) next(); return; }
    if ('press' in step) { const a = this.house.asking; if (a?.ask.say === step.press) { this.down = 0; if (!o.isHeld('interact')) o.press('interact'); } else if (o.isHeld('interact')) next(); else if ((this.down += M.tick) > 6) next(); return; }
    this.path ??= 'leave' in step ? [...route(this.house.home.way, at, this.house.home.way[0]), into(frame, this.house.door)] : this.inside(at) ? route(this.house.home.way, at, step.to) : [this.house.home.way[0], ...route(this.house.home.way, this.house.home.way[0], step.to)];
    const to = this.path[0]; if (!to) { next(); return; } const w = out(frame, to[0], to[1]), p = this.fight.hero.pos, dx = w.x - p.x, dz = w.z - p.z, d = Math.hypot(dx, dz);
    if (d < 0.14) { this.path.shift(); return; } const k = this.house.seat ? 0.7 : 0.4, x = dx / d * k, z = dz / d * k, s = Math.sin(this.look.yaw), c = Math.cos(this.look.yaw); o.move.x = c * x - s * z; o.move.y = -s * x - c * z;
  }
  private inside([x, z]: Flat): boolean { const q = plotOf(this.show.home); return x > 0 && z > 0 && x < q.wide && z < q.deep; }
}
