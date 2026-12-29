// The same two physical sets that the tuning game owns. A receiver on the lid, a second place
// to stand beside the dial. The original use circle stays entirely reserved for listening.
import type { Scene } from 'three/webgpu';
import type { Vec } from '../../core/hook';
import { CARDS } from '../city/district';
import { handset, retire } from './kit';
import { gap } from './routes';

export interface Counter { district: string; name: string; radio: Vec; foot: Vec; at: Vec }
export function counters(): Counter[] {
  const out: Counter[] = [];
  for (const c of CARDS) {
    const radio = c.spots.radio, foot = c.spots['radio-set'];
    if (!c.open || !radio || !foot) continue;
    const t = foot.facing, { x,y,z } = radio.at;
    // The clock and bed are at the right of the mender's desk. Stand on the teacup side.
    const side = c.id === 'west-market' ? -1.12 : 1.01;
    const at = { x:x+side*Math.cos(t)+.33*Math.sin(t), y, z:z-side*Math.sin(t)+.33*Math.cos(t) };
    out.push({ district:c.id, name:c.name, radio:radio.at, foot:foot.at, at });
  }
  return out;
}
export const atCounter = (hero: Vec, site: Counter): boolean => gap(hero,site.radio) > .805 && gap(hero,site.at) <= .88;

export class Receiver {
  private current?: ReturnType<typeof handset>;
  attach(scene: Scene, site?: Counter): void {
    const base = site && scene.children.find(child => child.name === 'radio' && child.userData.tuning && gap(child.position,site.foot) < .1);
    if (base && this.current?.parent === base) return;
    this.end();
    if (base) { this.current = handset(); base.add(this.current); }
  }
  end(): void { if (this.current) retire(this.current); this.current = undefined; }
}
