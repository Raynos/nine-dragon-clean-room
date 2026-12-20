// The game's words on the screen: what you are doing and which way it is, one thing to press, what people say, the
// counter. The bar of deeds, the health, the target and the log are desk-hud.ts, how all of it looks ui/skin.css. The fight's own signs (numbers,
// arrows, the sights) are combat/hud.ts.
import * as THREE from 'three/webgpu';
import type { Input } from '../core/input';
import { keyName } from '../core/keys';
import { words } from '../quests/words';
import type { Foe } from '../foes/foe';
import { PLATFORMS } from '../ground/stack-rail';
import { vec } from '../ground/city';
import { ORDER } from '../ground/atlas';
import { unreadCount } from '../chapter/calls';
import { aerial } from './call-sheet';
import { RECEIVERS } from '../chapter/receiver';
import { districtShops } from '../chapter/vendors';
import { LAUNDRY_LIMIT } from '../chapter/laundry';
import { FlatNav } from '../ground/flat-nav';
import { against, effect } from './bag';
import { Counter } from './counter';
import { leftOnJob } from './errands';
import { DeskHud } from './desk-hud';
import { better, GRADES, pictureOf, slotOf, titleOf, type Item } from './items';
import { STALL, type Game } from './game';
import type { Hints } from './hints';
import { SELLERS } from './shop';
import { handCity, known, pointOf } from './where';
import { arrows } from '../ui/menu';
import { icon, picture } from '../ui/icons';
import { citySheet, mapScreen, type Ahead, type Dot } from '../ui/map';
import { chartScreen } from '../ui/chart';
import { MiniMap } from '../ui/mini';
import { addScreen, closeScreen, openScreen, screensOver } from '../ui/screen';
import { onSettings, settings } from '../ui/settings';
import '../ui/skin.css';
import '../ui/last-call.css';
import '../ui/courier.css';

/** something better is offered so long (s) */
const OFFER = 9;
/** a banner that has been there so long has been read (s) */
const READ = 1.2;
const told = (x: string | ((g: Game) => string), g: Game): string => (typeof x === 'string' ? x : x(g));
/** what each quest of the story left them with, for the card at the end */
const SEEN: readonly (readonly [quest: string, what: string])[] = [
  ['doors-that-stick', 'A train door that will not shut'], ['every-lantern-leans', 'Lanterns that all hang off true'], ['the-nineteenth-step', 'Eighteen steps, and a nineteenth'],
  ['weighing-the-kitchen', 'Numbers in chalk, the last on a child’s bed'], ['rats-go-up', 'Rats, every one of them going up'], ['everyone-looks-up', 'A line that points down the Throat'],
];

export class GameHud {
  /** what the street near by says, for who would read it (town/talk.ts): nobody of the quest's is talking then */
  overheard: () => { name: string; text: string } | null = () => null;
  private readonly root = document.createElement('div');
  private readonly el: Record<'goal' | 'mark' | 'markText' | 'hint' | 'bark' | 'press' | 'note' | 'talk' | 'said' | 'picks' | 'test' | 'banner' | 'shop', HTMLElement>;
  private readonly coins: HTMLElement;
  private readonly counter: Counter;
  private readonly radio: HTMLButtonElement;
  private radioAt = 0;
  private readonly find: HTMLElement;
  private last: Record<string, string> = {};
  private readonly v = new THREE.Vector3();
  paused = false;
  private readonly desk: DeskHud;
  /** throws the kept game away and begins again; none in a test */
  again: (() => void) | null = null;
  replay: (() => void) | null = null;
  returnToCity: (() => void) | null = null;

  constructor(private readonly g: Game, private readonly hints: Hints, private readonly camera: THREE.PerspectiveCamera, private readonly input: Input, test = '') {
    this.root.id = 'game';
    this.root.innerHTML = `<div class="mark"><i></i><span></span></div>
      <div class="top"><div class="goal"></div></div><span class="coins"></span>
      <div class="test"></div>
      <div class="low"><div class="words"><div class="banner"></div><div class="note"></div><div class="hint"></div><div class="bark"></div><button class="find"></button></div><button class="press"></button></div>
      <div class="talk"><div class="said"></div><div class="picks"></div></div>
      <div class="shop"></div>
      <div class="end" role="dialog" aria-label="The end, for now"><div><h2>The lift hangs</h2><ul></ul><p class="next">Next: a hand winch, under the opera in Pear Garden.</p><p class="how-far"></p><button data-do="walk" class="main">Go on walking</button><button data-do="replay" hidden>Replay from Gauge Yard</button><button data-do="again">Start again</button></div></div>
      <button class="menu" aria-label="Menu">${icon('menu')}</button>`;
    document.body.append(this.root);
    const $ = (s: string): HTMLElement => this.root.querySelector<HTMLElement>(s)!;
    this.el = { goal: $('.goal'), mark: $('.mark'), markText: $('.mark span'), hint: $('.hint'), bark: $('.bark'), press: $('.press'), note: $('.note'), talk: $('.talk'), said: $('.said'), picks: $('.picks'), test: $('.test'), banner: $('.banner'), shop: $('.shop') };
    this.radio = document.createElement('button');
    this.radio.hidden = true;
    this.radio.className = 'radio-badge';
    this.radio.innerHTML = aerial + '<b></b>';
    this.radio.addEventListener('click', () => { this.radio.blur(); openScreen('log','calls'); });
    if (g.chapter) this.root.append(this.radio);
    this.counter = new Counter(this.el.shop, g);
    this.coins = $('.coins');
    this.el.test.textContent = test;
    // the one thing to press: held down as long as the finger is on it
    const press = (down: boolean) => (e: Event) => { e.preventDefault(); this.input.set('interact', down); };
    this.el.press.addEventListener('pointerdown', press(true));
    for (const ev of ['pointerup', 'pointercancel', 'pointerleave'] as const) this.el.press.addEventListener(ev, press(false));
    this.el.said.addEventListener('click', () => g.press());
    this.find = $('.find');
    this.find.addEventListener('click', () => { if (this.better) g.wear(this.better.id); });
    $('.menu').addEventListener('click', (e) => { (e.currentTarget as HTMLElement).blur(); this.pause(!this.paused); });
    this.desk = new DeskHud(this.root, this.el.goal, g, () => this.pause(true));
    this.told();
    this.screens();
    onSettings((s) => { this.root.style.setProperty('--words', s.captions === 'large' ? '1.35' : '1'); this.root.classList.toggle('mute', s.captions === 'off'); document.body.classList.toggle('no-mini', !s.mini); });
    addEventListener('keydown', (e) => {
      if (!document.body.classList.contains('playing')) return;
      const menu = this.paused ? this.root.querySelector<HTMLElement>('.end.on') : null;
      if (menu) arrows(menu, e);
      if (e.repeat) return;
      if (!this.paused && this.counter.press(e)) { e.preventDefault(); return; }
      if (!this.paused && (e.code === settings.keys.pause || e.code === 'Escape')) this.pause(true);
    });
    // the mouse is let go, or the page is gone from the screen: the game waits
    document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && !this.paused && this.playing && !g.shop) this.pause(true); });
    document.addEventListener('visibilitychange', () => { if (document.hidden && !this.paused && this.playing) this.pause(true); });
  }
  // ---- the full screens (ui/screen.ts): when they may come, and how the game waits behind them
  private mini!: MiniMap;
  private screens(): void {
    const { g } = this, ahead: Ahead = {
      me: () => ({ at: [g.hero.pos.x, g.hero.pos.y, g.hero.pos.z], look: g.hero.facing }),
      route: () => g.directions.route(),
      words: () => { const to = g.directions.target(), what = g.directions.words; return what ? { what, far: to ? this.far(to) : '' } : null; },
      up: () => g.directions.target()?.up ?? 0,
      floors: () => (g.nav instanceof FlatNav ? g.nav.d : null),
      dots: () => this.dots(),
      zone: () => {
        const on = handCity()?.at(g.hero.pos)?.id, w = on && citySheet(ahead)?.atlas.wards.find((x) => x.id === on);
        return w ? { name: w.name, levels: `Levels ${w.first} to ${w.last}` } : null;
      },
    };
    this.mini = new MiniMap(this.root, ahead);
    addScreen(g.chapter ? chartScreen(ahead,g) : mapScreen(ahead));
    screensOver({
      may: () => this.playing && !document.body.classList.contains('ended') && (this.anywhere || (!this.g.box && !this.g.shop && !this.g.framed)),
      hold: (on) => {
        this.paused = this.input.blocked = on;
        document.body.classList.toggle('held', on);
        this.input.letGo();
        if (on) document.exitPointerLock?.(); else if (this.input.device === 'desktop' && !document.body.classList.contains('touch')) this.input.lock();
      },
    });
  }
  /** who is about, for the small map: whoever wants a fight, whoever has something to say or to sell */
  private dots(): Dot[] {
    const { g } = this, out: Dot[] = [], me = g.hero.pos, near = (p: { x: number; z: number }): boolean => Math.abs(p.x - me.x) < 72 && Math.abs(p.z - me.z) < 72;
    if (!g.chapter && known(STALL)) { const at = pointOf(STALL); if (near(at)) out.push({ kind: 'shop', at }); }
    if (g.chapter) {
      const { contracts, signals, laundry } = g.chapter;
      for (const d of ORDER) {
        if (!g.connections!.isOpen(d)) continue;
        const race = g.chapter.challenges.start(d);
        if (race && near(race.timed)) out.push({ kind: 'trial', at: race.timed });
        const at = contracts.boardAt(d);
        if (near(at)) out.push({ kind: 'board', at });
      }
      for (const r of RECEIVERS) if (!signals.has(r) && near(r.at) && g.connections!.isOpen(r.district)) out.push({ kind: 'radio', at: r.at });
      for (const { at } of districtShops(g)) if (near(at)) out.push({ kind: 'shop', at });
      for (const p of PLATFORMS) {
        if (!g.connections!.isOpen(p.district)) continue;
        const at = vec(p.wait);
        if (near(at)) out.push({ kind: 'rail', at });
      }
      for (const gate of g.connections!.closed) if (near(gate.at)) out.push({ kind: 'locked', at: gate.at });
      const station = g.chapter.station;
      const lap = g.chapter.kite.lap ?? g.chapter.archive.lap ?? g.chapter.vents.lap;
      const at = laundry.race.checkpoint ?? lap?.at ?? g.chapter.trolley.objective?.at ?? g.chapter.stepsFire.objective?.at ?? g.chapter.fishPump.objective?.at ?? g.chapter.surge.objective?.at ?? g.chapter.battery.objective?.at ?? g.chapter.surgery.objective?.at ?? station.objective?.at ?? g.chapter.blackout.state.target ?? contracts.current?.at;
      if (at && near(at)) out.push({ kind: 'errand', at });
    }
    const wanted = new Set(g.log.live().map(({ step: { goal } }) => (goal.do === 'talk' || goal.do === 'shop' ? goal.to : null)));
    for (const b of g.folk.bodies) if (near(b.pos)) { if (wanted.has(b.person.id)) out.push({ kind: 'ask', at: b.pos }); else if (!g.chapter && SELLERS[b.person.id] && g.log.isDone('covered-road')) out.push({ kind: 'shop', at: b.pos }); }
    for (const f of g.fight.foes) if (f.open && !f.sparring && near(f.pos)) out.push({ kind: f.kind.elite || f.rare ? 'elite' : 'foe', at: f.pos, awake: f.awake, level: f.level });
    return out;
  }
  /** what is won, for the log at the foot of a desk */
  private told(): void {
    const { g } = this, { feed } = this.desk;
    g.on((e) => {
      if (e.type === 'xp' && e.n) feed.add('won', 'XP', g.time, e.n);
      if (e.type === 'coins' && e.n) feed.add('coin', 'coins', g.time, e.n);
      if (e.type === 'loot' && e.parts) feed.add('got', 'parts', g.time, e.parts);
      if (e.type === 'loot' && e.item) feed.add('found', `<span style="color:${GRADES[e.item.grade].colour}">${titleOf(e.item)}</span>${e.full ? ', for parts: the bag is full' : ''}`, g.time);
      if (e.type === 'worn') { feed.add('got', `You wear: ${titleOf(e.item)}`, g.time); if (this.better && slotOf(this.better) === slotOf(e.item)) this.better = null; }
      if (e.type === 'bought') feed.add('got', `Bought: ${e.name}`, g.time);
      if (e.type === 'claimed') feed.add('got', 'Claimed ' + titleOf(e.item), g.time);
      if (e.type === 'recycled') feed.add('got', 'Recycled ' + titleOf(e.item), g.time);
      if (e.type === 'sold') feed.add('got', `Sold: ${e.name}`, g.time);
      if (e.type === 'level') feed.add('grown', `You are level ${e.grown.level}`, g.time);
    });
    g.log.on((e) => { if (e.type === 'quest') feed.add('quest', `New: ${e.quest.name}`, g.time); if (e.type === 'quest_done') feed.add('quest', `Done: ${e.quest.name}`, g.time); });
  }
  /** their name, health and blow are on the screen already */
  shows(f: Foe): boolean { return this.desk.shows(f); }
  private far(to: NonNullable<ReturnType<Game['target']>>): string { return `${Math.round(to.left)} m${Math.abs(to.up) > 3 ? `, ${Math.abs(Math.round(to.up))} m ${to.up > 0 ? 'up' : 'down'}` : ''}`; }
  private get playing(): boolean { return document.body.classList.contains('playing'); }
  /** the last quest there is has ended: said once, when its own words are over */
  finished = false;
  private end(): void {
    const { g } = this, card = this.root.querySelector<HTMLElement>('.end')!, [walk, replay, again] = card.querySelectorAll('button'), p = g.progress.save;
    this.finished = false;
    // what they saw on the way: each thing by itself, as they saw it. What it comes to, nobody says
    const seen: readonly (readonly [string, string])[] = g.chapter ? [
      ['dead-drop', 'Two bowls left on the table at the noodle house'],
      ['under-paint', g.log.flag('broadcast') ? 'The names of the missing, on every radio' : 'A small chalk mark by each door'],
      ['price-on-your-arm', 'Two strangers on the 9:40, pretending it’s Sunday'],
      ['last-passenger', 'A shopping bag full of rent receipts'],
      ['red-pole', g.log.flag('han-spared') ? 'Two knocks to open the west gate' : 'A plate of glass where Han’s weight sat'],
      ['above-the-scales', 'A photograph for the kite-maker'],
      ['eighteen-down', 'The paint still wet on an empty flat'],
      ['empty-shoes', g.log.flag('claim-cart') ? 'A lantern cart returned to its owners' : 'A family slipped out through a hidden workshop'],
      ['the-surgeon', 'The weight of every home, in carbon'],
      ['borrowed-heat', g.log.flag('heat-balanced') ? 'The nursery warm and a kettle singing upstairs' : 'A borrowed heater on Warm Row'],
      ['the-engineer', 'Two welds left on the pier and a signature on the order'],
      ['hawk', g.log.flag('hawk-spared') ? 'The man behind the sight, ready to testify' : 'The last words on Ling’s recording'],
      ['voices-below', g.log.flag('archive-ward') ? 'Two beds under the sisters’ names' : 'A page of the register in every home'],
    ] : SEEN;
    if (g.chapter) {
      if(!card.classList.contains('last-call')){
        card.classList.add('last-call');
        card.setAttribute('aria-label','Dead Drop complete');
        const record=card.querySelector('div')!;
        const [title,memories,ending,summary]=record.children;
        const copy=document.createElement('section'), keepsakes=document.createElement('section'), actions=document.createElement('footer');
        copy.innerHTML='<div class="ticket"><span aria-hidden="true">九龍</span> Dead Drop <i></i> 09:40</div>';
        copy.append(title,ending,summary);
        keepsakes.innerHTML='<div class="keepsakes">What stays with you</div>';
        memories.setAttribute('tabindex','0');
        memories.setAttribute('aria-label','Memories from this journey');
        keepsakes.append(memories);
        actions.append(walk,replay,again);
        record.replaceChildren(copy,keepsakes,actions);
      }
      walk.textContent='Keep exploring';
      again.textContent='New game';
      const rescue = g.log.flag('open-gates');
      card.querySelector('h2')!.textContent = rescue ? 'Room for one more' : 'The last signature';
      card.querySelector('.next')!.textContent = rescue ?
        'You opened the gates. The families carried the order out on the last train.' :
        'You took the seal. The city heard Ma read her order. Chow is still at the gates.';
    }
    card.querySelector('ul')!.innerHTML = seen.filter(([quest]) => g.log.isDone(quest)).map(([, what], i) => `<li style="animation-delay:${(0.6 + i * (g.chapter ? .072 : .45)).toFixed(2)}s">${what}</li>`).join('');
    card.querySelector('.how-far')!.textContent = `Level ${p.level}, ${p.coins} coins, ${g.log.save.done.length} quests done. Thank you for playing. You can stay as long as you like.`;
    if (g.chapter) {
      card.querySelector('.how-far')!.textContent = `Level ${p.level} · ${g.log.save.done.length} quests complete · ${p.coins} coins` +
        (this.returnToCity ? ' · Practice replay. Your original save is unchanged.' : '');
    }
    replay.hidden = !this.replay;
    replay.onclick = this.replay;
    if (this.returnToCity) walk.textContent = 'Return to your saved city';
    card.classList.add('on');
    document.body.classList.add('ended');
    this.paused = this.input.blocked = true;
    document.exitPointerLock?.();
    if (g.chapter) walk.focus({preventScroll:true});
    walk.onclick = this.returnToCity ?? (() => { card.classList.remove('on'); document.body.classList.remove('ended'); this.paused = this.input.blocked = false; });
    again.style.display = this.again ? '' : 'none';
    // (asked twice: it cannot be taken back)
    let sure = false;
    again.onclick = () => { if (sure) this.again?.(); sure = true; again.textContent = 'Yes, forget this game'; };
  }
  /** the big words, one at a time: a level, a quest done */
  private readonly banners: { html: string; left: number; seen: number }[] = [];
  banner(title: string, under: string, secs = 3.2): void { this.banners.push({ html: `<b>${title}</b>${under}`, left: secs, seen: 0 }); }
  /** something better than what is on: offered when the fight is over, for a thumb to put on at once (a mouse has the bag's key) */
  found(i: Item): void { this.better = i; this.offered = 0; }
  private better: Item | null = null;
  private offered = 0;
  private offer(dt: number, free: boolean, touch: boolean): void {
    const { g, better: i } = this, { gear } = g.save, level = g.progress.save.level;
    // (sold, worn or outdone meanwhile)
    if (i && (this.offered > OFFER || !gear.bag.includes(i) || better(i, gear, level) <= 0)) this.better = null;
    const on = !!this.better && free && !g.fight.fighting && !this.paused;
    if (on) this.offered += dt;
    const html = on ? `${picture(pictureOf(i!))}<span><b>${titleOf(i!)}</b>${effect(i!, level)} ${against(i!, gear, level)}</span><em>${touch ? 'Wear' : `<kbd>${keyName(settings.keys.bag)}</kbd>`}</em>` : '';
    if (this.last.find === html) return;
    this.last.find = html; this.find.innerHTML = html;
    if (on) this.find.style.setProperty('--grade', GRADES[i!.grade].colour);
  }
  /** won: seen for a moment beside the health */
  coin(): void { this.coinsTill = this.g.time + 3; }
  private coinsTill = 0;
  private was = false;
  /** the full screens, at the one it was last on: from the button, the key, or because the mouse or the page is gone */
  pause(on: boolean): void {
    if (this.root.querySelector('.end.on')) return;
    if (!on) { closeScreen(); return; }
    // (the pause may come anywhere; a map or a bag not in the middle of a talk)
    this.anywhere = true;
    openScreen();
    this.anywhere = false;
  }
  private anywhere = false;
  /** only when it changed */
  private set(k: keyof GameHud['el'], html: string): boolean {
    if (this.last[k] === html) return false;
    this.last[k] = html; this.el[k].innerHTML = html;
    return true;
  }

  draw(dt = 0): void {
    const { g, el } = this, f = g.fight.fighter, touch = document.body.classList.contains('touch'), box = g.box;
    this.coins.classList.toggle('on', g.time < this.coinsTill && !g.shop);
    const coins = `${g.progress.save.coins}`;
    if (this.last.coins !== coins) { this.last.coins = coins; this.coins.innerHTML = `${picture('coins')}${coins}`; this.coins.setAttribute('aria-label', `${coins} coins`); }

    const t = g.log.tracked(), pin = g.directions.guiding, to = g.directions.target(), way = to && to.left > 4 ? this.far(to) : '';
    const pausedPin = g.directions.pinReason;
    const selectedJob = !pin && !pausedPin && g.directions.work;
    const objective = g.directions.words;
    if (objective && this.last.step !== objective) { this.last.step = objective; el.goal.classList.remove('new'); void el.goal.offsetWidth; el.goal.classList.add('new'); }
    const eta = g.trainIn;
    const train = eta === null ? '' : eta > 0 ? `Train in ${Math.ceil(eta)} s` : 'The train is in';
    const goal = t?.step.goal, foes = goal?.do === 'fight' && g.fight.fighting ? g.fight.dens.of(goal.den).filter((x) => x.alive).length : 0;
    const under = foes ? `${foes} left` : g.astray ? `This train goes the other way. Stay on: it turns round at ${g.stopName}` : g.missed ? `You rode past ${g.missed}. Stay on: the train comes back` : g.stopName ? `${g.atStop ? 'This is' : 'Next stop:'} ${g.stopName}` : train || way || t?.quest.name;
    const job = g.chapter?.contracts.current, race = g.chapter?.laundry.race;
    const fault = g.chapter?.blackout.state;
    const power = !race?.next && fault?.text && fault.phase !== 'idle' ? fault : null;
    const station = g.chapter?.station, dispatch = station?.dispatch, jam = station?.jam;
    const request = station?.objective, trainJob = jam || dispatch || station?.passenger && !station.phase || station?.phase === 'relay';
    const trolley = g.chapter?.trolley, fire = g.chapter?.stepsFire, rings = trolley?.state.trial;
    const trip = trolley?.objective, alarm = !trip && fire?.objective;
    const battery = g.chapter?.battery, reserve = !trip && !alarm && battery?.objective;
    const surge = g.chapter?.surge, relief = !trip && !alarm && !reserve && surge?.objective;
    const pump = g.chapter?.fishPump, fish = !trip && !alarm && !reserve && !relief && pump?.objective;
    const surgical = g.chapter?.surgery.objective, lap = g.chapter?.kite.lap ?? g.chapter?.archive.lap ?? g.chapter?.vents.lap;
    const local = !power && !race?.next ? trip || lap || alarm || reserve || relief || fish || surgical || (trainJob && request) || null : null;
    const work = race?.checkpoint ?? power?.target ?? local?.at ?? (selectedJob || pin ? null : job?.at);
    let extra = '';
    const raid = g.log.step('the-engineer')?.goal.do === 'activity' && g.chapter?.defense.state;
    if (raid && (raid.phase === 'fighting' || raid.phase === 'warning') && !g.framed) {
      const s = raid, lanes = s.incoming.map(i => i.lane).join(' + ');
      const warning = s.interrupted ? 'Cable hit' : lanes ? 'From the ' + lanes : 'Wave ' + s.wave + '/3';
      extra = `<small class="errand"><strong>${warning}</strong> Copy ${Math.round(s.copy * 100)}% · Reader ${Math.ceil(s.integrity * 100)}%</small>`;
    } else if (power && (!power.target || power.phase === 'defend')) {
      const risk = Math.round(100 * Math.max(...power.danger, 0));
      extra = `<small class="errand"><strong>${Math.ceil(power.seconds)} s</strong> ${power.text}${risk > 0 ? ' · Danger ' + risk + '%' : ''}</small>`;
    } else if (work && (trip || surgical || fish || !g.fight.fighting) && !g.box && !g.framed) {
      const me = g.hero.pos, dx = work.x - me.x, dz = work.z - me.z, dy = Math.round(work.y - me.y);
      const m = Math.round(Math.hypot(dx, dz, dy));
      // Convert the world vector to the camera's horizontal right and forward axes.
      const v = this.camera.matrixWorld.elements, heading = m <= 2 ? 0 :
        Math.round(Math.atan2(dx * v[0] + dz * v[2], -dx * v[8] - dz * v[10]) * 180 / Math.PI / 5) * 5;
      const tag = race?.next ? race.status === 'practice' ? 'Practice' : Math.max(0, LAUNDRY_LIMIT - race.time).toFixed(1) + ' s' : power ? Math.ceil(power.seconds) + ' s' : trip && trolley
        ? rings ? rings.mode === 'practice' ? 'Practice' : rings.remaining.toFixed(1) + ' s' : trolley.state.brake ? 'Braking' : (trolley.state.speed * 3.6).toFixed(0) + ' km/h'
        : lap ? lap.mode === 'practice' ? 'Practice' : Math.ceil(lap.remaining) + ' s'
        : alarm && fire ? Math.ceil(fire.state.seconds) + ' s' : reserve && battery ? Math.ceil(battery.state.seconds) + ' s'
        : relief && surge ? Math.ceil(surge.state.seconds) + ' s'
        : fish && pump ? 'Air ' + Math.ceil(pump.state.oxygen*100) + '%' : local && (jam || dispatch) ? dispatch?.mode === 'practice' && !jam ? 'Practice' : Math.ceil((jam ?? dispatch)!.seconds) + ' s' : m + ' m';
      const level = Math.abs(dy) > 2 ? (dy < 0 ? ' ↓' : ' ↑') : '';
      extra = `<small class="errand"><i style="transform:rotate(${heading}deg)">↑</i><strong>${tag}${level}</strong> ${race?.next ?? power?.text ?? local?.text ?? job!.text}</small>`;
    }
    const visiting = g.chapter ? '<b>Dragon Gate · Free roam</b><span>Find work on a district board</span>' :
      '<b>The next street is being built</b><span>Walk where you like</span>';
    if (pausedPin && !extra && !g.framed) extra = `<small class="errand">${pausedPin}</small>`;
    this.el.goal.classList.toggle('pinned',!!pin || !!selectedJob);
    const jobHint = selectedJob && (g.directions.workReason || [leftOnJob(g,selectedJob), way || 'Nearby'].filter(Boolean).join(' · '));
    this.set('goal', pin ? `<b>${pin.site.name}</b><span>Pinned · ${way || 'Nearby'}</span>${extra}` :
      selectedJob ? `<b>${selectedJob.text}</b><span>Job · ${jobHint}</span>${extra}` : t ? `<b>${g.words}</b><span>${under}</span>${extra}` : extra || (g.over ? visiting : ''));
    this.mark(to);
    const lens = this.camera.matrixWorld.elements;
    this.mini.draw(Math.atan2(-lens[8], -lens[10]));

    document.body.classList.toggle('framed', g.framed);
    const { was } = this, open = this.counter.draw(touch);
    // (a mouse is for the counter while it is open, and for looking round again after it)
    if (open !== was) { this.was = open; if (this.input.device === 'desktop' && !touch) { if (open) document.exitPointerLock?.(); else if (!this.paused) this.input.lock(); } }
    this.desk.draw();
    const big = this.banners[0];
    // (a note to read goes first: one thing at a time)
    const free = !box && !g.shop && !g.framed && !g.note;
    // (what was read and then had to make way has been said: it does not come back and say it again)
    if (g.chapter) {
      if (g.time >= this.radioAt) {
        this.radioAt = g.time + .35;
        const count = unreadCount(g);
        if (this.radio.dataset.unread !== String(count)) {
          this.radio.dataset.unread = String(count);
          this.radio.lastElementChild!.textContent = String(count);
          this.radio.title = count === 1 ? 'Radio · 1 new call' : `Radio · ${count} new calls`;
          this.radio.setAttribute('aria-label',this.radio.title);
        }
      }
      const visible = free && !big && !g.fight.fighting && !f.down && g.time > 7 && Number(this.radio.dataset.unread) > 0;
      if (this.radio.hidden === visible) this.radio.hidden = !visible;
    }
    if (big && free) big.seen += dt;
    if (big && ((free && (big.left -= dt) <= 0) || (!free && big.seen > READ))) this.banners.shift();
    this.offer(dt, free && !big, touch);
    this.set('banner', this.banners[0] && free ? this.banners[0].html : '');

    if (this.finished && !this.banners.length && !box && !g.saying && !g.fight.fighting) { if (g.log.live().some((l) => l.quest.main)) this.finished = false; else this.end(); }
    document.body.classList.toggle('talking', !!box);
    document.body.classList.toggle('fighting', g.fight.fighting && !box);
    el.talk.classList.toggle('on', !!box);
    if (box) {
      const go = touch ? 'tap' : `${keyName(settings.keys.interact)} or ${keyName(settings.keys.jump)}`;
      if (box.now && !box.choices) this.set('said', `<b>${box.now.name}</b>${box.now.text}<small>${go}</small>`);
      const list = box.choices ?? [];
      el.talk.classList.toggle('two', list.length === 2);
      if (this.set('picks', list.map((c, i) => `<button data-i="${i}">${words(c.say).text}</button>`).join(''))) {
        el.picks.querySelectorAll('button').forEach((b, i) => b.addEventListener('click', () => g.choose(i)));
      }
      el.picks.querySelectorAll('button').forEach((b, i) => b.classList.toggle('on', i === box.pick && !touch));
    } else this.set('picks', '');
    // (one thing at a time: what is won or must be known goes before how to play)
    const say = g.saying ?? this.overheard(), hint = this.paused || g.framed || big || g.note || f.down || say || g.prompt ? null : this.hints.now;
    this.hints.present(hint);
    el.bark.classList.toggle('street', !g.saying);
    this.set('bark', say ? `<b>${say.name}</b>${say.text}` : '');
    this.set('hint', hint ? told(touch ? hint.touch : hint.keys, g) : '');
    const p = g.prompt;
    this.set('press', p ? `${touch ? '' : `<kbd>${keyName(settings.keys.interact)}</kbd>`}${p.hold ? 'Hold: ' : ''}${p.text}<i></i>` : '');
    const held = el.press.querySelector('i');
    if (held) held.style.width = `${100 * (p?.held ?? 0)}%`;
    this.set('note', f.down ? 'Down. You will get up again' : g.note ?? '');
  }

  /** what is written in the upper half of the screen, in pixels: the mark is never under it */
  private written: { l: number; r: number; b: number }[] = [];
  private measure(w: number, h: number): void {
    const say = document.querySelector('#arena .say'), all = `${this.last.banner}|${this.last.note}|${this.last.hint}|${this.last.bark}|${say?.textContent}|${this.g.fight.fighting}|${settings.left}|${settings.captions}|${w}|${h}`;
    if (all === this.last.words) return;
    this.last.words = all;
    const lines = [...this.root.querySelector('.words')!.children, ...(say?.textContent && this.g.fight.fighting ? [say] : [])];
    this.written = lines.map((e) => e.getBoundingClientRect()).filter((r) => r.height && r.top < h / 2).map((r) => ({ l: r.left, r: r.right, b: r.bottom }));
  }
  /** on the thing, or on the edge of the screen it is past; clear of the facts and of the thumbs */
  private mark(to: ReturnType<Game['target']>): void {
    const m = this.el.mark, w = innerWidth, h = innerHeight, tall = w < h;
    // Far directions remain on the minimap. Leave the combat lane free of
    // diamonds while a nearby opponent, swing or counter has priority.
    const fight = this.g.fight;
    const engaged = fight.fighting && (fight.director.tells.length > 0 || fight.fighter.counter > 0 ||
      fight.foes.some(f => f.awake && f.open && Math.hypot(f.pos.x - fight.hero.pos.x, f.pos.y - fight.hero.pos.y, f.pos.z - fight.hero.pos.z) < 12));
    if (!to || this.paused || this.g.riding || engaged || to.dist < 2.5 || (fight.fighting && to.dist < 25)) { m.style.display = 'none'; return; }
    const lift = !this.g.directions.guiding && !this.g.directions.work && this.g.log.tracked()?.step.goal.do === 'hook' ? 0 : to.go === to.at ? 2.4 : 1.4, v = this.v.set(to.go.x, to.go.y + lift, to.go.z).applyMatrix4(this.camera.matrixWorldInverse), back = v.z > -0.1;
    v.applyMatrix4(this.camera.projectionMatrix);
    let x = back ? (v.x > 0 ? -2 : 2) : v.x, y = back ? 0 : v.y;
    this.measure(w, h);
    // (half the mark's number is 30 px wide, and the mark itself 20 high)
    const px = ((Math.max(-0.86, Math.min(0.86, x)) + 1) / 2) * w, under = Math.max(0, ...this.written.filter((o) => px > o.l - 34 && px < o.r + 34).map((o) => o.b + 26));
    const top = Math.min(tall ? 0.56 : 0.44, 1 - (2 * under) / h), foot = tall ? -0.16 : document.body.classList.contains('touch') && (x > 0) !== settings.left && Math.abs(x) > 0.5 ? top - 0.02 : -0.5, side = 0.86, off = back || Math.abs(x) > side || y > top || y < foot;
    const aim = Math.atan2(-(y - (top + foot) / 2) * h, x * w);
    x = Math.max(-side, Math.min(side, x)); y = Math.max(foot, Math.min(top, y));
    m.style.display = '';
    m.style.transform = `translate(${(((x + 1) / 2) * w).toFixed(1)}px, ${(((1 - y) / 2) * h).toFixed(1)}px)`;
    m.classList.toggle('side', off);
    m.style.setProperty('--turn', `${(aim + (3 * Math.PI) / 4).toFixed(2)}rad`);
    this.set('markText', off ? '' : `${Math.round(Math.max(to.left, 1))} m`);
  }
}
