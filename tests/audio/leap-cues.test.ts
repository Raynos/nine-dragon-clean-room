// Every kind in foes/kinds/ is heard before it strikes, and so is every leap there is, each brought about for certain.
import { describe, expect, it } from 'vitest';
import { fightCues, WARNING } from '../../src/audio/fight-cues';
import { RECIPES } from '../../src/audio/sfx';
import type { PlayOpts, SfxId } from '../../src/audio/types';
import { KINDS } from '../../src/foes/data';
import type { Foe } from '../../src/foes/foe';
import { OWN, OWN_IDS } from '../../src/foes/kinds';
import { box } from '../bot';
import type { Ring } from '../combat/ring';
import { yard } from '../foes/yard';

interface Heard { id: SfxId; t: number; o: PlayOpts }
const listen = (r: Ring): Heard[] => { const out: Heard[] = []; fightCues(r.fight, { play: (id, o = {}) => out.push({ id, t: r.fight.time + (o.delay ?? 0), o }) }); return out; };
const run = (r: Ring, secs: number, until: () => boolean = () => false): void => { r.run(secs, () => { r.fighter.hp = 1e6; return until(); }); };

/** what was told and not heard as it should be: at once, from the foe, and the right one */
function amiss(r: Ring, heard: Heard[]): string[] {
  const tells = r.of('tell'), warnings = heard.filter((h) => h.id.startsWith('tell_'));
  if (warnings.length !== tells.length) return [`${tells.length} told, ${warnings.length} heard`];
  return tells.flatMap((e, i) => {
    const { attack, strikeAt } = e.tell, h = warnings[i], late = h.t - e.t;
    return h.id === WARNING[attack.strike] && h.o.pos && late < 0.2 && strikeAt - h.t > 0.3 ? [] : [`${attack.id}: ${h.id}, ${late.toFixed(2)} s late, ${(strikeAt - h.t).toFixed(2)} s before the blow`];
  });
}

/** it has a light, and no blow */
const UNARMED = new Set(['watcher']);
describe('the warnings of the kinds in foes/kinds/', () => {
  it('all but the watcher have a blow', () => { expect(OWN_IDS.filter((id) => !OWN[id].attacks.length)).toEqual([...UNARMED]); });
  it('watcher: its light is heard when it finds him, long before he is marked', async () => {
    const y = await yard({ level: 8 }), heard = listen(y);
    y.add('watcher', 0, -9, 53);
    run(y, 12, () => y.of('marked').length > 0);
    const at = y.of('marked')[0].t, h = heard.filter((x) => x.id === WARNING.mark).at(-1)!;
    expect(at - h.t).toBeGreaterThan(1);
    expect(h.o.pos).toBeDefined();
  });
  it('each of them alone is heard before every blow', async () => {
    const wrong: string[] = [];
    for (const id of OWN_IDS.filter((x) => !UNARMED.has(x))) {
      const y = await yard({ level: 8 }), heard = listen(y);
      y.add(id, 0, -6);
      run(y, 15);
      const bad = [...(y.of('tell').length ? [] : ['never struck']), ...amiss(y, heard)];
      if (bad.length) wrong.push(`${id}: ${bad.join('; ')}`);
    }
    expect(wrong).toEqual([]);
  }, 120_000);
});

const LEDGE = box(3.4, 52.5, -3, 1, 2.5, 1), up = { x: 2.8, y: 55, z: -2.6 };
const LEAPS: Record<string, { boxes?: ReturnType<typeof box>[]; foe: (y: Awaited<ReturnType<typeof yard>>) => Foe }> = {
  painted_knife: { boxes: [LEDGE], foe: (y) => y.fight.spawn('painted_knife', 6, up, { perch: true }) },
  visor_blade: { boxes: [LEDGE], foe: (y) => y.fight.spawn('visor_blade', 6, up, { perch: true }) },
  red_mask: { foe: (y) => y.fight.spawn('red_mask', 6, { x: 0, y: 50, z: -9 }) },
  dropper: { boxes: [box(-3, 53.8, -3, 1, 0.2, 1), box(8, 53.8, -8, 1, 0.2, 1)], foe: (y) => {
    for (const [x, z] of [[-3, -3], [8, -8]]) y.field.perches.push({ at: { x, y: 54, z }, foot: { x, y: 50, z } });
    return y.add('dropper', -3, -3, 54);
  } },
};

describe('leaps', () => {
  it('nobody else can leap: a new one needs a place in this test', () => {
    const leap = (k: { id: string; attacks: readonly { strike: string }[] }) => k.attacks.some((a) => a.strike === 'leap');
    expect([...Object.values(KINDS), ...Object.values(OWN)].filter(leap).map((k) => k.id).sort()).toEqual(Object.keys(LEAPS).sort());
  });
  it.each(Object.keys(LEAPS))('%s: the leap comes, and its warning is heard at full loudness, from where he is', async (id) => {
    const { boxes, foe } = LEAPS[id], y = await yard({ level: 6, boxes }), heard = listen(y), f = foe(y);
    f.wake();
    const leapt = () => y.of('tell').some((e) => e.tell.attack.strike === 'leap');
    run(y, 12, leapt);
    expect(leapt()).toBe(true);
    run(y, 0.3);
    expect(amiss(y, heard)).toEqual([]);
    const at = heard.find((h) => h.id === 'tell_leap')!.o.pos!, h = y.hero.pos;
    expect(Math.hypot(at.x - h.x, at.y - h.y - 1.6, at.z - h.z)).toBeLessThanOrEqual(RECIPES.tell_leap.ref!);
  });
});
