// The missions, each from its first picture to its last line (README.md: what fits into what).
//   ?m=2         that mission; without it, where he was (with ?at= or ?new=: the first)
//   ?at=<beat>   begin at a beat of src/one/m1.ts, whatever the save says      ?new=1   as if he had never been here
//   ?mute=1      no sound     ?clock=18   another hour     ?ratio=1   fewer pixels     ?still=1   nothing runs by itself: one.go(seconds)
// Tools read window.one.
import '../../src/talk/caption.css';
import * as THREE from 'three/webgpu';
import { listenToPage, wantsSilence, AudioEngine } from '../../src/audio/engine';
import { EASE } from '../../src/combat/ease';
import { Input } from '../../src/core/input';
import { apart } from '../../src/life/shelf';
import { M } from '../../src/metrics';
import { firstHints } from '../../src/play/first-hints';
import { HintBox } from '../../src/play/hint-box';
import { Hints, toldOn } from '../../src/play/hints';
import { OneSound } from '../../src/one/sound';
import { TickClock } from '../../src/render/frames';
import { Run, type Starts } from '../../src/one/run';
import { takesOf } from '../../src/talk/clips';
import { Log } from '../../src/talk/log';
import { Words } from '../../src/talk/mission';
import { Voices } from '../../src/talk/voice';
import { settings } from '../../src/ui/settings';
import { touchControls } from '../../src/ui/touch';
import { GoalLine } from '../../src/zone/goal-line';
import { Haul } from '../../src/zone/haul';
import { Open } from '../../src/zone/open';
import { board } from '../../src/zone/haul-board';
import { HaulView } from '../../src/zone/haul-view';
import { Keeper } from '../../src/zone/keeper';
import { City, Visit } from '../../src/zone/visit';
import { press } from '../../src/core/sheet';
import { gearPage } from '../../src/menu/pages/gear';
import { Below } from '../../src/move/cars';
import { NO_SCENES, scenePage, type Scenes } from '../../src/scene/page';
import { mmoPage } from '../../src/mmo/page';
import { SKIP_HOLD } from '../../src/scene/player';
import type { Action } from '../../src/core/input';
import { alone } from './alone';
import { after, FINISHED, HOME, missionOf, outOf, PLACES, SEEN } from './missions';
import { OneGame } from './game';
import { More } from './more';
import { ANEW, arrived, FROM, Pause, paused, wipe, STAY } from './pause';
import { verdict } from './rules';
import { Screen } from './stage';
import { choose, goes, still, titled } from './title';
import type { Cue, Drift, Free, Game, PlayedGame, Playing } from './types';

const q = new URLSearchParams(location.search), $ = (id: string): HTMLElement => document.getElementById(id)!, canvas = $('gl') as HTMLCanvasElement, wait = $('wait'), black = $('black');
const coarse = matchMedia('(pointer: coarse)').matches, dark = (on: boolean): void => { black.classList.toggle('on', on); };
/** On a phone the picture is burnt out for now (22 December): it says so before anything is loaded, and whoever wants to goes on. Take it out when the light is right there */
const ANYWAY = 'nine-dragon anyway', warned = (): Promise<void> => new Promise((go) => {
  // (asked once a visit, and not again at every mission)
  try { if (sessionStorage.getItem(ANYWAY)) { go(); return; } } catch { /* then he is asked */ }
  const at = document.createElement('div'), on = Object.assign(document.createElement('button'), { type: 'button', textContent: 'Play anyway' }); at.id = 'phone';
  at.append(Object.assign(document.createElement('p'), { textContent: 'Not ready for phones yet. Please play on a computer.' }), on); on.addEventListener('click', () => { try { sessionStorage.setItem(ANYWAY, 'yes'); } catch { /* then he is asked again */ } at.remove(); go(); }); document.body.append(at);
});
/** how far it has come: index.html watches it, and opens the page once more when nothing moves for 20 s */
const step = (name: string): void => { document.documentElement.dataset.step = name; };
/** a file that did not come: the page opens once more, if it has not done so already. True: it does */
const anew = (e: unknown): boolean => (/dynamically imported|importing a module|failed to fetch|load failed/i.test(String(e)) || !!(window as { fileGone?: string }).fileGone) && !!(window as { openAgain?: (why: string) => boolean }).openAgain?.(String(e));
async function boot(): Promise<void> {
  if (coarse) { step('waits'); await warned(); } step('begins');
  document.body.classList.add('loading');
  const shelf = await apart('one'), ask = shelf?.getItem(ANEW); if (ask) { shelf!.removeItem(ANEW); if (ask === 'all') wipe(shelf); }
  // (the title stands over the first picture while the place he was in last loads behind it. Does he want the other one, the page opens there)
  const inCity = !!shelf?.getItem(STAY), kept = shelf?.getItem('mission'), chosen = titled() ? choose({ shelf, mission: kept ?? 'm1', been: !!kept }).then((to) => { const here = (to === 'city') === inCity; if (!here) { if (to === 'city') shelf?.setItem(STAY, HOME); else shelf?.removeItem(STAY); goes(null); location.reload(); } return here ? to : null; }) : null;
  const city = new City(shelf), visit = new Visit(city, shelf), keeper = new Keeper(visit), input = new Input(canvas), drift: Drift = { gone: 0, speed: 2.5, to: 2.5 };
  // (both at once: the one waits for the graphics chip and the surfaces, the other for its files)
  // (the city: `?city`, or he was in it last. Its place comes with the mission that is played there: missions.ts, PLACES)
  const bare = !ask && !q.has('at') && !q.has('new') && !q.has('m'), stay = q.has('city') ? q.get('city') || (shelf?.getItem(STAY) ?? HOME) : bare ? shelf?.getItem(STAY) ?? null : null, where = stay !== null ? PLACES[stay] ?? PLACES[HOME] : null; if (where) shelf?.setItem(STAY, stay! in PLACES ? stay! : HOME);
  const [screen, mission] = await Promise.all([Screen.open(canvas, q), missionOf(where ? where.mission : q.has('m') ? `m${Number(q.get('m'))}` : q.has('at') || q.has('new') ? 'm1' : shelf?.getItem('mission') ?? 'm1')]), next = after(mission.id); /* (the address without ?m= goes on with it, so not with one that is only being tried) */ if (!where) { if (!chosen) { arrived(shelf, mission.id); shelf?.removeItem(STAY); } else void chosen.then((to) => { if (to === 'story') arrived(shelf, mission.id); }); }
  step('screen'); if (!FINISHED.includes(mission.id)) document.body.append(Object.assign(document.createElement('p'), { id: 'rough', textContent: 'Rough version. Not finished.' }));
  const audio = new AudioEngine(coarse ? 'phone' : 'desktop'), silent = wantsSilence(q, navigator.webdriver), ctx = silent ? null : new AudioContext(), voices = ctx && new Voices(ctx, takesOf); if (silent) audio.setMuted(true); else { listenToPage(audio, document, window); for (const e of ['pointerdown', 'keydown'] as const) addEventListener(e, () => { if (!pause.on) void ctx!.resume(); }); }
  if (q.has('new') || q.has('at') || ask) for (const k of ['heard', 'shown']) shelf?.removeItem(k);
  const heard: Record<string, string[]> = JSON.parse(shelf?.getItem('heard') ?? '{}'), goal = new GoalLine({ says: () => (free ? { standing: [], now: null } : run.goals) }), words = new Words(mission.id, { log: new Log(), voices, known: visit.quests, after: (t) => goal.flash(t), heard });
  const one = new OneSound(audio);
  /** its place when all is over: no beat is played then, and the street is his (src/zone/grounds.ts) */
  const free = where?.get ? (await where.get()).free : where && mission.free || null;
  // (what the fights bring him, and the board the screen reads it from)
  const quest = visit.quests.book.get(mission.id)!, haul = new Haul(visit, free ? { ...quest, id: 'city', level: 1 } : quest, () => keeper.soon()), lit = new WeakSet<PlayedGame>();
  /** the frames over the picture: health, round map, slots, numbers (src/mmo). One board for all: what he is paid and finds is told on it too */
  const round = mmoPage({ input, visit, mission: free ? '' : mission.id, goal: goal.root, menu: () => pause.stop(), still: (on) => pause.aside(on) }), { mmo } = round, tells = board(haul, mmo);
  /** he is in this place now: its fights pay, and what falls lies there */
  const pays = (g: PlayedGame): void => { haul.joins(g.fight); if (lit.has(g)) return; lit.add(g); const lies = new HaulView(haul, () => (g as Partial<{ feet: PlayedGame['hero']['pos'] }>).feet ?? g.hero.pos, () => game === g, (s) => audio.play(s)); g.scene.add(lies.group); g.extras.add(lies); };
  const said: { cue?: string; sound?: string; beat: string }[] = []; let game: PlayedGame | null = null, playing: Playing | null = null, passer: number | null = null;
  const told = {
    story: {
      mark: (name: string, option: string) => visit.quests.mark(mission.id, name, option), chose: (name: string) => visit.quests.chose(mission.id, name),
      count: (line: string) => visit.counter.of(line), click: (line: string, by = 1) => visit.counter.click(line, by), enter: (scene: string | null) => words.enter(scene), said: (scene: string, line?: string) => words.said(scene, line),
    },
    get level() { return haul.fights; }, phone: coarse, audio, get line() { return words.line; }, get saying() { return words.saying; }, says(id: string) { said.push({ sound: id, beat: run.beat.id }); return words.say(id); }, cue(name: string) { said.push({ cue: name, beat: run.beat.id }); /* (a beat's line for beginning again may be wanted in the middle of it too) */ const again = name === 'again' && mission.retry?.[run.beat.id]; if (again) words.again(again); else words.cue(name); },
    sound(id: string, at?: { x: number; y: number; z: number }) { said.push({ sound: id, beat: run.beat.id }); if (id.startsWith(`${mission.id}/`)) void voices?.say(id); else one.sound(id, at); }, // (a film's own words are said by whoever says the talks)
    talk(name: string): Playing { let over = false; words.talk(name, () => { over = true; }); return { hands: 'none', tick: () => (over ? 'done' : 'on'), /* (a beat that ends before its words: they go with it) */ stop() { if (!over) words.close(); } }; },
  };
  /** every fight of this page, as hard as he has it: also the next place's, made while he plays this one */
  const fights: PlayedGame['fight'][] = []; visit.onEase((id) => { for (const f of fights) f.ease = EASE[id]; });
  const open = async (id: string, own?: Free['open']): Promise<PlayedGame> => {
    const is = own ? { open: own } : mission.places[id], g: PlayedGame = 'open' in is ? await is.open({ screen, input, told, drift }) : await OneGame.open(id, screen, await is.build(drift), drift, input, told, is.mark ?? 'start');
    for (const [k, v] of Object.entries({ ...told.story, says: told.says, moves: null, aboard: null, ways: null })) if (!(k in g)) Object.assign(g, { [k]: v });
    g.fight.ease = EASE[visit.ease]; fights.push(g.fight); step(`place ${id}`); if (!own) await mission.opened?.(g as Game); step(`people ${id}`); return g;
  };
  /** what this beat needs ready before he sees anything of it: the cover stays on so long */ let warm: Promise<void> | null = null;
  // (what a beat brings for the picture and the hands, the page reads from it: the runner knows only its tick)
  const starts = Object.fromEntries(mission.beats.map((b) => [b.id, async (c: Omit<Cue, 'game'>) => {
    const g = c.place as PlayedGame; if (c.fresh) g.clean(); /* (not waited for here: they are drawn once to be ready, and nothing is drawn before the beat is there) */ warm = mission.before?.(b.id, c.fresh, drift) ?? null;
    if (mission.armed) g.armed = mission.armed.includes(b.id);
    const p = await mission.starts[b.id]({ ...c, game: g as Game }); game = g; playing = p; pays(g); const tick = p.tick.bind(p), left = alone(!!g.deck);
    return Object.assign(p, { tick: (dt: number) => verdict(tick(dt), p, g as PlayedGame & { filmed: boolean }, () => left(dt, g.hero.pos, g.fight.foes)) });
  }])) as unknown as Starts<PlayedGame>;
  const run = new Run<PlayedGame>(mission.id, mission.beats, { visit, keeper, starts, places: Object.fromEntries(Object.keys(mission.places).map((id) => [id, () => open(id)])) });

  let town: Open | null = null, lies = 0;
  const live = (): boolean => run.phase === 'on' || !!town;
  const roam = async (f: NonNullable<typeof free>): Promise<void> => {
    const g = await open(f.place, f.open), spot = shelf?.getItem('spot'); shelf?.removeItem('spot'); await f.opens?.(g as Game); g.put((spot && f.spot?.(spot)) || f.mark); game = g; haul.free = true; pays(g);
    town = await Open.begin({ place: f.ground.id, game: g as Game, ground: f.ground, visit, fight: g.fight, input, clock: visit.city.clock, mmo, haul, soon: () => keeper.soon(), menu: (page) => pause.shows(() => page(() => pause.resume())), window: (on) => pause.aside(on), missions: SEEN, mission: (id) => to(id, visit.quests.done(id) ? id : null), goes: (place, spot) => enters(place, spot) }); playing = town.playing;
    one.at(f.sounds?.mission ?? mission.id, run.beats.at(-1)!.id, f.sounds?.place ?? f.place); words.enter(null); /* (what they say after the mission, nobody says before it) */ words.street(!f.sounds && visit.quests.done(mission.id) ? mission.after ?? null : null); step('free'); cover();
  };
  /** one tick of it. Beaten, he gets up where he came in; who is down stays down */
  const walks = (g: PlayedGame): void => {
    if (!town) return; town.tick(M.tick); playing = town.playing; if (!g.lost && !g.hero.dead) { lies = 0; return; } if (!lies) { town.falls(); playing = town.playing; } const was = lies; lies += M.tick; if (was < 1.8 && lies >= 1.8) dark(true); if (lies < 2.5) return;
    lies = 0; const mark = free!.rise?.({ ...g.hero.pos }) ?? free!.mark; g.clean(); g.fight.revive(mark.at); g.put(mark); dark(false);
  };

  const hints = new WeakMap<PlayedGame, Hints>(), box = new HintBox(), more = new More(), shown = toldOn(shelf), use = Object.assign(document.createElement('div'), { className: 'hint-box' }); use.setAttribute('role', 'status'); use.hidden = true; document.body.append(use);
  // (on glass the box is the button itself: there is no other for what one takes hold of)
  const hold = (on: boolean) => (e: Event): void => { if (input.device !== 'touch') return; e.preventDefault(); input.set('interact', on); };
  use.addEventListener('pointerdown', hold(true)); for (const up of ['pointerup', 'pointercancel', 'lostpointercapture']) use.addEventListener(up, hold(false));
  const hintsOf = (g: PlayedGame): Hints => { let h = hints.get(g); if (!h) hints.set(g, (h = new Hints(firstHints(g.fight, { part: () => mission.parts?.[run.beat.id] ?? null, handle: () => !!playing?.use?.(), /* (only when Q would catch) */ hooks: () => g.hero.hook !== null }), shown))); return h; };
  /** he hangs from the car's edge, or stands on the platform behind it: after two seconds the page says how he gets up */
  const belows = new WeakMap<PlayedGame, Below>(), belowOf = (g: PlayedGame): Below | null => { const own = g.deck && g.rides.get('roof'); if (!own) return null; let b = belows.get(g); if (!b) belows.set(g, (b = new Below(g.hero, own))); return b; };
  const events: { type: string; id?: string; t: number }[] = []; let time = 0, offer = 0, dusk = 0, seen: string | null = null, veiled = false, behind = false, onBlack = '';
  /** black, and nothing goes on, until a place's first pictures are whole: its shaders are made beside the drawing, and what is not ready is missing from the picture */
  const cover = (): void => {
    veiled = true; dark(true); const ahead = warm; warm = null; const whole = async (): Promise<void> => { await ahead; await screen.shaders.all(() => screen.pictures); (game as OneGame | null)?.view?.anew(); const n = screen.pictures; while (screen.pictures < n + 3) await new Promise((r) => setTimeout(r, 8)); };
    void Promise.race([whole(), new Promise((r) => setTimeout(r, 15000))]).then(async () => {
      /* (tools/open-pages.mjs counts until here) */ document.documentElement.dataset.shown = 'yes'; if (chosen) { wait.textContent = ''; input.blocked = true; if (!await chosen) return; input.blocked = false; }
      veiled = false; document.body.classList.remove('loading'); wait.textContent = ''; if (!behind) dark(false);
      // (straight from the still into the picture, with no black in between)
      const first = document.getElementById('first'); if (first && !first.classList.contains('gone')) { if (!behind) { black.style.transition = 'none'; void black.offsetWidth; black.style.transition = ''; } first.classList.add('gone'); setTimeout(() => first.remove(), 900); }
    });
  };
  run.on((e) => {
    events.push({ type: e.type, id: 'id' in e ? e.id : undefined, t: time });
    step(`${e.type} ${'id' in e ? e.id : ''}`); if (e.type === 'opens') dark(true);
    if (e.type === 'beat') { one.at(mission.id, e.id, run.beat.place); const scene = mission.scenes?.[e.id]; if (scene !== undefined) words.enter(scene); words.street(mission.streets?.[e.id] ?? null); if (!document.body.classList.contains('loading')) wait.textContent = ''; const here = run.beat.place; if (here !== seen) { seen = here; cover(); } else dark(false); offer = 0; }
    if (e.type === 'lost') dark(true);
    if (e.type === 'again') { const scene = mission.retry?.[e.id]; if (scene) words.again(scene); }
    if (e.type === 'after') goal.flash(e.text);
    if (e.type === 'over') { playing = null; haul.settles(); tells(); if (!game) void open(mission.beats.at(-1)!.place).then((g) => { if (mission.ends) g.put(mission.ends); game = g; dark(false); }); wait.textContent = ''; document.body.classList.remove('loading'); words.street(mission.after ?? null); document.body.classList.add('over'); pause.ends(); $('stay').focus({ preventScroll: true }); }
    if (e.type === 'broken' && anew(e.error)) return;
    if (e.type === 'broken') { step('waits'); document.getElementById('first')?.remove(); console.error(e.id, e.error); wait.textContent = `This part of the mission does not start (${e.id}): ${e.error.message}`; }
  });
  /** opens the page again without its address's questions: at that mission, from its first beat when `anew` says so */
  const to = (id: string, anew: string | null): void => { keeper.now(); shelf?.setItem('mission', id); shelf?.removeItem(STAY); if (anew) shelf?.setItem(ANEW, anew); again(); };
  /** into the city, to that place of it */
  const enters = (place: string, spot?: string): void => { keeper.now(); if (!where) shelf?.setItem(FROM, mission.id); if (spot) shelf?.setItem('spot', spot); else shelf?.removeItem('spot'); shelf?.setItem(STAY, place in PLACES ? place : HOME); again(); };
  const again = (): void => { /* (the picture he leaves stands there until the next one is drawn) */ if (game && !veiled) { game.draw(0, clock.between, playing); goes(still(canvas)); } else goes(null); const at = new URL(location.href); at.search = ''; if (location.search) location.replace(at); else location.reload(); };
  const pause: Pause = new Pause(input, () => paused({ shelf, here: where ? '' : mission.id, gear: () => gearPage(visit.gear, haul.level), resume: pause.resume, ease: () => visit.ease, setEase: (id) => { visit.ease = id; keeper.now(); }, done: (id) => visit.quests.done(id), go: (id, fresh) => to(id, fresh ? id : null), whole: () => to('m1', 'all'), enters, place: free?.ground.name ?? null, at: where ? shelf?.getItem(STAY) ?? HOME : null }),
    (on) => { /* (he may have put something on) */ if (!on) haul.refits(); if (on) { audio.suspend(); void ctx?.suspend(); } else { audio.resume(); void ctx?.resume(); } });
  // (the end's button has the focus. Enter may still be down from leaving a film: that is not pressing it)
  addEventListener('keydown', (e) => { if (e.repeat && document.body.classList.contains('over') && !pause.on) e.preventDefault(); }, true);
  $('menu').onclick = () => pause.stop();
  addEventListener('pagehide', () => { haul.leaves(); keeper.now(); });
  addEventListener('keydown', (e) => { if (e.code === 'Escape' && !e.repeat) pause.stop(); }); // (a film is left with Enter held, a talk with its own button)
  // (the film's own layer: its black, its title, its words and its press. Between films it has nothing to show)
  // (a film that is no scene of the player's, as the first one: the same button and the same hold, and no thumb controls over it)
  let down = 0; const plain: Scenes = { ...NO_SCENES, main: {} as Scenes['main'], framed: true, skips: true, hold: (on, dt) => { down = on ? down + dt : 0; if (down < SKIP_HOLD) return down / SKIP_HOLD; down = 0; if (town) town.skip(); else run.skip(); return 0; } };
  const playingFilm = (): Scenes => { const p = live() ? playing as (Playing & { scenes?: Scenes; film?: boolean }) | null : null; return p?.scenes ?? (p?.film && p.skip && !p.black && !veiled ? plain : NO_SCENES); }, films = {} as Scenes;
  for (const k of Object.keys(NO_SCENES) as (keyof Scenes)[]) Object.defineProperty(films, k, { get: () => { const s = playingFilm(), v = s[k]; /* (a film with a talk in it: the talk has its own Skip and its own Enter, in the same corner) */ if (words.talking && k === 'skips') return false; if (words.talking && k === 'hold') return (_on: boolean, dt: number) => s.hold(false, dt); return typeof v === 'function' ? (v as (...a: unknown[]) => unknown).bind(s) : v; }, set: (v) => { const s = playingFilm(); if (s !== NO_SCENES && s !== plain) (s as unknown as Record<string, unknown>)[k] = v; } });
  const layer = scenePage(films, undefined, { name: (b, glass) => press(b as Action, glass ? 'touch' : input.device === 'gamepad' ? 'gamepad' : 'desktop', settings.keys).caps.join(' '), down: (b) => input.set(b as Action, true), up: (b) => input.set(b as Action, false) });
  const touch = touchControls(input, coarse), clock = new TickClock(), keep = (): void => { shelf?.setItem('heard', JSON.stringify(words.heard)); }; visit.before.push(keep);

  const tick = (): void => {
    time += M.tick; input.update(time); const ends = drift.end === undefined ? Infinity : Math.max(0.15, (drift.end - drift.gone) / 20); drift.speed += Math.max(-2.2 * M.tick, Math.min(1.2 * M.tick, Math.min(drift.to, ends) - drift.speed)); drift.gone += drift.speed * M.tick;
    game?.tick(live() ? playing : null, words.talking || !live());
    const u = live() ? playing?.use?.() : null; if (u && input.consume('interact')) u.press();
    const was = run.beat.id; run.tick(M.tick); if (run.beat.id !== was && !live()) playing = null; if (free && game) walks(game);
    if (game && live()) hintsOf(game).tick(M.tick / game.hero.pace); if (game) { haul.tick(M.tick, words.talking || filmed || !live()); tells(); } keeper.tick(M.tick); if (game) belowOf(game)?.tick(M.tick);
  };
  let opening = 0, filmed = false;
  const frame = (dt: number): void => {
    if (pause.holds()) return; pause.talking(words.talking);
    const g = game; if (!g) { for (let n = clock.advance(dt); n > 0; n--) tick(); return; }
    for (let n = clock.advance(veiled ? 0 : g.fight.pace(dt * g.hero.pace)); n > 0; n--) tick();
    const now = game!, p = playing, f = now.fight.fighter;
    const evening = mission.dusk?.[run.beat.id]; if (evening !== undefined) { const to = evening; dusk = !live() && Math.abs(to - dusk) > 0.25 || dusk - to > 0.2 ? to : dusk + Math.max(0, Math.min(dt * (dusk < to ? 0.03 : 0.004), to + 0.1 - dusk)); now.light.dusk(dusk); }
    // (from one film to the next its last picture stands until the next one is there: no flash of the game's own lens in between)
    renderInfo(); if (run.phase !== 'opens' || !now.filmed) now.draw(dt, clock.between, p); one.update(dt, { eye: now.camera.position, look: now.cam.look });
    // (whose lens it was: a beat may bring one and use it only at its end, as the wreck does)
    // (a beat that follows in the same place opens for a picture or two: that is no film, and nobody's line is cut off by it)
    opening = run.phase === 'opens' ? opening + dt : 0; const film = live() ? now.filmed ?? !!p?.lens : run.phase === 'opens' && !veiled && !behind && run.beat.place === seen && opening < 0.3 ? filmed : run.phase !== 'over'; filmed = film;
    // (a beat may be played behind the black, with a line on it. And it stays black until the beat after it is ready)
    const line = live() ? p?.black : run.phase === 'opens' && behind; if (typeof line === 'string' && line !== onBlack) { onBlack = line; words.told(line); } if (!!line !== behind) { behind = !!line; dark(behind || veiled); document.body.classList.toggle('behind', behind && !!p?.stays); if (behind && p?.stays) pause.ends(); }
    layer.draw(dt); let near = Infinity; for (const e of now.extras) near = Math.min(near, e.nearest?.() ?? Infinity); passer = near < Infinity ? near : null;
    /* (nobody speaks before there is a picture) */ if (!veiled) words.tick(dt, { fight: now.fight.fighting, busy: film, passer }); goal.draw(dt, film || words.talking);
    offer = p?.offer ? offer + dt : 0; const o = p?.offer && offer > 6 && shown.shows(`offer ${p.offer.text}`) ? p.offer : null, pr = live() && !words.talking ? (film || run.beat.id === 'hatch' ? null : belowOf(now)?.prompt as NonNullable<Playing['prompt']> | null | undefined) ?? p?.prompt ?? null : null, u = (input.device === 'touch' || mission.id !== 'm1') && live() ? p?.use?.() ?? null : null, says = pr ?? (u ? { press: 'interact' as const, text: u.word } : o); more.draw(live() ? p : null, film || words.talking);
    use.hidden = !says || (film && !pr); use.style.setProperty('--far', String(pr?.hold ? pr.far ?? 0 : 0)); use.classList.toggle('pressed-here', input.device === 'touch' && says?.press === 'interact'); if (says) { const caps = press(says.press as Parameters<typeof press>[0], input.device, settings.keys).caps, is = `${caps.join()} ${says.text} ${!!pr?.hold}`; if (use.dataset.is !== is) { use.dataset.is = is; use.replaceChildren(...(pr?.hold ? ['Hold '] : []), ...caps.map((c) => Object.assign(document.createElement('kbd'), { textContent: c })), Object.assign(document.createElement('span'), { textContent: says.text })); } if (o && offer > 12) shown.shown(`offer ${o.text}`); }
    const lit = box.draw(film || says || words.talking ? null : hintsOf(now).now, input.device, settings.keys), kit = now.kit.now(); touch(now.hero.hook !== null, lit ? { ...kit, lit: [...kit.lit ?? [], lit] } : kit);
    document.body.classList.toggle('watches', words.talking || film && (p?.hands ?? 'none') === 'none'); if (words.talking || words.saying) document.getElementById('first')?.classList.add('speaks'); document.body.classList.toggle('hurt', f.hp < f.maxHp * 0.99 && !film); ($('hp').firstElementChild as HTMLElement).style.width = `${100 * f.hp / f.maxHp}%`;
    town?.draw(dt); round.draw(dt, now, p, live() && !film && !words.talking && !behind && !veiled);
  };
  let draws = { calls: 0, triangles: 0 }; const renderInfo = (): void => { const { render } = screen.renderer.info; draws = { calls: render.drawCalls, triangles: render.triangles }; screen.renderer.info.reset(); };
  screen.renderer.info.autoReset = false;

  $('again').onclick = () => to(mission.id, mission.id);
  if (next) { const on = $('next'); on.hidden = false; on.onclick = () => to(next, null); }
  $('stay').onclick = () => enters(outOf(mission.id));
  if (!free && (q.has('new') || ask === mission.id)) run.forget();
  if (free) roam(free).catch((e: unknown) => { shelf?.removeItem(STAY); throw e; }); else run.begin(q.get('at') ?? undefined);
  let last = 0; const loop = (now: number): void => { const dt = last ? Math.min(0.1, (now - last) / 1000) : 0; last = now; frame(dt); };
  Object.assign(window, { one: { run, visit, haul, mmo, get town() { return town; }, words, drift, screen, get veiled() { return veiled; }, said, events, mission, plain: mission.plain ?? [], hud: round.hud, input, THREE, get game() { return game; }, get playing() { return playing; }, get draws() { return draws; }, frame,
    async go(secs: number, fps = 60) { for (let i = 0; i < secs * fps; i++) { frame(1 / fps); if (i % 4 === 3) await new Promise((r) => setTimeout(r)); } } } });
  if (!q.has('still')) await screen.renderer.setAnimationLoop(loop);
}
boot().catch((e: unknown) => { console.error(e); if (anew(e)) return; step('waits'); document.getElementById('first')?.remove(); wait.textContent = `This page could not start: ${e instanceof Error ? e.message : String(e)}`; });
