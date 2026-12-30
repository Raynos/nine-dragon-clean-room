import * as THREE from 'three/webgpu';
import { attribute, dot, float, mix, texture, uniform, uv, vec3 } from 'three/tsl';
import { contactSheet, type Negative, type Reader, type Sheet } from './contact-sheet';
import type { AudioEngine } from '../../audio/engine';
import type { RoomCard } from './card';
import type { Round } from './hands';
import { Developer } from './developer';
import { onLine, type ReaderInput } from './line';
import type { Peg } from './pegs';

/** With pegs, the faces of the hanging prints in the room's metres.
 * Without, the top of the paper in the developer's own coordinates. */
function surfaces(sheet: Sheet, pegs?: readonly Peg[]): THREE.BufferGeometry {
  const p: number[] = [], n: number[] = [], t: number[] = [], w: number[] = [], indices: number[] = [];
  const boxes = pegs ? sheet.contact : [sheet.enlargement];
  boxes.forEach((box, i) => {
    const clip = pegs?.[i], s = Math.sin(clip?.yaw ?? 0), c = Math.cos(clip?.yaw ?? 0);
    for (const [u, v] of [[0,0],[1,0],[1,1],[0,1]]) {
      if (clip) {
        const x = (u - .5) * .112;
        p.push(clip.x + x * c + .003 * s, clip.y - .164 + .15 * v, clip.z - x * s + .003 * c);
        n.push(s, 0, c);
      } else {
        p.push((u - .5) * .202, .0022, (.5 - v) * .142);
        n.push(0, 1, 0);
      }
      w.push(clip ? 0 : 1);
      t.push((box.x + u * box.w) / sheet.canvas.width, 1 - (box.y + (1 - v) * box.h) / sheet.canvas.height);
    }
    const a = i * 4;
    indices.push(a, a+1, a+2, a, a+2, a+3);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2));
  g.setAttribute('bath', new THREE.Float32BufferAttribute(w, 1));
  g.setIndex(indices);
  return g;
}

/** Silver paper, lit by the room's actual lamps. The developing print
 * takes the same time to come up and go black as the old door portrait. */
class Paper {
  private readonly k = uniform(0);
  private readonly map: THREE.CanvasTexture;
  private readonly material = new THREE.MeshStandardNodeMaterial();
  readonly line: THREE.Mesh;
  private readonly wet: THREE.Mesh;
  readonly pins: readonly Peg[];

  constructor(private readonly sheet: Sheet, pegs: readonly Peg[]) {
    this.pins = pegs.slice(0, sheet.contact.length);
    this.map = new THREE.CanvasTexture(sheet.canvas);
    this.map.colorSpace = THREE.SRGBColorSpace;
    const wet = attribute('bath', 'float');
    const silver = dot(texture(this.map, uv()).rgb, vec3(.2126,.7152,.0722)).sqrt();
    const exposure = mix(float(.71), this.k, wet);
    const paper = mix(float(1), silver, exposure.div(.7).min(1));
    const blacks = exposure.sub(.78).max(0).mul(.93 / .22);
    this.material.name = 'Red light, silver prints';
    this.material.colorNode = vec3(.62, .60, .55).mul(paper).mul(float(1).sub(blacks));
    this.material.roughnessNode = mix(float(.53), float(.27), wet);
    this.line = new THREE.Mesh(surfaces(sheet, pegs), this.material);
    this.wet = new THREE.Mesh(surfaces(sheet), this.material);
    this.line.name = 'Photographs on the drying line';
    this.wet.name = 'Photograph in the developer';
  }

  draw(print: Round['print']): void {
    if (!print?.paper) { this.wet.removeFromParent(); return; }
    if (this.wet.parent !== print.paper) print.paper.add(this.wet);
    this.k.value = print.exposure;
  }

  stop(): void {
    for (const mesh of [this.line, this.wet]) {
      mesh.removeFromParent();
      mesh.geometry.dispose();
    }
    this.material.dispose();
    this.map.dispose();
    this.sheet.canvas.width = this.sheet.canvas.height = 1;
  }
}

type Read = () => Promise<readonly Negative[]>;
const readLocal: Read = async () => (await import('../../photos/album')).readRoll();

/** A visit owns its sheet. No blobs, decoders or materials live with the
 * district after leaving. At no point does a bad photo block the game. */
export class Darkroom {
  private prints?: Paper;
  private readonly bath: Developer;
  private last: string[] = [];
  private ticket = 0;
  private closed = false;

  constructor(
    private readonly wall: THREE.Object3D, private readonly pegs: readonly Peg[],
    private readonly read: Read = readLocal, private readonly reader?: Reader,
  ) {
    let scene = wall;
    while (scene.parent) scene = scene.parent;
    this.bath = new Developer(scene);
  }

  async refresh(): Promise<void> {
    if (this.closed) return;
    const id = ++this.ticket, current = () => id === this.ticket;
    try {
      const roll = (await this.read()).slice(0, this.pegs.length);
      if (!current() || (roll.length === this.last.length && roll.every((p, i) => p.id === this.last[i]))) return;
      const sheet = await contactSheet(roll, current, this.reader);
      if (!current()) {
        if (sheet) sheet.canvas.width = sheet.canvas.height = 1;
        return;
      }
      const next = sheet ? new Paper(sheet, this.pegs) : undefined;
      this.prints?.stop();
      this.prints = next;
      if (next) this.wall.add(next.line);
      this.last = roll.map(p => p.id);
    } catch { /* The keeper's own portraits still work without a local roll. */ }
  }

  draw(print: Round['print'], dt = 0, audio?: AudioEngine): void {
    if (this.closed) return;
    if (print?.tray) this.bath.follow(print.tray,print.lift ?? 0,dt,audio);
    this.prints?.draw(print);
  }

  look(card: RoomCard, input: ReaderInput, aspect: () => number) {
    return this.prints ? onLine(card, this.prints.pins, input, aspect) : null;
  }

  stop(): void {
    if (this.closed) return;
    this.closed = true;
    this.bath.stop();
    ++this.ticket;
    this.prints?.stop();
    this.prints = undefined;
  }
}
