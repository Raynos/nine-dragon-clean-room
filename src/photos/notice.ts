// A real exposure leaves a brief reaction after the shutter has closed.
// Watch the finder for longer and some people sit for a picture.
import type { PerspectiveCamera } from 'three/webgpu';
import type { Fight } from '../combat/fight';
import { G_PLATFORM, G_SHELL, G_WORLD } from '../core/physics';
import { hash2 } from '../core/rng';
import type { Live } from '../crowd/view';
import { Sitter } from './sitter';

const frames = new WeakMap<Fight, Frame>();
const SOLID = G_WORLD | G_PLATFORM | G_SHELL;

class Frame {
  private readonly people = new WeakMap<Live, Sitter>();
  private readonly matrix = new Float64Array(16);
  private readonly projection = new Float64Array(16);
  private raised = -Infinity;
  private pressed = -Infinity;
  until = -Infinity;
  constructor(private readonly fight: Fight) {}

  expose(camera: PerspectiveCamera, optIn: boolean, clicked: boolean): void {
    const t = this.fight.time;
    this.matrix.set(camera.matrixWorld.elements);
    this.projection.set(camera.projectionMatrix.elements);
    if (optIn) this.raised = t;
    if (clicked) this.pressed = t;
    this.until = Math.max(this.raised + .22, this.pressed + 1.66);
  }

  guests(people: readonly Live[], speaker?: string): void {
    // A thief, an arriving glider and anyone already speaking take priority.
    for (const a of people) if (!a.look && !a.expression && speaker !== a.who.id) this.react(a);
  }

  react(a: Live): void {
    if (a.far > 9 || a.stare || a.act || a.gaze || a.doing === 'run' || a.doing === 'hide') return;
    const t = this.fight.time, raised = t - this.raised < .22, click = t - this.pressed;
    let sitter = this.people.get(a);
    if (!raised && click > .14 && !sitter) return;
    const m = this.matrix, p = this.projection;
    const x = a.pos.x - m[12]!, z = a.pos.z - m[14]!;
    const seated = a.doing === 'sit', small = a.who.kind === 'child';
    const y = a.pos.y + (seated ? 1.13 : small ? 1.06 : 1.56) * (a.tall ?? 1) - m[13]!;
    const d = -(x * m[8]! + y * m[9]! + z * m[10]!);
    if (d < .33 || d > 10) return;
    const u = (x * m[0]! + y * m[1]! + z * m[2]!) * p[0]! / d - p[8]!;
    const v = (x * m[4]! + y * m[5]! + z * m[6]!) * p[5]! / d - p[9]!;
    const edge = Math.max(Math.abs(u), Math.abs(v));
    if (edge > (sitter ? .97 : .82)) return;
    const reach = Math.hypot(x, y, z), seeing = Math.sin(a.facing) * -x - Math.cos(a.facing) * z;
    if (reach > (raised ? Math.min(10, 3.9 + p[5]! * 2.24) : 4.8) || seeing < .24 * reach) return;
    const habit = a.who.seed;
    if (!sitter || t - sitter.seen > .38) {
      if (!raised && click > .14) return;
      sitter = new Sitter(t, habit, edge, raised, small);
      this.people.set(a, sitter);
    }
    // The camera may be inside a shop or on another landing. Never get
    // a nod through a wall. Spread the rays out across the frames.
    if (sitter.poll <= t || (click < .14 && sitter.heard !== this.pressed)) {
      sitter.poll = t + .085 + .067 * hash2(habit, 567);
      sitter.clear = !this.fight.phys.cast(m[12]!, m[13]!, m[14]!, x / reach, y / reach, z / reach, reach - .085, SOLID);
    }
    if (sitter.clear) sitter.sit(a, t, m, this.pressed);
  }
}

/** Call after placing the render camera. Nothing persists into another fight. */
export function notice(fight: Fight, camera: PerspectiveCamera, optIn: boolean, clicked: boolean): void {
  if (!optIn && !clicked) return;
  let frame = frames.get(fight);
  if (!frame) frames.set(fight, frame = new Frame(fight));
  frame.expose(camera, optIn, clicked);
}

export function inFrame(fight: Fight): Frame | undefined {
  const frame = frames.get(fight);
  if (frame && frame.until < fight.time) { frames.delete(fight); return; }
  return frame;
}
