import { expect, it } from 'vitest';
import type { Vec } from '../../src/core/hook';
import { read, write } from '../../src/game/save';
import { freshSave } from '../../src/game/state';
import { PLATFORMS } from '../../src/ground/stack-rail';
import { M } from '../../src/metrics';
import { KiteCanopy, KITE } from '../../src/places/stack/kite';
import type { KitePhoto } from '../../src/chapter/kite';
import { CHALLENGES } from '../../src/chapter/challenges';
import { walk } from './walk';

type Play = Awaited<ReturnType<typeof walk>>;
const station = PLATFORMS.find((p) => p.district === 'station')!;
const gap = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

async function start() {
  await walk('kite ground');
  const save = freshSave();
  save.quests.done.push('dead-drop', 'price-on-your-arm');
  save.quests.flags.push('bounty', 'market-open');
  return walk('kite scales', save);
}
function place(s: Play, at: Vec) {
  s.hero.teleport({ ...at, y: at.y + .15 });
  s.tick(20);
  expect(s.hero.grounded, JSON.stringify(s.hero.pos)).toBe(true);
}
function use(s: Play, text: string) {
  s.tick();
  expect(s.game.prompt?.text, JSON.stringify(s.hero.pos)).toContain(text);
  s.hand.tap('interact'); s.tick();
}
function until(s: Play, seconds: number, stop: () => boolean) {
  for (let i = 0; i < seconds / M.tick && !stop(); i++) s.tick();
  expect(stop(), JSON.stringify(s.hero.pos)).toBe(true);
}
function lookAt(s: Play, at: Vec, from = { ...s.hero.pos, y: s.hero.pos.y + 1.65 }) {
  const dx = at.x - from.x, dy = at.y - from.y, dz = at.z - from.z;
  s.look.yaw = Math.atan2(-dx, -dz);
  s.look.pitch = Math.atan2(dy, Math.hypot(dx, dz));
}
function balance(s: Play) {
  const kite = s.game.chapter!.kite;
  const sides = ['right', 'left', 'right', 'left'] as const;
  const masses = [1, 2, 3, 6];
  sides.forEach((side, i) => {
    place(s, kite.state.weights[i].at);
    use(s, `Lift the ${masses[i]}-unit weight`);
    place(s, KITE[side]);
    use(s, `Place ${masses[i]}`);
  });
  expect(kite.state.pans).toEqual({ left: 24, right: 24, balanced: true });
  place(s, KITE.latch);
  use(s, 'Latch the balance');
  until(s, 3, () => kite.state.canopy === 1);
}

it('uses the canopy draft as an alternate route to the existing roof', async () => {
  const s = await start();
  const hardware = new KiteCanopy(s.place, true);
  expect(hardware.updraft?.lift).toBeGreaterThan(10);
  const permitted = s.hero.canHook;
  s.hero.canHook = (a) => a.id === KITE.hook || !permitted || permitted(a);
  place(s, { x: 65, y: KITE.canopy.y + .32, z: -52.9 });
  s.hand.press('jump');
  until(s, 10, () => s.hero.pos.y > KITE.roof.y - 7);
  expect(s.hero.st).toBe('glide');
  s.hand.release('jump');
  lookAt(s, KITE.lip, s.hero.eye);
  until(s, 2, () => s.hero.hook?.id === KITE.hook);
  s.hand.tap('grapple');
  until(s, 5, () => s.hero.grounded && gap(s.hero.pos, KITE.land) < 2.5);
  hardware.tick(true, true);
  place(s, KITE.returnLip);
  s.look.yaw = Math.PI;
  s.hand.move.y = .55;
  s.hand.press('jump');
  until(s, 3, () => s.hero.pos.z > -53.6);
  s.hand.move.y = 0;
  until(s, 32, () => s.hero.grounded && gap(s.hero.pos, KITE.canopy) < 2.5);
  s.hand.release('jump');
}, 30000);

it('requires four weights at the correct torque, persists the result and raises a functioning umbrella draft', async () => {
  const s = await start(), kite = s.game.chapter!.kite;
  expect(kite.start()).toBe(true);
  place(s, KITE.latch);
  use(s, 'Latch the balance');
  expect(kite.phase).toBe('balance');
  expect(s.place.rising(KITE.canopy)).toBeNull();
  balance(s);
  expect(s.place.rising(KITE.canopy)?.lift).toBeGreaterThan(10);
  const saved = read(write(s.game.kept()));
  if (!saved || saved === 'newer') throw Error('lost kite save');
  const next = await walk('resume canopy', saved.save);
  expect(next.game.chapter!.kite.state.canopy).toBe(1);
  place(next, { x: 65, y: KITE.canopy.y + .32, z: -52.9 });
  next.hand.press('jump');
  until(next, 10, () => next.hero.pos.y > KITE.roof.y - 7);
  expect(next.hero.st).toBe('glide');
  next.hand.release('jump');
  lookAt(next, KITE.lip, next.hero.eye);
  until(next, 2, () => next.hero.hook?.id === KITE.hook);
  next.hand.tap('grapple');
  until(next, 5, () => next.hero.grounded && gap(next.hero.pos, KITE.land) < 2.5);
  expect(next.game.chapter!.kite.phase).toBe('photo');
}, 30000);

it('frames a real moving rail car and keeps the spool when the trial is reset', async () => {
  const s = await start(), kite = s.game.chapter!.kite, r = s.rides.get('monorail');
  expect(kite.start()).toBe(true);
  balance(s);
  place(s, KITE.roof);
  expect(kite.phase).toBe('photo');
  const taken: KitePhoto[] = [];
  kite.onPhoto = (photo) => { taken.push(photo); };
  kite.onAim = (look) => Object.assign(s.look, look);
  expect(kite.finder(1.5)).toBeNull();
  use(s, 'Frame the train');
  expect(s.look.pitch).toBeLessThan(-.5);
  s.tick(2);
  expect(kite.finder(1.5)?.lens.eye).toEqual(KITE.sky);
  expect(kite.finder(.46)?.lens.heroShown).toBe(false);
  const facing=s.look.yaw;
  s.look.yaw+=Math.PI;s.tick();
  expect(kite.finder(1.5)).toBeNull();
  s.look.yaw=facing;s.tick();
  expect(r.send(station.name) || r.to !== null).toBe(true);
  for (let i = 0; i < 55 * 60 && kite.phase === 'photo'; i++) {
    s.tick();
    if (!kite.photoTarget) continue;
    if (kite.state.trim !== kite.state.wind) {
      place(s, KITE.line);
      for (let j = 0; j < 3 && kite.state.trim !== kite.state.wind; j++) use(s, 'Adjust the wind line');
      place(s, KITE.roof);
      continue;
    }
    lookAt(s, kite.photoTarget);
    use(s, 'Photograph the train');
  }
  expect(taken).toHaveLength(1);
  expect(kite.finder(1.5)).toBeNull();
  expect(kite.phase).toBe('return');
  expect(s.game.log.flag('kite-photo')).toBe(true);
  place(s, { ...KITE.canopy, y: KITE.canopy.y + .32 });
  place(s, KITE.ho);
  use(s, 'collect the kite spool');
  expect(kite.completed).toBe(true);
  expect(kite.state.photos).toBe(1);
  place(s, KITE.latch);
  use(s, 'Reset the wind trial');
  until(s, 3, () => kite.state.canopy === 0);
  expect(kite.completed).toBe(true);
  expect(s.place.rising(KITE.canopy)).toBeNull();
}, 30000);

it('times a real print and canopy landing, then leaves an untimed practice option', async () => {
  await start();
  const save = freshSave();
  save.quests.done.push('dead-drop', 'price-on-your-arm', 'above-the-scales');
  save.quests.flags.push('bounty', 'market-open', 'kite-spool');
  const s = await walk('Wind print lap', save), { kite, challenges } = s.game.chapter!, rail = s.rides.get('monorail');
  place(s, { ...KITE.canopy, y: KITE.canopy.y + .32 });
  const coins = s.game.progress.save.coins;
  expect(s.game.chapter!.challenges.start('market')).toMatchObject({ timed: KITE.timed, practice: KITE.practice });
  use(s, 'Start the wind print lap');
  expect(kite.lap?.mode).toBe('timed');
  place(s, { x: 65, y: KITE.canopy.y + .32, z: -52.9 });
  s.hand.press('jump');
  until(s, 10, () => s.hero.pos.y > KITE.roof.y - 7);
  s.hand.release('jump');
  lookAt(s, KITE.lip, s.hero.eye);
  until(s, 2, () => s.hero.hook?.id === KITE.hook);
  s.hand.tap('grapple');
  until(s, 6, () => s.hero.grounded && kite.phase === 'photo');
  place(s, KITE.roof);
  expect(rail.send(station.name) || rail.to !== null).toBe(true);
  for (let i = 0; i < 55 * 60 && kite.phase === 'photo'; i++) {
    s.tick();
    if (!kite.photoTarget) continue;
    if (kite.state.trim !== kite.state.wind) {
      place(s, KITE.line);
      for (let j = 0; j < 3 && kite.state.trim !== kite.state.wind; j++) use(s, 'Adjust the wind line');
      place(s, KITE.roof);
      continue;
    }
    lookAt(s, kite.photoTarget);
    use(s, 'Photograph the train');
  }
  expect(kite.phase).toBe('return');
  expect(challenges.best('market')).toBeNull();
  place(s, KITE.returnLip);
  s.look.yaw = Math.PI;
  s.hand.move.y = .55;
  s.hand.press('jump');
  until(s, 3, () => s.hero.pos.z > -53.6);
  s.hand.move.y = 0;
  until(s, 32, () => s.hero.grounded && kite.phase === 'done');
  s.hand.release('jump');
  expect(challenges.best('market')).toBeGreaterThan(0);
  expect(s.game.progress.save.coins).toBe(coins + CHALLENGES.market.coins);
  expect(challenges.cosmetics[0]?.id).toBe('heron-tail');

  place(s, KITE.practice);
  use(s, 'Practice the wind print lap');
  s.game.save.seconds += CHALLENGES.market.limit + 1;
  s.tick(2);
  expect(kite.lap?.mode).toBe('practice');
  expect(kite.state.canopy).toBe(1);
}, 30000);
