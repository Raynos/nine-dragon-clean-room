import { describe, expect, it } from 'vitest';
import { RULES, WEAPONS, WEAPON_ORDER, isRanged } from '../../src/combat/data';
import { expectedTier, heroHit, heroHp } from '../../src/combat/balance';
import { card, comparison, gridSheet } from '../../src/game/bag';
import { BASE_IDS, newGear, slotOf, wear, wornOf, type Item } from '../../src/game/items';
import { fitting, totals } from '../../src/game/loadout';
import { EDGE, newProgress } from '../../src/game/progress';
import { LINING } from '../../src/game/shop';

describe('courier equipment previews',()=>{
  it('matches a real swap in each slot, including worn and under-level weapons',()=>{
    const p = {...newProgress(),level:6,edge:2,lining:1};
    const gear = newGear();
    for(const base of BASE_IDS) {
      for (const level of [2,6]) {
        const item: Item = {base, level, grade:2, id:gear.next++};
        gear.bag.push(item);
        const slot = slotOf(item);
        const before = structuredClone(gear);
        const preview = WEAPON_ORDER.map(weapon=>fitting(item,gear,p,weapon));
        const sheet = card(item,gear,p.level,'',p);
        expect(sheet).not.toMatch(/undefined|NaN/);
        expect(gear).toEqual(before);
        expect(wear(gear,item.id)).toBe(true);
        const w = wornOf(gear,p.level);
        if(slot==='coat') expect(preview[0].to).toEqual(heroHp(p.level)+p.lining*LINING+w.health);
        if(slot==='boots') expect(preview[0].to).toBeCloseTo(w.breath);
        if(slot==='module') expect(preview[0].to).toBeCloseTo(100*(RULES.critChance+w.luck));
        for(const [i,key] of WEAPON_ORDER.entries()) {
          if(slot!==(isRanged(key)?'bow':'blade')) continue;
          const expected = heroHit({
            base:WEAPONS[key].base,tier:expectedTier(p.level)+EDGE.tier*p.edge+w[slot],
            heroLevel:p.level,foeLevel:p.level,mul:1,roll:.5,
          });
          expect(preview[i].to).toBe(expected);
        }
        expect(fitting(item,gear,p).delta).toBe(0);
        gear.bag.length=0;
      }
    }
  });
  it('distinguishes perks even at the same grade and without a stat change',()=>{
    const gear = newGear(), p={...newProgress(),level:5};
    gear.worn.module={id:1,base:'sister-lens',level:5,grade:2};
    const item:Item={id:2,base:'sonar-module',level:5,grade:2};
    const html=comparison(item,gear,p);
    expect(html).toContain('Same');
    expect(html).toContain('35% sooner');
    expect(html).toContain('Lose');
    expect(html).toContain('through smoke');
    expect(comparison(gear.worn.module,gear,p)).not.toContain('Lose');
  });
  it('does not display an upgrade arrow when a low-level blade changes no displayed damage',()=>{
    const gear=newGear(),p={...newProgress(),level:6};
    gear.bag=[
      {id:2,base:'rail-jian',level:2,grade:0},
      {id:3,base:'plate-coat',level:6,grade:1},
    ];
    const html=gridSheet(gear,p.level,null,'blade',p);
    expect(html).not.toContain('▲');
    expect(html).not.toContain('data-thing="3"');
    expect(html).toContain('data-thing="2"');
    expect(totals(p,gear).health).toBe(heroHp(6));
  });
});
