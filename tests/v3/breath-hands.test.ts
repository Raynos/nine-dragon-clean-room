import { Box3, Group, PerspectiveCamera, Vector3 } from 'three/webgpu';
import { expect, test } from 'vitest';
import type { Playing } from '../../pages/one/types';
import cityHours from '../../story/city-hours.json';
import { BEAT, STEP } from '../../src/districts/engine-row/beat';
import { ENGINES } from '../../src/districts/engine-row/where';
import { LOUVRES, stops as watch } from '../../src/districts/engine-watch/site';
import type { Page } from '../../src/menu/data';
import { sight } from '../../src/zone/neighbourhood/engine-row/beat';
import { workAtFive } from '../../src/zone/neighbourhood/engine-row/hands';
import { breath, GAPS, links, meal, MEAL } from '../../src/zone/neighbourhood/engine-row/orders';
import { racks, shades, stations, stops, type Site } from '../../src/zone/neighbourhood/engine-row/places';
import { show } from '../../src/zone/neighbourhood/engine-row/scene';
import { keeperHour } from '../../src/zone/neighbourhood/engine-row/signal';
import { CLASP, relay, RELAY } from '../../src/zone/neighbourhood/engine-watch/orders';
import { Scenery } from '../../src/zone/neighbourhood/scenery';
import { take, turn, type Work } from '../../src/zone/neighbourhood/work';
import type { Offer, Zone } from '../../src/zone/open';
import jobs from '../../src/zone/parts/jobs';
import { guestsIn } from '../../src/zone/people';
import { report } from '../../src/zone/public/away';
import { eventKey } from '../../src/zone/public/sites';
import { streetLife } from '../../src/zone/street-life';
import { SaveShelf } from './saves/shelf';

function here(box = new SaveShelf('red-door')) {
  const visit = box.visit(), life = streetLife(visit), belt = { id: 'gust', speed: 0 };
  const scene = new Group(), hero = { pos: { ...stops.tea }, vel: { x: 0, z: 0 }, facing: 0, grounded: true, catches: { belts: [belt] } };
  let offers: readonly Offer[] = [], menu: Page | null = null;
  let play: { move: Playing; after: (how: 'done' | 'lost') => void } | null = null;
  const state = { held: false, fighting: false, move: { y: 0 }, sounds: [] as string[], paid: [] as number[] };
  const o = {
    visit, game: { scene, hero, sound: (name: string) => state.sounds.push(name) },
    get calm() { return !play && !state.fighting; }, fight: state,
    input: { move: state.move, isHeld: () => state.held, letGo() { state.held = false; }, consume() {},
      spends(action: string) { if (action === 'interact') state.held = false; } },
    mmo: { note() {} }, soon() {},
    near(p: typeof hero.pos, r: number) { return Math.hypot(p.x - hero.pos.x, p.y - hero.pos.y, p.z - hero.pos.z) <= r; },
    offers(list: Offer[]) { offers = list; },
    menu(page: (shut: () => void) => Page) { menu = page(() => { menu = null; }); },
    plays(move: Playing, after: (how: 'done' | 'lost') => void) { play = { move, after }; return true; },
    haul: { gives(pay: { coins: number }) { state.paid.push(pay.coins); } },
  } as unknown as Zone;
  const run = workAtFive(o);
  function tick(dt = .2) {
    visit.city.tick(dt); run.tick!(dt);
    if (!play) return;
    const { move, after } = play;
    const outcome = move.tick(dt);
    if (outcome !== 'on') { play = null; move.stop(); after(outcome); }
  }
  function choose(w: Work, i = 0) {
    const now = visit.city.clock.now;
    expect(take(life, w, turn(life, w, now)!, i, now)?.changed).toBe(true);
  }
  return {
    o, hero, scene, state, visit, life, belt, tick, choose, end: () => run.end!(),
    go(site: Site) { hero.pos = { ...stops[site] }; tick(); },
    get first() { return offers[0]; }, get playing() { return play?.move; },
    next() { const row = menu!.rows()[1]; if (!('act' in row)) throw Error('Missing pass'); row.do(); },
    hold() {
      tick(); state.held = true;
      for (let i = 0; i < 420 && play; i++) tick(1 / 60);
      state.held = false;
      expect(play).toBeNull();
    },
  };
}

test('back, falling, idle and stale hands do not take a reading or keep an input', () => {
  const s = here();
  s.choose(breath); s.choose(breath); s.go('first');
  const early = s.first;
  s.hero.grounded = false; early.press(); expect(s.playing).toBeUndefined();
  s.hero.grounded = true; s.state.fighting = true; early.press(); expect(s.playing).toBeUndefined();
  s.state.fighting = false; early.press(); expect(s.playing?.lens).toBeUndefined();
  const before = { ...s.hero.pos };
  s.tick(.34);
  const wrist = s.playing?.body?.(.01)?.contact?.right;
  expect(wrist).toBeTruthy();
  expect(wrist).toMatchObject(sight(s.visit)?.cord?.from!);
  expect(s.hero.pos).toEqual(before);
  s.state.move.y = -1; s.tick(); expect(s.playing).toBeUndefined();
  expect(sight(s.visit)?.cord).toBeUndefined();
  s.state.move.y = 0; early.press(); s.tick(16.1); expect(s.playing).toBeUndefined();
  early.press(); s.hero.grounded = false; s.tick(); s.hero.grounded = true;
  expect(s.life.read(GAPS)?.step).toBe('first');
  s.end(); early.press();
  expect(s.playing).toBeUndefined(); expect(s.first).toBeUndefined();
  expect(sight(s.visit)).toBeUndefined();
});

test('the three sights work when the street is stopped. A partly turned screw survives a reload', () => {
  const box = new SaveShelf('red-door'), s = here(box);
  s.choose(breath); s.choose(breath);
  for (const site of shades) {
    s.go(site); const button = s.first; button.press();
    expect(s.playing?.prompt?.text).toContain('practice wheel');
    s.hold(); button.press(); expect(s.playing).toBeUndefined();
  }
  expect(s.life.read(GAPS)?.step).toBe('weave');
  s.choose(breath, 1); s.choose(breath);
  s.go('hub'); s.first.press(); s.tick(); s.state.held = true;
  for (let i = 0; i < 180 && !s.life.read(GAPS)?.progress; i++) s.tick(1 / 60);
  expect(s.life.read(GAPS)).toMatchObject({ step: 'turn', progress: 1 });
  s.state.move.y = -1; s.tick(); s.end(); s.visit.keep();
  const back = here(box);
  back.go('hub'); back.first.press();
  expect(back.playing?.prompt?.text).toContain('2 of 2');
  back.hold();
  expect(back.life.read(GAPS)?.step).toBe('fit');
  expect(back.state.paid).toHaveLength(0);
  back.end();
});

test('a grip released under a shadow does not take a reading', () => {
  const s = here();
  s.choose(breath); s.choose(breath); s.go('first');
  s.first.press(); s.tick(.35);
  s.state.held = true;
  for (let i = 0; i < 220 && !s.playing?.prompt?.text.includes('measuring'); i++) s.tick(1 / 60);
  expect(s.playing?.prompt?.text).toContain('measuring');
  s.state.held = false; s.tick(.5);
  expect(s.life.read(GAPS)?.step).toBe('first');
  s.hold();
  expect(s.life.read(GAPS)?.step).toBe('second');
  s.end();
});

test('a retired wheel cannot keep blowing. Another district’s belt does not drive the sights', () => {
  const s = here();
  s.belt.speed = 3; s.tick();
  expect(sight(s.visit)?.pressure).toBeGreaterThan(0);
  s.hero.catches.belts.splice(0, 1, { id: 'workshop', speed: 3 });
  s.tick();
  expect(sight(s.visit)?.pressure).toBe(0);
  s.tick(4);
  expect(sight(s.visit)?.practice).toBe(true);
  s.hero.catches.belts.push({ id: 'gust', speed: 1 });
  s.tick(1.1);
  expect(sight(s.visit)?.practice).toBe(false);
  s.end();
});

test('every shelf takes the same tray. Exposure counts once per gust and cannot force a loss', () => {
  const box = new SaveShelf('red-door'), s = here(box);
  s.choose(meal); s.go('hub');
  s.hero.vel.z = 2;
  s.belt.speed = 3; s.tick();
  expect(s.life.read(MEAL)?.progress ?? 0).toBe(0);
  s.go('first');
  for (const speed of [2, 3, 2, 1]) { s.belt.speed = speed; s.tick(); }
  expect(s.life.read(MEAL)?.progress).toBe(1);
  s.belt.speed = 0; s.tick(); s.belt.speed = 3; s.tick();
  expect(s.life.read(MEAL)?.progress).toBe(2);
  s.hero.vel.z = 0;
  s.go('five'); const put = s.first;
  expect(put.word).toContain('loose lid'); put.press();
  expect(s.life.read(MEAL)).toMatchObject({ step: 'rest-five', progress: 0, where: 'five' });
  s.visit.keep(); s.end();
  const back = here(box);
  expect(back.life.read(MEAL)?.load).toBe('resting');
  back.choose(meal);
  for (const site of stations.filter(site => site !== 'five')) {
    back.go(site); const button = back.first; back.go('third');
    button.press(); expect(back.life.read(MEAL)?.step).toBe('carry');
    back.go(site); back.first.press();
    expect(back.life.read(MEAL)).toMatchObject({ step: 'rest-' + site, where: site, load: 'resting' });
    back.choose(meal);
  }
  back.go('five'); const serve = back.first;
  serve.press(); back.next(); back.hold(); serve.press();
  expect(back.life.read(MEAL)).toMatchObject({ choice: 'five', paid: ['job'] });
  expect(back.state.paid).toHaveLength(1);
  back.end();
});

test('a single held press cannot lift a just-rested meal or put it straight back', () => {
  const s = here();
  s.choose(meal); s.go('drum');
  for (const [word, step] of [['Rest the tray', 'rest-drum'], ['Lift the covered tray', 'carry']]) {
    expect(s.first.word).toBe(word);
    s.state.held = true; s.first.press();
    expect(s.state.held).toBe(false);
    s.tick(.8);
    expect(s.life.read(MEAL)?.step).toBe(step);
  }
  expect(s.state.paid).toHaveLength(0);
  s.end();
});

test('a meal remains on one shelf over a reload. Both hands come free after an interrupted or finished pass', async () => {
  const box = new SaveShelf('red-door'), first = here(box);
  first.choose(meal); first.go('drum'); first.first.press(); first.visit.keep(); first.end();
  const s = here(box), stage = new Scenery(s.o, s.life);
  show(stage); await stage.ready();
  const tray = s.scene.getObjectByName('covered shift meal')!;
  const lid = s.scene.getObjectByName('shift meal lid')!;
  const shelf = (site: 'drum' | 'five') => {
    stage.draw();
    expect(tray.visible && lid.visible).toBe(true);
    expect(Math.hypot(tray.position.x - racks[site][0], tray.position.z - racks[site][1])).toBeLessThan(.08);
    return lid.position.y - tray.position.y;
  };
  s.go('drum');
  expect(shelf('drum')).toBeCloseTo(0);
  const lift = s.first;
  s.state.fighting = true; lift.press();
  expect(s.life.read(MEAL)?.step).toBe('rest-drum');
  s.state.fighting = false; lift.press();
  expect(s.life.read(MEAL)?.step).toBe('carry');
  s.go('five'); s.first.press(); s.next(); s.tick(.7); stage.draw();
  const grip = s.playing?.body?.(.01)?.contact;
  expect(grip?.left).toBeTruthy(); expect(grip?.right).toBeTruthy();
  expect(tray.visible).toBe(true);
  expect(grip!.right!.y).toBeCloseTo(tray.position.y + .19);
  s.state.move.y = -1; s.tick(); s.state.move.y = 0;
  expect(s.playing).toBeUndefined();
  expect(sight(s.visit)?.serving).toBeUndefined();
  expect(s.life.read(MEAL)?.step).toBe('carry');
  s.first.press(); s.next(); s.hold();
  expect(sight(s.visit)?.serving).toBeUndefined();
  expect(shelf('five')).toBeLessThan(-.08);
  expect(s.state.paid).toHaveLength(1);
  s.tick(90); stage.draw();
  expect(tray.visible || lid.visible).toBe(false);
  stage.end(); s.end();
});

test('scenery, a mute keeper’s whole exchange and the food leave no mesh or guest behind', async () => {
  const s = here();
  expect([2, 6, 13, 17, 22].map(keeperHour)).toEqual(['away', 'watch', 'meal', 'mend', 'away']);
  for (let n = 0; n < 2; n++) {
    const scene = new Scenery(s.o, s.life);
    show(scene);
    await scene.ready();
    const people = [...guestsIn(s.scene)];
    expect(people).toHaveLength(2);
    const keeper = people.find(p => p.mute)!;
    s.go('first');
    const phases = new Set();
    for (let i = 0; i < 36; i++) {
      s.tick(.25); scene.draw();
      phases.add(keeper.now(.25)[0]?.pose);
    }
    expect([...phases]).toEqual(expect.arrayContaining(['up', 'grips', 'push']));
    expect(keeper.now(.25).map(person => person.who.id)).toEqual(['visitor/keeper-fung']);
    s.visit.quests.elsewhere = () => true;
    expect(keeper.now(.25).map(person => person.who.id)).toEqual(['visitor/keeper-lai']);
    s.visit.quests.elsewhere = () => false;
    const props = s.scene.children[0].children;
    const forge = props.find(p => p.name === 'tested forge pin')!;
    expect(forge.visible).toBe(!!n);
    if (!n) {
      s.visit.file.hero.get(jobs).paid['engine-row.pin'] = s.visit.city.clock.now + 100;
      scene.draw();
      expect(forge.visible).toBe(true);
      expect(s.life.read(GAPS)).toBeUndefined();
    }
    const vanes = props.filter(p => p.name.startsWith('shadow sight '));
    expect(vanes).toHaveLength(3);
    const y = vanes[2].position.y;
    for (let i = 0; i < 200 && vanes[2].position.y === y; i++) { s.tick(.025); scene.draw(); }
    expect(vanes[2].position.y).not.toBe(y);
    if (!n) s.choose(meal);
    s.go('door'); scene.draw();
    const tray = props.find(p => p.name === 'covered shift meal')!;
    expect(Math.abs(tray.position.z - s.hero.pos.z)).toBeLessThan(.5);
    scene.end();
    expect([...guestsIn(s.scene)]).toHaveLength(0);
    expect(s.scene.children).toHaveLength(0);
  }
  s.end();
});

test('Fung and her relief use the same pivoting handle. The night line stays at rest', async () => {
  const s = here(), { scene, visit } = s;
  const stage = new Scenery(s.o, s.life);
  show(stage); await stage.ready(); s.go('flag');
  const keeper = [...guestsIn(scene)].find(group => group.mute)!;
  const bar = scene.getObjectByName('reply handle')!;
  for (const relief of [false, true]) {
    visit.quests.elsewhere = () => relief;
    for (const [t, pose, ahead] of [[3.4, 'grips', .4], [4.56, 'push', .6]] as const) {
      s.tick((8 + t - visit.city.clock.now % 8) % 8); stage.draw();
      const [actor] = keeper.now(0);
      expect(actor.pose).toBe(pose);
      expect(bar.visible).toBe(true);
      const angle = bar.rotation.z;
      const handle = bar.position.x - .071 * Math.cos(angle) + 1.268 * Math.sin(angle);
      expect(Math.abs(handle - actor.pos.x - ahead)).toBeLessThan(.025);
    }
  }
  s.tick(visit.city.clock.until(13));
  s.tick((8 + 6.1 - visit.city.clock.now % 8) % 8);
  expect(keeper.now(0)[0]?.holds).toEqual(['bowl', 'sticks']);
  s.tick(visit.city.clock.until(22)); s.tick(1 / 60); stage.draw();
  expect(visit.hour).toBeGreaterThanOrEqual(22);
  expect(keeper.now(0)).toHaveLength(0);
  expect(bar.rotation.z).toBe(0);
  s.go('knot');
  const tug = scene.getObjectByName('tug handle')!;
  for (const choice of [0, 1, 0, 0]) s.choose(links, choice);
  stage.draw();
  expect(tug.visible).toBe(true);
  expect(tug.rotation.z).toBeLessThan(-.15);
  s.tick(.64); stage.draw();
  expect(Math.abs(tug.rotation.z)).toBe(0);
  stage.end(); s.end();
});

test('the completed campaign save keeps the street jobs open with Lai on duty', async () => {
  const s = here(new SaveShelf('all-over')), { scene, visit } = s;
  expect(visit.quests.done(cityHours.bothHands)).toBe(true);
  const stage = new Scenery(s.o, s.life);
  show(stage); await stage.ready();
  s.tick(visit.city.clock.until(16)); s.go('flag'); stage.draw();
  const keeper = [...guestsIn(scene)].find(group => group.mute)!;
  expect(keeper.now(0).map(person => person.who.id)).toEqual(['visitor/keeper-lai']);
  s.choose(breath); s.choose(meal);
  for (const choice of [0, 1, 0, 0]) s.choose(links, choice);
  expect(s.life.read(links.id)).toMatchObject({ result: 'won', choice: 'joined' });
  expect(visit.quests.done(cityHours.bothHands)).toBe(true);
  stage.end(); s.end();
});

for (const id of ['red-door', 'all-over'] as const) test(id + ' · Tam’s gauges turn with the row and line up once per whistle, even after a night reload', async () => {
  const box = new SaveShelf(id);
  async function visit() {
    const s = here(box), stage = new Scenery(s.o, s.life);
    show(stage); await stage.ready();
    const glass = s.scene.getObjectByName('Tam glass')!;
    const dials = ENGINES.map(w => s.scene.getObjectByName('Tam wheel ' + w.id)!);
    expect(glass.visible).toBe(false);
    s.hero.pos = { ...watch.vent };
    const read = () => {
      stage.draw();
      expect(glass.visible && dials.every(w => w.visible)).toBe(true);
      return dials.map(w => w.rotation.z);
    };
    return { ...s, glass, dials, read, stop() { stage.end(); s.end(); expect(s.scene.children).toHaveLength(0); } };
  }
  const s = await visit(), start = s.read();
  s.tick(BEAT);
  const next = s.read();
  for (const [i, e] of ENGINES.entries()) {
    const still = e.stands || e.id === 'three' && id === 'all-over';
    expect(start[i] - next[i]).toBeCloseTo(still ? 0 : STEP);
  }
  expect(s.life.read(RELAY)).toBeUndefined();
  s.tick(s.visit.city.clock.until(23)); s.choose(relay);
  expect(s.life.read(RELAY)?.step).toBe('vent');
  expect(s.read()[1]).toBeCloseTo(-1.7);
  s.choose(relay); s.tick(1);
  expect(s.read().every(a => a === 0)).toBe(true);
  // A strip against the inside face of the tin, above the whole opening.
  // Its rear and all five blades clear both the slats and the stair sightline.
  const top = LOUVRES.sill + LOUVRES.count * LOUVRES.pitch;
  const bounds = new Box3().setFromObject(s.glass);
  expect(bounds.min.x).toBeGreaterThan(LOUVRES.x + .065);
  expect(bounds.min.y).toBeGreaterThan(top + .04);
  for (const d of s.dials) {
    const b = new Box3().setFromObject(d);
    expect(b.min.y).toBeGreaterThan(top);
    expect(b.min.x).toBeGreaterThan(LOUVRES.x + .1);
    expect(b.min.z).toBeGreaterThan(bounds.min.z);
    expect(b.max.z).toBeLessThan(bounds.max.z);
  }
  // Conservative 50 degree view from the bench side of the stove.
  for (const [width, height] of [[1440, 900], [402, 874]]) {
    const camera = new PerspectiveCamera(50, width / height, .1, 100);
    camera.position.set(-194.3, 491.72, LOUVRES.z);
    camera.lookAt(s.glass.position); camera.updateMatrixWorld();
    const marks = s.dials.map(d => new Vector3().copy(d.position).project(camera));
    expect(marks.every(p => Math.abs(p.x) < .8 && Math.abs(p.y) < .1 && p.z < 1)).toBe(true);
    for (let i = 1; i < marks.length; i++) expect((marks[i - 1].x - marks[i].x) * width / 2).toBeGreaterThan(36);
  }
  s.visit.keep(); s.stop();
  const back = await visit();
  expect(back.visit.hour).toBeGreaterThanOrEqual(23);
  expect(back.read().every(a => a === 0)).toBe(true);
  back.tick(3.5); expect(back.read()[1]).toBeCloseTo(-1.7);
  expect(back.life.read(RELAY)?.step).toBe('stamp');
  expect(back.life.read(CLASP)).toBeUndefined();
  expect(back.state.paid).toHaveLength(0);
  back.stop();
});

for (const [index, choice] of ['edge', 'pair'].entries()) test(choice + ' reaches the next sunset after the street reloads', async () => {
  const box = new SaveShelf('red-door'), first = here(box);
  for (const i of [0, 0, 0, 0, 0, 1, 0, 0, index]) first.choose(breath, i);
  first.visit.keep(); first.end();
  const back = here(box), { visit, scene, life } = back;
  expect(life.read(GAPS)?.choice).toBe(choice);
  const scenery = new Scenery(back.o, life);
  show(scenery); await scenery.ready();
  back.go('tea'); back.tick(visit.city.clock.until(18)); scenery.draw();
  expect(scene.getObjectByName('family tea')?.visible).toBe(choice === 'edge');
  const kite = scene.getObjectByName('delivery kite')!;
  expect(kite.visible).toBe(choice === 'pair');
  const z = kite.position.z;
  back.tick(.7); scenery.draw();
  if (choice === 'pair') expect(kite.position.z).not.toBe(z);
  const family = [...guestsIn(scene)].find(group => !group.mute)!;
  expect(family.now(0)).toHaveLength(choice === 'edge' ? 2 : 0);
  back.tick(visit.city.clock.until(22)); scenery.draw();
  expect(scene.getObjectByName('family tea')?.visible).toBe(false);
  expect(family.now(0)).toHaveLength(0);
  scenery.end(); back.end();
});

test('the saved, torn and spliced signals at Six follow the actual Runaway report', async () => {
  const s = here(), { scene, life, visit } = s, event = eventKey('runaway');
  const scenery = new Scenery(s.o, life);
  show(scenery); await scenery.ready();
  s.go('flag');
  const signs = () => {
    scenery.draw();
    return ['saved mast', 'torn pennant', 'spliced sling'].filter(name => scene.getObjectByName(name)?.visible);
  };
  expect(signs()).toEqual([]);
  expect(life.start(event, { occurrence: 1, step: 'mast' })).toBe(true);
  expect(life.finish(event, 1, { result: 'left' })).toBe(true);
  report(visit, 'runaway', 'left');
  expect(signs()).toEqual(['torn pennant']);
  expect(life.mend(event, 1, 'sling')).toBe(true);
  report(visit, 'runaway', 'won');
  expect(signs()).toEqual(['spliced sling']);
  expect(life.start(event, { occurrence: 2, step: 'mast' })).toBe(true);
  expect(life.finish(event, 2, { result: 'won' })).toBe(true);
  report(visit, 'runaway', 'won');
  expect(signs()).toEqual(['saved mast']);
  expect(s.state.paid).toHaveLength(0);
  scenery.end(); s.end();
});
