// The stage of mission 19 (src/one/m19/stage19.ts): whoever comes out from behind the scenery gets to his place and to talk F by walking, the chair is brought and the band hangs on it;
// everybody of the thousand has a seat with a floor under it, and nobody sits in the aisle.
import * as THREE from 'three/webgpu';
import { expect, it, vi } from 'vitest';
import type { Game, Mark, Playing } from '../../pages/one/types';
import type { Vec } from '../../src/core/hook';
import { Set4 } from '../../src/look/hall/build';
import { M } from '../../src/metrics';
import { hallOf, SCREENS19, SEATS19, seatY, STAGE, stage, stageBuilds, STAGE_MARKS } from '../../src/one/m19/stage19';

// (the lens of a talk needs the city's walls: not asked here)
vi.mock('../../src/game/talk-view', () => ({ TalkView: class { lens(): null { return null; } stop(): void { /* nothing */ } } }));
/** the place without a picture, and somebody who goes where it leads him */
export function onStage(lines: readonly string[] = []) {
  const set = new Set4(); stageBuilds(set); const camera = new THREE.PerspectiveCamera(), hero = { pos: { ...STAGE_MARKS.start!.at }, vel: { x: 0, y: 0, z: 0 }, facing: 0, dead: false, grounded: true }, heard: string[] = [], said: string[] = [], puts: string[] = [], extras = new Set<object>(); let line: string | null = null, i = -1, left = 0;
  const game = { hero, camera, scene: new THREE.Group(), extras, light: {}, get line() { return line; }, armed: false, put: (m: string | Mark) => { const k = typeof m === 'string' ? STAGE_MARKS[m]! : m; puts.push(String(m)); hero.pos = { ...k.at }; hero.facing = k.facing; }, sound: (s: string) => { heard.push(s); }, says: (id: string) => { said.push(id); return () => undefined; },
    talk: () => ({ hands: 'none', tick: (dt: number) => { left -= dt; if (left <= 0) { i++; left = 4; line = lines[i] ?? null; } return i >= lines.length ? 'done' : 'on'; }, stop: () => { line = null; } }) } as unknown as Game;
  return { set, game, hero, heard, said, puts, hall: hallOf(game), step(p: Playing, secs: number, each?: () => void): string { let how = 'on'; for (let n = 0; n < secs / M.tick && how === 'on'; n++) { each?.(); for (const e of [...extras] as { tick?(dt: number): void }[]) e.tick?.(M.tick); how = String(p.tick(M.tick)); } return how; } };
}
it('leads him out onto the stage and into the talk, and hangs the band on the chair they bring', { timeout: 30_000 }, async () => {
  const s = onStage(['chair', 'tell', 'bed']), p = await stage({ game: s.game } as never) as Playing & { to: Vec | null }, solid = (x: number, z: number): boolean => s.set.solids.some((b) => b.y + b.hy > 0.3 && b.y - b.hy < 1.6 && Math.abs(x - b.x) < b.hx + 0.3 && Math.abs(z - b.z) < b.hz + 0.3);
  const how = s.step(p, 60, () => { const { to } = p, { pos } = s.hero; if (!to) return; const d = Math.hypot(to.x - pos.x, to.z - pos.z); if (d > 0.1) { pos.x += ((to.x - pos.x) / d) * 2.4 * M.tick; pos.z += ((to.z - pos.z) / d) * 2.4 * M.tick; } expect(solid(pos.x, pos.z), `${pos.x.toFixed(1)} ${pos.z.toFixed(1)}`).toBe(false); });
  expect(how).toBe('done'); expect(s.puts).toEqual(['start', 'tao']); expect(s.hall.chair.visible).toBe(true); expect(s.hall.gold.visible).toBe(true); expect(s.heard).toContain('clapping'); p.stop();
});
it('has a floor under every seat, an aisle nobody sits in, forty screens over the stage and three elsewhere', () => {
  expect(SEATS19.length).toBeGreaterThan(900); expect(SEATS19.length).toBeLessThan(1300); for (const q of SEATS19) { expect(Math.abs(q.x)).toBeGreaterThan(STAGE.rows.aisle); if (q.y < 3 && Math.abs(q.x) < 9) expect(q.y).toBeCloseTo(seatY(q.z - 0.1), 5); }
  const wall = SCREENS19.filter((q) => q.id.startsWith('wall')); expect(wall.length).toBe(40); expect(SCREENS19.length).toBe(43); for (const { at, wide } of wall) { expect(at[0] + wide / 2).toBeLessThan(STAGE.x); expect(at[0] - wide / 2).toBeGreaterThan(-4.5); }
});
