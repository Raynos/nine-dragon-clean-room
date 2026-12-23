// The first black street as the city calls it when he comes near (src/zone/city/district.ts). What is drawn and solid is in shapes.ts, the lamps
// and the windows in lamps.ts, what was left behind in left.ts.
import type * as THREE from 'three/webgpu';
import type { Extra, Game } from '../../../pages/one/types';
import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { card } from './card';
import { river } from './gorge';
import { Lights } from './lamps';
import { left } from './left';

/** the lamp at his belt: so far out to his left, forward, and so high (m) */
const HIP = { aside: 0.3, ahead: 0.12, up: 1.02 } as const;
export async function load({ phone }: Pick<Asked, 'phone'>): Promise<Looks> {
  const { prints: _, ...drawn } = await shapesOf(card.id, { phone }); if (typeof document === 'undefined') return drawn;
  const lights = new Lights(), things: THREE.Object3D[] = [lights.group, river(), ...await left(lights)]; let him: Game | null = null; const [his] = lights.lanterns;
  return {
    ...drawn, things, lamps: lights.lamps,
    draw(dt) { if (him && his) { const { pos, facing } = him.hero, s = Math.sin(facing), c = Math.cos(facing); his.hold(pos.x + c * HIP.aside + s * HIP.ahead, pos.y + HIP.up, pos.z - s * HIP.aside + c * HIP.ahead); } lights.draw(dt); },
    carries(hands) { lights.carries(hands); },
    begin(game): Extra { him = game; return { stop() { him = null; his?.out(); } }; },
    // for whoever builds here, and for what plays here: window 12 lit, or all of them out
    shows(name, how) { const n = /^window (\d+|all)$/.exec(name)?.[1]; if (!n) return false; for (let k = 1; k <= 40; k++) if (n === 'all' || Number(n) === k) lights.light(k, how === 'lit'); return true; },
    end() { lights.dispose(); },
  };
}
