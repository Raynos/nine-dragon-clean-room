// Small hand tools use ordinary movement and use. No tap rate, countdown loss, modal
// screen, or custom binding. The prop and the spoken description use the same position.
import type { Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import type { Zone } from '../open';
import type { Visit } from '../visit';

export interface Tool {
  /** The player moves a dial. A bell instead travels along the whole scale on its own. */
  kind: 'dial' | 'bell';
  stops: readonly string[];
  aim: number;
  do: string;
  /** Time per stop, seconds. */
  pace?: number;
  start?: number;
}

const live = new WeakMap<Visit, Instrument>();
export function atHand(visit: Visit, name: string): Instrument | undefined {
  const hand = live.get(visit);
  return hand?.id === name ? hand : undefined;
}

export class Instrument {
  value: number;
  private time = 0;
  private latched = false;
  private last = 0;
  private ready = false;
  done = false;

  constructor(readonly id: string, readonly tool: Tool) {
    this.value = this.last = tool.start ?? 0;
  }

  get tick(): number { return Math.round(this.value); }
  get fraction(): number { return this.value / (this.tool.stops.length - 1); }
  get aligned(): boolean { return this.tick === this.tool.aim; }
  get hint(): string {
    const { tool } = this;
    if (this.aligned) return tool.do + ' · ' + tool.stops[this.tick];
    if (tool.kind === 'bell') return 'Hold for ' + tool.stops[tool.aim] + ' · pull back to leave';
    return (this.tick < tool.aim ? 'Right' : 'Left') + ' to ' + tool.stops[tool.aim] +
      ' · now ' + tool.stops[this.tick] + ' · back to leave';
  }

  use(o: Zone, at: Vec): Playing {
    const tool = this.tool, top = tool.stops.length - 1, input = o.input, hand = this;
    return {
      hands: 'none', use: () => null,
      get prompt() {
        return { press: hand.aligned || tool.kind === 'bell' ? 'interact' as const : 'walk' as const, text: hand.hint };
      },
      tick(dt) {
        live.set(o.visit, hand);
        hand.time += dt;
        const held = input.isHeld('interact'), press = input.consume('interact');
        if (!held && hand.time >= .18) hand.ready = true;
        if (hand.time < .18) return 'on';
        if (input.move.y < -.68 || !o.near(at, 2.65)) return 'done';
        if (tool.kind === 'dial') {
          // One tap advances exactly one notch. A steady press repeats slowly and stops
          // at the requested setting, so a thumb can come off the stick to confirm it.
          const dir = Math.abs(input.move.x) > .38 ? Math.sign(input.move.x) : 0;
          if (!dir) { hand.latched = false; hand.time = .18; }
          else if (!hand.latched || (hand.time >= .18 + (tool.pace ?? .36) && !hand.aligned)) {
            hand.value = Math.max(0, Math.min(top, hand.value + dir));
            hand.latched = true;
            hand.time = .18;
          }
        } else {
          const n = (hand.time - .18) / (tool.pace ?? .95);
          hand.value = top - Math.abs(top - n % (top * 2));
        }
        if (hand.tick !== hand.last) {
          o.game.sound(hand.aligned ? 'lever' : 'table_tap', at);
          hand.last = hand.tick;
        }
        if (hand.ready && (press || held && tool.kind === 'bell')) {
          if (hand.aligned) { hand.done = true; return 'done'; }
          if (press) o.game.sound('hit_metal', at);
        }
        return 'on';
      },
      stop() {
        if (live.get(o.visit) === hand) live.delete(o.visit);
        input.letGo(); input.consume('interact', 9);
      },
    };
  }
}
