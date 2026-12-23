// Somebody with two swords (Taught.mayHold): a Wrap or a Turn on the first blow of a pair takes that one blade and no more. The second comes on time, and finds him.
import { expect, it } from 'vitest';
import { RULES } from '../../src/combat/data';
import type { Foe } from '../../src/foes/foe';
import type { Grip, Mind } from '../../src/foes/mind';
import { M } from '../../src/metrics';
import type { Taught } from '../../src/moves/moves';
import { BLOW, ground, knowing, man, type Ground } from './ground';

const FIRST = { ...BLOW, id: 'first', recover: 0.3 }, SECOND = { ...BLOW, id: 'second', chained: true, reach: 3.4, arc: 170 };
/** She strikes twice, `gap` s apart. `says`: what she answers when a lesson would keep her still; undefined: she isn't asked anything */
async function two(lesson: 'wrap' | 'turn', gap: number, says: 'both' | 'one' | undefined, on: 'first' | 'second' = 'first') {
  const g: Ground = await ground(knowing(lesson)); let foe!: Foe, b!: Grip, due = 0, coming = true; const heard: string[] = [];
  const mind: Partial<Mind> & Taught = {
    fight: () => { if (coming && !due) b.ask('first'); return true; },
    parried: () => { b.drop(); b.enter('fight'); if (coming) { due = g.of('parry')[0]!.tell.strikeAt + gap; coming = false; foe.begin(SECOND, due); } },
    blow: () => ({ amount: 0, poise: 0, knock: 0, blocked: true }), wrapped: () => heard.push('wrapped'), turned: () => heard.push('turned'),
    ...(says && { mayHold: () => says === 'both' || !foe.act }),
  };
  const kind = man([FIRST, SECOND], {}, mind), make = kind.mind!; kind.mind = (f, grip) => { b = grip; return make(f, grip); };
  foe = g.put(kind, 0, -2.3); g.look.yaw = 0; g.warned(foe, 0.1); g.hand.tap('parry'); g.until(() => g.of('parry').length > 0, 1);
  if (on === 'second') { g.run(0.12); g.hand.tap('parry'); g.until(() => g.of('parry').length > 1, 1); }
  if (lesson === 'wrap') g.hand.tap('heavy'); else { g.run(0.05); g.hand.move.x = 1; } g.run(0.2); g.hand.move.x = 0; const facing = Math.abs(foe.facing); g.run(0.7);
  return { g, heard, facing, due, hurt: g.of('hurt').map((e) => ({ id: e.tell.attack.id, at: e.t, promised: e.tell.strikeAt })), off: g.of('tell_off').map((e) => e.tell.attack.id) };
}

it.each([['wrap', 0.35], ['wrap', 0.3], ['wrap', 0.25], ['turn', 0.35], ['turn', 0.3], ['turn', 0.25]] as const)('the %s on the first of two, %s s apart: one blade is his, and the other comes on time', async (lesson, gap) => {
  const r = await two(lesson, gap, 'one');
  expect(r.g.did).toEqual([lesson]); expect(r.heard).toEqual([]); expect(r.off).toEqual([]); expect(r.facing).toBeLessThan(0.3);
  expect(r.hurt.map((h) => h.id)).toEqual(['second']); expect(Math.abs(r.hurt[0]!.at - r.hurt[0]!.promised)).toBeLessThan(0.02);
  // (what stands still for a blow that landed, stands still with everything in it: the parry's stop, and the Wrap's own on her guard. It comes later by that and by nothing else)
  expect(r.hurt[0]!.at - r.due).toBeCloseTo((RULES.parryStop + (lesson === 'wrap' ? RULES.stopBlock : 0)) * M.tick, 2);
});
it.each(['wrap', 'turn'] as const)('the %s on the last of them keeps all of her still', async (lesson) => { const r = await two(lesson, 0.35, 'one', 'second'); expect(r.g.did).toEqual([lesson]); expect(r.heard).toEqual([lesson === 'wrap' ? 'wrapped' : 'turned']); expect(r.hurt).toEqual([]); });
it.each([['wrap', undefined], ['wrap', 'both'], ['turn', undefined], ['turn', 'both']] as const)('the %s on somebody who does not mind (%s) is what it always was', async (lesson, says) => {
  const r = await two(lesson, 0.35, says); expect(r.g.did).toEqual([lesson]); expect(r.heard).toEqual([lesson === 'wrap' ? 'wrapped' : 'turned']); expect(r.off).toEqual(['second']); expect(r.hurt).toEqual([]);
});
