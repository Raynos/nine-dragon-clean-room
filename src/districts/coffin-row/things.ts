// The homes in the racks, their curtains, lamps, shoes and ladders, out of the art catalogue's set for Coffin Row. Everything that stands still is laid into a few meshes, a piece of road each.
import type * as THREE from 'three/webgpu';
import { hash2 } from '../../core/rng';
import { BULB, type CoffinRowName, openCoffinRow } from '../../look/catalogue/coffin-row';
import { Green } from '../../look/green/green';
import { INSIDE } from './lived';
import { cells, FULL, HOME, type Rack, RACKS } from './racks';
import { wares } from './stalls';

const NUMBERS = ['107', '214', '318', '352', '406', '431', '529', '618', '744', '873'] as const;
/** which mesh a rack belongs to: a road's piece of 25 m */
const pieceOf = (r: Rack): string => `${r.y > 155 ? 'high' : 'low'} ${Math.floor((r.z + 125) / 25)}`;

export async function things(): Promise<THREE.Mesh[]> {
  const props = await openCoffinRow(), all = new Map<string, Green>();
  for (const r of RACKS) {
    const key = pieceOf(r), g = all.get(key) ?? new Green(), far = r.up > 0; all.set(key, g);
    g.at([r.x, r.y, r.z], r.turn, () => {
      for (const c of cells(r)) {
        const [x, y, z] = c.at, put = (name: CoffinRowName, at: readonly [number, number, number], turn = 0, paint?: string): void => { g.at([x + at[0], y + at[1], z + at[2]], turn, () => props.put(g, name, { dirt: .45, paint, ...(far && c.row ? { near: 1 } : {}) })); }, n = (k: number): number => hash2(c.seed, k);
        const full = FULL.includes(r.id); if (full) { // (what is in them: lived.ts)
          put('bed-home-bare', [0, 0, 0], 0, c.paint); if (INSIDE(c)) { put('bunk-lamp', [0, .8, .72]); put('bunk-lamp-bulb', [BULB['bunk-lamp'][0], .8 + BULB['bunk-lamp'][1], .72 + BULB['bunk-lamp'][2]]); }
          if (r.id === 7 && c.row === 1 && c.side === 0) put('bird-cage', [.33, .18, .7], 20); if (c.row === 0) put('shoe-row', [0, -.03, HOME.deep / 2 + .24]); put(`bed-number-${NUMBERS[(r.id * 6 + c.row * 2 + c.side) % 10]!}`, [-.5, c.row === 0 ? .02 : -.01, 1.155]); continue;
        }
        put(c.kind === 'open' ? 'bed-home' : c.kind === 'open-b' || c.kind === 'half' || (c.cloth && !far) ? 'bed-home-b' : c.kind === 'mesh' ? 'bed-home-mesh' : c.kind === 'shut' ? 'bed-home-shut' : 'bed-home-bare', [0, 0, 0], 0, c.paint);
        if (!c.cloth && (c.kind === 'half' || c.kind === 'drawn' || c.kind === 'indigo')) put(c.kind === 'half' ? 'bed-curtain-half' : c.kind === 'drawn' ? 'bed-curtain' : 'bed-curtain-indigo', [0, .81, 1.08]);
        if (c.lit && !far) { const at = [.3 * (n(61) - .5) + (c.side ? .35 : -.35), .8, 1.12] as const; put('bunk-lamp', at); put('bunk-lamp-bulb', [at[0] + BULB['bunk-lamp'][0], at[1] + BULB['bunk-lamp'][1], at[2] + BULB['bunk-lamp'][2]]); }
        if (far) continue;
        if (c.kind.startsWith('open')) { const what = n(62); if (what < .22) put('clip-fan', [.42 * (c.side ? -1 : 1), .06, .85], 200); else if (what < .42) put('rice-cooker', [.4 * (c.side ? -1 : 1), .06, .82], 15); else if (what < .6) put('alarm-clock', [.45 * (c.side ? -1 : 1), .06, .9], -20); else if (what < .75) put('kettle', [.4 * (c.side ? -1 : 1), .06, .85], 60); }
        if (c.row === 0) { if (n(63) < .7) put('shoe-row', [0, -.03, HOME.deep / 2 + .24]); }
        if (n(64) < .5) put(`bed-number-${NUMBERS[Math.floor(n(65) * 10)]!}`, [-.5, c.row === 0 ? .02 : -.01, 1.155]);
      }
    });
  }
  const market = new Green(), shop = new Green(), sets = await wares(market, shop);
  return [sets.market.mesh(market), sets.shop.mesh(shop), ...[...all].map(([key, g]) => { const m = props.mesh(g); m.name = `coffin row ${key}`; return m; })];
}
