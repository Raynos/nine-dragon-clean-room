// The city's fight lives as long as the city. Whoever listened to it and went stayed in memory with all that was his, and went on hearing every blow (23 December 2026)
import { expect, it } from 'vitest';
import type { FightEvent } from '../../src/combat/events';
import { ring } from './ring';

it('whoever listens to a fight can stop, and with a fighter who goes his own listening ends', async () => {
  const { fight, face } = await ring({ level: 4 }).then((r) => ({ fight: r.fight, face: (n: number) => r.face(Array.from({ length: n }, () => 'cleaver_boy' as const), 3, 4) })), was = fight.heard, heard: string[] = [], says = (): void => { fight.emit({ type: 'boss_yield' } as unknown as FightEvent); };
  const [a, b] = face(2), deaf = fight.on(() => { heard.push('street'); }); fight.on(() => { heard.push('a'); }, a); fight.on(() => { heard.push('b'); }, b); says(); expect(heard).toEqual(['street', 'a', 'b']);
  heard.length = 0; fight.remove(a!); says(); expect(heard).toEqual(['street', 'b']); heard.length = 0; deaf(); deaf(); says(); expect(heard).toEqual(['b']);
  // (one who takes his leave while it is being told: the others hear it all the same)
  heard.length = 0; const once = fight.on(() => { heard.push('once'); once(); fight.remove(b!); }); fight.on(() => { heard.push('last'); }); says(); expect(heard).toEqual(['b', 'once', 'last']); heard.length = 0; says(); expect(heard).toEqual(['last']); expect(fight.heard).toBe(was + 1);
});
