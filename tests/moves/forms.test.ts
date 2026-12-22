// The second forms and the finishers. Whichever he can be taught and can wear has to do something: worn, it takes its lesson's
// place, and with nothing behind it he would have lost the lesson and got nothing for it.
import { expect, it } from 'vitest';
import { BOOK, MADE, School } from '../../src/moves/school';
import movesPart from '../../src/zone/parts/moves';
import { BLOW, ground, knowing, man } from './ground';

/** nobody strikes unless it is asked for: this one only stands there */
const STILL = { ...BLOW, from: [90, 91] as const };
const SHIELD = { guard: { arc: 140, through: 0 }, hp: 400, poise: 4000 };
type G = Awaited<ReturnType<typeof ground>>;
const tapped = (g: G, a: 'attack' | 'heavy' | 'dodge' | 'jump' | 'parry', secs: number) => { g.hand.tap(a); g.run(secs); };
/** clean blows of his since the fight began, and on whom */
const clean = (g: G) => g.of('hit').filter((e) => !e.hit.blocked && e.hit.amount > 0).map((e) => e.hit);

/** each one: with the same presses, does it do what only it can, knowing this and nothing else? */
const PROOF: Record<string, (ids: string[]) => Promise<boolean>> = {
  /** a charge stops at his blade */
  sink: async (ids) => {
    const charge = { ...BLOW, heavy: true, strike: 'dash' as const, reach: 0.7, speed: 12, far: 6, from: [0, 6] as const }, g = await ground(knowing(...ids)), f = g.put(man([charge]), 0, -2.4);
    g.look.yaw = 0; g.warned(f, 0.3); g.hand.press('parry'); g.run(0.5);
    return g.of('hurt').length === 0;
  },
  /** out of the open umbrella, on a slant: he is eight metres up, and seven to the side */
  stoop: async (ids) => {
    const g = await ground(knowing(...ids)); g.put(man([STILL], { hp: 400 }), 0, -7);
    g.hero.teleport({ x: 0, y: 58, z: 0 }); g.look.yaw = 0; g.hand.press('jump'); g.run(2, () => g.hero.st === 'glide');
    if (g.hero.st !== 'glide') throw new Error('his umbrella is not open');
    tapped(g, 'attack', 1);
    return clean(g).length === 1 && g.hero.pos.y < 51;
  },
  /** four of them round him, and all four go */
  yoke: async (ids) => {
    const g = await ground(knowing(...ids)); for (const [x, z] of [[0, -1.9], [1.9, 0], [-1.9, 0], [0, 1.9]]) g.put(man([STILL], { hp: 900 }), x, z);
    g.look.yaw = 0; for (let i = 0; i < 3; i++) tapped(g, 'attack', 0.36); tapped(g, 'heavy', 1);
    return new Set(g.of('thrown').map((e) => e.foe)).size === 4;
  },
  /** up behind a shield, and his feet off the floor */
  rise: async (ids) => {
    const g = await ground(knowing(...ids)), f = g.put(man([STILL], SHIELD), 0, -6); g.look.yaw = 0; g.hand.move.y = 1; g.hand.tap('dodge'); g.run(0.2); g.hand.move.y = 0;
    let up = 0; g.hand.tap('heavy'); g.run(1.2, () => { up = Math.max(up, f.pos.y); return false; });
    return up > 51;
  },
  /** two who have not seen him: one cut, one of them, and the other goes on looking at the wall */
  snuff: async (ids) => {
    // (a real den: hurt one of them and they all know. Its box, which wakes them when he steps in, is behind them)
    const foes = [-1.5, -4.5].map((z) => ({ kind: 'cleaver_boy' as const, own: man([STILL], { hp: 200 }), at: { x: 0, y: 50, z }, facing: Math.PI }));
    const g = await ground(knowing(...ids), { dens: [{ id: 'house', name: 'A house', level: 6, box: { min: { x: -1, y: 49, z: -12 }, max: { x: 1, y: 55, z: -10 } }, foes }] }), [a, b] = [...g.fight.foes].sort((x, y) => y.pos.z - x.pos.z);
    if (!a || !b || a.awake) throw new Error('nobody is asleep there');
    g.look.yaw = 0; tapped(g, 'attack', 1);
    return !a.alive && !b.awake && b.alive;
  },
  /** he has a wall at his back, and two seconds in which nothing comes of him */
  wedge: async (ids) => {
    const g = await ground(knowing(...ids), { boxes: [{ x: 0, y: 51.5, z: -3.4, hx: 3, hy: 1.5, hz: 0.5 }] }), f = g.put(man([{ ...BLOW, wind: 0.5, cd: 0.1, recover: 0.2 }], { ...SHIELD, elite: true }), 0, -2.3);
    g.look.yaw = 0; tapped(g, 'heavy', 0.5);
    let acts = 0; g.run(1.7, () => { if (f.act) acts++; return false; });
    return acts === 0 && clean(g).length > 0;
  },
  /** chest to chest with a shield: it opens, and there is room */
  short: async (ids) => {
    const g = await ground(knowing(...ids)), f = g.put(man([STILL], SHIELD), 0, -0.85); g.look.yaw = 0; tapped(g, 'attack', 0.5);
    return f.pos.z < -1.6 && g.of('stagger').some((e) => e.guard);
  },
  /** it was thrown from in front of him, and goes to the one at his right hand */
  toss: async (ids) => {
    const g = await ground(knowing(...ids)), a = g.put(man([{ ...BLOW, strike: 'shot', from: [3, 20], reach: 0.12, speed: 19, far: 24, cd: 9 }]), 0, -8), b = g.put(man([STILL], { hp: 400 }), 7, 0);
    g.look.yaw = 0; g.run(8, () => !!a.act?.tell.struck); g.run(0.24); g.hand.tap('parry'); g.run(1, () => g.of('parry').length > 0); g.hand.move.x = 1; g.run(0.25); g.hand.move.x = 0; g.run(0.5);
    if (!g.of('parry').length) throw new Error('he never met it');
    return clean(g).some((h) => h.foe === b);
  },
  /** it goes by a hand short of him, and the plate opens where the arm is out: one light cut worth three */
  joint: async (ids) => {
    const g = await ground(knowing(...ids)), f = g.put(man([{ ...BLOW, heavy: true, reach: 1, recover: 0.9 }], { hp: 900, elite: true, poise: 40 }), 0, -2.4);
    g.look.yaw = 0; g.run(8, () => !!f.act?.tell.struck); g.run(0.1); tapped(g, 'attack', 0.4);
    return g.of('stagger').some((e) => e.guard) && clean(g).length === 1;
  },
  /** a low sweep, which nobody goes under, and a third of a second after it to cut him in */
  'half-step': async (ids) => {
    const g = await ground(knowing(...ids)), f = g.put(man([{ ...BLOW, low: true, heavy: true, recover: 0.4 }], { hp: 400 }), 0, -2);
    g.look.yaw = 0; g.warned(f, 0.2); g.hand.move.x = 1; g.hand.tap('dodge'); g.run(0.1); g.hand.move.x = 0; g.run(0.12);
    const at = g.fight.time; tapped(g, 'attack', 0.33);
    return g.of('hurt').length === 0 && clean(g).length > 0 && g.fight.time - at < 0.4;
  },
  /** he has a shield to everything in front of him, and looks at where the heavy one should have come from */
  swerve: async (ids) => {
    const g = await ground(knowing(...ids)); g.put(man([STILL], SHIELD), 0, -2.2);
    g.look.yaw = 0; g.hand.tap('heavy'); g.run(0.1); g.hand.move.x = 1; g.hand.tap('dodge'); g.run(0.08); g.hand.move.x = 0; g.run(0.2); tapped(g, 'attack', 0.4);
    return clean(g).length > 0;
  },
  /** the second is seven metres away behind a shield, and the third cut is the long one */
  relay: async (ids) => {
    const g = await ground(knowing(...ids)), a = g.put(man([STILL], { hp: 400 }), 0, -1.8), b = g.put(man([STILL], { ...SHIELD }), 7, -0.6);
    g.look.yaw = 0; g.hand.tap('attack'); g.run(0.2); g.hand.move.x = 1; g.hand.tap('attack'); g.run(0.3); g.hand.move.x = 0; g.run(0.3); tapped(g, 'attack', 0.5);
    const h = clean(g);
    return h[0]?.foe === a && h[1]?.foe === b && h[2]?.move === 'thrust';
  },
};
/** what is wrong with the forms, if these are the ones that are made */
async function wrong(made: ReadonlySet<string>, proofs = PROOF): Promise<string[]> {
  const out: string[] = [];
  for (const f of BOOK.forms) {
    const s = new School(movesPart.fresh(), () => true, BOOK, made), told: string[] = [];
    s.onLearn((e) => told.push(e.move.id));
    if (f.of) s.teach(f.of);
    s.head(f.head); s.catchUp({ past: () => false, done: () => false, heads: [f.head] });
    const worn = f.of ? s.wear(f.of, f.id) === null : s.does(f.id);
    if (s.knows(f.id) || told.includes(f.id) || worn) {
      if (!proofs[f.id]) out.push(`"${f.id}" can be had, and nothing shows that there is a move behind it`);
      else if (!(await proofs[f.id]([f.id]))) out.push(`"${f.id}" does not do it`);
      else if (await proofs[f.id]([])) out.push(`"${f.id}" makes no difference`);
      else if (f.of && (await proofs[f.id]([f.of]))) out.push(`"${f.id}" does no more than "${f.of}"`);
    }
    if (f.of && !s.does(f.of) && !s.does(f.id)) out.push(`with "${f.id}" he has lost "${f.of}"`);
  }
  return out;
}
it('can be had only with a move behind them, and one that the lesson has not got', async () => { expect(await wrong(MADE)).toEqual([]); }, 60_000);
it('there is one for every head, a dozen in all', () => { expect(BOOK.forms.map((f) => f.id).filter((id) => !MADE.has(id))).toEqual([]); expect(MADE.size).toBe(12); });
it('and one without is found out (the pommel, before there was one), and one that is only the lesson again (the Stoop, when it was the Drop)', async () => {
  const { short: _none, ...rest } = PROOF, fall = async (ids: string[]) => { const g = await ground(knowing(...ids)); g.put(man([STILL]), 0, -1); g.hero.teleport({ x: 0, y: 56, z: 0 }); g.run(0.1); tapped(g, 'attack', 1.2); return g.of('drop_strike').length > 0; };
  expect(await wrong(new Set(['short']), rest)).toEqual(['"short" can be had, and nothing shows that there is a move behind it']);
  expect(await wrong(new Set(['stoop']), { stoop: fall })).toEqual(['"stoop" does no more than "drop"']);
}, 30_000);
it('a save that has one in from before gives the lesson back, and the form once it is made', () => {
  const save = movesPart.read({ learned: ['inch', 'short'], worn: { inch: 'short' }, shown: [] }), now = new School(save, () => true, BOOK, new Set(['sink'])), then = new School(save);
  expect([now.does('inch'), now.does('short'), now.forms('inch').length]).toEqual([true, false, 0]);
  expect([then.does('inch'), then.does('short')]).toEqual([false, true]);
});
