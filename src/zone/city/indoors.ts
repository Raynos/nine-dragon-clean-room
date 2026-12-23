// While he is in a room of a house (src/zone/open/rooms.ts), the city round it is not drawn, and four lamps of nobody's burn in it.
//
// The lamps are in the list of the city's lights all the time, at its end, far below everything: a lamp that is added makes both grids of the light anew.
// On a circuit that no street has (0), so that a street without power doesn't put them out. The sun's shadow is not drawn anew meanwhile: without the city's walls
// the sun would shine into the room, and the shadow he came in with has them. Whoever asks for a new one gets it when he is outside. (Until 23 December 2026 the city
// was drawn in those pictures: a flash by day, and in the evening, when no sun ever answers, a house's front stood before the lens for good.)
import type * as THREE from 'three/webgpu';
import type { CityLight, Source } from '../../look/light/light';

/** one lamp of the room he is in: where in the city, and its colour times its power */
export interface Burns { at: readonly [number, number, number]; colour: readonly [number, number, number]; power: number; /** how far its light gets every way (Near.shade) */ shade: Float32Array }
/** what of the light comes from the open sky */ type Open = 'sky' | 'ground' | 'round' | 'thrown' | 'sun';
const MANY = 4, REACH = 8, AWAY = -900, /** m from its first lamp: whoever looks from further off is in no room any more, whatever became of the part that let him in */ LEFT = 15;
/** the end of every list of lamps */
export const SPARE: readonly Source[] = Array.from({ length: MANY }, (_, i) => ({ at: [i * 3, AWAY, 0] as const, colour: [1, 0.8, 0.6] as const, power: 8, reach: REACH, circuit: 0, inside: true as const }));

export class Indoors {
  /** the lamps of the room he is in; null: he is outside */ room: readonly Burns[] | null = null;
  /** a room high over the roofs, where no wall of the city's keeps the sun out: it is put out in there */ sunless = false;
  private outside: THREE.Object3D[] = []; private was = false; /** a new shadow was asked for while he was in */ private owed = false; private readonly hid = new Set<THREE.Object3D>();
  /** what stands in the scene before anybody comes into it is the city. (Never a light: every shader is written again when one goes) */
  settles(scene: THREE.Scene): void { this.outside = scene.children.filter((o) => { let lit = false; o.traverse((x) => { lit ||= (x as THREE.Light).isLight === true; }); return !lit; }); }
  /** once a picture, last of all. `first`: the place of the first spare lamp in the list; `districts`: what is drawn of each that is in */
  draw(eye: { x: number; y: number; z: number }, light: Pick<CityLight, 'near' | 'carry' | Exclude<Open, 'sun'>>, first: number, districts: Iterable<THREE.Object3D>, shadow: { needsUpdate: boolean }, sun?: { value: unknown }): void {
    const l0 = this.room?.[0]; if (l0 && Math.hypot(eye.x - l0.at[0], eye.y - l0.at[1], eye.z - l0.at[2]) > LEFT) this.room = null; const { room } = this; if (!room && !this.was) return;
    if (first >= 0) for (let i = 0; i < MANY; i++) { const l = room?.[i]; if (l) { light.carry(first + i, ...l.at); light.near.tint(first + i, l.colour[0] * l.power, l.colour[1] * l.power, l.colour[2] * l.power); light.near.shade(first + i, l.shade); } else { light.near.shade(first + i, null); light.carry(first + i, i * 3, AWAY, 0); } }
    if (room) { if (shadow.needsUpdate) { shadow.needsUpdate = false; this.owed = true; } for (const o of [...this.outside, ...districts]) if (o.visible) { o.visible = false; this.hid.add(o); } } else { for (const o of this.hid) o.visible = true; this.hid.clear(); if (this.owed) { this.owed = false; shadow.needsUpdate = true; } }
    this.closes(light, !!room); if (sun) this.shuts(sun, !!room && this.sunless); this.was = !!room;
  }
  /** No sky in a room, and no street that throws the day back: the grids of that light are coarse, and where the room comes near the edge of its tower they take it for open air. The hour writes these numbers anew when it likes, so they are looked at in every picture */
  private shuts(sun: { value: unknown }, on: boolean): void { const c = sun.value as THREE.Color, old = this.air.get('sun'); if (on && c.r + c.g + c.b > 0) { this.air.set('sun', [c.r, c.g, c.b]); c.setRGB(0, 0, 0); } else if (!on && old) { c.setRGB(old[0]!, old[1]!, old[2]!); this.air.delete('sun'); } }
  private closes(light: Pick<CityLight, Exclude<Open, 'sun'>>, inside: boolean): void {
    for (const k of ['sky', 'ground', 'round'] as const) { const c = light[k].value as THREE.Color; if (inside && c.r + c.g + c.b > 0) { this.air.set(k, [c.r, c.g, c.b]); c.setRGB(0, 0, 0); } const old = this.air.get(k); if (!inside && old) c.setRGB(old[0]!, old[1]!, old[2]!); }
    const { thrown } = light; if (inside && (thrown.value as number) > 0) { this.air.set('thrown', [thrown.value as number]); thrown.value = 0; } const old = this.air.get('thrown'); if (!inside && old) thrown.value = old[0]!; if (!inside) for (const k of ['sky', 'ground', 'round', 'thrown'] as const) this.air.delete(k);
  }
  private readonly air = new Map<Open, readonly number[]>();
}
