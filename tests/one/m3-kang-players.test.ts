// Who is sent up to Kang, and how it ends for them: those who find out what to do win in a minute or so, and no other way moves him.
import { expect, it } from 'vitest';
import { M } from '../../src/metrics';
import { RULES } from '../../src/one/m3/kang';
import { fights, isNew, learns, stands, WAYS } from './kang-stair';

it('who tries, looks, and then stands still and blocks has him over the sill in a minute or so', async () => {
  for (const [name, way] of [['knows it', stands(0.35)], ['early', stands(1.5)]] as const) {
    const r = await fights(way); console.log('KANG', name, JSON.stringify(r, (k, v) => (k === 'sounds' ? v.length : typeof v === 'number' ? +v.toFixed(2) : v)));
    expect(r.is, name).toBe('done'); expect(r.heel).toBe(RULES.inches); expect(r.shown).toEqual(['door down']); expect(r.t, name).toBeGreaterThan(30); expect(r.t, name).toBeLessThan(95); expect(r.left).toBe(0);
  }
}, 90_000);

it('somebody new finds out what to do, and has him over the sill at the second or third try at the latest', async () => {
  const all: { tries: number; t: number[]; hp: number; told: number }[] = [];
  for (let seed = 1; seed <= 30; seed++) { const t: number[] = []; let tries = 0, hp = 0, told = -1; for (; tries < 4; tries++) { let n = 0; const way = isNew(seed * 10 + tries), r = await fights((s) => { n++; if (s.told && told < 0) told = n / 60; way(s); }, { tries, cap: 200 }); t.push(Math.round(r.t)); hp = r.hp; if (r.is === 'done') break; } all.push({ tries: tries + 1, t, hp: Math.round(hp * 100), told: Math.round(told) }); }
  console.log('NEW', JSON.stringify(all)); const at = (n: number) => all.filter((a) => a.tries === n).length; console.log('NEW of 30, won at the 1st to 4th try', at(1), at(2), at(3), at(4));
  // (about half of them need a second try, and not more)
  expect(all.filter((a) => a.tries <= 3).length).toBeGreaterThanOrEqual(27); expect(at(1)).toBeGreaterThanOrEqual(13); expect(at(1)).toBeLessThanOrEqual(22); expect(Math.max(...all.flatMap((a) => a.t))).toBeLessThan(180);
}, 120_000);
it('the clumsy one, who dodges every other blow, gets there by the third try: what he has lost makes the blows lighter', async () => {
  for (const [name, every] of [['ordinary', 4], ['clumsy', 2]] as const) { const t: string[] = []; let won = false; for (let tries = 0; tries < 3 && !won; tries++) { const r = await fights(learns(every, tries > 0), { tries, cap: 200 }); won = r.is === 'done'; t.push(`${r.is} ${Math.round(r.t)} s ${Math.round(r.hp * 100)} %`); } console.log('TRIES', name, t.join(', ')); expect(won, name).toBe(true); }
}, 60_000);
it.each(Object.keys(WAYS))('%s: he does not move', async (way) => {
  const r = await fights(WAYS[way], { cap: 62 }); console.log('WAY', way, r.is, r.t.toFixed(1), 'heel', r.heel, 'hurts', r.hurts, 'lowest', r.low.toFixed(1));
  expect(r.is).not.toBe('done'); expect(r.least, 'he is past him').toBeGreaterThan(0.2); expect(r.hurts).toBeGreaterThan(2);
}, 60_000);
