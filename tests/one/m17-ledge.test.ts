// The ledge of mission 17 without a picture: whoever stands in the open is hit, and then the screen says where he is safe; and there he really is.
import { expect, it } from 'vitest';
import type { Game, Playing } from '../../pages/one/types';
import { cloud, hidden, LEDGE, LINES } from '../../src/one/m17/ledge';

const stands = (x: number, z: number) => {
  let hits = 0; const fighter = { down: false, alive: true, scathe: () => { hits++; } }, game = { hero: { pos: { x, y: 0, z } }, fight: { fighter }, put() {}, sound() {} } as unknown as Game;
  const p = cloud({ game, fresh: true, tries: 0 } as unknown as Parameters<typeof cloud>[0]) as Playing; return { p, game, hits: () => hits, runs(secs: number, till = (): boolean => false) { for (let i = 0; i < secs * 60 && !till(); i++) p.tick(1 / 60); } };
};
it('says after a hit where they don\'t see him, for some seconds, and nothing before it', () => {
  const at = stands(-1.3, -7.5); expect(hidden(at.game.hero.pos)).toBe(false); expect(at.p.prompt).toBeNull(); at.runs(12, () => at.hits() > 0); expect(at.hits()).toBe(1); expect(at.p.prompt).toMatchObject({ text: 'Keep behind the stone' });
  at.game.hero.pos.z = LEDGE.ribs[1]!; at.runs(LINES.told + 0.1); expect(at.p.prompt).toBeNull(); at.p.stop();
});
it('and behind each of those stones no line ever finds him', () => { for (const z of LEDGE.ribs) { const at = stands(-1.3, z); at.runs(20); expect(at.hits(), String(z)).toBe(0); at.p.stop(); } });
