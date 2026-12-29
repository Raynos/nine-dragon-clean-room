// The quest book crosses the entire city. Only a nearby street brings in geometry.
// A caller can pass the same noon/after-hours, activity and receipt state to several
// different buildings without keeping either district resident.
import type { Group } from 'three/webgpu';
import type { Vec } from '../../core/hook';
import type { Shape } from '../../look/parts/shape';
import { stands } from '../city/now';
import { Props } from '../stories/props';
import type { Zone } from '../open';
import { atHand } from './hands';
import type { Life } from './work';

export type Show = (street: Scenery) => void;
type Draw = (s: Shape) => void;
type Change = (g: Group, time: number, hour: number) => boolean | void;
export class Scenery {
  private readonly props: Props;
  private readonly cleanups: (() => void)[] = [];
  private readonly updates: ((now: number, hour: number) => void)[] = [];
  private readonly items: { group: Group; at: Vec; district: string; update?: Change; range: number }[] = [];
  constructor(readonly o: Zone, readonly life: Life) { this.props = new Props(o.game); }

  add(district: string, at: Vec, draw: Draw, options: { face?: number; range?: number; change?: Change } = {}): Group {
    const group = this.props.add(draw, at, (options.face ?? 0) * Math.PI / 180);
    this.items.push({ group, at, district, update: options.change, range: options.range ?? 36 });
    return group;
  }

  /** Street-owned extras retire with these meshes, even after a failed warmup. */
  onEnd(fn: () => void): void { this.cleanups.push(fn); }
  each(fn: (now: number, hour: number) => void): void { this.updates.push(fn); }
  hand(id: string) { return atHand(this.o.visit, id); }
  ready(): Promise<void> { this.draw(); return this.props.readies(); }
  draw(): void {
    const { o } = this, time = o.visit.city.clock.now, hour = o.visit.hour;
    for (const update of this.updates) update(time, hour);
    for (const { group, at, district, update, range } of this.items) {
      group.visible = o.near(at, range) && stands(district) && update?.(group, time, hour) !== false;
    }
  }
  end(): void {
    this.updates.length = 0;
    for (const leave of this.cleanups.splice(0)) leave();
    this.props.stop();
  }
}
