// What the screens say is what the game does: the same numbers, every quest told, nothing promised that is not there.
import { describe, expect, it } from 'vitest';
import { heroHp } from '../../src/combat/balance';
import { slots } from '../../src/game/desk-hud';
import { newProgress, TOP_LEVEL } from '../../src/game/progress';
import { bagSheet, characterSheet, gives, logSheet, skillsSheet } from '../../src/game/screens';
import { built } from '../../src/game/state';
import { STORY, wages } from '../../src/game/story';
import { PICTURES } from '../../src/ui/icons';
import { begin } from './player';

describe('the screens', () => {
  it('tell every quest of the slice in a line or two', () => {
    for (const q of built()) { expect(STORY[q.id], q.id).toBeTruthy(); expect(STORY[q.id].length, q.id).toBeLessThan(220); }
    expect(Object.keys(STORY).sort()).toEqual(built().map((q) => q.id).sort());
  });

  it('say what each level gives as the game gives it', () => {
    for (let n = 2; n <= TOP_LEVEL; n++) expect(gives(n)).toContain(`+${heroHp(n) - heroHp(n - 1)} health`);
    expect(gives(2)).toContain('Arc crossbow'); expect(gives(4)).toContain('Butterfly swords');
    const p = { ...newProgress(), level: 3, lining: 2 }, sheet = characterSheet(p, 'jian', false);
    expect(sheet).toContain(`<dd>${heroHp(3) + 30}</dd>`);
    expect(sheet).toContain('Yours at level 4');
    expect(sheet).not.toMatch(/undefined|NaN/);
  });

  it('follow the game: what is carried, what is done and what it gave', async () => {
    const g = (await begin('one')).game, { log } = g, q = log.get('doors-that-stick');
    expect(bagSheet(g)).toContain('A parcel');
    log.save.done.push('covered-road', 'doors-that-stick'); log.save.carry.push('lantern');
    expect(bagSheet(g)).toContain('Yee’s lantern');
    const sheet = logSheet(g);
    expect(sheet).toContain(STORY['doors-that-stick']);
    expect(sheet).toContain(`${wages(q).xp} XP, ${wages(q).coins} coins`);
    log.save.done.push('the-plumb-line');
    expect(bagSheet(g)).not.toContain('A parcel'); expect(bagSheet(g)).toContain('plumb line');
    expect(bagSheet(g) + logSheet(g)).not.toMatch(/undefined|NaN/);
    for (const x of Object.values(PICTURES)) expect(x).toMatch(/^<(g|path)/);
  });

  it('the skills: what is there now, when the rest comes, and the fight’s own once it has them', () => {
    const one = skillsSheet(1, {}, true);
    expect(one).not.toContain('<h3>Skills</h3>'); expect(one).toContain('Yours at level 2'); expect(one).toContain('Yours at level 4');
    expect(skillsSheet(4, {}, false)).not.toContain('Yours at');
    const more = skillsSheet(2, { skills: [{ id: 'gale', name: 'Gale Cut', deed: 'skill1', level: 2, left: 0, cooldown: 8 }], ultimate: { id: 'dragon', name: 'Nine Dragons', deed: 'ultimate', level: 5, charge: 0 } }, true);
    expect(more).toContain('Gale Cut'); expect(more).toContain('Yours at level 5');
    expect(one + more).not.toMatch(/undefined|NaN/);
  });

  it('the bar at a desk shows only what can be had', async () => {
    const { fight } = (await begin('one')).game, names = (): string[] => slots(fight).map((s) => s.name);
    expect(names()).toEqual(['Cut', 'Heavy', 'Parry', 'Dodge', 'Jump', 'Hook']);
    fight.fighter.grow(4, 1.5);
    expect(names()).toContain('Bow'); expect(names()).toContain('Swap');
    fight.fighter.drawn = 'ranged';
    expect(names().slice(0, 3)).toEqual(['Shoot', 'Aim', 'Load']); expect(names()).toContain('Blade'); expect(names()).not.toContain('Swap');
    expect(slots(fight)[0].count).toBe('8');
  });
});
