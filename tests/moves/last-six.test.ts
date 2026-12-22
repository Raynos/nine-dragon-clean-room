// The last six lessons, one at a time: what each does, what the same press does without it, and which blow of Zhen's it answers.
import { describe, expect, it } from 'vitest';
import { angDiff } from '../../src/core/rng';
import type { Foe } from '../../src/foes/foe';
import { CHARGE } from '../../src/moves/arts/draw';
import { zhen, type Cut } from '../../src/moves/zhen';
import { BLOW, ground, knowing, man, type Ground } from './ground';

const at = (g: Ground, f: Foe, x = 0, y = 0) => { g.look.yaw = Math.atan2(f.pos.x - g.hero.pos.x, f.pos.z - g.hero.pos.z) - Math.PI; g.hand.move.x = x; g.hand.move.y = y; };
const clean = (g: Ground) => g.of('hit').filter((e) => !e.hit.blocked).length;
const back = (g: Ground, f: Foe) => Math.abs(angDiff(f.facing, Math.atan2(g.hero.pos.x - f.pos.x, g.hero.pos.z - f.pos.z)));
const her = async (ids: string[], cut: Cut, z = -2.4) => { const g = await ground(knowing(...ids)), f = g.put(zhen([cut]), 0, z); at(g, f); return { g, f }; };

describe('the Break', () => {
  const heavy = async (ids: string[], a = BLOW) => {
    const g = await ground(knowing(...ids)), f = g.put(man([a]), 0, -2.3); at(g, f);
    g.warned(f, 0.2); const hp = g.fighter.hp; g.hand.tap('heavy'); g.run(0.9);
    return { g, f, lost: hp - g.fighter.hp };
  };
  it('takes one light blow at a quarter of its harm, and lands', async () => {
    const w = await heavy(['break']), o = await heavy([]);
    expect(w.g.did).toEqual(['break']); expect(clean(w.g)).toBe(1);
    expect(o.g.did).toEqual([]); expect(clean(o.g)).toBe(0);
    expect(w.lost).toBeGreaterThan(0); expect(w.lost).toBeLessThan(o.lost * 0.4);
  });
  it('does not take a heavy one', async () => { expect((await heavy(['break'], { ...BLOW, heavy: true })).g.did).toEqual([]); });
  it('goes through Zhen\'s sword', async () => {
    for (const [ids, n] of [[['break'], 1], [[], 0]] as const) { const { g, f } = await her([...ids], 'cut', -2.3); g.warned(f, 0.2); g.hand.tap('heavy'); g.run(0.9); expect(clean(g)).toBe(n); }
  });
});

describe('the Turn', () => {
  const parry = async (ids: string[], lean: number, held = false) => {
    const g = await ground(knowing(...ids)), f = g.put(man([BLOW]), 0, -2.3); at(g, f);
    g.warned(f, 0.1); if (held) at(g, f, lean, 0); g.hand.tap('parry'); g.until(() => g.of('parry').length > 0, 1);
    g.run(0.05); at(g, f, lean, 0); g.run(0.25); g.hand.move.x = 0;
    return { g, f };
  };
  it('sends whoever struck half round, and his back takes the cut', async () => {
    const { g, f } = await parry(['turn'], 1);
    expect(g.did).toEqual(['turn']); expect(back(g, f)).toBeGreaterThan(2.4);
    g.hand.tap('attack'); g.run(0.4); expect(g.of('hit')[0].hit.behind).toBe(true);
  });
  it('is not a walk he was already in, nor anything before Captain Yip', async () => {
    expect((await parry(['turn'], 1, true)).g.did).toEqual([]);
    const { g, f } = await parry([], 1); expect(g.did).toEqual([]); expect(back(g, f)).toBeLessThan(1);
  });
  it('turns Zhen on her own cut', async () => {
    const { g, f } = await her(['turn'], 'cut'); g.warned(f, 0.1); g.hand.tap('parry'); g.until(() => g.of('parry').length > 0, 1); g.run(0.05); at(g, f, 1); g.run(0.2);
    at(g, f); g.hand.tap('attack'); g.run(0.4); expect([g.did, clean(g) > 0]).toEqual([['turn'], true]);
  });
});

describe('the Change', () => {
  const two = async (ids: string[], side: number) => {
    const g = await ground(knowing(...ids)), f = g.put(man([{ ...BLOW, from: [9, 10] }]), 0, -2); at(g, f);
    g.hand.tap('attack'); g.until(() => (g.fighter.act?.t ?? 0) >= g.fighter.act!.move.next - 0.02, 1); at(g, f, side); g.hand.tap('attack'); g.run(0.6);
    return { g, f };
  };
  it('brings the second cut in from their left', async () => {
    const { g, f } = await two(['change'], 1);
    expect(g.did).toEqual(['change']);
    const h = g.of('hit').find((e) => e.hit.move === 'change')!.hit;
    expect(angDiff(f.facing, Math.atan2(-h.dx, -h.dz))).toBeGreaterThan(1);
  });
  it('forgives a press that comes when the first cut is just over, and not one long after', async () => {
    for (const [late, did] of [[0.1, ['change']], [0.5, []]] as const) {
      const g = await ground(knowing('change')), f = g.put(man([{ ...BLOW, from: [9, 10] }]), 0, -2); at(g, f);
      g.hand.tap('attack'); g.run(0.1); at(g, f, 1); g.until(() => !g.fighter.act, 1); g.hand.move.x = 0; g.run(late); at(g, f, 1); g.hand.tap('attack'); g.run(0.3);
      expect(g.did).toEqual(did);
    }
  });
  it('needs the stick to a side, and Doctor Lin', async () => { expect((await two(['change'], 0)).g.did).toEqual([]); expect((await two([], 1)).g.did).toEqual([]); });
  it('comes round Zhen\'s sword, where the ordinary second cut meets it', async () => {
    for (const [ids, n] of [[['change'], true], [[], false]] as const) {
      const { g, f } = await her([...ids], 'long', -2); g.hand.tap('attack'); g.until(() => (g.fighter.act?.t ?? 0) >= g.fighter.act!.move.next - 0.02, 1); at(g, f, 1); g.hand.tap('attack'); g.run(0.35);
      expect(clean(g) > 0).toBe(n);
    }
  });
});

describe('the Pull', () => {
  const hook = async (ids: string[]) => {
    const g = await ground(knowing(...ids)), f = g.put(man([{ ...BLOW, reach: 5, from: [0, 7] }]), 0, -4.5); at(g, f);
    g.warned(f, 0.4); g.hand.tap('grapple'); g.run(0.6);
    return { g, f };
  };
  it('takes him past whoever is coming, and round behind them', async () => {
    const { g, f } = await hook(['pull']);
    expect([g.did, g.of('hurt').length]).toEqual([['pull'], 0]);
    expect(back(g, f)).toBeGreaterThan(2); expect(g.m.to(f).gap).toBeLessThan(2.2); expect(g.hero.grounded).toBe(true);
  });
  it('before Old Sze the hook brings a light man to him instead, face to face', async () => { const { g, f } = await hook([]); expect(g.did).toEqual([]); expect(back(g, f)).toBeLessThan(0.6); });
  it('goes past Zhen\'s long thrust to her open back', async () => {
    for (const [ids, n] of [[['pull'], true], [[], false]] as const) { const { g, f } = await her([...ids], 'long', -4.2); g.warned(f, 0.35); g.hand.tap('grapple'); g.run(0.45); at(g, f); g.hand.tap('attack'); g.run(0.4); expect(clean(g) > 0).toBe(n); }
  });
});

describe('the Drop', () => {
  const fall = async (ids: string[], z = -1) => { const g = await ground(knowing(...ids)), f = g.put(man([{ ...BLOW, from: [9, 10] }]), 0, z); g.hero.teleport({ x: 0, y: 56, z: 0 }); g.run(0.1); g.hand.tap('attack'); g.run(1.2); return { g, f }; };
  it('is his whole fall in one cut, and only a cut in the air before Siu', async () => {
    const w = await fall(['drop']), o = await fall([]);
    expect(w.g.did).toEqual(['drop']); expect(w.g.of('drop_strike')).toHaveLength(1); expect(o.g.of('drop_strike')).toHaveLength(0);
  });
  it('comes down on Zhen from over her sword', async () => { const { g } = await her(['drop'], 'long', -1); g.hero.teleport({ x: 0, y: 56, z: 0 }); g.run(0.1); g.hand.tap('attack'); g.run(1.2); expect(clean(g)).toBeGreaterThan(0); });
});

describe('the Draw', () => {
  const hold = async (ids: string[], secs: number) => { const g = await ground(knowing(...ids)), f = g.put(man([{ ...BLOW, from: [9, 10] }]), 0, -2.6); at(g, f); g.hand.press('heavy'); g.run(secs); g.hand.release('heavy'); g.run(1.2); return { g, f }; };
  it('held all the way hits far harder than the heavy blow; let go early it is the heavy blow', async () => {
    const harm = async (ids: string[], secs: number) => (await hold(ids, secs)).g.of('hit').reduce((n, e) => n + e.hit.amount, 0);
    const all = await harm(['draw'], CHARGE.full + 0.6), early = await harm(['draw'], 0.1), plain = await harm([], 0.1);
    expect(early).toBeCloseTo(plain); expect(all).toBeGreaterThan(plain * 1.4);
    expect((await hold([], CHARGE.full + 0.6)).g.did).toEqual([]);
  });
  it('goes through Zhen while she waits', async () => {
    for (const [ids, n] of [[['draw'], true], [[], false]] as const) { const { g } = await her([...ids], 'turning', -4.6); g.fight.foes[0].hold(3); g.hand.press('heavy'); g.run(CHARGE.full + 0.6); g.hand.release('heavy'); g.run(0.5); expect(clean(g) > 0).toBe(n); }
  });
});

describe('the blow that a lesson opened', () => {
  it('holds them both, throws her off, and does not move her; any other blow does none of it', async () => {
    for (const ids of [['drop'], []]) {
      const { g, f } = await her(ids, 'long', -1), z = f.pos.z; g.hero.teleport({ x: 0, y: 56, z: 0 }); g.run(0.1); g.hand.tap('attack'); g.until(() => g.hero.grounded, 2);
      const lands = g.told.filter((e) => e.type === 'lands'); g.run(0.4);
      expect([lands.length, g.of('stagger').length]).toEqual(ids.length ? [1, 1] : [0, 0]);
      // (he comes down between her and where he began: away from him is along -z)
      if (ids.length) expect(z - f.pos.z).toBeLessThan(0.002);
    }
  });
});
