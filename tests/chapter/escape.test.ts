import { expect, it } from 'vitest';
import { ESCAPE_CAR } from '../../src/chapter/escape';
import type { Vec } from '../../src/core/hook';
import { fromCar } from '../../src/core/rides';
import { read, write } from '../../src/game/save';
import { freshSave } from '../../src/game/state';
import { Stranger } from '../../src/game/stranger';
import { PLATFORMS } from '../../src/ground/stack-rail';
import { M } from '../../src/metrics';
import { ESCAPE } from '../../src/places/stack/escape';
import { PRESSURE } from '../../src/places/stack/heat';
import { walk } from './walk';

type Play = Awaited<ReturnType<typeof walk>>;
const QUEST = 'forty-thousand';
const STATION = PLATFORMS.findIndex((p) => p.district === 'station');
const dist = (p: Vec, q: Vec) => Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z);
const defaults = ['bounty', 'market-open', 'steps-open', 'ward-open', 'vein-open', 'last-call'];

async function start(branch: 'pursue-ma' | 'open-gates', leg = 0, extra: string[] = []) {
  const fixture = await walk('Finale quest'), save = freshSave();
  const i = fixture.game.log.get(QUEST).steps.findIndex((s) => s.goal.do === 'activity' && s.goal.id === 'escape');
  expect(i).toBeGreaterThanOrEqual(0);
  save.quests.done.push('dead-drop', 'price-on-your-arm', 'red-pole', 'eighteen-down', 'the-surgeon', 'hawk', 'the-engineer');
  save.quests.flags.push(...defaults, branch, ...extra);
  save.quests.on[QUEST] = i;
  save.progress.level = 6;
  save.escape = { leg, stop: STATION };
  save.spot = leg === 5 ? { at: fixture.game.chapter!.carriage.rearWaitAt(STATION), on: 'through-tower-station:platform' }
    : { at: leg ? ESCAPE.stops[leg - 1].at : PRESSURE.yard, on: leg ? ESCAPE.stops[leg - 1].on : 'dragon-vein/V5' };
  const s = await walk('The last train', save);
  s.tick(12);
  return s;
}

function until(s: Play, seconds: number, check: () => boolean): void {
  for (let i = 0; i < seconds / M.tick && !check(); i++) {
    s.game.fight.fighter.hp = s.game.fight.fighter.maxHp;
    s.tick();
  }
  expect(check(), JSON.stringify({ player: s.hero.pos, escape: s.game.chapter!.escape.state, prompt: s.game.prompt?.text })).toBe(true);
}
function place(s: Play, p: Vec): void {
  expect(s.nav.nearest(p, 1), JSON.stringify(p)).toBeTruthy();
  s.hero.teleport({ ...p, y: p.y + .125 });
  s.tick(12);
}
function use(s: Play, label: string, held = 0): void {
  s.tick(2);
  expect(s.game.prompt?.text).toBe(label);
  if (held) { s.hand.press('interact'); s.tick(held); s.hand.release('interact'); }
  else { s.hand.tap('interact'); s.tick(); }
}
function guide(s: Play, toward: () => Vec, stop: () => boolean, seconds = 5.5): void {
  s.look.yaw = 0;
  until(s, seconds, () => {
    const p = toward(), dx = p.x - s.hero.pos.x, dz = p.z - s.hero.pos.z;
    const k = Math.min(.62, Math.hypot(dx, dz)) / Math.max(.001, Math.hypot(dx, dz));
    s.hand.move.x = dx * k;
    s.hand.move.y = -dz * k;
    return stop();
  });
  s.hand.move.x = s.hand.move.y = 0;
  s.tick(8);
}
function saved(s: Play) {
  const got = read(write(s.game.kept()));
  if (!got || got === 'newer') throw Error('lost the escape checkpoint');
  return got.save;
}

it('takes Ma’s seal, walks every city crossing, and opens the market route with Han and Mei', async () => {
  const s = await start('pursue-ma', 0, ['han-spared', 'mei-safe', 'hawk-spared', 'brake-strap']);
  const { escape } = s.game.chapter!;
  const stairs = [ESCAPE.stairs, { x: -12, y: 206, z: 19 }, { x: -28, y: 206, z: 32 }, { x: -19, y: 215, z: 47 },
    { x: 33, y: 215, z: 53 }, { x: 43, y: 215, z: 46 }, { x: 43, y: 230, z: 17 }, ESCAPE.seal];
  for (const [i, p] of stairs.slice(1).entries()) {
    expect(s.nav.path(stairs[i], p, 17000), JSON.stringify([stairs[i], p])).toBeTruthy();
  }
  place(s, ESCAPE.seal);
  expect(escape.state.leg).toBe(0);
  const ma = escape.people.find(p => p.person.id === 'ma');
  expect(ma && dist(ma.pos, ESCAPE.seal)).toBeLessThan(1.5);
  use(s, 'Take Ma’s emergency seal', 31);
  s.tick(52);
  expect(escape.people.find(p => p.person.id === 'ma')?.pos.x).toBeGreaterThan(ma!.pos.x + 1);
  expect(escape.state.seal).toBe(true);
  expect(escape.state.evacuated).toBe(false);
  expect(escape.state.leg).toBe(1);

  place(s, { x: 50, y: 230, z: 59.7 });
  guide(s, () => ({ x: 50, y: 230, z: 66.5 }), () => escape.state.leg === 2 && s.hero.pos.z > 65.3);
  expect(escape.state.obstacles).toContain('ward-bridge');

  place(s, { x: -88, y: 250, z: 74.5 });
  guide(s, () => ({ x: -88, y: 250.26, z: 68.5 }), () => escape.state.leg === 3 && s.hero.pos.z < 70);
  expect(escape.state.obstacles).toContain('han-shutter');
  place(s, ESCAPE.han);
  use(s, 'Answer Han’s knock');
  expect(escape.state.han).toBe('open');
  expect(escape.state.obstacles).not.toContain('han-shutter');

  place(s, { x: -76, y: 249.0, z: -21.9 });
  guide(s, () => ESCAPE.stops[3].at, () => escape.state.leg === 4);
  place(s, ESCAPE.chalk);
  use(s, 'Find Mei’s fresh chalk');
  expect(escape.objective?.at).toEqual(ESCAPE.chalkWay);
  place(s, { x: 13, y: 250, z: -12.3 });
  guide(s, () => ESCAPE.stops[4].at, () => escape.state.leg === 5);
  expect(saved(s).escape?.leg).toBe(5);
  expect(escape.state.phase).toBe('platform');
}, 30000);

it('rides the pursuit vent on the marker and changes distance at every crossing', async () => {
  const s = await start('pursue-ma', 0, ['han-spared','mei-safe','hawk-spared','brake-strap']);
  const { escape } = s.game.chapter!, vent = PRESSURE.routes[0];
  const states = new Set<string>();
  let crossed = false;
  const trip = s.run(165, () => {
    const { rising } = s.game;
    if (rising) {
      states.add(rising);
      const target = s.game.target()!;
      expect(target.left).toBeLessThan(32);
      if (rising !== 'under') expect(target.at).toEqual(vent.landing);
    }
    if (!crossed && escape.state.leg === 2) {
      crossed = true;
      expect(s.game.target()!.at).toEqual(ESCAPE.stops[2].at);
      expect(s.game.target()!.left).toBeGreaterThan(100);
    }
    return escape.state.phase === 'platform';
  });
  expect(states).toEqual(new Set(['under','in','over']));
  expect(escape.state.seal).toBe(true);
  expect(crossed).toBe(true);
  expect(escape.state.phase, JSON.stringify(trip)).toBe('platform');
  expect(trip.lost).toEqual([]);
}, 30000);

it('keeps an open vent after Continue and lets a walker take the repair stair instead', async () => {
  const s = await start('pursue-ma'), vent = PRESSURE.routes[0];
  place(s,vent.at);
  use(s,'Use the pressure vent to follow Ma',34);
  const next = await walk('Continued pursuit',saved(s));
  next.tick(18);
  expect(next.game.log.flag('escape-vent')).toBe(true);
  place(next,vent.at);
  expect(next.game.rising).toBe('under');
  expect(next.game.target()?.at).toEqual(vent.at);
  place(next,ESCAPE.stairs);
  for (const at of [ESCAPE.repairTop, ESCAPE.worksTop, ESCAPE.upperStair, ESCAPE.seal]) {
    expect(next.game.rising).toBeNull();
    expect(next.game.target()?.at).toEqual(at);
    place(next,at);
  }
  use(next,'Take Ma’s emergency seal',31);
  expect(next.game.chapter!.escape.state.seal).toBe(true);
  expect(next.hero.place.updraft(vent.at)).toBe(0);
}, 30000);

it('judges progress against the next destination, but still reports a stopped Courier', async () => {
  const s = await start('open-gates', 0, ['heat-balanced']);
  const { escape } = s.game.chapter!;
  const journey = s.run(75, () => escape.state.evacuated);
  expect(escape.state.evacuated, JSON.stringify(journey)).toBe(true);
  expect(journey.lost).toEqual([]);

  // Leave the controls untouched at Pipe Gate with the Ward objective active.
  // Keep the driver watching, but do not apply its input.
  s.tick(24);
  const pilot = new Stranger(s.game, s.rides);
  for (let i = 0; i < 13 * 60; i++) { pilot.think(); s.tick(); }
  expect(pilot.lost.map(p => p.step)).toEqual(['Reach Taiping Ward']);
}, 30000);

it('operates both evacuation releases and keeps the Ward checkpoint on the branch actually taken', async () => {
  const s = await start('open-gates', 0, ['heat-balanced', 'battery-lift']);
  const { escape } = s.game.chapter!;
  expect(s.nav.path(ESCAPE.release, ESCAPE.passengers, 18000)).toBeTruthy();
  place(s, ESCAPE.release);
  use(s, 'Raise the lower evacuation gates', 37);
  expect(escape.state.evacuated).toBe(false);
  expect(escape.state.released).toBe(true);
  expect(escape.state.obstacles).not.toContain('warm-row-grille');
  place(s, ESCAPE.passengers);
  const queue = escape.people;
  expect(queue.length).toBe(12);
  expect(queue.every(p => !p.walking && p.pos.x < -62)).toBe(true);
  use(s, 'Send the families to the last train', 35);
  s.tick(90);
  expect(escape.people.every((p, i) => p.walking && p.pos.x > queue[i].pos.x)).toBe(true);
  expect(escape.state.evacuated).toBe(true);
  expect(escape.state.seal).toBe(false);
  place(s, { x: -23.65, y: 219.42, z: -14.5 });
  guide(s, () => ({ x: -18.2, y: 220, z: -14.5 }), () => escape.state.leg === 1);
  const resumed = await walk('Evacuated checkpoint', saved(s));
  resumed.tick(12);
  expect(resumed.game.chapter!.escape.state.evacuated).toBe(true);
  expect(resumed.game.chapter!.escape.state.phase).toBe('ward');
  expect(resumed.hero.pos.x).toBeLessThan(-15);
  const continued = resumed.game.chapter!.escape;
  expect(continued.people.length).toBe(12);
  expect(continued.people.every((p,i) => dist(p.pos, escape.people[i].pos) < 1)).toBe(true);
  // Run ahead, check that even after leaving the door's safety margin
  // the steel grille waits until both files are clear before it drops.
  place(resumed, { x: -11.7, y: 220, z: -14.5 });
  expect(continued.state.obstacles).not.toContain('pipe-gate');
  until(resumed, 24, () => continued.state.obstacles.includes('pipe-gate'));
  expect(continued.people.every(f => f.pos.x > -21.1 || f.pos.z < -19)).toBe(true);
  resumed.tick(600);
  expect(continued.state.obstacles).toContain('pipe-gate');
}, 30000);

it('faces the Carp at the service shutter after finishing Han', async () => {
  const s = await start('pursue-ma', 3, ['han-finished', 'escape-seal']);
  const { escape } = s.game.chapter!;
  expect(escape.state.han).toBe('threat');
  expect(escape.state.obstacles).toContain('han-shutter');
  const enemies = () => s.game.fight.foes.filter((f) => f.alive && f.den === 'escape-han');
  guide(s, () => ESCAPE.han, () => enemies().length === 3);
  expect(enemies().every((f) => f.awake)).toBe(true);
  for (const f of enemies()) f.hit({ amount: 9999, poise: 5, knock: 0, heavy: true, dx: 0, dz: -1 });
  s.tick(7);
  expect(escape.state.han).toBe('open');
  expect(escape.state.obstacles).not.toContain('han-shutter');
  expect(s.game.log.flag('escape-shutter')).toBe(false);
});

function board(s: Play): void {
  const rail = s.rides.get('monorail'), platform = PLATFORMS[STATION];
  until(s, 48, () => rail.at === STATION && rail.doorOpen[ESCAPE_CAR][platform.door]);
  const pa = () => fromCar(rail.cars[ESCAPE_CAR].pose, ESCAPE.pa);
  guide(s, pa, () => rail.aboard === ESCAPE_CAR && dist(s.hero.pos, pa()) < .52);
}

it('tells a waiting courier when to board, keeps the live train time and clears it on boarding', async () => {
  const s = await start('open-gates', 5, ['escape-release', 'escape-evacuated']);
  const rail = s.rides.get('monorail'), { escape, carriage } = s.game.chapter!;
  const wait = carriage.rearWaitAt(STATION);
  expect(rail.at).not.toBe(STATION);
  expect(escape.objective?.at).toEqual(wait);
  expect(s.game.words).toBe('Wait here for carriage three');
  expect(escape.trainIn).toBeGreaterThan(0);
  expect(s.game.trainIn).toBeCloseTo(rail.eta(STATION), 0);
  until(s, 48, () => rail.at === STATION && rail.doorOpen[ESCAPE_CAR][PLATFORMS[STATION].door]);
  expect(escape.trainIn).toBe(0);
  expect(s.game.words).toBe('Board carriage three of the last train');
  board(s);
  until(s, 1, () => s.game.trainIn === null);
  expect(escape.trainIn).toBeNull();
  expect(s.game.words).toContain('Broadcast');
});

it('broadcasts in the real rear carriage and reboards after loading the pending finale', async () => {
  const s = await start('open-gates', 5, ['escape-release', 'escape-evacuated']);
  const { escape } = s.game.chapter!, rail = s.rides.get('monorail');
  const seen: string[] = [];
  s.game.playScene = (id) => { seen.push(id); return true; };
  board(s);
  expect(escape.state.phase).toBe('broadcast');
  expect(escape.readyForFinale).toBe(false);
  use(s, 'Broadcast the order', 45);
  expect(s.game.log.flag('last-train')).toBe(true);
  until(s, 12, () => escape.readyForFinale);
  expect(rail.aboard).toBe(2);
  expect(rail.at).toBeNull();
  expect(seen).toHaveLength(1);

  const next = await walk('Last train reboard', saved(s)), resumed = next.game.chapter!.escape;
  const replayed: string[] = [];
  next.game.playScene = (id) => { replayed.push(id); return true; };
  next.tick(90);
  expect(resumed.readyForFinale).toBe(false);
  expect(replayed).toHaveLength(0);
  board(next);
  until(next, 14, () => resumed.readyForFinale);
  expect(replayed).toEqual(seen);
}, 60000);
