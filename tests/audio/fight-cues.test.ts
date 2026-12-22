import { describe, expect, it } from 'vitest';
import { fightCues, WARNING } from '../../src/audio/fight-cues';
import type { PlayOpts, SfxId } from '../../src/audio/types';
import { FOES, KINDS, type KindId } from '../../src/foes/data';
import { box } from '../bot';
import { ring, type Ring } from '../combat/ring';

interface Heard { id: SfxId; t: number; o: PlayOpts }
const listen = (r: Ring): Heard[] => { const out: Heard[] = []; fightCues(r.fight, { play: (id, o = {}) => out.push({ id, t: r.fight.time + (o.delay ?? 0), o }) }); return out; };

describe('the sound of a fight', () => {
  it('the two whistles climb in pitch before the wheels start moving', async () => {
    const r = await ring({ level: 2 }), heard = listen(r);
    r.fight.spawn('cleaver_boy', 2, { x: 0, y: 50, z: -7 }, { variant: 'night_porter' }).wake();
    r.run(5, () => heard.some((h) => h.id === 'cart'));
    const whistles = heard.filter((h) => h.id === 'firework_whistle');
    expect(whistles).toHaveLength(2);
    expect(whistles[1].o.pitch).toBeGreaterThan(whistles[0].o.pitch!);
    expect(heard.find((h) => h.id === 'cart')!.t - whistles[1].t).toBeGreaterThan(1.2);
  });
  it('every way a blow lands has a warning of its own', () => { expect(new Set(Object.values(WARNING)).size).toBe(Object.keys(WARNING).length); });

  it('every telegraph of every foe is heard, at once, from the foe, and none is lost to another', async () => {
    const seen = new Set<string>();
    for (const kinds of [['cleaver_boy', 'cleaver_boy', 'toll_shooter', 'red_pole'], ['painted_knife', 'rope_dart', 'lantern_smoker', 'red_mask'], ['visor_blade', 'visor_gunner', 'lookout', 'neon_hawk'], ['hopper', 'hopper', 'runner']] as KindId[][]) {
      const r = await ring({ level: 6, boxes: [box(3.4, 52.5, -3, 1, 2.5, 1)] }), heard = listen(r);
      r.face(kinds, 6);
      // (and one on a ledge: those on the ground hardly ever leap, and he always does)
      if (kinds[0] === 'painted_knife') r.fight.spawn('painted_knife', 6, { x: 2.8, y: 55, z: -2.6 }, { perch: true }).wake();
      for (let i = 0; i < 40; i++) { r.fighter.hp = 1e6; r.run(1); }
      const tells = r.of('tell'), warnings = heard.filter((h) => h.id.startsWith('tell_'));
      expect(warnings.length).toBe(tells.length);
      expect(tells.length).toBeGreaterThan(5);
      tells.forEach((e, i) => {
        seen.add(e.tell.attack.strike);
        expect(warnings[i].id).toBe(WARNING[e.tell.attack.strike]);
        expect(warnings[i].o.pos).toBeDefined();
        // (the music makes room for a heavy one)
        expect(!!warnings[i].o.hush).toBe(!!e.tell.attack.heavy);
        // late by no more than a warning can be and still be one
        expect(warnings[i].t - e.t).toBeLessThan(0.2);
        expect(e.tell.strikeAt - warnings[i].t).toBeGreaterThan(0.3);
      });
      const last = new Map<SfxId, number>();
      for (const w of warnings) { expect(w.t - (last.get(w.id) ?? -1)).toBeGreaterThan(0.04); last.set(w.id, w.t); }
    }
    expect([...seen].sort()).toEqual([...new Set(Object.values(KINDS).flatMap((k) => k.attacks.map((a) => a.strike)))].sort());
  }, 60000);

  it('the hoppers knock on the beat they move to, one knock for all, and stop with the last of them', async () => {
    const r = await ring({ level: 5 }), heard = listen(r), foes = r.face(['hopper', 'hopper', 'hopper'], 9);
    r.fighter.hp = 1e6; r.run(5);
    const t = heard.filter((h) => h.id === 'hop_beat').map((h) => h.t);
    expect(t.length).toBeGreaterThanOrEqual(8);
    t.slice(1).forEach((x, i) => expect(Math.abs(x - t[i] - FOES.beat)).toBeLessThan(0.02));
    for (const f of foes) r.fight.remove(f);
    const n = heard.length; r.run(2);
    expect(heard.slice(n).filter((h) => h.id === 'hop_beat')).toEqual([]);
  });
});
