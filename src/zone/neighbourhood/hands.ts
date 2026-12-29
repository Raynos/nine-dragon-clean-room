// Small hand tools use ordinary movement and use. No tap rate, countdown loss, modal
// screen, or custom binding. The prop and the spoken description use the same position.
import type { Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { M } from '../../metrics';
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
  /** A real dial or rope. The hand takes a short grip at arm's length.
   * The street draws the connection to the facing point. */
  face?: Vec;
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
    const point = tool.face;
    let age = 0, ended = false;
    const retire = () => {
      ended = true;
      if (live.get(o.visit) === hand) live.delete(o.visit);
      return 'done' as const;
    };
    const lost = () => {
      const h = o.game.hero;
      return !!o.film || !!o.fight?.fighting || (!!h && (!h.grounded || !!h.how)) || !o.near(at, 2.65);
    };
    return {
      hands: 'none', use: () => null,
      body: point ? () => {
        if (ended || live.get(o.visit) !== hand || lost()) return null;
        const { pos, facing: from } = o.game.hero;
        const heading = Math.atan2(point.x-pos.x, point.z-pos.z);
        const gap = Math.atan2(Math.sin(heading-from), Math.cos(heading-from));
        const f = Math.min(1, age / .28), facing = from + gap*f*(2-f);
        const x = Math.sin(facing), z = Math.cos(facing);
        const side = -.16 + (tool.kind === 'dial' ? (hand.fraction-.5)*.31 : 0);
        const pull = tool.kind === 'bell' ? hand.fraction : 0, reach = .36-.09*pull;
        const right = { x: pos.x + x*reach + z*side, z: pos.z + z*reach - x*side,
          y: pos.y + 1.19 - pull*.28, curl: .86 };
        return { pos:{...pos,y:pos.y-M.bodySkin}, facing, grounded:true, mode:'move',
          vel:{x:0,y:0,z:0}, armed:false, lookAt:point, contact:{right,weight:f,steady:.91,bow:.052} };
      } : undefined,
      get prompt() {
        return { press: hand.aligned || tool.kind === 'bell' ? 'interact' as const : 'walk' as const, text: hand.hint };
      },
      tick(dt) {
        if (point && (ended || age>0 && live.get(o.visit)!==hand || lost())) return retire();
        age+=dt;
        live.set(o.visit, hand);
        hand.time += dt;
        const held = input.isHeld('interact'), press = input.consume('interact');
        if (!held && hand.time >= .18) hand.ready = true;
        if (hand.time < .18) return 'on';
        if (input.move.y < -.68 || (point && input.move.y > .68) || !o.near(at, 2.65)) return point ? retire() : 'done';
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
          if (hand.aligned) { hand.done = true; return point ? retire() : 'done'; }
          if (press) o.game.sound('hit_metal', at);
        }
        return 'on';
      },
      stop() {
        retire();
        if (point && live.has(o.visit)) return;
        input.letGo(); input.consume('interact', 9);
      },
    };
  }
}
