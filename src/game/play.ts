// The game on the page: what world/page.ts calls when ?city=1 is played and not only walked. It owns the Game and
// everything of it that is seen and heard; the page keeps the loop, the streaming and the city's look.
//   ?city=1                       the game: where they left off, or from its beginning
//   ?city=1&new=1                 a fresh start: the game that was kept is forgotten
//   ?city=1&quest=<quest id>      a TEST start at that quest, at its level; it says so on the screen. It keeps nothing
//   ?city=1&bot=1                 somebody who has never played holds the pad (stranger.ts)
//   ?city=1&walk=1 (or ?at=...)   the empty city to walk in, as before
import * as THREE from 'three/webgpu';
import type { SpringCamera } from '../actors/camera';
import type { Mover } from '../actors/mover';
import type { PageSound } from '../audio/page';
import { Workshops } from '../chapter/workshops';
import { linesAhead, linesIn } from '../audio/voices/ahead';
import { LINES, type LineId } from '../audio/voices/lines';
import { fetchPlan, heldPlan } from '../city/held';
import { AimHelp } from '../combat/aim';
import { BossView } from '../combat/boss-view';
import { feel } from '../combat/feel';
import { Framing } from '../combat/framing';
import { TalkCam } from './talk-cam';
import { TalkLens, type Talk } from './talk-lens';
import { clearWay } from '../town/clearing';
import { TradeLens } from './trade-lens';
import { takeElbow } from '../chapter/inspection-hands';
import { tallOf } from '../town/game';
import { crownOf, type Crown } from '../town/view';
import type { PersonId } from '../quests/people';
import { ArenaHud } from '../combat/hud';
import { Kit } from '../combat/kit';
import { fightLens } from '../combat/lens';
import { FightView } from '../combat/view';
export { gang } from '../combat/bodies';
import type { Vec } from '../core/hook';
import type { Input } from '../core/input';
import type { Place } from '../core/place';
import type { Rides } from '../core/rides';
import { setWet } from '../hero/materials';
import { angDiff, clamp, damp } from '../core/rng';
import { CityNav } from '../foes/city-nav';
import { COURIER } from '../hero/params';
import { Scales } from '../cityscape/scales';
import { COURIER_OUTFIT } from '../hero/garments';
import { create, type Hero } from '../hero/hero';
import { headFor } from '../heads/heads';
import type { CityDress } from '../look/city';
import { M } from '../metrics';
import type { Town } from '../town/town';
import type { View } from '../render/view';
import type { SceneLens } from '../scene/player';
import { subtitles } from '../scene/subtitles';
import type { Speaking } from '../audio/speech';
import { cover, type Choice } from '../ui/cover';
import type { ThumbKit } from '../ui/touch';
import type { HandCity } from '../ground/city';
import type { Nav } from '../foes/nav';
import { openStack, openSunny } from '../ground/open';
import type { Shade } from '../ground/shade';
import type { Columns } from '../world/columns';
import { Ahead } from '../world/ahead';
import { groundOfCity } from '../world/generate';
import { CourierBody } from './courier';
import { Game } from './game';
import { Hints } from './hints';
import { GameHud } from './hud';
import { Keeper, settleIn } from './save';
import { desks, openDesk } from '../chapter/desks';
import { dressCourier } from '../hero/equipment';
import { RACK } from '../places/stack/rack';
import { StreetPower } from '../cityscape/power';
import { printFov, type KitePhoto } from '../chapter/kite';
import { WindLine } from '../cityscape/kite';
import { HawkSight } from '../cityscape/hawk-sight';
import { GaugeYard } from '../cityscape/gauge-yard';
import { theatreInterior } from '../places/stack/theatre';
import { SurgeryLights } from '../cityscape/surgery-lights';
import { Theatre } from '../cityscape/theatre';
import { Tenants } from '../cityscape/tenants';
import { scenery, weather, type Report } from './scenery';
import { StartLines } from '../cityscape/start-lines';
import { DispatchView } from '../cityscape/dispatch';
import { Keepsakes } from '../cityscape/keepsakes';
import { WindPrint } from '../ui/wind-print';
import { Bulletins } from '../cityscape/bulletins';
import { Stores } from '../cityscape/stores';
import { Rack } from '../cityscape/rack';
import { SWITCH } from '../places/stack/switch-house';
import { SwitchHouse } from '../cityscape/switch-house';
import { Shutters } from '../cityscape/shutters';
import { ChapterScenes } from '../chapter/camera';
import { CityScenes } from './scenes';
import { G_WORLD } from '../core/physics';
import { MomentView } from './moment-view';
import { SOUNDS } from '../town/life';
import { LiftView } from './lift';
import { LootView } from './loot-view';
import { better } from './items';
import { FolkView, GrowView } from './show';
import { Portrait } from './portrait';
import { gameScreens } from './screens';
import { Stranger } from './stranger';
import { built, START, testSave, type GameSave } from './state';
import { honestKeys, WarmUp } from './warm';
import { groundOf, districtOf, openWay } from './where';

/** near enough to stand before a lens that looks at a talk */
const by = (a: Vec, b: Vec): boolean => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < 14;
/** from the top of a head down to the eyes (m) */
const BROW = 0.12;
const near = (a: Vec, b: Vec): boolean => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < 40;
/** is this page the game, or only the city? */
export const played = (q: URLSearchParams): boolean => !['still', 'walk', 'at'].some((k) => q.has(k));

/** what is known before the world is there: the ground, and where on it this game begins */
function finaleReview(replay: boolean): void {
  const url = new URL(location.href);
  url.searchParams.delete('new');
  if (replay) url.searchParams.set('replay', 'finale');
  else url.searchParams.delete('replay');
  url.searchParams.set('go', '1');
  location.replace(url);
}

export interface Begin { replay?: boolean; /** the hand-built city the game is played in; null: the old one, off the plan */ hand: HandCity | null; shade: Shade | null; cols: Columns | Nav; save: GameSave | undefined; spawn: Vec; test: string; /** null: this game is not kept */ keeper: Keeper | null; back: boolean }
export async function begin(q: URLSearchParams): Promise<Begin> {
  // (?old=1: the city off the plan, until every District of the slice is built by hand)
  const sunny = q.get('old') === '1' ? null : q.get('stack') === '0' ? await openSunny() : await openStack(), hand = sunny?.city ?? null, plan = sunny ? null : groundOfCity((await fetchPlan()).PLAN), cols = sunny?.nav ?? plan!, id = q.get('quest'), test = id ? testSave(id) : null, nav = sunny?.nav ?? CityNav.all(plan!);
  const keeper = id || q.get('bot') === '1' ? null : new Keeper(undefined, hand?.stack ? 'nine-dragon.v2.dead-drop' : undefined);
  if (q.get('new') === '1') {
    keeper?.forget();
    // (so that coming back to this page goes on with the game, and does not throw it away again)
    const url = new URL(location.href); url.searchParams.delete('new'); url.searchParams.delete('go'); history.replaceState(null, '', url);
  }
  const current = keeper?.load() ?? null;
  const preview = hand?.stack && q.get('replay') === 'finale' && current?.save.quests.done.includes('forty-thousand')
    ? keeper?.beforeFinale() : null;
  const old = preview ?? current, save = test ?? old?.save, spawn = old ? settleIn(old, nav) : groundOf(save?.spot.on ?? START, nav);
  if (save) save.spot.at = { ...spawn };
  return { hand, shade: sunny?.shade ?? null, cols, save, spawn: { ...spawn, y: spawn.y + 0.1 }, keeper: preview ? null : keeper, replay: !!preview, back: !!old, test: test ? `${built().some((x) => x.id === id) ? 'Test start' : 'Not built yet'}: ${id}` : id ? `No such quest: ${id}` : '' };
}

/** what the title offers: where they left off first. Nothing at all when a bot plays, or they have just chosen (?go=1) */
export function choices(b: Begin, q: URLSearchParams, start: () => void): Choice[] {
  if (q.get('bot') === '1' || q.get('go') === '1') return [];
  const fresh = (): void => {
    b.keeper?.forget(true);
    const url = new URL(location.href); url.searchParams.set('new', '1'); url.searchParams.set('go', '1');
    location.replace(url);
  };
  if (b.replay) return [{name: 'Replay the finale', under: 'Gauge Yard · Practice only', go:start},
    {name: 'Return to your save', go:()=>finaleReview(false)}];
  if (!b.back) return [{ name: 'New game', under: b.test || (b.hand?.stack?'Dead Drop · Dragon Gate Square':''), go: start }];
  const level = b.save!.progress.level, home = (b.hand?.places ?? heldPlan()?.PLAN.districts ?? []).find((d) => d.id === districtOf(b.save!.spot.on));
  const actions: Choice[] = [{ name: 'Continue', under: `Level ${level}${home ? `, ${home.name}` : ''}`, go: start }];
  if (b.hand?.stack && b.save!.quests.done.includes('forty-thousand') && b.keeper?.beforeFinale()) {
    actions.push({name: 'Replay the finale', under: 'Gauge Yard · Keeps your ending', go:()=>finaleReview(true)});
  }
  actions.push({ name: 'New game', sure: `Yes, forget level ${level}`, go: fresh });
  return actions;
}


export interface Stage { view: View; /** the street's people, who draw the quests' own as well */ town: Town | null; dress: CityDress | null; lights?: import('../look/placed').PlaceLook; phone: boolean; begin: Begin; scene: THREE.Scene; camera: THREE.PerspectiveCamera; place: Place; hero: Mover; rides: Rides; cam: SpringCamera; input: Input; sound: PageSound; q: URLSearchParams }

/** letters to a line of the street's talk, two lines at once (ui/skin.css, .bark) */
const STREET_ACROSS = 42;

export class Play {
  readonly game: Game;
  readonly hints: Hints;
  readonly hud: GameHud;
  private readonly framing: Framing;
  private readonly talk: TalkCam;
  private readonly close: TalkLens;
  private readonly ahead: Ahead | null;
  private readonly aim: AimHelp;
  private readonly kit: Kit;
  private readonly fightView: FightView;
  private combatCamera = false;
  private readonly bossView: BossView;
  private readonly fightHud: ArenaHud;
  private readonly folk: FolkView;
  private readonly lift: LiftView;
  private readonly body: CourierBody;
  private readonly scenes: CityScenes | ChapterScenes;
  private readonly grow: GrowView;
  private readonly loot: LootView;
  private readonly moments: MomentView;
  private readonly power: StreetPower | null;
  private get court() { return this.city?.court.view ?? null; }
  private readonly scales: Scales | null;
  private readonly hawkSight: HawkSight | null;
  private gauges: GaugeYard | null = null;
  private get evacuation() { return this.city?.evacuation.view ?? null; }
  private clinic: SurgeryLights | null = null;
  private theatre: Theatre | null = null;
  private readonly tenants: Tenants | null;
  private get vein() { return this.city?.vein.view ?? null; }
  private get archive() { return this.city?.archive.view ?? null; }
  private get ward() { return this.city?.ward.view ?? null; }
  private get steps() { return this.city?.steps.view ?? null; }
  private readonly finder:WindPrint|null;
  private exposure: KitePhoto | null = null;
  private readonly kites: WindLine | null;
  private get market() { return this.city?.market.view ?? null; }
  private readonly startLines: StartLines | null;
  private readonly dispatch: DispatchView | null;
  private get yard() { return this.city?.yard.view ?? null; }
  private readonly keepsakes: Keepsakes | null;
  private readonly bulletins: Bulletins | null;
  private readonly stores: Stores | null;
  private readonly laundry: Rack | null;
  private readonly feeder: SwitchHouse | null;
  private readonly shutters: Shutters | null;
  private seen: SceneLens | null = null;
  private readonly tradeLens = new TradeLens();
  private faced = false;
  private readonly bot: Stranger | null;
  private readonly workshops = new Workshops();

  static async create(s: Stage, report: Report): Promise<Play> {
    const game = new Game({ place: s.place, hero: s.hero, rides: s.rides, cols: s.begin.cols, save: s.begin.save });
    return new Play(s, game, game.chapter && await scenery(s, report));
  }

  private constructor(private readonly s: Stage, game: Game, private readonly city: Awaited<ReturnType<typeof scenery>> | null) {
    const { cam, hero, scene, camera, input } = s;
    this.ahead = 'plan' in s.begin.cols ? new Ahead(s.begin.cols) : null;
    this.game = game;
    s.sound.audio.workshops = !!this.game.chapter;
    if (this.game.chapter) {
      const { kite } = this.game.chapter;
      kite.print = this.game.save.kite?.photos ? s.begin.keeper?.print ?? null : null;
      kite.onAim = aim => { cam.yaw = aim.yaw; cam.pitch = aim.pitch; };
      kite.onPhoto = shot => { this.exposure = shot; };
    }
    const { fight } = this.game;
    this.framing = new Framing(cam, fight); this.talk = new TalkCam(cam, s.place.phys); this.close = new TalkLens(s.place.phys); this.aim = new AimHelp(cam, fight); this.kit = new Kit(fight);
    this.fightView = new FightView(scene, camera, fight, { wet: [] }, { tier: s.phone ? 'phone' : 'desktop', shared: s.town?.view.shared, nearby: s.phone && !!game.chapter });
    honestKeys(s.view.renderer);
    this.warmUp = new WarmUp(scene, () => this.fightView.stock());
    this.fightHud = new ArenaHud(fight, camera, true, this.fightView);
    // the real Courier, dressed city or grey
    const { view, dress, phone } = s, tier = phone ? 'heroPhone' : 'hero', body = dress?.body ?? create(COURIER, 1, tier, { head: headFor({ params: COURIER, seed: 1, tier, outfit: COURIER_OUTFIT }) });
    this.courier = body;
    if (s.town) s.town.view.courier = body;
    if (!dress) view.setBody(body.group);
    this.fightView.sword = body.sword;
    const { teller } = s.sound;
    this.body = new CourierBody(body, hero, fight, s.rides, () => this.lift.seen ?? this.game.passing.look, () => {
      // (a scene told in the box is nobody's talk: there he looks at whoever speaks, if they stand near)
      const b = this.game.box, w = b?.now, id = b?.who ?? (w && w.who !== 'courier' && !this.lift.seen ? w.who : null);
      const p = id && w ? this.game.folk.bodies.find((x) => x.person.id === id && Math.hypot(x.pos.x - hero.pos.x, x.pos.z - hero.pos.z) < 12) : null;
      return p && w ? { eyes: { x: p.pos.x, y: p.pos.y + 0.93 * (tallOf(p.person.id) ?? 1.7), z: p.pos.z }, mine: w.who === 'courier' } : null;
    }, (face) => teller.now && LINES[teller.now.id]?.who === 'courier' ? teller.mouth(face, s.sound.audio.latency) : 0);
    view.onPose = (m, feet, _shown, k) => { dress?.walked(feet, m.grounded); const lens = this.seen!, acted = this.scenes.draw(this.dt, this.k, feet, lens); this.stands(feet, acted, k); };
    this.scenes = this.game.chapter ? new ChapterScenes(s, this.game, body)
      : new CityScenes({ game: this.game, scene, place: s.place, hero, cam, rides: s.rides, sound: s.sound, dress, phone });
    this.grow = new GrowView(scene);
    // (one sound for a handful, not one for each coin)
    let rang = -1;
    this.loot = new LootView(scene, () => { if (this.game.time - rang > 0.12) { rang = this.game.time; s.sound.audio.play('cash', { volume: 0.35, pitch: 1.2 }); } });
    this.power = this.game.chapter && new StreetPower(scene, this.game.chapter, s.sound.audio, s.lights?.look.lamps);
    this.scales = this.game.chapter && new Scales(scene, this.game.chapter.market);
    this.hawkSight = this.game.chapter && new HawkSight(scene, this.game.chapter, body.bones[body.rig.id.chest], s.lights?.look.lamps);
    this.fightView.hawkHasSight = !!this.hawkSight;
    if (!phone) this.stageRooms();
    this.tenants = this.game.chapter && new Tenants(scene, this.game.chapter);
    if (this.hawkSight) weather(s, this.hawkSight.group);
    this.kites = this.game.chapter && new WindLine(scene, this.game.chapter.kite);
    this.startLines = this.game.chapter && new StartLines(scene, this.game.chapter.challenges);
    this.dispatch = this.game.chapter && new DispatchView(scene, this.game.chapter.station);
    this.keepsakes = this.game.chapter && new Keepsakes(scene, this.game.chapter,
      (id,pos,pitch,volume)=>s.sound.audio.play(id,{pos,pitch,volume}),s.lights?.look.lamps);
    this.finder = this.game.chapter && new WindPrint();
    this.bulletins = this.game.chapter && new Bulletins(scene, s.view, this.game.chapter, this.scenes.player);
    this.stores = this.game.chapter && new Stores(scene, phone, this.game.chapter, s.sound.audio);
    this.laundry = this.game.chapter && new Rack(scene, phone);
    this.feeder = this.game.chapter && new SwitchHouse(scene, phone, s.lights?.page.builds);
    this.shutters = this.game.connections && new Shutters(scene, this.game.connections);
    this.moments = new MomentView(scene, this.game, phone, (x, z, y) => { const h = s.place.phys.cast(x, y + 1.2, z, 0, -1, 0, 4, G_WORLD); return h ? y + 1.2 - h.t : y; });
    this.lift = new LiftView(scene, this.game, (cue, pos) => { s.sound.audio.play(cue as 'lift', { pos, volume: cue === 'lift' ? 1 : 1.3, pitch: cue === 'gong' ? 0.55 : 0.8 }); if (cue === 'hit_metal') s.town?.notice(pos, 45); if (cue !== 'lift') cam.shake(cue === 'gong' ? 0.55 : 0.3); });
    this.crown = (id) => this.scenes.crown(id) ?? s.town?.crown(id) ?? null;
    this.folk = new FolkView(scene, this.game, this.crown);
    this.bot = s.q.get('bot') === '1' ? new Stranger(this.game, s.rides).holds(cam) : null;
    this.hints = new Hints(this.game);
    this.hud = new GameHud(this.game, this.hints, camera, input, s.begin.test);
    // (one thing at a time: the street's own talk is not written over ours)
    this.fightHud.written = (f) => this.hud.shows(f);
    // An offer such as “Talk to Shan” can stay open for the whole exchange.
    // It has its own row. Only spoken dialogue or a scene supersedes the captions.
    this.hud.overheard = () => (!s.town || this.game.speaking ? null : subtitles(s.town.said(), STREET_ACROSS)[0] ?? null);
    if (this.game.chapter) desks(this.game.chapter, s.sound.audio);
    gameScreens(this.game, {
      stand: (pane) => { if (pane) this.portrait.open(pane, hero.pos, hero.facing, hero.grounded, s.view.sunFrom, s.place.phys); else this.portrait.close(); },
      turn: (by) => { this.portrait.turn += by; },
      again: () => this.hud.again,
    });
    this.keep();
    s.sound.fight(fight);
    this.voices();
    feel(fight, cam);
    this.bossView = new BossView(scene, camera, fight, cam);
    this.game.on((e) => {
      if (e.type === 'coins') this.hud.coin();
      if (e.type === 'startle') s.town?.notice(e.at, e.secs);
      if (e.type === 'bell') { this.court?.ring(); s.sound.audio.play('bell', { pos: e.at, pitch: .5 }); }
      if (e.type === 'train') s.sound.audio.play('monorail_pass', { pos: e.at });
      if (e.type === 'out') console.info(`get me out: from ${[e.from.x, e.from.y, e.from.z].map((v) => v.toFixed(1)).join(', ')} to ${e.street}`);
      const { audio } = s.sound;
      if (e.type === 'level') {
        this.grow.burst(); cam.shake(0.25); audio.play('level_up');
        this.hud.banner(`Level ${e.grown.level}`, `Health +${e.grown.health}. Your cuts land harder.${e.grown.weapon ? `<br>New: ${e.grown.weapon}` : ''}`, 4);
      }
      if (e.type === 'quest_done') { audio.play('quest_done'); this.hud.banner(e.quest.name, 'Done'); if (e.quest.main) this.hud.finished = true; }
      if (e.type === 'step_done') audio.play('quest_step');
      if (e.type === 'loot') {
        const h = s.place.phys.cast(e.at.x, e.at.y + 1, e.at.z, 0, -1, 0, 5, G_WORLD);
        this.loot.fall(e.at, h ? e.at.y + 1 - h.t : e.at.y, e.coins, e.parts, e.item);
        // (only what is worth stopping for is said: something better than what is on)
        const { item } = e;
        if (item && !e.full && better(item, this.game.save.gear, this.game.progress.save.level) > 0) this.hud.found(item);
      }
      if (e.type === 'worn' || e.type === 'claimed' || e.type === 'recycled') { audio.play('weapon_swap'); this.dirty = true; }
      if (e.type === 'sold') { audio.play('cash'); this.dirty = true; }
      if (e.type === 'bought') { audio.play('cash'); this.game.say(`${e.name}: yours`, 2); }
    });
  }
  private keep(): void {
    const { keeper, back } = this.s.begin, { game } = this;
    if (this.s.begin.replay) {
      this.hud.returnToCity = () => finaleReview(false);
      this.hud.replay = () => finaleReview(true);
      game.say('Finale replay · Your original save stays intact', 6);
      return;
    }
    if (back && game.save.seconds > 20) game.say('Welcome back', 3);
    if (!keeper) return;
    if (game.chapter) {
      const checkpoint = () => {
        if (keeper.markFinale(game.kept())) this.hud.replay = () => finaleReview(true);
        else game.say('Couldn’t save the Gauge Yard replay. Check browser storage.', 8);
      };
      if (keeper.beforeFinale()) this.hud.replay = () => finaleReview(true);
      else if (game.save.quests.on['forty-thousand'] === 0) checkpoint();
      game.on(e => {
        if (e.type === 'step' && e.quest.id === 'forty-thousand' && e.step.goal.do === 'scene' &&
          e.step.goal.id === 'the-wheel') checkpoint();
      });
    }
    // Leaving the title for a finale replay keeps both saved slots exactly as they were.
    const now = (): void => { if (cover.playing) keeper.keep(game.kept()); };
    game.on((e) => { if (e.type === 'step' || e.type === 'quest_done' || e.type === 'level') this.dirty = true; });
    // a phone tells a page that it is hidden, and often nothing after that
    document.addEventListener('visibilitychange', () => { if (document.hidden) now(); });
    addEventListener('pagehide', now);
    this.hud.again = () => { keeper.forget(true); location.reload(); };
  }
  /** written down now; false when it cannot be */
  save(): boolean { return this.s.begin.keeper?.keep(this.game.kept()) ?? false; }
  /** something was won since the last write: not kept in the middle of the tick that won it */
  private dirty = false;
  /** who says it is where it is heard from; what may be said soon is fetched a quest ahead */
  private voices(): void {
    const { game, s: { sound: { teller } } } = this;
    game.voice = (w) => {
      teller.hush();
      const escort = game.chapter?.contracts.escort;
      const person = [...game.folk.bodies, ...game.moments.people, ...(game.chapter?.blackout.people ?? []), ...(escort ? [escort] : [])].find((b) => b.person.id === w.who), foe = game.fight.foes.find((f) => f.alive && f.awake);
      const here = w.who === 'courier' || w.who === 'ma' && w.through ? null : person && near(person.pos, this.s.hero.pos) ? () => ({ x: person.pos.x, y: person.pos.y + 1.5, z: person.pos.z }) : !person && foe ? () => foe.chest : null;
      // The same spacing answers from the carriage glass at the end.
      if (w.id==='you.beside' && game.chapter) {
        const palm = game.folk.of('shan').pos;
        for (const delay of [0,.3]) this.s.sound.audio.play('pane_tap',{pos:{...palm,y:palm.y+1},delay});
      }
      // (a line the voices do not know yet is read at a reader's pace)
      return w.id in LINES ? teller.say(w.id as LineId, here) : w.secs;
    };
    game.hush = () => teller.hush();
    const ahead = (): void => {
      const { save, quests } = game.log, first = game.log.tracked()?.quest.id;
      const next = linesAhead(quests, Object.entries(save.on).map(([id, step]) => ({ id, step })).sort((a, b) => Number(b.id === first) - Number(a.id === first)), save.done);
      const welcome = game.chapter?.shan.conversation(true);
      teller.ahead(welcome ? [...linesIn(welcome.lines),...next] : next);
    };
    game.on((e) => { if (e.type === 'step') ahead(); if (e.type === 'soon') teller.next(e.lines.filter((l) => l in LINES) as LineId[]); });
    ahead();
  }
  private dt = 0;
  private k = 0;
  private titleSeconds = 0;
  private readonly stillTitle = matchMedia('(prefers-reduced-motion: reduce)');
  /** The opening road is already in memory. Only the eye moves, so the
   * player can leave the title up without losing time with Shan. */
  private titleLens(dt: number, aspect: number): SceneLens {
    const h = this.s.hero.pos, tall = aspect < 1;
    if (!this.stillTitle.matches) this.titleSeconds += Math.min(.05, dt);
    const t = this.titleSeconds, sway = Math.sin(t * .225);
    return {
      eye: { x: h.x - (tall ? 5.32 : 4.14) - .28 * Math.cos(t * .19), y: h.y + 1.15 + .15 * sway,
        z: h.z - (tall ? .13 : .27) + .11 * sway },
      look: { yaw: -Math.PI / 2 + (tall ? 0 : .195) + .018 * sway, pitch: (tall ? .045 : .066) + .015 * Math.sin(.31 * t) },
      fov: tall ? 58 : 51, roll: 0, heroShown: true,
    };
  }
  /** what the picture is taken through, after everything that moves the play camera */
  eye(dt: number, aspect: number, k: number): SceneLens {
    // Only the playable lens may carry first-person arms and a sight. A
    // portrait, print, counter or cut can borrow that lens for a single frame.
    this.combatCamera = false;
    this.dt = dt; this.k = this.game.moments.k = k;
    const play = this.scenes.lens(dt, aspect, k), { pane } = this.portrait, lens = (this.seen = pane ? this.portrait.lens(innerWidth, innerHeight) : this.bossView.lens(dt, aspect) ?? play), { feet, eyes } = this.looked;
    if (cover.choosing && this.game.chapter && !pane) {
      const home = this.game.at(START), h = this.s.hero.pos;
      if (Math.hypot(h.x - home.x, h.y - home.y, h.z - home.z) < .55) return this.seen = this.titleLens(dt, aspect);
    }
    const panorama=this.game.chapter?.finds.lens(aspect);
    const memory=!pane&&!panorama&&!this.exposure?this.game.chapter?.shan.detail(aspect):null;
    document.body.classList.toggle('overlook',!!(panorama||memory)&&!pane);
    document.body.classList.toggle('remembering',!!memory);
    if(memory) return this.seen=memory;
    const frame=!pane&&!panorama&&!this.exposure?this.game.chapter?.kite.finder(aspect)??null:null;
    this.finder?.frame(frame);
    if(frame) return this.seen=frame.lens;
    if(panorama&&!pane){
      this.seen=panorama;
      return this.seen;
    }
    if (this.exposure) {
      const { from, subject } = this.exposure;
      const dx = subject.x - from.x, dy = subject.y - from.y, dz = subject.z - from.z;
      this.seen = { eye: from, look: { yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(dy, Math.hypot(dx, dz)) },
        roll: 0, fov: printFov(aspect), heroShown: false };
      return this.seen;
    }
    const counter = !pane && this.tradeLens.frame(this.game);
    if (counter) {
      clearWay(counter.eye, counter.eye);
      return this.seen = counter;
    }
    this.combatCamera = lens === play && !this.scenes.player.directing && !this.game.framed &&
      !this.game.box && !this.game.shop && !this.close.on && !cover.choosing;
    // whoever stands before the hero, or before the one who speaks to them, gives way; a foe not altogether
    clearWay(lens.eye, (this.game.framed || this.game.fight.boss.holds) && !pane ? lens.eye : (pane ? null : eyes) ?? { x: feet.x, y: feet.y + 1.15, z: feet.z }, this.game.framed ? 1 : this.game.fight.fighting ? 0.45 : 0);
    return lens;
  }
  private readonly looked: { feet: Vec; eyes: Vec | null } = { feet: { x: 0, y: 0, z: 0 }, eyes: null };
  /** the Courier stands there to be looked at (the character screen) */
  get posing(): boolean { return this.portrait.pane !== null; }
  private readonly portrait = new Portrait();
  private stands(feet: Vec, acted: Parameters<CourierBody['draw']>[2], k: number): void {
    const { portrait: p, body } = this, on = p.pane !== null;
    body.posed = on ? p.facing : null;
    body.draw(this.paused && !on ? 0 : on ? this.dt : this.game.fight.slowed(this.dt), on ? p.feet : feet, acted, k, on ? null : this.game.chapter?.carriage.seat);
    const { anim, rig } = this.courier;
    this.s.lights?.look.ground.water.step(this.game.time, anim.feet, rig.restPos[rig.id.toeL].y,
      !on && !this.game.framed && this.courier.group.visible && !!this.courier.ground);
    if (this.scenes.player.main?.data.id === 'carriage-three') takeElbow(this.game.chapter?.staged.get('tenant'), body.body);
  }
  speaking(): Speaking[] { return this.scenes.player.speaking(); }
  /** something overhead that everybody looks up at now: the lift, as it sticks */
  get sight(): Vec | null { return this.lift.seen; }
  /** how much of these real seconds goes by: time drags for a moment when a blow has told */
  pace(dt: number): number { return this.game.fight.pace(dt); }
  get paused(): boolean { return this.hud.paused; }
  /** A runner can sidestep across the scales without losing sight of the moving cars. */
  get followRunner() { return !this.fighting && !this.game.chapter?.station.sorting; }
  get movement() { return this.bot?.hand.move ?? this.s.input.move; }
  get fighting(): boolean { return this.game.fight.fighting || this.game.fight.fighter.fp > 0; }
  /** a drag turns the camera less down the sights */
  get slow(): number { return this.aim.slow; }

  /** one tick of everybody. The rides' turn is game.turned */
  tick(): void {
    const { input, cam, hero } = this.s, { game } = this;
    this.scenes.tick(Math.hypot(input.move.x, input.move.y) > .1);
    input.rangedMode = game.fight.fighter.drawn === 'ranged';
    game.fight.thumb = input.device !== 'desktop';
    // at the very start, and after a fall, look the way to go
    if (!this.faced && game.chapter && !this.s.begin.back && !this.s.begin.test) { this.faced = true; cam.yaw = -Math.PI / 2; hero.facing = Math.PI / 2; }
    if (!this.faced) { const t = game.target(), go = t?.go ?? (game.over ? openWay(hero.pos, game.fight.phys) : null); if (go) { this.faced = true; cam.yaw = Math.atan2(-(go.x - hero.pos.x), -(go.z - hero.pos.z)); hero.facing = cam.yaw + Math.PI; } }
    if (this.bot) { this.bot.look.yaw = cam.yaw; this.bot.look.pitch = cam.pitch; this.bot.think(); game.tick(this.bot.hand, this.bot.look); cam.yaw = this.bot.look.yaw; cam.pitch = this.bot.look.pitch; } else game.tick(input, cam);
    // a page may not sound before the first touch: the first words wait for it, but not for ever
    // (nor over the very first thing to know: how to walk)
    game.held = game.time < 8 && (!this.s.sound.audio.unlocked && !navigator.webdriver || !game.log.save.done.length && this.hints.seen.walked < 3);
    this.hints.tick();
    const { keeper } = this.s.begin;
    if (this.dirty) { this.dirty = false; keeper?.keep(game.kept()); } else keeper?.tick(M.tick, () => game.kept());
  }
  /** before the camera follows the hero: the fight's framing, or whoever is talking */
  frame(dt: number, feet: Vec, aspect: number): void {
    const { cam } = this.s, { game } = this;
    this.scenes.player.paused = this.paused;
    this.ahead?.run(feet.x, feet.z, 1.5);
    if (!this.paused) this.aim.update(dt);
    const id = game.box?.who ?? (game.chapter ? null : game.shop?.who);
    this.framing.busy = !!id || !!game.shop || game.framed; this.framing.update(dt, feet, aspect);
    const who = id && game.folk.of(id).pos, up = this.lift.seen;
    if (up) {
      // (everyone looks up: past whoever speaks, at what they speak of; a little to the side, or the hero stands before it)
      const x = up.x - feet.x, z = up.z - feet.z;
      cam.yaw += angDiff(cam.yaw, Math.atan2(-x, -z) + (aspect < 1 ? 0.08 : 0.25)) * (1 - Math.exp(-5 * dt));
      const { hero } = this.s; hero.facing += angDiff(hero.facing, Math.atan2(x, z)) * (1 - Math.exp(-5 * dt));
      cam.pitch = damp(cam.pitch, clamp(0.75 * Math.atan2(up.y - 2 - feet.y - 1.6, Math.hypot(x, z)), -0.2, 0.6), 5, dt);
    }
    this.talk.update(dt, id, up || this.close.on ? null : who || null, feet, aspect, id ? tallOf(id, !!this.game.chapter) : undefined);
  }
  /** after it: down the sights. Gives the arm to put back when the picture is drawn */
  lens(feet: Vec, aspect: number): number {
    const { cam } = this.s, f = this.game.fight.fighter, arm = cam.arm;
    cam.arm = fightLens(cam, this.s.place.phys, feet, aspect, f.fp, f.sights);
    const talk = this.talking(feet);
    this.close.update(this.paused ? 0 : this.dt, talk, cam, aspect);
    Object.assign(this.looked.feet, feet); this.looked.eyes = talk && this.close.on ? { ...(this.close.view === 'hero' ? talk.hero : talk.who).eyes } : null;
    return arm;
  }
  /** the talk on the screen, as the lens needs it. A seller's counter has none, nor a talk on a train, nor one that looks up */
  private talking(feet: Vec): Talk | null {
    const { game } = this, b = game.box, { hero } = this.s;
    if (!b?.who || this.lift.seen || game.framed || game.riding || b.who === 'courier' as string) return null;
    const p = game.folk.of(b.who), eyes = (at: Vec, facing: number, c: Crown | null, tall: number): Vec => ({ x: at.x + Math.sin(facing) * (c?.out ?? 0.06), y: at.y + (c ? c.up - BROW : tall * 0.93), z: at.z + Math.cos(facing) * (c?.out ?? 0.06) });
    if (Math.hypot(p.pos.x - feet.x, p.pos.z - feet.z) > 9) return null;
    if (b !== this.boxed) { this.boxed = b; this.lone = b.left.length === 0; }
    // (they turn to each other: the hero's face is in this as well)
    if (!this.paused && hero.grounded) hero.facing += angDiff(hero.facing, Math.atan2(p.pos.x - feet.x, p.pos.z - feet.z)) * (1 - Math.exp(-6 * this.dt));
    const others: Vec[] = [];
    for (const o of game.folk.bodies) if (o !== p && by(o.pos, feet)) others.push(o.pos);
    for (const o of game.chapter?.blackout.people ?? []) if (by(o.pos, feet)) others.push(o.pos);
    for (const o of game.moments.people) if (by(o.pos, feet)) others.push(o.pos);
    for (const o of this.s.town?.crowd.awake ?? []) if (by(o.pos, feet)) others.push(o.pos);
    const said = b.now?.who;
    return {
      // Hear the reply across Shan's face before cutting back to the Courier.
      reaction: b.now?.id === 'you.sunrise' || b.now?.id === 'shan.door' || b.now?.id === 'you.nothing' || b.now?.id === 'you.fishing',
      id: b.who, others, choices: !!b.choices, brief: this.lone, speaks: said === 'courier' ? 'hero' : said === b.who ? 'who' : null,
      who: { feet: p.pos, eyes: eyes(p.pos, p.facing, this.crown(b.who), tallOf(b.who, !!this.game.chapter) ?? 1.7) }, hero: { feet, eyes: eyes(feet, hero.facing, crownOf(this.courier), 1.74) },
    };
  }
  private readonly courier: Hero;
  private boxed: unknown = null;
  private lone = false;
  private readonly crown: (id: PersonId) => Crown | null;
  /** the train's own noise: under the feet, or going by */
  // These rooms register lamps in the light field. Once visited they keep
  // their switches and light IDs for the remainder of the session.
  private stageRooms(eye?: Vec): void {
    const chapter = this.game.chapter;
    if (!chapter) return;
    const { scene, lights, sound } = this.s;
    const field = lights?.look.lamps;
    if (!this.gauges && (!eye || Math.hypot(eye.x - 43, eye.y - 198, eye.z - 50) < 85)) {
      this.gauges = new GaugeYard(scene, chapter, field,
        (cue, pos, pitch) => sound.audio.play(cue, { pos, pitch, volume: 1.16 }));
    }
    if (!this.clinic && (!eye || Math.hypot(eye.x - 42, eye.y - 220, eye.z + 66) < 56)) {
      this.clinic = new SurgeryLights(scene, chapter.surgery, field);
      weather(this.s, this.clinic.group);
    }
    if (!this.theatre && (!eye || Math.hypot(eye.x - 42, eye.y - 220, eye.z + 57) < 51)) {
      this.theatre = new Theatre(scene, chapter, field);
    }
  }

  private rumble(): void {
    const h = this.s.hero.pos;
    for (const r of this.s.rides.rides) {
      if (r.spec.skin !== 'train') continue;
      const d = r.aboard !== null ? 0 : Math.min(...r.cars.map(({ pose: p }) => Math.hypot(p.x - h.x, p.y - h.y, p.z - h.z))), fast = Math.min(1, r.v / M.railSpeed);
      this.s.sound.audio.loop('monorail', this.paused ? 0 : 0.55 * fast * Math.max(0, 1 - d / 60) ** 2, 0.7 + 0.45 * fast);
    }
  }
  draw(dt: number): void {
    const { cam } = this.s;
    this.rumble();
    if (!this.paused && this.game.chapter && !cover.choosing) this.workshops.update(this.game,this.s.sound.audio);
    setWet(this.s.sound.wet);
    if (this.game.chapter) {
      const { log, save } = this.game;
      dressCourier(this.courier, save.gear, log.flag('shot'), log.flag('switch-clean'), log.flag('laundry-won'), this.game.chapter.challenges);
      this.fightView.dressBow(save.gear);
    }
    this.fightView.draw(this.game.fight.slowed(dt), cam, this.combatCamera);
    this.bossView.draw(this.paused ? 0 : this.game.fight.slowed(dt));
    this.lift.draw(this.game.time);
    this.folk.draw(cam.eye, this.s.hero, this.posing || cover.choosing);
    this.grow.draw(this.paused ? 0 : dt, this.s.hero.pos, cam.look.yaw); this.loot.draw(this.paused ? 0 : dt, this.s.hero.pos);
    if (this.game.chapter) this.feeder?.update(this.game.time, this.game.chapter.switchPuzzle.state,
      this.game.rides.get(SWITCH.liftId), this.k, cam.eye);
    this.power?.draw(cam.eye, this.game.time);
    const phase = this.game.chapter?.escape.state.phase;
    this.city?.update(cam.eye, this.game.time, !!phase && phase !== 'idle' && phase !== 'finale',
      cover.playing && !this.game.framed && this.game.time > .33);
    this.court?.update(cam.eye, this.game.time);
    if (this.game.chapter) this.market?.update(cam.eye, this.game.time, this.game.chapter.market.open, this.game.chapter.market.blinds, this.game.chapter.fishPump.state);
    this.scales?.draw(cam.eye, this.game.time);
    this.kites?.draw(cam.eye, this.game.time);
    this.tenants?.draw(cam.eye, this.scenes.player.main);
    this.hawkSight?.draw(cam.eye, this.scenes.player.main);
    if (this.s.phone) this.stageRooms(cam.eye);
    this.gauges?.draw(cam.eye, this.scenes.player.main);
    this.clinic?.draw(cam.eye, this.game.fight.time);
    this.theatre?.draw(cam.eye, this.scenes.player.main);
    this.s.view.silk = this.game.chapter?.kite.completed ?? false;
    if (this.game.chapter) {
      const { archive, battery, stepsFire, trolley, surgery } = this.game.chapter;
      const escape=this.game.chapter.escape.state;
      this.evacuation?.update(cam.eye, this.game.time, escape);
      this.steps?.update(cam.eye, this.game.time, trolley.state, stepsFire.state);
      const { hawk, heat, surge } = this.game.chapter;
      this.vein?.update(cam.eye, this.game.time, hawk.state, heat.state, surge.state,
        escape.vent ? 1 : escape.phase==='vein' && escape.branch==='pursue' && !escape.seal ? .156 : 0,
        this.game.chapter.defense.state.defenses[1].cooldown,
        this.game.chapter.vents.active ? this.game.chapter.vents.state.jets : undefined);
      this.archive?.update(cam.eye, this.game.time, archive.state);
      const room = surgery.state;
      this.ward?.update(cam.eye, this.game.time, room.blackout, battery.state);
      const lights = this.s.lights;
      if (lights) {
        const inside = theatreInterior(this.s.hero.pos);
        const outage = room.blackout ? 1 : room.phase === 'emergency' ? .56 : 0;
        lights.inTheatre = inside;
        // A short drop as the circuit trips, a slower return as the eyes adjust.
        const target = outage * inside;
        const response = target > lights.theatreShade ? 12 : 7;
        lights.theatreShade += (target - lights.theatreShade) * (1 - Math.exp(-response * dt));
      }
    }
    this.startLines?.update(cam.eye);
    this.dispatch?.draw(cam.eye);
    this.yard?.update(cam.eye, this.game.time, this.game.log.step('price-on-your-arm')?.goal.do === 'fight', this.game.log.flag('nine-forty'), this.game.log.flag('station-footbridge'), this.game.chapter?.station.phase === 'choose');
    this.keepsakes?.draw(cam.eye, this.game.time);
    this.bulletins?.update(cam.eye);
    this.stores?.update(cam.eye, this.game.time, this.paused ? 0 : dt);
    this.laundry?.update(this.game.time, this.game.rides.get(RACK.id), this.game.log.flag('ladder'), this.k);
    this.shutters?.draw(this.paused ? 0 : dt, cam.eye);
    this.moments.draw(this.paused ? 0 : dt, this.s.hero);
  }
  /** Copy the rendered city before the browser presents and clears the frame.
   * No HUD or phone controls appear in the print. Keep storage separate from
   * the frequent writes to the ordinary save. */
  private develop(): void {
    this.exposure = null;
    const { keeper } = this.s.begin, { kite } = this.game.chapter!;
    try {
      const src = this.s.view.renderer.domElement, photo = document.createElement('canvas');
      const shrink = Math.min(1, 960 / Math.max(src.width, src.height));
      photo.width = Math.round(src.width * shrink); photo.height = Math.round(src.height * shrink);
      const ctx = photo.getContext('2d')!;
      ctx.drawImage(src, 0, 0, photo.width, photo.height);
      const jpeg = photo.toDataURL('image/jpeg', .87);
      if (!jpeg.startsWith('data:image/jpeg;base64,')) throw Error('No print');
      kite.print = jpeg;
      const temporary = keeper && !keeper.expose(jpeg);
      this.game.say(temporary ? 'Photo in journal · Download before closing' : 'Train photograph · Saved in your journal', 4);
      this.dirty = true;
    } catch { this.game.say('The shutter worked, but the print failed. Mr Ho will still pay.', 5); }
  }
  /** with the camera where the picture was taken */
  after(dt: number): void {
    if (this.exposure) this.develop();
    const { cam } = this.s;
    this.fightHud.draw(dt, cam, this.combatCamera);
    if (this.game.chapter) openDesk(this.game.chapter);
    this.hud.draw(dt);
  }
  /** behind the title: draw what play will soon need, the way the lens looks; null when that is done */
  warm(yaw: number | null): void { this.scenes.warm = yaw; if (yaw === null) this.warmUp.done(); else this.warmUp.show(); }
  private readonly warmUp: WarmUp;
  /** the foes that are people have their bodies: the title waits for this as it does for the street's people */
  get fightersPrepared(): number { return this.fightView.people?.prepared ?? 1; }
  get peopled(): boolean { return this.fightView.people?.there ?? true; }
  thumbs(): ThumbKit { return this.kit.now(); }
}
