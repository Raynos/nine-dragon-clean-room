import { expect, it } from 'vitest';
import { SURGERY, SURGERY_DEN } from '../../src/chapter/surgery';
import type { FightEvent } from '../../src/combat/events';
import type { Vec } from '../../src/core/hook';
import type { Foe } from '../../src/foes/foe';
import { read, write } from '../../src/game/save';
import { freshSave } from '../../src/game/state';
import { theatreInterior, breakers } from '../../src/places/stack/theatre';
import { M } from '../../src/metrics';
import { walk } from './walk';

type Play = Awaited<ReturnType<typeof walk>>;
const id = 'the-surgeon';
const range = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const blow = { amount: 9000, poise: 4, knock: 0, heavy: true, dx: 0, dz: -1 };
it('fades the outage at the doors and leaves the levels above and below lit', () => {
  const at = (x: number, z: number, y = 220) => theatreInterior({ x, z, y });
  expect(at(42, -66)).toBe(1);
  for (const [x, z] of breakers) expect(at(x, z)).toBeGreaterThan(.98);
  expect(at(42, -53.25)).toBeCloseTo(.5);
  expect(at(42, -52)).toBe(0);
  expect(at(27, -66)).toBe(0);
  expect(at(42, -66, 228)).toBe(0);
  expect(at(42, -66, 215)).toBe(0);
});

async function start() {
  const fixture = await walk('surgery plan'), save = freshSave(), quest = fixture.game.log.get(id);
  save.quests.done.push('dead-drop', 'price-on-your-arm', 'red-pole', 'eighteen-down');
  save.quests.flags.push('bounty', 'market-open', 'steps-open', 'ward-open');
  save.quests.on[id] = quest.steps.findIndex((s) => s.goal.do === 'fight' && s.goal.den === SURGERY_DEN);
  expect(save.quests.on[id]).toBeGreaterThanOrEqual(0);
  save.progress.level = 4;
  save.spot = { at: { ...SURGERY.mask, z: SURGERY.mask.z + 3.3 }, on: 'taiping-ward:mask' };
  const s = await walk('surgery in darkness', save);
  s.tick(15);
  return s;
}
function place(s: Play, p: Vec) { s.hero.teleport({ ...p, y: p.y + .1 }); s.tick(10); }
function until(s: Play, secs: number, check: () => boolean): void {
  for (let i = 0; i < secs / M.tick && !check(); i++) s.tick();
  expect(check(), JSON.stringify({ hero: s.hero.pos, state: s.game.chapter!.surgery.state })).toBe(true);
}
function parry(s: Play, foe: Foe, timing: number) {
  foe.hold(0);
  place(s, { ...foe.pos, z: foe.pos.z + 2.5 });
  foe.hold(0);
  const attack = foe.boss!.parts[0].attacks.find((a) => a.id === 'mask_sweep')!;
  foe.begin(attack, s.game.fight.time + 1);
  const tell = foe.act!.tell;
  until(s, 1, () => tell.strikeAt - s.game.fight.time <= timing);
  s.hand.tap('parry');
  until(s, .38, () => tell.struck);
}

it('keeps the emergency silhouette, moves through physically reachable dark lanes, and cuts a route when its lamp is restored', async () => {
  const s = await start(), { game } = s, surgery = game.chapter!.surgery;
  expect(surgery.state.phase).toBe('emergency');
  expect(surgery.state.beams.some((b) => b.on)).toBe(true);
  expect(surgery.state.blackout).toBe(false);
  const steps: Extract<FightEvent, { type: 'mask_step' }>[] = [];
  game.fight.on((e) => { if (e.type === 'mask_step') steps.push(e); });
  for (let i = 0; i < 20 / M.tick && !steps.length; i++) {
    game.fight.fighter.hp = game.fight.fighter.maxHp;
    s.tick();
  }
  expect(surgery.state.phase).toBe('blackout');
  expect(steps.length).toBeGreaterThan(0);
  const { lane, at } = steps[0], lamp = SURGERY.lanes[lane];
  expect(s.nav.nearest(at, .8)).toBeTruthy();
  expect(surgery.state.lamps[lane].lit).toBe(false);
  expect(s.nav.path(lamp.reset, lamp.flank, 1800)).toBeTruthy();
  place(s, lamp.reset);
  expect(game.prompt?.text).toBe(`Reconnect the ${lamp.name} lamp`);
  s.hand.press('interact');
  s.tick(38);
  s.hand.release('interact');
  expect(surgery.state.lamps[lane].lit).toBe(true);
  expect(surgery.state.beams[lane].fixed).toBe(true);
  const count = steps.length;
  s.tick(90);
  expect(steps.slice(count).some((e) => e.lane === lane)).toBe(false);
}, 30000);

it('distinguishes an ordinary parry from a precise mask break and restores that checkpoint after death and reload', async () => {
  const s = await start(), { game } = s, { fight } = game, surgery = game.chapter!.surgery;
  const foe = fight.dens.of(SURGERY_DEN)[0], heard: FightEvent[] = [];
  expect(foe.boss?.name).toBe('Red Mask');
  fight.on((e) => { if (e.type === 'parry' || e.type === 'mask_crack') heard.push(e); });
  parry(s, foe, .22);
  expect(heard).toContainEqual(expect.objectContaining({ type: 'parry', precise: false }));
  expect(foe.maskCracked).toBe(false);
  expect(foe.hit(blow).killed).toBe(false);
  expect(surgery.state.needsParry).toBe(true);
  s.tick(42);
  parry(s, foe, .065);
  expect(heard).toContainEqual(expect.objectContaining({ type: 'parry', precise: true }));
  expect(heard.filter((e) => e.type === 'mask_crack')).toHaveLength(1);
  expect(foe.maskCracked).toBe(true);
  expect(fight.boss.part).toBe(1);
  expect(surgery.state.phase).toBe('revealed');
  const before = { ...foe.pos };
  s.tick(60);
  expect(range(foe.pos, before)).toBeGreaterThan(1);
  fight.revive({ ...SURGERY.clinic });
  place(s, { ...SURGERY.mask, z: SURGERY.mask.z + 3 });
  const retry = fight.dens.of(SURGERY_DEN)[0];
  expect(retry).not.toBe(foe);
  expect(retry.maskCracked).toBe(true);
  expect(retry.hp).toBeLessThan(retry.maxHp * .56);
  const saved = read(write(game.kept()));
  if (!saved || saved === 'newer') throw Error('lost revealed-mask save');
  const next = await walk('revealed-mask checkpoint', saved.save);
  place(next, { ...SURGERY.mask, z: SURGERY.mask.z + 3 });
  expect(next.game.log.flag('mask-cracked')).toBe(true);
  const resumed = next.game.fight.dens.of(SURGERY_DEN)[0];
  expect(resumed.maskCracked).toBe(true);
  expect(resumed.hp).toBeLessThan(resumed.maxHp * .56);
  expect(resumed.hit(blow).killed).toBe(true);
  next.tick();
  expect(next.game.fight.dens.cleared(SURGERY_DEN)).toBe(true);
  const after = next.game.chapter!.surgery.state;
  expect(after.phase).toBe('cleared');
  expect(after.blackout).toBe(false);
  expect(after.beams.some(beam => beam.on)).toBe(false);
  expect(next.game.log.flag('surgery-mask-beaten')).toBe(true);
}, 30000);

it('does not change the legacy Red Mask when sent to an unrelated fight', async () => {
  const s = await start(), f = s.game.fight.spawn('red_mask', 4, SURGERY.clinic, { boss: true, den: 'legacy-ward' });
  expect(f.boss).toBeNull();
  expect(f.rank).toBe('elite');
  expect(f.maskCracked).toBe(false);
});
