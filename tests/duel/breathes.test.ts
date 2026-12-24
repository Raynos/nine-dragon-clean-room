// The breath before a mission's fight: as a beat begins that holds one, whoever comes with less than three fifths of his health rises to that; once a beat, and never in the open city.
import { readdirSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import type { Extra, Game, Playing } from '../../pages/one/types';
import type { Fight } from '../../src/combat/fight';
import { BREATH, Breath } from '../../src/duel/breathes';
import { Beats } from '../../src/zone/stories/beats';

const begin = (hp: number) => {
  const extras = new Set<Extra>(), heard: string[] = [], fighter = { hp, maxHp: 1000, alive: true }, foes: { alive: boolean; awake: boolean; den: string }[] = [], fight = { fighter, foes } as unknown as Fight, breath = new Breath(fight, { extras, sound: (id: string) => { heard.push(id); } } as unknown as Game);
  return { fighter, foes, heard, extras, comes: (den = '') => { foes.push({ alive: true, awake: true, den }); }, goes: (p: Pick<Playing, 'beat'> | undefined, secs: number) => { for (let t = 0; t < secs; t += 1 / 60) { breath.tick(p); for (const e of [...extras]) e.tick!(1 / 60); } } };
};
it('lifts him to three fifths once somebody stands against him, bit by bit, and only once a beat', () => {
  const g = begin(10), p = { beat: 'dark' }; g.goes(p, 3); expect(g.fighter.hp, 'nobody is there yet').toBe(10); g.comes(); g.goes(p, BREATH.secs / 2); expect(g.fighter.hp).toBeGreaterThan(200); expect(g.fighter.hp).toBeLessThan(400);
  g.goes(p, 3); expect(g.fighter.hp).toBe(600); expect(g.heard).toEqual(['duel_breath']); g.fighter.hp = 50; g.comes(); g.goes(p, 5); expect(g.fighter.hp, 'the next wave of the same fight').toBe(50); p.beat = 'wheel'; g.goes(p, 5); expect(g.fighter.hp).toBe(600);
});
it('gives nothing a second time to whoever drops out of a beat and begins it again', () => {
  const g = begin(100); g.comes(); g.goes({ beat: 'roofs' }, 4); expect(g.fighter.hp).toBe(600); g.fighter.hp = 90; g.goes(undefined, 1); g.goes({ beat: 'roofs' }, 4); expect(g.fighter.hp).toBe(90); g.goes({ beat: 'temple' }, 4); expect(g.fighter.hp).toBe(600);
});
it('leaves whoever has more, was hurt only in this beat, or walks about the open city', () => {
  const more = begin(700); more.comes(); more.goes({ beat: 'a' }, 4); expect(more.fighter.hp).toBe(700); const hurt = begin(900), p = { beat: 'a' }; hurt.goes(p, 1); hurt.fighter.hp = 100; hurt.comes(); hurt.goes(p, 4); expect(hurt.fighter.hp).toBe(100);
  const free = begin(100); free.comes(); free.goes(undefined, 4); free.goes({}, 4); expect(free.fighter.hp).toBe(100); const gang = begin(100); gang.comes('scrap-dogs'); gang.goes({ beat: 'a' }, 4); expect(gang.fighter.hp, 'a gang of the streets on his way').toBe(100);
});
it('takes a blow that falls meanwhile off what he has, and ends with him', () => { const p = { beat: 'a' }, g = begin(300); g.comes(); g.goes(p, 0.5); g.fighter.hp -= 120; g.goes(p, 4); expect(g.fighter.hp).toBe(480); const dies = begin(100); dies.comes(); dies.goes(p, 0.3); dies.fighter.alive = false; dies.goes(p, 0.1); expect(dies.extras.size).toBe(0); });
it('holds for every mission, 1 to 20: each is played as beats, which say which one is on', () => {
  const dir = 'src/one/stories/city', files = readdirSync(dir).filter((f) => f.endsWith('.ts')).map((f) => readFileSync(`${dir}/${f}`, 'utf8')).filter((s) => s.includes('new Beats('));
  for (let n = 1; n <= 20; n++) {
    const own = files.filter((s) => new RegExp(`ID = 'm${n}'|quest: 'm${n}'`).test(s)); expect(own, `m${n}`).toHaveLength(1); expect(own[0], `m${n}`).toMatch(/\.plays\(\s*(beats|b|all|it\.beats)\.playing/);
    const g = begin(1000), says = (hp: number) => ({ hands: 'all', tick: () => (g.fighter.hp <= hp ? 'done' : 'on'), stop() { /* nothing */ } }) as unknown as Playing, b = new Beats([{ id: `m${n} one`, start: () => says(120) }, { id: `m${n} two`, start: () => says(0) }]); g.comes();
    g.goes(b.playing, 1); g.fighter.hp = 120; b.playing.tick(1 / 60); expect(b.beat).toBe(`m${n} two`); g.goes(b.playing, 4); expect(g.fighter.hp, `m${n}`).toBe(600);
  }
});
