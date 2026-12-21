// Playable Stack route for bench.mjs. The browser gets an unlocked save, then the pilot uses the same stick and actions as the HUD.
export function openStackSave(spot = 'dragon-gate-square:way-in') {
  localStorage.setItem('nine-dragon.v2.dead-drop', JSON.stringify({
    v: 1,
    state: {
      spot: { on: spot },
      progress: { level: 6, buns: 3 },
      quests: {
        done: ['dead-drop', 'price-on-your-arm', 'red-pole', 'eighteen-down', 'the-surgeon', 'hawk'],
        flags: ['bounty', 'market-open', 'steps-open', 'ward-open', 'vein-open', 'han-spared', 'hawk-spared', 'station-footbridge'],
      },
    },
  }));
}

export function driveStack(city, read, laps, mobile, legs = 0, focus = '') {
  const { play, hero, rides, input, cam } = city, { game } = play, { nav } = game;
  const train = rides.get('monorail'), car = game.chapter.carriage;
  const station = train.spec.stops.findIndex((s) => s.id === 'Through-Tower Station');
  const market = train.spec.stops.findIndex((s) => s.id === 'West Market');
  if (station < 0 || market < 0) throw new Error('Missing stops on the Stack monorail');
  const at = (id) => game.at(id);
  const ground = (x, y, z) => ({ x, y: 250 + y, z });
  const route = [
    { name: 'Square · approach', at: at('dragon-gate-square:clock') },
    { name: 'Station · concourse', at: at('through-tower-station:station') },
    { name: 'Station · hall', at: at('through-tower-station:dispatch') },
    { name: 'Station · platform', at: car.rearWaitAt(station) },
    { name: 'Train · on to West Market', train: [station, market] },
    { name: 'Market · fish stalls', at: at('west-market:ling') },
    { name: 'Market · stair approach', at: ground(-88, .47, 68) },
    { name: 'Steps · descent', at: at('eighteen-steps:chase-3') },
    { name: 'Steps · lane', at: at('eighteen-steps:chase-6') },
    { name: 'Ward · yard', at: at('taiping-ward:ward-board') },
    { name: 'Ward · clinic', at: at('taiping-ward:clinic') },
    { name: 'Ward · return stair', at: at('taiping-ward:ward-rare-2') },
    { name: 'Vein · valve floor', at: at('dragon-vein:return-line') },
    { name: 'Vein · red main', at: at('dragon-vein:joint') },
    { name: 'Vein · Gauge Yard', at: ground(40, -60, 55.7) },
  ];
  const walking = route.filter((p) => !p.train);
  const reverse = walking.slice(0, -1).reverse().flatMap((p) => p.name === 'Station · platform'
    ? [{ name: 'Market · platform return', at: car.rearWaitAt(market) }, { name: 'Train · back to Station', train: [market, station] }]
    : [{ ...p, name: `${p.name} · return` }]);
  const home = { name: 'Square · covered road return', at: { ...city.spawn } };
  for (let lap = 1; lap < laps; lap++) route.push(...reverse, home, ...walking.slice(0, 4), route[4], ...walking.slice(4));
  if (focus === 'gauge') route.splice(0, route.length - 1);
  if (legs > 0) route.length = Math.min(legs, route.length);

  const near = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
  const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const turn = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const face = (target, sway = 0) => {
    const p = hero.pos;
    const yaw = Math.atan2(p.x - target.x, p.z - target.z) + sway;
    input.addLookRadians(-Math.max(-.045, Math.min(.045, turn(yaw - cam.yaw))), 0);
  };
  const move = (target, ease = 1) => {
    const p = hero.pos, dx = target.x - p.x, dz = target.z - p.z;
    const d = Math.hypot(dx, dz), k = ease * Math.min(1.75, 1 / Math.max(d, .01)), c = Math.cos(cam.yaw), s = Math.sin(cam.yaw);
    input.move.x = (c * dx - s * dz) * k;
    input.move.y = (-s * dx - c * dz) * k;
    if (d > .35) face(target, Math.sin(game.time * .52) * .11);
  };
  const status = read.route = { leg: 0, stages: [], done: false, error: null, metres: 0, trainSeconds: 0, downs: 0 };
  const initialRescue = game.rescue.last, initialWorldRescue = city.rescue?.last;
  let way = null, lastCheck = game.time, last = { ...hero.pos }, boarded = false, stopped = 0, attacked = 0;
  let activeAt = game.time, sampledGameTime = game.time, waitingAt = 0, start = { ...hero.pos };
  const original = input.update;
  const traveled = () => ({ ...hero.pos, street: game.street, cells: city.stream.loaded, held: city.stream.heldFor });
  const path = (from, to) => {
    const at = performance.now(), way = nav.path(from, to, 170_000);
    (read.paths ??= []).push([at, performance.now() - at, status.leg]);
    return way;
  };
  const begin = () => status.stages.push({ name: route[status.leg].name, at: performance.now(), elapsed: game.time, from: traveled() });
  const finish = () => {
    Object.assign(status.stages.at(-1), { end: performance.now(), elapsedEnd: game.time, to: traveled() });
    status.leg++;
    way = null; boarded = false; activeAt = game.time; waitingAt = 0; stopped = 0;
    if (status.leg === route.length) status.done = true;
    else begin();
  };
  const rail = (from, to) => {
    if (train.aboard !== null) {
      boarded = true;
      if (train.at !== to) {
        // The camera follows the car and continues to survey the street from its windows.
        const q = train.cars[train.aboard].pose;
        face({ x: q.x + Math.cos(q.yaw) * 3, z: q.z - Math.sin(q.yaw) * 3 });
        return;
      }
      const door = train.spec.stops[to].doors[0], pose = train.cars[train.aboard].pose;
      if (!train.doorOpen[train.aboard][door]) return;
      const sill = train.spec.car.doors[door], c = Math.cos(pose.yaw), s = Math.sin(pose.yaw);
      move({ x: pose.x + c * sill.x * 2.1 + s * sill.z, z: pose.z - s * sill.x * 2.1 + c * sill.z }, .73);
      return;
    }
    const jam = from === station ? game.chapter.station.jam : null;
    if (jam) {
      const prompt = game.prompt, action = jam.phase === 'isolate' ? 'Isolate the door motor' : 'Pull the emergency release';
      if (prompt?.text === action) {
        if (prompt.hold) input.set('interact', true);
        else input.tap('interact');
      } else {
        input.set('interact', false);
        move(jam.target, .85);
      }
      return;
    }
    input.set('interact', false);
    if (boarded) {
      if (Math.abs(hero.pos.y - train.spec.stops[to].at.y) > 1.5) throw new Error('Missed the platform while disembarking');
      finish();
    } else move(car.rearBoardAt(from), .71);
  };
  const defend = (foes) => {
    const p = hero.pos;
    let target = foes[0];
    if (!target) return false;
    for (const f of foes) if (near(f.pos, p) < near(target.pos, p)) target = f;
    face(target.pos);
    const tell = target.act?.tell, d = near(target.pos, p);
    if (d < 3.6 && tell && !tell.struck && tell.locked && tell.strikeAt - game.fight.time < .12 && tell !== attacked) {
      input.tap(tell.attack.heavy ? 'dodge' : 'parry');
      attacked = tell;
    } else if (d < 3.5 && hero.st === 'move' && !game.fight.fighter.act) {
      input.tap(target.guarding ? 'heavy' : 'attack');
    } else if (d < 8) move(target.pos, .72);
    else return false;
    if (game.fight.fighter.hp < game.fight.fighter.maxHp * .4) input.tap('heal');
    return true;
  };
  begin();
  input.update = function (time) {
    original.call(this, time);
    if (status.done || status.error) return;
    input.move.x = input.move.y = 0;
    if (mobile) input.device = 'touch';
    if (input.blocked || game.framed || play.paused || game.fight.fighter.down) return;
    const p = hero.pos, phase = route[status.leg];
    try {
      if (game.downs > status.downs) { status.downs = game.downs; throw new Error('Player was downed during the route'); }
      if (game.rescue.last !== initialRescue || city.rescue?.last !== initialWorldRescue) throw new Error('The route needed an automatic recovery');
      if (game.box) { if (game.box.age > .95) input.tap('interact'); return; }
      const walked = near(p, last);
      if (walked < 8) status.metres += walked;
      else throw new Error('Player was relocated during the route');
      last = { ...p };
      if (train.aboard !== null) status.trainSeconds += game.time - sampledGameTime;
      sampledGameTime = game.time;
      if (game.time - activeAt > (phase.train ? 245 : 135)) throw new Error('Leg time limit exceeded');
      if (phase.train) { rail(...phase.train); return; }
      if (game.fight.fighting && defend(game.fight.foes.filter((f) => f.open && f.awake))) return;
      if (!way && !waitingAt) {
        const end = nav.nearest(phase.at, 3) ?? phase.at;
        way = path(p, end);
        if (!way) throw new Error(`No foot route to ${JSON.stringify(end)}`);
      }
      if (!waitingAt && game.time - lastCheck > 1.2) {
        stopped = near(p, start) < .35 ? stopped + 1 : 0;
        start = { ...p }; lastCheck = game.time;
        if (stopped >= 4) {
          if (stopped >= 10) throw new Error('Movement stuck');
          way = path(p, nav.nearest(phase.at, 3) ?? phase.at);
          if (hero.grounded) input.tap('jump');
        }
      }
      while (way?.length && near(p, way[0]) < (way.length > 1 ? .79 : 1.15)) way.shift();
      if (way?.length) { move(way[0]); return; }
      if (!waitingAt) waitingAt = game.time;
      // Look across each landing before carrying on, so the sample includes a change of view.
      input.addLookRadians(.012, 0);
      if (game.time - waitingAt > .68) finish();
    } catch (error) {
      status.error = { reason: String(error), at: traveled(), leg: phase.name, next: way?.[0] };
    }
  };
}
