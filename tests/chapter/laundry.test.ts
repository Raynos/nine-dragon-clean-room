import { describe, expect, it } from 'vitest';
import { LAUNDRY_LIMIT } from '../../src/chapter/laundry';
import type { Vec } from '../../src/core/hook';
import { read, settleIn, write } from '../../src/game/save';
import { freshSave } from '../../src/game/state';
import { standOn } from '../../src/game/where';
import { world } from '../../src/ground/atlas';
import { vec } from '../../src/ground/city';
import { StackCity } from '../../src/ground/stack';
import type { P3 } from '../../src/places/build';
import { RACK } from '../../src/places/stack/rack';
import { walk } from './walk';

type Walk = Awaited<ReturnType<typeof walk>>;
const at = (p: P3) => vec(world(p));
const race = (w: Walk) => w.game.chapter!.laundry.race;
const timing: P3 = [-90.5, 0, -44.6];
const practice: P3 = [-90.5, 0, -46.4];
const bell: P3 = [2, 5, -44];
const city = new StackCity();

async function begin(p = timing) {
  standOn(city);
  const save = freshSave();
  save.spot = { at: at(p), on: 'dragon-gate-square/S-b' };
  const w = await walk('laundry', save);
  w.tick(20);
  return w;
}

function use(w: Walk, text: string): void {
  w.tick(3);
  expect(w.game.prompt?.text, `${JSON.stringify(w.hero.pos)} · ${w.hero.st}`).toContain(text);
  w.hand.tap('interact');
  w.tick();
}

function move(w: Walk, to: Vec, within = .32): void {
  let d = Infinity;
  for (let i = 0; i < 1_200; i++) {
    const dx = to.x - w.hero.pos.x, dz = to.z - w.hero.pos.z;
    d = Math.hypot(dx, dz);
    if (d <= within) break;
    w.look.yaw = Math.atan2(-dx, -dz);
    w.hand.move.y = d < .75 ? .35 : 1;
    w.tick();
  }
  w.hand.move.y = 0;
  w.tick(10);
  expect(d, `walking to ${JSON.stringify(to)} from ${JSON.stringify(w.hero.pos)}`).toBeLessThanOrEqual(within);
}

function walkTo(w: Walk, to: Vec): void {
  const route = w.nav.path(w.hero.pos, to, 12000);
  expect(route, `route from ${JSON.stringify(w.hero.pos)} to ${JSON.stringify(to)}`).not.toBeNull();
  for (const point of route ?? []) move(w, point, .42);
}

function place(w: Walk, p: P3): void {
  const q = at(p);
  w.hero.teleport({ ...q, y: q.y + .1 });
  w.tick(20);
}

function ontoRack(w: Walk): void {
  const rack = w.rides.get(RACK.id);
  const ring = w.hero.moreHooks(w.hero.eye).find((a) => a.id === RACK.hookId)!;
  const { eye } = w.hero;
  w.look.yaw = Math.atan2(eye.x - ring.x, eye.z - ring.z);
  w.look.pitch = Math.atan2(ring.y - eye.y, Math.hypot(eye.x - ring.x, eye.z - ring.z));
  w.hand.move.y = .25;
  w.tick(18);
  w.hand.move.y = 0;
  w.tick(3);
  expect(w.hero.hook?.id, JSON.stringify(w.hero.pos)).toBe(RACK.hookId);
  w.hand.tap('grapple');
  for (let i = 0; i < 135 && (rack.aboard === null || !w.hero.grounded || w.hero.st !== 'move'); i++) w.tick();
  expect(w.rides.carrying?.spec.id).toBe(RACK.id);
}

describe('Goods Yard laundry run', () => {
  it('uses both rack landings and practises by ladder before coming back for lunch', async () => {
    let w = await walk('rack before lunch');
    w.tick(20);
    const { game } = w, rack = w.rides.get(RACK.id);
    const crank = at(RACK.crank), roof = at(RACK.landing);
    expect(game.directions.sites()).toContainEqual(expect.objectContaining({ name: 'Laundry run', at: at(RACK.timed) }));
    walkTo(w, crank);
    use(w, 'Raise the laundry rack');
    for (let i = 0; i < 450 && rack.at !== 1; i++) w.tick();
    expect(rack.at).toBe(1);
    use(w, 'Call the laundry rack');
    for (let i = 0; i < 450 && rack.at !== 0; i++) w.tick();
    expect(rack.at).toBe(0);
    ontoRack(w);
    use(w, 'Ride to Pigeon Roofs');
    for (let i = 0; i < 450 && rack.at !== 1; i++) w.tick();
    expect(rack.at).toBe(1);
    move(w, roof);
    walkTo(w, at(RACK.radio));
    use(w, 'Tune the rooftop set');
    game.chapter!.signals.tune(956);
    expect(game.chapter!.signals.lock()).toBe(true);
    walkTo(w, at(RACK.ladder));
    use(w, 'Kick down the laundry ladder');

    const saved = read(write(game.kept()));
    if (!saved || saved === 'newer') throw Error('The rooftop save did not read back');
    saved.save.spot.at = settleIn(saved, w.nav);
    w = await walk('rack before lunch', saved.save);
    w.tick(30);
    expect(w.hero.pos.y).toBeCloseTo(roof.y, 1);
    expect(w.game.log.flag('radio-square')).toBe(true);
    expect(w.game.log.flag('shot')).toBe(false);
    expect(w.game.log.tracked()?.quest.id).toBe('dead-drop');
    const returnedRack = w.rides.get(RACK.id);
    walkTo(w, roof);
    use(w, 'Call the laundry rack');
    for (let i = 0; i < 450 && returnedRack.at !== 1; i++) w.tick();
    expect(returnedRack.at).toBe(1);
    move(w, at(RACK.high));
    expect(w.rides.carrying).toBe(returnedRack);
    use(w, 'Ride to the Goods Yard');
    for (let i = 0; i < 450 && returnedRack.at !== 0; i++) w.tick();
    expect(returnedRack.at).toBe(0);
    const low = at(RACK.low);
    move(w, { ...low, x: low.x - 3 });
    expect(w.hero.pos.y).toBeCloseTo(crank.y, 1);
    expect(w.rides.carrying).toBeNull();

    const coins = w.game.progress.save.coins;
    walkTo(w, at(practice));
    use(w, 'Practice the laundry route');
    walkTo(w, at(RACK.foot));
    use(w, 'Climb up the laundry ladder');
    w.tick(285);
    expect(w.hero.pos.y).toBeCloseTo(roof.y, 1);
    expect(race(w).next).toBe('Pass Mei’s rooftop radio');
    walkTo(w, at(RACK.radio));
    expect(race(w).next).toBe('Ring the temple bell');
    walkTo(w, at(RACK.ladder));
    use(w, 'Climb down the laundry ladder');
    w.tick(285);
    walkTo(w, at(bell));
    use(w, 'Ring the temple bell');
    expect(race(w)).toMatchObject({ status: 'finished', best: null });
    expect(w.game.progress.save.coins).toBe(coins);

    walkTo(w, w.game.at('dragon-gate-square:qiao'));
    use(w, 'Sit down with Shan');
    expect(w.game.box?.now?.id).toBe('shan.book');
    expect(w.game.downs).toBe(0);
  });

  it.each([75, 85, 95, 115])('accepts an early second throw onto the rising rack after %i lift ticks', async (pre) => {
    const w = await begin(RACK.crank), { hero, hand } = w, rack = w.rides.get(RACK.id);
    const ring = hero.moreHooks(hero.eye).find(a => a.id === RACK.hookId)!;
    const aim = () => {
      const { eye } = hero;
      w.look.yaw = Math.atan2(eye.x - ring.x, eye.z - ring.z);
      w.look.pitch = Math.atan2(ring.y - eye.y, Math.hypot(eye.x - ring.x, eye.z - ring.z));
    };
    aim(); hero.facing = w.look.yaw + Math.PI;
    use(w, 'Raise the laundry rack');
    w.tick(pre);
    expect(rack.v).toBeGreaterThan(0);
    expect(hero.hook?.id).toBe(RACK.hookId);
    hand.tap('grapple');
    for (let i = 0; i < 20 && (!hero.zip || hero.zip.t <= .2); i++) w.tick();
    expect(hero.st).toBe('zip');
    hand.tap('jump'); w.tick();
    expect(hero.st).toBe('move');
    for (let i = 0; i < 8; i++) { aim(); w.tick(); }
    expect(hero.hook?.id).toBe(RACK.hookId);
    hand.tap('grapple');
    let caught = false;
    for (let i = 0; i < 130 && rack.aboard === null; i++) {
      aim(); w.tick();
      caught ||= hero.zip?.a.id === RACK.hookId;
    }
    expect(caught).toBe(true);
    expect(rack.aboard, JSON.stringify(hero.pos)).toBe(0);
  });

  it('hooks, rides and kicks the ladder down through ordinary movement and interactions', async () => {
    const w = await begin();
    const woken: string[] = [], rings: Vec[] = [];
    w.game.fight.on((event) => { if (event.type === 'wake') woken.push(event.den); });
    w.game.on((event) => { if (event.type === 'bell') rings.push(event.at); });
    expect(w.game.chapter!.challenges.start('square')).toMatchObject({ timed: at(timing), practice: at(practice) });
    use(w, 'Start the laundry time trial');
    expect(race(w)).toMatchObject({ status: 'running', next: 'Board the laundry rack', best: null });
    move(w, at(RACK.crank));
    ontoRack(w);
    use(w, 'Ride to Pigeon Roofs');
    for (let i = 0; i < 450 && w.rides.get(RACK.id).at !== 1; i++) w.tick();
    expect(w.rides.get(RACK.id).at).toBe(1);
    expect(race(w).next).toBe('Pass Mei’s rooftop radio');
    move(w, at(RACK.landing));
    move(w, at(RACK.radio));
    expect(race(w).next).toBe('Ring the temple bell');
    move(w, at(RACK.ladder));
    use(w, 'Kick down the laundry ladder');
    expect(w.game.log.flag('ladder')).toBe(true);
    use(w, 'Climb down the laundry ladder');
    w.tick(60);
    expect(w.hero.pos.y).toBeGreaterThan(at(RACK.foot).y + 4);
    expect(w.hero.pos.y).toBeLessThan(at(RACK.ladder).y - 1);
    w.tick(240);
    expect(w.hero.pos.y).toBeCloseTo(at(RACK.foot).y, 1);
    expect(w.hero.grounded).toBe(true);
    use(w, 'Climb up the laundry ladder');
    w.tick(285);
    expect(w.hero.pos.y).toBeCloseTo(at(RACK.ladder).y, 1);
    expect(w.hero.grounded).toBe(true);
    use(w, 'Climb down the laundry ladder');
    w.tick(285);

    const way = w.nav.path(w.hero.pos, at(bell));
    expect(way, 'a route from the ladder to the bell without an encounter').not.toBeNull();
    for (const target of way ?? []) move(w, target, .35);
    const coins = w.game.save.progress.coins;
    use(w, 'Ring the temple bell');
    expect(race(w)).toMatchObject({ status: 'finished', best: expect.any(Number) });
    expect(race(w).best).toBeLessThan(LAUNDRY_LIMIT);
    expect(w.game.save.progress.coins).toBe(coins + 12);
    expect(w.game.log.flag('laundry-won')).toBe(true);
    expect(w.game.downs).toBe(0);
    expect(woken).toEqual([]);
    expect(rings).toEqual([at(bell)]);
    use(w, 'Ring the temple bell');
    expect(rings).toEqual([at(bell), at(bell)]);
    expect(w.game.save.progress.coins).toBe(coins + 12);

    const loaded = read(write(w.game.kept()));
    if (!loaded || loaded === 'newer') throw new Error('The laundry save did not read back');
    expect(loaded.save.laundryBest).toBe(race(w).best);
    expect(loaded.save.challengeTimes?.square).toBe(race(w).best);
    expect(w.game.chapter!.challenges.cosmetics).toContainEqual(expect.objectContaining({ district: 'square', id: 'laundry-ribbon' }));
    expect(loaded.save.quests.flags).toEqual(expect.arrayContaining(['ladder', 'laundry-won']));
  });

  it('practises off the clock and leaves the rack usable when time runs out', async () => {
    const w = await begin(practice);
    use(w, 'Practice the laundry route');
    w.tick(60);
    expect(race(w)).toMatchObject({ status: 'practice', time: 0 });
    place(w, RACK.landing);
    place(w, RACK.radio);
    place(w, bell);
    const coins = w.game.save.progress.coins;
    use(w, 'Ring the temple bell');
    expect(race(w)).toMatchObject({ status: 'finished', best: null });
    expect(w.game.save.progress.coins).toBe(coins);
    expect(w.game.log.flag('laundry-won')).toBe(false);

    place(w, timing);
    use(w, 'Start the laundry time trial');
    w.tick(LAUNDRY_LIMIT * 60 + 2);
    expect(race(w)).toMatchObject({ status: 'expired', next: null, checkpoint: null, best: null });
    expect(w.hero.pos.x).toBeCloseTo(timing[0]);
    expect(w.hero.pos.z).toBeCloseTo(timing[2]);
    move(w, at(RACK.crank));
    use(w, 'Raise the laundry rack');
    expect(w.rides.get(RACK.id).to).toBe(1);
    ontoRack(w);
    expect(w.rides.carrying?.spec.id).toBe(RACK.id);
  });
});
