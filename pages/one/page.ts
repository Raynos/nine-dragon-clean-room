// The missions, each from its first picture to its last line (README.md: what fits into what).
//   ?m=2         that mission; without it, where he was (with ?at= or ?new=: the first)
//   ?at=<beat>   begin at that beat of the mission, whatever the save says      ?new=1   as if he had never been here
//   ?mute=1      no sound     ?clock=18   another hour     ?ratio=1   fewer pixels     ?still=1   nothing runs by itself: one.go(seconds)
// Tools read window.one.
import '../../src/talk/caption.css';
import * as THREE from 'three/webgpu';
import { listenToPage, wantsSilence, AudioEngine } from '../../src/audio/engine';
import { EASE, type EaseId } from '../../src/combat/ease';
import { picturesCome } from '../../src/look/plain';
import { firstPictures } from '../../src/look/ready';
import type { Mode } from '../../src/look/turns';
import { headsRest } from '../../src/faces/file';
import { Input } from '../../src/core/input';
import { StreetCamera } from '../../src/photos/street';
import { apart } from '../../src/life/shelf';
import { M } from '../../src/metrics';
import { firstHints, lesson } from '../../src/play/first-hints';
import { HintBox } from '../../src/play/hint-box';
import { banked, bathed } from '../../src/play/bath';
import { Stuck } from '../../src/play/hemmed';
import { WeakCuts } from '../../src/play/weak-cuts';
import { Hints, toldOn } from '../../src/play/hints';
import { BEDS } from '../../src/one/beds';
import { OneSound } from '../../src/one/sound';
import { TickClock } from '../../src/render/frames';
import { Run, type Starts } from '../../src/one/run';
import { takesOf } from '../../src/talk/clips';
import { Log } from '../../src/talk/log';
import { Words } from '../../src/talk/mission';
import { ASIDES } from '../../src/talk/asides';
import { Voices } from '../../src/talk/voice';
import { speaksHere } from '../../src/one/speaking';
import { farNow } from './loading';
import { FlySign } from '../../src/ui/fly';
import { Fps } from '../../src/ui/fps';
import { onSettings, settings } from '../../src/ui/settings';
import { touchControls } from '../../src/ui/touch';
import { GoalLine } from '../../src/zone/goal-line';
import { fromOf, sets } from '../../src/zone/stories/from';
import { Haul } from '../../src/zone/haul';
import { Open, partsOf } from '../../src/zone/open';
import { board } from '../../src/zone/haul-board';
import { HaulView } from '../../src/zone/haul-view';
import { Keeper } from '../../src/zone/keeper';
import { City, Visit } from '../../src/zone/visit';
import { discOf, press, type WayId } from '../../src/core/sheet';
import { ArcView } from '../../src/bow/view';
import { gearPage } from '../../src/menu/pages/gear';
import { Below } from '../../src/move/cars';
import { NO_SCENES, scenePage, type Scenes } from '../../src/scene/page';
import { drawsMarks } from '../../src/mmo/hud/signs';
import { mmoPage } from '../../src/mmo/page';
import { turnOf } from '../../src/news/before';
import { SKIP_HOLD } from '../../src/scene/player';
import type { Action } from '../../src/core/input';
import { alone } from './alone';
import { nearest, settle } from '../../src/zone/city/district';
import { after, ARRIVES, INSIDE, missionOf, partOf, placeName, PLACES, SEEN, TITLES, ZONES } from './missions';
import beatPart from '../../src/zone/parts/beat';
import { OneGame } from './game';
import { byFinger } from './finger';
import { KeptPlaces, most, single, standIn, watches, type StandIn } from './kept';
import { stained } from '../../src/kit/bled';
import { beforeLens, fadeBodies } from '../../src/town/clearing';
import { More } from './more';
import { newerHere } from './newer';
import { AMID, ANEW, arrived, canRestore, FROM, Pause, paused, prepareWorld, readHeard, readStood, restoreWorld, wipe, STAY, STOOD } from './pause';
import { Quiet } from './quiet';
import { verdict } from './rules';
import { Spent } from './spent';
import { scansAfter } from '../../src/look/scans/scans';
import { Screen } from './stage';
import { FREES } from '../../src/core/frees';
import { HANDS } from '../../src/core/hands';
import { minds, PHONE } from '../../src/ui/phone-check';
import { SPARE } from '../../src/sound/loops';
import { Steady } from '../../src/draw/steady';
import { play } from '../../src/look/finer';
import { choose, goes, loadsAtPlay, wasAt, stands, still, titled } from './title';
import type { Cue, Drift, Free, Game, Mission, PlayedGame, Playing } from './types';
import { keyOf, LoadAgain, loadsAgain } from './load-again';
import { Living, looksOut, shotFor } from './living';
import { overAdvice } from './over-advice';
import { amidst, awake, Breaks, inIt, DARK, lacking, LONGEST, UntilThere, type Coming } from './until-there';

const q = new URLSearchParams(location.search), $ = (id: string): HTMLElement => document.getElementById(id)!, canvas = $('gl') as HTMLCanvasElement, wait = $('wait'), black = $('black');
const coarse = HANDS.phone = FREES.phone = matchMedia('(pointer: coarse)').matches, dark = (on: boolean): void => { black.classList.toggle('on', on); };
/** how far it has come: index.html watches it, and opens the page once more when nothing moves for 20 s */
/** `work`, or after `ms` whatever `late` gives. The clock ends with the work: left running, it held on to the whole place he had left, for 40 s (23 December 2026) */
const atMost = (work: Promise<unknown>, ms: number, late: () => unknown = () => undefined): Promise<unknown> => { let over = false; return Promise.race([work, awake(ms, () => over).then(() => (over ? undefined : late()))]).finally(() => { over = true; }); };
const step = (name: string): void => { document.documentElement.dataset.step = name; PHONE.visits?.at(name); };
/* (how far this visit gets, for the settings' page "Phone check") */ if (coarse) minds(document, window);
/** (both made with the page, so that they last through every change of place) */ const fps = new Fps(); let flyPress = (): void => undefined; const flySign = new FlySign(() => flyPress());
/** a file that did not come: the page opens once more, if it has not done so already. True: it does */
/** a picture that does not come says so with a bare event, and only its element knows which */
const why = (e: unknown): string => (e instanceof Event ? `This file did not come: ${(e.target as Partial<HTMLImageElement> | null)?.src ?? 'a picture'}` : String(e));
const openAgain = (e: unknown): boolean => !!(window as { openAgain?: (why: string) => boolean }).openAgain?.(why(e));
const anew = (e: unknown): boolean => (/dynamically imported|importing a module|failed to fetch|load failed|network|cannot be decoded|did not come/i.test(why(e)) || !navigator.onLine || !!(window as { fileGone?: string }).fileGone) && openAgain(e);
/** Give a stale or missing file one automatic retry. Keep diagnostics in the console. */
function retry(e: unknown, mission?: string, storage?: string): void {
  if (!storage && anew(e)) return;
  console.error(mission ?? 'Opening Nine Dragon City', e);
  step('waits');
  document.getElementById('first')?.remove();
  wait.textContent = storage ?? (mission ? 'This part of the mission could not load.' : 'The game could not start.');
  wait.append(Object.assign(document.createElement('button'), { type: 'button', textContent: 'Retry from last save', onclick: () => location.reload() }));
}
/** where he stood in the city when the page was closed */
interface Stood { place: string; at: { x: number; y: number; z: number }; facing: number; /** what it is called there: the district, in the big city */ name?: string }
/** the same place to stand on, if there is still a floor there and no wall */
function footing(g: PlayedGame, { at, facing }: Stood): Free['mark'] | null {
  if (!(g instanceof OneGame)) return null;
  const h = g.phys.cast(at.x, at.y + 1, at.z, 0, -1, 0, 2); return h && h.t > .5 && h.ny > .7 ? { at: { x: at.x, y: at.y + 1 - h.t, z: at.z }, facing } : null;
}
/** bytes that places he has left may have forgotten on the graphics card. With more, the next one opens in a fresh page. The same after so many changes: the page's own memory grows with each, and nothing here can read it */
const FULL = 7e8, OFTEN = 6;
/** and so many with the street and the market still standing (kept.ts). Less where the browser says that the computer is small */
const WITH = ((navigator as { deviceMemory?: number }).deviceMemory ?? 8) < 8 ? 9e8 : 18e8;
/** where he goes: a place of the city, or a mission. `fresh`: from its first beat, `at`: from that one */
interface Goes { place?: string; mission?: string; fresh?: boolean; at?: string }
/** One stay: a mission, or a place of the city, from the moment he comes in until he leaves. Its fights, words, screen and places are its own. What all of them
 *  share is made once in `boot`: the graphics card, the save, his hands, the sound, the pause */
interface Stay { readonly game: PlayedGame | null; readonly talking: boolean; /** a line is up, in a talk or beside it */ readonly speaks: boolean; readonly film: Scenes; /** he sees it, and plays */ readonly there: boolean; frame(dt: number): void; paused(): ReturnType<typeof paused>; refits(): void; ease(id: EaseId): void; skip(): void; /** the page goes away */ saves(): void; /** it is out of sight, and may never come back */ keeps(): void; /** he goes, and nothing of it stays behind */ leave(): void; readonly one: object }
async function boot(): Promise<void> {
  step('begins');
  document.body.classList.add('loading');
  const shelf = await apart('one'), ask = shelf?.getItem(ANEW); if (ask) { shelf!.removeItem(ANEW); if (ask === 'all') wipe(shelf); }
  const world = prepareWorld(shelf);
  if (world !== 'kept') {
    document.body.classList.remove('titled');
    retry(world, undefined, {
      full: 'Free some device storage and try again. Your old save is still here.',
      newer: 'Open the latest version to continue this save.',
      damaged: 'The saved hero and city could not be read together.',
    }[world]);
    if (canRestore(shelf)) wait.append(Object.assign(document.createElement('button'), {
      type: 'button', textContent: 'Restore the original pre-city save',
      onclick: () => { if (restoreWorld(shelf)) location.reload(); else wait.prepend('The backup could not be restored. '); },
    }));
    return;
  }
  // (the title stands over the first picture while the place of the city he was in last loads behind it: Play sets him down there, whatever mission he was in)
  const city = new City(shelf), visit = new Visit(city, shelf), keeper = new Keeper(visit), input = new Input(canvas), done = (id: string): boolean => visit.quests.done(id);
  onSettings((s) => input.controls(s));
  // (a side story waits for no mission that isn't played in the city yet: it opens at that mission's level)
  const from = fromOf(q); visit.quests.elsewhere = (id) => /^m\d+$/.test(id) && !INSIDE.includes(id) && id !== from?.quest;
  // (any beat from a save of its own, for whoever builds it: src/zone/stories/from.ts. It is written down and goes out of the address: opened again, the page goes on as a player's does)
  if (from) { sets(visit, from); if (from.at) shelf?.setItem(STOOD, JSON.stringify({ place: ARRIVES, at: from.at, facing: 0 } satisfies Stood)); keeper.now(); const to = new URL(location.href); for (const k of ['from', 'stand']) to.searchParams.delete(k); history.replaceState(history.state, '', to); }
  // (what is done is not opened again behind the title: he stands in the city, where that mission left him)
  settle(done); let stood = readStood(shelf); /* (by the place itself: between two districts his save says no name) */ const by = stood?.place === ARRIVES ? nearest(stood.at) : null, home = by && (by.partOf ?? by.id); const was = wasAt({ mission: shelf?.getItem('mission') ?? null, stay: shelf?.getItem(STAY) ?? null, stood: stood?.place ?? null, called: home ? placeName(home) : stood?.name }); let moves: ((to: Goes) => boolean) | null = null;
  let heardAt: ((what: 'move' | 'pick' | 'back') => void) | null = null; const chosen = titled() ? choose({ ...was, level: visit.earner.person.level, far: coarse ? undefined : farNow, tell: (what) => { heardAt?.(what); } }) : null;
  // (the city: `?city`, or he was in it last. Its place comes with the mission that is played there: missions.ts, PLACES)
  const bare = !ask && !q.has('at') && !q.has('new') && !q.has('m'), asked = q.has('city') ? q.get('city') || (shelf?.getItem(STAY) ?? ARRIVES) : bare ? (titled() ? was.place : shelf?.getItem(STAY) ?? null) : null;
  /** (a mission that plays in the city has no page of its own: the city it is) */ const stays = (to: Goes & { mission: string }): Goes => (INSIDE.includes(to.mission) ? { place: ARRIVES } : to);
  const first: Goes = asked !== null ? { place: asked in PLACES ? asked : ARRIVES } : stays({ mission: q.has('m') ? `m${Number(q.get('m'))}` : q.has('at') || q.has('new') ? 'm1' : shelf?.getItem('mission') ?? 'm1', at: q.get('at') ?? undefined, fresh: q.has('new') || !!ask });
  /* (the district he comes into: by the name he travels by, else where he stood last, else the square) */ if (first.place === ARRIVES) { const at = document.getElementById('first'), to = partOf(ARRIVES, shelf?.getItem('spot')), part = to !== ARRIVES ? to : home ?? 'dragon-gate'; if (at) { at.dataset.place = part; at.firstElementChild!.textContent = placeName(part); document.title = `Nine Dragon: ${placeName(part)}`; } }
  // (the sound's two lines before anything loads: his tap on Play is the touch that a browser asks for, and on a phone the long loading comes after it)
  let now: Stay | null = null; SPARE.phone = coarse;
  const audio = new AudioEngine(coarse ? 'phone' : 'desktop'), silent = wantsSilence(q, navigator.webdriver), ctx = silent ? null : new AudioContext(), spoken = ctx?.createGain(), voices = ctx && new Voices(ctx, takesOf, spoken); if (spoken) { spoken.connect(ctx!.destination); onSettings((v) => { spoken.gain.value = v.speech * v.master; }); } if (silent) audio.setMuted(true); else listenToPage(audio, document, window);
  /* (after the engine's own ear for the page) */ const quiet = new Quiet(audio, ctx, () => !!now?.speaks, document, window);
  /* (a page that makes no sound says nothing about it) */ if (!silent) void Promise.resolve(chosen).then(() => { quiet.plays(); });
  /* (the title stands before the sound does) */ heardAt = (what) => { if (audio.unlocked) audio.play(what === 'pick' ? 'ui_confirm' : what === 'back' ? 'ui_close' : 'ui_tap'); };
  await loadsAtPlay(coarse, chosen, step);
  // (both at once: the one waits for the graphics chip and the surfaces, the other for its files. The city's own file meanwhile as well)
  /** the city's file and the shapes of the districts he comes into, side by side and before anything else is asked for */ const soon = (to: Goes): void => { if (to.place !== 'city') return; /* (a mission he has just finished may have opened a district) */ settle(done); scansAfter(import('../../src/zone/city/early').then((m) => m.early({ phone: coarse, done, stood: () => (visit.spot.on === 'city' ? { ...visit.spot.at } : null), comes: () => shelf?.getItem('spot') ?? null }))); }; soon(first);
  const missionAt = (g: Goes): Promise<Mission> => missionOf(g.place !== undefined ? PLACES[g.place].mission : g.mission!), [screen, { id: begins }] = await Promise.all([Screen.open(canvas, q), missionAt(first)]); PHONE.draws = screen.renderer as unknown as typeof PHONE.draws; step('screen');
  const kept = new KeptPlaces(most(coarse), () => !(now?.game as OneGame | null | undefined)?.fight.fighting);
  if (q.has('new') || q.has('at') || ask) for (const k of ['heard', 'shown']) shelf?.removeItem(k);
  const one = new OneSound(audio); one.near(begins);
  screen.renderer.info.autoReset = false; visit.onEase((id) => now?.ease(id));
  const pause: Pause = new Pause(input, () => now!.paused(), (on, beside) => {
    if (!on) now?.refits();
    if (on && input.finder) {
      photos.lower();
      if (!beside) queueMicrotask(openFilm);
    }
    quiet.set(on, beside);
  });
  const photos = new StreetCamera(input,canvas,() => settings.keys,() => pause.stop(),
    () => audio.play('shutter'),() => audio.prepare('shutter'));
  function openFilm(): void {
    const g = now?.game;
    void pause.panel(photos.load(!!g && !g.hero.dead && !g.fight.fighting && !now?.talking));
  }
  // (the end's button has the focus. Enter may still be down from leaving a film: that is not pressing it)
  addEventListener('keydown', (e) => { if (e.repeat && document.body.classList.contains('over') && !pause.on) e.preventDefault(); }, true);
  addEventListener('pagehide', () => now?.saves()); /* (a phone that puts the page away may end it without another word) */ document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') now?.keeps(); });
  /* (the pause key is the HUD's own while he plays, and nobody's in a talk or a film) */ addEventListener('keydown', (e) => { if ((e.code === 'Escape' || document.body.classList.contains('watches') && e.code === (settings.keys.pause ?? 'KeyP')) && !e.repeat && now?.there) pause.stop(); }); // (a film is left with Enter held, a talk with its own button)
  // (the film's own layer: its black, its title, its words and its press. Between films it has nothing to show)
  const film = (): Scenes => now?.film ?? NO_SCENES, films = {} as Scenes;
  for (const k of Object.keys(NO_SCENES) as (keyof Scenes)[]) Object.defineProperty(films, k, { get: () => { const s = film(), v = s[k]; /* (a film with a talk in it: the talk has its own Skip and its own Enter, in the same corner) */ if (now?.talking && k === 'skips') return false; if (now?.talking && k === 'hold') return (_on: boolean, dt: number) => s.hold(false, dt); return typeof v === 'function' ? (v as (...a: unknown[]) => unknown).bind(s) : v; }, set: (v) => { const s = film(); if (s !== NO_SCENES) (s as unknown as Record<string, unknown>)[k] = v; } });
  const layer = scenePage(films, undefined, { name: (b, glass) => press(b as Action, glass ? 'touch' : input.device === 'gamepad' ? 'gamepad' : 'desktop', settings.keys).caps.join(' '), down: (b) => input.set(b as Action, true), up: (b) => input.set(b as Action, false) });
  const touch = touchControls(input, coarse), lasts = new Set(document.body.children), been = new Set<string>(); let changed = 0;
  /** the page opens again, without its address's questions */
  const again = (): void => { /* (the picture he leaves stands there until the next one is drawn) */ if (now?.there) { now.frame(0); goes(still(canvas)); } else goes(null); const at = new URL(location.href); at.search = ''; if (location.search) location.replace(at); else location.reload(); };
  /** the same way, but by a page load: where to is on the shelf by now, and only `fresh` is not */
  const opens = (goes: Goes): void => { if (goes.fresh && goes.mission) shelf?.setItem(ANEW, goes.mission); again(); };
  /** a new version went out, and a file of his is no longer there (newer.ts): the page opens again where he stands */
  const newer = newerHere(), renews = (): void => { console.info('a newer version is out, and a file of this one is gone: the page opens again where he stands'); input.letGo(); input.blocked = true; now?.saves(); dark(true); wait.textContent = 'Reopening your saved place…'; document.body.classList.add('loading'); setTimeout(again, 1200); };
  /** From one stay to the next in the same page: his last picture stays, the next place's first one comes over it, and the game goes on in that. False: this has to
   *  be done by opening the page again. That is so on a phone, which has no memory to spare. When the graphics card has filled up, the page opens again too, but that is known only after he has left: what a place leaves behind is not all given back yet */
  const changes = (goes: Goes): boolean => {
    if (coarse || q.has('load') || !now) return false; const old = now; soon(goes); pause.shuts(); input.letGo(); input.blocked = true; now = null; if (location.search) history.replaceState(null, '', location.pathname);
    void (async () => {
      const first = stands({ ...goes, spot: shelf?.getItem('spot') }, !goes.fresh && !!goes.mission && shelf?.getItem(AMID) === goes.mission); wait.textContent = ''; document.body.classList.add('loading'); /* (the still comes over the picture by itself, whatever the page does meanwhile. Under it nothing has to be made in small pieces) */ document.documentElement.dataset.shown = 'no'; await Promise.all([new Promise((r) => setTimeout(r, 60)), missionAt(goes)]); if (goes.mission) been.add(goes.mission);
      old.leave(); headsRest(); await Promise.resolve(); const card = (): number => (screen.renderer.info.memory as { total?: number }).total ?? 0; /* (what still stands goes first, the one he left longest ago before the other) */ while (kept.size && (single() || card() > WITH)) { kept.frees(); await Promise.resolve(); } if (card() > (kept.size ? WITH : FULL) || (/* (what still stands is not built again, and adds nothing) */ !(goes.place && kept.has(goes.place)) && ++changed >= OFTEN)) { opens(goes); return; } document.body.classList.add('loading'); if (!first.isConnected) document.body.append(first); dark(true); pause.begins(); await comesIn(goes, null); input.blocked = false;
    })().catch((e: unknown) => { console.error(e); if (goes.fresh && goes.mission) shelf?.setItem(ANEW, goes.mission); if (!anew(e)) again(); });
    return true;
  };
  if (first.mission) been.add(first.mission); moves = changes;
  /** (a picture that breaks off again and again: behind the cover he would wait for ever) */ const steady = new Steady(screen.renderer, { fails: (e) => { console.error('the pictures fail:', e); now?.saves(); openAgain('The picture can\'t be drawn'); } });
  watches(screen.renderer as unknown as Parameters<typeof watches>[0], { full() { while (kept.size) kept.frees(); }, lost(twice) { now?.saves(); if (twice) openAgain('The graphics card has stopped'); else again(); } });
  /** he comes in */
  const comesIn = async (goes: Goes, chosen: Promise<unknown> | null): Promise<void> => {
  const where = goes.place !== undefined ? PLACES[goes.place] : null, mission = await missionAt(goes); one.near(mission.id); let gone = false;
  if (where) shelf?.setItem(STAY, goes.place!); else { shelf?.removeItem(STAY); arrived(shelf, mission.id); }
  const heard = readHeard(shelf), goal = new GoalLine({ says: () => (free ? { standing: [], now: null } : run.goals) }), words = new Words(mission.id, { log: new Log(), voices, known: visit.quests, after: (t) => goal.flash(t), heard });
  /** its place when all is over: no beat is played then, and the street is his (src/zone/grounds.ts) */
  const free = where ? (await where.get()).free : null;
  /** he was here a moment ago, and it still stands (kept.ts) */ const stay = free && `${goes.place}/${free.place}`, had = stay ? kept.takes(stay) : null, drift: Drift = had?.drift ?? { gone: 0, speed: 2.5, to: 2.5 };
  // (what the fights bring him, and the board the screen reads it from)
  const quest = visit.quests.book.get(mission.id)!, haul = new Haul(visit, free ? { ...quest, id: 'city', level: 1 } : quest, () => keeper.soon()), lit = new WeakSet<PlayedGame>();
  /** the frames over the picture: health, round map, slots, numbers (src/mmo). One board for all: what he is paid and finds is told on it too */
  const round = mmoPage({ input, visit, mission: free ? '' : mission.id, goal: goal.root, menu: () => pause.stop(), still: (on) => pause.aside(on) }), { mmo } = round, tells = board(haul, mmo);
  /** he is in this place now: its fights pay, and what falls lies there */
  const pays = (g: PlayedGame): void => {
    speaksHere(g.scene, () => words.speaker, voices);
    haul.joins(g.fight); if (lit.has(g)) return; lit.add(g); g.extras.add(new ArcView(g, haul, input)); const lies = new HaulView(haul, () => (g as Partial<{ feet: PlayedGame['hero']['pos'] }>).feet ?? g.hero.pos, () => game === g, (s) => audio.play(s)); g.scene.add(lies.group); g.extras.add(lies);
  };
  const said: { cue?: string; sound?: string; beat: string }[] = []; let game: PlayedGame | null = null, playing: Playing | null = null, passer: number | null = null, /** what a free place has its own people say */ says: string | null = null;
  const told = {
    hour: () => visit.hour,
    cityDate: () => visit.city.clock.day() + visit.city.clock.hour() / 24,
    /** gates and ways out that open after a mission ask this */ done, stood: () => (visit.spot.on === 'city' ? { ...visit.spot.at } : null), comes: () => shelf?.getItem('spot') ?? null,
    story: {
      mark: (name: string, option: string) => visit.quests.mark(mission.id, name, option), /* ('m7/forty': what he chose in an earlier mission) */ chose: (name: string) => { const [of, own] = name.includes('/') ? name.split('/') as [string, string] : [mission.id, name]; return visit.quests.chose(of, own); },
      count: (line: string) => visit.counter.of(line), click: (line: string, by = 1) => visit.counter.click(line, by), enter: (scene: string | null) => words.enter(scene), street: (scene: string | null) => { if (free) words.street(scene ?? says); }, said: (scene: string, line?: string) => words.said(scene, line),
    },
    get level() { return haul.fights; }, phone: coarse, audio, get line() { return words.line; }, get saying() { return words.saying; }, says(id: string) { said.push({ sound: id, beat: run.beat.id }); return words.say(id); }, cue(name: string) { said.push({ cue: name, beat: run.beat.id }); /* (a beat's line for beginning again may be wanted in the middle of it too) */ const again = name === 'again' && mission.retry?.[run.beat.id]; if (again) words.again(again); else words.cue(name); },
    sound(id: string, at?: { x: number; y: number; z: number }) { said.push({ sound: id, beat: run.beat.id }); if (id.startsWith(`${mission.id}/`)) void voices?.say(id); else one.sound(id, at); }, // (a film's own words are said by whoever says the talks)
    /* (it opens with the first tick, for none comes while the place is still covered: else its first line stands over the loading picture) */ talk(name: string): Playing { words.soon(name); let on = false, over = false; return { hands: 'none', tick() { if (!on) { on = true; words.talk(name, ({ chosen }) => { over = true; /* (a side story's, 'seven-doors/bolt': its choices are that quest's) */ if (name.includes('/')) visit.quests.heard(Object.fromEntries(Object.entries(chosen).map(([k, v]) => [`${name.split('/')[0]}.${k}`, v]))); }); } return over ? 'done' : 'on'; }, /* (a beat that ends before its words: they go with it) */ stop() { if (on && !over) words.close(); } }; },
  };
  /** every fight of this page, as hard as he has it: also the next place's, made while he plays this one */
  /* (looked at from afar: each holds its whole game, and a place he has left has to go) */ const fights: WeakRef<PlayedGame['fight']>[] = [];
  /** a place of the city: its people hold on to a stand-in for the game, and stay when he goes (kept.ts) */
  let stand: StandIn | null = null; const stays = async (made: () => Promise<PlayedGame>): Promise<PlayedGame> => {
    const g = await made(); if (coarse || !KeptPlaces.may(g)) return g; if (!had) { stand = standIn(g); return stand.game; } stand = had.stand; stand.turns(g); g.finds(had); return stand.game;
  };
  const open = async (id: string, own?: Free['open']): Promise<PlayedGame> => {
    const is = own ? { open: own } : mission.places[id], g: PlayedGame = own || free ? await stays(async () => (had ? OneGame.open(had.id, screen, had.parts, drift, input, told, had.start, had.view) : 'open' in is ? is.open({ screen, input, told, drift }) : OneGame.open(id, screen, await is.build(drift), drift, input, told, is.mark ?? 'start'))) : 'open' in is ? await is.open({ screen, input, told, drift }) : await OneGame.open(id, screen, await is.build(drift), drift, input, told, is.mark ?? 'start'); if (gone) { g.stop(); throw new Error('he has left'); }
    for (const [k, v] of Object.entries({ ...told.story, says: told.says, moves: null, aboard: null, ways: null })) if (!(k in g)) Object.assign(g, { [k]: v });
    g.fight.ease = EASE[visit.ease]; fights.push(new WeakRef(g.fight)); step(`place ${id}`); /* (what mission 1 changes on him: begun here, his head has it before he is drawn, and his shaders are made once) */ if (free && id === 'city' && !done('m1')) void stained((g as OneGame).him).catch((e: unknown) => { console.warn(e); }); if (!own && !had) await mission.opened?.(g as Game); /* (he left while it was being furnished: the runner has forgotten it) */ if (gone) { g.stop(); throw new Error('he has left'); } step(`people ${id}`); return g;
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
  /** the mission he is in the middle of as the page opens: it goes on by itself, under the same cover */ let amid = free && goes.place === 'city' ? amidst(visit) : null; /** ms: until then a mission that has just been given up does not go on by itself */ let waived = 0; /** whoever is still at work under a cover that is no longer waited for */ const working = new Set<() => void>();
  let covers = 0; const live = (): boolean => (run.phase === 'on' || !!town) && !covers;
  /** straight from the still into the picture, with no black in between */
  const lifts = (): void => { const first = document.getElementById('first'); if (!first || first.classList.contains('gone')) return; if (!behind) { black.style.transition = 'none'; void black.offsetWidth; black.style.transition = ''; } first.classList.add('gone'); setTimeout(() => first.remove(), 900); /* (the page has just been opened: whoever has his ground right here isn't back yet) */ game?.fight.dens.breathes(true); };
  /** In the city: whose shaders are asked for (src/look/turns.ts). Anywhere else all at once: those places are small */
  const turns = (mode: Mode): void => { const { gate } = screen.shaders; gate.mode = free && goes.place === 'city' ? mode : 'all'; gate.him = () => (game as OneGame | null)?.him?.group; };
  /** `to`: it is a way to another part of the same place, a journey by the map. Then that part's first picture stands there meanwhile, as at a door, and goes when what is seen of it is whole */
  /** a mission's name */ const called = (id: string | null): string | undefined => visit.quests.book.quests.find((x) => x.id === id)?.name;
  /** the loading screen over the dark, with the picture of the district he is in, or in a room of its own the mission's name. Not over words that stand on the black */ const loads = (): void => { if (gone || veiled || !game || typeof town?.playing.black === 'string' || document.body.classList.contains('loading')) return; const at = free?.where?.(game.hero.pos), first = stands({ place: goes.place ?? ARRIVES, name: at?.name ?? called(amidst(visit)) }, false); if (at) first.dataset.place = at.id; else first.dataset.inside = ''; wait.textContent = ''; document.body.classList.add('loading'); };
  /** takes the button away that opens the page again */ let offers: (() => void) | null = null;
  const until = new UntilThere({
    lacks: () => lacking(town?.playing ?? null, !!amid), gone: () => gone, shows: loads,
    async whole() { turns('first'); (game as OneGame | null)?.view?.anew(); await stands40(() => screen.pictures); await looks(); followed(); },
    gives: () => { gives(); },
  });
  /** the mission's next part does not come: he has the city, and a button */ const gives = (): void => {
      const p = town?.playing as Coming | undefined, id = amidst(visit) ?? '', name = called(id) ?? 'the mission'; amid = null; waived = performance.now() + 3000; const why = `a beat of ${id} does not come: ${(p as { beat?: string } | undefined)?.beat ?? 'it has not begun'}`; console.warn(why); if (p?.coming) p.breaks?.(new Error(why)); for (const stops of [...working]) stops();
      /* (it stands until the mission goes on, or he opens the page again with it) */ offers?.(); offers = loadsAgain(new LoadAgain(name, { waits: () => !gone && amidst(visit) === id, free: () => !(veiled || covers || pause.on || words.talking || filmed || round.hud.map.on || document.body.classList.contains('loading')) && (!playing || !!playing.roams) && !game?.fight.fighting, answers: () => navigator.onLine ? fetch(location.pathname, { cache: 'no-store', signal: AbortSignal.timeout(8000) }).then((r) => r.ok) : Promise.resolve(false), opens: () => { input.letGo(); input.blocked = true; now?.saves(); again(); } }), coarse ? null : keyOf(settings.keys));
  };
  /* (a refusal is quick, and only a slow line needs the 40 s) */ const breaks = new Breaks(20);
  /** The cover goes; but if a beat is still on its way, only when its first picture is there */
  const lightens = async (): Promise<void> => {
    if (until.on) return; await until.waits(); if (gone || covers || veiled) return;
    turns('slow'); document.body.classList.remove('loading'); wait.textContent = ''; /* (his breath beside a gang counts from the first picture) */ game?.fight.dens.breathes(); /* (a beat that holds the black goes on holding it) */ dark(behind); lifts();
  };
  let away = false; const covered = async (work: () => Promise<void> | void, to?: { place: string; spot?: string; name: string }): Promise<void> => {
    if (!to && performance.now() < waived) { waived = 0; return; }
    const rest = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms)), stops = (): void => { if (!working.delete(stops)) return; covers--; if (!gone && !covers && !veiled) void lightens(); }; working.add(stops); covers++; dark(true); /* (work that takes its time) */ const slow = to ? 0 : window.setTimeout(loads, /* (another try: no black in between) */ breaks.tries(time) ? 0 : 200 + DARK); turns(to ? 'first' : 'all'); if (to) { stands(to, false); wait.textContent = ''; document.body.classList.add('loading'); }
    try { await rest(200); /* (nothing goes on where he leaves: its ticks called for the ground there while `work` called for the ground here, and each sent the other's away again) */ away = !!to; try { if (!gone) await work(); } catch (e) { if (!to && !gone && amidst(visit)) gives(); throw e; } finally { away = false; } const t = time; while (!gone && time === t) await rest(16); if (to && !gone) { (game as OneGame | null)?.view?.anew(); await atMost(stands40(() => screen.pictures), /* (as at a door) */ 40000); await looks(); followed(); } }
    finally { clearTimeout(slow); stops(); }
  };
  /** "Unstuck" in the menu: under the dark to the nearest place where he would get up after a defeat. What he was at goes on from there, nothing is lost */
  let freed = false; const unstuck = (): void => {
    if (freed || !game) return; freed = true;
    void (async () => {
      const [{ nearest, FIRST }, { comesTo }] = await Promise.all([import('../../src/zone/city/marks'), import('../../src/zone/city/now')]), g = game!, p = g.hero.pos, to = [p.x, p.y, p.z].every(Number.isFinite) ? nearest(p) : FIRST;
      /* (as a journey: nothing goes on where he is meanwhile, or the ground there and the ground here would send each other away) */ await covered(async () => { g.hero.fly(false); await comesTo(to.at); if (g.lost || g.hero.dead) { g.clean(); g.fight.revive(to.at); } g.put(to); }, { place: 'city', name: free?.where?.(to.at)?.name ?? free?.ground.name ?? '' });
    })().catch((e: unknown) => console.warn('not set free:', e)).finally(() => { freed = false; });
  };
  const roam = async (f: NonNullable<typeof free>): Promise<void> => {
    const bed = (): void => one.at(f.sounds?.mission ?? mission.id, run.beats.at(-1)!.id, f.sounds?.place ?? f.place);
    /* (in the big city its people take longest of all that begins after it is built, 1.5 s: they are cut meanwhile. Not on a street: there they only held up what builds it) */ if (!had && goes.place === 'city') void import('../../src/zone/open/people').then((m) => m.peopleAhead()).catch((e: unknown) => console.warn('its people begin with the place:', e));
    /* (the files of what begins in it, while it is built) */ const parts = partsOf(); parts.catch(() => undefined); const g = await open(f.place, f.open), spot = shelf?.getItem('spot'); step('made');
    /* (the lamps' light is worked out beside the page, 2.5 s, and the cover waits for it: so it begins at once, where he will stand, and not only with the first picture) */
    if (!had) { const { view } = g as OneGame, { at } = (spot && f.spot?.(spot)) || f.mark; void (async () => { while (view?.lights && !gone && !game) { view.lights(at); await new Promise((r) => setTimeout(r, 16)); } })().catch((e: unknown) => console.warn('its light begins with the first picture:', e)); }
    if (!had) await f.opens?.(g as Game); if (stand && !had) (stand as StandIn).game.settles(); step('opened'); /* (the page opened again: where he stood, or the nearest place by it that is good to stand on) */ const last = stood; stood = null; const before = last && last.place === goes.place ? f.rise?.(last.at) ?? footing(g, last) : null; g.put((spot && f.spot?.(spot)) || before || f.mark); game = g; haul.free = true; pays(g);
    /* (the page opened again in the city: `whereabouts` calls for the ground where he stood; the same as on a journey) */ away = goes.place === 'city'; const zone = await Open.begin({ place: f.ground.id, game: g as Game, ground: f.ground, visit, fight: g.fight, input, clock: visit.city.clock, mmo, haul, soon: () => keeper.soon(), menu: (page) => pause.shows(() => page(() => pause.resume())), window: (on) => pause.aside(on), voice: { say: (take: string) => voices?.say(take) ?? Promise.resolve(0), hush: () => { voices?.stop(); }, get busy() { return words.passing; } }, missions: INSIDE, hears: (b) => { /* (a mission that nobody has written a bed for keeps the district's) */ if (b && (b.mission === 'm1' || BEDS[b.mission])) one.at(b.mission, b.beat, b.place ?? ''); else bed(); }, goes: (place, spot) => enters(place, spot), covered, audio }, await parts).finally(() => { away = false; }); /* (he left while it began: leave() had nothing to end yet) */ if (gone) { zone.end(); throw new Error('he has left'); } town = zone; playing = town.playing; /* (played in the city itself, no mission comes in for it) */ if (!done('m1')) one.near('m1'); /* (whoever was cut ahead and not wanted) */ void import('../../src/crowd/making').then((m) => m.forgetsAhead()).catch(() => undefined);
    bed(); words.enter(null); /* (what they say before the next one, if its own beginning has no street; else what the last one left them to say, and nothing of one long gone. In the big city its own part does it, over the head of whoever speaks: zone/open/news.ts) */ const soon = turnOf((id) => visit.quests.done(id), SEEN), later = after(mission.id); says = goes.place === 'city' ? null : f.street ?? (soon && words.tells(soon) ? soon : !f.sounds && visit.quests.done(mission.id) && !(later && visit.quests.done(later)) ? mission.after ?? null : null); try { words.street(says); } catch (e) { /* (a scene that is not there yet: nobody speaks, and he can walk all the same) */ console.warn('nobody speaks here:', e); } step('free'); cover();
    /* (while he looks round, the files of the big city come: its door is one step away) */ if (!coarse && goes.place !== 'city') setTimeout(() => { if (!gone) void import('../../src/zone/city/ahead').then((m) => m.ahead()).catch(() => undefined); }, 5000);
  };
  /** one tick of it. Beaten, he gets up where he came in; who is down stays down */
  let raises = false; const walks = (g: PlayedGame): void => {
    if (!town || raises) return; if (free?.where) town.enters(free.where(g.hero.pos), free.beside?.(g.hero.pos)); town.tick(M.tick); playing = town.playing; if (!g.lost && (!g.hero.dead || playing.comesBack)) { lies = 0; return; } if (!lies) { town.falls(); playing = town.playing; } const was = lies; lies += M.tick; if (was < 1.8 && lies >= 1.8) dark(true); if (lies < 2.5) return;
    lies = 0; const mark = town.rises ?? free!.rise?.({ ...g.hero.pos }) ?? free!.mark, ups = (): void => { raises = false; if (gone || game !== g) return; if (g.lost || g.hero.dead) { g.clean(); g.fight.revive(mark.at); g.put(mark); } dark(!!covers || behind); };
    /* (still under the black, and nothing goes on meanwhile, as on a journey: far from where he fell its floor isn't there yet, and he would drop through it. Where it is, this is over at once) */ raises = true; void import('../../src/zone/city/now').then(({ comesTo }) => atMost(comesTo(mark.at), 20000)).catch((e: unknown) => { console.warn('the ground where he gets up does not come:', e); }).then(ups);
  };

  const hints = new WeakMap<PlayedGame, Hints>(), box = new HintBox(), more = new More(), shown = toldOn(shelf), use = Object.assign(document.createElement('div'), { className: 'hint-box' }); use.setAttribute('role', 'status'); use.hidden = true; document.body.append(use);
  // (on glass the box is the button itself: there is no other for what one takes hold of)
  let boxed: Action = 'interact', pressed: Action = 'interact'; byFinger(use, window, () => input.device === 'touch', (on) => { if (on) pressed = boxed; input.set(pressed, on); });
  const weak = new WeakMap<PlayedGame, WeakCuts>(), weakOf = (g: PlayedGame): WeakCuts => { let w = weak.get(g); if (!w) weak.set(g, (w = new WeakCuts(g.fight))); return w; };
  const hemmed = new WeakMap<PlayedGame, Stuck>(), stuckOf = (g: PlayedGame): Stuck => { let s = hemmed.get(g); if (!s) hemmed.set(g, (s = new Stuck())); return s; };
  const hintsOf = (g: PlayedGame): Hints => { let h = hints.get(g); if (!h) hints.set(g, (h = new Hints(firstHints(g.fight, { part: () => mission.parts?.[run.beat.id] ?? lesson.part, hatch: () => lesson.hatch?.() ?? null, yaw: () => g.cam.yaw, handle: () => !!playing?.use?.(), /* (only when Q would catch) */ hooks: () => g.hero.hook !== null }), shown))); return h; };
  /** he hangs from the car's edge, or stands on the platform behind it: after two seconds the page says how he gets up */
  const belows = new WeakMap<PlayedGame, Below>(), belowOf = (g: PlayedGame): Below | null => { const own = g.deck && g.rides.get('roof'); if (!own) return null; let b = belows.get(g); if (!b) belows.set(g, (b = new Below(g.hero, own))); return b; };
  const events: { type: string; id?: string; t: number }[] = []; let time = 0, offer = 0, dusk = 0, seen: string | null = null, veiled = false, /** so many ticks the place still goes on under its cover, so that what they ask for is there when he sees it */ rehearses = 0, behind = false, onBlack = '';
  /** has the lamps' light come in? undefined: there is none to wait for */ const shines = (): boolean | undefined => ((game as OneGame | null)?.light as { air?: { came: boolean } } | undefined)?.air?.came;
  /** The eye measures once more, and the sun's shade is drawn once more, just before he sees: under the cover his lens began in the wall behind him, and some of what throws shade had no shader yet */
  const looks = async (): Promise<void> => { (game as OneGame | null)?.view?.anew(); const n = screen.pictures, by = performance.now() + 1000; while (!gone && screen.pictures < n + 3 && performance.now() < by) await new Promise((r) => setTimeout(r, 8)); };
  /** black, and nothing goes on, until a place's first pictures are whole: its shaders are made beside the drawing, and what is not ready is missing from the picture */
  /** In the city he may move as soon as all within 40 m of him is there: what is farther off comes in meanwhile, and then the sun's shadow once more, with it. Elsewhere the whole place, for it is small */
  const stands40 = (n: () => number): Promise<void> => (free && game && goes.place === 'city' ? screen.shaders.near(game.hero.pos, 40, n) : screen.shaders.all(n));
  /** Opened again in the middle of a mission: the city goes on under the cover, without him, until that mission has gone on and its beat is there */
  const goesOn = async (): Promise<void> => {
    const was = input.blocked; input.blocked = true; let n = 0; const says = setInterval(() => { step(`beat ${++n}`); }, 5000); step('beat 0'); rehearses = Infinity;
    try { /* (given up: some ticks to be rid of it) */ rehearses = await until.under() ? 0 : 24; } finally { clearInterval(says); amid = null; input.blocked = was; }
  };
  /** The city behind the title (living.ts): his place seen through the title's lens, and from Play on that lens going over into his own. Null: he is in the middle of a mission or in a narrow room, and the first picture stays until he has pressed Play */
  let living: Living | null = null; const rains = (secs: number): void => { void import('../../src/zone/city/now').then((m) => { if (!gone) m.weather()?.begins(secs, 1); }).catch(() => { /* (then without) */ }); };
  let rainOnPlay = false;
  const lives = (): void => {
    if (!chosen || !free || goes.place !== 'city' || !(game instanceof OneGame) || amid || amidst(visit) || !town?.calm) return;
    // Touch players start loading after Play. The still title keeps
    // its own lens but both arrivals should share the opening shower.
    if (coarse) { rainOnPlay = true; return; }
    const g = game, { pos: { x, y, z }, facing } = g.hero, feet = { x, y, z }, aspect = (): number => g.camera.aspect;
    const way = looksOut((...a) => g.phys.cast(...a), feet, facing, shotFor(aspect())); if (way === null) return; if (Math.abs(way - facing) > .01) g.put({ at: feet, facing: way }); living = new Living(g, feet, way, aspect); rains(1e6);
  };
  /** it stands whole: the first picture goes, and the living one is behind the name and the buttons */
  const shows = async (): Promise<void> => {
    if (!living) return; turns('all'); await atMost(screen.shaders.all(() => screen.pictures), 9000); await looks(); if (gone || !veiled || !titled()) return;
    black.style.transition = 'none'; dark(false); void black.offsetWidth; black.style.transition = ''; document.body.classList.remove('loading'); document.body.classList.add('lives'); living.comes(); rehearses = Infinity; /* (the large craft begins its crossing now: src/moving) */ (window as { __city?: { moving?: { greets?(): void } | null } }).__city?.moving?.greets?.();
  };
  /** what is farther off has come in: its shade too */
  const followed = (): void => { if (free && goes.place === 'city' && (screen.shaders.here < screen.shaders.asked || screen.shaders.gate.held)) void screen.shaders.all(() => screen.pictures).then(() => { if (!gone && !veiled) (game as OneGame | null)?.view?.anew(); }); };
  const cover = (): void => {
    lives(); veiled = true; dark(true); turns('first'); const ahead = warm; warm = null; const whole = async (): Promise<void> => { await ahead; step('warm'); const walls = screen.wear.scans.all.catch(() => new Promise<void>(() => { /* (one never came: boot says so, and the cover stays) */ })); /* (with the first pictures and not after them: what these ticks ask for comes with all the rest) */ if (free) { if (chosen) input.blocked = true; rehearses = 24; void drawsMarks().catch(() => { /* (then they are drawn when the map needs them) */ }); } await firstPictures({ arrived: () => Promise.all([(game as OneGame | null)?.arrived?.(), /* (what mission 1 changes on him, before his first picture) */ free && goes.place === 'city' && !done('m1') && game ? stained((game as OneGame).him).catch((e: unknown) => { console.warn(e); }) : null, amid ? goesOn() : null, walls]), shaders: { all: (n) => stands40(n) }, light: shines, anew: () => (game as OneGame | null)?.view?.anew(), pictures: () => screen.pictures, step }); };
    void atMost(whole(), /* (only so that nobody waits for ever: what is not ready then is missing from the picture. But never he himself: when this was 15 s, he stood there twice as a hat and a face) */ amid ? LONGEST + 35000 : 40000, () => { const him = (game as OneGame | null)?.him?.group; return him && !gone ? screen.shaders.stands(him, () => screen.pictures) : undefined; }).then(async () => {
      if (gone) return; if (chosen) input.blocked = true;
      /* (the first ticks ask for more: a shader of his own, whoever is near. Without them he was missing from the first two pictures. Before he may come in, and not after: whoever had read the title for a minute still waited half a second to two and a half for it when he pressed Play, 23 December 2026) */
      if (free) { rehearses = 0; const him = (game as OneGame | null)?.him?.group; if (him) await atMost(Promise.all([screen.shaders.stands(him, () => screen.pictures), stands40(() => screen.pictures)]), 2500); if (gone) return; }
      /* (tools/open-pages.mjs counts until here) */ document.documentElement.dataset.shown = 'yes'; turns('slow');
      if (chosen) {
        wait.textContent = ''; void shows().catch((e: unknown) => { console.warn('the title keeps its first picture:', e); });
        if (!await chosen || gone) return;
        input.blocked = false; turns('slow'); rehearses = 0; living?.leaves();
        if (living || rainOnPlay) rains(24);
        if (living) { /* (the place's name first, then his bars and the map: title.css) */ document.body.classList.add('arrives'); setTimeout(() => { document.body.classList.remove('arrives'); }, 8000); }
      }
      veiled = false; if (free) shelf?.removeItem('spot'); /* (not before he is seen standing there: who shut the page while the street was loading stood somewhere else the next time) */
      /* (his camera begins in the wall behind him, and comes out of it under the cover) */ document.body.classList.remove('loading'); wait.textContent = ''; if (!behind) dark(false);
      lifts(); followed();
    });
  };
  run.on((e) => {
    events.push({ type: e.type, id: 'id' in e ? e.id : undefined, t: time });
    step(`${e.type} ${'id' in e ? e.id : ''}`); if (e.type === 'opens') dark(true);
    if (e.type === 'beat') { if (e.id === run.beats[0].id) shelf?.removeItem(AMID); else shelf?.setItem(AMID, mission.id); one.at(mission.id, e.id, run.beat.place); const scene = mission.scenes?.[e.id]; if (scene !== undefined) words.enter(scene); words.street(mission.streets?.[e.id] ?? null); if (!document.body.classList.contains('loading')) wait.textContent = ''; const here = run.beat.place; if (here !== seen) { seen = here; cover(); } else dark(false); offer = 0; if (!game?.fight.fighting && !words.talking && newer.takes()) { covers++; renews(); } }
    if (e.type === 'lost') dark(true);
    if (e.type === 'again') { const scene = mission.retry?.[e.id]; if (scene) words.again(scene); }
    if (e.type === 'after') goal.flash(e.text);
    if (e.type === 'over') { playing = null; haul.settles(); tells(); const ends = ZONES[mission.id]?.ends; if (ends) { enters(ends.place, ends.spot); return; } if (!game) void open(mission.beats.at(-1)!.place).then((g) => { if (mission.ends) g.put(mission.ends); mission.ended?.(g as Game); game = g; dark(false); /* (nobody else takes the first picture away: no beat begins here) */ lifts(); }).catch((x: unknown) => { if (!gone) throw x; }); wait.textContent = ''; document.body.classList.remove('loading'); words.street(mission.after ?? null); document.body.classList.add('over'); pause.ends(); $('stay').focus({ preventScroll: true }); }
    if (e.type === 'broken') retry(e.error, e.id);
  });
  /** to that mission, from its first beat when `anew` says so */
  const to = (id: string, anew: string | null): void => { keeper.now(); shelf?.setItem('mission', id); shelf?.removeItem(STAY); if (anew !== 'all' && changes({ mission: id, fresh: !!anew })) return; if (anew) shelf?.setItem(ANEW, anew); again(); };
  /** into the city, to that place of it */
  const enters = (to: string, by?: string): void => { const is = to in PLACES ? to : ARRIVES, spot = is === to ? by : undefined; keeper.now(); if (!where) shelf?.setItem(FROM, mission.id); if (spot) shelf?.setItem('spot', spot); else shelf?.removeItem('spot'); shelf?.setItem(STAY, is); if (!changes({ place: is })) again(); };
  // (a film that is no scene of the player's, as the first one: the same button and the same hold, and no thumb controls over it)
  let down = 0; const plain: Scenes = { ...NO_SCENES, main: {} as Scenes['main'], framed: true, skips: true, hold: (on, dt) => { down = on ? down + dt : 0; if (down < SKIP_HOLD) return down / SKIP_HOLD; down = 0; if (town) town.skip(); else run.skip(); return 0; } };
  const playingFilm = (): Scenes => { const p = live() ? playing as (Playing & { scenes?: Scenes; film?: boolean }) | null : null; return p?.scenes ?? (p?.film && p.skip && !p.black && !veiled ? plain : NO_SCENES); };
  const keep = (): void => { try { shelf?.setItem('heard', JSON.stringify(words.heard)); } catch { /* still try the paired save */ } }; visit.before.push(keep);
  const clock = new TickClock(), spent = new Spent(input);
  const drill = () => game instanceof OneGame ? game.drill : null;

  const tick = (): void => {
    time += M.tick; input.update(time);
    if (input.finder) photos.tick(!game || game.hero.dead || game.fight.fighting || words.talking || veiled || behind || round.hud.map.on);
    if (game) game.cam.shakes = settings.shake;
    const trial = drill();
    if (trial) { if (live()) trial.tick(M.tick); return; }
    const ends = drift.end === undefined ? Infinity : Math.max(0.15, (drift.end - drift.gone) / 20); drift.speed += Math.max(-2.2 * M.tick, Math.min(1.2 * M.tick, Math.min(drift.to, ends) - drift.speed)); drift.gone += drift.speed * M.tick;
    spent.tick(words.talking, playing); game?.tick(live() ? playing : null, words.talking || !live() || veiled && !!(amid || living)); if (town && breaks.tick(time, town.broke, inIt(town.playing)) && amidst(visit)) gives();
    /* (not behind the big map: he sees no door there) */ const u = live() && !round.hud.map.on ? playing?.use?.() : null; if (u && input.consume('interact')) u.press();
    const was = run.beat.id; run.tick(M.tick); if (run.beat.id !== was && !live()) playing = null; if (free && game) walks(game); spent.tick(words.talking, playing);
    if (game && live() && !veiled) { hintsOf(game).tick(M.tick / game.hero.pace); weakOf(game).tick(M.tick); stuckOf(game).tick(M.tick, game.hero, !game.fight.fighting && !words.talking && !filmed, /* (only there the menu has "Unstuck") */ !!where && goes.place === 'city', !words.talking && !filmed, input.isHeld('attack') || input.isHeld('heavy') || input.isHeld('fire'), bathed(game.hero.pos) ? () => banked(game!.fight.phys, game!.hero.pos) : null); } if (game) { haul.tick(M.tick, words.talking || filmed || !live(), input.heldFor('parry')); tells(); } keeper.tick(M.tick); if (game) belowOf(game)?.tick(M.tick);
  };
  let opening = 0, filmed = false;
  const frame = (dt: number): void => {
    if (away || raises) return;
    pause.talking(words.talking);
    const g = drill()?.game ?? game; if (!g) { for (let n = clock.advance(dt); n > 0; n--) tick(); return; }
    if (veiled) town?.early();
    for (let n = clock.advance(veiled && !rehearses || until.rests ? 0 : g.fight.pace(dt * g.hero.pace)); n > 0; n--) { if (veiled && !rehearses || until.rests) break; tick(); if (veiled) rehearses--; }
    const trial = drill(), now = trial?.game ?? game!, p = trial ?? playing, f = now.fight.fighter;
    const evening = mission.dusk?.[run.beat.id]; if (evening !== undefined) { const to = evening; dusk = !live() && Math.abs(to - dusk) > 0.25 || dusk - to > 0.2 ? to : dusk + Math.max(0, Math.min(dt * (dusk < to ? 0.03 : 0.004), to + 0.1 - dusk)); now.light.dusk(dusk); }
    // (from one film to the next its last picture stands until the next one is there: no flash of the game's own lens in between)
    renderInfo(); play.fights = now.fight.fighting; if (run.phase !== 'opens' || !now.filmed) { if (living && !veiled && (input.move.x || input.move.y)) living.hurries(); steady.draws(() => now.draw(dt, clock.between, living ? living.through(p) : p));
      const snap = input.consume('photo');
      if ((snap || input.finder) && !veiled && !behind && !trial) {
        const place = snap ? free?.where?.(now.hero.pos)?.name ?? free?.ground.name ?? TITLES[mission.id] ?? 'Nine Dragon City' : '';
        photos.draw(now.fight,now.camera,snap,place);
      }
      if (living) { now.him.anim.onLeg = living.waits ? 1 : null; if (living.over && !living.mist) living = null; } beforeLens(now.camera, now.filmed ? null : now.hero.pos); fadeBodies(now.scene, now.him.group, now.fight.foes.filter((x) => x.alive && !x.yielded && !x.gone).map((x) => x.pos)); }
    audio.inside(!!mmo.within);
    one.update(dt, { eye: now.camera.position, look: now.cam.look }, free && (free.sounds || (town && goes.place === 'city')) ? { apart: goes.place !== 'city', at: now.hero.pos, foes: now.fight.foes, quiet: words.talking || filmed || veiled || covers > 0, said: !!words.saying } : null); const heard = spoken?.gain.value ? voices?.sounds : null; audio.yields(!heard ? 0 : !words.talking && !words.saying && (words.passing || ASIDES.includes(heard.split('/')[0]!)) ? 1 : 2);
    // (whose lens it was: a beat may bring one and use it only at its end, as the wreck does)
    // (a beat that follows in the same place opens for a picture or two: that is no film, and nobody's line is cut off by it)
    opening = run.phase === 'opens' ? opening + dt : 0; const film = live() ? now.filmed ?? !!p?.lens : run.phase === 'opens' && !veiled && !behind && run.beat.place === seen && opening < 0.3 ? filmed : run.phase !== 'over'; filmed = film;
    // (a beat may be played behind the black, with a line on it. And it stays black until the beat after it is ready)
    /* (a cover inside a black beat: the black stays, or he sees the place between the two) */ const line = live() ? p?.black : (run.phase === 'opens' || covers > 0) && behind; if (typeof line === 'string' && line !== onBlack) { onBlack = line; words.told(line); } if (!!line !== behind) { behind = !!line; dark(behind || veiled); document.body.classList.toggle('behind', behind && !!p?.stays); if (behind && p?.stays) pause.ends(); }
    /* (from one beat to the next, in another place) */ if (line === true && !veiled && !covers && !until.on && (p as Coming | null)?.coming) void lightens();
    layer.draw(dt); let near = Infinity; for (const e of now.extras) near = Math.min(near, e.nearest?.() ?? Infinity); passer = near < Infinity ? near : null;
    /* (nobody speaks before there is a picture) */ if (!veiled && !trial) words.tick(dt, { fight: now.fight.fighting, /* (in a story's small game people go on speaking, or it never ends: tests/zone/stories-side.test.ts) */ busy: film && !p?.speaks, /* (one voice at a time in a street) */ passer: mmo.spoken ? null : passer }); goal.draw(dt, film || words.talking);
    offer = p?.offer ? offer + dt : 0; const o = p?.offer && offer > 6 && shown.shows(`offer ${p.offer.text}`) ? p.offer : null, u = (input.device === 'touch' || mission.id !== 'm1') && live() && !round.hud.map.on ? p?.use?.() ?? null : null, pr = overAdvice(live() && !words.talking ? (film || run.beat.id === 'hatch' ? null : belowOf(now)?.prompt as NonNullable<Playing['prompt']> | null | undefined) ?? p?.prompt ?? null : null, film ? null : u), mute = !pr && !!u?.mute, says = pr ?? (u ? { press: 'interact' as const, text: u.word } : o); more.draw(live() ? p : null, film || words.talking);
    use.hidden = !says || (film && !pr); use.style.setProperty('--far', String(pr?.hold ? pr.far ?? 0 : 0)); /* (where he only watches there are no discs: "Step off" the wheel wants a jump, and on glass there was nothing to jump with. There the box presses what it asks for) */ const bare = words.talking || film && (p?.hands ?? 'none') === 'none'; boxed = bare && pr ? pr.press as Action : 'interact'; use.classList.toggle('pressed-here', input.device === 'touch' && (says?.press === 'interact' || bare && !!pr) && !mute); use.classList.toggle('mute', mute); use.classList.toggle('by-finger', input.device === 'touch'); if (says) { const caps = mute ? [] : press(says.press as Parameters<typeof press>[0], input.device, settings.keys).caps, glass = input.device === 'touch', is = `${caps.join()} ${says.text} ${!!pr?.hold} ${glass}`; if (use.dataset.is !== is) { use.dataset.is = is; use.replaceChildren(...(pr?.hold ? ['Hold '] : []), /* (a finger presses the box itself: no letter) */ ...(glass ? [] : caps).map((c) => Object.assign(document.createElement('kbd'), { textContent: c })), Object.assign(document.createElement('span'), { textContent: says.text })); } if (o && offer > 12) shown.shown(`offer ${o.text}`); }
    const lit = box.draw(film || says || words.talking ? null : /* (how he gets off an edge goes first: hanging there he can do nothing else) */ stuckOf(now).now?.id === 'hangs' ? stuckOf(now).now : weakOf(now).now ?? stuckOf(now).now ?? hintsOf(now).now, input.device, settings.keys), kit = now.kit.now(); /* (a prompt that names a button lights it on glass: from the word alone nobody finds it) */ const asked = input.device === 'touch' && pr && !pr.hold && pr.press !== 'interact' ? discOf(pr.press as WayId) : null; touch(now.hero.hook !== null, lit.length || asked ? { ...kit, lit: [...kit.lit ?? [], ...lit, ...asked ? [asked] : []] } : kit);
    document.body.classList.toggle('watches', bare); if (words.talking || words.saying) document.getElementById('first')?.classList.add('speaks'); document.body.classList.toggle('hurt', f.hp < f.maxHp * 0.99 && !film); ($('hp').firstElementChild as HTMLElement).style.width = `${100 * f.hp / f.maxHp}%`;
    flySign.shows(!!town && !veiled && (now.hero.flies || !film && !words.talking && !!now.mayFly?.(p, !live())), now.hero.flies, input.device, now.hero.grounded, now.hero.pos.y);
    if (!trial && town && !veiled && (wrote += dt) > 3) { wrote = 0; marksIt(); }
    if (!trial) treads();
    if (!trial && town && newer.tick(dt, live() && !veiled && !film && !words.talking && town.calm && now.hero.grounded && !now.hero.dead)) { covers++; renews(); }
    if (!trial) town?.draw(dt); /* (no light over finds and views while the title is up: the zone lights them anew at every picture) */ if (living && veiled) for (const x of now.scene.children) if (x.name === 'finds') x.visible = false;
    round.draw(dt, now, p, live() && !film && !words.talking && !behind && !veiled);
    const vista = !!p?.shot?.vista && !now.fight.fighting && !input.blocked;
    round.hud.root.classList.toggle('vista', vista);
    use.classList.toggle('vista', vista);
  };
  let draws = { calls: 0, triangles: 0 }; const renderInfo = (): void => { const { render } = screen.renderer.info; draws = { calls: render.drawCalls, triangles: render.triangles }; screen.renderer.info.reset(); };

  $('stay').onclick = () => enters(ARRIVES, ZONES[mission.id]?.ends?.spot);
  /** what he has, and in the city where he stands: the title brings him back there */
  /** where he stands in the city, for the next time. Also every few seconds while he plays: a page that falls over, or is killed, tells nobody that it goes */
  /** (closed in the middle of a jump: where he jumped off) */ const feet = { x: 0, y: 0, z: 0, facing: 0, on: false }, treads = (): void => { if (where && game && !game.hero.dead && game.hero.grounded) { const { pos: { x, y, z }, facing } = game.hero; feet.x = x; feet.y = y; feet.z = z; feet.facing = facing; feet.on = true; } };
  const marksIt = (): void => { treads(); if (where && game && !game.hero.dead && feet.on) { const { x, y, z, facing } = feet, at = { x, y, z }; try { shelf?.setItem(STOOD, JSON.stringify({ place: goes.place!, at, facing, name: free?.where?.(at)?.name ?? free?.ground.name } satisfies Stood)); } catch { /* the hero file also keeps a safe spot */ } } };
  let wrote = 0; const saves = (): void => { haul.leaves(); keeper.now(); marksIt(); }, keeps = (): void => { keeper.now(); if (!veiled) marksIt(); };
  now = {
    get game() { return game; }, get talking() { return words.talking; }, get speaks() { return words.talking || !!words.saying || words.passing; }, get film() { return playingFilm(); }, get there() { return !veiled && !!game; }, frame, skip: () => (town ? town.skip() : run.skip()),
    paused: () => paused({ camera: !veiled && game ? { note:photos.note,open:openFilm } : undefined, endPractice: drill() ? () => drill()?.end() : undefined, shelf, here: where ? '' : mission.id, arc: !!game?.fight.fighter.arc?.ready, gear: () => gearPage(visit.gear, haul.level, haul.harness), unstuck: where && goes.place === 'city' ? unstuck : undefined, resume: pause.resume, ease: () => visit.ease, setEase: (id) => { visit.ease = id; keeper.now(); }, leaves: where ? undefined : () => enters(ARRIVES) }), refits: () => haul.refits(), ease(id) { for (const f of fights) { const is = f.deref(); if (is) is.ease = EASE[id]; } }, saves, keeps,
    leave() {
      if (gone) return; gone = true; photos.leave(); saves(); haul.ends(); keep(); visit.before.splice(visit.before.indexOf(keep), 1);
      town?.end(); if (words.talking) words.close(); words.enter(null); words.street(null); words.remove(); voices?.stop(); run.stop(); if (free) { if (stay && stand && game) kept.puts(stay, stand); else game?.stop(); } round.stop();
      for (const e of [...document.body.children]) if (!lasts.has(e) && e.id !== 'first') e.remove(); document.body.classList.remove('over', 'behind', 'watches', 'hurt', 'loading');
    },
    one: { goes: changes, run, visit, haul, mmo, get town() { return town; }, get living() { return living; }, words, drift, screen, get veiled() { return veiled; }, said, events, mission, plain: mission.plain ?? [], hud: round.hud, input, THREE, get game() { return drill()?.game ?? game; }, get playing() { return drill() ?? playing; }, get draws() { return draws; }, frame,
      async go(secs: number, fps = 60) { for (let i = 0; i < secs * fps; i++) { frame(1 / fps); if (i % 4 === 3) await new Promise((r) => setTimeout(r)); } } },
  };
  Object.assign(window, { one: now.one });
  if (free) roam(free).catch((e: unknown) => { if (gone) return; /* (a place that does not open, mostly for the network: the page tries the same one again, and tells him in the end. His save stays as it is: he is still there) */ console.error(e); if (!openAgain(e)) again(); }); else { if (goes.fresh) run.forget(); run.begin(goes.at); }
  };
  await comesIn(first, chosen);
  flyPress = () => { input.set('fly', true); input.set('fly', false); };
  let last = 0; const loop = (at: number): void => { const dt = last ? Math.min(0.1, (at - last) / 1000) : 0; last = at; const on = !!now && !pause.holds(); if (on) now!.frame(dt); fps.shown(at, on && now!.there); if (coarse) PHONE.minute.shown(at, on && now!.there); };
  if (!q.has('still')) await screen.renderer.setAnimationLoop(loop);
  /* (the last of the walls' pictures: if one does not come, whoever called this hears of it) */ await screen.wear.scans.all;
}
picturesCome();
boot().catch((e: unknown) => retry(e));
