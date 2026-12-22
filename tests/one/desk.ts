// The mission page without a picture (pages/one/page.ts, game.ts): the real beats, places, foes and story of any mission, on the real runner, with
// hands that press nothing. For tests that ask the same of every mission. Whoever uses it mocks what draws (again.test.ts has the list).
import { readFile } from 'node:fs/promises';
import * as THREE from 'three/webgpu';
import { alone } from '../../pages/one/alone';
import { offTheEdge } from '../../pages/one/edge';
import { mayFall, mayLose, verdict } from '../../pages/one/rules';
import type { Cue, Game, Host, Mark, Mission, PlaceParts, PlayedGame, Playing } from '../../pages/one/types';
import { SpringCamera } from '../../src/actors/camera';
import { Hand } from '../../src/combat/bot';
import { Fight } from '../../src/combat/fight';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { Carrier } from '../../src/kit/carry';
import { Ways } from '../../src/kit/ways';
import { M } from '../../src/metrics';
import { Back } from '../../src/move/back';
import { Run, type RunEvent, type Starts } from '../../src/one/run';
import { HeroBody } from '../../src/yard/bodies';
import type { Shelf } from '../../src/zone/saves';
import { City, Visit } from '../../src/zone/visit';
import { noCanvas } from './no-canvas';

const DRIFT = { gone: 0, speed: 0, to: 0 };
/** Some missions paint as their places are made, and need a page that draws nothing and whose pictures are empty; in the others a page would send
 *  them to fetch their pictures */
export function pageFor(id: string): void {
  // (what a place loads from the source comes from the disk)
  globalThis.fetch = (async (at: unknown) => new Response(await readFile(`.${String(at)}`))) as typeof fetch;
  const g = globalThis as { document?: { createElementNS?: unknown } }; delete g.document; if (id !== 'm2' && id !== 'm5') return;
  noCanvas(); g.document!.createElementNS = () => ({ width: 1, height: 1, style: {}, removeEventListener() {}, addEventListener(what: string, then: () => void) { if (what === 'load') setTimeout(() => then.call(this)); } });
}
export class Desk {
  readonly hand = new Hand(); t = 0; game: PlayedGame | null = null; playing: Playing | null = null; readonly events: RunEvent[] = []; readonly run: Run<PlayedGame>; readonly visit: Visit; error: Error | null = null;
  private readonly told: Host['told'];
  constructor(readonly mission: Mission, shelf: Shelf | null = null) {
    this.visit = new Visit(new City(shelf), shelf); const { quests, counter } = this.visit, { id } = mission;
    const story = { mark: (n: string, o: string) => quests.mark(id, n, o), chose: (n: string) => quests.chose(id, n), said: () => true, count: (l: string) => counter.of(l), click: (l: string, by = 1) => counter.click(l, by), enter() {} };
    this.told = { level: 2, phone: false, line: null, cue() {}, sound() {}, story, audio: { play() {}, loop() {}, setListener() {} }, talk: (): Playing => ({ hands: 'none', tick: () => 'on', stop() {} }) } as unknown as Host['told'];
    const starts = Object.fromEntries(mission.beats.map((b) => [b.id, async (c: { place: PlayedGame; fresh: boolean; other(id: string): PlayedGame | null; tries: number }) => {
      const g = c.place; if (c.fresh) g.clean(); mission.before?.(b.id, c.fresh, DRIFT); const p = await mission.starts[b.id]({ ...c, game: g } as unknown as Cue); this.game = g; this.playing = p; const tick = p.tick.bind(p), left = alone(!!g.deck);
      return Object.assign(p, { tick: (dt: number) => verdict(tick(dt), p, { lost: g.lost, filmed: this.filmed, hero: g.hero }, () => left(dt, g.hero.pos, g.fight.foes)) });
    }])) as unknown as Starts<PlayedGame>;
    this.run = new Run<PlayedGame>(id, mission.beats, { visit: this.visit, starts, places: Object.fromEntries(Object.keys(mission.places).map((p) => [p, () => this.opens(p)])) });
    this.run.on((e) => { this.events.push(e); if (e.type === 'broken') this.error = e.error; });
  }
  async opens(id: string): Promise<PlayedGame> {
    const is = this.mission.places[id]; let g: PlayedGame;
    if ('open' in is) {
      const { hand } = this, input = { rangedMode: false, device: 'desktop', move: hand.move, consumeLook() {}, isHeld: (a: never) => hand.isHeld(a), heldFor: (a: never) => hand.heldFor(a), consume: (a: never, b?: number) => hand.consume(a, b) };
      g = await is.open({ screen: { camera: new THREE.PerspectiveCamera(52, 16 / 9), renderer: { render() {}, toneMapping: 0, toneMappingExposure: 1 } }, input, told: this.told, drift: DRIFT } as unknown as Host);
    } else { const parts = await is.build(DRIFT); g = await bare(id, parts, parts.marks[is.mark ?? 'start'], this.told, this.hand); }
    await this.mission.opened?.(g as Game); return g;
  }
  private filmed = false;
  /** can he be beaten now? */
  get loses(): boolean { return mayLose(this.playing, this.filmed); }
  /** and may he fall to his death without losing the beat? */
  get falls(): boolean { return mayFall(this.playing, this.filmed) && !this.playing!.fallLoses; }
  /** one tick of the page */
  tick(): void {
    const { run, game: g } = this, p = run.phase === 'on' ? this.playing : null; this.t += M.tick; this.hand.now = this.t; if (g) g.tick(p, run.phase !== 'on'); /* (a film counts as seen once it has been asked for its lens) */ this.filmed = !!p?.lens?.(M.tick); const was = run.beat.id; run.tick(M.tick); if (run.beat.id !== was && run.phase !== 'on') this.playing = null;
  }
  /** until it is there; the longest it may take (s) */
  async until(is: () => boolean, secs: number): Promise<boolean> { const end = this.t + secs; for (let i = 0; !is(); i++) { if (this.error) throw this.error; if (this.t > end) return false; this.tick(); if (this.run.phase === 'opens' || i % 200 === 0) await new Promise((r) => setTimeout(r)); } return true; }
}
async function bare(id: string, parts: PlaceParts, start: Mark, told: Host['told'], hand: Hand): Promise<PlayedGame> {
  const phys = await Physics.create(), { ground, marks } = parts, place = new Place(phys, { solids: ground.solids, anchors: ground.anchors ?? [], updrafts: ground.updrafts ?? [], labels: [], spawn: { ...start.at } } as never), hero = new Carrier(place, { ...start.at }, start.facing, ground.catches); hero.umbrella = false;
  let g!: PlayedGame & { moves: (() => void) | null; aboard: (() => boolean) | null };
  const ways = new Ways(phys), NONE = new Hand(); ways.look(parts.box); const cam = new SpringCamera(phys), fight = new Fight({ place, hero, level: 2, seed: id, nav: ways as never, aboard: () => !!g.aboard?.(), moved: () => g.moves?.() }), f = fight.fighter;
  hero.vital = { get hp() { return f.hp; }, set hp(v: number) { f.hp = v; }, get max() { return f.maxHp; } } as Carrier['vital']; f.drawn = 'melee';
  const body = new HeroBody(fight), back = new Back(hero, () => start), scene = new THREE.Scene(); back.fight = fight; scene.add(body.body.group, ...(parts.things ?? [])); cam.yaw = start.facing + Math.PI;
  const whole = (m: Mark): void => { hero.revive(m.at, m.facing, f.maxHp); f.revive(); };
  const low = Math.min(...Object.values(marks).map((m) => m.at.y));
  g = {
    id, scene, place, marks, hero, fight, cam, drift: DRIFT, camera: new THREE.PerspectiveCamera(), light: { dusk() {}, blackout() {}, back() {}, reset() {} }, rides: null, deck: null, him: body.body, armed: true, line: null, extras: new Set(), feet: hero.pos, kit: null, moves: null, aboard: null, ways, hand,
    ...(told as unknown as { story: object }).story, get lost() { return f.down && !hero.dead; }, talk: told.talk, cue() {}, sound() {}, show: () => false, wears() {}, stop() {}, draw() {},
    put(m: string | Mark) { const at = typeof m === 'string' ? marks[m] : m; if (!at) throw new Error(`${id} has no place called ${String(m)}`); if (hero.dead || f.down) whole(at); hero.teleport(at.at, at.facing); back.placed(); cam.yaw = at.facing + Math.PI; cam.pitch = -0.1; },
    clean() { const at = { at: { ...hero.pos }, facing: hero.facing }; for (const x of [...fight.foes]) fight.remove(x); fight.revive(at.at); whole(at); },
    tick(p: Playing | null, still: boolean) { const hands = still ? 'none' : p?.hands ?? 'all'; fight.shield = hands !== 'all' || hero.dead; fight.tick(hands === 'none' ? NONE : hand, cam); f.drawn = 'melee'; if (mayFall(still ? null : p) && offTheEdge(hero, low, parts.gone)) hero.die(hero.drop); back.tick(M.tick / hero.pace); parts.tick?.(M.tick); for (const e of [...g.extras] as { tick?(dt: number): void }[]) e.tick?.(M.tick); },
  } as unknown as typeof g;
  return g;
}
