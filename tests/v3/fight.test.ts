// M1's return trip, starting at each actual lamp landing. Run the city Line, rails, deck,
// ordinary level-one blade and director. Only the paper on the cabin needs a browser.
import { Group, Scene } from 'three/webgpu';
import { expect, it, vi } from 'vitest';
import type { Game } from '../../pages/one/types';
import { SpringCamera } from '../../src/actors/camera';
import { Bot, Hand, ORDINARY } from '../../src/combat/bot';
import { Fight } from '../../src/combat/fight';
import { Framing } from '../../src/combat/framing';
import { USUAL } from '../../src/core/keys';
import { toCar } from '../../src/core/rides';
import { press as binding } from '../../src/core/sheet';
import type { Foe } from '../../src/foes/foe';
import { ROOF, ten } from '../../src/foes/m1';
import { TEN } from '../../src/foes/m1-ten';
import { M } from '../../src/metrics';
import { fights, known } from '../../src/mmo/hud/target';
import { CABLE_CAR, HATCH, PYLON } from '../../src/move/cars';
import { Climber } from '../../src/move/climber';
import { LAMPS } from '../../src/move/gap';
import { FLOOR, Line, STOPS, X } from '../../src/one/m1/line';
import { WeakCuts } from '../../src/play/weak-cuts';
import { heroIn, seen } from '../combat/seen';
import { box, floor, yard } from '../move/hands';

vi.mock('../../src/look/kit/prints', async (real) => ({ ...(await real<object>()), prints: async () => new Group(), carPrints: () => new Group() }));

const DT = M.tick, rounded = (v: number) => Number(v.toFixed(2));
const layouts = { desktop: 16 / 9, portrait: 390 / 844, landscape: 844 / 390 };
type Layout = keyof typeof layouts;

interface Input { passive?: boolean; press?: number; shelf?: boolean; answer?: boolean; track?: boolean }
async function play(layout: Layout, lamp: number, seed: number, input: Input = {}) {
  const { passive = false, press = layout === 'desktop' ? .29 : .4, shelf, answer } = input;
  const endZ = STOPS.out + CABLE_CAR.hz + 1.25;
  const floors = [floor(-250, 900)];
  if (shelf) floors.push(box(X, FLOOR + CABLE_CAR.roof - .5, endZ, 2.5, .5, 1));
  const place = await yard(floors), cam = new SpringCamera(place.phys), aspect = layouts[layout];
  const hero = new Climber(place, { x: X + CABLE_CAR.hx - 1.3, y: FLOOR + CABLE_CAR.roof + .05, z: STOPS.out + LAMPS.own[lamp] }, -Math.PI / 2);
  const men: Foe[] = [], sounds: string[] = [], boots: number[] = [];
  let city: Game, rescued = false;
  const fight = new Fight({ hero, place, seed, level: 1, nav: { nearest: (p) => p, path: (_, to) => [to], lineClear: () => true },
    aboard: () => !!city.aboard?.(), moved: () => city.moves?.() });
  city = { hero, fight, cam, scene: new Scene(), marks: {}, camera: { aspect }, wears: (f: Foe) => men.push(f),
    sound(id: string) { sounds.push(id); if (id === 'boots') boots.push(fight.time); },
    cue() {}, put() { rescued = true; } } as unknown as Game;
  const line = new Line(city), { game, deck } = line;
  const hand = new Hand(), thumb = fight.thumb = layout !== 'desktop';
  const player = new Bot(fight, { ...ORDINARY, press }, seed, { ranged: false, hook: false }, hand);
  const framing = new Framing(cam, fight);
  line.stands('out'); line.on(true);
  cam.yaw = player.look.yaw = Math.PI / 2;
  if (thumb || input.track) player.holds(cam);
  for (let i = 0; i < 18; i++) fight.tick(hand, cam);
  expect(hero.grounded && deck.on(hero.pos)).toBe(true);
  if (!shelf) line.goes('home');
  const beat = await ten({ game, place: game, fresh: false, tries: 0, other: () => null });
  expect(men.filter(f => f.awake && fights(f))).toHaveLength(10);
  const start = fight.time, elapsed = () => fight.time - start;
  // These are the original panels at each lamp (04354e3fa), in
  // arrival order. The men now jump in from the side, so their spawn
  // coordinates can no longer double as the expected touchdown.
  const panels = lamp === 0
    ? [[-1.7, -4.2], [1.7, -4.2], [-1.7, 0], [-1.7, 2.1], [1.7, 2.1], [1.7, -2.1], [-1.7, 4.2], [1.7, 4.2], [-1.7, 6.3], [1.7, 6.3]]
    : [[-1.7, -4.2], [-1.7, -6.3], [-1.7, 0], [1.7, 0], [-1.7, 2.1], [1.7, 2.1], [-1.7, 4.2], [1.7, 4.2], [-1.7, 6.3], [1.7, 6.3]];
  for (const f of men) {
    const from = toCar(line.pose, f.pos);
    expect(Math.abs(from.x)).toBeCloseTo(PYLON.mark, 2);
    expect(Math.abs(from.x)).toBeGreaterThan(deck.hx);
    expect(from.y - deck.y).toBeCloseTo(ROOF.drop + M.bodySkin, 2);
  }
  const z: number[] = [], landed = new Set<Foe>(), out = new Map<Foe, number>();
  const groups = [men.slice(0, 2), men.slice(2, 5), men.slice(5, 7), men.slice(7)];
  const starts = new Map<Foe, number>();
  let stranded = 0, hauled = 0, returned = 0;
  let left = Infinity, right = -Infinity, led = false, retreats = 0, held = 0, plates = 0;
  let swings = 0, hits = 0, blocks = 0, longest = 0, last = 0, hurt = 0, maxAttackers = 0, drift = 0, engaged = 0;
  const lost: string[] = [];
  const hint = new WeakCuts(fight);
  let cap: ReturnType<typeof binding> | undefined, respond = Infinity, responded = false, heavy = 0;
  let baton: Foe | undefined;
  const sight = new Map<number, number>(), strikes: number[] = [];
  fight.on((e) => {
    if (e.type === 'swing') swings++;
    if (e.type === 'hurt') {
      hurt += e.amount;
      if (e.amount > 0 && input.track) strikes.push(rounded(elapsed() - (sight.get(e.tell.id) ?? -10)));
    }
    if (e.type === 'give_up') lost.push('gave up');
    if (e.type === 'kill' && e.cause !== 'hero') lost.push(e.cause);
    if (e.type !== 'hit') return;
    if (e.hit.foe.waits || !e.hit.foe.line) lost.push('hit in reserve');
    if (e.hit.blocked && (e.hit.weak?.word !== 'Baton' || e.hit.weak.way !== 'heavy')) lost.push('unexplained block');
    if (answer && !cap && e.hit.blocked && hint.now?.way) {
      cap = binding(hint.now.way, thumb ? 'touch' : 'desktop', USUAL);
      respond = elapsed() + .25;
      baton = e.hit.foe;
    }
    if (responded && e.hit.foe === baton && e.hit.heavy && e.hit.amount > 0) heavy++;
    if (e.hit.blocked && e.hit.heavy) lost.push('blocked heavy');
    if (e.hit.blocked && e.hit.foe === men[5] && elapsed() < (starts.get(men[5]) ?? 0) + TEN.cross) held++;
    if (e.hit.blocked) blocks++;
    if (e.hit.amount > 0) { hits++; longest = Math.max(longest, elapsed() - last); last = elapsed(); }
  });
  let end = 'on';
  for (let i = 0; i < 150 / DT && end === 'on' && !hero.dead && !rescued; i++) {
    if (elapsed() >= respond && elapsed() < respond + .67) {
      hand.now += DT;
      hand.move.x = hand.move.y = 0;
      if (!responded) {
        if (cap?.hold) hand.press('attack');
        else hand.tap('heavy');
        responded = true;
      }
    } else if (!passive) {
      if (responded && hand.isHeld('attack')) hand.release('attack');
      player.think();
    }
    fight.tick(hand, player.look);
    hint.tick(DT);
    end = beat.tick(DT);
    if (shelf) {
      // A fixed platform just beyond the end, high enough to keep the line
      // slack. This guard must come back up, then fight in the last group.
      const man = men[9];
      if (!stranded && man.line && man.grounded && man.waits) {
        man.carry(p => ({ ...p, z: endZ }), 0);
        stranded = elapsed();
      }
      if (stranded && !hauled && man.line?.held) hauled = elapsed();
      if (hauled && !returned && !man.line?.held && deck.on(man.pos)) {
        returned = elapsed();
        expect(man.hp).toBe(man.maxHp);
        expect(man.line?.climbs).toBe(true);
        expect(man.waits).toBe(true);
      }
    }
    if (i % 2 === 0) {
      if (!thumb) { cam.yaw = player.look.yaw; cam.pitch = player.look.pitch; }
      framing.update(2 * DT, hero.pos, aspect, beat.shot);
      const shot = { ...cam.shot };
      cam.shot.boom *= beat.shot?.boom ?? 1;
      cam.shot.tilt = Math.max(cam.shot.tilt, Math.min(0, -.2 - cam.pitch)) + (beat.shot?.tilt ?? 0);
      cam.shot.rise += beat.shot?.rise ?? 0;
      cam.update(2 * DT, hero.pos, aspect);
      Object.assign(cam.shot, shot);
      if (input.track) for (const warning of fight.director.tells) {
        if (warning.struck || warning.done || warning.cancelled) continue;
        // Count only a view of this warning with both fighters in shot.
        const him = heroIn(cam, place.phys, aspect, hero.pos), who = seen(cam, place.phys, aspect, hero.pos, warning.foe);
        if (him >= 2 / 3 && who >= .6) sight.set(warning.id, elapsed());
      }
    }
    maxAttackers = Math.max(maxAttackers, fight.director.attackers);
    engaged = Math.max(engaged, men.filter(m => m.awake && m.open && !m.line?.held).length);
    plates = Math.max(plates, men.filter(m => fights(m) && known(m)).length);
    if (men[5].open && elapsed() < (starts.get(men[5]) ?? 0) + TEN.cross) {
      const x = toCar(line.pose, men[5].pos).x;
      left = Math.min(left, x);
      right = Math.max(right, x);
    }
    if (men[7].broken || men[7].line?.held || out.has(men[7])) led = true;
    if (led && men.slice(8).some(m => m.open && m.st === 'fight' && m.mind?.look?.stance === 'wait')) retreats++;
    men.forEach((f, index) => {
      if (f.awake && f.open && !starts.has(f)) starts.set(f, rounded(elapsed()));
      if (f.line && !landed.has(f)) {
        const l = toCar(line.pose, f.pos);
        z[index] = rounded(l.z);
        drift = Math.max(drift, Math.hypot(l.x - panels[index][0], l.z - panels[index][1]));
        landed.add(f);
      }
      if ((!f.alive || f.gone || f.yielded) && !out.has(f)) {
        if (f.yielded && !f.line?.held) lost.push('yielded off line');
        out.set(f, rounded(elapsed()));
      }
    });
  }
  const result = { layout, lamp, seed, passive, press, end, seconds: rounded(elapsed()), hp: fight.fighter.hp, hurt,
    swings, hits, blocks, strikes, gap: rounded(Math.max(longest, elapsed() - last)), maxAttackers, drift: rounded(drift),
    clacks: sounds.filter((s) => s === 'clack').length, engaged, rescued, lost, stranded, hauled, returned,
    sweep: rounded(right - left), retreats, held, cap, heavy, plates,
    z, boots: boots.map(t => rounded(t - start)),
    first: groups.map(group => Math.min(...group.map(m => starts.get(m) ?? Infinity))),
    last: groups.map(group => Math.max(...group.map(m => out.get(m) ?? Infinity))),
    out: men.map((f) => out.get(f) ?? null) };
  beat.stop(); line.stop(); place.phys.world.free();
  if (process.env.TRACE) console.info('M1', JSON.stringify(result));
  return result;
}

for (const layout of Object.keys(layouts) as Layout[]) {
  it.each([0, 1])(`M1 ten, ${layout}, return by lamp %i`, async (lamp) => {
    const r = await play(layout, lamp, 7 + lamp);
    expect(r.clacks).toBe(10);
    expect(r.maxAttackers).toBeLessThanOrEqual(1);
    expect(r.engaged).toBe(ROOF.press);
    expect(r.plates).toBe(ROOF.press);
    expect(r.sweep).toBeGreaterThan(1.2);
    expect(r.held).toBeGreaterThan(0);
    expect(r.retreats).toBeGreaterThan(0);
    expect(r.z).toHaveLength(10);
    expect(r.z.slice(0, 2).every(z => Math.abs(z - HATCH.z) < 2)).toBe(true);
    expect(r.z.slice(2, 5).every(z => Math.abs(z) < 2.5)).toBe(true);
    expect(r.boots).toHaveLength(3);
    r.boots.forEach((t, i) => {
      expect(t).toBeLessThan(r.last[i]);
      expect(r.first[i + 1]).toBeGreaterThanOrEqual(r.last[i]);
    });
    expect(r.rescued).toBe(false);
    expect(r.lost).toEqual([]);
    expect(r.end).toBe('done');
    expect(r.seconds).toBeLessThanOrEqual(120);
    expect(r.gap).toBeLessThan(6);
    expect(r.hits).toBeGreaterThan(r.blocks);
    expect(r.drift).toBeLessThan(.1);
  }, 60_000);
}
it.each(['desktop', 'portrait', 'landscape'] as const)('M1 ten with a slower cut on %s', async (layout) => {
  const r = await play(layout, 0, 27, { press: .68 });
  expect(r.end).toBe('done');
  expect(r.out.filter(t => t !== null)).toHaveLength(10);
  expect(r.seconds).toBeLessThanOrEqual(120);
}, 60_000);
it('M1 ten with time to look up between presses on portrait', async () => {
  const r = await play('portrait', 0, 27, { press: .95 });
  expect(r.end).toBe('done');
  expect(r.seconds).toBeLessThanOrEqual(120);
}, 60_000);
it.each(['desktop', 'portrait'] as const)('the heavy input offered after a repeated stop reaches that baton on %s', async layout => {
  const r = await play(layout, 0, 7, { press: .3, answer: true });
  expect(r.cap).toEqual(layout === 'desktop' ? { hold: false, caps: ['Right click'] } : { hold: true, caps: ['Cut'] });
  expect(r.heavy).toBeGreaterThan(0);
  expect(r.lost).toEqual([]);
  expect(r.end).toBe('done');
}, 60_000);
it('M1 still loses the fight on normal when the blade stays down', async () => {
  const r = await play('desktop', 0, 7, { passive: true });
  expect(r.hurt).toBeGreaterThan(0);
  expect(r.end).toBe('lost');
  expect(r.swings).toBe(0);
}, 60_000);
it.each(['desktop', 'portrait'] as const)('the roof camera shows each damaging attack before contact on %s', async layout => {
  const r = await play(layout, 0, 7, { passive: true, track: true });
  expect(r.end).toBe('lost');
  expect(r.strikes.length).toBeGreaterThan(3);
  expect(Math.max(...r.strikes)).toBeLessThan(.17);
}, 60_000);
it('retrieves a reserve stranded beyond the end of the car without spending his turn', async () => {
  const r = await play('desktop', 0, 7, { shelf: true });
  expect(r.hauled - r.stranded).toBeGreaterThan(11);
  expect(r.returned).toBeGreaterThan(r.hauled);
  expect(r.out[9]).toBeGreaterThan(r.returned);
  expect(r.lost).toEqual([]);
  expect(r.end).toBe('done');
}, 60_000);
