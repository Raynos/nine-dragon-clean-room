// What the screen says of a boss is of one scale: three to eighteen times a common foe of his level. The winchman once showed 18,389 health and a blow of 2,574, where everybody else on the
// same roof had 200. Whoever can't be hurt shows no number at all.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { foeHp } from '../../src/combat/balance';
import { endless } from '../../src/mmo/hud/target';
import { FOREMAN } from '../../src/one/m7/ride';

const MOST = 18, files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? files(join(dir, e.name)) : e.name.endsWith('.ts') ? [join(dir, e.name)] : []);

it('keeps every boss and strong one within the scale, or shows no number', () => {
  const out: string[] = []; let seen = 0;
  for (const f of ['src/one', 'src/foes', 'src/districts'].flatMap(files)) for (const [n, line] of readFileSync(f, 'utf8').split('\n').entries()) {
    // (a kind of foe: it has a health and says how it stands in a fight)
    if (!/\b(poise|keep|elite|ends|mind): |\.\.\.(OWN|WINCHMAN)\b/.test(line)) continue;
    for (const [, hp] of line.matchAll(/\bhp: (\d+(?:\.\d+)?(?:e\d+)?)\b(?! ?[*/])/g)) { seen++; const shown = foeHp(1) * Number(hp); if (Number(hp) > MOST && !endless({ maxHp: shown } as never)) out.push(`${f}:${n + 1} hp ${hp}`); }
    for (const [, by] of line.matchAll(/\.hp \* (\d+(?:\.\d+)?)/g)) { /* (a common kind has 0.55 to 1.5 by itself) */ seen++; if (Number(by) > 6) out.push(`${f}:${n + 1} ${by} times as much`); }
  }
  expect(seen).toBeGreaterThan(30); expect(out).toEqual([]);
});

it('gives the winchman of mission 7 a boss\'s health, and his finishing blow no four figures', () => {
  const full = foeHp(7) * FOREMAN.hp; expect(FOREMAN.hp).toBeLessThanOrEqual(MOST); expect(full).toBeLessThan(5000); expect(full * FOREMAN.ends! * 1.4).toBeLessThan(500);
});
