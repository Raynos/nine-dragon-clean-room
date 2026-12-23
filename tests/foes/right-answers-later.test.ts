// right-answers.test.ts, for the bosses of missions 9 to 14: whoever does what the sign says while it is lit is not hurt by that blow.
import { describe, expect, it } from 'vitest';
import { Hand } from '../../src/combat/bot';
import { WAYS, zhenOneHand, type OneHand } from '../../src/duel/zhen';
import { open, type Bout } from '../../src/kit/bout';
import { block } from '../../src/kit/grey';
import { M } from '../../src/metrics';
import { WALK } from '../../src/districts/first-station-wheels/where';
import { YipFight } from '../../src/one/m12/yip';
import { LinFight } from '../../src/one/m14/lin';
import { MokFight } from '../../src/one/m17/mok';
import { LoFight } from '../../src/one/m10/lo';
import { SungFight } from '../../src/one/m9/sung';
import { Ropes } from '../../src/foes/bosses/tsang';
import { fokIn } from '../../src/foes/bosses/fok';
import { szetoIn } from '../../src/foes/bosses/szeto';
import { yeungIn } from '../../src/foes/bosses/yeung';
import { yiuIn } from '../../src/foes/bosses/yiu';
import { ring } from '../combat/ring';
import { plays } from './answering';

const V = (x: number, z: number) => ({ x, y: 0, z }), LONG = { timeout: 100_000 };
/** an empty room so wide, and he at its near end */
const room = (id: string, level: number, x: number, z: number, more: readonly ReturnType<typeof block>[] = []) => ({ id, level, yard: () => ({ solids: [block(-x, x, -1, 0, -z, z, 'floor'), block(-x - 0.5, -x, 0, 3.4, -z, z), block(x, x + 0.5, 0, 3.4, -z, z), block(-x, x, 0, 3.4, -z - 0.5, -z), block(-x, x, 0, 3.4, z, z + 0.5), ...more], spawn: V(0, z - 2), facing: Math.PI }) }) as unknown as Bout;
const hands = () => ({ hand: new Hand(), look: { yaw: 0, pitch: 0 } });

describe('what the sign says is true, later on', () => {
  it('of Lady Sung: of a row only the blow that is meant', LONG, async () => {
    const s = await open(room('sung', 9, 7, 6), 7), h = hands(), w = new SungFight(s.fight, { bet: 1, at: V(0, -1), tables: [] });
    plays({ fight: s.fight, foe: () => w.foe, ...h, tick: () => { s.fight.tick(h.hand, h.look); w.tick(); }, far: [2.3] }, 120, ['meant'], 4); expect(w.state).toBe('on');
  });
  it('of Master Lo, with the dull iron, the black and the one she took from the wall', LONG, async () => {
    for (const [stage, ids] of [[1, ['one', 'two', 'three']], [2, ['black']], [3, ['flick', 'push']]] as const) {
      const s = await open(room('lo', 10, 7, 7), 7), h = hands(), w = new LoFight(s.fight, { at: V(0, -1.5), rack: V(0, -6.2), trough: V(-3.6, -5.6), wall: V(3.4, -6.4), half: 0.97, plates: [V(20, 20)] }); if (stage > 1) w.breaks(); if (stage > 2) w.takes();
      // (bright iron has no such word: that one is folded)
      plays({ fight: s.fight, foe: () => w.foe, ...h, tick: () => { if (stage === 1) { w.dulled = 0; if (w.mind.look.iron === 'soft') w.mind.look.iron = 'dull'; } s.fight.tick(h.hand, h.look); w.tick(); w.foe.hp = w.foe.maxHp; }, far: [2.4, 1.5] }, 60, ids, 4); w.stop();
    }
  });
  it('of Captain Yip, with the pike and the shaft, and with all her weight', LONG, async () => {
    for (const last of [false, true]) {
      const { hx, near } = WALK, s = await open(room('yip', 12, hx, near + 1), 7), h = hands(), w = new YipFight(s.fight, { at: WALK.at, doors: WALK.doors, gaps: WALK.gaps, tries: 0 }); if (last) w.child = true;
      plays({ fight: s.fight, foe: () => w.foe, ...h, tick: () => { s.fight.tick(h.hand, h.look); w.tick(); w.foe.hp = last && w.stage < 3 ? 1 : w.foe.maxHp; }, far: last ? [4.6, 3.4] : [3.4, 1.4], busy: () => { if (w.leans) h.hand.move.y = -1; return !!w.leans; } }, 90, last ? ['long'] : ['thrust', 'shaft'], 4); w.stop();
    }
  });
  it('of Mrs Yiu, on a floor that is light and heavy by turns', LONG, async () => {
    for (const round of [1, 3] as const) {
      const r = await ring({ level: 5, seed: 7, at: { x: 0, y: 50, z: 1 } }), h = hands(), { foe, yiu } = yiuIn(r.fight, 5, { x: 0, y: 50, z: -1.6 }, 0, { ropes: new Ropes(r.fight.phys, { x: 0, y: 50, z: 0 }, 0, 3.7), knees: () => h.hand.heldFor('parry') }); foe.wake(); r.fight.tick(h.hand, h.look);
      while (yiu.round < round) { yiu.open = 1; foe.hit({ amount: foe.maxHp, poise: 1, knock: 0, heavy: false, dx: 0, dz: -1 }); }
      plays({ fight: r.fight, foe: () => foe, ...h, tick: () => { r.fight.tick(h.hand, h.look); foe.hp = foe.maxHp; }, far: [1.8] }, 100, round === 1 ? ['hook', 'butt'] : ['hook', 'brake'], 4);
    }
  });
  it('of Fok, out of the dark and with his shutter', LONG, async () => {
    for (const round of [1, 2] as const) {
      const r = await ring({ level: 12, seed: 7, at: { x: 0, y: 50, z: 1 } }), h = hands(), { foe, fok } = fokIn(r.fight, 12, { x: 0, y: 50, z: -2 }, 0, { windows: [] }); foe.wake(); r.fight.tick(h.hand, h.look);
      while (fok.round < round) foe.hit({ amount: foe.maxHp * 9, poise: 1, knock: 0, heavy: false, dx: 0, dz: -1 });
      plays({ fight: r.fight, foe: () => foe, ...h, tick: () => { r.fight.tick(h.hand, h.look); foe.hp = foe.maxHp; }, far: [3] }, 100, round === 1 ? ['stave', 'sweep'] : ['glare'], 4);
    }
  });
  it('of Szeto, one high, one at the feet, and the tongs', LONG, async () => {
    const r = await ring({ level: 14, seed: 7, at: { x: 0, y: 50, z: 1 } }), h = hands(), { foe, szeto } = szetoIn(r.fight, 14, { x: 0, y: 50, z: -2 }, 0, { forge: { x: 0, y: 50, z: -2 }, beams: [{ x: 0, y: 53, z: -4 }] }); foe.wake(); r.fight.tick(h.hand, h.look); r.fight.tick(h.hand, h.look); expect(szeto.round).toBe(2);
    plays({ fight: r.fight, foe: () => foe, ...h, tick: () => { r.fight.tick(h.hand, h.look); foe.hp = foe.maxHp; }, far: [2.4] }, 110, ['high', 'low', 'tongs'], 4);
  });
  it('of Yeung, with his cup and without it', LONG, async () => {
    for (const round of [1, 3] as const) {
      const r = await ring({ level: 16, seed: 7, at: { x: 0, y: 50, z: 1 } }), h = hands(), { foe, yeung } = yeungIn(r.fight, 16, { x: 0, y: 50, z: -2 }, 0, { table: { x: 3, y: 50, z: -2 }, ways: [] }); foe.wake(); r.fight.tick(h.hand, h.look);
      while (yeung.round < round) foe.hit({ amount: foe.maxHp * 9, poise: 1, knock: 0, heavy: false, dx: 0, dz: -1 });
      plays({ fight: r.fight, foe: () => foe, ...h, tick: () => { r.fight.tick(h.hand, h.look); foe.hp = foe.maxHp; }, far: [2.2] }, 100, round === 1 ? ['long', 'turn'] : ['first', 'second', 'third'], 4);
    }
  });
  it('of Doctor Lin, while both his hands are his own', LONG, async () => {
    const s = await open(room('lin', 14, 5.5, 5), 7), h = hands(), w = new LinFight(s.fight, { at: V(0, -1.5), table: { x: 0, z: -4, hx: 0.1, hz: 0.1 } });
    plays({ fight: s.fight, foe: () => w.foe, ...h, tick: () => { s.fight.tick(h.hand, h.look); w.tick(); w.foe.hp = w.foe.maxHp; }, far: [1.8] }, 120, ['cut'], 6); expect(w.stage).toBe(1);
  });
  it('of General Mok, with the right hand, with the left, and with both', LONG, async () => {
    for (const from of ['cut', 'hers'] as const) {
      const s = await open(room('mok', 17, 7, 7), 7), h = hands(), w = new MokFight(s.fight, { at: V(0, -1), tries: 0, from }); if (from === 'hers') w.goes();
      plays({ fight: s.fight, foe: () => w.foe, ...h, tick: () => { s.fight.tick(h.hand, h.look); w.tick(); w.foe.hp = w.foe.maxHp; }, far: [2.8] }, 120, from === 'cut' ? ['cut'] : ['hers'], 4); expect(w.state).toBe('on');
    }
  });
  it('of Zhen with one hand, in all of her fights', LONG, async () => {
    for (const id of Object.keys(WAYS) as (keyof typeof WAYS)[]) {
      const r = await ring({ seed: 7 }), foe = r.fight.spawn('cleaver_boy', 1, { x: 0, y: 50 + M.bodySkin, z: -4 }, { own: zhenOneHand(WAYS[id], () => {}), facing: 0 }), h = hands(); foe.wake();
      plays({ fight: r.fight, foe: () => foe, ...h, tick: () => r.fight.tick(h.hand, h.look), far: [2.4, 4] }, 45, ['across'], 1); expect((foe.mind as OneHand).phase).toBeTruthy();
    }
  });
});
