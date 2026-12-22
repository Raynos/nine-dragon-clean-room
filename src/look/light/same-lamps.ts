// The lamps of a place stay the same from its first picture on. three.js writes the id of every lamp into each shader it makes for the scene: one lamp that
// comes, goes or is made invisible, and every shader of the place is written again, 1 to 3 s in which nothing moves.
//
// So a lamp stands there from the start with intensity 0, and is only ever turned up and down. Never `visible`, never add or remove.
import type * as THREE from 'three/webgpu';

export interface LampChange { came: string[]; went: string[] }
const nameOf = (l: THREE.Light): string => l.name || l.parent?.name || `${l.type} ${l.id}`;

export class SameLamps {
  private had: Map<number, string> | null = null; readonly changes: LampChange[] = [];
  /** `says`: gets it when lamps have changed */
  constructor(private readonly says: (c: LampChange) => void = ({ came, went }) => { console.warn(`Every shader of this place is written again, for its lamps have changed (src/look/light/same-lamps.ts).${came.length ? ` Came: ${came.join(', ')}.` : ''}${went.length ? ` Went: ${went.join(', ')}.` : ''}`); }) {}
  /** once a picture, with the lamps it was lit by */
  look(lamps: readonly THREE.Light[]): void {
    const { had } = this; if (had && had.size === lamps.length && lamps.every((l) => had.has(l.id))) return; this.had = new Map(lamps.map((l) => [l.id, nameOf(l)])); if (!had) return;
    const c = { came: lamps.filter((l) => !had.has(l.id)).map(nameOf), went: [...had].filter(([id]) => !this.had!.has(id)).map(([, n]) => n) }; this.changes.push(c); this.says(c);
  }
}
