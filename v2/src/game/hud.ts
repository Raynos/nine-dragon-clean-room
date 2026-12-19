// The game's words on the screen, plain for now: how you are, what you are doing and which way it is, one thing to
// press, what people say. The facts are at the top and the talk over the thumbs. The fight's own signs (numbers,
// arrows, the sights) are combat/hud.ts.
import * as THREE from 'three/webgpu';
import type { Input } from '../core/input';
import { M } from '../metrics';
import { TOP_LEVEL } from './progress';
import { words } from '../quests/words';
import type { Game } from './game';
import type { Hints } from './hints';
import { WARES } from './shop';
import { onSettings, openSettings } from '../ui/settings';
import '../ui/skin.css';

/** what each quest of the story left them with, for the card at the end */
const SEEN: readonly (readonly [quest: string, what: string])[] = [
  ['doors-that-stick', 'A train door that will not shut'], ['every-lantern-leans', 'Lanterns that all hang off true'], ['the-nineteenth-step', 'Eighteen steps, and a nineteenth'],
  ['weighing-the-kitchen', 'Numbers in chalk, the last on a child’s bed'], ['rats-go-up', 'Rats, every one of them going up'], ['everyone-looks-up', 'A line that points down the Throat'],
];

export class GameHud {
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
      <div class="test"></div><div class="note"></div>
      <div class="low"><div class="hint"></div><div class="bark"></div><button class="press"></button></div>
      <div class="talk"><div class="said"></div><div class="picks"></div></div>
      <div class="shop"><header><b></b><span></span></header><div class="wares"></div><button class="go"></button></div>
      <div class="banner"></div>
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
      if (what === 'back') this.pause(false);
      if (what === 'settings') openSettings();
      // (asked twice: it cannot be taken back)
      if (what === 'again') { if (this.sure) this.again?.(); else this.ask(true); } else this.ask(false);
      if (what === 'out') { if (g.getOut()) this.pause(false); else $('.why').textContent = 'Not in the middle of a fight. Wait a few seconds.'; }
    });
    onSettings((s) => this.root.style.setProperty('--words', String(s.words)));
    addEventListener('keydown', (e) => {
      if (e.repeat || !document.body.classList.contains('playing')) return;
      if (e.code === 'KeyP') this.pause(!this.paused);
      const ware = g.shop?.wares[Number(e.code.replace('Digit', '')) - 1];
      if (ware && !this.paused) g.buy(ware);
    });
  }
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
    const b = this.root.querySelector<HTMLElement>('[data-do=again]')!;
    this.sure = sure;
    b.textContent = sure ? 'Yes, forget this game' : 'Start again from the beginning';
    b.style.display = this.again ? '' : 'none';
    this.root.querySelector('.why')!.textContent = sure ? 'This forgets your level, coins and quests.' : '';
  }
  /** the big words, one at a time: a level, a quest done */
  private readonly banners: { html: string; left: number }[] = [];
  banner(title: string, under: string, secs = 3.2): void { this.banners.push({ html: `<b>${title}</b>${under}`, left: secs }); }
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
    if (on) document.exitPointerLock?.();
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
    const go = el.shop.querySelector('.go')!, word = touch ? 'Done' : 'Done (E)';
    if (go.textContent !== word) go.textContent = word;
  }

  draw(dt = 0): void {
    const { g, el } = this, f = g.fight.fighter, touch = document.body.classList.contains('touch'), box = g.box;
    this.set('lv', `Level ${f.level}`);
    el.hpFill.style.width = `${(100 * f.hp) / f.maxHp}%`;
    el.hp.classList.toggle('low', f.hp < f.maxHp * 0.3);
    const breath = g.fight.hero.stamina / M.staminaMax;
    el.stFill.style.width = `${100 * breath}%`; el.st.style.opacity = breath < 0.99 ? '1' : '0';

    this.coins.classList.toggle('on', g.time < this.coinsTill || !!g.shop);
    const coins = `${g.progress.save.coins} coins`;
    if (this.coins.textContent !== coins) this.coins.textContent = coins;

    const t = g.log.tracked(), to = g.target(), way = to && to.left > 4 ? `${Math.round(to.left)} m${Math.abs(to.up) > 3 ? `, ${Math.abs(Math.round(to.up))} m ${to.up > 0 ? 'up' : 'down'}` : ''}` : '';
    if (t && this.last.step !== g.words) { this.last.step = g.words!; el.goal.classList.remove('new'); void el.goal.offsetWidth; el.goal.classList.add('new'); }
    const train = g.trainIn === null ? '' : g.trainIn > 1 ? `Train in ${Math.ceil(g.trainIn)} s` : 'The train is in';
    const goal = t?.step.goal, foes = goal?.do === 'fight' && g.fight.fighting ? g.fight.dens.of(goal.den).filter((x) => x.alive).length : 0;
    const under = foes ? `${foes} left` : g.astray ? `This train goes the other way. Stay on: it turns round at ${g.stopName}` : g.stopName ? `${g.atStop ? 'This is' : 'Next stop:'} ${g.stopName}` : train || way || t?.quest.name;
    this.set('goal', t ? `<b>${g.words}</b><span>${under}</span>` : g.over ? '<b>The next street is being built</b><span>Walk where you like</span>' : '');
    this.mark(to);

    document.body.classList.toggle('framed', g.framed);
    this.counter(touch);
    const big = this.banners[0];
    // (a note to read goes first: one thing at a time)
    const free = !box && !g.shop && !g.framed && !g.note;
    if (big && free && (big.left -= dt) <= 0) this.banners.shift();
    this.set('banner', this.banners[0] && free ? this.banners[0].html : '');

    if (this.finished && !this.banners.length && !box && !g.saying && !g.fight.fighting) { if (g.log.live().some((l) => l.quest.main)) this.finished = false; else this.end(); }
    document.body.classList.toggle('talking', !!box);
    document.body.classList.toggle('fighting', g.fight.fighting && !box);
    el.talk.classList.toggle('on', !!box);
    if (box) {
      const go = touch ? 'tap' : 'E or Space';
      if (box.now && !box.choices) this.set('said', `<b>${box.now.name}</b>${box.now.text}<small>${go}</small>`);
      const list = box.choices ?? [];
      el.talk.classList.toggle('two', list.length === 2);
      if (this.set('picks', list.map((c, i) => `<button data-i="${i}">${words(c.say).text}</button>`).join(''))) {
        el.picks.querySelectorAll('button').forEach((b, i) => b.addEventListener('click', () => g.choose(i)));
      }
      el.picks.querySelectorAll('button').forEach((b, i) => b.classList.toggle('on', i === box.pick && !touch));
    } else this.set('picks', '');
    const say = g.saying, hint = this.paused ? null : this.hints.now;
    this.set('bark', say ? `<b>${say.name}</b>${say.text}` : '');
    this.set('hint', hint ? (touch ? hint.touch : hint.keys) : '');
    const p = g.prompt;
    this.set('press', p ? `${touch ? '' : '<kbd>E</kbd>'}${p.hold ? 'Hold: ' : ''}${p.text}<i></i>` : '');
    const held = el.press.querySelector('i');
    if (held) held.style.width = `${100 * (p?.held ?? 0)}%`;
    this.set('note', f.down ? 'Down. You will get up again' : g.note ?? '');
  }

  /** on the thing, or on the edge of the screen it is past; clear of the facts and of the thumbs */
  private mark(to: ReturnType<Game['target']>): void {
    const m = this.el.mark, w = innerWidth, h = innerHeight, tall = w < h;
    if (!to || this.paused || this.g.riding || to.dist < 2.5 || (this.g.fight.fighting && to.dist < 25)) { m.style.display = 'none'; return; }
    const lift = this.g.log.tracked()?.step.goal.do === 'hook' ? 0 : to.go === to.at ? 2.4 : 1.4, v = this.v.set(to.go.x, to.go.y + lift, to.go.z).applyMatrix4(this.camera.matrixWorldInverse), back = v.z > -0.1;
    v.applyMatrix4(this.camera.projectionMatrix);
    let x = back ? (v.x > 0 ? -2 : 2) : v.x, y = back ? 0 : v.y;
    const top = tall ? 0.56 : 0.44, foot = tall ? -0.16 : -0.5, side = 0.86, off = back || Math.abs(x) > side || y > top || y < foot;
    const aim = Math.atan2(-(y - (top + foot) / 2) * h, x * w);
    x = Math.max(-side, Math.min(side, x)); y = Math.max(foot, Math.min(top, y));
    m.style.display = '';
    m.style.transform = `translate(${(((x + 1) / 2) * w).toFixed(1)}px, ${(((1 - y) / 2) * h).toFixed(1)}px)`;
    m.classList.toggle('side', off);
    m.style.setProperty('--turn', `${(aim + (3 * Math.PI) / 4).toFixed(2)}rad`);
    this.set('markText', off ? '' : `${Math.round(Math.max(to.left, 1))} m`);
  }
}
