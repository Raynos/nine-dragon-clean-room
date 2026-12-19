// The lift in the Throat, beside the square. Every day it goes up and down its shaft; in the last scene it comes down past
// the rail, a cable goes, and it hangs there askew with people in it, and from then on it hangs. A stand-in to look at: nobody can reach it.
import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Vec } from '../core/hook';
import { clamp } from '../core/rng';
import type { Game } from './game';
import { known } from './where';

export const LIFT = {
  /** who looks from the rail sees it over it: so far off it (m), and so far above it once it hangs */
  off: { x: -1.5, z: -12.5 }, hangs: 7,
  /** every day: from here to there over the rail (m), and how long down and up takes (s) */
  low: -22, high: 26, round: 46,
  /** the last time: from this far above where it hangs, so long (s); then the drop (m), and how far it tips over (rad) */
  from: 13, down: 1.7, drop: 1.9, tip: 0.24,
} as const;
const { down, drop } = LIFT, G = 9.8, FALLS = Math.sqrt((2 * drop) / G);

/** how it stands: height over the rail, and how far it leans. `stuck`: seconds since its last way down began; null on any other day */
export function liftAt(time: number, stuck: number | null): { up: number; lean: number } {
  if (stuck === null) {
    const s = 0.5 - 0.5 * Math.cos((2 * Math.PI * time) / LIFT.round);
    return { up: LIFT.low + (LIFT.high - LIFT.low) * s, lean: 0 };
  }
  if (stuck < down) return { up: LIFT.hangs + drop + LIFT.from * (1 - stuck / down), lean: 0 };
  const fall = stuck - down;
  if (fall < FALLS) return { up: LIFT.hangs + drop - 0.5 * G * fall * fall, lean: LIFT.tip * (fall / FALLS) ** 2 };
  // caught by the one that is left: it bounces, swings, and never quite comes to rest
  const t = fall - FALLS;
  return { up: LIFT.hangs - 0.55 * Math.exp(-2.2 * t) * Math.sin(9 * t), lean: LIFT.tip + 0.16 * Math.exp(-0.7 * t) * Math.sin(3.1 * t) + 0.014 * Math.sin(0.9 * t) };
}

/** the moments of it that are heard and felt, in seconds from the start */
export const LIFT_CUES = [[0, 'lift'], [down, 'hit_metal'], [down + FALLS, 'gong']] as const;
const RAIL = 'dragon-gate-square:rail', COATS = [0x4d7a4a, 0xd98c9a, 0x5c7fa8];

export class LiftView {
  private readonly cage = new THREE.Group();
  private readonly cables: THREE.Mesh[] = [];
  private readonly rail: Vec | null;
  private began = 0;
  private on = false;
  private told = 0;

  constructor(scene: THREE.Scene, private readonly g: Game, private readonly heard: (cue: string, at: Vec) => void) {
    this.rail = known(RAIL) ? g.at(RAIL) : null;
    if (!this.rail) return;
    const parts: THREE.BufferGeometry[] = [], box = (color: number, w: number, h: number, d: number, x: number, y: number, z: number): void => {
      const geo = new THREE.BoxGeometry(w, h, d).translate(x, y, z), c = new THREE.Color(color), n = geo.attributes.position.count;
      geo.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n * 3 }, (_, i) => [c.r, c.g, c.b][i % 3]), 3)); parts.push(geo);
    };
    // the middle of its roof is where the cable holds it: it leans about that
    box(0xb8322a, 3.2, 0.25, 3.2, 0, 0, 0); box(0xd9a53a, 3.4, 0.1, 3.4, 0, -0.16, 0); box(0xb8322a, 3.2, 0.2, 3.2, 0, -3.1, 0); box(0x3b3f45, 0.9, 0.4, 0.9, 0, 0.3, 0);
    for (const x of [-1.5, 1.5]) for (const z of [-1.5, 1.5]) box(0xb8322a, 0.16, 3, 0.16, x, -1.6, z);
    for (const s of [-1.5, 1.5]) { box(0xd9a53a, 3, 0.08, 0.08, 0, -2, s); box(0xd9a53a, 0.08, 0.08, 3, s, -2, 0); box(0x8f2a24, 3, 0.9, 0.05, 0, -2.55, s); box(0x8f2a24, 0.05, 0.9, 3, s, -2.55, 0); }
    // three who only wanted to go home
    COATS.forEach((c, i) => { const x = (i - 1) * 0.8, z = i === 1 ? 0.5 : 0.9; box(c, 0.46, 0.95, 0.3, x, -2, z); box(0xc99a78, 0.22, 0.26, 0.22, x, -1.38, z); box(0x1d1a18, 0.25, 0.1, 0.25, x, -1.22, z); });
    const body = new THREE.Mesh(mergeGeometries(parts)!, new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.7 })), lamp = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 1.4).translate(0, -0.26, 0), new THREE.MeshBasicNodeMaterial({ color: 0xffd9a0 }));
    body.castShadow = true;
    this.cage.add(body, lamp);
    const wire = new THREE.MeshStandardNodeMaterial({ color: 0x24272b, roughness: 0.6 }), rope = new THREE.CylinderGeometry(0.05, 0.05, 1, 6).translate(0, 0.5, 0);
    for (let i = 0; i < 2; i++) { const m = new THREE.Mesh(rope, wire); this.cables.push(m); scene.add(m); }
    scene.add(this.cage);
  }
  /** has it stuck, in this game? */
  private get past(): boolean { const { log } = this.g; return log.isDone('everyone-looks-up') || (log.save.on['everyone-looks-up'] ?? 0) > 4; }
  /** where it is now, for the camera: while it comes down and for as long as they speak of it */
  get seen(): Vec | null { return this.rail && this.g.box?.scene === 'lift-sticks' ? this.cage.position : null; }

  draw(time: number): void {
    const { rail, cage } = this;
    if (!rail) return;
    const playing = this.g.box?.scene === 'lift-sticks';
    if (playing && !this.on) { this.began = time; this.told = 0; }
    this.on = playing;
    const stuck = playing || (this.past && this.began) ? time - this.began : this.past ? 60 + time : null, { up, lean } = liftAt(time, stuck);
    cage.position.set(rail.x + LIFT.off.x, rail.y + up, rail.z + LIFT.off.z);
    cage.rotation.z = lean; cage.rotation.x = lean * 0.35;
    const top = rail.y + 46, gone = stuck !== null && stuck > LIFT.down;
    this.cables.forEach((m, i) => {
      const x = cage.position.x + (i ? 0.35 : -0.35);
      // the one that went hangs loose from above
      const foot = gone && i ? cage.position.y + 5 + 1.4 * clamp(stuck! - LIFT.down, 0, 1) : cage.position.y + 0.4;
      m.position.set(x, foot, cage.position.z); m.scale.y = Math.max(0.1, top - foot); m.rotation.z = gone && i ? 0.05 * Math.sin(time * 1.3) * Math.exp(-(stuck! - LIFT.down) / 12) : 0;
    });
    if (!playing) return;
    for (; this.told < LIFT_CUES.length && stuck! >= LIFT_CUES[this.told][0]; this.told++) this.heard(LIFT_CUES[this.told][1], cage.position);
  }
}
