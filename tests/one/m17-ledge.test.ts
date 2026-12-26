// The ledge of mission 17 without a picture: whoever stands in the open is hit, and then the screen says where he is safe; and there he really is.
import { expect, it } from 'vitest';
import type { Game, Playing } from '../../pages/one/types';
import { cloud, hidden, LEDGE, LINES } from '../../src/one/m17/ledge';

const stands = (x: number, z: number) => {
  let hits = 0; const fighter = { down: false, alive: true, /* (as Fighter.scathe: whoever is shielded loses nothing) */ scathe: () => { if (fight.shield) return false; hits++; return true; } }, fight = { fighter, /* (as pages/one/game.ts has it in every beat with hands 'walk') */ shield: true }, game = { hero: { pos: { x, y: 0, z } }, fight, put() {}, sound() {} } as unknown as Game;
  const p = cloud({ game, fresh: true, tries: 0 } as unknown as Parameters<typeof cloud>[0]) as Playing; return { p, game, hits: () => hits, runs(secs: number, till = (): boolean => false) { for (let i = 0; i < secs * 60 && !till(); i++) p.tick(1 / 60); } };
};
it('says after a hit where they don\'t see him, for some seconds, and nothing before it', () => {
  const at = stands(-1.3, -7.5); expect(hidden(at.game.hero.pos)).toBe(false); expect(at.p.prompt).toBeNull(); at.runs(12, () => at.hits() > 0); expect(at.hits()).toBe(1); expect(at.p.prompt).toMatchObject({ text: 'Keep behind the stone' });
  at.game.hero.pos.z = LEDGE.ribs[1]!; at.runs(LINES.told + 0.1); expect(at.p.prompt).toBeNull(); at.p.stop();
});
it('and gives way at the window, where the same box is the button to climb in by', () => {
  const at = stands(-1.3, -7.5); at.runs(12, () => at.hits() > 0); expect(at.p.prompt).toMatchObject({ text: 'Keep behind the stone' });
  at.game.hero.pos.x = LEDGE.window.x; at.game.hero.pos.z = LEDGE.window.z + 1; expect(at.p.use?.()).toMatchObject({ word: 'Climb in' }); expect(at.p.prompt).toBeNull(); at.p.stop();
});
it('and behind each of those stones no line ever finds him', () => { for (const z of LEDGE.ribs) { const at = stands(-1.3, z); at.runs(20); expect(at.hits(), String(z)).toBe(0); at.p.stop(); } });
it('takes his health though he only walks, no more than twice while the line stands there, and he is shielded again after each shot', () => {
  const at = stands(-1.3, -7.5); at.runs(12, () => at.hits() > 0); expect(at.hits()).toBe(1); expect(at.game.fight.shield).toBe(true); at.runs(LINES.told); expect(at.hits()).toBeLessThanOrEqual(2); at.runs(40); expect(at.hits()).toBeGreaterThan(5); expect(at.game.fight.shield).toBe(true); at.p.stop();
});
