// The stage of mission 19 (src/one/m19/stage19.ts): whoever comes out from behind the scenery gets to his place and to talk F by walking, the chair is brought and the band hangs on it;
// everybody of the thousand has a seat with a floor under it, and nobody sits in the aisle.
import { expect, it, vi } from 'vitest';
import type { Playing } from '../../pages/one/types';
import type { Vec } from '../../src/core/hook';
import { M } from '../../src/metrics';
import { AFTER, afterIt, C5, c5At, everyScreen } from '../../src/one/m19/every-screen';
import { SCREENS19, SEATS19, seatY, STAGE, stage } from '../../src/one/m19/stage19';
import { onStage } from './m19-bare';

// (the lens of a talk needs the city's walls: not asked here)
vi.mock('../../src/game/talk-view', () => ({ TalkView: class { lens(): null { return null; } stop(): void { /* nothing */ } } }));
it('leads him out onto the stage and into the talk, and hangs the band on the chair they bring', { timeout: 30_000 }, async () => {
  const s = onStage(['chair', 'tell', 'bed']), p = await stage({ game: s.game } as never) as Playing & { to: Vec | null };
  const how = s.step(p, 60, s.walks(p));
  expect(how).toBe('done'); expect(s.puts).toEqual(['start', 'tao']); expect(s.hall.chair.visible).toBe(true); expect(s.hall.gold.visible).toBe(true); expect(s.heard).toContain('clapping'); p.stop();
});
it('has a floor under every seat, an aisle nobody sits in, forty screens over the stage and three elsewhere', () => {
  expect(SEATS19.length).toBeGreaterThan(900); expect(SEATS19.length).toBeLessThan(1300); for (const q of SEATS19) { expect(Math.abs(q.x)).toBeGreaterThan(STAGE.rows.aisle); if (q.y < 3 && Math.abs(q.x) < 9) expect(q.y).toBeCloseTo(seatY(q.z - 0.1), 5); }
  const wall = SCREENS19.filter((q) => q.id.startsWith('wall')); expect(wall.length).toBe(40); expect(SCREENS19.length).toBe(43); for (const { at, wide } of wall) { expect(at[0] + wide / 2).toBeLessThan(STAGE.x); expect(at[0] - wide / 2).toBeGreaterThan(-4.5); }
});
it('C5: seven pictures in eighteen seconds; she asks, he says it, they laugh, one cut, and every screen has the empty chair on', { timeout: 30_000 }, async () => {
  const s = onStage(), p = await everyScreen({ game: s.game } as never) as Playing & { picture: number }, seen: number[] = [], moods: string[] = []; let t = 0, down = -1;
  const how = s.step(p, 30, () => { t += M.tick; if (seen.at(-1) !== p.picture) seen.push(p.picture); if (moods.at(-1) !== s.hall.mood) moods.push(s.hall.mood); if (down < 0 && s.hall.shing.st.mode === 'down') down = t; const l = p.lens!(M.tick)!; expect(Number.isFinite(l.eye.x + l.look.yaw + l.fov!)).toBe(true); });
  expect(how).toBe('done'); expect(t).toBeCloseTo(18, 1); expect(seen).toEqual([1, 2, 3, 4, 5, 6, 7]); expect(s.said).toEqual(['m19/every-screen.where', 'm19/every-screen.beds']); expect(moods).toEqual(['clap', 'sit', 'laugh', 'still']); expect(c5At(down - M.tick).n).toBe(5); expect(down).toBeCloseTo(C5.ends[3] + C5.cut, 1);
  expect(s.hall.aim).toBe('chair'); expect(s.hall.gold.visible).toBe(true); expect(s.hall.fell).toBeGreaterThan(-1); expect(Math.hypot(STAGE.her.x - STAGE.shing.x, STAGE.her.z - STAGE.shing.z)).toBeGreaterThan(1.2); p.stop();
});
it('C5, skipped, ends as it ends; then they run, she goes up, and he can go after her and not before', { timeout: 30_000 }, async () => {
  const s = onStage(), film = await everyScreen({ game: s.game } as never) as Playing; s.step(film, 2); film.skip!(); expect(s.step(film, 1)).toBe('done'); film.stop(); expect(s.hall.shing.st.mode).toBe('down'); expect(s.hall.aim).toBe('chair');
  const p = await afterIt({ game: s.game } as never) as Playing; s.hero.pos = { ...STAGE.lift, y: 0 }; s.step(p, AFTER.goes); expect(p.use?.()).toBeFalsy(); expect(s.hall.mood).toBe('run'); s.step(p, 12); p.use!()!.press(); expect(s.step(p, 1)).toBe('done');
});
