// The game's words on the screen, plain for now: how you are, what you are doing and which way it is, one thing to
// press, what people say. The facts are at the top and the talk over the thumbs. The fight's own signs (numbers,
// arrows, the sights) are combat/hud.ts.
import * as THREE from 'three/webgpu';
import type { Input } from '../core/input';
import { keyName } from '../core/keys';
import { M } from '../metrics';
import { TOP_LEVEL } from './progress';
import { words } from '../quests/words';
import { FlatNav } from '../ground/flat-nav';
import type { Game } from './game';
import type { Hints } from './hints';
import { WARES } from './shop';
import { arrows } from '../ui/menu';
import { mapScreen, type Ahead } from '../ui/map';
import { MiniMap } from '../ui/mini';
import { addScreen, screensOver } from '../ui/screen';
import { onSettings, openSettings, settings } from '../ui/settings';
import '../ui/skin.css';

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
  private readonly el: Record<'hp' | 'hpFill' | 'st' | 'stFill' | 'lv' | 'goal' | 'mark' | 'markText' | 'hint' | 'bark' | 'press' | 'note' | 'talk' | 'said' | 'picks' | 'sheet' | 'test' | 'banner' | 'shop' | 'purse' | 'wares', HTMLElement>;
  private readonly coins: HTMLElement;
  private last: Record<string, string> = {};
  private readonly v = new THREE.Vector3();
  paused = false;
  /** throws the kept game away and begins again; none in a test */
  again: (() => void) | null = null;

  constructor(private readonly g: Game, private readonly hints: Hints, private readonly camera: THREE.PerspectiveCamera, private readonly input: Input, test = '') {
    this.root.id = 'game';
    this.root.innerHTML = `<div class="mark"><i></i><span></span></div>
      <div class="top"><div class="you"><span class="lv"></span><div><div class="hp"><i></i></div><div class="st"><i></i></div></div><span class="coins"></span></div><div class="goal"></div></div>
      <div class="test"></div>
      <div class="low"><div class="words"><div class="banner"></div><div class="note"></div><div class="hint"></div><div class="bark"></div></div><button class="press"></button></div>
      <div class="talk"><div class="said"></div><div class="picks"></div></div>
      <div class="shop"><header><b></b><span></span></header><div class="wares"></div><button class="go"></button></div>
      <div class="end" role="dialog" aria-label="The end, for now"><div><h2>The lift hangs</h2><ul></ul><p class="next">Next: a hand winch, under the opera in Pear Garden.</p><p class="how-far"></p><button data-do="walk" class="main">Go on walking</button><button data-do="again">Start again</button></div></div>
      <button class="menu" aria-label="Pause">II</button>
      <div class="sheet"><div style="font-size:22px">Paused</div><div class="how"></div><div class="list"></div><button data-do="back">Go on</button><button data-do="settings">Settings</button><button data-do="out">Get me out of here</button><button data-do="again"></button><div class="why" style="font-weight:500"></div></div>`;
    document.body.append(this.root);
    const $ = (s: string): HTMLElement => this.root.querySelector<HTMLElement>(s)!;
    this.el = { hp: $('.hp'), hpFill: $('.hp i'), st: $('.st'), stFill: $('.st i'), lv: $('.lv'), goal: $('.goal'), mark: $('.mark'), markText: $('.mark span'), hint: $('.hint'), bark: $('.bark'), press: $('.press'), note: $('.note'), talk: $('.talk'), said: $('.said'), picks: $('.picks'), sheet: $('.sheet'), test: $('.test'), banner: $('.banner'), shop: $('.shop'), purse: $('.shop header'), wares: $('.wares') };
    $('.shop .go').addEventListener('click', () => g.leave());
    this.coins = $('.coins');
    this.el.test.textContent = test;
    // the one thing to press: held down as long as the finger is on it
    const press = (down: boolean) => (e: Event) => { e.preventDefault(); this.input.set('interact', down); };
    this.el.press.addEventListener('pointerdown', press(true));
    for (const ev of ['pointerup', 'pointercancel', 'pointerleave'] as const) this.el.press.addEventListener(ev, press(false));
    this.el.said.addEventListener('click', () => g.press());
    $('.menu').addEventListener('click', (e) => { (e.currentTarget as HTMLElement).blur(); this.pause(!this.paused); });
    this.el.sheet.addEventListener('click', (e) => {
      const what = (e.target as HTMLElement).dataset.do, follow = (e.target as HTMLElement).closest<HTMLElement>('[data-quest]')?.dataset.quest;
      if (follow) { g.log.track(follow); this.pause(false); return; }
      if (what === 'back') { this.pause(false); if (this.input.device === 'desktop' && !document.body.classList.contains('touch')) this.input.lock(); }
      if (what === 'settings') openSettings();
      // (asked twice: it cannot be taken back)
      if (what === 'again') { if (this.sure) this.again?.(); else this.ask(true); } else this.ask(false);
      if (what === 'out') { if (g.getOut()) this.pause(false); else $('.why').textContent = 'Not in the middle of a fight. Wait a few seconds.'; }
    });
    this.screens();
    onSettings((s) => { this.root.style.setProperty('--words', s.captions === 'large' ? '1.35' : '1'); this.root.classList.toggle('mute', s.captions === 'off'); document.body.classList.toggle('no-mini', !s.mini); });
    addEventListener('keydown', (e) => {
      if (!document.body.classList.contains('playing')) return;
      const menu = this.paused ? this.root.querySelector<HTMLElement>('.sheet.on, .end.on') : null;
      if (menu) arrows(menu, e);
      if (e.repeat) return;
      // (Escape lets go of the mouse first, and that pauses: the same press is not to go on again)
      if (e.code === settings.keys.pause || (e.code === 'Escape' && performance.now() - this.freed > 300)) this.pause(!this.paused);
      const ware = g.shop?.wares[Number(e.code.replace('Digit', '')) - 1];
      if (ware && !this.paused) g.buy(ware);
    });
    // the mouse is let go, or the page is gone from the screen: the game waits
    document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && !this.paused && this.playing) { this.freed = performance.now(); this.pause(true); } });
    document.addEventListener('visibilitychange', () => { if (document.hidden && !this.paused && this.playing) this.pause(true); });
  }
  // ---- the full screens (ui/screen.ts): when they may come, and how the game waits behind them
  private mini!: MiniMap;
  private screens(): void {
    const { g } = this, ahead: Ahead = {
      me: () => ({ at: [g.hero.pos.x, g.hero.pos.y, g.hero.pos.z], look: g.hero.facing }),
      route: () => g.route(),
      words: () => { const to = g.target(), what = g.words; return what ? { what, far: to ? this.far(to) : '' } : null; },
      up: () => g.target()?.up ?? 0,
      floors: () => (g.nav instanceof FlatNav ? g.nav.d : null),
    };
    this.mini = new MiniMap(this.root, ahead);
    addScreen(mapScreen(ahead));
    screensOver({
      may: () => this.playing && !this.g.box && !this.g.shop && !this.g.framed && !document.body.classList.contains('ended'),
      hold: (on) => {
        if (this.el.sheet.classList.contains('on')) this.pause(false);
        this.paused = this.input.blocked = on;
        this.input.letGo();
        if (on) document.exitPointerLock?.(); else if (this.input.device === 'desktop' && !document.body.classList.contains('touch')) this.input.lock();
      },
    });
  }
  private far(to: NonNullable<ReturnType<Game['target']>>): string { return `${Math.round(to.left)} m${Math.abs(to.up) > 3 ? `, ${Math.abs(Math.round(to.up))} m ${to.up > 0 ? 'up' : 'down'}` : ''}`; }
  private freed = -Infinity;
  private get playing(): boolean { return document.body.classList.contains('playing'); }
  /** the last quest there is has ended: said once, when its own words are over */
  finished = false;
  private end(): void {
    const { g } = this, card = this.root.querySelector<HTMLElement>('.end')!, [walk, again] = card.querySelectorAll('button'), p = g.progress.save;
    this.finished = false;
    // what they saw on the way: each thing by itself, as they saw it. What it comes to, nobody says
    card.querySelector('ul')!.innerHTML = SEEN.filter(([quest]) => g.log.isDone(quest)).map(([, what], i) => `<li style="animation-delay:${(0.6 + i * 0.45).toFixed(2)}s">${what}</li>`).join('');
    card.querySelector('.how-far')!.textContent = `Level ${p.level}, ${p.coins} coins, ${g.log.save.done.length} quests done. Thank you for playing. You can stay as long as you like.`;
    card.classList.add('on');
    document.body.classList.add('ended');
    this.paused = this.input.blocked = true;
    document.exitPointerLock?.();
    walk.onclick = () => { card.classList.remove('on'); document.body.classList.remove('ended'); this.paused = this.input.blocked = false; };
    again.style.display = this.again ? '' : 'none';
    // (asked twice: it cannot be taken back)
    let sure = false;
    again.onclick = () => { if (sure) this.again?.(); sure = true; again.textContent = 'Yes, forget this game'; };
  }
  private sure = false;
  private ask(sure: boolean): void {
    const b = this.el.sheet.querySelector<HTMLElement>('[data-do=again]')!;
    this.sure = sure;
    b.textContent = sure ? 'Yes, forget this game' : 'Start again from the beginning';
    b.style.display = this.again ? '' : 'none';
    this.root.querySelector('.why')!.textContent = sure ? 'This forgets your level, coins and quests.' : '';
  }
  /** the big words, one at a time: a level, a quest done */
  private readonly banners: { html: string; left: number; seen: number }[] = [];
  banner(title: string, under: string, secs = 3.2): void { this.banners.push({ html: `<b>${title}</b>${under}`, left: secs, seen: 0 }); }
  /** won: seen for a moment beside the health */
  coin(): void { this.coinsTill = this.g.time + 3; }
  private coinsTill = 0;
  /** what the pause shows: how far they are, and every quest that is on, to follow one */
  private facts(): void {
    const { log, progress } = this.g, p = progress.save, first = log.tracked()?.quest.id, on = log.live().filter((l) => l.begun);
    this.root.querySelector('.how')!.innerHTML = `Level ${p.level}, ${p.coins} coin${p.coins === 1 ? '' : 's'}${p.level < TOP_LEVEL ? `<i><b style="width:${Math.round(100 * progress.share)}%"></b></i>` : ''}`;
    this.root.querySelector('.list')!.innerHTML = on.length > 1 ? on.map((l) => `<button data-quest="${l.quest.id}" class="${l.quest.id === first ? 'on' : ''}">${l.quest.name}<small>${l.step.text}</small></button>`).join('') : '';
  }
  pause(on: boolean): void {
    if (this.root.querySelector('.end.on')) return;
    this.ask(false);
    if (on) this.facts();
    this.paused = on; this.input.blocked = on;
    this.el.sheet.classList.toggle('on', on);
    this.root.querySelector('.why')!.textContent = '';
    this.input.letGo();
    if (on) document.exitPointerLock?.(); else (document.activeElement as HTMLElement | null)?.blur();
    // (for the keys: the first thing in it. A thumb needs no ring round a button)
    if (on && !document.body.classList.contains('touch')) this.el.sheet.querySelector<HTMLElement>('[data-do=back]')!.focus({ preventScroll: true });
  }
  /** only when it changed */
  private set(k: keyof GameHud['el'], html: string): boolean {
    if (this.last[k] === html) return false;
    this.last[k] = html; this.el[k].innerHTML = html;
    return true;
  }

  /** the counter: what each thing does now and would do, and what it costs. Keys 1 to 3 buy, E leaves */
  private counter(touch: boolean): void {
    const { g, el } = this, { shop } = g, p = g.progress.save;
    document.body.classList.toggle('away', !!shop);
    el.shop.classList.toggle('on', !!shop);
    if (!shop) return;
    this.set('purse', `<b>${shop.name}</b><span>${p.coins} coins</span>`);
    if (this.set('wares', shop.wares.map((id, i) => {
      const w = WARES[id], price = w.price(p);
      return `<button data-i="${i}" ${price === null || price > p.coins ? 'disabled' : ''}><span>${touch ? '' : `${i + 1}. `}${w.name}</span><small>${w.what}</small><em>${price === null ? `${w.now(p)}. No more of it` : `${w.now(p)}, then ${w.then(p)}`}</em><span class="cost">${price === null ? '' : `${price} coins`}</span></button>`;
    }).join(''))) el.wares.querySelectorAll('button').forEach((b, i) => b.addEventListener('click', () => g.buy(shop.wares[i])));
    const go = el.shop.querySelector('.go')!, word = touch ? 'Done' : `Done (${keyName(settings.keys.interact)})`;
    if (go.textContent !== word) go.textContent = word;
  }

  draw(dt = 0): void {
    const { g, el } = this, f = g.fight.fighter, touch = document.body.classList.contains('touch'), box = g.box;
    this.set('lv', `Level ${f.level}`);
    el.hpFill.style.width = `${(100 * f.hp) / f.maxHp}%`;
    el.hp.classList.toggle('weak', f.hp < f.maxHp * 0.3);
    const breath = g.fight.hero.stamina / M.staminaMax;
    el.stFill.style.width = `${100 * breath}%`; el.st.style.opacity = breath < 0.99 ? '1' : '0';

    this.coins.classList.toggle('on', g.time < this.coinsTill || !!g.shop);
    const coins = `${g.progress.save.coins} coins`;
    if (this.coins.textContent !== coins) this.coins.textContent = coins;

    const t = g.log.tracked(), to = g.target(), way = to && to.left > 4 ? this.far(to) : '';
    if (t && this.last.step !== g.words) { this.last.step = g.words!; el.goal.classList.remove('new'); void el.goal.offsetWidth; el.goal.classList.add('new'); }
    const train = g.trainIn === null ? '' : g.trainIn > 1 ? `Train in ${Math.ceil(g.trainIn)} s` : 'The train is in';
    const goal = t?.step.goal, foes = goal?.do === 'fight' && g.fight.fighting ? g.fight.dens.of(goal.den).filter((x) => x.alive).length : 0;
    const under = foes ? `${foes} left` : g.astray ? `This train goes the other way. Stay on: it turns round at ${g.stopName}` : g.missed ? `You rode past ${g.missed}. Stay on: the train comes back` : g.stopName ? `${g.atStop ? 'This is' : 'Next stop:'} ${g.stopName}` : train || way || t?.quest.name;
    this.set('goal', t ? `<b>${g.words}</b><span>${under}</span>` : g.over ? '<b>The next street is being built</b><span>Walk where you like</span>' : '');
    this.mark(to);
    const lens = this.camera.matrixWorld.elements;
    this.mini.draw(Math.atan2(-lens[8], -lens[10]));

    document.body.classList.toggle('framed', g.framed);
    this.counter(touch);
    const big = this.banners[0];
    // (a note to read goes first: one thing at a time)
    const free = !box && !g.shop && !g.framed && !g.note;
    // (what was read and then had to make way has been said: it does not come back and say it again)
    if (big && free) big.seen += dt;
    if (big && ((free && (big.left -= dt) <= 0) || (!free && big.seen > READ))) this.banners.shift();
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
    const say = g.saying ?? this.overheard(), hint = this.paused || big || g.note || f.down ? null : this.hints.now;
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
    if (!to || this.paused || this.g.riding || to.dist < 2.5 || (this.g.fight.fighting && to.dist < 25)) { m.style.display = 'none'; return; }
    const lift = this.g.log.tracked()?.step.goal.do === 'hook' ? 0 : to.go === to.at ? 2.4 : 1.4, v = this.v.set(to.go.x, to.go.y + lift, to.go.z).applyMatrix4(this.camera.matrixWorldInverse), back = v.z > -0.1;
    v.applyMatrix4(this.camera.projectionMatrix);
    let x = back ? (v.x > 0 ? -2 : 2) : v.x, y = back ? 0 : v.y;
    this.measure(w, h);
    // (half the mark's number is 30 px wide, and the mark itself 20 high)
    const px = ((Math.max(-0.86, Math.min(0.86, x)) + 1) / 2) * w, under = Math.max(0, ...this.written.filter((o) => px > o.l - 34 && px < o.r + 34).map((o) => o.b + 26));
    const top = Math.min(tall ? 0.56 : 0.44, 1 - (2 * under) / h), foot = tall ? -0.16 : -0.5, side = 0.86, off = back || Math.abs(x) > side || y > top || y < foot;
    const aim = Math.atan2(-(y - (top + foot) / 2) * h, x * w);
    x = Math.max(-side, Math.min(side, x)); y = Math.max(foot, Math.min(top, y));
    m.style.display = '';
    m.style.transform = `translate(${(((x + 1) / 2) * w).toFixed(1)}px, ${(((1 - y) / 2) * h).toFixed(1)}px)`;
    m.classList.toggle('side', off);
    m.style.setProperty('--turn', `${(aim + (3 * Math.PI) / 4).toFixed(2)}rad`);
    this.set('markText', off ? '' : `${Math.round(Math.max(to.left, 1))} m`);
  }
}
