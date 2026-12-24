// "Three", the last talk of mission 19 (src/one/m19/three.ts): from the lift to the desk on his legs, over the three sheets, the talk; four engines burn and three stay whole; then she
// goes, the oldest cards can be read, and he goes down.
import { expect, it, vi } from 'vitest';
import type { Playing } from '../../pages/one/types';
import type { Vec } from '../../src/core/hook';
import { ROOM, STUDIO_MARKS, buildsStudio } from '../../src/one/m13/studio';
import { three, THREE_LEFT, threeOf } from '../../src/one/m19/three';
import { bare } from './m19-bare';

vi.mock('../../src/game/talk-view', () => ({ TalkView: class { lens(): null { return null; } stop(): void { /* nothing */ } } }));
it('ends with three engines, her gone, the cards read and him in the lift', { timeout: 60_000 }, async () => {
  const s = bare(buildsStudio, STUDIO_MARKS, ['killed', 'card', 'engines', 'dont', 'in', 'name']), p = await three({ game: s.game } as never) as Playing & { to: Vec | null; phase: string }, c = threeOf(s.game); expect(c.left).toBe(7); expect(c.held).toBe(true);
  s.step(p, 20, () => { if (p.phase === 'walks') s.walks(p)(); }); expect(p.phase).toBe('talks'); expect(c.held).toBe(false); expect(c.left).toBe(3); expect(p.hands).toBe('none');
  s.step(p, 30, () => undefined); expect(p.phase).toBe('free'); expect(c.nine.visible || c.lands >= 0).toBe(true); expect(c.her.pos.y).toBeLessThan(-1);
  s.hero.pos = { x: ROOM.spike.x, y: 0, z: -1.6 }; const look = p.use!()!; expect(look.word).toContain('cards'); look.press(); expect(p.hands).toBe('none'); expect(p.lens!(0)).toBeTruthy(); s.step(p, THREE_LEFT.cards + 0.2); expect(p.hands).toBe('walk');
  s.step(p, 6, s.walks(p)); const down = p.use!()!; expect(down.word).toBe('Go down'); down.press(); expect(s.step(p, 1)).toBe('done'); p.stop();
});
