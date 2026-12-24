// The last places of mission 19 without a picture, for their tests: walls, somebody who can be put and moved, and a talk of so many lines, four seconds each. No test is in here.
import * as THREE from 'three/webgpu';
import type { Game, Mark, Playing } from '../../pages/one/types';
import type { Vec } from '../../src/core/hook';
import { Set4 } from '../../src/look/hall/build';
import { M } from '../../src/metrics';
import { hallOf, stageBuilds, STAGE_MARKS } from '../../src/one/m19/stage19';

export function bare(builds: (s: Set4) => unknown, marks: Readonly<Record<string, Mark>>, lines: readonly string[] = []) {
  const set = new Set4(); builds(set); const camera = new THREE.PerspectiveCamera(), hero = { pos: { ...marks.start!.at }, vel: { x: 0, y: 0, z: 0 }, facing: 0, dead: false, grounded: true }, heard: string[] = [], said: string[] = [], puts: string[] = [], extras = new Set<object>(); let line: string | null = null, i = -1, left = 0;
  const game = { hero, camera, scene: new THREE.Group(), extras, light: {}, get line() { return line; }, armed: false, put: (m: string | Mark) => { const k = typeof m === 'string' ? marks[m]! : m; puts.push(typeof m === 'string' ? m : 'there'); hero.pos = { ...k.at }; hero.facing = k.facing; }, sound: (s: string) => { heard.push(s); }, says: (id: string) => { said.push(id); return () => undefined; },
    talk: () => ({ hands: 'none', tick: (dt: number) => { left -= dt; if (left <= 0) { i++; left = 4; line = lines[i] ?? null; } return i >= lines.length ? 'done' : 'on'; }, stop: () => { line = null; } }) } as unknown as Game;
  const solid = (x: number, z: number): boolean => set.solids.some((b) => b.y + b.hy > 0.3 && b.y - b.hy < 1.6 && Math.abs(x - b.x) < b.hx + 0.3 && Math.abs(z - b.z) < b.hz + 0.3), step = (p: Playing, secs: number, each?: () => void): string => { let how = 'on'; for (let n = 0; n < secs / M.tick && how === 'on'; n++) { each?.(); for (const e of [...extras] as { tick?(dt: number): void }[]) e.tick?.(M.tick); how = String(p.tick(M.tick)); } return how; };
  /** goes straight to where he is led */ const walks = (p: Playing & { to?: Vec | null }) => (): void => { const { to } = p, { pos } = hero; if (!to || p.hands !== 'walk') return; const d = Math.hypot(to.x - pos.x, to.z - pos.z); if (d > 0.1) { pos.x += ((to.x - pos.x) / d) * 2.4 * M.tick; pos.z += ((to.z - pos.z) / d) * 2.4 * M.tick; } if (solid(pos.x, pos.z)) throw new Error(`in a wall at ${pos.x.toFixed(1)} ${pos.z.toFixed(1)}`); };
  return { set, game, hero, heard, said, puts, solid, step, walks };
}
export const onStage = (lines: readonly string[] = []) => { const s = bare(stageBuilds, STAGE_MARKS, lines); return { ...s, hall: hallOf(s.game) }; };
