import * as THREE from 'three/webgpu';
import { attribute, dot, float, mix, smoothstep, texture, uniform, uv, vec3 } from 'three/tsl';
import { contactSheet, type Negative, type Reader, type Sheet } from './contact-sheet';
import { album, type Album } from '../../photos/album';
import type { AudioEngine } from '../../audio/engine';
import type { RoomCard } from './card';
import type { Round } from './hands';
import { Developer } from './developer';
import { WetPaper } from './wet-paper';
import { onLine, type ReaderInput } from './line';
import type { Peg } from './pegs';

/** Faces of the hanging contact prints in the room's metres. */
function surfaces(sheet: Sheet, pegs: readonly Peg[]): THREE.BufferGeometry {
  const p: number[] = [], n: number[] = [], t: number[] = [], indices: number[] = [];
  sheet.contact.forEach((box, i) => {
    const clip = pegs[i]!, s = Math.sin(clip.yaw), c = Math.cos(clip.yaw);
    for (const [u, v] of [[0,0],[1,0],[1,1],[0,1]]) {
      const x = (u - .5) * .112;
      p.push(clip.x + x * c + .003 * s, clip.y - .164 + .15 * v, clip.z - x * s + .003 * c);
      n.push(s, 0, c);
      t.push((box.x + u * box.w) / sheet.canvas.width, 1 - (box.y + (1 - v) * box.h) / sheet.canvas.height);
    }
    const a = i * 4;
    indices.push(a, a+1, a+2, a, a+2, a+3);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2));
  g.setAttribute('bath', new THREE.BufferAttribute(new Float32Array(p.length/3), 1));
  g.setIndex(indices);
  return g;
}

/** Silver paper, lit by the room's actual lamps. The developing print
 * takes the same time to come up and go black as the old door portrait. */
class Paper {
  private readonly k = uniform(0);
  private readonly lifted = uniform(0);
  private readonly map: THREE.CanvasTexture;
  private readonly material = new THREE.MeshStandardNodeMaterial();
  readonly line: THREE.Mesh;
  readonly wet: WetPaper;
  readonly pins: readonly Peg[];

  constructor(readonly sheet: Sheet, pegs: readonly Peg[]) {
    this.pins = pegs.slice(0, sheet.contact.length);
    this.map = new THREE.CanvasTexture(sheet.canvas);
    this.map.colorSpace = THREE.SRGBColorSpace;
    const stock = attribute('bath','float'), wet = stock.min(1);
    const silver = dot(texture(this.map, uv()).rgb, vec3(.2126,.7152,.0722)).sqrt();
    const exposure = mix(float(.71), this.k, wet);
    // The darks emerge first. A film of developer then recedes from
    // the raised edge, exposing the softer sheen of damp paper.
    const dose = exposure.mul(float(1.22).sub(silver.mul(.26)));
    const paper = mix(float(1),silver,smoothstep(.04,.65,dose));
    const dry = smoothstep(.6,1.19,stock.sub(1).mul(.42).add(this.lifted));
    const blacks = exposure.sub(.78).max(0).mul(.93 / .22);
    this.material.name = 'Red light, silver prints';
    this.material.colorNode = vec3(.62, .60, .55).mul(paper).mul(float(1).sub(blacks));
    this.material.roughnessNode = mix(float(.53), mix(float(.21),float(.37),dry), wet);
    this.line = new THREE.Mesh(surfaces(sheet, pegs), this.material);
    this.wet = new WetPaper(sheet, this.material);
    this.line.name = 'Photographs on the drying line';
  }

  draw(print: Round['print']): void {
    this.wet.draw(print);
    this.lifted.value = print?.lift ?? 0;
    this.k.value = print?.exposure ?? 0;
  }

  stop(): void {
    this.wet.stop();
    this.line.removeFromParent();
    this.line.geometry.dispose();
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
  private selected?: string;
  get negative(): Sheet['source'] | undefined { return this.prints?.sheet.source; }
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
      if (!current()) return;
      if ((!this.selected || this.selected === this.negative?.id) && roll.length === this.last.length &&
        roll.every((p, i) => p.id === this.last[i])) return;
      const sheet = await contactSheet(roll, current, this.reader, this.selected);
      if (!current()) {
        if (sheet) sheet.canvas.width = sheet.canvas.height = 1;
        return;
      }
      const next = sheet ? new Paper(sheet, this.pegs) : undefined;
      this.prints?.stop();
      this.prints = next;
      if (next) this.wall.add(next.line);
      if (this.selected && sheet?.source.id !== this.selected) this.selected = undefined;
      this.last = roll.map(p => p.id);
    } catch { /* The keeper's own portraits still work without a local roll. */ }
  }

  draw(print: Round['print'], dt = 0, audio?: AudioEngine): void {
    if (this.closed) return;
    this.prints?.draw(print);
    if (print?.tray) this.bath.follow(print.tray,print.lift ?? 0,dt,audio,this.prints?.wet);
  }

  /** Only the last tick of an actual lift transfers the exposure.
   * A cancelled hand action leaves the roll and the seller alone. */
  finish(print: Round['print'], store: Album = album): Promise<string> | null {
    const frame = this.negative;
    if (!print?.paper || print.lift !== 1 || frame?.subject !== 'swallows') return null;
    if (frame.paper?.given) return Promise.resolve('“I saw this one hanging over the oranges.”');
    return store.wash(frame.id,print.exposure).then(p => {
      if (!p?.paper) return '“That negative is gone.”';
      if (p.paper.exposure < .5) return '“A little pale. Try again, or take it to the kite seller.”';
      if (p.paper.exposure > .82) return '“Heavy on the black. Another try before you see the kite seller?”';
      return '“One for each of his children. Take this to the kite seller at Dragon Gate.”';
    }).catch(() => '“Leave it here a little longer. Try again.”');
  }

  look(card: RoomCard, input: ReaderInput, aspect: () => number) {
    const line = this.prints;
    if (!line) return null;
    return onLine(card, line.pins, input, aspect, undefined, {
      current: line.sheet.contact.indexOf(line.sheet.source),
      take: index => {
        if (this.prints !== line) return;
        this.selected = line.sheet.contact[index]!.id;
        void this.refresh();
      },
    });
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
