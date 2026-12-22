// Developer explosives (B10a): only a page on a development server loads this file, and tests/fall/weapon.test.ts searches a built page for it.
import type { Page } from '../page/engine';
import type { Falls } from './falls';

/** in the built page this word must not turn up anywhere */
export const MARK = 'nine-dragon-developer-charge';
/** F: whatever he looks at goes, 3 m round. G: the whole lowest storey */
export function charge(page: Page, falls: Falls, say: (text: string) => void): (foot?: boolean) => number {
  const go = (foot = false): number => {
    if (foot) { let n = 0; for (const [of, ids] of lowest(falls)) { falls.lose(of, ids); n += ids.length; } return n; }
    const { eye, look } = page.cam, c = Math.cos(look.pitch), d = { x: -Math.sin(look.yaw) * c, y: Math.sin(look.pitch), z: -Math.cos(look.yaw) * c }, hit = page.phys.cast(eye.x, eye.y, eye.z, d.x, d.y, d.z, 300); if (!hit) return 0;
    return falls.bang({ x: eye.x + d.x * hit.t, y: eye.y + d.y * hit.t, z: eye.z + d.z * hit.t }, 3);
  };
  addEventListener('keydown', (e) => { if (e.repeat || (e.code !== 'KeyF' && e.code !== 'KeyG')) return; const n = go(e.code === 'KeyG'); say(`${MARK}: ${n} blocks`); }); return go;
}
function* lowest(falls: Falls): Generator<[string, number[]]> { for (const [of, { blocks, solid }] of falls.known()) { let low = Infinity; blocks.forEach((b, i) => { if (solid[i]) low = Math.min(low, b.y - b.hy); }); yield [of, blocks.flatMap((b, i) => solid[i] && b.y - b.hy < low + 1 ? [i] : [])]; } }
