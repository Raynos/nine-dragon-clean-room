// The side stories, played from their first word to their last on bare ground: their real talks and lines, and the game each of them has
// (src/side). ?story=<id> begins with that one   &end=2 the bot takes the second answer   ?bot=1 somebody plays it   &quiet no voices
import { NEAR, SpringCamera } from '../../src/actors/camera';
import { Mover } from '../../src/actors/mover';
import { feel } from '../../src/combat/feel';
import { Fight } from '../../src/combat/fight';
import { Framing } from '../../src/combat/framing';
import { Kit } from '../../src/combat/kit';
import { Input, type Action } from '../../src/core/input';
import { press } from '../../src/core/sheet';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { Rng } from '../../src/core/rng';
import { OWN } from '../../src/foes/kinds';
import { GridNav } from '../../src/foes/nav';
import { Crowd } from '../../src/foes/plain/crowd';
import { Marks } from '../../src/foes/plain/marks';
import { Stage } from '../../src/life/stage';
import { M } from '../../src/metrics';
import type { Ask, Heard } from '../../src/play/ask';
import { pressPicture } from '../../src/play/button';
import { handsOf } from '../../src/play/hands';
import { TickClock } from '../../src/render/frames';
import { SideBot } from '../../src/side/bot';
import { Drawn, TableView } from '../../src/side/draw';
import type { Game } from '../../src/side/game';
import { gameOf, make, playsAs, type Entry } from '../../src/side/kinds';
import { Playing } from '../../src/side/playing';
import { Sounds } from '../../src/side/sounds';
import { LINES, TALKS } from '../../src/talk/book';
import { TalkBox } from '../../src/talk/box';
import { Captions } from '../../src/talk/caption';
import { takesOf } from '../../src/talk/clips';
import { Log } from '../../src/talk/log';
import { Voices } from '../../src/talk/voice';
import { settings } from '../../src/ui/settings';
import { touchControls } from '../../src/ui/touch';
import { Book, story } from '../../src/zone/book';
import { GOALS } from '../../src/zone/goals';
import { optionsOf, type Quest, type Step } from '../../src/zone/quest';
import { newStory, Quests, type StorySave } from '../../src/zone/quests';
import { Post } from './post';

const q = new URLSearchParams(location.search), $ = (id: string): HTMLElement => document.getElementById(id)!, coarse = matchMedia('(pointer: coarse)').matches;
const all = story(), sides = all.quests.filter((x) => x.kind === 'side').sort((a, b) => a.level - b.level || a.id.localeCompare(b.id)), robot = q.get('bot') === '1';
/** on this page nothing has to be waited for: a story is open, and stays open */
const free = (x: Quest): Quest => ({ ...x, opens: undefined, until: x.kind === 'side' ? 'never' : x.until, steps: x.steps.map((s) => ({ ...s, waits: undefined })) }) as Quest;
/** and a fight or a walk is over when this page says so: nobody counts foes or places here */
const DONE = new Map([...GOALS].map(([k, g]) => [k, { ...g, holds: undefined }]));
const PLAYED: Readonly<Record<string, string>> = { tell: 'Catch a lie at cards', listen: 'Listen', dark: 'A stair with ten seconds of light', errands: 'What each of them needs', coin: 'One bet', over: 'A race with a load', guard: 'A night on guard', unseen: 'Not to be seen', table: 'The right one of many', follow: 'Keep up', hold: 'Hold a door, or open it', swing: 'Help, unseen', still: 'The one still second', catch: 'One long catch', lesson: 'Teach', creep: 'Not to be heard', rifles: 'Between two rifles', crowd: 'Hurt nobody', doors: 'Men behind doors', water: 'A fight in black water', net: 'Hold the net', find: 'The one that is not like the others', duel: 'One man, and his room', above: 'From above', wind: 'Wind a wheel', squeeze: 'Breathe for him' };

const stage = new Stage($('gl') as HTMLCanvasElement, 0xaeb8bd, 170), input = new Input(stage.canvas), touch = touchControls(input, coarse), hands = handsOf(input), clock = new TickClock();
stage.boxes([{ x: 0, y: -0.5, z: -20, hx: 45, hy: 0.5, hz: 60 }], 0x8d8c86); stage.grid(90, 0);
const picture = pressPicture({ name: (b, glass) => press(b as Action, glass ? 'touch' : input.device === 'gamepad' ? 'gamepad' : 'desktop', settings.keys).caps.join(' '), down: (b) => input.set(b as Action, true), up: (b) => input.set(b as Action, false) }), log = new Log(null), table = new TableView((id) => set?.game.pick(id));
$('press').append(picture.el); $('table').append(table.el);
let audio: AudioContext | null = null, sounds: Sounds | null = null, voices: Voices | null = null;
for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => { if (!audio) { audio = new AudioContext(); sounds = new Sounds(audio); if (!q.has('quiet')) voices = new Voices(audio, takesOf); } void audio.resume(); }, { capture: true });

// ---- the ground of one step: its walls, its people, its fight
interface Ground { game: Game; playing: Playing; fight: Fight; cam: SpringCamera; framing: Framing; kit: Kit; crowd: Crowd; marks: Marks; drawn: Drawn; bot: SideBot | null; end(): void }
let set: Ground | null = null, captions: Captions[] = [], heard: Heard[] = [], time = 0;
async function ground(game: Game, level: number): Promise<Ground> {
  const phys = await Physics.create(), place = new Place(phys, { solids: [{ tone: 'floor', x: 0, y: -0.5, z: -20, hx: 45, hy: 0.5, hz: 60 }, ...game.solids], anchors: [], updrafts: [], labels: [], spawn: game.start });
  const hero = new Mover(place, { ...game.start }), r = game.fights ? 14 : 3, fight = new Fight({ place, hero, level, seed: 1, nav: new GridNav(phys, { min: { x: -r, y: -1, z: -r }, max: { x: r, y: 5, z: r } }) });
  const cam = new SpringCamera(phys), crowd = new Crowd(fight), marks = new Marks(fight), drawn = new Drawn(stage), playing = new Playing(game, fight, { chose: (m) => (now ? quests.chose(now.id, m) : null), cue: (n) => { for (const c of captions) c.cue(n); }, sound: (n, at, loud = 1) => sounds?.play(n, at, loud, hero.pos, cam.yaw) });
  cam.yaw = 0; feel(fight, cam); stage.scene.add(crowd.group, marks.group);
  return { game, playing, fight, cam, framing: new Framing(cam, fight), kit: new Kit(fight), crowd, marks, drawn, bot: robot ? new SideBot(playing, { yaw: 0, pitch: 0 }) : null, end() { drawn.remove(); crowd.group.removeFromParent(); marks.group.removeFromParent(); } };
}
let wake: (() => void) | null = null;
/** plays that game until it is over. When he falls it begins again */
async function play(make_: () => Game, level: number): Promise<Game> {
  for (;;) {
    const next = await ground(make_(), level); set?.end(); set = next; was = { ...next.fight.hero.pos }; Object.assign(feet, was);
    await new Promise<void>((done) => { wake = done; });
    if (next.game.over) return next.game;
    note('Again.');
  }
}

// ---- one story
let run = 0, save: StorySave = newStory(), fork: StorySave | null = null, quests: Quests, now: Quest | null = null, talking: TalkBox | null = null;
const note = (text: string): void => { $('note').textContent = text; };
/** plain foes for a fight that a story names and nobody has made yet: one who is met at that level, and two of the light ones beside him */
function some(q0: Quest): Entry {
  const met = Object.values(OWN).filter((k) => ['gang', 'company'].includes(k.family) && k.levels[0] <= q0.level && !k.hops), light = met.filter((k) => k.levels[0] <= 2), pick = new Rng(q0.id);
  return { parts: [{ kind: 'bout', room: 12, foes: [light, met, light].map((from, i) => ({ kind: pick.pick(from).id, at: [(i - 1) * 2.4, -5] })) }] };
}
const talk = (id: string): Promise<void> => new Promise((done) => {
  const data = TALKS[id];
  if (!data) { note(`There is no talk "${id}" yet.`); done(); return; }
  document.body.classList.add('talking');
  talking = new TalkBox(data, { log, voices, known: quests, over: ({ chosen }) => { talking = null; document.body.classList.remove('talking'); input.update(time); quests.heard(Object.fromEntries(Object.entries(chosen).map(([k, v]) => [`${id.split('/')[0]}.${k}`, v]))); done(); } });
});
const quiet = async (): Promise<void> => { for (let i = 0; i < 90 && captions.some((c) => !c.talk.quiet); i++) await new Promise((r) => setTimeout(r, 100)); };
async function step(q0: Quest, s: Step): Promise<void> {
  const g = s.goal as { do: string; talk?: string; ask?: Ask; verb?: string; secs?: number }, e = gameOf(q0.id, s) ?? (g.do === 'beat' ? some(q0) : null);
  if (g.talk) { if (!set) { await prepare(new Post(null, Infinity), q0.level); } await talk(g.talk); if (g.do === 'choose') { if (quests.step(q0.id)?.id === s.id) await step(q0, s); return; } quests.did(q0.id, s.id); return; }
  for (const c of captions) c.remove();
  captions = (e?.scenes ?? []).flatMap((id) => { const scene = LINES[q0.id]?.scenes.find((x) => x.id === id); return scene ? [new Captions(q0.id, scene, { log, voices, known: quests })] : []; });
  let game: Game | null = null;
  if (e) for (const [i, p] of e.parts.entries()) game = await play(() => make(p, new Rng(`${q0.id} ${i} ${run} ${Math.random()}`)), q0.level);
  else game = await play(() => new Post(g.do === 'press' ? g.ask! : g.do === 'use' ? { button: 'interact', say: g.verb } : g.do === 'look' ? { button: 'interact', say: 'Look' } : g.do === 'ride' ? { button: 'interact', say: 'Ride' } : null, g.do === 'stay' ? g.secs : 0), q0.level);
  await quiet();
  if (game?.mark) quests.mark(q0.id, game.mark.id, game.mark.option);
  if (g.do === 'choose') quests.choose(q0.id, s.id, game?.answer ?? optionsOf(s)[0].id); else quests.did(q0.id, s.id);
}
async function prepare(game: Game, level: number): Promise<void> { const next = await ground(game, level); set?.end(); set = next; was = { ...next.fight.hero.pos }; Object.assign(feet, was); }
async function begin(id: string, from: StorySave | null = null): Promise<void> {
  const q0 = free(all.get(id)!), me = ++run;
  now = q0; save = from ? structuredClone(from) : newStory(); if (!from) fork = null;
  quests = new Quests(new Book([q0], [], DONE), save);
  if (!from) { quests.start(id); for (const m of q0.marks ?? []) quests.mark(id, m.id, m.options[0]); }
  document.body.classList.add('playing'); $('end').hidden = true; $('name').textContent = `${q0.name}, level ${q0.level}`; history.replaceState(null, '', `?${new URLSearchParams({ ...Object.fromEntries(q), story: id })}`);
  for (let s = quests.step(id); s && me === run; s = quests.step(id)) {
    if (s.goal.do === 'choose' && !fork) fork = structuredClone(save);
    note(s.text ?? ''); await step(q0, s);
  }
  if (me !== run) return;
  await quiet(); end(q0);
}
function end(q0: Quest): void {
  const s = q0.steps.find((x) => x.goal.do === 'choose'), said = s && optionsOf(s).find((o) => o.id === quests.chose(q0.id, s.id));
  note(''); $('end').hidden = false; $('ended').textContent = said ? `That was the end where you said: ${said.text}` : 'That was the end.';
  document.body.dataset.ended = `${q0.id}:${said?.id ?? ''}`;
  $('other').hidden = !fork; $('other').focus({ preventScroll: true });
}
$('other').onclick = () => { if (now) void begin(now.id, fork); };
$('again').onclick = () => { if (now) void begin(now.id); };
for (const b of document.querySelectorAll<HTMLElement>('.list')) b.onclick = () => { location.search = ''; };

// ---- the list
const once = new Set<string>();
for (const x of sides) {
  const ways = playsAs(x), names = ways.map((w) => PLAYED[w] ?? `A fight: ${w}`), fresh = ways.some((w) => w in PLAYED && !once.has(w)), b = document.createElement('button');
  for (const w of ways) once.add(w);
  b.type = 'button'; b.innerHTML = '<b></b><span></span>'; b.querySelector('b')!.textContent = x.name; b.querySelector('span')!.textContent = `Level ${x.level}. ${names.join('. ')}`; b.onclick = () => void begin(x.id);
  $(fresh ? 'first' : 'rest').append(b);
}

// ---- the loop
const feet = { x: 0, y: 0, z: 0 }, turned = { x: 0, y: 0 }; let was = { x: 0, y: 0, z: 0 }, tapped = 0;
function tick(): void {
  const s = set!; was = { ...s.fight.hero.pos };
  time += M.tick; input.update(time); input.rangedMode = s.fight.fighter.drawn === 'ranged'; s.fight.thumb = input.device !== 'desktop';
  if (talking || s.game.over) return;
  s.bot?.think();
  const a = s.game.asking, count = a?.count ?? 0;
  s.playing.tick(s.bot ? s.bot.hands : hands);
  if (a && a.done) heard.push('done'); else if (a && a.count > count) heard.push('count');
  s.fight.tick(s.playing.controls(s.bot ? s.bot.hand : input), s.bot ? s.bot.eyes : s.cam);
  if (s.fight.fighter.down && wake) { const w = wake; wake = null; setTimeout(w, 1400); }
  if (s.game.over && wake) { const w = wake; wake = null; setTimeout(w, 500); }
}
/** the bot in a talk: on, and on, and the answer it was told to give */
function chat(): void {
  if (!robot || !talking || performance.now() < tapped) return;
  const t = talking.talk, sec = performance.now() / 1000;
  if (t.choice) { t.pick(Math.min(t.choice.replies.length - 1, Number(q.get('end') ?? 1) - 1), sec); tapped = performance.now() + 4000; } else { t.press(sec); t.release(); tapped = performance.now() + 350; }
}
void stage.run((dt) => {
  chat();
  if (!set) return;
  const s = set, { hero } = s.fight, c = stage.camera;
  input.consumeLook(turned); if (!talking && !s.game.table && !s.game.view) s.cam.turn(turned.x, turned.y);
  for (let n = clock.advance(s.fight.pace(dt)); n > 0; n--) tick();
  for (const a of ['x', 'y', 'z'] as const) feet[a] = Math.abs(hero.pos[a] - was[a]) > 2 ? hero.pos[a] : was[a] + (hero.pos[a] - was[a]) * clock.between;
  s.framing.update(dt, feet, c.aspect); s.cam.update(dt, feet, c.aspect, s.fight.fighting ? undefined : { facing: hero.facing, speed: Math.hypot(hero.vel.x, hero.vel.z) }, input.move);
  c.position.set(s.cam.eye.x, s.cam.eye.y, s.cam.eye.z); c.rotation.set(s.cam.look.pitch, s.cam.look.yaw, s.cam.roll, 'YXZ'); c.fov = s.cam.fov; c.near = s.game.view ? NEAR : s.cam.near; const v = s.game.view; if (v) { c.position.set(v.from.x, v.from.y, v.from.z); c.lookAt(v.to.x, v.to.y, v.to.z); c.fov = c.aspect < 1 ? 74 : 50; }
  c.updateProjectionMatrix();
  s.crowd.draw(s.fight.slowed(dt), feet, s.cam.eye); s.marks.draw(); s.drawn.draw(s.game.show(), dt, feet); stage.shine(feet);
  touch(hero.hook !== null, s.fight.fighting ? s.kit.now() : undefined); picture.draw(s.game.asking, heard.splice(0), input.device !== 'desktop'); table.draw(s.game.table);
  for (const x of captions) x.tick(dt, { fight: s.fight.fighting, busy: !!talking, far: () => 0 });
  document.body.classList.toggle('free', !s.game.pinned && !s.game.table);
});
const asked = q.get('story');
if (asked && all.get(asked)?.kind === 'side') void begin(asked);
Object.assign(window, { side: { get set() { return set; }, get quests() { return quests; }, begin } });
